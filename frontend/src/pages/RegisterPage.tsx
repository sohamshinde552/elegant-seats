import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register, isRegistering, registerError } = useAuth();

  const [restaurantName, setRestaurantName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (password.length < 10) {
      setValidationError('Password must be at least 10 characters long.');
      return;
    }

    try {
      await register({
        restaurant_name: restaurantName.trim(),
        owner_name: ownerName.trim(),
        owner_email: email.trim(),
        owner_password: password,
        currency: currency.trim().toUpperCase(),
        gst_rate_bps: 1800, // default 18.00%
        service_charge_bps: 500, // default 5.00%
      });
      navigate('/floor', { replace: true });
    } catch {
      // registerError will display
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background accent */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-gold-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 sm:p-8 relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-block group">
            <img
              src="/logo.jpg"
              alt="ElegantSeats Logo"
              className="w-14 h-14 rounded-2xl object-contain mx-auto mb-3 shadow-lg border border-stone-800 bg-stone-100 group-hover:scale-105 transition-transform"
            />
          </Link>
          <h1 className="text-2xl font-black text-cream-100 tracking-tight font-sans">
            Register Your Restaurant
          </h1>
          <p className="text-stone-400 text-xs mt-1">
            Create an owner account and establish your tenant environment
          </p>
        </div>

        {(validationError || registerError) && (
          <div className="mb-5 p-3.5 rounded-xl bg-tableBill/15 border border-tableBill/40 text-red-200 text-xs font-medium">
            {validationError || registerError?.message || 'Registration failed. Check inputs.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Restaurant Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
              placeholder="e.g. Copper Chimney or The Olive Table"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Owner Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
                placeholder="e.g. Vikram Sharma"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Base Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500"
              >
                <option value="INR">INR (₹) Indian Rupee</option>
                <option value="USD">USD ($) US Dollar</option>
                <option value="EUR">EUR (€) Euro</option>
                <option value="GBP">GBP (£) British Pound</option>
                <option value="AED">AED (د.إ) UAE Dirham</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Work Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
              placeholder="owner@yourrestaurant.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Master Password (Min 10 characters) *
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
              placeholder="Min 10 characters"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isRegistering}
              className="w-full py-3.5 px-4 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold rounded-xl text-sm min-h-[44px] shadow-lg shadow-gold-600/20 transition-all font-sans"
            >
              {isRegistering ? 'Creating Restaurant...' : 'Complete Registration ➔'}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-stone-800 text-center text-xs text-stone-400">
          Already have a staff account?{' '}
          <Link to="/login" className="text-gold-400 hover:text-gold-300 font-bold transition-colors">
            Sign in here ➔
          </Link>
        </div>
      </div>

      <div className="mt-8 text-center text-xs text-stone-500">
        <Link to="/" className="text-stone-400 hover:text-stone-300 font-medium transition-colors">
          ← Back to Homepage
        </Link>
      </div>
    </div>
  );
};
