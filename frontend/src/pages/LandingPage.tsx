import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ButtonToProgress,
  ExpandSearch,
  GlidePill,
  HoldToConfirm,
  MagneticButton,
  OriginMenu,
  SkeletonHandoff,
  TiltCard,
  ToggleSquash,
  VelocityTilt,
} from '../components/fx';

type TableStatus = 'free' | 'occ' | 'bill';

interface DemoTable {
  id: string;
  label: string;
  seats: number;
  status: TableStatus;
}

const NEXT_STATUS: Record<TableStatus, TableStatus> = {
  free: 'occ',
  occ: 'bill',
  bill: 'free',
};

const STATUS_LABEL: Record<TableStatus, string> = {
  free: 'FREE',
  occ: 'OCCUPIED',
  bill: 'BILL REQ',
};

const STATUS_COLOR: Record<TableStatus, string> = {
  free: 'text-[#7fae6a] border-[#7fae6a]/55',
  occ: 'text-[#e6c984] border-[#e6c984]/55',
  bill: 'text-[#e0707a] border-[#e0707a]/55',
};

const ROLES: Record<'owner' | 'manager' | 'waiter', { can: string[]; cannot: string[] }> = {
  owner: {
    can: [
      'Set tax rates and service charge',
      'Add and remove staff accounts',
      'Edit floor layout, menu and prices',
      'Open sales reports',
      'Do everything a manager can',
    ],
    cannot: [],
  },
  manager: {
    can: [
      'Edit the floor layout and menu',
      'Take orders and change quantities',
      'Void items (saved in the audit log)',
      'Apply discounts and settle bills',
    ],
    cannot: ['Change restaurant tax settings', 'Manage staff accounts'],
  },
  waiter: {
    can: [
      'See the floor in a big, touch-friendly view',
      'Take orders and add notes like “less spicy”',
      'Request the bill for a table',
    ],
    cannot: ['Edit tables or the layout', 'Change prices', 'Void items'],
  },
};

const DEMO_DISHES = [
  { id: '1', emoji: '🟢', name: 'Paneer Tikka', cat: 'Starters', price: '₹320' },
  { id: '2', emoji: '🔴', name: 'Chicken Biryani', cat: 'Mains', price: '₹350' },
  { id: '3', emoji: '🟢', name: 'Dal Makhani', cat: 'Mains', price: '₹280' },
  { id: '4', emoji: '🟢', name: 'Butter Naan', cat: 'Breads', price: '₹60' },
];

