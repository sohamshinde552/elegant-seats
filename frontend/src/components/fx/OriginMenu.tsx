import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

export interface OriginMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

interface OriginMenuProps {
  trigger: React.ReactNode;
  items: OriginMenuItem[];
  align?: 'left' | 'right';
  triggerAriaLabel?: string;
  className?: string;
}

export const OriginMenu: React.FC<OriginMenuProps> = ({
  trigger,
  items,
  align = 'right',
  triggerAriaLabel = 'Open menu',
  className = '',
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const originClass = align === 'right' ? 'origin-top-right right-0' : 'origin-top-left left-0';

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerAriaLabel}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] transition-colors"
      >
        {trigger}
      </button>

      <div
        role="menu"
        aria-hidden={!open}
        className={`absolute top-full mt-1.5 z-50 min-w-[176px] rounded-xl bg-[#0e1628] border border-[#c9a24d]/30 shadow-[0_16px_40px_rgba(0,0,0,0.55)] p-1.5 ${originClass} ${
          open ? 'pointer-events-auto opacity-100 scale-100' : 'pointer-events-none opacity-0 scale-[0.4]'
        }`}
        style={{
          transition: reducedMotion
            ? 'none'
            : 'transform 260ms cubic-bezier(.34,1.4,.64,1), opacity 180ms ease-out',
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              item.onSelect();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] ${
              item.danger
                ? 'text-rose-300 hover:bg-rose-500/15 hover:text-rose-200'
                : 'text-slate-200 hover:bg-[#c9a24d]/15 hover:text-[#e6c984]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
