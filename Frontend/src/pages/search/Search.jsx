import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const Search = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    date: '',
  });
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [error, setError] = useState(null);
  const [searching, setSearching] = useState(false);

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchPopularRoutes = async () => {
      try {
        const res = await axios.get(`${apiBase}/api/bus/popular-routes`);
        if (Array.isArray(res.data?.routes)) {
          setPopularRoutes(res.data.routes);
        }
      } catch (err) {
        console.error('Failed to load popular routes:', err.message);
      }
    };
    fetchPopularRoutes();
  }, [apiBase]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const runSearch = async (from, to, date) => {
    setError(null);

    if (!from.trim() || !to.trim()) {
      setError('Please enter both source and destination.');
      return;
    }

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setError('Source and destination cannot be the same.');
      return;
    }

    if (date) {
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        setError('Travel date cannot be in the past.');
        return;
      }
    }

    setSearching(true);
    try {
      const params = {
        from: from.trim(),
        to: to.trim(),
      };
      if (date) params.date = date;

      const busResponse = await axios.get(`${apiBase}/api/bus/search`, { params });
      const buses = busResponse.data?.buses || [];
      const matchedOtherDates = !!busResponse.data?.matchedOtherDates;

      if (buses.length === 0) {
        setError('No buses found for the specified route and date. Try another date or leave date blank for all upcoming buses.');
        return;
      }

      if (matchedOtherDates) {
        toast('No buses on that exact date — showing upcoming buses on this route.', { icon: 'ℹ️' });
      }

      const availableBuses = buses.filter((bus) => {
        const seatsLeft =
          typeof bus.availableSeats === 'number'
            ? bus.availableSeats
            : bus.totalSeats - (bus.bookedSeats?.length || 0);
        return seatsLeft > 0;
      });

      if (availableBuses.length === 0) {
        setError('No buses found with available seats for the specified route and date.');
        return;
      }

      navigate('/bus', { state: { buses: availableBuses } });
    } catch (err) {
      console.error('Error searching buses:', err);
      setError('Failed to search for buses. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await runSearch(formData.from, formData.to, formData.date);
  };

  const handleQuickRoute = async (route) => {
    const nextDateStr = route.nextDate
      ? new Date(route.nextDate).toISOString().split('T')[0]
      : '';
    setFormData({
      from: route.from,
      to: route.to,
      date: nextDateStr,
    });
    await runSearch(route.from, route.to, nextDateStr);
  };

  return (
    <div className="w-full lg:px-28 md:px-16 sm:px-7 px-4 my-12">
      <div className="w-full bg-white dark:bg-neutral-900/80 p-8 rounded-xl card-shadow">
        <h2 className="text-2xl font-semibold mb-6 text-neutral-800 dark:text-neutral-100">Find Your Bus</h2>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 items-end">
            <div>
              <label htmlFor="from" className="block mb-2 font-medium text-neutral-700 dark:text-neutral-300">
                From
              </label>
              <input
                type="text"
                name="from"
                id="from"
                value={formData.from}
                onChange={handleChange}
                placeholder="e.g. Kolkata, Delhi, Mumbai"
                className="w-full text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-600 bg-neutral-100 dark:bg-neutral-800/60 px-4 py-3 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
              />
            </div>
            <div>
              <label htmlFor="to" className="block mb-2 font-medium text-neutral-700 dark:text-neutral-300">
                To
              </label>
              <input
                type="text"
                name="to"
                id="to"
                value={formData.to}
                onChange={handleChange}
                placeholder="e.g. Digha, Jaipur, Pune"
                className="w-full text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-600 bg-neutral-100 dark:bg-neutral-800/60 px-4 py-3 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
              />
            </div>
            <div>
              <label htmlFor="date" className="block mb-2 font-medium text-neutral-700 dark:text-neutral-300">
                Travel Date <span className="text-xs text-neutral-400">(Optional)</span>
              </label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-600 bg-neutral-100 dark:bg-neutral-800/60 px-4 py-3 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={searching}
                className="w-full px-6 py-3 bg-violet-600 text-white font-semibold rounded-lg hover:bg-violet-700 transition-all duration-300 disabled:opacity-50"
              >
                {searching ? 'Searching...' : 'Check Availability'}
              </button>
            </div>
          </div>
        </form>

        {popularRoutes.length > 0 && (
          <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
              Popular Routes
            </p>
            <div className="flex flex-wrap gap-2">
              {popularRoutes.map((route, idx) => (
                <button
                  key={`${route.from}-${route.to}-${idx}`}
                  type="button"
                  onClick={() => handleQuickRoute(route)}
                  className="px-3 py-1.5 text-xs font-medium rounded-full bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 border border-violet-200 dark:border-violet-800 transition"
                >
                  {route.from} → {route.to} (from ₹{route.minFare})
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <div className="text-red-500 text-sm mt-4 font-medium">{error}</div>}
      </div>
    </div>
  );
};

export default Search;
