import React from 'react';

interface StorageGuideViewProps {
  onLoadIngredients: (items: string[]) => void;
}

const REVIVAL_GUIDE = [
  {
    ingredient: 'African greens (mrenda, suga, saga, managu, sukuma wiki, ugwu)',
    revive:
      'Pair slippery mrenda (jute mallow) with firmer greens like saga, suga/osuga, or sukuma wiki to balance texture. Mellow bitter nightshade or spider plant with caramelized onions, tomatoes, milk, coconut milk, or peanut butter.',
    tryWith: ['Mrenda (jute mallow)', 'Saga (spider plant)', 'Suga / Osuga', 'Tomatoes'],
  },
  {
    ingredient: 'Boiled yams, sweet potatoes & Irish potatoes',
    revive:
      'Mash leftover boiled tubers coarsely with sautéed greens for a pan-fried mukimo hash, crisp cubed yams in spiced oil for breakfast, or simmer them into a West African peanut or tomato pottage.',
    tryWith: ['Yams', 'Sweet potatoes', 'Irish potatoes', 'Sukuma wiki'],
  },
  {
    ingredient: 'Leftover ugali, rice, or plantains',
    revive:
      'Slice cold ugali into firm cakes and pan-sear until golden alongside greens; turn day-old rice into jollof-spiced fried rice or pair overripe plantains with eggs and black-eyed peas.',
    tryWith: ['Leftover ugali', 'Plantains', 'Black-eyed peas', 'Eggs'],
  },
  {
    ingredient: 'Wilted leafy greens & herb stems',
    revive:
      'Submerge limp spinach, kale, or parsley in ice water for 10 minutes, or blend stems directly with olive oil, garlic, and lemon for a bright green pan sauce.',
    tryWith: ['Spinach', 'Fresh herbs', 'Lemon', 'Cooked rice'],
  },
  {
    ingredient: 'Day-old crusty bread or chapati',
    revive:
      'Warm leftover chapati in a dry skillet and stuff with sautéed sukuma wiki, mashed sweet potato, and egg; cube stale sourdough into crisp pan croutons or breadcrumbs.',
    tryWith: ['Chapati', 'Sourdough bread', 'Cherry tomatoes', 'Eggs'],
  },
];

export const StorageGuideView: React.FC<StorageGuideViewProps> = ({ onLoadIngredients }) => {
  return (
    <section aria-label="Zero-waste pantry guide" className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
          Zero-Waste Kitchen Guide
        </h2>
        <p className="mt-2 text-base leading-relaxed text-zinc-600">
          Practical ways to rescue common fridge stragglers before they spoil—click any row to
          send those ingredients straight to the recipe builder.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100">
        {REVIVAL_GUIDE.map((entry, idx) => (
          <div
            key={entry.ingredient}
            className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
          >
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-zinc-500 tabular-nums">
                0{idx + 1}. Common Leftover
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-zinc-900">
                {entry.ingredient}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{entry.revive}</p>
            </div>

            <button
              type="button"
              onClick={() => onLoadIngredients(entry.tryWith)}
              className="rounded-lg border border-zinc-300 bg-stone-50 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
            >
              Cook with {entry.tryWith.slice(0, 2).join(' & ')} &rarr;
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
