import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ShoppingListItem } from '../types/recipe';

interface ShoppingListViewProps {
  items: ShoppingListItem[];
  onAddItem: (item: string, amount: string, recipeTitle: string) => void;
  onToggleItem: (itemId: string, checked: boolean) => void;
  onRemoveItem: (itemId: string) => void;
  onClearChecked: () => void;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  onAddItem,
  onToggleItem,
  onRemoveItem,
  onClearChecked,
}) => {
  const [newItem, setNewItem] = useState('');
  const [newAmount, setNewAmount] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    onAddItem(newItem.trim(), newAmount.trim() || '1', 'Added manually');
    setNewItem('');
    setNewAmount('');
  };

  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <section aria-label="Missing ingredient shopping list" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            Shopping List
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Missing pantry items or extras saved from recipes and 3-day meal plans.
          </p>
        </div>
        {checkedCount > 0 && (
          <button
            type="button"
            onClick={onClearChecked}
            className="text-xs font-medium text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline whitespace-nowrap shrink-0"
          >
            Clear checked ({checkedCount})
          </button>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 pb-6 border-b border-zinc-100">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add missing item (e.g. Coconut milk, Berbere)"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
          />
          <input
            type="text"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Qty (e.g. 1 can)"
            className="sm:w-36 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
          />
          <button
            type="submit"
            disabled={!newItem.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </form>

        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            Your shopping list is empty. Tap <span className="font-medium text-zinc-800">+ List</span>{' '}
            next to any recipe ingredient to save missing items here.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 mt-2">
            {items.map((entry) => (
              <li key={entry.itemId} className="py-3.5 flex items-center justify-between gap-4">
                <label className="flex items-start gap-3 cursor-pointer select-none min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={entry.checked}
                    onChange={() => onToggleItem(entry.itemId, !entry.checked)}
                    className="mt-1 h-4 w-4 rounded border-zinc-300 text-emerald-800 focus:ring-emerald-800"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        entry.checked ? 'line-through text-zinc-400' : 'text-zinc-900'
                      }`}
                    >
                      <span className="font-mono text-xs text-zinc-500 tabular-nums mr-2">
                        {entry.amount}
                      </span>
                      {entry.item}
                    </p>
                    <p className="text-xs text-zinc-500 truncate">{entry.recipeTitle}</p>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() => onRemoveItem(entry.itemId)}
                  aria-label={`Remove ${entry.item}`}
                  className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-700 transition-colors shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
