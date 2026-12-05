import React, { useState } from 'react';
import { MonitorDown, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <MonitorDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Install Desktop App
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="desktop-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-white border border-slate-200 p-5 shadow-lg flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="desktop-install-title"
                className="text-base font-semibold text-slate-900"
              >
                Open MarginScope as a Desktop App
              </h3>
              <button
                type="button"
                aria-label="Close installation instructions"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                Tap the <strong>Share</strong> button in Safari, then choose{' '}
                <strong>Add to Home Screen</strong> to launch MarginScope in its own standalone window.
              </p>
            ) : (
              <div className="flex flex-col gap-3 text-sm text-slate-600 leading-relaxed">
                <p>
                  MarginScope is configured as a standalone Desktop PWA (no browser tabs or address bar):
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700">
                  <li>
                    Open the shared app URL in a standalone Chrome or Edge tab (outside the embedded preview frame).
                  </li>
                  <li>
                    Click the <strong>Install</strong> icon in the address bar (or browser menu{' '}
                    <strong>Save and share → Install MarginScope</strong>).
                  </li>
                  <li>
                    Or after exporting the repository locally, run{' '}
                    <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">
                      npm run build && npx electron electron/main.cjs
                    </code>{' '}
                    to launch a native Electron desktop window.
                  </li>
                </ol>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-md bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Local simulation active</span>
    </div>
  );
};
