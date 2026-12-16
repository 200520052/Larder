import React, { useRef, useState } from 'react';
import { Plus, X, Minus, Loader2, Camera, CalendarDays } from 'lucide-react';
import type { CuisineStyle, GenerateRecipesRequest } from '../types/recipe';

interface IngredientBuilderProps {
  ingredients: string[];
  onAddIngredients: (items: string[]) => void;
  onRemoveIngredient: (item: string) => void;
  onToggleIngredient: (item: string) => void;
  onClearIngredients: () => void;
  onLoadSample: () => void;
  cookTime: GenerateRecipesRequest['cookTime'];
  onChangeCookTime: (val: GenerateRecipesRequest['cookTime']) => void;
  mealType: GenerateRecipesRequest['mealType'];
  onChangeMealType: (val: GenerateRecipesRequest['mealType']) => void;
  dietary: GenerateRecipesRequest['dietary'];
  onChangeDietary: (val: GenerateRecipesRequest['dietary']) => void;
  cuisineStyle: CuisineStyle;
  onChangeCuisineStyle: (val: CuisineStyle) => void;
  servings: number;
  onChangeServings: (val: number) => void;
  pantryStaples: boolean;
  onChangePantryStaples: (val: boolean) => void;
  onGenerate: (extraIngredients?: string[]) => void;
  onGenerateMealPlan: (extraIngredients?: string[]) => void;
  isGenerating: boolean;
  isGeneratingPlan: boolean;
}

type ShelfCategory = 'greens' | 'tubers' | 'spices' | 'proteins';

const LEFTOVER_SHELVES: Record<ShelfCategory, { label: string; items: string[] }> = {
  greens: {
    label: 'African & Leafy Greens',
    items: [
      'Mrenda (jute mallow)',
      'Suga / Osuga',
      'Saga (spider plant)',
      'Sukuma wiki',
      'Managu (nightshade)',
      'Terere (amaranth)',
      'Kunde (cowpea leaves)',
      'Ugwu (pumpkin leaves)',
      'Cassava leaves',
      'Okra',
      'Spinach',
    ],
  },
  tubers: {
    label: 'Yams, Potatoes & Starches',
    items: [
      'Yams',
      'Sweet potatoes',
      'Irish potatoes',
      'Arrowroots (ndũma)',
      'Plantains',
      'Cassava',
      'Leftover ugali',
      'Pap / Sadza',
      'Injera',
      'Chapati',
      'Cooked rice',
      'Couscous',
    ],
  },
  spices: {
    label: 'Spices & Regional Staples',
    items: [
      'Egusi (melon seeds)',
      'Ogbono',
      'Gari',
      'Berbere spice',
      'Suya spice',
      'Harissa paste',
      'Dawadawa / Iru',
      'Peanut butter',
      'Coconut milk',
      'Curry powder',
      'Ginger & garlic',
    ],
  },
  proteins: {
    label: 'Proteins & Produce',
    items: [
      'Eggs',
      'Black-eyed peas',
      'Githeri (beans & maize)',
      'Chicken breast',
      'Tilapia or fish',
      'Chickpeas',
      'Red lentils',
      'Tomatoes',
      'Avocado',
      'Lemon',
    ],
  },
};

const COOK_TIME_OPTIONS: { value: GenerateRecipesRequest['cookTime']; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
];

