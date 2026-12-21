const Razorpay = require('razorpay');

let razorpayInstance = null;

/**
 * Lazily returns a configured Razorpay client, or throws if credentials are missing.
 */
const getRazorpayClient = () => {
  if (razorpayInstance) return razorpayInstance;

  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured.');
  }

  razorpayInstance = new Razorpay({ key_id, key_secret });
  return razorpayInstance;
};

module.exports = { getRazorpayClient };
