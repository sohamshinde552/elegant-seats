import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { RestaurantTable, RestaurantSettings } from '../types/models';
import { getTables, createTable, updateTable, deleteTable } from '../api/tables';
import { getRestaurantSettings } from '../api/restaurant';
import { FloorCanvas } from '../components/floor/FloorCanvas';
import { MenuPanel } from '../components/menu/MenuPanel';
import { MenuOCRModal } from '../components/menu/MenuOCRModal';
import { useAuth } from '../hooks/useAuth';

function getNextSpacedPosition(
  tables: RestaurantTable[],
  w = 2,
  h = 2,
  maxCols = 12
): { x: number; y: number } {
  if (tables.length === 0) return { x: 0, y: 0 };

  // Check if (x, y) with 1-cell walkway padding overlaps any existing table
  const overlapsWithGap = (x: number, y: number) =>
    tables.some(
      (t) =>
        x < t.pos_x + t.width + 1 &&
        x + w + 1 > t.pos_x &&
        y < t.pos_y + t.height + 1 &&
        y + h + 1 > t.pos_y
    );

  const stepX = w + 1;
  const stepY = h + 1;

  for (let y = 0; y < 60; y += stepY) {
    for (let x = 0; x <= Math.max(maxCols - w, 0); x += stepX) {
      if (!overlapsWithGap(x, y)) {
        return { x, y };
      }
    }
  }

  const maxY = tables.reduce((m, t) => Math.max(m, t.pos_y + t.height), 0);
  return { x: 0, y: maxY + 1 };
}

