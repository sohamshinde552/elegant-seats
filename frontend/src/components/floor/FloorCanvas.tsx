import React, { useState, useEffect, useRef } from 'react';
import { RestaurantTable } from '../../types/models';
import { TableCard } from './TableCard';

interface FloorCanvasProps {
  tables: RestaurantTable[];
  gridWidth?: number;
  gridHeight?: number;
  onTableClick: (table: RestaurantTable) => void;
  isEditing?: boolean;
}

export const FloorCanvas: React.FC<FloorCanvasProps> = ({
  tables,
  gridWidth = 12,
  gridHeight = 10,
  onTableClick,
  isEditing = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Dynamic calculation of bounded grid dimensions:
  // If any table extends beyond the stored gridWidth/Height, automatically expand
  // the canvas bounding box so no table is ever outside the grid.
  const maxTableX = tables.reduce((max, t) => Math.max(max, t.pos_x + t.width), 0);
  const maxTableY = tables.reduce((max, t) => Math.max(max, t.pos_y + t.height), 0);

  const effectiveGridWidth = Math.max(gridWidth, maxTableX, 8);
  const effectiveGridHeight = Math.max(gridHeight, maxTableY, 8);

  // Calculate cell size based on screen viewport:
  // Mobile (< 640px): 42px cell
  // Tablet (640px - 1024px): 52px cell
  // Desktop (> 1024px): 64px cell
  const getCellSize = () => {
    if (typeof window === 'undefined') return 64;
    const w = window.innerWidth;
    if (w < 640) return 44;
    if (w < 1024) return 54;
    return 64;
  };

  const [cellSize, setCellSize] = useState<number>(getCellSize);

  useEffect(() => {
    const handleResize = () => setCellSize(getCellSize());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const totalWidth = effectiveGridWidth * cellSize;
  const totalHeight = effectiveGridHeight * cellSize;

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-auto bg-charcoal-950 p-3 sm:p-6 md:p-8 flex items-start sm:items-center justify-start sm:justify-center scrollbar-thin"
    >
      <div
        className="relative bg-charcoal-900/90 border border-stone-800 rounded-2xl sm:rounded-3xl shadow-2xl transition-all my-auto shrink-0"
        style={{
          width: `${totalWidth}px`,
          height: `${totalHeight}px`,
          minWidth: `${totalWidth}px`,
          minHeight: `${totalHeight}px`,
          backgroundImage: `
            linear-gradient(to right, rgba(213, 210, 199, 0.06) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(213, 210, 199, 0.06) 1px, transparent 1px)
          `,
          backgroundSize: `${cellSize}px ${cellSize}px`,
        }}
      >
        {/* Subtle Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]">
          <span className="text-6xl sm:text-8xl md:text-9xl font-black text-stone-100 tracking-widest select-none">
            FLOOR
          </span>
        </div>

        {/* All tables rendered inside bounded grid */}
        {tables.map((table) => {
          const left = table.pos_x * cellSize;
          const top = table.pos_y * cellSize;
          const w = Math.max(table.width, 1) * cellSize - 6;
          const h = Math.max(table.height, 1) * cellSize - 6;

          return (
            <div
              key={table.id}
              onClick={() => onTableClick(table)}
              style={{
                position: 'absolute',
                left: `${left + 3}px`,
                top: `${top + 3}px`,
                width: `${w}px`,
                height: `${h}px`,
              }}
              className="cursor-pointer transition-transform duration-150 hover:scale-[1.02] active:scale-95 touch-manipulation"
            >
              <TableCard table={table} isEditing={isEditing} />
            </div>
          );
        })}

        {tables.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-500 p-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-stone-800/60 border border-stone-700/50 flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-stone-300">No tables configured yet</span>
            <span className="text-xs text-stone-500 mt-0.5">Click "Edit Layout" to add your first table.</span>
          </div>
        )}
      </div>
    </div>
  );
};
