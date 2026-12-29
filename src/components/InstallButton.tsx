import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

export default function InstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setShowHelp(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) {
      setShowHelp(true);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#060911]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
        <img src={logoUrl} alt="Logo Legião Oficial" className="h-11 w-11 rounded-full bg-white object-cover ring-2 ring-red-600/70" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-white">Legião Copiloto de Produção</p>
          <p className="truncate text-xs text-slate-400">Legião Oficial</p>
        </div>
        {!installed && (
          <button type="button" onClick={install} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-red-950/40 transition hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-300">
            <Download className="h-4 w-4" aria-hidden="true" />
            Instalar
          </button>
        )}
      </div>
      {showHelp && !installed && (
        <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 pb-3 text-sm text-slate-200" role="status">
          <p className="flex-1">No Chrome Android, toque no menu <strong>⋮</strong> e escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>. Se a opção não aparecer, recarregue a página e aguarde alguns segundos.</p>
          <button type="button" onClick={() => setShowHelp(false)} aria-label="Fechar ajuda de instalação" className="rounded-full p-1 text-slate-300 hover:bg-white/10">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
}
