import React from 'react';
import type { User } from 'firebase/auth';

export type ActiveView = 'builder' | 'plan' | 'saved' | 'shopping' | 'guide';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  savedCount: number;
  shoppingCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  savedCount,
  shoppingCount,
  user,
  authReady,
  onSignIn,
  onSignOut,
}) => {
  const navItems: { id: ActiveView; label: string; hideOnXs?: boolean }[] = [
    { id: 'builder', label: 'Generator' },
    { id: 'plan', label: '3-Day Plan' },
    { id: 'saved', label: `Saved (${savedCount})` },
    { id: 'shopping', label: `Shopping (${shoppingCount})` },
    { id: 'guide', label: 'Guide', hideOnXs: true },
  ];

  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-stone-50/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3 md:py-4">
        <button
          type="button"
          onClick={() => onNavigate('builder')}
          className="font-serif text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
        >
          Larder
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 ${
                activeView === item.id
                  ? 'border-b border-zinc-900 text-zinc-900'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          {!authReady ? (
            <span className="text-xs text-zinc-400 whitespace-nowrap shrink-0">Loading...</span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email || firstName}. Click to sign out.`}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              {firstName} · Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              Sign In to Sync
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
