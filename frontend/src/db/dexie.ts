import Dexie, { type Table } from 'dexie';
import {
  RestaurantTable,
  MenuCategory,
  MenuItem,
  Order,
  OutboxEvent,
  AttentionItem
} from '../types/models';

export class TableFlowDB extends Dexie {
  restaurantTables!: Table<RestaurantTable, string>;
  menuCategories!: Table<MenuCategory, string>;
  menuItems!: Table<MenuItem, string>;
  activeOrders!: Table<Order, string>;
  outbox!: Table<OutboxEvent, string>;
  attentionList!: Table<AttentionItem, string>;

  constructor() {
    super('TableFlowDB');
    this.version(1).stores({
      restaurantTables: 'id, table_number, status',
      menuCategories: 'id, display_order',
      menuItems: 'id, category_id, is_available',
      activeOrders: 'id, table_id, status',
      outbox: 'id, created_at, status, retry_count',
      attentionList: 'id, created_at, resolved'
    });
  }
}

export const db = new TableFlowDB();

export async function clearOfflineCache(): Promise<void> {
  await Promise.all([
    db.restaurantTables.clear(),
    db.menuCategories.clear(),
    db.menuItems.clear(),
    db.activeOrders.clear(),
    db.outbox.clear(),
    db.attentionList.clear(),
  ]);
}
