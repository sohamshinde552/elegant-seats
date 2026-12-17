import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Order, OrderItem } from '../types/models';
import { listOrders, voidOrderItem } from '../api/orders';
import { getTables } from '../api/tables';
import { SkeletonHandoff } from '../components/fx';

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [voidingItem, setVoidingItem] = useState<{ orderId: string; item: OrderItem } | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  // 1. Fetch open orders
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => listOrders({ order_status: 'open' }),
    refetchInterval: 5000,
  });

  // 2. Fetch tables for table numbers
  const { data: tables = [] } = useQuery({
    queryKey: ['tables'],
    queryFn: getTables,
  });

  const tableMap = new Map(tables.map((t) => [t.id, t.table_number]));

  const handleConfirmVoid = async () => {
    if (!voidingItem || !voidReason.trim()) return;
    setIsVoiding(true);

    try {
      await voidOrderItem(voidingItem.orderId, voidingItem.item.id, voidReason.trim());
      setVoidingItem(null);
      setVoidReason('');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    } catch (err: any) {
      alert(`Failed to void item: ${err.message}`);
    } finally {
      setIsVoiding(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-cream-100">Active Table Orders</h1>
          <p className="text-xs text-stone-400">Live ticket queue across all occupied tables</p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-stone-850 border border-stone-700 text-stone-300">
          {orders.length} Open Orders
        </span>
      </div>

      {isLoading ? (
        <SkeletonHandoff loading={true} rows={4} rowHeightClass="h-24">
          <div />
        </SkeletonHandoff>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-stone-900/60 border border-stone-800 rounded-3xl p-8">
          <span className="text-4xl block mb-2">📋</span>
          <p className="text-sm font-semibold text-stone-200">No orders yet. Tap a table to start.</p>
          <p className="text-xs text-stone-500 mt-1">Orders sent from the floor view will appear here in real time.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const tableNum = tableMap.get(order.table_id) || 'Unknown';
            const activeItems = order.items.filter((i) => !i.is_voided);
            const totalPaise = activeItems.reduce(
              (sum, it) => sum + it.unit_price_paise * it.quantity,
              0
            );

            return (
              <div
                key={order.id}
                className="bg-stone-900 border border-stone-800 rounded-3xl overflow-hidden shadow-xl"
              >
                {/* Order Header */}
                <div className="p-4 sm:p-5 bg-charcoal-900/60 border-b border-stone-800 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-gold-600/15 border border-gold-500/40 flex items-center justify-center font-black text-gold-400 text-lg">
                      {tableNum}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-cream-100">Table {tableNum}</h2>
                      <span className="text-xs text-stone-400">
                        Opened at {new Date(order.opened_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] text-stone-400 block uppercase font-medium">Running Total</span>
                      <span className="text-base font-black text-cream-50">
                        ₹{(totalPaise / 100).toFixed(2)}
                      </span>
                    </div>

                    <button
                      onClick={() => navigate(`/billing/${order.table_id}`)}
                      className="px-4 py-2 bg-olive-600 hover:bg-olive-500 text-cream-50 text-xs font-bold rounded-xl min-h-[44px] transition-colors shadow-sm"
                    >
                      Bill Table ➔
                    </button>
                  </div>
                </div>

                {/* Items list */}
                <div className="p-4 sm:p-5 divide-y divide-stone-800/80">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className={`py-3 flex items-center justify-between ${
                        item.is_voided ? 'opacity-40 line-through' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-center text-xs font-bold text-stone-400">
                          {item.quantity}×
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-cream-100">{item.item_name}</span>
                          {item.notes && (
                            <span className="text-[11px] text-stone-400 block">Note: {item.notes}</span>
                          )}
                          {item.is_voided && (
                            <span className="text-[10px] text-red-400 block font-semibold">
                              Voided: {item.void_reason}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-stone-300">
                          ₹{((item.unit_price_paise * item.quantity) / 100).toFixed(2)}
                        </span>

                        {!item.is_voided && (
                          <button
                            onClick={() => setVoidingItem({ orderId: order.id, item })}
                            className="px-2.5 py-1 bg-tableBill/20 hover:bg-tableBill/30 border border-tableBill/40 text-red-300 rounded-lg text-xs font-semibold min-h-[36px] transition-colors"
                            title="Void item with reason"
                          >
                            Void
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Void Dialog Modal */}
      {voidingItem && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-cream-100">
              Void Item: {voidingItem.item.item_name}
            </h3>
            <p className="text-xs text-stone-400">
              State the reason for voiding this item. All voids are securely logged for audit reporting.
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">
                Reason *
              </label>
              <input
                type="text"
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Guest changed mind, kitchen out of stock"
                className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setVoidingItem(null)}
                className="px-4 py-2 bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                disabled={!voidReason.trim() || isVoiding}
                className="px-4 py-2 bg-tableBill hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold min-h-[44px] shadow-sm transition-colors"
              >
                {isVoiding ? 'Voiding...' : 'Confirm Void'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
