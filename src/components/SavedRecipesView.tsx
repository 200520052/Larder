import React from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import type { CookLogEntry, Recipe } from '../types/recipe';

interface SavedRecipesViewProps {
  savedRecipes: Recipe[];
  cookLogs: CookLogEntry[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onRemoveSaved: (id: string) => void;
  onGoToBuilder: () => void;
}

export const SavedRecipesView: React.FC<SavedRecipesViewProps> = ({
  savedRecipes,
  cookLogs,
  isSignedIn,
  onSignIn,
  onOpenRecipe,
  onRemoveSaved,
  onGoToBuilder,
}) => {
  const totalMeals = cookLogs.length;
  const totalGrams = cookLogs.reduce((acc, log) => acc + log.estimatedGramsSaved, 0);
  const totalDollars = cookLogs.reduce((acc, log) => acc + log.estimatedDollarsSaved, 0);

  const formattedWeight =
    totalGrams >= 1000
      ? `${(totalGrams / 1000).toFixed(2)} kg`
      : `${totalGrams} g`;

  return (
    <section aria-label="Saved recipes and waste tracker" className="space-y-10">
      {/* Header & Cloud Sync Callout */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            Saved Recipe Box &amp; Impact
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {isSignedIn
              ? 'Synced across devices with your account.'
              : 'Stored on this device. Sign in to sync your saved recipes and cooking logs across devices.'}
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Sign In to Sync
          </button>
        )}
      </div>

      {/* Cost & Waste Tracker Summary Strip */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-900">Cost &amp; Waste Tracker</h3>
          <span className="text-xs text-zinc-500">
            Estimated from dishes marked &ldquo;Cooked It&rdquo;
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-zinc-100">
          <div>
            <p className="text-xs font-medium text-zinc-500">Leftover meals cooked</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {totalMeals}
            </p>
          </div>
          <div className="sm:pl-6">
            <p className="text-xs font-medium text-zinc-500">Estimated food rescued</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
              {formattedWeight}
            </p>
          </div>
          <div className="sm:pl-6">
            <p className="text-xs font-medium text-zinc-500">Estimated grocery savings</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              ${totalDollars.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Saved Recipes Grid */}
      {savedRecipes.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
          <h3 className="font-serif text-2xl font-semibold text-zinc-900">No saved recipes yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
            Generate dishes from your leftover ingredients and click Save Recipe to keep your
            favorites handy.
          </p>
          <button
            type="button"
            onClick={onGoToBuilder}
            className="mt-6 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
          >
            Back to Generator
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedRecipes.map((recipe) => {
            const totalMins = recipe.prepMinutes + recipe.cookMinutes;
            return (
              <article
                key={recipe.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6"
              >
                <div>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {totalMins} min · {recipe.servings} servings · {recipe.method}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-zinc-900">
                    {recipe.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{recipe.summary}</p>
                  {recipe.usedLeftovers.length > 0 && (
                    <p className="mt-4 text-xs text-zinc-500">
                      Key items: {recipe.usedLeftovers.slice(0, 4).join(', ')}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(recipe)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-900 whitespace-nowrap"
                  >
                    <span>Open Recipe</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(recipe.id)}
                    aria-label={`Remove ${recipe.title}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-700 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recent Cooked Log */}
      {cookLogs.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
          <h3 className="text-sm font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
            Recent cooked meals
          </h3>
          <ul className="divide-y divide-zinc-100">
            {cookLogs.slice(0, 10).map((log) => (
              <li
                key={log.logId}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
              >
                <span className="font-medium text-zinc-900">{log.recipeTitle}</span>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  {log.leftoversUsedCount} leftovers · ~{log.estimatedGramsSaved} g · ~$
                  {log.estimatedDollarsSaved.toFixed(2)} saved
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
