import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getDailyReport, DailyReport } from '../api/reports';
import { SkeletonHandoff } from '../components/fx';

export const ReportsPage: React.FC = () => {
  const { data: report, isLoading, error } = useQuery<DailyReport>({
    queryKey: ['daily_report'],
    queryFn: getDailyReport,
    refetchInterval: 15000,
  });

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-cream-100">Daily Sales Summary</h1>
        <p className="text-xs text-stone-400">
          Financial performance and dish movement for {report?.date || 'today'}
        </p>
      </div>

      {isLoading ? (
        <SkeletonHandoff loading={true} rows={4} rowHeightClass="h-20">
          <div />
        </SkeletonHandoff>
      ) : error || !report ? (
        <div className="p-8 text-center text-red-400 text-sm">Failed to load report data.</div>
      ) : (
        <>
          {/* Key Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-5 shadow-lg">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                Settled Revenue
              </span>
              <div className="text-3xl font-black text-olive-400 font-sans">
                ₹{(report.total_sales_paise / 100).toFixed(2)}
              </div>
              <span className="text-[11px] text-stone-500 mt-1 block">Gross sales collected today</span>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-5 shadow-lg">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                Bills Settled
              </span>
              <div className="text-3xl font-black text-gold-400 font-sans">{report.bills_count}</div>
              <span className="text-[11px] text-stone-500 mt-1 block">Completed guest checks</span>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-5 shadow-lg">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                Total Orders
              </span>
              <div className="text-3xl font-black text-teal-400 font-sans">{report.orders_count}</div>
              <span className="text-[11px] text-stone-500 mt-1 block">Table sessions initiated</span>
            </div>
          </div>

          {/* Top 5 Items */}
          <div className="bg-stone-900 border border-stone-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="p-4 sm:p-5 bg-charcoal-900/60 border-b border-stone-800">
              <h2 className="text-xs font-bold text-stone-300 uppercase tracking-wider">
                Top 5 High-Volume Dishes
              </h2>
            </div>

            {report.top_items.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                No food orders recorded today yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-800/80">
                <div className="grid grid-cols-12 px-4 py-2.5 text-[11px] font-bold text-stone-400 uppercase bg-stone-950/30">
                  <span className="col-span-1">#</span>
                  <span className="col-span-6">Item Name</span>
                  <span className="col-span-2 text-center">Portions</span>
                  <span className="col-span-3 text-right">Revenue</span>
                </div>
                {report.top_items.map((item, idx) => (
                  <div
                    key={item.item_name}
                    className="grid grid-cols-12 px-4 py-3.5 text-sm items-center hover:bg-stone-850/40 transition-colors"
                  >
                    <span className="col-span-1 text-stone-500 font-bold">{idx + 1}</span>
                    <span className="col-span-6 font-semibold text-cream-100">{item.item_name}</span>
                    <span className="col-span-2 text-center font-bold text-stone-300">
                      {item.total_quantity}
                    </span>
                    <span className="col-span-3 text-right font-black text-olive-400">
                      ₹{(item.total_sales_paise / 100).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
