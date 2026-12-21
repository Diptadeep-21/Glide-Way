const crypto = require('crypto');

const getSecret = () => process.env.JWT_SECRET || 'glideway_ticket_secret';

/**
 * Generates a deterministic HMAC-SHA256 signature for a confirmed e-ticket QR code.
 */
const signTicket = (bookingId, busId) => {
  const payload = `${bookingId.toString()}:${busId.toString()}`;
  return crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('hex')
    .slice(0, 24);
};

/**
 * Constant-time verification of a ticket QR hash.
 */
const verifyTicketSignature = (bookingId, busId, providedHash) => {
  if (!bookingId || !busId || !providedHash || typeof providedHash !== 'string') {
    return false;
  }
  const expected = signTicket(bookingId, busId);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(providedHash, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};

module.exports = { signTicket, verifyTicketSignature };