const MEAL_OPTIONS: { value: GenerateRecipesRequest['mealType']; label: string }[] = [
  { value: 'any', label: 'Any' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];

const DIETARY_OPTIONS: { value: GenerateRecipesRequest['dietary']; label: string }[] = [
  { value: 'none', label: 'No restriction' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten-free', label: 'Gluten-Free' },
  { value: 'dairy-free', label: 'Dairy-Free' },
];

const CUISINE_OPTIONS: { value: CuisineStyle; label: string }[] = [
  { value: 'any', label: 'Any cuisine' },
  { value: 'pan-african', label: 'Pan-African' },
  { value: 'east-african', label: 'East African' },
  { value: 'west-african', label: 'West African' },
  { value: 'north-african', label: 'North African' },
  { value: 'southern-african', label: 'Southern African' },
];

async function compressImageForScan(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const IngredientBuilder: React.FC<IngredientBuilderProps> = ({
  ingredients,
  onAddIngredients,
  onRemoveIngredient,
  onToggleIngredient,
  onClearIngredients,
  onLoadSample,
  cookTime,
  onChangeCookTime,
  mealType,
  onChangeMealType,
  dietary,
  onChangeDietary,
  cuisineStyle,
  onChangeCuisineStyle,
  servings,
  onChangeServings,
  pantryStaples,
  onChangePantryStaples,
  onGenerate,
  onGenerateMealPlan,
  isGenerating,
  isGeneratingPlan,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [activeShelf, setActiveShelf] = useState<ShelfCategory>('greens');
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsePendingInput = () =>
    inputValue
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = parsePendingInput();
    if (parts.length > 0) {
      onAddIngredients(parts);
      setInputValue('');
    }
  };

  const commitPendingAndRun = (callback: (extra?: string[]) => void) => {
    const pending = parsePendingInput();
    if (pending.length > 0) {
      onAddIngredients(pending);
      setInputValue('');
    }
    callback(pending.length > 0 ? pending : undefined);
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    setScanMessage(null);
    setIsScanningPhoto(true);

    try {
      const { base64, mimeType } = await compressImageForScan(file);
      const response = await fetch('/api/recipes/scan-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      const rawText = await response.text();
      let data: { ingredients?: string[]; note?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Photo scan error (${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Could not scan fridge photo.');
      }

      const found = data.ingredients || [];
      if (found.length === 0) {
        setScanMessage('No clear food items were detected. Try a closer, well-lit photo.');
      } else {
        onAddIngredients(found);
        setScanMessage(`Added ${found.length} items from photo: ${data.note || found.join(', ')}`);
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to scan photo.');
    } finally {
      setIsScanningPhoto(false);
    }
  };

  const hasAnyIngredients = ingredients.length > 0 || inputValue.trim().length > 0;
  const normalizedSet = new Set(ingredients.map((i) => i.toLowerCase()));

  return (
    <section
      aria-label="Leftover ingredients builder"
      className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-zinc-100">
        <div>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-zinc-900">
            What is in your fridge or larder?
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Type ingredients separated by commas, upload a fridge photo, or pick from the shelves.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="text-xs font-semibold text-emerald-800 underline-offset-4 hover:text-emerald-900 hover:underline whitespace-nowrap"
          >
            Try Sample Fridge
          </button>
          {ingredients.length > 0 && (
            <button
              type="button"
              onClick={onClearIngredients}
              className="text-xs font-medium text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline whitespace-nowrap"
            >
              Clear all ({ingredients.length})
            </button>
          )}
        </div>
      </div>

      {/* Add Input + Fridge Photo Scan */}
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
        <label htmlFor="ingredient-input" className="sr-only">
          Add leftover ingredient
        </label>
        <input
          id="ingredient-input"
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="e.g. yams, mrenda, suga, egusi, berbere, sweet potatoes..."
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
        />
        <div className="flex gap-2 shrink-0">
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanningPhoto}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isScanningPhoto ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-800" aria-hidden="true" />
            ) : (
              <Camera className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            )}
            <span>{isScanningPhoto ? 'Scanning...' : 'Scan Photo'}</span>
          </button>
        </div>
      </form>

      {scanMessage && (
        <p className="mt-3 text-xs font-medium text-emerald-800">{scanMessage}</p>
      )}
      {scanError && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700">
          {scanError}
        </p>
      )}

      {/* Active Ingredient List */}
      <div className="mt-5">
        {ingredients.length === 0 ? (
          <p className="text-sm text-zinc-500 py-2">
            No leftovers added yet. Type an item, scan a fridge photo, or pick from the shelves below.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2" role="list" aria-label="Added leftover ingredients">
            {ingredients.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onRemoveIngredient(item)}
                className="inline-flex items-center gap-2 rounded-md border border-emerald-800/25 bg-emerald-50/70 px-3 py-1.5 text-sm font-medium text-emerald-950 transition-colors hover:bg-emerald-100/80 whitespace-nowrap shrink-0"
                title={`Remove ${item}`}
              >
                <span>{item}</span>
                <X className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Categorized Quick-add shelves */}
      <div className="mt-6 pt-6 border-t border-zinc-100">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs font-medium text-zinc-500">Quick-add ingredients</p>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-stone-100 p-1">
            {(Object.keys(LEFTOVER_SHELVES) as ShelfCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveShelf(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeShelf === key
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {LEFTOVER_SHELVES[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {LEFTOVER_SHELVES[activeShelf].items.map((item) => {
            const active = normalizedSet.has(item.toLowerCase());
            return (
              <button
                key={item}
                type="button"
                onClick={() => onToggleIngredient(item)}
                aria-pressed={active}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border border-zinc-900 bg-zinc-900 text-white'
                    : 'border border-zinc-200 bg-stone-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100'
                }`}
              >
                {active ? `Added: ${item}` : `+ ${item}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kitchen Constraints */}
      <div className="mt-6 pt-6 border-t border-zinc-100 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-5">
        <div>
          <span className="block text-xs font-medium text-zinc-600 mb-2">Cook time</span>
          <div className="flex flex-wrap gap-1 rounded-lg bg-stone-100 p-1">
            {COOK_TIME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeCookTime(opt.value)}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cookTime === opt.value
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-600 mb-2">Meal</span>
          <div className="flex flex-wrap gap-1 rounded-lg bg-stone-100 p-1">
            {MEAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeMealType(opt.value)}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mealType === opt.value
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="cuisine-select" className="block text-xs font-medium text-zinc-600 mb-2">
            Culinary tradition
          </label>
          <select
            id="cuisine-select"
            value={cuisineStyle}
            onChange={(e) => onChangeCuisineStyle(e.target.value as CuisineStyle)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
          >
            {CUISINE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dietary-select" className="block text-xs font-medium text-zinc-600 mb-2">
            Dietary preference
          </label>
          <select
            id="dietary-select"
            value={dietary}
            onChange={(e) => onChangeDietary(e.target.value as GenerateRecipesRequest['dietary'])}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15"
          >
            {DIETARY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-600 mb-2">Servings</span>
          <div className="flex items-center justify-between rounded-lg border border-zinc-300 bg-white px-2 py-1">
            <button
              type="button"
              onClick={() => onChangeServings(Math.max(1, servings - 1))}
              aria-label="Decrease servings"
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="font-mono text-sm font-medium text-zinc-900 tabular-nums">
              {servings} {servings === 1 ? 'serving' : 'servings'}
            </span>
            <button
              type="button"
              onClick={() => onChangeServings(Math.min(8, servings + 1))}
              aria-label="Increase servings"
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer Action Row */}
      <div className="mt-6 pt-6 border-t border-zinc-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <label className="inline-flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={pantryStaples}
            onChange={(e) => onChangePantryStaples(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-300 text-emerald-800 focus:ring-emerald-800"
          />
          <span>Assume basic pantry staples (oil, onions, garlic, ginger, spices)</span>
        </label>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => commitPendingAndRun(onGenerateMealPlan)}
            disabled={!hasAnyIngredients || isGeneratingPlan || isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            {isGeneratingPlan ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-800" aria-hidden="true" />
            ) : (
              <CalendarDays className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            )}
            <span>{isGeneratingPlan ? 'Planning 3 Days...' : 'Build 3-Day Plan'}</span>
          </button>

          <button
            type="button"
            onClick={() => commitPendingAndRun(onGenerate)}
            disabled={!hasAnyIngredients || isGenerating || isGeneratingPlan}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 whitespace-nowrap shrink-0"
          >
            {isGenerating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isGenerating ? 'Creating Recipes...' : 'Generate Recipes'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
