import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Utensils } from 'lucide-react';
import { Header, type ActiveView } from './components/Header';
import { IngredientBuilder } from './components/IngredientBuilder';
import { RecipeShowcase } from './components/RecipeShowcase';
import { MealPlanView } from './components/MealPlanView';
import { SavedRecipesView } from './components/SavedRecipesView';
import { ShoppingListView } from './components/ShoppingListView';
import { StorageGuideView } from './components/StorageGuideView';
import { CookingTimerBar } from './components/CookingTimerBar';
import { MobileTabBar } from './components/MobileTabBar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  addCookLogToCloud,
  addShoppingItemToCloud,
  fetchCookLogs,
  fetchSharedRecipe,
  publishSharedRecipe,
  removeRecipeFromCloud,
  removeShoppingItemFromCloud,
  saveRecipeToCloud,
  subscribeSavedRecipes,
  subscribeShoppingList,
  toggleShoppingItemInCloud,
  toValidDocId,
} from './lib/firestoreStore';
import type {
  CookLogEntry,
  CuisineStyle,
  GenerateRecipesRequest,
  Recipe,
  ShoppingListItem,
  WeeklyMealPlan,
} from './types/recipe';

const SAVED_STORAGE_KEY = 'larder_saved_recipes_v1';
const LOGS_STORAGE_KEY = 'larder_cook_logs_v1';
const SHOPPING_STORAGE_KEY = 'larder_shopping_list_v1';

const SAMPLE_FRIDGE_ITEMS = [
  'Yams',
  'Sweet potatoes',
  'Mrenda (jute mallow)',
  'Saga (spider plant)',
  'Eggs',
  'Tomatoes',
];

function loadLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('builder');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [cookTime, setCookTime] = useState<GenerateRecipesRequest['cookTime']>('any');
  const [mealType, setMealType] = useState<GenerateRecipesRequest['mealType']>('any');
  const [dietary, setDietary] = useState<GenerateRecipesRequest['dietary']>('none');
  const [cuisineStyle, setCuisineStyle] = useState<CuisineStyle>('any');
  const [servings, setServings] = useState<number>(2);
  const [pantryStaples, setPantryStaples] = useState<boolean>(true);

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [sharedByAuthor, setSharedByAuthor] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isAdapting, setIsAdapting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>(() =>
    loadLocalArray<Recipe>(SAVED_STORAGE_KEY)
  );
  const [cookLogs, setCookLogs] = useState<CookLogEntry[]>(() =>
    loadLocalArray<CookLogEntry>(LOGS_STORAGE_KEY)
  );
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>(() =>
    loadLocalArray<ShoppingListItem>(SHOPPING_STORAGE_KEY)
  );

  const [timer, setTimer] = useState<{
    label: string;
    initialSeconds: number;
    secondsLeft: number;
    isRunning: boolean;
  } | null>(null);

  const resultsRef = useRef<HTMLDivElement>(null);

  // Sync canonical & OpenGraph URLs dynamically to the active host (Vercel or custom domain)
  useEffect(() => {
    const canonicalUrl = window.location.origin + window.location.pathname;
    const ogImageUrl = `${window.location.origin}/src/assets/images/hero_leftover_counter_1797407176223.jpg`;

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const setMetaContent = (selector: string, attr: 'property' | 'name', key: string, value: string) => {
      let tag = document.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', value);
    };

    setMetaContent('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaContent('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);
    setMetaContent('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load shared recipe from ?recipe=<shareId> if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('recipe');
    if (!shareId) return;

    fetchSharedRecipe(shareId)
      .then((res) => {
        if (res) {
          setRecipes([res.recipe]);
          setSelectedIndex(0);
          setSharedByAuthor(res.authorName);
          setActiveView('builder');
          setTimeout(() => {
            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 150);
        }
      })
      .catch(() => {
        setError('Could not load the shared recipe link.');
      });
  }, []);

  // Sync Firestore data when authenticated; keep localStorage mirrored when signed out
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setSavedRecipes(loadLocalArray<Recipe>(SAVED_STORAGE_KEY));
      setCookLogs(loadLocalArray<CookLogEntry>(LOGS_STORAGE_KEY));
      setShoppingList(loadLocalArray<ShoppingListItem>(SHOPPING_STORAGE_KEY));
      return;
    }

    const unsubSaved = subscribeSavedRecipes(user.uid, (cloudRecipes) => {
      setSavedRecipes(cloudRecipes);
    });
    const unsubShopping = subscribeShoppingList(user.uid, (cloudItems) => {
      setShoppingList(cloudItems);
    });
    fetchCookLogs(user.uid)
      .then((logs) => setCookLogs(logs))
      .catch(() => {});

    return () => {
      unsubSaved();
      unsubShopping();
    };
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedRecipes));
    } catch {
      // Ignore quota errors
    }
  }, [savedRecipes, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(cookLogs));
    } catch {
      // Ignore quota errors
    }
  }, [cookLogs, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(shoppingList));
    } catch {
      // Ignore quota errors
    }
  }, [shoppingList, user]);

  useEffect(() => {
    if (!timer || !timer.isRunning || timer.secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev || !prev.isRunning) return prev;
        if (prev.secondsLeft <= 1) {
          return { ...prev, secondsLeft: 0, isRunning: false };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer?.isRunning, timer?.secondsLeft]);

  const showNotice = (msg: string) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showNotice('Signed in — your saved recipes and shopping list now sync across devices.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setError(msg);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showNotice('Signed out. Switched back to browser storage.');
    } catch {
      // Ignore sign-out errors
    }
  };

  const handleAddIngredients = (items: string[]) => {
    setIngredients((prev) => {
      const existingLower = new Set(prev.map((p) => p.toLowerCase()));
      const additions = items.filter((item) => !existingLower.has(item.toLowerCase()));
      return [...prev, ...additions];
    });
  };

  const handleRemoveIngredient = (item: string) => {
    setIngredients((prev) => prev.filter((i) => i.toLowerCase() !== item.toLowerCase()));
  };

  const handleToggleIngredient = (item: string) => {
    setIngredients((prev) => {
      const exists = prev.some((i) => i.toLowerCase() === item.toLowerCase());
      if (exists) {
        return prev.filter((i) => i.toLowerCase() !== item.toLowerCase());
      }
      return [...prev, item];
    });
  };

  const combineWithIngredients = (extraIngredients?: string[], replaceAll = false): string[] => {
    const combined = replaceAll ? [] : [...ingredients];
    if (extraIngredients && extraIngredients.length > 0) {
      const existingLower = new Set(combined.map((i) => i.toLowerCase()));
      for (const item of extraIngredients) {
        if (!existingLower.has(item.toLowerCase())) {
          combined.push(item);
          existingLower.add(item.toLowerCase());
        }
      }
    }
    return combined;
  };

  const handleGenerate = async (extraIngredients?: string[], replaceAll = false) => {
    const combined = combineWithIngredients(extraIngredients, replaceAll);
    if (combined.length === 0) return;

    setError(null);
    setSharedByAuthor(null);
    setIsGenerating(true);
    setActiveView('builder');

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    try {
      const response = await fetch('/api/recipes/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: combined,
          cookTime,
          mealType,
          dietary,
          cuisineStyle,
          servings,
          pantryStaples,
        }),
      });

      const rawText = await response.text();
      let data: { recipes?: Recipe[]; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          response.ok
            ? 'Received an unexpected response from the recipe server.'
            : `Server error (${response.status}). Please try again.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate recipes.');
      }

      setRecipes(data.recipes || []);
      setSelectedIndex(0);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateMealPlan = async (extraIngredients?: string[]) => {
    const combined = combineWithIngredients(extraIngredients, false);
    if (combined.length === 0) return;

    setPlanError(null);
    setIsGeneratingPlan(true);
    setActiveView('plan');

    try {
      const response = await fetch('/api/recipes/meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: combined,
          dietary,
          cuisineStyle,
          servings,
        }),
      });

      const rawText = await response.text();
      let data: { mealPlan?: WeeklyMealPlan; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Meal plan server error (${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Could not generate 3-day meal plan.');
      }

      setMealPlan(data.mealPlan || null);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Failed to create meal plan.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleAdaptRecipe = async (recipe: Recipe, adaptation: string) => {
    setError(null);
    setIsAdapting(true);
    try {
      const response = await fetch('/api/recipes/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipe,
          adaptation,
          availableLeftovers: ingredients,
        }),
      });

      const rawText = await response.text();
      let data: { recipe?: Recipe; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Server error (${response.status}). Please try again.`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to adapt recipe.');
      }

      if (data.recipe) {
        setRecipes((prev) =>
          prev.map((item, idx) => (idx === selectedIndex ? data.recipe! : item))
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to adapt recipe.';
      setError(message);
    } finally {
      setIsAdapting(false);
    }
  };

  const handleLoadSampleFridge = () => {
    setIngredients(SAMPLE_FRIDGE_ITEMS);
    setActiveView('builder');
    setError(null);
    void handleGenerate(SAMPLE_FRIDGE_ITEMS, true);
  };

  const handleLoadPreset = (items: string[]) => {
    setIngredients(items);
    setActiveView('builder');
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSaved = (id: string) => {
    const norm = toValidDocId(id);
    return savedRecipes.some((r) => toValidDocId(r.id) === norm || r.id === id);
  };

  const handleToggleSave = async (recipe: Recipe) => {
    const alreadySaved = isSaved(recipe.id);
    if (user) {
      if (alreadySaved) {
        await removeRecipeFromCloud(user.uid, recipe.id);
      } else {
        await saveRecipeToCloud(user.uid, recipe);
      }
      return;
    }

    setSavedRecipes((prev) => {
      if (alreadySaved) {
        return prev.filter((r) => r.id !== recipe.id);
      }
      return [recipe, ...prev];
    });
  };

  const handleRemoveSaved = async (id: string) => {
    if (user) {
      await removeRecipeFromCloud(user.uid, id);
      return;
    }
    setSavedRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const handleMarkCooked = async (recipe: Recipe) => {
    const count = Math.max(1, recipe.usedLeftoversCount || recipe.usedLeftovers.length || 1);
    const estimatedGramsSaved = count * 175;
    const estimatedDollarsSaved = Number((count * 2.65).toFixed(2));

    if (user) {
      const created = await addCookLogToCloud(user.uid, {
        recipeTitle: recipe.title,
        leftoversUsedCount: count,
        estimatedGramsSaved,
        estimatedDollarsSaved,
      });
      setCookLogs((prev) => [created, ...prev]);
      return;
    }

    setCookLogs((prev) => [
      {
        logId: `local-${Date.now()}`,
        recipeTitle: recipe.title,
        leftoversUsedCount: count,
        estimatedGramsSaved,
        estimatedDollarsSaved,
        cookedAtMs: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleShareRecipe = async (recipe: Recipe): Promise<string | null> => {
    if (!user) {
      showNotice('Sign in with Google in the top bar to create a shareable recipe link.');
      return null;
    }
    const authorName = user.displayName?.split(' ')[0] || 'Home Cook';
    const shareId = await publishSharedRecipe(user.uid, authorName, recipe);
    return shareId;
  };

  const handleAddToShopping = async (item: string, amount: string, recipeTitle: string) => {
    if (user) {
      await addShoppingItemToCloud(user.uid, item, amount, recipeTitle);
      return;
    }
    setShoppingList((prev) => [
      {
        itemId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        item,
        amount,
        recipeTitle,
        checked: false,
      },
      ...prev,
    ]);
  };

  const handleToggleShoppingItem = async (itemId: string, checked: boolean) => {
    if (user) {
      await toggleShoppingItemInCloud(user.uid, itemId, checked);
      return;
    }
    setShoppingList((prev) =>
      prev.map((entry) => (entry.itemId === itemId ? { ...entry, checked } : entry))
    );
  };

  const handleRemoveShoppingItem = async (itemId: string) => {
    if (user) {
      await removeShoppingItemFromCloud(user.uid, itemId);
      return;
    }
    setShoppingList((prev) => prev.filter((entry) => entry.itemId !== itemId));
  };

  const handleClearCheckedShopping = async () => {
    const checkedItems = shoppingList.filter((i) => i.checked);
    if (user) {
      await Promise.all(checkedItems.map((i) => removeShoppingItemFromCloud(user.uid, i.itemId)));
      return;
    }
    setShoppingList((prev) => prev.filter((i) => !i.checked));
  };

  const handleOpenSavedRecipe = (recipe: Recipe) => {
    setSharedByAuthor(null);
    setRecipes((prev) => {
      const existingIdx = prev.findIndex((r) => r.id === recipe.id);
      if (existingIdx !== -1) {
        setSelectedIndex(existingIdx);
        return prev;
      }
      setSelectedIndex(0);
      return [recipe, ...prev];
    });
    setActiveView('builder');
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleCookMealSlot = (slotIngredients: string[]) => {
    setIngredients(slotIngredients);
    void handleGenerate(slotIngredients, true);
  };

  const handleStartTimer = (label: string, minutes: number) => {
    const secs = Math.max(1, Math.round(minutes * 60));
    setTimer({
      label,
      initialSeconds: secs,
      secondsLeft: secs,
      isRunning: true,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-zinc-900">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        savedCount={savedRecipes.length}
        shoppingCount={shoppingList.filter((i) => !i.checked).length}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <OfflineBanner />

      {syncNotice && (
        <div
          role="status"
          className="border-b border-emerald-200 bg-emerald-50 px-6 py-2.5 text-center text-xs font-medium text-emerald-900"
        >
          {syncNotice}
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-8 pb-24 sm:py-12 md:pb-12 space-y-10 sm:space-y-12">
        {activeView === 'builder' && (
          <>
            {/* Editorial Split Hero */}
            <section
              aria-label="Overview"
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
            >
              <div className="lg:col-span-6 flex flex-col justify-center py-2">
                <p className="font-mono text-xs font-medium text-emerald-800">
                  Zero-waste kitchen planner
                </p>
                <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.12]">
                  Cook with what is already in your fridge.
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600">
                  List leftover vegetables, tubers, greens, or snap a fridge photo. Larder builds
                  practical single-meal recipes or 3-day leftover plans with ingredient swaps,
                  step timers, and waste tracking.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <PWAInstallButton />
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-64 sm:h-80 lg:h-full min-h-[260px] w-full overflow-hidden rounded-xl border border-zinc-200 bg-stone-100">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_leftover_counter_1797407176223.jpg"
                      alt="Leftover kitchen ingredients including brown eggs, crusty sourdough bread, avocado, cherry tomatoes, lemon halves, and fresh herbs on limestone"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-500 p-6">
                      <Utensils className="h-8 w-8" aria-hidden="true" />
                      <span className="text-sm font-medium">Fresh kitchen leftovers</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Ingredient Input & Preferences */}
            <IngredientBuilder
              ingredients={ingredients}
              onAddIngredients={handleAddIngredients}
              onRemoveIngredient={handleRemoveIngredient}
              onToggleIngredient={handleToggleIngredient}
              onClearIngredients={() => setIngredients([])}
              onLoadSample={handleLoadSampleFridge}
              cookTime={cookTime}
              onChangeCookTime={setCookTime}
              mealType={mealType}
              onChangeMealType={setMealType}
              dietary={dietary}
              onChangeDietary={setDietary}
              cuisineStyle={cuisineStyle}
              onChangeCuisineStyle={setCuisineStyle}
              servings={servings}
              onChangeServings={setServings}
              pantryStaples={pantryStaples}
              onChangePantryStaples={setPantryStaples}
              onGenerate={handleGenerate}
              onGenerateMealPlan={handleGenerateMealPlan}
              isGenerating={isGenerating}
              isGeneratingPlan={isGeneratingPlan}
            />

            {/* Generated Recipes or Curated Examples */}
            <div ref={resultsRef} className="scroll-mt-24">
              <RecipeShowcase
                recipes={recipes}
                selectedIndex={selectedIndex}
                onSelectIndex={setSelectedIndex}
                isGenerating={isGenerating}
                isAdapting={isAdapting}
                error={error}
                onRetry={() => handleGenerate()}
                onAdaptRecipe={handleAdaptRecipe}
                isSaved={isSaved}
                onToggleSave={handleToggleSave}
                onMarkCooked={handleMarkCooked}
                onShareRecipe={handleShareRecipe}
                onAddToShopping={handleAddToShopping}
                availableLeftovers={ingredients}
                onStartTimer={handleStartTimer}
                onLoadPreset={handleLoadPreset}
                sharedByAuthor={sharedByAuthor}
              />
            </div>
          </>
        )}

        {activeView === 'plan' && (
          <MealPlanView
            mealPlan={mealPlan}
            isLoading={isGeneratingPlan}
            error={planError}
            hasIngredients={ingredients.length > 0}
            onGeneratePlan={() => handleGenerateMealPlan()}
            onCookMealSlot={handleCookMealSlot}
            onAddExtraToShopping={(item) =>
              handleAddToShopping(item, '1', '3-Day Meal Plan')
            }
            onGoToBuilder={() => setActiveView('builder')}
          />
        )}

        {activeView === 'saved' && (
          <SavedRecipesView
            savedRecipes={savedRecipes}
            cookLogs={cookLogs}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onOpenRecipe={handleOpenSavedRecipe}
            onRemoveSaved={handleRemoveSaved}
            onGoToBuilder={() => setActiveView('builder')}
          />
        )}

        {activeView === 'shopping' && (
          <ShoppingListView
            items={shoppingList}
            onAddItem={handleAddToShopping}
            onToggleItem={handleToggleShoppingItem}
            onRemoveItem={handleRemoveShoppingItem}
            onClearChecked={handleClearCheckedShopping}
          />
        )}

        {activeView === 'guide' && (
          <StorageGuideView onLoadIngredients={handleLoadPreset} />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white pb-20 md:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-6 text-xs text-zinc-500">
          <p>Larder — Leftover Ingredient Recipe Generator</p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveView('builder')}
              className="hover:text-zinc-900 transition-colors"
            >
              Generator
            </button>
            <button
              type="button"
              onClick={() => setActiveView('plan')}
              className="hover:text-zinc-900 transition-colors"
            >
              3-Day Plan
            </button>
            <button
              type="button"
              onClick={() => setActiveView('saved')}
              className="hover:text-zinc-900 transition-colors"
            >
              Saved Recipes
            </button>
            <button
              type="button"
              onClick={() => setActiveView('shopping')}
              className="hover:text-zinc-900 transition-colors"
            >
              Shopping List
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className="hover:text-zinc-900 transition-colors"
            >
              Pantry Guide
            </button>
          </div>
        </div>
      </footer>

      <MobileTabBar
        activeView={activeView}
        onNavigate={setActiveView}
        savedCount={savedRecipes.length}
        shoppingCount={shoppingList.filter((i) => !i.checked).length}
      />

      {timer && (
        <CookingTimerBar
          label={timer.label}
          secondsLeft={timer.secondsLeft}
          isRunning={timer.isRunning}
          onToggleRun={() =>
            setTimer((prev) => (prev ? { ...prev, isRunning: !prev.isRunning } : null))
          }
          onAddMinute={() =>
            setTimer((prev) =>
              prev ? { ...prev, secondsLeft: prev.secondsLeft + 60 } : null
            )
          }
          onReset={() =>
            setTimer((prev) =>
              prev
                ? { ...prev, secondsLeft: prev.initialSeconds, isRunning: false }
                : null
            )
          }
          onDismiss={() => setTimer(null)}
        />
      )}
    </div>
  );
}
