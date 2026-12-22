import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCopy, FaCheck, FaTag, FaBus, FaUsers, FaCalendarAlt, FaCreditCard } from 'react-icons/fa';
import toast from 'react-hot-toast';
import Save from '../assets/save.png';

const OFFERS_DATA = [
  {
    id: 'first-ride',
    title: 'Get 40% Off Your First Booking',
    subtitle: 'Instant discount up to ₹250 on your very first Glide-Way bus ticket.',
    code: 'DIPTA08',
    badge: '40% OFF',
    category: 'First Ride',
    validTill: '31st March 2027',
    minOrder: 'Min. booking ₹300',
    accent: 'from-violet-600 to-indigo-600',
    icon: FaTag,
  },
  {
    id: 'weekend-travel',
    title: 'Save 25% on Weekend Travel',
    subtitle: 'Enjoy flat 25% savings on Friday–Sunday intercity & Volvo routes.',
    code: 'TRAVEL25',
    badge: '25% OFF',
    category: 'Weekend',
    validTill: '31st March 2027',
    minOrder: 'Valid on AC & Volvo buses',
    accent: 'from-fuchsia-600 to-purple-600',
    icon: FaCalendarAlt,
  },
  {
    id: 'group-trip',
    title: 'Automatic 5% Group Booking Discount',
    subtitle: 'Book 4 or more seats together and get 5% off automatically at checkout + shared group chat.',
    code: 'AUTO5GRP',
    badge: 'GROUP 5%',
    category: 'Group',
    validTill: 'Always Active',
    minOrder: '4+ seats in one booking',
    accent: 'from-emerald-600 to-teal-600',
    icon: FaUsers,
  },
  {
    id: 'stripe-card',
    title: 'Flat ₹150 Off via Card Payments',
    subtitle: 'Save ₹150 on round-trips or long-distance Sleeper bookings paid online.',
    code: 'GLIDE150',
    badge: '₹150 OFF',
    category: 'Cards',
    validTill: '28th February 2027',
    minOrder: 'Min. booking ₹900',
    accent: 'from-blue-600 to-cyan-600',
    icon: FaCreditCard,
  },
  {
    id: 'coastal-express',
    title: '20% Off Coastal & Hill Routes',
    subtitle: 'Special fares on Kolkata–Digha, Bhubaneswar–Puri, and Delhi–Manali buses.',
    code: 'ESCAPE20',
    badge: '20% OFF',
    category: 'Weekend',
    validTill: '30th April 2027',
    minOrder: 'Select tourist corridors',
    accent: 'from-amber-500 to-orange-600',
    icon: FaBus,
  },
  {
    id: 'student-saver',
    title: '15% Student & Commuter Pass',
    subtitle: 'Lower fares on daily intercity express routes across India.',
    code: 'CAMPUS15',
    badge: '15% OFF',
    category: 'First Ride',
    validTill: '31st May 2027',
    minOrder: 'Valid on Seater & AC',
    accent: 'from-rose-500 to-pink-600',
    icon: FaTag,
  },
];

const CATEGORIES = ['All', 'First Ride', 'Weekend', 'Group', 'Cards'];

const OfferPage = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [copiedId, setCopiedId] = useState(null);

  const filteredOffers =
    selectedCategory === 'All'
      ? OFFERS_DATA
      : OFFERS_DATA.filter((offer) => offer.category === selectedCategory);

  const handleCopy = (id, code) => {
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedId(id);
        toast.success(`Promo code "${code}" copied!`);
        setTimeout(() => setCopiedId(null), 2000);
      })
      .catch(() => {
        toast.error('Failed to copy code');
      });
  };

  return (
    <div className="w-full min-h-screen bg-neutral-50 dark:bg-neutral-950 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 text-white py-14 px-4 sm:px-7 md:px-16 lg:px-28">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 text-center md:text-left">
            <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wider uppercase">
              Glide-Way Deals
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight">
              Exclusive Bus Offers &amp; Promo Codes
            </h1>
            <p className="text-violet-100 text-sm sm:text-base max-w-xl">
              Save more on every journey with instant promo codes, group booking discounts, and weekend travel deals across popular routes.
            </p>
          </div>
          <img
            src={Save}
            alt="Save on bus tickets"
            className="w-44 sm:w-52 object-contain drop-shadow-xl"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="max-w-6xl mx-auto px-4 sm:px-7 md:px-12 mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  selectedCategory === category
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800 hover:border-violet-400'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <Link
            to="/bus"
            className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline"
          >
            Browse All Buses →
          </Link>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => {
            const Icon = offer.icon;
            const isCopied = copiedId === offer.id;
            return (
              <div
                key={offer.id}
                className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
              >
                <div className={`bg-gradient-to-r ${offer.accent} px-5 py-4 flex items-center justify-between text-white`}>
                  <div className="flex items-center gap-2">
                    <Icon className="text-lg" />
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-90">
                      {offer.category}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold">
                    {offer.badge}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                      {offer.title}
                    </h2>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      {offer.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 border border-dashed border-violet-300 dark:border-violet-700 bg-violet-50/70 dark:bg-violet-900/20 rounded-lg px-3.5 py-2.5">
                      <span className="font-mono font-bold text-violet-700 dark:text-violet-300 tracking-wide">
                        {offer.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(offer.id, offer.code)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:text-violet-800"
                      >
                        {isCopied ? (
                          <>
                            <FaCheck className="text-green-600" />
                            <span className="text-green-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <FaCopy />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{offer.minOrder}</span>
                      <span>Valid till: {offer.validTill}</span>
                    </div>

                    <Link
                      to="/bus"
                      className="block w-full text-center py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* How to Redeem */}
        <div className="mt-14 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 sm:p-8">
          <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
            How to Redeem Your Offer
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-1">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 font-bold mb-1">
                1
              </span>
              <h4 className="font-semibold text-neutral-800 dark:text-neutral-200">
                Copy Your Promo Code
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400">
                Pick an offer that matches your route or group size and copy the code above.
              </p>
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 font-bold mb-1">
                2
              </span>
              <h4 className="font-semibold text-neutral-800 dark:text-neutral-200">
                Select Your Bus &amp; Seats
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400">
                Search popular corridors like Kolkata–Digha or Delhi–Jaipur and pick your seats.
              </p>
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 font-bold mb-1">
                3
              </span>
              <h4 className="font-semibold text-neutral-800 dark:text-neutral-200">
                Checkout &amp; Get QR Ticket
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400">
                Group discounts (4+ seats) apply automatically at checkout before Stripe payment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfferPage;
