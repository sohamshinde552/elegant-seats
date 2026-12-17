import React, { useState } from 'react';
import { useMotionPreferences } from './useMotionPreferences';

interface ToggleSquashProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const ToggleSquash: React.FC<ToggleSquashProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [pressed, setPressed] = useState(false);

  const knobWidth = pressed && !reducedMotion ? 32 : 22;
  // Track inner width: 52px - 4px padding each side = 44px usable;
  // When unchecked: left = 4px. When checked: left = 52 - 4 - knobWidth
  const knobLeft = checked ? 52 - 4 - knobWidth : 4;

  const handleToggle = () => {
    if (!disabled) onChange(!checked);
  };

  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      {(label || description) && (
        <div className="min-w-0">
          {label && <div className="text-sm font-medium text-white">{label}</div>}
          {description && <div className="text-xs text-slate-400 mt-0.5">{description}</div>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label ?? 'Toggle setting'}
        disabled={disabled}
        onClick={handleToggle}
        onPointerDown={() => !disabled && setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        className={`relative inline-flex items-center shrink-0 min-h-[44px] px-0 bg-transparent border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6c984] rounded-full ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <span
          className={`relative block w-[52px] h-[30px] rounded-full border transition-colors duration-200 ${
            checked
              ? 'bg-gradient-to-r from-[#c9a24d] to-[#e6c984] border-[#e6c984]/60'
              : 'bg-[#11192c] border-white/15'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-[3px] h-[22px] rounded-full shadow-md ${
              checked ? 'bg-[#0a0f1c]' : 'bg-slate-200'
            }`}
            style={{
              width: `${knobWidth}px`,
              left: `${knobLeft}px`,
              transition: reducedMotion
                ? 'none'
                : 'left 320ms cubic-bezier(.34,1.56,.64,1), width 160ms ease-out',
            }}
          />
        </span>
      </button>
    </div>
  );
};
