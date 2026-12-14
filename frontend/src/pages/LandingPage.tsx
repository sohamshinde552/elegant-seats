import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-100 flex flex-col font-sans selection:bg-gold-600/30 selection:text-gold-200 overflow-x-hidden">
      {/* Sticky Minimal Navbar */}
      <header className="sticky top-0 z-40 bg-charcoal-950/80 backdrop-blur-xl border-b border-stone-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <img
              src="/logo.jpg"
              alt="ElegantSeats"
              className="w-9 h-9 rounded-xl object-contain bg-stone-100 border border-stone-700 shadow-md group-hover:scale-105 transition-transform duration-200"
            />
            <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-cream-50">
              ElegantSeats
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/floor"
                className="px-5 py-2 bg-[#B88632] hover:bg-[#a0742a] text-[#141311] font-bold rounded-full text-xs sm:text-sm transition-all duration-200 shadow-lg shadow-[#B88632]/20 min-h-[40px] flex items-center"
              >
                Open Console
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-stone-300 hover:text-cream-50 text-xs sm:text-sm font-semibold rounded-full border border-stone-800 hover:border-stone-700 transition-colors min-h-[40px] flex items-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2 bg-[#B88632] hover:bg-[#a0742a] text-[#141311] font-bold rounded-full text-xs sm:text-sm transition-all duration-200 shadow-lg shadow-[#B88632]/20 min-h-[40px] flex items-center"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Full-Bleed Asymmetric Hero Section */}
      <section className="relative min-h-[82vh] flex items-center border-b border-stone-800/80 overflow-hidden">
        {/* Background Restaurant Image behind the title */}
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 opacity-75"
          style={{ backgroundImage: "url('/hero-bg.avif')" }}
          aria-hidden="true"
        />
        {/* Vignette + Subtle Left Readability Scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 65% 45%, rgba(14,17,21,0.22) 0%, rgba(14,17,21,0.78) 75%, rgba(14,17,21,0.95) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-charcoal-950/80 via-charcoal-950/35 to-transparent"
          aria-hidden="true"
        />

        {/* Hero Content Grid (Asymmetric Left-Aligned + Live Floor Preview Right) */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stone-900/80 border border-gold-500/30 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-olive-500 animate-ping" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-gold-300">
                Hospitality Operating System
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-cream-50 leading-[1.05] drop-shadow-lg">
              Command the{' '}
              <span className="text-[#E5C07B]">
                Floor.
              </span>
            </h1>

            <p className="text-stone-300 text-base sm:text-lg max-w-xl leading-relaxed font-normal">
              Drag-and-drop table layouts, AI Vision menu import, instant kitchen sync, and tax-accurate billing—built for phones, tablets, and desktops.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={isAuthenticated ? '/floor' : '/register'}
                className="px-7 py-3.5 bg-[#B88632] hover:bg-[#a0742a] text-[#141311] font-bold rounded-full text-sm transition-all duration-200 shadow-xl shadow-[#B88632]/25 hover:-translate-y-0.5 min-h-[46px] flex items-center"
              >
                {isAuthenticated ? 'Go to Floor Console' : 'Launch Your Restaurant'}
              </Link>
              <Link
                to="/login"
                className="px-6 py-3.5 bg-stone-900/75 hover:bg-stone-800/90 backdrop-blur-md text-cream-100 font-semibold rounded-full text-sm border border-stone-700 transition-all duration-200 min-h-[46px] flex items-center"
              >
                Staff Sign In
              </Link>
            </div>
          </div>

          {/* Right Live Interactive Preview Card */}
          <div className="lg:col-span-5 hidden sm:block">
            <div className="bg-stone-900/80 backdrop-blur-xl border border-stone-700/70 rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Live Floor Pulse
                </span>
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-olive-400">
                  <span className="w-2 h-2 rounded-full bg-olive-500 animate-pulse" />
                  Synced
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-charcoal-950/90 border border-olive-600/50 flex flex-col items-center justify-between h-24">
                  <span className="text-[10px] text-stone-400 self-start">4 Seats</span>
                  <span className="text-2xl font-extrabold text-cream-50">T1</span>
                  <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-olive-600/25 text-stone-200 border border-olive-500/40">
                    FREE
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-charcoal-950/90 border border-gold-600/60 flex flex-col items-center justify-between h-24 shadow-lg shadow-gold-600/10">
                  <span className="text-[10px] text-stone-400 self-start">2 Seats</span>
                  <span className="text-2xl font-extrabold text-cream-50">T2</span>
                  <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-gold-600/25 text-gold-300 border border-gold-500/50">
                    OCCUPIED
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-charcoal-950/90 border border-tableBill/70 flex flex-col items-center justify-between h-24">
                  <span className="text-[10px] text-stone-400 self-start">6 Seats</span>
                  <span className="text-2xl font-extrabold text-cream-50">T3</span>
                  <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-tableBill/25 text-red-300 border border-tableBill/60">
                    BILL REQ
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-charcoal-950/70 border border-stone-800 flex items-center justify-between text-xs">
                <span className="text-stone-400">Gemini Vision Menu Import</span>
                <span className="text-gold-400 font-bold">Photo &rarr; Live Menu</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Capabilities Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 w-full space-y-12">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-400">
            Built for Service Speed
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-cream-50">
            Everything your floor needs, nothing it doesn&apos;t.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-6 rounded-3xl bg-stone-900/70 border border-stone-800 hover:border-gold-500/40 transition-all duration-200 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-400">01 / Floor</span>
            <h3 className="text-lg font-bold text-cream-100">Visual Layout Editor</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Drag-and-drop tables on desktop or tap-to-place on mobile, with automatic 1-cell walkway spacing and one-click Auto-Arrange.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-stone-900/70 border border-stone-800 hover:border-gold-500/40 transition-all duration-200 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-400">02 / Menu</span>
            <h3 className="text-lg font-bold text-cream-100">AI Vision &amp; CSV Import</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Snap a photo of any physical menu with Gemini Vision AI or upload a .csv/.xlsx spreadsheet to populate your catalog in seconds.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-stone-900/70 border border-stone-800 hover:border-gold-500/40 transition-all duration-200 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-400">03 / Kitchen</span>
            <h3 className="text-lg font-bold text-cream-100">Real-Time Sync &amp; Offline</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Orders sent from any waiter&apos;s phone appear instantly on the kitchen and manager screens, with offline outbox queuing if Wi-Fi drops.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-stone-900/70 border border-stone-800 hover:border-gold-500/40 transition-all duration-200 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold-400">04 / Billing</span>
            <h3 className="text-lg font-bold text-cream-100">Exact Tax &amp; PDF Receipts</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Integer-paise billing with configurable GST, service charge, discounts, and centered 80mm thermal/PDF receipt printing.
            </p>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-auto border-t border-stone-800/80 py-6 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>&copy; {new Date().getFullYear()} ElegantSeats. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-stone-300 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-stone-300 transition-colors">
              Register Restaurant
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
