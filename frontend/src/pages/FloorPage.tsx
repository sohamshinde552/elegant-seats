import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { RestaurantTable, RestaurantSettings } from '../types/models';
import { getTables } from '../api/tables';
import { getRestaurantSettings } from '../api/restaurant';
import { FloorCanvas } from '../components/floor/FloorCanvas';
import { LayoutEditor } from '../components/floor/LayoutEditor';
import { MenuPanel } from '../components/menu/MenuPanel';
import { MenuOCRModal } from '../components/menu/MenuOCRModal';
import { useAuth } from '../hooks/useAuth';

export const FloorPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedTable, setSelectedTable] = useState<RestaurantTable | null>(null);
  const [isEditLayoutOpen, setIsEditLayoutOpen] = useState(false);
  const [isOCROpen, setIsOCROpen] = useState(false);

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

  const handleTableClick = (table: RestaurantTable) => {
    setSelectedTable(table);
  };

  const handleNavigateToBilling = (tableId: string) => {
    navigate(`/billing/${tableId}`);
  };

  return (
    <div className="flex flex-col h-full relative bg-charcoal-950 overflow-hidden">
      {/* Top action bar - Mobile, Tablet & Desktop responsive */}
      <div className="px-3 sm:px-6 py-2.5 sm:py-3 bg-charcoal-900/90 backdrop-blur-md border-b border-stone-800/90 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 shrink-0 z-10">
        <div className="min-w-0 flex items-center gap-2">
          <h1 className="text-sm sm:text-base font-bold text-cream-100 flex items-center gap-2 truncate">
            <span className="truncate">{settings?.name || 'Restaurant'} Floor</span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-stone-400 bg-stone-800 px-2 py-0.5 rounded-full border border-stone-700 shrink-0">
              {tables.length} tables
            </span>
          </h1>
          <p className="text-[10px] text-stone-400 mt-0.5 truncate hidden md:block">
            Tap any table to open the order menu or manage tickets
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsOCROpen(true)}
              className="px-3 py-1.5 bg-stone-850 hover:bg-stone-800 border border-gold-600/40 text-gold-300 rounded-xl text-xs font-semibold min-h-[36px] flex items-center gap-1.5 transition-colors shadow-sm"
              title="Import menu via Gemini Vision AI or CSV/Excel"
            >
              Import Menu
            </button>

            <button
              onClick={() => setIsEditLayoutOpen(true)}
              className="px-3 py-1.5 bg-stone-800 hover:bg-stone-750 border border-stone-700 text-stone-200 rounded-xl text-xs font-semibold min-h-[36px] flex items-center gap-1.5 transition-colors shadow-sm"
            >
              Edit Layout
            </button>
          </div>
        )}
      </div>

      {/* Main Floor Canvas */}
      <div className="flex-1 overflow-auto relative">
        {isTablesLoading ? (
          <div className="flex items-center justify-center h-full text-stone-500 text-sm font-medium">
            Loading floor layout...
          </div>
        ) : (
          <FloorCanvas
            tables={tables}
            gridWidth={settings?.floor_grid_width || 12}
            gridHeight={settings?.floor_grid_height || 10}
            onTableClick={handleTableClick}
          />
        )}
      </div>

      {/* Ordering Drawer */}
      {selectedTable && (
        <MenuPanel
          table={selectedTable}
          onClose={() => setSelectedTable(null)}
          onNavigateToBilling={canManage ? handleNavigateToBilling : undefined}
        />
      )}

      {/* Layout Editor Modal */}
      {isEditLayoutOpen && (
        <LayoutEditor
          tables={tables}
          onClose={() => setIsEditLayoutOpen(false)}
          onRefresh={() => {
            refetchTables();
            queryClient.invalidateQueries({ queryKey: ['tables'] });
          }}
        />
      )}

      {/* Menu OCR Modal */}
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
