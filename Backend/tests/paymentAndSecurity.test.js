process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.STRIPE_SECRET_KEY = 'sk_test_mock_123456';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Mock Stripe client before requiring app
const mockSessionCreate = jest.fn().mockResolvedValue({
  id: 'cs_test_999',
  url: 'https://checkout.stripe.com/pay/cs_test_999',
});
const mockSessionRetrieve = jest.fn();
const mockRefundCreate = jest.fn().mockResolvedValue({
  id: 're_test_111',
  status: 'succeeded',
});

jest.mock('../config/stripe', () => ({
  getStripeClient: () => ({
    checkout: {
      sessions: {
        create: mockSessionCreate,
        retrieve: mockSessionRetrieve,
      },
    },
    refunds: { create: mockRefundCreate },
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
const { seedDemoBuses, DEMO_BUS_TEMPLATES } = require('../utils/seedDemoBuses');
const { rolloverExpiredBuses } = require('../utils/scheduleRollover');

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

describe('Security & Stripe Payment Integration', () => {
  test('RBAC blocks passenger from admin analytics route', async () => {
    const res = await request(app)
      .get('/api/bookings/trends')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(res.status).toBe(403);
  });

  test('Full Stripe create-checkout-session -> verify-session -> QR verify-ticket flow', async () => {
    const travelDate = testBus.date.toISOString();

    const sessionRes = await request(app)
      .post('/api/payments/create-checkout-session')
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

    expect(sessionRes.status).toBe(201);
    expect(sessionRes.body.sessionId).toBe('cs_test_999');
    expect(sessionRes.body.url).toContain('checkout.stripe.com');
    expect(sessionRes.body.bookingId).toBeTruthy();

    const bookingId = sessionRes.body.bookingId;

    // Unpaid session must fail verification
    mockSessionRetrieve.mockResolvedValueOnce({
      id: 'cs_test_999',
      payment_status: 'unpaid',
      metadata: { bookingId },
    });

    const unpaidVerify = await request(app)
      .post('/api/payments/verify-session')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ sessionId: 'cs_test_999', bookingId });
    expect(unpaidVerify.status).toBe(400);

    // Paid session succeeds
    mockSessionRetrieve.mockResolvedValueOnce({
      id: 'cs_test_999',
      payment_status: 'paid',
      payment_intent: 'pi_test_777',
      metadata: { bookingId },
    });

    const verifyRes = await request(app)
      .post('/api/payments/verify-session')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ sessionId: 'cs_test_999', bookingId });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ticketHash).toBeTruthy();

    // Idempotent second call succeeds without re-calling Stripe
    const verifyAgain = await request(app)
      .post('/api/payments/verify-session')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ sessionId: 'cs_test_999', bookingId });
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

  test('seedDemoBuses seeds famous routes idempotently and search returns results', async () => {
    await seedDemoBuses();
    // Calling a second time must not duplicate demo buses
    await seedDemoBuses();

    const demoCount = await Bus.countDocuments({ busNumber: { $regex: /^GW-DEMO-/ } });
    expect(demoCount).toBe(DEMO_BUS_TEMPLATES.length);

    // Case-insensitive search without date returns upcoming buses
    const searchRes = await request(app).get('/api/bus/search?from=kolkata&to=digha');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.buses.length).toBeGreaterThanOrEqual(2);
    expect(typeof searchRes.body.buses[0].availableSeats).toBe('number');

    // Popular routes endpoint returns active routes
    const popRes = await request(app).get('/api/bus/popular-routes');
    expect(popRes.status).toBe(200);
    expect(popRes.body.routes.length).toBeGreaterThan(0);

    // Invalid bus ID returns 400 cleanly instead of 500
    const badIdRes = await request(app).get('/api/bus/not-a-valid-id');
    expect(badIdRes.status).toBe(400);
  });

  test('rolloverExpiredBuses automatically renews expired driver buses to upcoming dates', async () => {
    const pastDep = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const pastDest = new Date(pastDep.getTime() + 5 * 60 * 60 * 1000);

    const expiredDriverBus = await Bus.create({
      driverId: driverUser._id,
      busName: 'Driver Auto-Renew Express',
      busNumber: 'WB02-AUTO-01',
      source: 'Howrah',
      destination: 'Asansol',
      date: pastDep,
      departureTime: pastDep,
      destinationTime: pastDest,
      busType: 'AC',
      totalSeats: 45,
      fare: 350,
      bookedSeats: [1, 2, 3],
    });

    const renewedCount = await rolloverExpiredBuses();
    expect(renewedCount).toBeGreaterThanOrEqual(1);

    const updatedBus = await Bus.findById(expiredDriverBus._id);
    expect(updatedBus.departureTime.getTime()).toBeGreaterThan(Date.now());
    expect(updatedBus.destinationTime.getTime() - updatedBus.departureTime.getTime()).toBe(5 * 60 * 60 * 1000);
    expect(updatedBus.bookedSeats).toEqual([]);

    // Exact date miss falls back to upcoming bus on that route
    const farFutureRes = await request(app).get('/api/bus/search?from=Howrah&to=Asansol&date=2030-05-01');
    expect(farFutureRes.status).toBe(200);
    expect(farFutureRes.body.matchedOtherDates).toBe(true);
    expect(farFutureRes.body.buses.length).toBe(1);

    await Bus.findByIdAndDelete(expiredDriverBus._id);
  });
});
