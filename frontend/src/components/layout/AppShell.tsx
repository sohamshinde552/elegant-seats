import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ConnectivityBadge } from '../common/ConnectivityBadge';
import { useRealtime } from '../../hooks/useRealtime';

export const AppShell: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useRealtime(!!user);

  const role = user?.role || 'waiter';

  const navItems = [
    { label: 'Floor', path: '/floor', roles: ['waiter', 'manager', 'owner'] },
    { label: 'Orders', path: '/orders', roles: ['manager', 'owner'] },
    { label: 'Reports', path: '/reports', roles: ['manager', 'owner'] },
    { label: 'Settings', path: '/settings', roles: ['owner', 'manager'] },
  ].filter((item) => item.roles.includes(role));

  const roleBadgeStyles: Record<string, string> = {
    owner: 'bg-gold-500/15 text-gold-300 border-gold-500/40',
    manager: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
    waiter: 'bg-olive-500/15 text-olive-300 border-olive-500/40',
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-charcoal-900/95 backdrop-blur-md border-b border-stone-800/90 px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            onClick={() => navigate('/floor')}
            className="flex items-center gap-2 cursor-pointer select-none group shrink-0"
          >
            <img
              src="/logo.jpg"
              alt="ElegantSeats"
              className="w-8 h-8 rounded-lg object-contain shadow-md border border-stone-800 bg-stone-100 group-hover:scale-105 transition-transform duration-200"
            />
            <div className="flex flex-col">
              <span className="font-bold text-sm sm:text-base tracking-tight text-cream-50 leading-none">
                ElegantSeats
              </span>
              <span className="text-[10px] text-stone-400 font-medium tracking-wide truncate max-w-[100px] sm:max-w-none">
                {user?.restaurant_name || 'Restaurant OS'}
              </span>
            </div>
          </div>

          {user && (
            <span
              className={`px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md border shrink-0 ${
                roleBadgeStyles[role] || 'bg-stone-800 text-stone-300 border-stone-700'
              }`}
            >
              {role}
            </span>
          )}
        </div>

        {/* Center Navigation Tabs (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center gap-1 bg-[#151618] p-1.5 rounded-full border border-stone-800/80 shadow-inner">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `px-5 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[38px] flex items-center transition-all duration-200 ease-out will-change-transform ${
                  isActive
                    ? 'bg-[#B88632] text-[#141311] font-bold shadow-md shadow-[#B88632]/25 scale-[1.01]'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <ConnectivityBadge />
          <button
            onClick={() => logout()}
            className="text-[11px] sm:text-xs text-stone-400 hover:text-red-300 hover:border-red-800/60 border border-stone-800 bg-stone-900/80 px-2.5 sm:px-3 py-1.5 rounded-xl min-h-[36px] flex items-center transition-colors duration-200 cursor-pointer font-medium"
            title="Sign out"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-20 md:pb-6">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation (Floating Pill Capsule Bar) */}
      <div className="md:hidden fixed bottom-3 left-4 right-4 z-40 flex justify-center pointer-events-none safe-area-pb">
        <nav className="pointer-events-auto bg-[#151618]/95 backdrop-blur-xl border border-stone-800/90 rounded-full p-1.5 shadow-2xl flex items-center justify-around w-full max-w-md">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex-1 py-2 px-3 text-center text-xs font-semibold min-h-[40px] flex items-center justify-center rounded-full transition-all duration-200 ease-out will-change-transform ${
                  isActive
                    ? 'bg-[#B88632] text-[#141311] font-bold shadow-md shadow-[#B88632]/25'
                    : 'text-stone-400 hover:text-stone-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
};
