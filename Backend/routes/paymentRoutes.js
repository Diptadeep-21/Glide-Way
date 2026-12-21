const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Bus = require('../models/Bus');
const Booking = require('../models/Booking');
const authenticate = require('../middleware/auth');
const restrictTo = require('../middleware/restrictTo');
const { getRazorpayClient } = require('../config/razorpay');
const { calculateDynamicFare } = require('../utils/fareCalculator');
const { signTicket, verifyTicketSignature } = require('../utils/ticketSignature');
const {
  sendBookingEmail,
  sendGroupInvitationEmail,
} = require('../utils/email');

const LOCK_DURATION_MS = 10 * 60 * 1000;

/**
 * Shared helper to finalize a paid booking idempotently.
 */
async function finalizeConfirmedBooking(booking, paymentId, signature, io) {
  if (booking.paymentStatus === 'paid' && booking.status === 'confirmed') {
    return booking;
  }

  const bus = await Bus.findById(booking.busId).populate('driverId', 'name');
  if (!bus) {
    throw new Error('Bus not found for booking');
  }

  booking.status = 'confirmed';
  booking.paymentStatus = 'paid';
  booking.paymentId = paymentId;
  booking.paymentSignature = signature || booking.paymentSignature;
  booking.paidAt = new Date();
  booking.lockExpiresAt = null;
  booking.ticketHash = signTicket(booking._id, booking.busId);

  if (bus.isTrackingEnabled && process.env.FRONTEND_URL) {
    booking.trackingLink = `${process.env.FRONTEND_URL}/track-bus/${booking.busId}/${booking._id}`;
  }

  await booking.save();

  await Bus.findByIdAndUpdate(booking.busId, {
    $pull: { pendingBookings: { userId: booking.userId } },
    $addToSet: { bookedSeats: { $each: booking.seatsBooked } },
  });

  sendBookingEmail(booking, bus).catch((err) =>
    console.error('Email failed:', err.message)
  );

  if (booking.isGroupBooking && Array.isArray(booking.groupMembers)) {
    for (const member of booking.groupMembers) {
      if (member.email && member.email !== booking.contactDetails?.email) {
        sendGroupInvitationEmail(member.email, booking, bus).catch((err) =>
          console.error('Group invitation email failed:', err.message)
        );
      }
    }
  }

  if (io) {
    io.to(booking._id.toString()).emit('bookingStatusUpdate', {
      bookingId: booking._id,
      status: booking.status,
      isChatEnabled: booking.isChatEnabled,
    });
    if (bus.groupChatRoomId) {
      io.to(bus.groupChatRoomId).emit('newPassenger', {
        bookingId: booking._id,
        userId: booking.userId,
        allowSocialTravel: booking.allowSocialTravel,
      });
    }
    io.emit('busAlert', {
      busId: booking.busId,
      message: `New ${booking.isGroupBooking ? 'group' : 'individual'} booking for ${bus.busName} (${booking.seatsBooked.length} seats)`,
      severity: 'low',
    });
  }

  return booking;
}

