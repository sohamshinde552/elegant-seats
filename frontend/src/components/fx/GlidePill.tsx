import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

export interface GlidePillItem {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface GlidePillProps {
  items: GlidePillItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  pillClassName?: string;
  tabClassName?: string;
  ariaLabel?: string;
}

interface PillRect {
  left: number;
  width: number;
  top: number;
  height: number;
}

export const GlidePill: React.FC<GlidePillProps> = ({
  items,
  activeId,
  onChange,
  className = '',
  pillClassName = '',
  tabClassName = '',
  ariaLabel = 'Navigation tabs',
}) => {
  const { reducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevIdRef = useRef<string>(activeId);
  const activeIdRef = useRef<string>(activeId);
  activeIdRef.current = activeId;
  const timersRef = useRef<number[]>([]);

  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    top: number;
    height: number;
    transition: string;
    opacity: number;
  }>({
    left: 0,
    width: 0,
    top: 4,
    height: 36,
    transition: 'none',
    opacity: 0,
  });

  const measureTab = useCallback((id: string): PillRect | null => {
    const container = containerRef.current;
    const el = tabRefs.current[id];
    if (!container || !el) return null;
    return {
      left: el.offsetLeft,
      width: el.offsetWidth,
      top: el.offsetTop,
      height: el.offsetHeight,
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useLayoutEffect(() => {
    const rect = measureTab(activeId);
    if (!rect) return;

    const prevId = prevIdRef.current;
    if (prevId === activeId || reducedMotion) {
      prevIdRef.current = activeId;
      setPillStyle({
        ...rect,
        transition: reducedMotion ? 'none' : 'transform 250ms ease, width 250ms ease',
        opacity: 1,
      });
      return;
    }

    const prevRect = measureTab(prevId);
    prevIdRef.current = activeId;

    if (!prevRect) {
      setPillStyle({ ...rect, transition: 'none', opacity: 1 });
      return;
    }

    clearTimers();

    // Phase 1: STRETCH to cover both old and new tab (180ms, ease-out)
    const minLeft = Math.min(prevRect.left, rect.left);
    const maxRight = Math.max(prevRect.left + prevRect.width, rect.left + rect.width);
    const stretchedWidth = maxRight - minLeft;

    setPillStyle({
      left: minLeft,
      width: stretchedWidth,
      top: rect.top,
      height: rect.height,
      transition: 'left 180ms ease-out, width 180ms ease-out, top 180ms ease-out, height 180ms ease-out',
      opacity: 1,
    });

    // Phase 2: SHRINK onto the new tab (350ms, cubic-bezier(.34,1.4,.64,1))
    const timer = window.setTimeout(() => {
      const latestRect = measureTab(activeId) ?? rect;
      setPillStyle({
        left: latestRect.left,
        width: latestRect.width,
        top: latestRect.top,
        height: latestRect.height,
        transition:
          'left 350ms cubic-bezier(.34,1.4,.64,1), width 350ms cubic-bezier(.34,1.4,.64,1), top 350ms cubic-bezier(.34,1.4,.64,1), height 350ms cubic-bezier(.34,1.4,.64,1)',
        opacity: 1,
      });
    }, 175);

    timersRef.current.push(timer);
    return clearTimers;
  }, [activeId, measureTab, reducedMotion, items.length]);

  // Re-measure on resize and after fonts load (never on activeId change)
  useEffect(() => {
    const syncPosition = () => {
      const rect = measureTab(activeIdRef.current);
      if (!rect) return;
      setPillStyle((prev) => ({
        ...prev,
        ...rect,
        transition: 'none',
        opacity: 1,
      }));
    };

    window.addEventListener('resize', syncPosition);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(syncPosition);
      ro.observe(containerRef.current);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(syncPosition).catch(() => {});
    }

    return () => {
      window.removeEventListener('resize', syncPosition);
      ro?.disconnect();
    };
  }, [measureTab]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center p-[5px] rounded-full bg-white/[0.07] ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute rounded-full bg-[linear-gradient(135deg,#e6c984,#c9a24d)] shadow-[0_4px_14px_rgba(201,162,77,0.4)] pointer-events-none ${pillClassName}`}
        style={{
          left: pillStyle.left,
          width: pillStyle.width,
          top: pillStyle.top,
          height: pillStyle.height,
          transition: pillStyle.transition,
          opacity: pillStyle.opacity,
        }}
      />
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={`relative z-10 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-[0.9rem] font-semibold whitespace-nowrap transition-colors duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] ${
              isActive
                ? 'text-[#1a1405]'
                : 'text-[#a8a294] hover:text-[#f4efe6]'
            } ${item.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${tabClassName}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
