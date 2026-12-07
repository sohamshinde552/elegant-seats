import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getCategories,
  getItems,
  createCategory,
  createItem,
  updateItem,
  deleteItem,
} from '../../api/menu';
import { MenuCategory, MenuItem } from '../../types/models';
import { MenuOCRModal } from './MenuOCRModal';

interface MenuManagementProps {
  currency?: string;
  isOwnerOrManager: boolean;
}

export const MenuManagement: React.FC<MenuManagementProps> = ({
  currency = 'INR',
  isOwnerOrManager,
}) => {
  const queryClient = useQueryClient();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [isOCRModalOpen, setIsOCRModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Form states for manual Add / Edit item
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemPrice, setItemPrice] = useState<string>('');
  const [itemIsVeg, setItemIsVeg] = useState(true);
  const [itemIsAvailable, setItemIsAvailable] = useState(true);

  // Form states for Category creation
  const [newCategoryName, setNewCategoryName] = useState('');

  // Notifications / status
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Fetch categories
  const { data: categories = [], isLoading: isLoadingCats } = useQuery<MenuCategory[]>({
    queryKey: ['menu_categories'],
    queryFn: getCategories,
  });

  // Fetch items
  const { data: items = [], isLoading: isLoadingItems } = useQuery<MenuItem[]>({
    queryKey: ['menu_items'],
    queryFn: () => getItems(),
  });

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Create Category Mutation
  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => createCategory({ name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_categories'] });
      setIsCategoryModalOpen(false);
      setNewCategoryName('');
      showFeedback('success', 'New category created successfully!');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to create category.');
    },
  });

  // Create Item Mutation
  const createItemMutation = useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] });
      setIsAddModalOpen(false);
      resetItemForm();
      showFeedback('success', 'Menu dish added successfully!');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to add menu item.');
    },
  });

  // Update Item Mutation
  const updateItemMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MenuItem> }) => updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] });
      setEditingItem(null);
      resetItemForm();
      showFeedback('success', 'Menu dish updated successfully!');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to update menu item.');
    },
  });

  // Delete Item Mutation
  const deleteItemMutation = useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] });
      showFeedback('success', 'Menu dish deleted.');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to delete menu item.');
    },
  });

  const resetItemForm = () => {
    setItemName('');
    setItemCategory(categories[0]?.id || '');
    setItemPrice('');
    setItemIsVeg(true);
    setItemIsAvailable(true);
  };

  const handleOpenAdd = () => {
    resetItemForm();
    if (categories.length > 0) {
      setItemCategory(categories[0].id);
    }
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category_id);
    setItemPrice((item.price_paise / 100).toFixed(2));
    setItemIsVeg(item.is_veg);
    setItemIsAvailable(item.is_available);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(itemPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      showFeedback('error', 'Please enter a valid price.');
      return;
    }
    const pricePaise = Math.round(priceNum * 100);

    if (editingItem) {
      updateItemMutation.mutate({
        id: editingItem.id,
        data: {
          category_id: itemCategory,
          name: itemName.trim(),
          price_paise: pricePaise,
          is_veg: itemIsVeg,
          is_available: itemIsAvailable,
        },
      });
    } else {
      if (!itemCategory) {
        showFeedback('error', 'Please select or create a category first.');
        return;
      }
      createItemMutation.mutate({
        category_id: itemCategory,
        name: itemName.trim(),
        price_paise: pricePaise,
        is_veg: itemIsVeg,
        is_available: itemIsAvailable,
      });
    }
  };

  const filteredItems = items.filter((item) => {
    if (selectedCategoryId === 'all') return true;
    return item.category_id === selectedCategoryId;
  });

  const getCategoryName = (catId: string) => {
    const found = categories.find((c) => c.id === catId);
    return found ? found.name : 'General';
  };

  return (
    <div className="space-y-6">
      {/* Header and Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-800 pb-5">
        <div>
          <h2 className="text-lg font-bold text-cream-100 flex items-center gap-2">
            Menu Catalog Management
          </h2>
          <p className="text-xs text-stone-400">
            Create, edit, or remove dishes, manage categories, or batch upload via OCR & manual entry.
          </p>
        </div>

        {isOwnerOrManager && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsOCRModalOpen(true)}
              className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-cream-100 border border-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all min-h-[40px]"
            >
              Import Menu (AI / CSV)
            </button>
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all min-h-[40px]"
            >
              + Category
            </button>
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md shadow-gold-600/20 min-h-[40px]"
            >
              Add Dish
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold transition-all ${
            feedback.type === 'success'
              ? 'bg-olive-600/20 border border-olive-500/40 text-stone-200'
              : 'bg-tableBill/20 border border-tableBill/40 text-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Category Pills Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        <button
          onClick={() => setSelectedCategoryId('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
            selectedCategoryId === 'all'
              ? 'bg-gold-600 text-charcoal-950 shadow-sm'
              : 'bg-charcoal-900 text-stone-400 hover:text-cream-100 border border-stone-800'
          }`}
        >
          All Items ({items.length})
        </button>
        {categories.map((cat) => {
          const count = items.filter((i) => i.category_id === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategoryId === cat.id
                  ? 'bg-gold-600 text-charcoal-950 shadow-sm'
                  : 'bg-charcoal-900 text-stone-400 hover:text-cream-100 border border-stone-800'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Dishes Grid / List */}
      {isLoadingItems || isLoadingCats ? (
        <div className="py-12 text-center text-xs text-stone-500">Loading restaurant dishes...</div>
      ) : filteredItems.length === 0 ? (
        <div className="p-8 text-center bg-stone-900/60 border border-stone-800/80 rounded-3xl space-y-3">
          <h3 className="text-sm font-semibold text-cream-100">No menu items found</h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            {categories.length === 0
              ? 'Start by creating your first category or snap a picture of your physical menu with OCR.'
              : 'No items in this category yet. Add dishes manually or scan your menu card.'}
          </p>
          {isOwnerOrManager && (
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={handleOpenAdd}
                className="px-4 py-2 bg-gold-600 text-charcoal-950 font-bold rounded-xl text-xs"
              >
                + Add Dish Manually
              </button>
              <button
                onClick={() => setIsOCRModalOpen(true)}
                className="px-4 py-2 bg-stone-800 border border-stone-700 text-cream-100 rounded-xl text-xs font-semibold"
              >
                Scan Photo
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`bg-stone-900/80 border ${
                item.is_available ? 'border-stone-800' : 'border-red-950/40 opacity-75'
              } rounded-2xl p-4 flex flex-col justify-between hover:border-stone-700 transition-all`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        item.is_veg ? 'bg-olive-500' : 'bg-red-500'
                      }`}
                      title={item.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
                    />
                    <h4 className="text-sm font-bold text-cream-100 leading-snug">{item.name}</h4>
                  </div>
                  <span className="text-xs font-mono font-bold text-gold-400">
                    {currency} {(item.price_paise / 100).toFixed(2)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-stone-950 text-stone-400 border border-stone-800">
                    {getCategoryName(item.category_id)}
                  </span>
                  {!item.is_available && (
                    <span className="text-[10px] font-semibold text-red-400 bg-red-950/40 px-1.5 py-0.5 rounded">
                      Sold Out
                    </span>
                  )}
                </div>
              </div>

              {isOwnerOrManager && (
                <div className="mt-4 pt-3 border-t border-stone-800/80 flex items-center justify-between">
                  <button
                    onClick={() =>
                      updateItemMutation.mutate({
                        id: item.id,
                        data: { is_available: !item.is_available },
                      })
                    }
                    className={`text-[11px] font-medium transition-colors ${
                      item.is_available
                        ? 'text-stone-400 hover:text-stone-200'
                        : 'text-olive-400 hover:text-olive-300 font-bold'
                    }`}
                  >
                    {item.is_available ? 'Mark Unavailable' : 'Make Available'}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="px-2.5 py-1 text-xs text-gold-400 hover:text-gold-300 font-semibold bg-stone-950 border border-stone-800 rounded-lg hover:border-gold-500/40 transition-all"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
                          deleteItemMutation.mutate(item.id);
                        }
                      }}
                      className="px-2 py-1 text-xs text-stone-500 hover:text-red-400 transition-colors"
                      title="Delete Item"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Manual Add / Edit Modal */}
      {(isAddModalOpen || editingItem) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/80 backdrop-blur-sm">
          <div className="bg-stone-900 border border-stone-700 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <h3 className="text-base font-bold text-cream-100">
                {editingItem ? 'Edit Menu Dish' : 'Add Dish Manually'}
              </h3>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingItem(null);
                }}
                className="text-stone-400 hover:text-cream-100 text-sm p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Butter Chicken or Paneer Tikka"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">Category *</label>
                <select
                  required
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                >
                  {categories.length === 0 && <option value="">No categories available</option>}
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  Price ({currency}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-semibold text-stone-300 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemIsVeg}
                    onChange={(e) => setItemIsVeg(e.target.checked)}
                    className="w-4 h-4 accent-olive-500 rounded"
                  />
                  <span>Vegetarian Dish</span>
                </label>

                <label className="text-xs font-semibold text-stone-300 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemIsAvailable}
                    onChange={(e) => setItemIsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-gold-500 rounded"
                  />
                  <span>Available Now</span>
                </label>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingItem(null);
                  }}
                  className="w-1/2 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl text-xs font-bold transition-all min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createItemMutation.isPending || updateItemMutation.isPending}
                  className="w-1/2 py-2.5 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-gold-600/20 min-h-[44px]"
                >
                  {createItemMutation.isPending || updateItemMutation.isPending
                    ? 'Saving...'
                    : editingItem
                    ? 'Update Dish'
                    : 'Save Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Creation Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/80 backdrop-blur-sm">
          <div className="bg-stone-900 border border-stone-700 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <h3 className="text-base font-bold text-cream-100">Create New Category</h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-stone-400 hover:text-cream-100 text-sm p-1"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newCategoryName.trim()) {
                  createCategoryMutation.mutate(newCategoryName.trim());
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Starters, Desserts, Beverages"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="w-1/2 py-2.5 bg-stone-800 text-stone-300 rounded-xl text-xs font-bold min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCategoryMutation.isPending}
                  className="w-1/2 py-2.5 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs transition-all min-h-[44px]"
                >
                  {createCategoryMutation.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OCR Scan & Review Modal */}
      {isOCRModalOpen && (
        <MenuOCRModal
          onClose={() => setIsOCRModalOpen(false)}
          onImportComplete={() => {
            setIsOCRModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['menu_items'] });
            queryClient.invalidateQueries({ queryKey: ['menu_categories'] });
            showFeedback('success', 'OCR items imported into menu successfully!');
          }}
        />
      )}
    </div>
  );
};
