import React from 'react';
import { useMotionPreferences } from './useMotionPreferences';

interface SkeletonHandoffProps {
  loading: boolean;
  rows?: number;
  rowHeightClass?: string;
  children: React.ReactNode;
  className?: string;
}

export const SkeletonHandoff: React.FC<SkeletonHandoffProps> = ({
  loading,
  rows = 3,
  rowHeightClass = 'h-14',
  children,
  className = '',
}) => {
  const { reducedMotion } = useMotionPreferences();

  return (
    <div className={`relative ${className}`}>
      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading content">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className={`${rowHeightClass} w-full rounded-xl bg-[#111a2e] border border-white/5 overflow-hidden relative`}
            >
              {!reducedMotion && (
                <div
                  className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-[#c9a24d]/10 to-transparent"
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div
          className={
            reducedMotion
              ? ''
              : 'animate-[handoffIn_500ms_cubic-bezier(.22,1,.36,1)_both]'
          }
        >
          {children}
        </div>
      )}
    </div>
  );
};
