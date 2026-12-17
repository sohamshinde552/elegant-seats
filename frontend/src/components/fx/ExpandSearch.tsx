import React, { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useMotionPreferences } from './useMotionPreferences';

interface ExpandSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export const ExpandSearch: React.FC<ExpandSearchProps> = ({
  value,
  onChange,
  placeholder = 'Search menu…',
  className = '',
  ariaLabel = 'Search',
}) => {
  const { reducedMotion } = useMotionPreferences();
  const [expanded, setExpanded] = useState(Boolean(value));
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = expanded || value.length > 0;

  const handleOpen = () => {
    setExpanded(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleBlur = () => {
    if (!value) {
      setExpanded(false);
    }
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div
      className={`relative inline-flex items-center h-[44px] rounded-xl bg-[#0e1525] border border-white/15 focus-within:border-[#c9a24d]/70 overflow-hidden ${className}`}
      style={{
        width: isOpen ? '190px' : '44px',
        transition: reducedMotion ? 'none' : 'width 280ms cubic-bezier(.34,1.3,.64,1)',
      }}
    >
      <button
        type="button"
        onClick={handleOpen}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        className="shrink-0 w-[44px] h-[44px] inline-flex items-center justify-center text-[#e6c984] hover:text-white focus:outline-none"
      >
        <Search className="w-4 h-4" />
      </button>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        aria-label={ariaLabel}
        tabIndex={isOpen ? 0 : -1}
        className="w-full min-w-0 bg-transparent text-sm text-white placeholder-slate-400 pr-8 focus:outline-none"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-1 w-8 h-8 min-h-[32px] inline-flex items-center justify-center text-slate-400 hover:text-white rounded-lg"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
