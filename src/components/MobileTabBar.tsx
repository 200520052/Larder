import React from 'react';
import { UtensilsCrossed, CalendarDays, Bookmark, ShoppingBasket, BookOpen } from 'lucide-react';
import type { ActiveView } from './Header';

interface MobileTabBarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  savedCount: number;
  shoppingCount: number;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeView,
  onNavigate,
  savedCount,
  shoppingCount,
}) => {
  const tabs: {
    id: ActiveView;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'builder', label: 'Cook', icon: UtensilsCrossed },
    { id: 'plan', label: '3-Day', icon: CalendarDays },
    { id: 'saved', label: 'Saved', icon: Bookmark, badge: savedCount },
    { id: 'shopping', label: 'Shop', icon: ShoppingBasket, badge: shoppingCount },
    { id: 'guide', label: 'Guide', icon: BookOpen },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-stone-50/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 items-center h-15">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                active ? 'text-emerald-800' : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] rounded-full bg-emerald-800 px-1 text-center font-mono text-[10px] font-semibold leading-4 text-white tabular-nums">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
