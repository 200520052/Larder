import React from 'react';
import { Loader2, Plus, ArrowRight, AlertCircle } from 'lucide-react';
import type { WeeklyMealPlan } from '../types/recipe';

interface MealPlanViewProps {
  mealPlan: WeeklyMealPlan | null;
  isLoading: boolean;
  error: string | null;
  hasIngredients: boolean;
  onGeneratePlan: () => void;
  onCookMealSlot: (ingredients: string[], mealTitle: string) => void;
  onAddExtraToShopping: (item: string) => void;
  onGoToBuilder: () => void;
}

export const MealPlanView: React.FC<MealPlanViewProps> = ({
  mealPlan,
  isLoading,
  error,
  hasIngredients,
  onGeneratePlan,
  onCookMealSlot,
  onAddExtraToShopping,
  onGoToBuilder,
}) => {
  if (isLoading) {
    return (
      <section className="rounded-xl border border-zinc-200 bg-white p-8 space-y-6">
        <div className="flex items-center gap-3 text-sm font-medium text-emerald-900">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Sequencing your leftovers across a 3-day lunch &amp; dinner plan...</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          <div className="h-56 rounded-xl bg-zinc-100" />
          <div className="h-56 rounded-xl bg-zinc-100" />
          <div className="h-56 rounded-xl bg-zinc-100" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50/70 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-red-950">Could not build 3-day meal plan</p>
            <p className="mt-1 text-sm text-red-800">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGeneratePlan}
          className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-900 hover:bg-red-100/60 transition-colors whitespace-nowrap shrink-0"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!mealPlan) {
    return (
      <section className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900">
          3-Day Leftover Meal Plan
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-600">
          Turn a bigger batch of fridge leftovers into six coordinated lunches and dinners—using
          delicate greens on Day 1–2 and heartier tubers or grains on Day 2–3.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {hasIngredients ? (
            <button
              type="button"
              onClick={onGeneratePlan}
              className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
            >
              Build 3-Day Plan from Current List
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToBuilder}
              className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
            >
              Add Leftovers in Generator
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="3-day leftover meal plan" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            Your 3-Day Leftover Plan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">{mealPlan.prepStrategy}</p>
        </div>
        <button
          type="button"
          onClick={onGeneratePlan}
          disabled={!hasIngredients}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-45 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Regenerate Plan
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {mealPlan.days.map((day) => (
          <article
            key={day.dayLabel}
            className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col justify-between"
          >
            <div>
              <p className="font-mono text-xs font-medium text-emerald-800 pb-4 border-b border-zinc-100">
                {day.dayLabel}
              </p>

              {/* Lunch */}
              <div className="py-5 border-b border-zinc-100">
                <p className="font-mono text-xs text-zinc-500 tabular-nums">
                  Lunch · {day.lunch.prepMinutes} min
                </p>
                <h3 className="mt-1.5 font-serif text-lg font-semibold text-zinc-900">
                  {day.lunch.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{day.lunch.summary}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  Uses: {day.lunch.usesIngredients.join(', ')}
                </p>
                <button
                  type="button"
                  onClick={() => onCookMealSlot(day.lunch.usesIngredients, day.lunch.title)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-900"
                >
                  <span>Get full recipe</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Dinner */}
              <div className="pt-5">
                <p className="font-mono text-xs text-zinc-500 tabular-nums">
                  Dinner · {day.dinner.prepMinutes} min
                </p>
                <h3 className="mt-1.5 font-serif text-lg font-semibold text-zinc-900">
                  {day.dinner.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                  {day.dinner.summary}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  Uses: {day.dinner.usesIngredients.join(', ')}
                </p>
                <button
                  type="button"
                  onClick={() => onCookMealSlot(day.dinner.usesIngredients, day.dinner.title)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-900"
                >
                  <span>Get full recipe</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {mealPlan.shoppingExtras.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-zinc-900">
            Optional pantry or grocery extras for the 3 days
          </h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {mealPlan.shoppingExtras.map((extra) => (
              <button
                key={extra}
                type="button"
                onClick={() => onAddExtraToShopping(extra)}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                <span>{extra}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
