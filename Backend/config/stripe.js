const Stripe = require('stripe');

let stripeInstance = null;

/**
 * Lazily returns a configured Stripe client, or throws if STRIPE_SECRET_KEY is missing.
 */
const getStripeClient = () => {
  if (stripeInstance) return stripeInstance;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('Stripe credential (STRIPE_SECRET_KEY) is not configured.');
  }

  stripeInstance = new Stripe(secretKey);
  return stripeInstance;
};

module.exports = { getStripeClient };
