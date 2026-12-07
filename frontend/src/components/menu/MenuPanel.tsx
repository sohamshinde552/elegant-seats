import React, { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RestaurantTable, MenuCategory, MenuItem, Order } from '../../types/models';
import { getCategories, getItems } from '../../api/menu';
import { getActiveOrder, createOrder, addOrderItem } from '../../api/orders';
import { updateTableStatus } from '../../api/tables';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useSyncQueue } from '../../hooks/useSyncQueue';

interface MenuPanelProps {
  table: RestaurantTable;
  onClose: () => void;
  onNavigateToBilling?: (tableId: string) => void;
}

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  notes: string;
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const MenuPanel: React.FC<MenuPanelProps> = ({ table, onClose, onNavigateToBilling }) => {
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const { queueEvent } = useSyncQueue();

  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState<string | null>(null);

  // 1. Fetch categories
  const { data: categories = [] } = useQuery<MenuCategory[]>({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  // 2. Fetch menu items
  const { data: items = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu_items'],
    queryFn: () => getItems(undefined, true),
  });

  // 3. Fetch active order for this table
  const { data: activeOrder, refetch: refetchActiveOrder } = useQuery<Order | null>({
    queryKey: ['active_order', table.id],
    queryFn: () => getActiveOrder(table.id),
  });

  // Set default category
  const currentCategory = activeCategoryId || categories[0]?.id || null;

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !currentCategory || item.category_id === currentCategory;
      return matchesSearch && matchesCategory;
    });
  }, [items, searchQuery, currentCategory]);

  const updateCartQuantity = (item: MenuItem, delta: number) => {
    setCart((prev) => {
      const existing = prev[item.id];
      const newQty = (existing?.quantity || 0) + delta;
      if (newQty <= 0) {
        const next = { ...prev };
        delete next[item.id];
        return next;
      }
      return {
        ...prev,
        [item.id]: {
          menuItem: item,
          quantity: newQty,
          notes: existing?.notes || '',
        },
      };
    });
  };

  const updateCartNotes = (itemId: string, notes: string) => {
    setCart((prev) => {
      if (!prev[itemId]) return prev;
      return {
        ...prev,
        [itemId]: { ...prev[itemId], notes },
      };
    });
  };

  const cartList = Object.values(cart);
  const cartSubtotalPaise = cartList.reduce(
    (sum, c) => sum + c.menuItem.price_paise * c.quantity,
    0
  );

  const handleSendOrder = async () => {
    if (cartList.length === 0) return;
    setIsSubmitting(true);
    setOrderSuccessMsg(null);

    try {
      const itemsToSend = cartList.map((c) => ({
        id: generateUUID(),
        menu_item_id: c.menuItem.id,
        item_name: c.menuItem.name,
        unit_price_paise: c.menuItem.price_paise,
        quantity: c.quantity,
        notes: c.notes || undefined,
      }));

      if (isOnline) {
        if (!activeOrder) {
          // Open new order
          await createOrder({
            id: generateUUID(),
            table_id: table.id,
            items: itemsToSend,
          });
        } else {
          // Append items to open order
          for (const it of itemsToSend) {
            await addOrderItem(activeOrder.id, it);
          }
        }
        setOrderSuccessMsg('Order sent successfully!');
      } else {
        // OFFLINE: Queue events in IndexedDB outbox
        const orderId = activeOrder?.id || generateUUID();
        if (!activeOrder) {
          await queueEvent('order_opened', {
            order_id: orderId,
            table_id: table.id,
          });
        }
        for (const it of itemsToSend) {
          await queueEvent('item_added', {
            order_id: orderId,
            item_id: it.id,
            menu_item_id: it.menu_item_id,
            item_name: it.item_name,
            unit_price_paise: it.unit_price_paise,
            quantity: it.quantity,
            notes: it.notes,
          });
        }
        setOrderSuccessMsg('Saved offline. Will sync automatically when back online.');
      }

      setCart({});
      await refetchActiveOrder();
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    } catch (err: any) {
      alert(`Error sending order: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestBill = async () => {
    try {
      await updateTableStatus(table.id, 'bill_requested');
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to request bill.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-950/80 backdrop-blur-sm flex justify-end">
      {/* Side Drawer with Warm Neutral Theme */}
      <div className="w-full md:max-w-2xl bg-stone-900 border-l border-stone-800 flex flex-col h-full shadow-2xl">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-800 flex items-center justify-between bg-charcoal-900/60">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-black text-cream-50 font-sans">
                Table {table.table_number}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-md font-bold uppercase bg-stone-800 border border-stone-700 text-stone-300">
                {table.status}
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              {activeOrder
                ? `Active order contains ${activeOrder.items.length} dishes`
                : 'Tap items to compose and send order'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeOrder && onNavigateToBilling && (
              <button
                onClick={() => onNavigateToBilling(table.id)}
                className="px-3.5 py-2 bg-olive-600 hover:bg-olive-500 text-cream-50 rounded-xl text-xs font-bold min-h-[44px] transition-colors shadow-sm"
              >
                Bill Table
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-white text-xl font-bold rounded-xl hover:bg-stone-800 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {orderSuccessMsg && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-olive-600/20 border border-olive-500/40 text-stone-200 text-xs font-semibold flex justify-between items-center">
            <span>{orderSuccessMsg}</span>
            <button onClick={() => setOrderSuccessMsg(null)} className="text-gold-400 font-bold ml-2">
              ✕
            </button>
          </div>
        )}

        {/* Existing Active Order Items */}
        {activeOrder && activeOrder.items.length > 0 && (
          <div className="px-4 py-2 border-b border-stone-800 bg-stone-950/30">
            <details className="text-xs">
              <summary className="cursor-pointer font-bold text-stone-300 py-1 select-none flex items-center justify-between">
                <span>Already ordered items ({activeOrder.items.length})</span>
                <span className="text-gold-400">View</span>
              </summary>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pt-2">
                {activeOrder.items.map((it) => (
                  <div
                    key={it.id}
                    className={`flex items-center justify-between py-1.5 px-2.5 rounded-lg border ${
                      it.is_voided
                        ? 'bg-tableBill/10 border-tableBill/20 line-through text-stone-500'
                        : 'bg-stone-850/50 border-stone-800 text-cream-100'
                    }`}
                  >
                    <span>
                      {it.quantity}× {it.item_name}
                      {it.notes && <span className="text-[10px] text-stone-400 block">({it.notes})</span>}
                    </span>
                    <span className="font-semibold text-stone-300">
                      ₹{((it.unit_price_paise * it.quantity) / 100).toFixed(2)}
                      {it.is_voided && <span className="text-red-400 ml-1 font-bold">(VOID)</span>}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          </div>
        )}

        {/* Search Bar */}
        <div className="p-3 border-b border-stone-800 bg-stone-900/60">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menu dishes..."
            className="w-full px-3.5 py-2 bg-charcoal-900 border border-stone-700/80 rounded-xl text-cream-100 text-sm min-h-[44px] focus:outline-none focus:border-gold-500 placeholder-stone-500"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 px-3 py-2.5 overflow-x-auto border-b border-stone-800 scrollbar-none bg-stone-950/40">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategoryId(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap min-h-[40px] transition-colors border ${
                currentCategory === cat.id
                  ? 'bg-gold-600 text-charcoal-950 border-gold-500 shadow-sm'
                  : 'bg-stone-800/80 text-stone-300 border-stone-700 hover:bg-stone-750'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredItems.map((item) => {
            const inCart = cart[item.id];
            const qty = inCart?.quantity || 0;

            return (
              <div
                key={item.id}
                className="bg-charcoal-900/80 border border-stone-800 rounded-2xl p-3.5 flex flex-col gap-2 hover:border-stone-700 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border text-[9px] ${
                        item.is_veg
                          ? 'border-olive-500 text-olive-400'
                          : 'border-red-500 text-red-400'
                      }`}
                    >
                      ●
                    </span>
                    <span className="font-bold text-cream-100 text-sm">{item.name}</span>
                  </div>
                  <span className="font-extrabold text-sm text-gold-400">
                    ₹{(item.price_paise / 100).toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between mt-0.5">
                  {qty > 0 ? (
                    <input
                      type="text"
                      maxLength={100}
                      placeholder="Dish note: e.g. less spicy"
                      value={inCart.notes}
                      onChange={(e) => updateCartNotes(item.id, e.target.value)}
                      className="text-xs bg-stone-950/80 border border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-200 flex-1 mr-3 min-h-[38px] placeholder-stone-500"
                    />
                  ) : (
                    <div />
                  )}

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5">
                    {qty > 0 && (
                      <button
                        onClick={() => updateCartQuantity(item, -1)}
                        className="w-11 h-11 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-black text-lg flex items-center justify-center active:scale-95 transition-transform"
                      >
                        -
                      </button>
                    )}
                    {qty > 0 && (
                      <span className="w-8 text-center font-bold text-cream-50 text-sm">{qty}</span>
                    )}
                    <button
                      onClick={() => updateCartQuantity(item, 1)}
                      className="w-11 h-11 rounded-xl bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-black text-lg flex items-center justify-center active:scale-95 shadow-md shadow-gold-600/20 transition-transform"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="p-8 text-center text-stone-500 text-sm">
              No menu items found in this section.
            </div>
          )}
        </div>

        {/* Running Cart Bottom Footer */}
        <div className="p-4 sm:p-5 border-t border-stone-800 bg-charcoal-950 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-stone-400 block font-medium">
                {cartList.length === 0 ? 'Cart is empty' : `${cartList.length} items selected`}
              </span>
              <span className="text-xl font-black text-cream-50">
                ₹{(cartSubtotalPaise / 100).toFixed(2)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {table.status === 'occupied' && (
                <button
                  type="button"
                  onClick={handleRequestBill}
                  className="px-3.5 py-2.5 bg-stone-800 text-gold-300 hover:bg-stone-700 border border-stone-700 rounded-xl text-xs font-bold min-h-[44px] transition-colors"
                >
                  Request Bill
                </button>
              )}

              <button
                type="button"
                onClick={handleSendOrder}
                disabled={cartList.length === 0 || isSubmitting}
                className="px-6 py-2.5 bg-gold-600 hover:bg-gold-500 disabled:opacity-40 text-charcoal-950 text-sm font-bold rounded-xl min-h-[44px] shadow-lg shadow-gold-600/20 flex items-center gap-2 transition-all font-sans"
              >
                {isSubmitting ? 'Sending...' : 'Send Order ➔'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
