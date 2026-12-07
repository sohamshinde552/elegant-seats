import React, { useState } from 'react';
import { RestaurantTable } from '../../types/models';
import { updateTable, deleteTable, createTable } from '../../api/tables';

interface LayoutEditorProps {
  tables: RestaurantTable[];
  onClose: () => void;
  onRefresh: () => void;
}

export const LayoutEditor: React.FC<LayoutEditorProps> = ({ tables, onClose, onRefresh }) => {
  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id || 'new');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTable = tables.find((t) => t.id === selectedTableId);

  // Form fields (any new table is always rounded rectangle)
  const [tableNumber, setTableNumber] = useState(selectedTable?.table_number || '');
  const [chairCount, setChairCount] = useState(selectedTable?.chair_count || 4);
  const [posX, setPosX] = useState(selectedTable?.pos_x || 0);
  const [posY, setPosY] = useState(selectedTable?.pos_y || 0);
  const [width, setWidth] = useState(selectedTable?.width || 2);
  const [height, setHeight] = useState(selectedTable?.height || 2);

function getNextAvailablePosition(
  tables: RestaurantTable[],
  w = 2,
  h = 2,
  maxCols = 12
): { x: number; y: number } {
  if (tables.length === 0) return { x: 0, y: 0 };

  const overlaps = (x: number, y: number) =>
    tables.some(
      (t) =>
        x < t.pos_x + t.width &&
        x + w > t.pos_x &&
        y < t.pos_y + t.height &&
        y + h > t.pos_y
    );

  // Scan row by row (with 1-cell gap or 0-cell gap) to find the first free slot
  for (let y = 0; y < 50; y += h) {
    for (let x = 0; x <= maxCols - w; x += w) {
      if (!overlaps(x, y)) {
        return { x, y };
      }
    }
  }

  // Fallback: place below the lowest table
  const maxY = tables.reduce((m, t) => Math.max(m, t.pos_y + t.height), 0);
  return { x: 0, y: maxY };
}

  const handleSelectTable = (id: string) => {
    setSelectedTableId(id);
    setError(null);
    if (id === 'new') {
      const nextPos = getNextAvailablePosition(tables, 2, 2, 12);
      setTableNumber(`T${tables.length + 1}`);
      setChairCount(4);
      setPosX(nextPos.x);
      setPosY(nextPos.y);
      setWidth(2);
      setHeight(2);
    } else {
      const t = tables.find((table) => table.id === id);
      if (t) {
        setTableNumber(t.table_number);
        setChairCount(t.chair_count);
        setPosX(t.pos_x);
        setPosY(t.pos_y);
        setWidth(t.width);
        setHeight(t.height);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const cleanPosX = Math.max(0, Number(posX));
    const cleanPosY = Math.max(0, Number(posY));
    const cleanWidth = Math.max(1, Number(width));
    const cleanHeight = Math.max(1, Number(height));

    const overlappingTable = tables.find(
      (t) =>
        t.id !== selectedTableId &&
        cleanPosX < t.pos_x + t.width &&
        cleanPosX + cleanWidth > t.pos_x &&
        cleanPosY < t.pos_y + t.height &&
        cleanPosY + cleanHeight > t.pos_y
    );

    if (overlappingTable) {
      setError(
        `Position (${cleanPosX}, ${cleanPosY}) overlaps with Table ${overlappingTable.table_number}. Please choose different coordinates.`
      );
      setIsSubmitting(false);
      return;
    }

    try {
      if (selectedTableId === 'new') {
        await createTable({
          table_number: tableNumber.trim(),
          chair_count: Number(chairCount),
          shape: 'rectangle', // Fixed to rounded short rectangle
          pos_x: cleanPosX,
          pos_y: cleanPosY,
          width: cleanWidth,
          height: cleanHeight,
        });
      } else {
        await updateTable(selectedTableId, {
          table_number: tableNumber.trim(),
          chair_count: Number(chairCount),
          shape: 'rectangle',
          pos_x: cleanPosX,
          pos_y: cleanPosY,
          width: cleanWidth,
          height: cleanHeight,
        });
      }
      onRefresh();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save table.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedTable || selectedTableId === 'new') return;
    if (!confirm(`Are you sure you want to delete Table ${selectedTable.table_number}?`)) return;

    setIsSubmitting(true);
    try {
      await deleteTable(selectedTable.id);
      onRefresh();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to delete table.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-charcoal-950/80 backdrop-blur-md">
      <div className="bg-stone-900 border border-stone-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-stone-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-cream-100">Floor Layout Editor</h3>
            <p className="text-xs text-stone-400">Position tables across floor grid</p>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-cream-100 p-1 text-sm rounded-lg"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 bg-tableBill/20 border border-tableBill/40 rounded-xl text-xs text-red-200">
              {error}
            </div>
          )}

          {/* Table Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-stone-400 mb-2">
              Select Table to Edit or Create New
            </label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
              <button
                type="button"
                onClick={() => handleSelectTable('new')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap min-h-[36px] ${
                  selectedTableId === 'new'
                    ? 'bg-[#B88632] text-[#141311] border-[#B88632]'
                    : 'bg-stone-800/80 text-stone-300 border-stone-700 hover:bg-stone-700'
                }`}
              >
                + New Table
              </button>
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTable(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap min-h-[36px] ${
                    selectedTableId === t.id
                      ? 'bg-[#B88632] text-[#141311] font-bold border-[#B88632]'
                      : 'bg-stone-800/80 text-stone-300 border-stone-700 hover:bg-stone-700'
                  }`}
                >
                  Table {t.table_number}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  Table Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. T1, T2"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  Chairs Count *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={24}
                  value={chairCount}
                  onChange={(e) => setChairCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div className="bg-stone-950/70 p-4 rounded-2xl border border-stone-800/80 space-y-3">
              <span className="text-xs font-bold text-stone-300 uppercase tracking-wider block">
                Grid Coordinates & Dimensions
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Pos X (Grid Column)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={posX}
                    onChange={(e) => setPosX(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Pos Y (Grid Row)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={posY}
                    onChange={(e) => setPosY(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Width (Cells)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Height (Cells)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              {selectedTable && selectedTableId !== 'new' && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 bg-red-950/60 hover:bg-red-900/60 border border-red-800/40 text-red-200 rounded-xl text-xs font-semibold transition-all min-h-[44px]"
                >
                  Delete Table
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-[#B88632] hover:bg-[#a0742a] text-[#141311] font-bold rounded-xl text-xs transition-all shadow-md shadow-[#B88632]/20 min-h-[44px]"
              >
                {isSubmitting
                  ? 'Saving...'
                  : selectedTableId === 'new'
                  ? 'Add Table'
                  : 'Save Table Position'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
