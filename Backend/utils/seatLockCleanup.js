const Booking = require('../models/Booking');
const Bus = require('../models/Bus');

/**
 * Releases expired unpaid pending bookings and stale seat locks on Bus documents.
 */
const cleanupExpiredSeatLocks = async () => {
  const now = new Date();
  try {
    const expiredBookings = await Booking.find({
      status: 'pending',
      paymentStatus: 'pending',
      lockExpiresAt: { $ne: null, $lt: now },
    }).select('_id busId userId');

    if (expiredBookings.length > 0) {
      const ids = expiredBookings.map((b) => b._id);
      await Booking.updateMany(
        { _id: { $in: ids } },
        {
          $set: {
            status: 'cancelled',
            paymentStatus: 'failed',
            cancellationReason: 'Payment seat lock expired',
            lockExpiresAt: null,
          },
        }
      );
    }

    // Also pull any expired pendingBookings entries from Bus documents
    await Bus.updateMany(
      { 'pendingBookings.expiresAt': { $lt: now } },
      { $pull: { pendingBookings: { expiresAt: { $lt: now } } } }
    );

    return expiredBookings.length;
  } catch (err) {
    console.error('Seat lock cleanup error:', err.message);
    return 0;
  }
};

let intervalId = null;

const startSeatLockCleanupJob = (intervalMs = 60 * 1000) => {
  if (process.env.NODE_ENV === 'test' || intervalId) return;
  intervalId = setInterval(cleanupExpiredSeatLocks, intervalMs);
  if (intervalId.unref) intervalId.unref();
};

const stopSeatLockCleanupJob = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};

module.exports = {
  cleanupExpiredSeatLocks,
  startSeatLockCleanupJob,
  stopSeatLockCleanupJob,
};
