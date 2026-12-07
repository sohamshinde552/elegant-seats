import { apiRequest } from './client';
import { MenuCategory, MenuItem } from '../types/models';

export interface OCRExtractedItem {
  category: string;
  name: string;
  price_paise: number;
  is_veg: boolean;
  is_available: boolean;
}

export interface OCRPreviewResult {
  raw_text: string;
  categories: string[];
  items: OCRExtractedItem[];
  total_extracted: number;
}

export interface BulkImportResponse {
  imported_count: number;
  categories_created: number;
  items: MenuItem[];
}

export async function getCategories(): Promise<MenuCategory[]> {
  return apiRequest<MenuCategory[]>('/api/v1/menu/categories');
}

export async function createCategory(data: { name: string; display_order?: number }): Promise<MenuCategory> {
  return apiRequest<MenuCategory>('/api/v1/menu/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getItems(categoryId?: string, availableOnly = false): Promise<MenuItem[]> {
  return apiRequest<MenuItem[]>('/api/v1/menu/items', {
    params: {
      category_id: categoryId,
      available_only: availableOnly,
    },
  });
}

export async function createItem(data: {
  category_id: string;
  name: string;
  price_paise: number;
  is_veg: boolean;
  is_available: boolean;
}): Promise<MenuItem> {
  return apiRequest<MenuItem>('/api/v1/menu/items', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateItem(
  id: string,
  data: Partial<{
    category_id: string;
    name: string;
    price_paise: number;
    is_veg: boolean;
    is_available: boolean;
  }>
): Promise<MenuItem> {
  return apiRequest<MenuItem>(`/api/v1/menu/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteItem(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/menu/items/${id}`, {
    method: 'DELETE',
  });
}

async function uploadMenuFile(endpoint: string, file: File): Promise<OCRPreviewResult> {
  const formData = new FormData();
  formData.append('file', file);

  const csrfToken = document.cookie.match(/(^| )tf_csrf_token=([^;]+)/)?.[2] || sessionStorage.getItem('tf_csrf_token') || localStorage.getItem('tf_csrf_token');
  const headers: Record<string, string> = {};
  if (csrfToken) {
    headers['X-CSRF-Token'] = decodeURIComponent(csrfToken);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
    credentials: 'include',
    headers,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Menu import failed' }));
    throw new Error(err.detail || 'Menu import failed');
  }

  return response.json();
}

export async function scanMenuVision(file: File): Promise<OCRPreviewResult> {
  return uploadMenuFile('/api/v1/menu/import/vision', file);
}

export async function uploadMenuSpreadsheet(file: File): Promise<OCRPreviewResult> {
  return uploadMenuFile('/api/v1/menu/import/spreadsheet', file);
}

export async function bulkImportOCRItems(
  items: Array<{
    category_name: string;
    name: string;
    price_paise: number;
    is_veg: boolean;
    is_available: boolean;
  }>
): Promise<BulkImportResponse> {
  return apiRequest<BulkImportResponse>('/api/v1/menu/ocr/import', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}
