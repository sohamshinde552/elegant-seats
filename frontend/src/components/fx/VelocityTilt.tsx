import React, { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

interface VelocityTiltProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  label?: string;
  className?: string;
}

export const VelocityTilt: React.FC<VelocityTiltProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue = (v) => `${v}%`,
  label = 'Slider',
  className = '',
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [tilt, setTilt] = useState(0);
  const lastValueRef = useRef(value);
  const lastTimeRef = useRef(performance.now());
  const settleTimerRef = useRef<number | null>(null);

  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    const now = performance.now();
    const dt = Math.max(8, now - lastTimeRef.current);
    const dv = next - lastValueRef.current;

    lastValueRef.current = next;
    lastTimeRef.current = now;

    if (!reducedMotion) {
      const range = Math.max(1, max - min);
      const velocity = (dv / range) * (1000 / dt); // normalized units/sec
      const clampedTilt = Math.max(-28, Math.min(28, velocity * 14));
      setTilt(clampedTilt);

      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(() => {
        setTilt(0);
      }, 90);
    }

    onChange(next);
  };

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  return (
    <div className={`w-full ${className}`}>
      <div className="relative pt-10 pb-2">
        <div
          aria-hidden="true"
          className="absolute top-0 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#c9a24d] to-[#e6c984] text-[#0a0f1c] text-xs font-bold shadow-md pointer-events-none whitespace-nowrap"
          style={{
            left: `calc(${percent}% + ${8 - percent * 0.16}px)`,
            transform: `translateX(-50%) rotate(${reducedMotion ? 0 : tilt.toFixed(1)}deg)`,
            transformOrigin: 'bottom center',
            transition: reducedMotion
              ? 'none'
              : 'transform 260ms cubic-bezier(.34,1.56,.64,1)',
          }}
        >
          {formatValue(value)}
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          aria-label={label}
          className="w-full h-2 rounded-full appearance-none cursor-pointer bg-[#152038] accent-[#c9a24d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984]"
        />
      </div>
    </div>
  );
};