/**
 * @swagger
 * /api/payments/create-order:
 *   post:
 *     summary: Lock seats and create a Razorpay order (server-computed fare)
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.post('/create-order', authenticate, async (req, res) => {
  try {
    const {
      busId,
      selectedSeats,
      travelDate,
      contactDetails,
      passengers,
      boardingPoint,
      isGroupBooking,
      groupMembers,
      allowSocialTravel,
    } = req.body;
    const userId = req.user.id;

    if (!busId || !Array.isArray(selectedSeats) || selectedSeats.length === 0 || !travelDate || !contactDetails || !Array.isArray(passengers) || passengers.length === 0) {
      return res.status(400).json({ error: 'Missing required booking fields' });
    }

    if (!mongoose.Types.ObjectId.isValid(busId)) {
      return res.status(400).json({ error: 'Invalid bus ID' });
    }

    if (!contactDetails.email || !contactDetails.phone || !contactDetails.state) {
      return res.status(400).json({ error: 'Contact details must include email, phone, and state' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactDetails.email)) {
      return res.status(400).json({ error: 'Invalid email address provided' });
    }

    if (isGroupBooking) {
      if (!Array.isArray(groupMembers) || groupMembers.length !== selectedSeats.length - 1) {
        return res.status(400).json({
          error: 'Group members must match the number of seats minus the lead booker',
        });
      }
      for (const member of groupMembers) {
        if (!member.email && !member.userId) {
          return res.status(400).json({ error: 'Each group member must have an email or userId' });
        }
        if (member.email && !emailRegex.test(member.email)) {
          return res.status(400).json({ error: `Invalid email for group member: ${member.email}` });
        }
      }
    }

    for (const [index, passenger] of passengers.entries()) {
      if (!passenger.name || !passenger.gender || !passenger.age) {
        return res.status(400).json({
          error: `Passenger ${index + 1} is missing required fields (name, gender, or age)`,
        });
      }
      if (!['male', 'female', 'other'].includes(passenger.gender)) {
        return res.status(400).json({
          error: `Passenger ${index + 1} has invalid gender`,
        });
      }
    }

    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    const busDate = new Date(bus.date).toISOString().split('T')[0];
    const inputTravelDate = new Date(travelDate).toISOString().split('T')[0];
    if (busDate !== inputTravelDate) {
      return res.status(400).json({
        error: `Travel date (${inputTravelDate}) does not match the bus schedule date (${busDate})`,
      });
    }

    const now = new Date();
    const travelDateObj = new Date(travelDate);
    const departureDateTime = new Date(bus.departureTime);
    if (travelDateObj.toDateString() === now.toDateString() && now >= departureDateTime) {
      return res.status(400).json({ error: 'This bus has already departed' });
    }

    if (boardingPoint && bus.boardingPoints.length > 0 && !bus.boardingPoints.includes(boardingPoint)) {
      return res.status(400).json({
        error: `Invalid boarding point. Available options: ${bus.boardingPoints.join(', ')}`,
      });
    }

    // Check confirmed bookings & other users' active locks
    const confirmedBookings = await Booking.find({
      busId: bus._id,
      travelDate: {
        $gte: new Date(busDate),
        $lt: new Date(new Date(busDate).getTime() + 24 * 60 * 60 * 1000),
      },
      status: 'confirmed',
    }).select('seatsBooked');

    const activePendingBookings = await Booking.find({
      busId: bus._id,
      status: 'pending',
      paymentStatus: 'pending',
      lockExpiresAt: { $gt: now },
      userId: { $ne: userId },
    }).select('seatsBooked');

    const confirmedSeats = confirmedBookings.flatMap((b) => b.seatsBooked);
    const pendingBookingSeats = activePendingBookings.flatMap((b) => b.seatsBooked);
    const busPendingSeats = (bus.pendingBookings || [])
      .filter((pb) => pb.userId?.toString() !== userId && pb.expiresAt > now)
      .flatMap((pb) => pb.seats);

    const allTakenSeats = [...new Set([...confirmedSeats, ...pendingBookingSeats, ...busPendingSeats])];
    const conflictingSeats = selectedSeats.filter((seat) => allTakenSeats.includes(seat));

    if (conflictingSeats.length > 0) {
      return res.status(409).json({
        error: 'Some seats are already booked or reserved',
        conflictingSeats,
        availableSeats: Array.from({ length: bus.totalSeats }, (_, i) => i + 1).filter(
          (seat) => !allTakenSeats.includes(seat)
        ),
      });
    }

    // Server-side authoritative fare calculation
    const fareDetails = calculateDynamicFare(bus.fare, selectedSeats, bus);
    const amountInPaise = Math.round(fareDetails.totalFare * 100);
    if (amountInPaise <= 0) {
      return res.status(400).json({ error: 'Calculated fare must be greater than zero' });
    }

    const lockExpiresAt = new Date(Date.now() + LOCK_DURATION_MS);

    // Refresh user's pending lock on Bus
    await Bus.findByIdAndUpdate(busId, {
      $pull: { pendingBookings: { userId } },
    });
    await Bus.findByIdAndUpdate(busId, {
      $push: {
        pendingBookings: {
          seats: selectedSeats,
          userId,
          expiresAt: lockExpiresAt,
        },
      },
    });

    const booking = new Booking({
      busId,
      userId,
      seatsBooked: selectedSeats,
      totalFare: fareDetails.totalFare,
      travelDate: new Date(travelDate),
      departureTime: bus.departureTime,
      destinationTime: bus.destinationTime,
      status: 'pending',
      paymentStatus: 'pending',
      lockExpiresAt,
      contactDetails: {
        email: contactDetails.email.trim().replace(/['"]/g, ''),
        phone: contactDetails.phone,
        altPhone: contactDetails.altPhone || '',
        state: contactDetails.state,
      },
      passengers: passengers.map((p) => ({
        name: p.name,
        gender: p.gender,
        age: p.age,
      })),
      fareBreakdown: fareDetails.breakdown,
      boardingPoint: boardingPoint || null,
      isChatEnabled: true,
      bookingDate: new Date(),
      isGroupBooking: !!isGroupBooking,
      groupSize: selectedSeats.length,
      groupLeadUserId: userId,
      groupMembers: isGroupBooking
        ? groupMembers.map((member) => ({
            userId: member.userId || null,
            email: member.email || null,
            isConfirmed: !!(member.userId && member.userId === userId),
          }))
        : [],
      allowSocialTravel: allowSocialTravel !== undefined ? allowSocialTravel : true,
    });

    await booking.save();

    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: booking._id.toString(),
      notes: {
        bookingId: booking._id.toString(),
        busId: bus._id.toString(),
        userId: userId.toString(),
      },
    });

    booking.paymentOrderId = order.id;
    await booking.save();

    return res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      bookingId: booking._id,
      fareDetails,
      lockExpiresAt,
    });
  } catch (err) {
    console.error('Create Razorpay order error:', err);
    return res.status(500).json({
      error: 'Failed to create payment order',
      details: err.message,
    });
  }
});

/**
 * @swagger
 * /api/payments/verify:
 *   post:
 *     summary: Verify Razorpay payment signature and confirm booking
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.post('/verify', authenticate, async (req, res) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!bookingId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing required payment verification parameters' });
    }

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to verify this booking' });
    }

    // Idempotency check
    if (booking.paymentStatus === 'paid' && booking.status === 'confirmed') {
      return res.status(200).json({
        message: 'Payment already verified',
        bookingId: booking._id,
        ticketHash: booking.ticketHash,
      });
    }

    if (booking.paymentOrderId && booking.paymentOrderId !== razorpay_order_id) {
      return res.status(400).json({ error: 'Order ID mismatch' });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(500).json({ error: 'Razorpay secret is not configured' });
    }

    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(generatedSignature, 'utf8');
    const providedBuf = Buffer.from(razorpay_signature, 'utf8');

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      booking.paymentStatus = 'failed';
      booking.status = 'cancelled';
      booking.cancellationReason = 'Invalid payment signature';
      booking.lockExpiresAt = null;
      await booking.save();

      await Bus.findByIdAndUpdate(booking.busId, {
        $pull: { pendingBookings: { userId: booking.userId } },
      });

      return res.status(400).json({ error: 'Payment signature verification failed' });
    }

    const io = req.app.get('io');
    const confirmed = await finalizeConfirmedBooking(
      booking,
      razorpay_payment_id,
      razorpay_signature,
      io
    );

    return res.status(200).json({
      message: 'Payment verified and booking confirmed',
      bookingId: confirmed._id,
      seatsBooked: confirmed.seatsBooked,
      totalFare: confirmed.totalFare,
      ticketHash: confirmed.ticketHash,
      trackingLink: confirmed.trackingLink,
    });
  } catch (err) {
    console.error('Verify Razorpay payment error:', err);
    return res.status(500).json({
      error: 'Failed to verify payment',
      details: err.message,
    });
  }
});

/**
 * @swagger
 * /api/payments/cancel-pending/{bookingId}:
 *   post:
 *     summary: Release a pending unpaid booking & seat lock when checkout is dismissed
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.post('/cancel-pending/:bookingId', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (booking.status === 'pending' && booking.paymentStatus === 'pending') {
      booking.status = 'cancelled';
      booking.paymentStatus = 'failed';
      booking.cancellationReason = req.body?.reason || 'Payment cancelled by user';
      booking.lockExpiresAt = null;
      await booking.save();

      await Bus.findByIdAndUpdate(booking.busId, {
        $pull: { pendingBookings: { userId: booking.userId } },
      });
    }

    return res.status(200).json({ message: 'Pending booking released' });
  } catch (err) {
    console.error('Cancel pending booking error:', err);
    return res.status(500).json({ error: 'Failed to release pending booking' });
  }
});

/**
 * Razorpay Webhook endpoint (idempotent backup for payment.captured / payment.failed)
 */
