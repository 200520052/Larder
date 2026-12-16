import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Timer,
  AlertCircle,
  Loader2,
  UtensilsCrossed,
  Share2,
  CheckCircle2,
  RefreshCw,
  ShoppingBasket,
  X,
} from 'lucide-react';
import type { IngredientSubstitute, Recipe, RecipeIngredient } from '../types/recipe';

interface RecipeShowcaseProps {
  recipes: Recipe[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  isGenerating: boolean;
  isAdapting: boolean;
  error: string | null;
  onRetry: () => void;
  onAdaptRecipe: (recipe: Recipe, adaptation: string) => void;
  isSaved: (id: string) => boolean;
  onToggleSave: (recipe: Recipe) => void;
  onMarkCooked: (recipe: Recipe) => void;
  onShareRecipe: (recipe: Recipe) => Promise<string | null>;
  onAddToShopping: (item: string, amount: string, recipeTitle: string) => void;
  availableLeftovers: string[];
  onStartTimer: (label: string, minutes: number) => void;
  onLoadPreset: (items: string[]) => void;
  sharedByAuthor?: string | null;
}

const STARTER_PRESETS = [
  {
    title: 'Crispy Chickpea & Roasted Veg Grain Bowl',
    meta: '25 min · 2 servings · Skillet & Grain Base',
    summary:
      'Turns leftover cooked grains, canned chickpeas, and odds-and-ends vegetables into a crisp, herb-dressed bowl.',
    image: '/src/assets/images/recipe_skillet_bowl_1797407176836.jpg',
    imageAlt: 'Overhead view of a seared vegetable, crispy chickpea, and herb grain bowl in stoneware',
    items: ['Cooked rice', 'Chickpeas', 'Tomatoes', 'Spinach', 'Lemon', 'Ginger & garlic'],
  },
  {
    title: 'Cast-Iron Garden Herb & Vegetable Frittata',
    meta: '20 min · 2 servings · Stovetop to Broiler',
    summary:
      'Binds leftover roasted vegetables, soft herbs, and crumbling cheese together in a golden skillet frittata.',
    image: '/src/assets/images/recipe_rustic_frittata_1797407178147.jpg',
    imageAlt: 'Golden herb and roasted vegetable frittata in a cast-iron skillet on a limestone counter',
    items: ['Eggs', 'Tomatoes', 'Spinach', 'Sukuma wiki', 'Irish potatoes'],
  },
];

const AFRICAN_PRESETS = [
  {
    region: 'East African · Kenya & Uganda',
    title: 'Kienyeji Mukimo Hash with Saga, Suga & Sweet Potatoes',
    meta: '25 min · 2 servings · Stovetop Skillet',
    summary:
      'Turns leftover boiled sweet potatoes, Irish potatoes, and wilted saga or suga greens into a crisp-edged skillet mukimo hash.',
    items: [
      'Sweet potatoes',
      'Irish potatoes',
      'Saga (spider plant)',
      'Suga / Osuga',
      'Sukuma wiki',
    ],
  },
  {
    region: 'West & Central African · Nigeria & Cameroon',
    title: 'Spiced Yam, Mrenda & Groundnut Skillet Stew',
    meta: '25 min · 2 servings · One-Pot Stew',
    summary:
      'Simmers cubed leftover yams and black-eyed peas in a silky tomato-peanut broth thickened gently with mrenda (jute mallow).',
    items: ['Yams', 'Mrenda (jute mallow)', 'Black-eyed peas', 'Tomatoes', 'Peanut butter'],
  },
];

const QUICK_ADAPTATIONS = [
  'Make it vegetarian',
  'Make it dairy-free',
  'Make it faster (under 15 min)',
  'Add a spicy kick',
];

export const RecipeShowcase: React.FC<RecipeShowcaseProps> = ({
  recipes,
  selectedIndex,
  onSelectIndex,
  isGenerating,
  isAdapting,
  error,
  onRetry,
  onAdaptRecipe,
  isSaved,
  onToggleSave,
  onMarkCooked,
  onShareRecipe,
  onAddToShopping,
  availableLeftovers,
  onStartTimer,
  onLoadPreset,
  sharedByAuthor,
}) => {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cookedFeedbackId, setCookedFeedbackId] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{ id: string; text: string } | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [addedToListKeys, setAddedToListKeys] = useState<Record<string, boolean>>({});
  const [swapLoadingKey, setSwapLoadingKey] = useState<string | null>(null);
  const [swapResults, setSwapResults] = useState<Record<string, IngredientSubstitute[]>>({});
  const [swapError, setSwapError] = useState<string | null>(null);
  const [customAdapt, setCustomAdapt] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50/70 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-red-950">Could not generate recipes</p>
            <p className="mt-1 text-sm text-red-800">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-900 hover:bg-red-100/60 transition-colors whitespace-nowrap shrink-0"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div
        aria-busy="true"
        aria-label="Generating leftover recipes"
        className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 pb-6 border-b border-zinc-100 text-sm font-medium text-emerald-900">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Writing three tailored recipes from your leftover ingredients...</span>
        </div>
        <div className="animate-pulse">
          <div className="mt-8 space-y-4">
            <div className="h-8 w-2/3 rounded bg-zinc-100" />
            <div className="h-4 w-full max-w-xl rounded bg-zinc-100" />
            <div className="h-4 w-64 rounded bg-zinc-100" />
          </div>
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-3">
              <div className="h-4 w-32 rounded bg-zinc-100" />
              <div className="h-8 w-full rounded bg-zinc-100" />
              <div className="h-8 w-full rounded bg-zinc-100" />
              <div className="h-8 w-4/5 rounded bg-zinc-100" />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div className="h-4 w-32 rounded bg-zinc-100" />
              <div className="h-16 w-full rounded bg-zinc-100" />
              <div className="h-16 w-full rounded bg-zinc-100" />
              <div className="h-16 w-full rounded bg-zinc-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (recipes.length === 0) {
    return (
      <section aria-label="Sample leftover recipe ideas" className="space-y-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-zinc-900">
            Example dishes from odds and ends
          </h2>
          <p className="text-sm text-zinc-600">
            Click any dish to load its leftover ingredients into the generator.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {STARTER_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              onClick={() => onLoadPreset(preset.items)}
              className="group text-left rounded-xl border border-zinc-200 bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              <div className="aspect-[4/3] w-full bg-stone-100 overflow-hidden">
                {!brokenImages[preset.image] ? (
                  <img
                    src={preset.image}
                    alt={preset.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [preset.image]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-stone-100 text-zinc-500 p-6">
                    <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
                    <span className="text-xs font-medium">{preset.title}</span>
                  </div>
                )}
              </div>
              <div className="p-6">
                <p className="font-mono text-xs text-zinc-500 tabular-nums">{preset.meta}</p>
                <h3 className="mt-2 font-serif text-xl font-semibold text-zinc-900 group-hover:text-emerald-800 transition-colors">
                  {preset.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{preset.summary}</p>
                <p className="mt-4 text-xs font-medium text-emerald-800">
                  Load {preset.items.length} ingredients into builder &rarr;
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {AFRICAN_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              onClick={() => onLoadPreset(preset.items)}
              className="group text-left rounded-xl border border-zinc-200 bg-white p-6 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              <p className="font-mono text-xs text-emerald-800 tabular-nums">
                {preset.region} · {preset.meta}
              </p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-zinc-900 group-hover:text-emerald-800 transition-colors">
                {preset.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{preset.summary}</p>
              <p className="mt-4 text-xs font-medium text-emerald-800">
                Load {preset.items.length} ingredients into builder &rarr;
              </p>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const activeRecipe = recipes[selectedIndex] || recipes[0];
  const saved = isSaved(activeRecipe.id);
  const totalMinutes = activeRecipe.prepMinutes + activeRecipe.cookMinutes;

  const leftoverIngredients = activeRecipe.ingredients.filter((i) => i.source === 'leftover');
  const pantryIngredients = activeRecipe.ingredients.filter((i) => i.source !== 'leftover');

  const toggleIngredientCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFetchSwap = async (key: string, ing: RecipeIngredient) => {
    if (swapResults[key]) {
      setSwapResults((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      return;
    }

    setSwapError(null);
    setSwapLoadingKey(key);
    try {
      const response = await fetch('/api/recipes/substitute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredient: ing.item,
          amount: ing.amount,
          recipeTitle: activeRecipe.title,
          availableLeftovers,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not find substitutes.');
      }
      setSwapResults((prev) => ({ ...prev, [key]: data.substitutes || [] }));
    } catch (err) {
      setSwapError(err instanceof Error ? err.message : 'Swap lookup failed.');
    } finally {
      setSwapLoadingKey(null);
    }
  };

  const handleAddShopping = (key: string, ing: RecipeIngredient) => {
    onAddToShopping(ing.item, ing.amount, activeRecipe.title);
    setAddedToListKeys((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setAddedToListKeys((prev) => ({ ...prev, [key]: false }));
    }, 1800);
  };

  const handleCopyRecipe = async () => {
    const text = [
      activeRecipe.title,
      activeRecipe.summary,
      `Prep: ${activeRecipe.prepMinutes}m | Cook: ${activeRecipe.cookMinutes}m | Servings: ${activeRecipe.servings}`,
      '',
      'Ingredients:',
      ...activeRecipe.ingredients.map((i) => `- ${i.amount} ${i.item}`),
      '',
      'Steps:',
      ...activeRecipe.steps.map((s) => `${s.stepNumber}. ${s.instruction}`),
      '',
      `Zero-Waste Tip: ${activeRecipe.wasteSavingTip}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(activeRecipe.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleCookedClick = () => {
    onMarkCooked(activeRecipe);
    setCookedFeedbackId(activeRecipe.id);
    setTimeout(() => setCookedFeedbackId(null), 2500);
  };

  const handleShareClick = async () => {
    setIsSharing(true);
    try {
      const shareId = await onShareRecipe(activeRecipe);
      if (shareId) {
        const shareUrl = `${window.location.origin}${window.location.pathname}?recipe=${shareId}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          setShareFeedback({ id: activeRecipe.id, text: 'Link copied' });
        } catch {
          setShareFeedback({ id: activeRecipe.id, text: `Shared (?recipe=${shareId})` });
        }
        setTimeout(() => setShareFeedback(null), 3000);
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleCustomAdaptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customAdapt.trim() && !isAdapting) {
      onAdaptRecipe(activeRecipe, customAdapt.trim());
      setCustomAdapt('');
    }
  };

  const renderIngredientRow = (ing: RecipeIngredient, key: string, mutedText = false) => {
    const checked = !!checkedItems[key];
    const swaps = swapResults[key];
    const isSwapping = swapLoadingKey === key;
    const isAdded = !!addedToListKeys[key];

    return (
      <li key={key} className="py-2.5">
        <div className="flex items-start justify-between gap-3">
          <label className="flex items-start gap-3 cursor-pointer select-none min-w-0 flex-1">
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleIngredientCheck(key)}
              className="mt-1 h-4 w-4 rounded border-zinc-300 text-emerald-800 focus:ring-emerald-800"
            />
            <span
              className={`text-sm leading-snug transition-colors ${
                checked
                  ? 'line-through text-zinc-400'
                  : mutedText
                  ? 'text-zinc-700'
                  : 'text-zinc-800'
              }`}
            >
              <span className="font-mono text-xs font-medium text-zinc-500 tabular-nums mr-2">
                {ing.amount}
              </span>
              {ing.item}
              {ing.source === 'optional' && (
                <span className="ml-1.5 text-xs text-zinc-400">(optional)</span>
              )}
            </span>
          </label>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleFetchSwap(key, ing)}
              disabled={isSwapping}
              title={`Find substitutes for ${ing.item}`}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors whitespace-nowrap"
            >
              {isSwapping ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Swap</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddShopping(key, ing)}
              title={`Add ${ing.item} to shopping list`}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-emerald-800 transition-colors whitespace-nowrap"
            >
              {isAdded ? (
                <Check className="h-3 w-3 text-emerald-800" aria-hidden="true" />
              ) : (
                <ShoppingBasket className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isAdded ? 'Added' : 'List'}</span>
            </button>
          </div>
        </div>

        {swaps && swaps.length > 0 && (
          <div className="mt-2 ml-7 rounded-lg bg-stone-50 p-3 text-xs text-zinc-700 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-zinc-900">Swaps for {ing.item}</span>
              <button
                type="button"
                onClick={() => handleFetchSwap(key, ing)}
                aria-label="Close substitutes"
                className="text-zinc-400 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {swaps.map((s, idx) => (
              <p key={idx} className="leading-relaxed">
                <span className="font-medium text-emerald-900">{s.substitute}</span> ({s.ratio}) —{' '}
                {s.note}
              </p>
            ))}
          </div>
        )}
      </li>
    );
  };

  return (
    <section aria-label="Generated recipes" className="space-y-6">
      {/* Recipe Switcher Tabs */}
      {recipes.length > 1 && (
        <div
          role="tablist"
          aria-label="Choose a generated recipe"
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          {recipes.map((recipe, idx) => {
            const isSelected = idx === selectedIndex;
            const mins = recipe.prepMinutes + recipe.cookMinutes;
            return (
              <button
                key={recipe.id || idx}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectIndex(idx)}
                className={`text-left rounded-xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 ${
                  isSelected
                    ? 'border-emerald-800 bg-white ring-1 ring-emerald-800'
                    : 'border-zinc-200 bg-stone-50/80 hover:border-zinc-300 hover:bg-white'
                }`}
              >
                <p className="font-mono text-xs text-zinc-500 tabular-nums">
                  Option 0{idx + 1} · {mins} min · Uses {recipe.usedLeftoversCount} leftovers
                </p>
                <p className="mt-1.5 font-serif text-base font-semibold text-zinc-900 line-clamp-1">
                  {recipe.title}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Recipe Editorial Sheet */}
      <article className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-10">
        {sharedByAuthor && (
          <p className="mb-4 font-mono text-xs text-emerald-800">
            Shared recipe card · Posted by {sharedByAuthor}
          </p>
        )}

        {/* Recipe Header */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pb-8 border-b border-zinc-100">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-500 tabular-nums">
              <span>{activeRecipe.method}</span>
              <span aria-hidden="true">·</span>
              <span>Prep {activeRecipe.prepMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span>Cook {activeRecipe.cookMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span>Total {totalMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeRecipe.servings} {activeRecipe.servings === 1 ? 'serving' : 'servings'}
              </span>
            </div>

            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900">
              {activeRecipe.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-zinc-600">{activeRecipe.summary}</p>

            {activeRecipe.usedLeftovers.length > 0 && (
              <p className="mt-4 text-xs text-zinc-500">
                Uses from your list:{' '}
                <span className="font-medium text-zinc-800">
                  {activeRecipe.usedLeftovers.join(', ')}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCookedClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/30 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
              <span>{cookedFeedbackId === activeRecipe.id ? 'Logged!' : 'Cooked It'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareClick}
              disabled={isSharing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSharing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {shareFeedback?.id === activeRecipe.id ? shareFeedback.text : 'Share'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyRecipe}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 whitespace-nowrap shrink-0"
            >
              {copiedId === activeRecipe.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(activeRecipe)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                saved
                  ? 'border border-emerald-800 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${saved ? 'fill-emerald-800 text-emerald-800' : ''}`}
                aria-hidden="true"
              />
              <span>{saved ? 'Saved' : 'Save Recipe'}</span>
            </button>
          </div>
        </div>

        {swapError && (
          <p role="alert" className="mt-4 text-xs font-medium text-red-700">
            {swapError}
          </p>
        )}

        {/* Ingredients + Preparation Two-Column Body */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-8">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">From your leftovers</h3>
              <ul className="mt-4 divide-y divide-zinc-100">
                {leftoverIngredients.map((ing, i) =>
                  renderIngredientRow(ing, `${activeRecipe.id}-left-${i}`, false)
                )}
              </ul>
            </div>

            {pantryIngredients.length > 0 && (
              <div className="pt-6 border-t border-zinc-100">
                <h3 className="text-sm font-semibold text-zinc-900">Pantry &amp; optional</h3>
                <ul className="mt-4 divide-y divide-zinc-100">
                  {pantryIngredients.map((ing, i) =>
                    renderIngredientRow(ing, `${activeRecipe.id}-pan-${i}`, true)
                  )}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 lg:border-l lg:border-zinc-100 lg:pl-10">
            <h3 className="text-sm font-semibold text-zinc-900">Method</h3>
            <ol className="mt-4 divide-y divide-zinc-100">
              {activeRecipe.steps.map((step) => (
                <li key={step.stepNumber} className="py-5 first:pt-2 last:pb-2">
                  <div className="flex items-start gap-4">
                    <span className="font-mono text-sm font-medium text-emerald-800 tabular-nums pt-0.5 shrink-0">
                      {String(step.stepNumber).padStart(2, '0')}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-base leading-relaxed text-zinc-800">{step.instruction}</p>
                      {typeof step.durationMinutes === 'number' && step.durationMinutes > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onStartTimer(
                              `Step ${step.stepNumber} · ${activeRecipe.title}`,
                              step.durationMinutes!
                            )
                          }
                          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-stone-50 px-3 py-1.5 font-mono text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 transition-colors tabular-nums whitespace-nowrap"
                        >
                          <Timer className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                          <span>Start {step.durationMinutes}m timer</span>
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Zero-Waste Tip & Storage Note */}
        <div className="mt-10 pt-8 border-t border-zinc-100 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900">Zero-waste kitchen tip</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {activeRecipe.wasteSavingTip}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-zinc-900">Storage &amp; reheating</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {activeRecipe.storageNote}
            </p>
          </div>
        </div>

        {/* Quick Adapt Bar */}
        <div className="mt-8 pt-8 border-t border-zinc-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900">Adapt this recipe</h3>
            {isAdapting && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Updating recipe...</span>
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_ADAPTATIONS.map((label) => (
              <button
                key={label}
                type="button"
                disabled={isAdapting}
                onClick={() => onAdaptRecipe(activeRecipe, label)}
                className="rounded-md border border-zinc-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomAdaptSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
            <label htmlFor="custom-adapt-input" className="sr-only">
              Custom recipe adaptation
            </label>
            <input
              id="custom-adapt-input"
              type="text"
              value={customAdapt}
              onChange={(e) => setCustomAdapt(e.target.value)}
              disabled={isAdapting}
              placeholder="Ask for a tweak (e.g. Swap spinach for suga, or make it for 4 people)"
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-800/15 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!customAdapt.trim() || isAdapting}
              className="rounded-lg border border-zinc-900 bg-zinc-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              Update Recipe
            </button>
          </form>
        </div>
      </article>
    </section>
  );
};