export const FloorPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedTable, setSelectedTable] = useState<RestaurantTable | null>(null);
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [selectedEditTableId, setSelectedEditTableId] = useState<string | null>(null);
  const [isOCROpen, setIsOCROpen] = useState(false);

  // Quick Add Table bar state
  const [newTableName, setNewTableName] = useState('');
  const [newTableChairs, setNewTableChairs] = useState(4);
  const [editError, setEditError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const canManage = user?.role === 'owner' || user?.role === 'manager';

  const {
    data: tables = [],
    isLoading: isTablesLoading,
    refetch: refetchTables,
  } = useQuery<RestaurantTable[]>({
    queryKey: ['tables'],
    queryFn: getTables,
  });

  const { data: settings } = useQuery<RestaurantSettings>({
    queryKey: ['restaurant_settings'],
    queryFn: getRestaurantSettings,
    staleTime: 1000 * 60 * 10,
  });

  const gridWidth = settings?.floor_grid_width || 12;
  const gridHeight = settings?.floor_grid_height || 10;

  const handleTableClick = (table: RestaurantTable) => {
    if (isEditingLayout) {
      setSelectedEditTableId((prev) => (prev === table.id ? null : table.id));
      setEditError(null);
    } else {
      setSelectedTable(table);
    }
  };

  const handleQuickAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    setIsBusy(true);
    try {
      const name = newTableName.trim() || `T${tables.length + 1}`;
      const nextPos = getNextSpacedPosition(tables, 2, 2, gridWidth);
      await createTable({
        table_number: name,
        chair_count: Math.max(1, Number(newTableChairs) || 4),
        shape: 'rectangle',
        pos_x: nextPos.x,
        pos_y: nextPos.y,
        width: 2,
        height: 2,
      });
      setNewTableName('');
      await refetchTables();
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    } catch (err: any) {
      setEditError(err.message || 'Failed to add table.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleMoveTable = async (tableId: string, newX: number, newY: number) => {
    const target = tables.find((t) => t.id === tableId);
    if (!target) return;

    const overlaps = tables.some(
      (t) =>
        t.id !== tableId &&
        newX < t.pos_x + t.width &&
        newX + target.width > t.pos_x &&
        newY < t.pos_y + t.height &&
        newY + target.height > t.pos_y
    );

    if (overlaps) {
      setEditError(`Cannot place Table ${target.table_number} on top of another table.`);
      return;
    }

    setEditError(null);
    try {
      await updateTable(tableId, { pos_x: newX, pos_y: newY });
      await refetchTables();
    } catch (err: any) {
      setEditError(err.message || 'Failed to move table.');
    }
  };

  const handleAutoArrange = async () => {
    if (tables.length === 0) return;
    setEditError(null);
    setIsBusy(true);
    try {
      const sorted = [...tables].sort((a, b) => a.table_number.localeCompare(b.table_number));
      let curX = 0;
      let curY = 0;
      let rowMaxH = 0;

      for (const t of sorted) {
        const w = Math.max(t.width, 2);
        const h = Math.max(t.height, 2);
        if (curX + w > gridWidth && curX > 0) {
          curX = 0;
          curY += rowMaxH + 1; // 1-cell walkway gap between rows
          rowMaxH = 0;
        }
        await updateTable(t.id, { pos_x: curX, pos_y: curY });
        curX += w + 1; // 1-cell walkway gap between tables
        rowMaxH = Math.max(rowMaxH, h);
      }
      await refetchTables();
    } catch (err: any) {
      setEditError(err.message || 'Failed to auto-arrange tables.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedEditTableId) return;
    const t = tables.find((tbl) => tbl.id === selectedEditTableId);
    if (!t) return;
    if (!confirm(`Delete Table ${t.table_number}?`)) return;
    setIsBusy(true);
    try {
      await deleteTable(t.id);
      setSelectedEditTableId(null);
      await refetchTables();
    } catch (err: any) {
      setEditError(err.message || 'Failed to delete table.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleNavigateToBilling = (tableId: string) => {
    navigate(`/billing/${tableId}`);
  };

  const selectedEditTable = tables.find((t) => t.id === selectedEditTableId) || null;

  return (
    <div className="flex flex-col h-full relative bg-charcoal-950 overflow-hidden">
      {/* Top action bar */}
      <div className="px-3 sm:px-6 py-2.5 sm:py-3 bg-charcoal-900/90 backdrop-blur-md border-b border-stone-800/90 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 shrink-0 z-10">
        <div className="min-w-0 flex items-center gap-2">
          <h1 className="text-sm sm:text-base font-bold text-cream-100 flex items-center gap-2 truncate">
            <span className="truncate">{settings?.name || 'Restaurant'} Floor</span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-stone-400 bg-stone-800 px-2 py-0.5 rounded-full border border-stone-700 shrink-0">
              {tables.length} tables
            </span>
          </h1>
          <p className="text-[10px] text-stone-400 mt-0.5 truncate hidden md:block">
            {isEditingLayout
              ? 'Drag tables to move, or tap a table then tap an empty cell'
              : 'Tap any table to open the order menu or manage tickets'}
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            {!isEditingLayout && (
              <button
                onClick={() => setIsOCROpen(true)}
                className="px-3 py-1.5 bg-stone-850 hover:bg-stone-800 border border-gold-600/40 text-gold-300 rounded-xl text-xs font-semibold min-h-[36px] flex items-center gap-1.5 transition-colors shadow-sm"
                title="Import menu via Gemini Vision AI or CSV/Excel"
              >
                Import Menu
              </button>
            )}

            <button
              onClick={() => {
                setIsEditingLayout((prev) => !prev);
                setSelectedEditTableId(null);
                setEditError(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold min-h-[36px] flex items-center gap-1.5 transition-colors shadow-sm border ${
                isEditingLayout
                  ? 'bg-[#B88632] text-[#141311] border-[#B88632] font-bold'
                  : 'bg-stone-800 hover:bg-stone-750 border-stone-700 text-stone-200'
              }`}
            >
              {isEditingLayout ? 'Done Editing' : 'Edit Layout'}
            </button>
          </div>
        )}
      </div>

      {/* Visual Edit Mode Toolbar */}
      {isEditingLayout && (
        <div className="px-3 sm:px-6 py-2.5 bg-stone-900/95 border-b border-gold-500/30 flex flex-col gap-2 shrink-0 z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <form onSubmit={handleQuickAddTable} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder={`T${tables.length + 1}`}
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                className="w-24 sm:w-28 px-3 py-1.5 bg-charcoal-950 border border-stone-700 rounded-xl text-cream-100 text-xs min-h-[36px] focus:border-gold-500 focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={24}
                value={newTableChairs}
                onChange={(e) => setNewTableChairs(Number(e.target.value))}
                className="w-16 px-2.5 py-1.5 bg-charcoal-950 border border-stone-700 rounded-xl text-cream-100 text-xs min-h-[36px] focus:border-gold-500 focus:outline-none"
                title="Chairs"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="px-3.5 py-1.5 bg-[#B88632] hover:bg-[#a0742a] disabled:opacity-50 text-[#141311] font-bold rounded-xl text-xs min-h-[36px] transition-all"
              >
                + Add Table
              </button>
            </form>

            <div className="flex items-center gap-2">
              {selectedEditTable && (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  disabled={isBusy}
                  className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/60 border border-red-800/40 text-red-200 rounded-xl text-xs font-semibold min-h-[36px]"
                >
                  Delete {selectedEditTable.table_number}
                </button>
              )}
              <button
                type="button"
                onClick={handleAutoArrange}
                disabled={isBusy || tables.length === 0}
                className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 rounded-xl text-xs font-semibold min-h-[36px]"
              >
                Auto-Arrange
              </button>
            </div>
          </div>

          {editError && (
            <div className="text-xs text-red-300 bg-red-950/40 border border-red-800/40 px-3 py-1.5 rounded-lg">
              {editError}
            </div>
          )}
        </div>
      )}

      {/* Main Floor Canvas */}
      <div className="flex-1 overflow-auto relative">
        {isTablesLoading ? (
          <div className="flex items-center justify-center h-full text-stone-500 text-sm font-medium">
            Loading floor layout...
          </div>
        ) : (
          <FloorCanvas
            tables={tables}
            gridWidth={gridWidth}
            gridHeight={gridHeight}
            onTableClick={handleTableClick}
            isEditing={isEditingLayout}
            selectedTableId={selectedEditTableId}
            onMoveTable={handleMoveTable}
          />
        )}
      </div>

      {/* Ordering Drawer */}
      {selectedTable && !isEditingLayout && (
        <MenuPanel
          table={selectedTable}
          onClose={() => setSelectedTable(null)}
          onNavigateToBilling={canManage ? handleNavigateToBilling : undefined}
        />
      )}

      {/* Menu Import Modal */}
      {isOCROpen && (
        <MenuOCRModal
          onClose={() => setIsOCROpen(false)}
          onImportComplete={() => {
            queryClient.invalidateQueries({ queryKey: ['menu_items'] });
            queryClient.invalidateQueries({ queryKey: ['menu_categories'] });
          }}
        />
      )}
    </div>
  );
};
