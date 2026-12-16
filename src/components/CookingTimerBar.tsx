import React from 'react';
import { Play, Pause, RotateCcw, X, Timer } from 'lucide-react';

interface CookingTimerBarProps {
  label: string;
  secondsLeft: number;
  isRunning: boolean;
  onToggleRun: () => void;
  onAddMinute: () => void;
  onReset: () => void;
  onDismiss: () => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CookingTimerBar: React.FC<CookingTimerBarProps> = ({
  label,
  secondsLeft,
  isRunning,
  onToggleRun,
  onAddMinute,
  onReset,
  onDismiss,
}) => {
  const isDone = secondsLeft === 0;

  return (
    <div
      role="region"
      aria-label="Active cooking timer"
      className="fixed bottom-20 md:bottom-4 right-4 z-40 flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-white shadow-lg"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Timer className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate max-w-[160px] text-xs font-medium text-zinc-300">{label}</p>
          <p className="font-mono text-lg font-semibold tabular-nums leading-tight">
            {isDone ? '00:00 — Done' : formatClock(secondsLeft)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!isDone && (
          <button
            type="button"
            onClick={onToggleRun}
            aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
            className="rounded-md bg-zinc-800 p-2 text-zinc-100 hover:bg-zinc-700 transition-colors"
          >
            {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={onAddMinute}
          className="rounded-md bg-zinc-800 px-2.5 py-1.5 font-mono text-xs font-medium text-zinc-100 hover:bg-zinc-700 transition-colors whitespace-nowrap"
        >
          +1m
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset timer"
          className="rounded-md bg-zinc-800 p-2 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss timer"
          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