router.post('/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret || !signature) {
      return res.status(400).json({ error: 'Webhook secret or signature missing' });
    }

    const bodyPayload = req.rawBody ? req.rawBody : JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(bodyPayload)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(signature, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;

    if (event === 'payment.captured' && paymentEntity?.order_id) {
      const booking = await Booking.findOne({ paymentOrderId: paymentEntity.order_id });
      if (booking) {
        const io = req.app.get('io');
        await finalizeConfirmedBooking(booking, paymentEntity.id, signature, io);
      }
    } else if (event === 'payment.failed' && paymentEntity?.order_id) {
      const booking = await Booking.findOne({ paymentOrderId: paymentEntity.order_id });
      if (booking && booking.status === 'pending') {
        booking.status = 'cancelled';
        booking.paymentStatus = 'failed';
        booking.cancellationReason = paymentEntity.error_description || 'Payment failed';
        booking.lockExpiresAt = null;
        await booking.save();

        await Bus.findByIdAndUpdate(booking.busId, {
          $pull: { pendingBookings: { userId: booking.userId } },
        });
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/**
 * @swagger
 * /api/payments/verify-ticket:
 *   post:
 *     summary: Verify a passenger's QR e-ticket signature and mark them boarded
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 */
router.post('/verify-ticket', authenticate, restrictTo('driver', 'admin'), async (req, res) => {
  try {
    const { bookingId, ticketHash } = req.body;
    if (!bookingId || !ticketHash || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ error: 'Valid bookingId and ticketHash are required' });
    }

    const booking = await Booking.findById(bookingId).populate('busId', 'busName busNumber driverId source destination');
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (
      req.user.role === 'driver' &&
      booking.busId?.driverId?.toString() !== req.user.id
    ) {
      return res.status(403).json({ error: 'This ticket belongs to a different bus' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: `Ticket is not valid (status: ${booking.status})` });
    }

    if (!verifyTicketSignature(booking._id, booking.busId._id, ticketHash)) {
      return res.status(400).json({ error: 'Invalid or tampered ticket QR signature' });
    }

    const alreadyBoarded = !!booking.boardedAt;
    if (!alreadyBoarded) {
      booking.boardedAt = new Date();
      await booking.save();
    }

    return res.status(200).json({
      valid: true,
      alreadyBoarded,
      boardedAt: booking.boardedAt,
      bookingId: booking._id,
      seatsBooked: booking.seatsBooked,
      passengers: booking.passengers,
      busName: booking.busId.busName,
      route: `${booking.busId.source} → ${booking.busId.destination}`,
    });
  } catch (err) {
    console.error('Verify ticket error:', err);
    return res.status(500).json({ error: 'Failed to verify ticket' });
  }
});

module.exports = router;
module.exports.finalizeConfirmedBooking = finalizeConfirmedBooking;