function money(paise: number): string {
  return `₹${(paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  // Header nav GlidePill
  const [navSection, setNavSection] = useState('home');

  // Hero Live Floor Pulse
  const [tables, setTables] = useState<DemoTable[]>([
    { id: 't1', label: 'T1', seats: 4, status: 'free' },
    { id: 't2', label: 'T2', seats: 2, status: 'occ' },
    { id: 't3', label: 'T3', seats: 6, status: 'bill' },
  ]);

  // Roles GlidePill
  const [activeRole, setActiveRole] = useState<'owner' | 'manager' | 'waiter'>('owner');
  const [roleSwitching, setRoleSwitching] = useState(false);

  // Menu-from-photo demo
  const [menuSearch, setMenuSearch] = useState('');
  const [menuLoading, setMenuLoading] = useState(false);

  // Billing demo (integer paise: ₹1,850.00 = 185000 paise, 5% service = 9250 paise)
  const [gstPercent, setGstPercent] = useState(18);
  const subtotalPaise = 185000;
  const servicePaise = 9250;
  const gstPaise = Math.round((subtotalPaise * gstPercent * 100) / 10000);
  const totalPaise = subtotalPaise + gstPaise + servicePaise;

  // Offline demo
  const [offlineMode, setOfflineMode] = useState(true);
  const [kitchenSync, setKitchenSync] = useState(false);

  // Scroll reveal observer
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !('IntersectionObserver' in window)) return;
    const els = root.querySelectorAll('.rv');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('opacity-100', 'translate-y-0');
            entry.target.classList.remove('opacity-0', 'translate-y-6');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const filteredDishes = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return DEMO_DISHES;
    return DEMO_DISHES.filter(
      (d) => d.name.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q)
    );
  }, [menuSearch]);

  const scrollToSection = (id: string) => {
    setNavSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRoleChange = (id: string) => {
    setRoleSwitching(true);
    setTimeout(() => {
      setActiveRole(id as 'owner' | 'manager' | 'waiter');
      setRoleSwitching(false);
    }, 180);
  };

  const cycleTable = (id: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: NEXT_STATUS[t.status] } : t))
    );
  };

  const handleScanMenu = async () => {
    setMenuLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setMenuLoading(false);
  };

  return (
    <div
      ref={rootRef}
      className="min-h-screen text-[#f4efe6] font-['Manrope',system-ui,sans-serif] overflow-x-clip leading-relaxed"
      style={{
        background:
          'radial-gradient(900px 600px at 78% 8%, rgba(201,162,77,.16), transparent 60%), #0d1117',
      }}
    >
      {/* HEADER */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-[5vw] py-3 bg-[#0d1117]/85 backdrop-blur-md border-b border-white/[0.12]">
        <div className="font-['Playfair_Display',Georgia,serif] font-extrabold text-[1.4rem] whitespace-nowrap flex items-center">
          <img
            src="/favicon.jpg"
            alt="ElegantSeats"
            className="w-9 h-9 rounded-[10px] object-contain mr-2.5"
          />
          ElegantSeats
        </div>

        <nav className="hidden md:flex items-center" aria-label="Sections">
          <GlidePill
            ariaLabel="Sections"
            activeId={navSection}
            onChange={scrollToSection}
            className="rounded-full bg-white/[0.07] border-0 p-[5px]"
            pillClassName="rounded-full"
            tabClassName="rounded-full px-4 py-2.5 text-[0.9rem]"
            items={[
              { id: 'home', label: 'Home' },
              { id: 'how', label: 'How it works' },
              { id: 'roles', label: 'Roles' },
              { id: 'menu', label: 'Menu AI' },
              { id: 'bill', label: 'Billing' },
              { id: 'offline', label: 'Offline' },
            ]}
          />
        </nav>

        <MagneticButton
          variant="primary"
          onClick={() => navigate('/register')}
          className="hidden sm:inline-flex rounded-full px-7 py-3.5 text-base bg-gradient-to-br from-[#e6c984] to-[#c9a24d] text-[#1a1405] border-0 shadow-[0_10px_30px_rgba(201,162,77,0.3)]"
        >
          Get Started
        </MagneticButton>
      </header>

      {/* HERO */}
      <section
        id="home"
        className="max-w-[1200px] mx-auto px-[5vw] pt-[8vh] pb-[2vh] grid lg:grid-cols-[1.1fr_1fr] gap-[4vw] items-center"
      >
        <div>
          <span className="inline-block border border-white/[0.12] rounded-full px-[18px] py-[9px] text-[0.75rem] tracking-[0.18em] font-bold text-[#f4efe6]">
            HOSPITALITY OPERATING SYSTEM
          </span>
          <h1 className="font-['Playfair_Display',Georgia,serif] font-extrabold text-[clamp(3rem,7.5vw,6rem)] leading-[0.98] my-[22px] text-[#f4efe6]">
            Command the <em className="text-[#e6c984] not-italic">Floor.</em>
          </h1>
          <p className="text-[#a8a294] text-[1.15rem] max-w-[36em]">
            ElegantSeats is one app for running a restaurant floor. See every table, take orders on
            a phone, and print the right bill. It keeps working even when the Wi-Fi drops.
          </p>
          <div className="flex gap-[14px] flex-wrap mt-[26px]">
            <MagneticButton
              variant="primary"
              onClick={() => navigate('/register')}
              className="rounded-full px-7 py-[15px] min-h-[48px] text-base font-bold bg-gradient-to-br from-[#e6c984] to-[#c9a24d] text-[#1a1405] border-0 shadow-[0_10px_30px_rgba(201,162,77,0.3)]"
            >
              Launch Your Restaurant
            </MagneticButton>
            <MagneticButton
              variant="secondary"
              onClick={() => navigate('/login')}
              className="rounded-full px-7 py-[15px] min-h-[48px] text-base font-bold bg-white/[0.05] text-[#f4efe6] border border-white/[0.12] hover:border-white/25"
            >
              Staff Sign In
            </MagneticButton>
          </div>
        </div>

        {/* Live Floor Pulse TiltCard */}
        <div style={{ perspective: '1000px' }}>
          <TiltCard
            maxDeg={10}
            className="p-[22px] rounded-[24px] border border-white/[0.12] shadow-[0_40px_70px_rgba(0,0,0,0.5)] bg-[linear-gradient(145deg,#1b212b,#12171f)]"
          >
            <div
              className="relative z-30 flex justify-between items-center gap-2 text-[#a8a294] font-bold tracking-[0.08em] text-[0.82rem]"
              style={{ transform: 'translateZ(30px)' }}
            >
              <span className="truncate">LIVE FLOOR PULSE</span>
              <span className="inline-flex items-center shrink-0">
                <i className="inline-block w-[9px] h-[9px] rounded-full bg-[#7fae6a] mr-2 animate-pulse" />
                Synced
              </span>
              <div style={{ transform: 'translateZ(60px)' }}>
                <OriginMenu
                  trigger={<span className="text-xl leading-none">⋯</span>}
                  triggerAriaLabel="Table actions"
                  items={[
                    { id: 'add', label: 'Add table', onSelect: () => {} },
                    { id: 'rename', label: 'Rename', onSelect: () => {} },
                    { id: 'merge', label: 'Merge tables', onSelect: () => {} },
                    { id: 'delete', label: 'Delete', danger: true, onSelect: () => {} },
                  ]}
                />
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-[14px] my-[18px]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => cycleTable(t.id)}
                  className={`rounded-[16px] py-[14px] px-2 text-center bg-[#0f141b] border cursor-pointer shadow-[0_18px_26px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-[1.04] ${STATUS_COLOR[t.status]}`}
                  style={{ transform: 'translateZ(60px)' }}
                >
                  <small className="block text-[#a8a294] text-xs">{t.seats} Seats</small>
                  <b className="block text-[1.9rem] my-[2px] mb-[6px] text-[#f4efe6] font-bold">
                    {t.label}
                  </b>
                  <u className="no-underline text-[0.68rem] font-extrabold px-[9px] py-[4px] rounded-[7px] border border-current">
                    {STATUS_LABEL[t.status]}
                  </u>
                </button>
              ))}
            </div>

            <div
              className="flex justify-between gap-2 px-[15px] py-[13px] border border-white/[0.12] rounded-[13px] text-[#a8a294] text-[0.92rem]"
              style={{ transform: 'translateZ(40px)' }}
            >
              <span>Gemini Vision Menu Import</span>
              <b className="text-[#e6c984]">Photo → Live Menu</b>
            </div>
          </TiltCard>
        </div>
      </section>

      {/* BENEFIT CHIPS */}
      <section className="max-w-[1200px] mx-auto px-[5vw] pt-[2vh] pb-[2vh]">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-[14px] mt-[6vh]">
          {[
            { big: '3 roles', desc: 'Owner, manager and waiter each see only what they need.' },
            { big: '1 photo', desc: 'Snap your paper menu and get a ready digital menu.' },
            { big: '0 lost orders', desc: 'Orders are saved on the device if the internet drops.' },
            { big: 'Exact bills', desc: 'The server does the final maths, so totals are always right.' },
          ].map((c) => (
            <div
              key={c.big}
              className="border border-white/[0.12] rounded-[16px] p-[18px] bg-white/[0.05]"
            >
              <b className="font-['Playfair_Display',Georgia,serif] text-[1.8rem] text-[#e6c984] block">
                {c.big}
              </b>
              <span className="text-[#a8a294] text-[0.95rem]">{c.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh] scroll-mt-24">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700">
          <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
            HOW IT WORKS
          </span>
          <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-3">
            From empty room to first bill in four steps
          </h2>
          <p className="text-[#a8a294] text-[1.1rem] max-w-[40em] mb-7">
            No training needed. If you can use a food delivery app, you can use ElegantSeats.
          </p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-[18px]">
            {[
              {
                n: '1',
                title: 'Draw your floor',
                desc: 'Drag tables into place, set how many chairs each has, and give each a big, clear number.',
              },
              {
                n: '2',
                title: 'Add your menu',
                desc: 'Take a photo of the menu card, or upload an Excel or CSV file. Fix anything by hand.',
              },
              {
                n: '3',
                title: 'Take orders',
                desc: 'Tap a table, tap dishes, add notes like “less spicy”. The kitchen sees it straight away.',
              },
              {
                n: '4',
                title: 'Settle the bill',
                desc: 'Preview the bill with tax, add a discount if needed, settle it and print a receipt.',
              },
            ].map((s) => (
              <div
                key={s.n}
                className="border border-white/[0.12] rounded-[18px] p-[22px] bg-white/[0.05]"
              >
                <em className="font-extrabold text-[0.8rem] text-[#1a1405] bg-[#e6c984] rounded-full w-[30px] h-[30px] grid place-items-center not-italic mb-3">
                  {s.n}
                </em>
                <h3 className="font-['Playfair_Display',Georgia,serif] text-[1.25rem] mb-1.5">
                  {s.title}
                </h3>
                <p className="m-0 text-[#a8a294]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SIX TILTCARD FEATURES */}
      <section className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh]">
        <div
          className="rv opacity-0 translate-y-6 transition-all duration-700 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5"
          style={{ perspective: '1000px' }}
        >
          {[
            {
              title: 'Visual floor map',
              desc: 'Every table shows FREE, OCCUPIED or BILL REQ, so staff see the whole room at a glance.',
            },
            {
              title: 'AI menu scan',
              desc: 'Gemini reads your menu photo and pulls out categories, dish names, prices and veg or non-veg tags.',
            },
            {
              title: 'Works offline',
              desc: 'Open the app even with no internet. Orders wait on the device and send themselves later.',
            },
            {
              title: 'Safe by design',
              desc: 'Each restaurant’s data is kept separate, and every void or discount is written to a log.',
            },
            {
              title: 'Daily sales reports',
              desc: 'See what sold, which tables were busy and how much you earned today.',
            },
            {
              title: 'Made for phones',
              desc: 'Large buttons, high contrast and a layout that fits small screens as well as big ones.',
            },
          ].map((f) => (
            <TiltCard
              key={f.title}
              maxDeg={8}
              className="p-[22px] rounded-[24px] border border-white/[0.12] bg-[linear-gradient(145deg,#1b212b,#12171f)] shadow-[0_40px_70px_rgba(0,0,0,0.5)]"
            >
              <h3
                className="font-['Playfair_Display',Georgia,serif] text-[1.3rem] mb-1.5"
                style={{ transform: 'translateZ(36px)' }}
              >
                {f.title}
              </h3>
              <p className="m-0 text-[#a8a294]" style={{ transform: 'translateZ(18px)' }}>
                {f.desc}
              </p>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* ROLES SECTION */}
      <section id="roles" className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh] scroll-mt-24">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700">
          <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
            WHO USES IT
          </span>
          <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-3">
            Everyone gets the right tools
          </h2>
          <p className="text-[#a8a294] text-[1.1rem] max-w-[40em] mb-7">
            Tap a role to see what that person can and cannot do.
          </p>

          <GlidePill
            ariaLabel="Restaurant roles"
            activeId={activeRole}
            onChange={handleRoleChange}
            className="rounded-full bg-white/[0.07] border-0 p-[5px]"
            pillClassName="rounded-full"
            tabClassName="rounded-full px-4 py-2.5 text-[0.9rem]"
            items={[
              { id: 'owner', label: 'Owner' },
              { id: 'manager', label: 'Manager' },
              { id: 'waiter', label: 'Waiter' },
            ]}
          />

          <div
            className={`grid md:grid-cols-2 gap-[18px] mt-5 transition-all duration-200 ${
              roleSwitching ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'
            }`}
          >
            <ul className="list-none m-0 p-5 border border-white/[0.12] rounded-[18px] bg-white/[0.05]">
              <h4 className="m-0 mb-1.5 text-[0.78rem] tracking-[0.14em] text-[#a8a294] font-bold">
                CAN DO
              </h4>
              {ROLES[activeRole].can.map((item) => (
                <li key={item} className="py-[7px] pl-7 relative text-[#f4efe6]">
                  <span className="absolute left-0 text-[#7fae6a] font-extrabold">✓</span>
                  {item}
                </li>
              ))}
            </ul>

            {ROLES[activeRole].cannot.length > 0 && (
              <ul className="list-none m-0 p-5 border border-white/[0.12] rounded-[18px] bg-white/[0.05]">
                <h4 className="m-0 mb-1.5 text-[0.78rem] tracking-[0.14em] text-[#a8a294] font-bold">
                  CANNOT DO
                </h4>
                {ROLES[activeRole].cannot.map((item) => (
                  <li key={item} className="py-[7px] pl-7 relative text-[#f4efe6]">
                    <span className="absolute left-0 text-[#e0707a] font-extrabold">✕</span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* MENU FROM A PHOTO */}
      <section id="menu" className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh] scroll-mt-24">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700 grid md:grid-cols-2 gap-6 items-start">
          <div>
            <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
              MENU FROM A PHOTO
            </span>
            <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-3">
              Skip the typing
            </h2>
            <p className="text-[#a8a294] text-[1.1rem] max-w-[40em]">
              Photograph your menu card and ElegantSeats reads it for you. It finds each dish, its
              price and whether it is veg or non-veg. You can also upload a CSV or Excel file. Try
              it on the right.
            </p>
          </div>

          <div className="border border-white/[0.12] rounded-[20px] p-5 bg-[#141a22]">
            <div className="flex gap-2.5 items-center justify-between mb-[14px]">
              <ExpandSearch
                value={menuSearch}
                onChange={setMenuSearch}
                placeholder="Search dishes"
                ariaLabel="Search dishes"
                className="rounded-full bg-white/[0.07] border-0"
              />
              <ButtonToProgress
                label="Scan menu photo"
                doneLabel="4 dishes found"
                onClick={handleScanMenu}
                className="rounded-full"
              />
            </div>

            <SkeletonHandoff loading={menuLoading} rows={4} rowHeightClass="h-[46px]">
              <div className="space-y-[5px]">
                {filteredDishes.map((d) => (
                  <div
                    key={d.id}
                    className="h-[46px] rounded-[12px] flex justify-between items-center px-[14px] bg-white/[0.05]"
                  >
                    <b className="font-semibold text-[#f4efe6]">
                      {d.emoji} {d.name}{' '}
                      <span className="text-[#a8a294] text-[0.85rem] font-normal">{d.cat}</span>
                    </b>
                    <em className="not-italic text-[#e6c984] font-bold">{d.price}</em>
                  </div>
                ))}
              </div>
            </SkeletonHandoff>
          </div>
        </div>
      </section>

      {/* BILLING DEMO */}
      <section id="bill" className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh] scroll-mt-24">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700 grid md:grid-cols-2 gap-6 items-start">
          <div>
            <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
              BILLS YOU CAN TRUST
            </span>
            <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-3">
              The maths is always right
            </h2>
            <p className="text-[#a8a294] text-[1.1rem] max-w-[40em]">
              Drag the slider to change the GST rate. Money is stored as whole numbers (₹10.50 is
              kept as 1050 paise), so there are no rounding surprises. The phone shows a preview,
              and the server calculates the final bill.
            </p>
          </div>

          <div className="border border-white/[0.12] rounded-[20px] p-5 bg-[#141a22]">
            <VelocityTilt
              label="GST rate"
              min={0}
              max={28}
              step={1}
              value={gstPercent}
              onChange={setGstPercent}
              formatValue={(v) => `${v}%`}
            />
            <div className="flex justify-between py-[9px] text-[#a8a294] border-b border-white/[0.12]">
              <span>Subtotal</span>
              <span>₹1,850.00</span>
            </div>
            <div className="flex justify-between py-[9px] text-[#a8a294] border-b border-white/[0.12]">
              <span>GST {gstPercent}%</span>
              <span>{money(gstPaise)}</span>
            </div>
            <div className="flex justify-between py-[9px] text-[#a8a294] border-b border-white/[0.12]">
              <span>Service charge 5%</span>
              <span>₹92.50</span>
            </div>
            <div className="flex justify-between py-[9px] text-[#f4efe6] font-extrabold text-[1.25rem]">
              <span>Total</span>
              <span>{money(totalPaise)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* OFFLINE DEMO */}
      <section
        id="offline"
        className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh] scroll-mt-24"
      >
        <div className="rv opacity-0 translate-y-6 transition-all duration-700 grid md:grid-cols-2 gap-6 items-start">
          <div>
            <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
              NEVER MISS AN ORDER
            </span>
            <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-3">
              Wi-Fi down? Keep serving.
            </h2>
            <p className="text-[#a8a294] text-[1.1rem] max-w-[40em]">
              When the internet drops, orders are saved on the device with a unique ID. When it
              returns, they are sent once, never twice. Press and hold the button to settle a bill.
              The hold stops accidental taps.
            </p>
          </div>

          <div className="border border-white/[0.12] rounded-[20px] p-5 bg-[#141a22]">
            <div className="py-[13px] border-b border-white/[0.12]">
              <ToggleSquash
                checked={offlineMode}
                onChange={setOfflineMode}
                label="Offline mode"
                description="Save orders on this device"
              />
            </div>
            <div className="py-[13px] border-b border-white/[0.12]">
              <ToggleSquash
                checked={kitchenSync}
                onChange={setKitchenSync}
                label="Kitchen sync"
                description="Send orders to the kitchen live"
              />
            </div>
            <HoldToConfirm
              label="Hold to settle Table 3"
              holdingLabel="Keep holding…"
              doneLabel="Table 3 settled ✓"
              variant="gold"
              onConfirm={() => {}}
              className="w-full mt-4 h-[52px] rounded-[14px]"
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[1200px] mx-auto px-[5vw] pt-[9vh] pb-[2vh]">
        <div className="rv opacity-0 translate-y-6 transition-all duration-700">
          <span className="text-[0.75rem] tracking-[0.18em] font-bold text-[#e6c984]">
            IN SIMPLE WORDS
          </span>
          <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.1] mt-[10px] mb-7">
            Questions, answered plainly
          </h2>

          {[
            {
              q: 'What does “works offline” mean?',
              a: 'The app opens and takes orders even with no internet. Orders wait on your device and are sent when you are back online.',
            },
            {
              q: 'Why are prices stored in paise?',
              a: 'Computers can make tiny errors with decimals. Whole numbers never do, so your bills always add up exactly.',
            },
            {
              q: 'Can staff change prices or delete items?',
              a: 'Waiters cannot. Managers can void items, and each void is saved in an audit log so you can see who did what.',
            },
            {
              q: 'Is my restaurant’s data private?',
              a: 'Yes. Each restaurant’s data is kept apart from every other restaurant, and login tokens are never kept in the browser’s open storage.',
            },
          ].map((item) => (
            <details
              key={item.q}
              className="border border-white/[0.12] rounded-[14px] px-[18px] py-4 mb-2.5 bg-white/[0.05]"
            >
              <summary className="font-bold cursor-pointer text-[#f4efe6]">{item.q}</summary>
              <p className="mt-2.5 mb-0 text-[#a8a294]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <div className="rv opacity-0 translate-y-6 transition-all duration-700 text-center pt-[12vh] pb-[8vh] px-[5vw]">
        <h2 className="font-['Playfair_Display',Georgia,serif] text-[clamp(2rem,4.5vw,3.2rem)] mb-5">
          Ready to run a smoother floor?
        </h2>
        <div className="flex gap-[14px] flex-wrap justify-center">
          <MagneticButton
            variant="primary"
            onClick={() => navigate('/register')}
            className="rounded-full px-7 py-[15px] min-h-[48px] text-base font-bold bg-gradient-to-br from-[#e6c984] to-[#c9a24d] text-[#1a1405] border-0 shadow-[0_10px_30px_rgba(201,162,77,0.3)]"
          >
            Launch Your Restaurant
          </MagneticButton>
          <MagneticButton
            variant="secondary"
            onClick={() => navigate('/login')}
            className="rounded-full px-7 py-[15px] min-h-[48px] text-base font-bold bg-white/[0.05] text-[#f4efe6] border border-white/[0.12] hover:border-white/25"
          >
            Staff Sign In
          </MagneticButton>
        </div>
      </div>

      <footer className="text-center text-[#a8a294] px-[5vw] pb-[6vh] text-[0.9rem]">
        © ElegantSeats — Demo login: owner, manager or waiter
      </footer>
    </div>
  );
};
