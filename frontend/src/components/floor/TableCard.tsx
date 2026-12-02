import React from 'react';
import { RestaurantTable, TableStatus } from '../../types/models';

interface TableCardProps {
  table: RestaurantTable;
  onClick?: () => void;
  isEditing?: boolean;
}

export const TableCard: React.FC<TableCardProps> = ({ table, onClick, isEditing }) => {
  const statusConfig: Record<
    TableStatus,
    { label: string; bg: string; border: string; text: string; badgeBg: string; glow: string }
  > = {
    free: {
      label: 'FREE',
      bg: 'bg-stone-900/90',
      border: 'border-olive-600/50 hover:border-olive-500',
      text: 'text-stone-100',
      badgeBg: 'bg-olive-600/25 border border-olive-500/40 text-stone-200',
      glow: 'shadow-[0_4px_16px_rgba(85,107,47,0.15)]',
    },
    occupied: {
      label: 'OCCUPIED',
      bg: 'bg-stone-900/95',
      border: 'border-gold-600/60 hover:border-gold-500',
      text: 'text-stone-100',
      badgeBg: 'bg-gold-600/25 border border-gold-500/50 text-gold-300 font-semibold',
      glow: 'shadow-[0_4px_16px_rgba(212,163,83,0.18)]',
    },
    bill_requested: {
      label: 'BILL REQ',
      bg: 'bg-stone-900/95',
      border: 'border-tableBill/70 hover:border-tableBill',
      text: 'text-stone-100',
      badgeBg: 'bg-tableBill/25 border border-tableBill/60 text-red-300 font-bold',
      glow: 'shadow-[0_4px_16px_rgba(155,56,56,0.22)]',
    },
  };

  const status = (table.status as TableStatus) || 'free';
  const cfg = statusConfig[status] || statusConfig.free;

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      className={`relative select-none border transition-all duration-150 active:scale-[0.98] cursor-pointer flex flex-col items-center justify-between p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl ${cfg.bg} ${cfg.border} ${cfg.glow} w-full h-full backdrop-blur-sm group overflow-hidden`}
      title={`Table ${table.table_number}: ${cfg.label} (${table.chair_count} chairs)`}
    >
      {/* Top chair count indicator */}
      <div className="w-full flex items-center justify-between text-[9px] sm:text-[11px] font-medium text-stone-400 px-0.5 sm:px-1">
        <span className="flex items-center gap-0.5 sm:gap-1">
          <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-stone-500 group-hover:text-gold-500 transition-colors" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
          </svg>
          <span className="text-stone-400 font-semibold">{table.chair_count}</span>
        </span>
        <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-stone-700"></span>
      </div>

      {/* Prominent Bold Table Number */}
      <div className="my-auto py-0.5">
        <span className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-cream-50 drop-shadow-sm font-sans">
          {table.table_number}
        </span>
      </div>

      {/* Status Badge */}
      <div
        className={`px-1.5 sm:px-2 py-0.5 rounded sm:rounded-md text-[8px] sm:text-[10px] tracking-wider uppercase font-bold truncate max-w-full text-center ${cfg.badgeBg}`}
      >
        {cfg.label}
      </div>

      {isEditing && (
        <div className="absolute -top-1 -right-1 bg-gold-600 text-charcoal-950 text-[9px] px-1 py-0.2 rounded-full font-extrabold shadow">
          Edit
        </div>
      )}
    </div>
  );
};
