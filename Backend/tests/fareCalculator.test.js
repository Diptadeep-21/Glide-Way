const { calculateDynamicFare, getWindowSeats } = require('../utils/fareCalculator');
const { signTicket, verifyTicketSignature } = require('../utils/ticketSignature');

describe('Fare Calculator Utility', () => {
  const futureDeparture = new Date(Date.now() + 48 * 60 * 60 * 1000);
  futureDeparture.setHours(10, 0, 0, 0);

  const mockBus = {
    totalSeats: 45,
    bookedSeats: [],
    departureTime: futureDeparture.toISOString(),
  };

  test('returns window seats for 45-seat and 54-seat buses', () => {
    expect(getWindowSeats(45)).toContain(1);
    expect(getWindowSeats(45)).toContain(45);
    expect(getWindowSeats(54)).toHaveLength(21);
    expect(getWindowSeats(30)).toEqual([]);
  });

  test('calculates window seat surcharge accurately', () => {
    // Seat 1 is a window seat on 45-seat bus; seat 2 is not
    const res = calculateDynamicFare(500, [1, 2], mockBus);
    expect(res.windowSeatSurcharge).toBe(100);
    expect(res.baseFare).toBe(1000);
    expect(res.totalFare).toBeGreaterThanOrEqual(1100);
  });

  test('applies 5% group discount when 4 or more seats are booked', () => {
    const res = calculateDynamicFare(500, [2, 3, 4, 5], mockBus);
    expect(res.groupDiscount).toBe(0.05);
    expect(res.totalFare).toBeLessThan(res.baseFare + res.dynamicSurcharge + 1);
  });
});

describe('Ticket Signature Utility', () => {
  test('verifies valid HMAC ticket signature and rejects tampered hash', () => {
    const bookingId = '686ba0cf7725a9556dbe9222';
    const busId = '6a7b9f851334af7a87592655';
    const hash = signTicket(bookingId, busId);

    expect(verifyTicketSignature(bookingId, busId, hash)).toBe(true);
    expect(verifyTicketSignature(bookingId, busId, 'tampered_hash_value_1234')).toBe(false);
    expect(verifyTicketSignature(bookingId, busId, '')).toBe(false);
  });
});
