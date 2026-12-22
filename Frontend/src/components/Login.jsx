import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('passenger');
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || 'Login failed');
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      toast.success('Logged in successfully!');

      const fromState = location.state?.from;
      const redirectPath =
        (typeof fromState === 'string' ? fromState : fromState?.pathname) || '/';
      navigate(redirectPath, {
        replace: true,
        state: location.state?.checkoutData || undefined,
      });
    } catch (err) {
      console.error(err);
      toast.error('An error occurred during login.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 px-4">
      <form onSubmit={handleLogin} className="bg-white dark:bg-neutral-800 shadow-md rounded p-6 max-w-md w-full space-y-4">
        <h2 className="text-xl font-bold mb-2 text-center">Login</h2>
        
        <select 
          value={role} 
          onChange={(e) => setRole(e.target.value)} 
          className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
        >
          <option value="passenger">Passenger</option>
          <option value="driver">Driver</option>
          <option value="admin">Admin</option>
        </select>
        
        <input 
          type="email" 
          placeholder="Email" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
          required 
        />
        
        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900"
          required 
        />
        
        <button 
          type="submit" 
          className="bg-violet-600 text-white px-4 py-2 rounded w-full hover:bg-violet-700"
        >
          Login
        </button>
        
        <p className="text-sm text-center mt-2">
          <a href="/forgot-password" className="text-violet-600 hover:underline">
            Forgot Password?
          </a>
        </p>
      </form>
    </div>
  );
};

export default Login;
