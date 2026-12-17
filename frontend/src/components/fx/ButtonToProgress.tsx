import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useMotionPreferences } from './useMotionPreferences';

type Phase = 'idle' | 'progress' | 'done';

interface ButtonToProgressProps {
  onClick?: () => void | Promise<unknown>;
  label: string;
  doneLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  className?: string;
  resetAfterMs?: number;
}

export const ButtonToProgress: React.FC<ButtonToProgressProps> = ({
  onClick,
  label,
  doneLabel = 'done',
  durationMs = 1100,
  disabled = false,
  className = '',
  resetAfterMs = 2200,
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [phase, setPhase] = useState<Phase>('idle');
  const [fill, setFill] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const handleClick = async () => {
    if (disabled || phase !== 'idle') return;
    clearTimers();

    if (reducedMotion) {
      await onClick?.();
      setPhase('done');
      if (resetAfterMs > 0) {
        timersRef.current.push(window.setTimeout(() => setPhase('idle'), resetAfterMs));
      }
      return;
    }

    setPhase('progress');
    setFill(0);

    // Trigger fill animation on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setFill(100));
    });

    const minWait = new Promise((resolve) => {
      timersRef.current.push(window.setTimeout(resolve, durationMs));
    });

    try {
      await Promise.all([Promise.resolve(onClick?.()), minWait]);
      setPhase('done');
      if (resetAfterMs > 0) {
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase('idle');
            setFill(0);
          }, resetAfterMs)
        );
      }
    } catch {
      setPhase('idle');
      setFill(0);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || phase === 'progress'}
      onClick={handleClick}
      aria-live="polite"
      className={`relative inline-flex items-center justify-center min-h-[44px] font-semibold text-sm select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] overflow-hidden ${
        phase === 'idle'
          ? 'px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a24d] to-[#e6c984] text-[#0a0f1c] shadow-[0_6px_20px_rgba(201,162,77,0.28)]'
          : phase === 'progress'
            ? 'w-44 h-[14px] min-h-[14px] my-[15px] rounded-full bg-[#152038] border border-[#c9a24d]/40'
            : 'px-5 py-2.5 rounded-full bg-emerald-600 text-white border border-emerald-400'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      style={{
        transition: reducedMotion
          ? 'none'
          : 'all 320ms cubic-bezier(.34,1.4,.64,1)',
      }}
    >
      {phase === 'idle' && <span>{label}</span>}
      {phase === 'progress' && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#c9a24d] to-[#e6c984] rounded-full"
          style={{
            width: `${fill}%`,
            transition: reducedMotion ? 'none' : `width ${durationMs}ms cubic-bezier(.22,1,.36,1)`,
          }}
        />
      )}
      {phase === 'done' && (
        <span className="inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" />
          <span>{doneLabel}</span>
        </span>
      )}
    </button>
  );
};
