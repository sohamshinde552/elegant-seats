import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, isLoggingIn, loginError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (password.length < 1) {
      setValidationError('Please enter your password.');
      return;
    }

    try {
      await login({ email: email.trim(), password });
      navigate('/floor', { replace: true });
    } catch {
      // loginError will be displayed
    }
  };

  const handleQuickDemo = (role: 'owner' | 'manager' | 'waiter') => {
    if (role === 'owner') {
      setEmail('owner@tableflow.com');
      setPassword('OwnerPass123!');
    } else if (role === 'manager') {
      setEmail('manager@tableflow.com');
      setPassword('ManagerPass123!');
    } else {
      setEmail('waiter@tableflow.com');
      setPassword('WaiterPass123!');
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background radial accent */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-gold-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 sm:p-8 relative z-10">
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
            Sign In to ElegantSeats
          </h1>
          <p className="text-stone-400 text-xs mt-1">
            Access your restaurant floor, tickets & billing console
          </p>
        </div>

        {/* Demo Fast Login Pills */}
        <div className="mb-6 p-3.5 bg-charcoal-900/80 border border-stone-800 rounded-2xl">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-2 text-center">
            Demo Credentials (1-Click Fill)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('owner')}
              className="flex-1 py-1.5 px-2 bg-stone-800 hover:bg-stone-750 border border-stone-700/80 rounded-xl text-stone-200 text-xs font-semibold min-h-[40px] transition-colors"
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('manager')}
              className="flex-1 py-1.5 px-2 bg-stone-800 hover:bg-stone-750 border border-stone-700/80 rounded-xl text-stone-200 text-xs font-semibold min-h-[40px] transition-colors"
            >
              Manager
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('waiter')}
              className="flex-1 py-1.5 px-2 bg-stone-800 hover:bg-stone-750 border border-stone-700/80 rounded-xl text-stone-200 text-xs font-semibold min-h-[40px] transition-colors"
            >
              Waiter
            </button>
          </div>
        </div>

        {(validationError || loginError) && (
          <div className="mb-4 p-3 rounded-xl bg-tableBill/15 border border-tableBill/40 text-red-200 text-xs font-medium">
            {validationError || loginError?.message || 'Invalid email or password.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Work Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
              placeholder="e.g. staff@restaurant.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-300">
                Password
              </label>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
              placeholder="••••••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full py-3 px-4 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold rounded-xl text-sm min-h-[44px] shadow-lg shadow-gold-600/20 transition-all font-sans mt-2"
          >
            {isLoggingIn ? 'Verifying...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-stone-800 text-center text-xs text-stone-400">
          New restaurant owner?{' '}
          <Link to="/register" className="text-gold-400 hover:text-gold-300 font-bold transition-colors">
            Register your establishment ➔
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
