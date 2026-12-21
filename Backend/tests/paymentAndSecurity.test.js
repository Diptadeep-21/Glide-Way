process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.RAZORPAY_KEY_ID = 'rzp_test_123456';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_abcdef';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Mock Razorpay client before requiring app
const mockOrderCreate = jest.fn().mockResolvedValue({
  id: 'order_test_999',
  amount: 60000,
  currency: 'INR',
});
const mockPaymentRefund = jest.fn().mockResolvedValue({
  id: 'rfnd_test_111',
  status: 'processed',
});

jest.mock('../config/razorpay', () => ({
  getRazorpayClient: () => ({
    orders: { create: mockOrderCreate },
    payments: { refund: mockPaymentRefund },
  }),
}));

// Mock email sender so no real network calls happen
jest.mock('../utils/email', () => ({
  sendBookingEmail: jest.fn().mockResolvedValue(true),
  sendCancellationEmail: jest.fn().mockResolvedValue(true),
  sendGroupInvitationEmail: jest.fn().mockResolvedValue(true),
  sendDelayNoticeEmail: jest.fn().mockResolvedValue(true),
}));

const { app } = require('../server');
const User = require('../models/User');
const Bus = require('../models/Bus');
const Booking = require('../models/Booking');
const { cleanupExpiredSeatLocks } = require('../utils/seatLockCleanup');

let mongoServer;
let passengerToken;
let driverToken;
let passengerUser;
let driverUser;
let testBus;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  passengerUser = await User.create({
    name: 'Test Passenger',
    email: 'passenger@test.com',
    password: 'hashedpassword',
    phone: '9876543210',
    role: 'passenger',
  });

  driverUser = await User.create({
    name: 'Test Driver',
    email: 'driver@test.com',
    password: 'hashedpassword',
    phone: '9876543211',
    licenseId: 'DL-TEST-1234',
    role: 'driver',
  });

  passengerToken = jwt.sign(
    { id: passengerUser._id.toString(), role: 'passenger' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  driverToken = jwt.sign(
    { id: driverUser._id.toString(), role: 'driver' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const tomorrow = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const arrival = new Date(tomorrow.getTime() + 4 * 60 * 60 * 1000);

  testBus = await Bus.create({
    driverId: driverUser._id,
    busName: 'Glide Express',
    busNumber: 'WB01-9999',
    source: 'Kolkata',
    destination: 'Digha',
    date: tomorrow,
    departureTime: tomorrow,
    destinationTime: arrival,
    busType: 'AC',
    totalSeats: 45,
    fare: 500,
    boardingPoints: ['Esplanade'],
  });
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  await Booking.deleteMany({});
  await Bus.findByIdAndUpdate(testBus._id, { bookedSeats: [], pendingBookings: [] });
  jest.clearAllMocks();
});

describe('Security & Razorpay Payment Integration', () => {
  test('RBAC blocks passenger from admin analytics route', async () => {
    const res = await request(app)
      .get('/api/bookings/trends')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(res.status).toBe(403);
  });

  test('Full Razorpay create-order -> verify -> QR verify-ticket flow', async () => {
    const travelDate = testBus.date.toISOString();

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        busId: testBus._id.toString(),
        selectedSeats: [1],
        travelDate,
        contactDetails: {
          email: 'passenger@test.com',
          phone: '9876543210',
          state: 'WB',
        },
        passengers: [{ name: 'Test Passenger', gender: 'male', age: 24 }],
        boardingPoint: 'Esplanade',
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.orderId).toBe('order_test_999');
    expect(orderRes.body.bookingId).toBeTruthy();

    const bookingId = orderRes.body.bookingId;
    const paymentId = 'pay_test_777';
    const validSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`order_test_999|${paymentId}`)
      .digest('hex');

    // Invalid signature must fail
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        bookingId,
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: paymentId,
        razorpay_signature: 'invalid_sig',
      });
    expect(badVerify.status).toBe(400);

    // Reset booking to pending for valid signature test
    await Booking.findByIdAndUpdate(bookingId, {
      status: 'pending',
      paymentStatus: 'pending',
      lockExpiresAt: new Date(Date.now() + 600000),
    });

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        bookingId,
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSignature,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ticketHash).toBeTruthy();

    // Idempotent second call succeeds
    const verifyAgain = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        bookingId,
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSignature,
      });
    expect(verifyAgain.status).toBe(200);

    // Driver verifies QR ticket
    const qrRes = await request(app)
      .post('/api/payments/verify-ticket')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        bookingId,
        ticketHash: verifyRes.body.ticketHash,
      });
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.valid).toBe(true);
    expect(qrRes.body.alreadyBoarded).toBe(false);
  });

  test('cleanupExpiredSeatLocks cancels stale unpaid pending bookings', async () => {
    const expiredBooking = await Booking.create({
      busId: testBus._id,
      userId: passengerUser._id,
      seatsBooked: [2],
      totalFare: 500,
      travelDate: testBus.date,
      departureTime: testBus.departureTime,
      destinationTime: testBus.destinationTime,
      status: 'pending',
      paymentStatus: 'pending',
      lockExpiresAt: new Date(Date.now() - 60000),
      contactDetails: { email: 'passenger@test.com', phone: '9876543210', state: 'WB' },
      passengers: [{ name: 'Test', gender: 'male', age: 25 }],
    });

    const cleaned = await cleanupExpiredSeatLocks();
    expect(cleaned).toBe(1);

    const updated = await Booking.findById(expiredBooking._id);
    expect(updated.status).toBe('cancelled');
    expect(updated.paymentStatus).toBe('failed');
  });
});
