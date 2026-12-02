import React from 'react';
import { Link } from 'react-router-dom';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-100 font-sans selection:bg-gold-500 selection:text-charcoal-950">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-charcoal-950/85 backdrop-blur-md border-b border-stone-800 px-4 sm:px-12 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <img
            src="/logo.jpg"
            alt="ElegantSeats Logo"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-contain shadow-md border border-stone-800 bg-stone-100"
          />
          <span className="font-extrabold text-base sm:text-lg tracking-tight text-cream-50 font-sans">
            ElegantSeats
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/login"
            className="px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold text-stone-300 hover:text-white hover:bg-stone-800 transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="px-3.5 sm:px-5 py-2 rounded-xl text-xs font-bold bg-gold-600 hover:bg-gold-500 text-charcoal-950 transition-all shadow-md shadow-gold-600/20"
          >
            Get Started ➔
          </Link>
        </div>
      </header>

      {/* Hero Section with Warm Dining Room Background Image & Subtle Glow */}
      <section className="relative px-4 sm:px-12 pt-12 sm:pt-20 pb-20 sm:pb-28 max-w-6xl mx-auto text-center overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[30rem] sm:w-[45rem] h-[20rem] bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stone-900 border border-stone-700 text-gold-400 text-[11px] sm:text-xs font-bold tracking-wide uppercase mb-6 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-olive-500 animate-pulse" />
          Offline-Capable Restaurant Management
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-cream-50 leading-[1.15] max-w-4xl mx-auto">
          Table & Order Management Engineered for Live Dining Rooms.
        </h1>

        <p className="mt-5 sm:mt-6 text-sm sm:text-lg lg:text-xl text-stone-300 max-w-2xl mx-auto font-normal leading-relaxed px-2">
          ElegantSeats gives restaurant owners, managers, and waitstaff a unified floor view that runs uninterrupted through intermittent internet drops, synchronized in real time.
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
          <Link
            to="/register"
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gold-600 hover:bg-gold-500 text-charcoal-950 text-sm font-extrabold shadow-xl shadow-gold-600/25 transition-all text-center"
          >
            Establish Restaurant Account
          </Link>
          <Link
            to="/login"
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-cream-100 border border-stone-700/80 text-sm font-bold transition-all text-center"
          >
            Launch Live Demo Console
          </Link>
        </div>

        {/* Hero Visual Showcase: Dining Room Atmosphere Image with subtle hover elevation */}
        <div className="mt-12 sm:mt-16 relative max-w-4xl mx-auto group">
          <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-gold-600/30 via-olive-600/20 to-gold-600/30 opacity-40 blur-xl group-hover:opacity-60 transition duration-500" />
          <div className="relative rounded-3xl overflow-hidden border border-stone-700/80 shadow-2xl bg-stone-900">
            <img
              src="/hero-dining.jpg"
              alt="Elegant dining room interior"
              className="w-full h-64 sm:h-96 md:h-[28rem] object-cover object-center transform group-hover:scale-[1.02] transition duration-700 ease-out"
            />
            {/* Subtle bottom gradient overlay with live telemetry badge */}
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/20 to-transparent flex items-end p-4 sm:p-6 justify-between">
              <div className="text-left">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold-400 block">
                  Interactive Floor Engine
                </span>
                <span className="text-xs sm:text-sm font-medium text-cream-100">
                  Real-time table tracking • Automated paise billing • Camera OCR
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2 bg-stone-900/90 border border-stone-700 px-3 py-1.5 rounded-xl text-xs font-semibold text-olive-300">
                <span className="w-2 h-2 rounded-full bg-olive-500" />
                Live Floor Synced
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Architecture & Highlights */}
      <section className="px-4 sm:px-12 py-16 bg-charcoal-900/60 border-y border-stone-800">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gold-500">
              Core Capabilities
            </h2>
            <h3 className="text-xl sm:text-3xl font-bold text-cream-50 mt-2 font-sans">
              Built Specifically for Hospitality Realities
            </h3>
            <p className="text-stone-400 text-xs sm:text-sm mt-2">
              Clean, typed, multi-tenant operations designed for arm’s-length tablet and smartphone use.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {/* Feature 1 */}
            <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-6 sm:p-7 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-olive-500/15 border border-olive-500/30 flex items-center justify-center text-olive-400 text-2xl mb-5">
                ⚡
              </div>
              <h4 className="text-base sm:text-lg font-bold text-cream-100">
                Offline-First Outbox Pattern
              </h4>
              <p className="text-stone-400 text-xs sm:text-sm mt-2.5 leading-relaxed">
                When internet drops during peak dinner rush, waiters can still open tables and record orders. Transactions are stored locally in IndexedDB and replayed idempotently once reconnected.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-6 sm:p-7 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400 text-2xl mb-5">
                📷
              </div>
              <h4 className="text-base sm:text-lg font-bold text-cream-100">
                Menu OCR Scanner
              </h4>
              <p className="text-stone-400 text-xs sm:text-sm mt-2.5 leading-relaxed">
                Snap a photo of your paper menu. Intelligent computer vision parses dishes, categories, prices in paise, and veg flags for 1-click database cataloging.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-stone-900/80 border border-stone-800 rounded-3xl p-6 sm:p-7 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400 text-2xl mb-5">
                🛡️
              </div>
              <h4 className="text-base sm:text-lg font-bold text-cream-100">
                Zero-Float Financial Math
              </h4>
              <p className="text-stone-400 text-xs sm:text-sm mt-2.5 leading-relaxed">
                All prices and tickets are computed strictly in integer paise with basis-points tax math. Historic invoices are never altered when menu prices change, backed by immutable snapshot records.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Operations Workflow */}
      <section className="px-4 sm:px-12 py-16 sm:py-20 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-xs font-bold uppercase tracking-widest text-gold-500">
            Role Architecture
          </h2>
          <h3 className="text-xl sm:text-3xl font-bold text-cream-50 mt-2 font-sans">
            Three Distinct Operational Views
          </h3>
          <p className="text-stone-400 text-xs sm:text-sm mt-2">
            Every staff member gets only the information and controls their shift requires.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {/* Owner Role */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-6 relative">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-400 bg-gold-500/10 px-2.5 py-1 rounded-md border border-gold-500/20">
              👑 Owner
            </span>
            <h4 className="text-base font-bold text-cream-100 mt-4">
              Full Executive Authority
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-300">
              <li className="flex items-start gap-2">
                <span className="text-gold-500">✓</span> Configure restaurant profile, GST and service charge rates
              </li>
              <li className="flex items-start gap-2">
                <span className="text-gold-500">✓</span> Edit snap-to-grid floor layouts with numeric coordinates
              </li>
              <li className="flex items-start gap-2">
                <span className="text-gold-500">✓</span> Scan paper menus with camera OCR for bulk dish import
              </li>
              <li className="flex items-start gap-2">
                <span className="text-gold-500">✓</span> Access daily sales, order frequency, and top-dish reporting
              </li>
            </ul>
          </div>

          {/* Manager Role */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-6 relative">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2.5 py-1 rounded-md border border-teal-500/20">
              💼 Manager
            </span>
            <h4 className="text-base font-bold text-cream-100 mt-4">
              Shift & Billing Supervisor
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-300">
              <li className="flex items-start gap-2">
                <span className="text-teal-400">✓</span> Oversee active tickets and table turnarounds
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">✓</span> Void dishes with required audit reasons and logging
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">✓</span> Apply authorized discounts and choose payment channels
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">✓</span> Settle bills to return tables to free status instantly
              </li>
            </ul>
          </div>

          {/* Waiter Role */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-3xl p-6 relative">
            <span className="text-[11px] font-bold uppercase tracking-wider text-olive-400 bg-olive-500/10 px-2.5 py-1 rounded-md border border-olive-500/20">
              🍽️ Waiter
            </span>
            <h4 className="text-base font-bold text-cream-100 mt-4">
              Speed & Precision on the Floor
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-300">
              <li className="flex items-start gap-2">
                <span className="text-olive-400">✓</span> High-contrast, large touch-target floor schematic
              </li>
              <li className="flex items-start gap-2">
                <span className="text-olive-400">✓</span> Quick category tabs, veg/non-veg flags, and instant search
              </li>
              <li className="flex items-start gap-2">
                <span className="text-olive-400">✓</span> Kitchen special notes per item (e.g. "less spicy")
              </li>
              <li className="flex items-start gap-2">
                <span className="text-olive-400">✓</span> Instant bill request triggering manager notification
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* How It Works Workflow */}
      <section className="px-4 sm:px-12 py-16 bg-charcoal-900/60 border-t border-stone-800">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gold-500">
              Workflow
            </h2>
            <h3 className="text-xl sm:text-2xl font-bold text-cream-50 mt-2 font-sans">
              From Table Seating to Settlement in 4 Steps
            </h3>
          </div>

          <div className="space-y-3.5 sm:space-y-4">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-gold-600/20 text-gold-400 font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h4 className="text-sm font-bold text-cream-100">Floor Selection</h4>
                <p className="text-xs text-stone-400 mt-1">
                  Waitstaff taps an open table on the visual floor plan. The interactive menu panel opens instantly.
                </p>
              </div>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-gold-600/20 text-gold-400 font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h4 className="text-sm font-bold text-cream-100">Ticket Composition</h4>
                <p className="text-xs text-stone-400 mt-1">
                  Dishes, quantities, and preparation notes are assembled into a running cart. Hitting "Send Order" automatically updates the table status to OCCUPIED.
                </p>
              </div>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-gold-600/20 text-gold-400 font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h4 className="text-sm font-bold text-cream-100">Live Management & Appending</h4>
                <p className="text-xs text-stone-400 mt-1">
                  Subsequent rounds are appended to the open order. Managers can adjust quantities or void items with an audit trail.
                </p>
              </div>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 sm:p-5 flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-gold-600/20 text-gold-400 font-bold flex items-center justify-center shrink-0">
                4
              </span>
              <div>
                <h4 className="text-sm font-bold text-cream-100">Bill Computation & Settlement</h4>
                <p className="text-xs text-stone-400 mt-1">
                  The server computes subtotals, GST, service charge, and discounts. Upon recording payment (Cash, UPI, or Card), a printable guest check is generated and the table is freed.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 sm:px-12 py-10 sm:py-12 border-t border-stone-800 text-center text-xs text-stone-500">
        <div className="flex items-center justify-center gap-2.5 mb-2">
          <img
            src="/logo.jpg"
            alt="ElegantSeats Logo"
            className="w-6 h-6 rounded-md object-contain border border-stone-800 bg-stone-100"
          />
          <span className="font-bold text-stone-300">ElegantSeats Restaurant OS</span>
        </div>
        <p>Production Multi-Tenant Architecture • Python FastAPI + React TypeScript + IndexedDB</p>
      </footer>
    </div>
  );
};
