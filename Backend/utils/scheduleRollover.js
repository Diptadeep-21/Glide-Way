const Bus = require('../models/Bus');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DURATION_MS = 4 * 60 * 60 * 1000;

/**
 * Advances an expired bus schedule to the next upcoming date while preserving
 * its original departure time-of-day and trip duration.
 */
const computeNextSchedule = (bus, now = new Date()) => {
  const oldDep = new Date(bus.departureTime || bus.date || now);
  const oldDest = new Date(bus.destinationTime || oldDep.getTime() + DEFAULT_DURATION_MS);
  const durationMs =
    !isNaN(oldDest.getTime()) && oldDest.getTime() > oldDep.getTime()
      ? oldDest.getTime() - oldDep.getTime()
      : DEFAULT_DURATION_MS;

  const hours = oldDep.getUTCHours();
  const minutes = oldDep.getUTCMinutes();
  const seconds = oldDep.getUTCSeconds();

  let candidateDep = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hours, minutes, seconds, 0)
  );

  // If today's departure time has already passed (or is within 30 mins), roll to next day
  if (candidateDep.getTime() <= now.getTime() + 30 * 60 * 1000) {
    candidateDep = new Date(candidateDep.getTime() + ONE_DAY_MS);
  }

  const nextDate = new Date(
    Date.UTC(
      candidateDep.getUTCFullYear(),
      candidateDep.getUTCMonth(),
      candidateDep.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
  const nextDest = new Date(candidateDep.getTime() + durationMs);

  return {
    date: nextDate,
    departureTime: candidateDep,
    destinationTime: nextDest,
    arrivalTime: nextDest,
  };
};

let lastRolloverAt = 0;

/**
 * Rolls over any expired bus schedules (`destinationTime <= now` or `departureTime <= now`)
 * whose `autoRenewSchedule` is not explicitly false.
 */
const rolloverExpiredBuses = async ({ throttleMs = 0 } = {}) => {
  const nowMs = Date.now();
  if (throttleMs > 0 && nowMs - lastRolloverAt < throttleMs) {
    return 0;
  }
  lastRolloverAt = nowMs;

  const now = new Date(nowMs);
  try {
    const expiredBuses = await Bus.find({
      autoRenewSchedule: { $ne: false },
      $or: [
        { destinationTime: { $lte: now } },
        { departureTime: { $lte: now } },
      ],
    });

    if (expiredBuses.length === 0) return 0;

    let updatedCount = 0;
    for (const bus of expiredBuses) {
      const next = computeNextSchedule(bus, now);
      await Bus.findByIdAndUpdate(bus._id, {
        $set: {
          date: next.date,
          departureTime: next.departureTime,
          destinationTime: next.destinationTime,
          arrivalTime: next.arrivalTime,
          bookedSeats: [],
          pendingBookings: [],
        },
      });
      updatedCount += 1;
    }

    if (updatedCount > 0) {
      console.log(`Auto-renewed ${updatedCount} expired bus schedule(s)`);
    }
    return updatedCount;
  } catch (err) {
    console.error('Schedule rollover error:', err.message);
    return 0;
  }
};

let rolloverIntervalId = null;

const startScheduleRolloverJob = (intervalMs = 15 * 60 * 1000) => {
  if (process.env.NODE_ENV === 'test' || rolloverIntervalId) return;
  rolloverIntervalId = setInterval(() => rolloverExpiredBuses(), intervalMs);
  if (rolloverIntervalId.unref) rolloverIntervalId.unref();
};

const stopScheduleRolloverJob = () => {
  if (rolloverIntervalId) {
    clearInterval(rolloverIntervalId);
    rolloverIntervalId = null;
  }
};

module.exports = {
  computeNextSchedule,
  rolloverExpiredBuses,
  startScheduleRolloverJob,
  stopScheduleRolloverJob,
};
