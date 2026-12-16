import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950 flex items-center justify-center gap-2"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-800 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Saved recipes and your shopping list remain available.</span>
    </div>
  );
};
