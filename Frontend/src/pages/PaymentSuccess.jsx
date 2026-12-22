import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const verify = async () => {
      const sessionId = searchParams.get('session_id');
      const bookingId = searchParams.get('booking_id');
      const token = localStorage.getItem('token');

      if (!sessionId || !bookingId || !token) {
        setStatus('error');
        setErrorMsg('Missing payment verification parameters.');
        return;
      }

      try {
        const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
        await axios.post(
          `${apiBase}/api/payments/verify-session`,
          { sessionId, bookingId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        sessionStorage.removeItem('checkoutState');
        toast.success('Payment verified! Booking confirmed.');
        navigate(`/booking-summary/${bookingId}`, { replace: true });
      } catch (err) {
        setStatus('error');
        setErrorMsg(err.response?.data?.error || 'Failed to verify payment.');
        toast.error('Payment verification failed.');
      }
    };

    verify();
  }, [searchParams, navigate]);

  return (
    <div className="max-w-md mx-auto mt-24 p-8 border rounded-xl shadow bg-white dark:bg-neutral-900 text-center space-y-4">
      {status === 'verifying' ? (
        <>
          <h1 className="text-xl font-bold text-violet-600">Verifying Payment...</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Please wait while we confirm your seats and generate your e-ticket.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-xl font-bold text-red-600">Verification Failed</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{errorMsg}</p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium"
          >
            Back to Home
          </button>
        </>
      )}
    </div>
  );
};

export default PaymentSuccess;
