import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const PaymentCancel = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const releaseLock = async () => {
      const bookingId = searchParams.get('booking_id');
      const token = localStorage.getItem('token');
      if (!bookingId || !token) return;

      try {
        const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
        await axios.post(
          `${apiBase}/api/payments/cancel-pending/${bookingId}`,
          { reason: 'Stripe Checkout cancelled by user' },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.error('Payment cancelled. Your seat lock has been released.');
      } catch (err) {
        console.error('Failed to release pending booking:', err.message);
      }
    };

    releaseLock();
  }, [searchParams]);

  return (
    <div className="max-w-md mx-auto mt-24 p-8 border rounded-xl shadow bg-white dark:bg-neutral-900 text-center space-y-4">
      <h1 className="text-xl font-bold text-amber-600">Payment Cancelled</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Your payment was cancelled and your reserved seats have been released.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <button
          onClick={() => navigate('/bus')}
          className="px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-sm font-medium"
        >
          Browse Buses
        </button>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2 border rounded-lg text-sm font-medium"
        >
          Home
        </button>
      </div>
    </div>
  );
};

export default PaymentCancel;
