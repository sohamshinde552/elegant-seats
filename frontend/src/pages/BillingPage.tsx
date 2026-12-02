import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BillPreview, PaymentMethod } from '../types/models';
import { previewBill, settleBill } from '../api/billing';

export const BillingPage: React.FC = () => {
  const { tableId } = useParams<{ tableId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [isSettling, setIsSettling] = useState(false);
  const [settledSuccess, setSettledSuccess] = useState(false);

  const discountBps = Math.round(discountPercent * 100);

  // 1. Fetch live preview calculated strictly on the server
  const {
    data: preview,
    isLoading,
    error,
  } = useQuery<BillPreview>({
    queryKey: ['bill_preview', tableId, discountBps],
    queryFn: () => previewBill(tableId!, discountBps),
    enabled: !!tableId,
  });

  const handleSettle = async () => {
    if (!preview || !tableId) return;
    setIsSettling(true);

    try {
      await settleBill(tableId, {
        order_id: preview.order_id,
        discount_bps: discountBps,
        payment_method: paymentMethod,
      });
      setSettledSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    } catch (err: any) {
      alert(`Settlement failed: ${err.message}`);
    } finally {
      setIsSettling(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return <div className="p-12 text-center text-stone-400">Computing bill totals...</div>;
  }

  if (error || !preview) {
    return (
      <div className="max-w-md mx-auto p-6 mt-12 bg-stone-900 border border-stone-800 rounded-3xl text-center space-y-4">
        <span className="text-3xl block">⚠️</span>
        <h2 className="text-base font-bold text-cream-100">No Active Ticket</h2>
        <p className="text-xs text-stone-400">This table has no open orders waiting for billing settlement.</p>
        <button
          onClick={() => navigate('/floor')}
          className="px-5 py-2.5 bg-gold-600 text-charcoal-950 rounded-xl text-xs font-bold min-h-[44px]"
        >
          Return to Floor View
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Bar (hidden when printing) */}
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => navigate('/floor')}
          className="px-3.5 py-2 bg-stone-850 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-semibold min-h-[44px] transition-colors"
        >
          ← Back to Floor
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-stone-850 hover:bg-stone-800 text-cream-100 border border-stone-700/80 rounded-xl text-xs font-bold min-h-[44px] flex items-center gap-2 shadow-sm transition-colors"
          >
            <span>🖨️</span>
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      {settledSuccess && (
        <div className="p-4 rounded-2xl bg-olive-600/20 border border-olive-500/50 text-cream-100 text-sm font-semibold flex items-center justify-between print:hidden">
          <div>
            <span className="font-bold block">Bill Settled Successfully</span>
            <span className="text-xs text-olive-300">Table {preview.table_number} is now marked FREE.</span>
          </div>
          <button
            onClick={() => navigate('/floor')}
            className="px-4 py-2 bg-olive-600 text-cream-50 rounded-xl text-xs font-bold min-h-[44px]"
          >
            Floor View
          </button>
        </div>
      )}

      {/* Printable Receipt Card */}
      <div id="printable-bill" className="bg-cream-50 text-charcoal-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-300/80 print:shadow-none print:border-none print:p-0 print:bg-white">
        {/* Receipt Header */}
        <div className="text-center pb-4 border-b border-dashed border-stone-300">
          <h2 className="text-lg font-black tracking-tight uppercase text-charcoal-950 font-sans">
            ElegantSeats Restaurant
          </h2>
          <p className="text-[11px] text-stone-500 mt-0.5 font-medium">Official Tax Invoice / Guest Check</p>
          <div className="mt-2 text-xs font-bold bg-cream-200/80 inline-block px-3 py-1 rounded-full border border-stone-300">
            Table: {preview.table_number}
          </div>
        </div>

        {/* Items List */}
        <div className="py-4 border-b border-dashed border-stone-300 divide-y divide-stone-200">
          <div className="flex justify-between text-[11px] font-black text-stone-500 uppercase pb-1.5">
            <span>Item</span>
            <div className="flex gap-6">
              <span>Qty</span>
              <span>Amount</span>
            </div>
          </div>
          {preview.items
            .filter((it) => !it.is_voided)
            .map((it) => (
              <div key={it.id} className="py-2 flex justify-between text-xs sm:text-sm">
                <span className="font-medium text-stone-900">{it.item_name}</span>
                <div className="flex gap-6 font-semibold">
                  <span className="w-6 text-center text-stone-500">{it.quantity}</span>
                  <span className="w-16 text-right font-bold text-stone-900">
                    ₹{((it.unit_price_paise * it.quantity) / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
        </div>

        {/* Calculation Breakdown (All calculated server-side from paise) */}
        <div className="py-3.5 space-y-2 text-xs text-stone-600 border-b border-dashed border-stone-300">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-semibold text-stone-900">
              ₹{(preview.subtotal_paise / 100).toFixed(2)}
            </span>
          </div>

          {preview.discount_paise > 0 && (
            <div className="flex justify-between text-red-700 font-semibold">
              <span>Discount ({(preview.discount_bps / 100).toFixed(2)}%)</span>
              <span>-₹{(preview.discount_paise / 100).toFixed(2)}</span>
            </div>
          )}

          {preview.service_charge_paise > 0 && (
            <div className="flex justify-between">
              <span>Service Charge ({(preview.service_charge_bps / 100).toFixed(2)}%)</span>
              <span className="font-medium text-stone-900">₹{(preview.service_charge_paise / 100).toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between">
            <span>GST ({(preview.gst_rate_bps / 100).toFixed(2)}%)</span>
            <span className="font-medium text-stone-900">₹{(preview.gst_paise / 100).toFixed(2)}</span>
          </div>
        </div>

        {/* Grand Total */}
        <div className="pt-4 flex justify-between items-baseline">
          <span className="text-base font-black uppercase text-charcoal-950">Grand Total</span>
          <span className="text-2xl font-black text-olive-700">
            ₹{(preview.grand_total_paise / 100).toFixed(2)}
          </span>
        </div>

        <div className="mt-4 pt-3 border-t border-dashed border-stone-300 text-center text-[10px] text-stone-500">
          Thank you for dining with us!
        </div>
      </div>

      {/* Settle Form Controls (hidden when printing) */}
      {!settledSuccess && (
        <div className="bg-stone-900 border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4 print:hidden shadow-xl">
          <h3 className="text-xs font-bold text-stone-300 uppercase tracking-wider">
            Settlement Options
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-400 mb-1">
                Discount (0 - 50%)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Math.max(0, Math.min(50, Number(e.target.value))))}
                className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-400 mb-1">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm min-h-[44px]"
              >
                <option value="upi">UPI / QR Scan</option>
                <option value="cash">Cash</option>
                <option value="card">Card (POS)</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleSettle}
            disabled={isSettling}
            className="w-full py-3 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-black text-sm rounded-xl min-h-[44px] shadow-lg shadow-gold-600/20 transition-all font-sans"
          >
            {isSettling ? 'Processing...' : `Mark as Paid (₹${(preview.grand_total_paise / 100).toFixed(2)})`}
          </button>
        </div>
      )}
    </div>
  );
};
