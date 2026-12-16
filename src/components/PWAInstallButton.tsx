import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Install Mobile App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 text-emerald-800" aria-hidden="true" />
        <span>{isIOS ? 'Install on iPhone' : 'Install on Phone'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-zinc-200 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-install-title" className="font-serif text-xl font-semibold text-zinc-900">
                Install Larder on your phone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-zinc-700">
              {isIOS ? (
                <ol className="space-y-2 list-decimal list-inside leading-relaxed">
                  <li>
                    Open this page in <strong>Safari</strong> on your iPhone or iPad.
                  </li>
                  <li>
                    Tap the <strong>Share</strong> button in the bottom toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </li>
                </ol>
              ) : (
                <div className="space-y-3 leading-relaxed">
                  <p>
                    Open the shared app link in your phone&apos;s browser to install Larder onto
                    your home screen like a native app:
                  </p>
                  <p>
                    <strong>Android (Chrome):</strong> Tap the browser menu (three dots) and choose{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p>
                    <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> and choose{' '}
                    <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
