import React, { useRef, useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxDeg?: number;
  disabled?: boolean;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxDeg = 10,
  disabled = false,
}) => {
  const { reducedMotion, canHover } = useMotionPreferences();
  const ref = useRef<HTMLDivElement>(null);
  const [rot, setRot] = useState({ rx: 0, ry: 0, active: false });

  const isEnabled = !disabled && !reducedMotion && canHover;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEnabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1
    const ry = (px - 0.5) * 2 * maxDeg;
    const rx = (0.5 - py) * 2 * maxDeg;
    setRot({ rx, ry, active: true });
  };

  const handlePointerLeave = () => {
    if (!isEnabled) return;
    setRot({ rx: 0, ry: 0, active: false });
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative rounded-2xl bg-gradient-to-br from-[#10182b] to-[#0b1120] border border-white/10 ${className}`}
      style={{
        transformStyle: isEnabled ? 'preserve-3d' : undefined,
        transform: isEnabled
          ? `perspective(1000px) rotateX(${rot.rx.toFixed(2)}deg) rotateY(${rot.ry.toFixed(2)}deg)`
          : undefined,
        transition: isEnabled
          ? rot.active
            ? 'transform 100ms ease-out'
            : 'transform 500ms cubic-bezier(.34,1.56,.64,1)'
          : undefined,
      }}
    >
      {children}
    </div>
  );
};
