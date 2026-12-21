/**
 * Shared dynamic fare calculator — single source of truth on the backend.
 */

const getWindowSeats = (totalSeats) => {
  if (totalSeats === 54) {
    return [
      ...Array.from({ length: 11 }, (_, i) => i + 1),
      ...Array.from({ length: 10 }, (_, i) => i + 45),
    ];
  }
  if (totalSeats === 45) {
    return [1, 11, 12, 22, 23, 24, 34, 35, 45];
  }
  return [];
};

const calculateDynamicFare = (baseFare, selectedSeats, bus) => {
  if (!bus || !bus.totalSeats || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
    return {
      totalFare: (baseFare || 0) * (selectedSeats?.length || 0),
      baseFare: (baseFare || 0) * (selectedSeats?.length || 0),
      dynamicSurcharge: 0,
      windowSeatSurcharge: 0,
      groupDiscount: 0,
      breakdown: {},
    };
  }

  const { totalSeats, bookedSeats = [], departureTime } = bus;
  const availableSeats = Math.max(0, totalSeats - bookedSeats.length);
  const bookedPercentage = bookedSeats.length / totalSeats;
  const availabilityRatio = availableSeats / totalSeats;

  const demandMultiplier =
    bookedPercentage > 0.7 ? 1.2 : bookedPercentage > 0.5 ? 1.1 : 1.0;

  const departure = new Date(departureTime);
  const departureIST = new Date(
    departure.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
  );
  const hours = departureIST.getHours();

  const isPeakTime = hours >= 17 && hours <= 22;
  const timeMultiplier = isPeakTime ? 1.15 : 1.0;

  const now = new Date();
  const timeUntilTravel = (departure.getTime() - now.getTime()) / (1000 * 60 * 60);
  const urgencyMultiplier = timeUntilTravel < 24 ? 1.1 : 1.0;

  const availabilityMultiplier =
    availabilityRatio < 0.2 ? 1.25 : availabilityRatio < 0.4 ? 1.15 : 1.0;

  const windowSeats = getWindowSeats(totalSeats);
  const windowSeatCount = selectedSeats.filter((seat) => windowSeats.includes(seat)).length;
  const windowSeatSurcharge = windowSeatCount * 100;

  const groupSize = selectedSeats.length;
  const isGroupBooking = groupSize >= 4;
  const groupDiscountMultiplier = isGroupBooking ? 0.95 : 1.0;

  const dynamicFarePerSeat = Math.round(
    baseFare * demandMultiplier * timeMultiplier * urgencyMultiplier * availabilityMultiplier
  );

  const totalFare = Math.round(
    (dynamicFarePerSeat * selectedSeats.length + windowSeatSurcharge) * groupDiscountMultiplier
  );

  return {
    totalFare,
    baseFare: baseFare * selectedSeats.length,
    dynamicSurcharge: (dynamicFarePerSeat - baseFare) * selectedSeats.length,
    windowSeatSurcharge,
    groupDiscount: isGroupBooking ? 0.05 : 0,
    breakdown: {
      baseFarePerSeat: baseFare,
      dynamicFarePerSeat,
      windowSeatCount,
      demandMultiplier,
      timeMultiplier,
      urgencyMultiplier,
      availabilityMultiplier,
      groupDiscount: isGroupBooking ? 0.05 : 0,
      departureHourIST: hours,
      timeUntilTravel,
    },
  };
};

module.exports = {
  getWindowSeats,
  calculateDynamicFare,
};
