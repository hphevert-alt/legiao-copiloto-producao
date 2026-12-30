import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MoreVertical, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

export function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneMode());
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');

    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
        setHelpOpen(false);
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setHelpOpen(false);
    };

    if (isStandaloneMode()) {
      setIsInstalled(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  async function handleInstallClick() {
    if (!deferredPrompt) {
      setHelpOpen(true);
      return;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setHelpOpen(false);
      }
    } catch {
      setDeferredPrompt(null);
      setHelpOpen(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        aria-label="Instalar aplicativo"
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-red-500 active:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Instalar</span>
      </button>

      {helpOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-help-title"
            onClick={() => setHelpOpen(false)}
          >
          <div
            className="w-full max-w-md rounded-xl border border-[#24344f] bg-[#0b1220] p-5 text-slate-100 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600/20 text-red-400">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 id="pwa-install-help-title" className="text-base font-semibold text-white">
                  Instalar no Chrome Android
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Fechar instruções de instalação"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#131e33] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              O navegador não exibiu o instalador automático agora. Para instalar o{' '}
              <strong className="text-white">Legião Copiloto de Produção</strong> manualmente:
            </p>

            <ol className="mt-4 space-y-2.5 text-sm text-slate-200">
              <li className="flex items-start gap-2.5 rounded-lg border border-[#1a2740] bg-[#080d18] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-semibold text-white">
                  1
                </span>
                <span>
                  Toque no menu{' '}
                  <span className="inline-flex items-center gap-0.5 font-semibold text-white">
                    <MoreVertical className="inline h-3.5 w-3.5" aria-hidden="true" />⋮
                  </span>{' '}
                  no canto superior direito do Chrome Android.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg border border-[#1a2740] bg-[#080d18] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-semibold text-white">
                  2
                </span>
                <span>
                  Escolha <strong className="text-white">Instalar app</strong> (ou{' '}
                  <strong className="text-white">Adicionar à tela inicial</strong>).
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg border border-[#1a2740] bg-[#080d18] p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-semibold text-white">
                  3
                </span>
                <span>Confirme tocando em <strong className="text-white">Instalar</strong>.</span>
              </li>
            </ol>

            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Dica: no iPhone/iPad (Safari), toque em Compartilhar e depois em Adicionar à Tela de
              Início.
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-500"
              >
                Entendi
              </button>
            </div>
          </div>
          </div>,
          document.body
        )}
    </>
  );
}
