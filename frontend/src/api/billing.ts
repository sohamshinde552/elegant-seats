import { apiRequest } from './client';
import { BillPreview, PaymentMethod } from '../types/models';

export async function previewBill(tableId: string, discountBps = 0): Promise<BillPreview> {
  return apiRequest<BillPreview>(`/api/v1/tables/${tableId}/bill/preview`, {
    params: { discount_bps: discountBps },
  });
}

export async function settleBill(
  tableId: string,
  data: {
    order_id: string;
    discount_bps: number;
    payment_method: PaymentMethod;
  }
): Promise<any> {
  return apiRequest(`/api/v1/tables/${tableId}/bill/settle`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getBill(billId: string): Promise<any> {
  return apiRequest(`/api/v1/bills/${billId}`);
}
