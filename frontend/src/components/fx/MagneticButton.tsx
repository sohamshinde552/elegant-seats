import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  href?: string;
  className?: string;
  radius?: number;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  variant = 'primary',
  href,
  className = '',
  radius = 80,
  disabled,
  ...rest
}) => {
  const { reducedMotion, canHover } = useMotionPreferences();
  const ref = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, pulling: false });

  useEffect(() => {
    if (reducedMotion || !canHover || disabled) {
      setOffset({ x: 0, y: 0, pulling: false });
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;

      // Distance from button center
      const reach = Math.max(rect.width, rect.height) / 2 + 30;
      const dist = Math.hypot(dx, dy);
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

      if (dist < reach) {
        setOffset({
          x: clamp(dx * 0.15, 7),
          y: clamp(dy * 0.2, 6),
          pulling: true,
        });
      } else {
        setOffset((prev) => (prev.pulling || prev.x !== 0 || prev.y !== 0 ? { x: 0, y: 0, pulling: false } : prev));
      }
    };

    const handleMouseLeave = () => {
      setOffset({ x: 0, y: 0, pulling: false });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [reducedMotion, canHover, disabled, radius]);

  const baseStyles =
    'relative inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-full font-bold text-sm tracking-wide focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] select-none';

  const variantStyles = {
    primary:
      'bg-gradient-to-r from-[#c9a24d] to-[#e6c984] text-[#0a0f1c] shadow-[0_8px_24px_rgba(201,162,77,0.28)] hover:shadow-[0_10px_28px_rgba(201,162,77,0.42)]',
    secondary:
      'bg-[#11192c] text-[#e6c984] border border-[#c9a24d]/40 hover:border-[#e6c984] hover:bg-[#17213a]',
    ghost:
      'bg-transparent text-slate-200 border border-white/15 hover:border-white/30 hover:bg-white/5',
  }[variant];

  const transition = reducedMotion
    ? 'none'
    : offset.pulling
      ? 'transform 250ms cubic-bezier(.22,1,.36,1)'
      : 'transform 600ms cubic-bezier(.34,1.56,.64,1)';

  const outerStyle: React.CSSProperties = {
    transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
    transition,
  };

  const innerStyle: React.CSSProperties = {
    transform: `translate3d(${(offset.x * 0.5).toFixed(1)}px, ${(offset.y * 0.5).toFixed(1)}px, 0)`,
    transition,
  };

  if (href) {
    return (
      <a
        ref={(el) => {
          ref.current = el;
        }}
        href={href}
        style={outerStyle}
        className={`${baseStyles} ${variantStyles} ${className}`}
      >
        <span style={innerStyle} className="inline-flex items-center justify-center gap-2 pointer-events-none">
          {children}
        </span>
      </a>
    );
  }

  return (
    <button
      ref={(el) => {
        ref.current = el;
      }}
      type={rest.type ?? 'button'}
      disabled={disabled}
      style={outerStyle}
      className={`${baseStyles} ${variantStyles} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      {...rest}
    >
      <span style={innerStyle} className="inline-flex items-center justify-center gap-2 pointer-events-none">
        {children}
      </span>
    </button>
  );
};
