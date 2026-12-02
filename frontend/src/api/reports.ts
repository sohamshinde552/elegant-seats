import { apiRequest } from './client';

export interface TopItemStats {
  item_name: string;
  total_quantity: number;
  total_sales_paise: number;
}

export interface DailyReport {
  date: string;
  total_sales_paise: number;
  orders_count: number;
  bills_count: number;
  top_items: TopItemStats[];
  currency: string;
}

export async function getDailyReport(): Promise<DailyReport> {
  return apiRequest<DailyReport>('/api/v1/reports/daily');
}
