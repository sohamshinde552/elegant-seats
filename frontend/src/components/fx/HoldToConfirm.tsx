import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useMotionPreferences } from './useMotionPreferences';

interface HoldToConfirmProps {
  onConfirm: () => void | Promise<void>;
  label: string;
  holdingLabel?: string;
  doneLabel?: string;
  durationMs?: number;
  variant?: 'danger' | 'gold';
  disabled?: boolean;
  className?: string;
  resetAfterMs?: number;
}

export const HoldToConfirm: React.FC<HoldToConfirmProps> = ({
  onConfirm,
  label,
  holdingLabel = 'Keep holding…',
  doneLabel = 'done',
  durationMs = 1000,
  variant = 'danger',
  disabled = false,
  className = '',
  resetAfterMs = 2000,
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const holdingRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const complete = useCallback(async () => {
    stopRaf();
    holdingRef.current = false;
    setHolding(false);
    setProgress(1);
    setDone(true);
    try {
      await onConfirm();
    } finally {
      if (resetAfterMs > 0) {
        resetTimerRef.current = window.setTimeout(() => {
          setDone(false);
          setProgress(0);
        }, resetAfterMs);
      }
    }
  }, [onConfirm, resetAfterMs]);

  const startHold = useCallback(() => {
    if (disabled || done || holdingRef.current) return;
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (reducedMotion) {
      void complete();
      return;
    }

    holdingRef.current = true;
    setHolding(true);
    startTimeRef.current = performance.now() - progress * durationMs;

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const elapsed = now - startTimeRef.current;
      const next = Math.min(1, elapsed / durationMs);
      setProgress(next);
      if (next >= 1) {
        void complete();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, done, reducedMotion, complete, progress, durationMs]);

  const cancelHold = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    stopRaf();

    const retreatStart = performance.now();
    const startProgress = progress;
    const retreatDuration = Math.max(150, startProgress * 350);

    const retreat = (now: number) => {
      if (holdingRef.current) return;
      const t = Math.min(1, (now - retreatStart) / retreatDuration);
      const next = startProgress * (1 - t);
      setProgress(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(retreat);
      } else {
        setProgress(0);
      }
    };

    rafRef.current = requestAnimationFrame(retreat);
  }, [progress]);

  useEffect(() => {
    return () => {
      stopRaf();
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      cancelHold();
    }
  };

  const baseBg =
    variant === 'gold'
      ? 'bg-[#131c31] border-[#c9a24d]/40 text-[#e6c984]'
      : 'bg-[#1a1320] border-rose-500/40 text-rose-200';

  const fillBg =
    variant === 'gold'
      ? 'bg-gradient-to-r from-[#c9a24d] to-[#e6c984]'
      : 'bg-gradient-to-r from-rose-600 to-rose-500';

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      aria-label={`${label} (hold for 1 second to confirm)`}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border font-semibold text-sm select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] transition-colors ${
        done
          ? 'bg-emerald-600 border-emerald-400 text-white'
          : baseBg
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {!done && (
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 ${fillBg} opacity-90 pointer-events-none`}
          style={{
            width: '100%',
            transform: `scaleX(${progress})`,
            transformOrigin: 'left center',
          }}
        />
      )}
      <span
        className={`relative z-10 inline-flex items-center gap-2 ${
          progress > 0.5 && variant === 'gold' && !done ? 'text-[#0a0f1c]' : ''
        }`}
      >
        {done ? (
          <>
            <Check className="w-4 h-4" />
            <span>{doneLabel}</span>
          </>
        ) : holding ? (
          <span>{holdingLabel}</span>
        ) : (
          <span>{label}</span>
        )}
      </span>
    </button>
  );
};
