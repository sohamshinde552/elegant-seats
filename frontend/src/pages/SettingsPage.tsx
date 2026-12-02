import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRestaurantSettings, updateRestaurantSettings } from '../api/restaurant';
import { RestaurantSettings } from '../types/models';
import { useAuth } from '../hooks/useAuth';
import { MenuManagement } from '../components/menu/MenuManagement';
import { StaffManagement } from '../components/staff/StaffManagement';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'restaurant' | 'menu' | 'staff'>('restaurant');

  const { data: settings, isLoading } = useQuery<RestaurantSettings>({
    queryKey: ['restaurant_settings'],
    queryFn: getRestaurantSettings,
  });

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [gstPercent, setGstPercent] = useState<number>(18);
  const [serviceChargePercent, setServiceChargePercent] = useState<number>(5);
  const [gridWidth, setGridWidth] = useState<number>(12);
  const [gridHeight, setGridHeight] = useState<number>(10);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = user?.role === 'owner';
  const isOwnerOrManager = isOwner || user?.role === 'manager';

  useEffect(() => {
    if (settings) {
      setName(settings.name);
      setCurrency(settings.currency);
      setGstPercent(settings.gst_rate_bps / 100);
      setServiceChargePercent(settings.service_charge_bps / 100);
      setGridWidth(settings.floor_grid_width);
      setGridHeight(settings.floor_grid_height);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: updateRestaurantSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(['restaurant_settings'], updated);
      setIsSaved(true);
      setError(null);
      setTimeout(() => setIsSaved(false), 3000);
    },
    onError: (err: any) => {
      setError(err.message || 'Failed to update settings.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      name: name.trim(),
      currency,
      gst_rate_bps: Math.round(gstPercent * 100),
      service_charge_bps: Math.round(serviceChargePercent * 100),
      floor_grid_width: Number(gridWidth),
      floor_grid_height: Number(gridHeight),
    });
  };

  if (isLoading) {
    return <div className="p-12 text-center text-stone-500">Loading settings...</div>;
  }

  const tabs = [
    { id: 'restaurant' as const, label: 'Restaurant Profile', show: true },
    { id: 'menu' as const, label: 'Menu Catalog', show: true },
    { id: 'staff' as const, label: 'Staff', show: isOwner },
  ].filter((t) => t.show);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-cream-100">Settings</h1>
          <p className="text-xs text-stone-400">
            Configure profile, taxes, menu, and staff
          </p>
        </div>

        {/* Tab switcher - Pill capsule style matching uploaded image */}
        <div className="flex items-center bg-[#151618] border border-stone-800/80 p-1.5 rounded-full w-fit max-w-full overflow-x-auto shadow-inner">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 ease-out whitespace-nowrap min-h-[38px] ${
                activeTab === tab.id
                  ? 'bg-[#B88632] text-[#141311] font-bold shadow-md shadow-[#B88632]/25 scale-[1.01]'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/30'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'staff' && isOwner ? (
        <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl">
          <StaffManagement />
        </div>
      ) : activeTab === 'menu' ? (
        <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl">
          <MenuManagement currency={currency} isOwnerOrManager={isOwnerOrManager} />
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-6">
          {isSaved && (
            <div className="p-3.5 bg-olive-600/20 border border-olive-500/40 rounded-2xl text-stone-200 text-xs font-semibold">
              Settings updated successfully!
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-tableBill/20 border border-tableBill/40 rounded-2xl text-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5"
          >
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                Restaurant Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  Currency Code
                </label>
                <input
                  type="text"
                  required
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  GST Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={gstPercent}
                  onChange={(e) => setGstPercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                Service Charge Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={30}
                value={serviceChargePercent}
                onChange={(e) => setServiceChargePercent(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px]"
              />
            </div>

            <div className="bg-stone-950/60 p-4 rounded-2xl border border-stone-800 space-y-3">
              <span className="text-xs font-bold text-stone-300 uppercase tracking-wider block">
                Floor Grid Dimensions
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Width (Grid Units)
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={30}
                    value={gridWidth}
                    onChange={(e) => setGridWidth(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Height (Grid Units)
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={30}
                    value={gridHeight}
                    onChange={(e) => setGridHeight(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-lg text-cream-100 text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            {isOwnerOrManager ? (
              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="w-full py-3 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold rounded-xl text-sm min-h-[44px] shadow-lg shadow-gold-600/20 transition-all font-sans"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
              </button>
            ) : (
              <p className="text-xs text-stone-500 text-center">
                Only Owners and Managers can modify settings.
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
