import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  FileDown,
  FileText,
  Menu,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { AppState, ModuleId } from './types';
import { loadState, saveState } from './utils/storage';
import { countWords, formatSecondsToMMSS } from './utils/text';
import { ChecklistQC } from './components/ChecklistQC';
import { ScriptCalculator } from './components/ScriptCalculator';
import { SourcesFacts } from './components/SourcesFacts';
import { AntiDupSchedule } from './components/AntiDupSchedule';
import { PromptGenerator } from './components/PromptGenerator';
import { Metrics1h } from './components/Metrics1h';
import { MuseExport } from './components/MuseExport';

const BANNER_SRC = '/src/assets/images/lightning_studio_banner_1798496762578.jpg';
const EMBLEM_SRC = '/src/assets/images/legiao_lightning_emblem_1798496763836.jpg';

interface NavModuleMeta {
  id: ModuleId;
  label: string;
  shortLabel: string;
  title: string;
  description: string;
  icon: typeof CheckSquare;
}

const MODULES: NavModuleMeta[] = [
  {
    id: 'qc',
    label: 'Checklist QC',
    shortLabel: 'QC',
    title: 'Checklist QC',
    description: 'Dez verificações obrigatórias antes de liberar o vídeo curto para publicação.',
    icon: CheckSquare,
  },
  {
    id: 'roteiro',
    label: 'Calculadora de roteiro',
    shortLabel: 'Roteiro',
    title: 'Calculadora de roteiro',
    description: 'Contagem em tempo real, ritmo em palavras por minuto e metas de 60s e 3min.',
    icon: FileText,
  },
  {
    id: 'fontes',
    label: 'Fontes e fatos',
    shortLabel: 'Fontes',
    title: 'Fontes e fatos',
    description: 'Cadastro local de fatos com fonte, URL, data e status de conferência.',
    icon: BookOpen,
  },
  {
    id: 'agenda',
    label: 'Agenda anti-duplicação',
    shortLabel: 'Agenda',
    title: 'Agenda anti-duplicação',
    description: 'Controle de pautas com alerta automático para temas ou títulos repetidos ou parecidos.',
    icon: CalendarCheck,
  },
  {
    id: 'prompts',
    label: 'Prompts Flow/Firefly',
    shortLabel: 'Prompts',
    title: 'Gerador de prompts Flow/Firefly',
    description: 'Monte prompts consistentes com perfil fixo, continuidade visual e restrições obrigatórias.',
    icon: Sparkles,
  },
  {
    id: 'metricas',
    label: 'Métricas 1h',
    shortLabel: 'Métricas',
    title: 'Métricas 1h',
    description: 'Comparativo de visualizações na primeira hora com ranking, média e melhor desempenho.',
    icon: BarChart3,
  },
  {
    id: 'exportar',
    label: 'Exportar para o Muse',
    shortLabel: 'Exportar',
    title: 'Exportar resumo para o Muse',
    description: 'Consolide todo o projeto em Markdown para copiar ou baixar em arquivo .md.',
    icon: FileDown,
  },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeModule, setActiveModule] = useState<ModuleId>('qc');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  // Automatic persistence to localStorage on every state change
  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentMeta = MODULES.find((m) => m.id === activeModule) ?? MODULES[0];

  const qcDone = state.checklist.items.filter((item) => item.checked).length;
  const scriptWords = countWords(state.script.text);
  const scriptSecs = scriptWords > 0 ? Math.round((scriptWords / (state.script.wpm || 150)) * 60) : 0;

  function getNavHint(id: ModuleId): string {
    switch (id) {
      case 'qc':
        return `${qcDone}/10`;
      case 'roteiro':
        return formatSecondsToMMSS(scriptSecs);
      case 'fontes':
        return String(state.sources.length);
      case 'agenda':
        return String(state.schedule.length);
      case 'prompts':
        return state.prompts.plataforma === 'Google Flow' ? 'Flow' : 'Firefly';
      case 'metricas':
        return String(state.metrics.length);
      case 'exportar':
        return '.md';
    }
  }

  function selectModule(id: ModuleId) {
    setActiveModule(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col border-r border-[#162238] bg-[#080d18]">
        <div className="flex items-center gap-3.5 px-5 py-6 border-b border-[#162238]">
          {emblemError ? (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-900/60 to-[#0b1120]">
              <Zap className="h-5 w-5 text-sky-400" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={EMBLEM_SRC}
              alt="Emblema Legião Copiloto de Produção"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-11 w-11 shrink-0 rounded-xl border border-sky-400/25 object-cover"
            />
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight text-white tracking-tight">
              Legião Copiloto
            </div>
            <div className="text-xs text-sky-300/90 leading-tight mt-0.5">
              de Produção
            </div>
          </div>
        </div>

        <nav aria-label="Módulos de produção" className="flex-1 p-3 space-y-1">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => selectModule(mod.id)}
                className={`w-full flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-sky-500/15 text-white border border-sky-400/30 font-medium'
                    : 'text-slate-300 border border-transparent hover:bg-[#101829] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate whitespace-nowrap">{mod.label}</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    active ? 'text-sky-300' : 'text-slate-500'
                  }`}
                >
                  {getNavHint(mod.id)}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#162238] px-5 py-4 text-xs text-slate-400 space-y-1">
          <div className="font-medium text-slate-300">Armazenamento local ativo</div>
          <p className="text-slate-500 leading-relaxed">
            Dados salvos automaticamente neste navegador. Sem login e sem API externa.
          </p>
        </div>
      </aside>

      {/* Mobile compact sticky header (<15% viewport height) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#162238] bg-[#080d18]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          {emblemError ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-900/40">
              <Zap className="h-4 w-4 text-sky-400" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={EMBLEM_SRC}
              alt="Emblema Legião"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-8 w-8 shrink-0 rounded-lg border border-sky-400/25 object-cover"
            />
          )}
          <span className="truncate text-sm font-semibold text-white whitespace-nowrap">
            Legião Copiloto de Produção
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Fechar menu de módulos' : 'Abrir menu de módulos'}
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[#24344f] bg-[#101829] text-slate-100 shrink-0"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile slide-down drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Módulos de produção (mobile)"
            className="relative z-10 w-full max-w-xs h-full bg-[#080d18] border-r border-[#1c2940] p-4 flex flex-col"
          >
            <div className="flex items-center justify-between pb-4 mb-3 border-b border-[#162238]">
              <span className="text-sm font-semibold text-white">Módulos</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-1 flex-1 overflow-y-auto">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                const active = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => selectModule(mod.id)}
                    className={`w-full flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm ${
                      active
                        ? 'bg-sky-500/15 text-white border border-sky-400/30 font-medium'
                        : 'text-slate-300 border border-transparent hover:bg-[#101829]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{mod.label}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {getNavHint(mod.id)}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Electric-blue lightning header banner */}
        <div className="relative overflow-hidden border-b border-[#162238] bg-[#080d18]">
          {!bannerError && (
            <img
              src={BANNER_SRC}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060911]/92 via-[#060911]/72 to-[#060911]/88"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-xs font-medium text-sky-300 tracking-wide">
                Legião Copiloto de Produção
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                {currentMeta.title}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentMeta.description}
              </p>
            </div>

            {state.checklist.projectName.trim() && (
              <div className="text-xs text-slate-300 shrink-0 sm:text-right">
                <span className="text-slate-400">Projeto ativo</span>
                <div className="mt-0.5 text-sm font-medium text-white max-w-[260px] truncate">
                  {state.checklist.projectName}
                </div>
              </div>
            )}
          </div>

          {/* Horizontal scrollable module switcher on tablet/mobile for fast one-tap navigation */}
          <div className="relative lg:hidden border-t border-[#162238]/80 bg-[#060911]/60 px-4 py-2 overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max">
              {MODULES.map((mod) => {
                const active = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => selectModule(mod.id)}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-[#101829] hover:text-white'
                    }`}
                  >
                    {mod.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active module viewport */}
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {activeModule === 'qc' && (
            <ChecklistQC
              value={state.checklist}
              onChange={(checklist) => setState((prev) => ({ ...prev, checklist }))}
            />
          )}

          {activeModule === 'roteiro' && (
            <ScriptCalculator
              value={state.script}
              onChange={(script) => setState((prev) => ({ ...prev, script }))}
            />
          )}

          {activeModule === 'fontes' && (
            <SourcesFacts
              items={state.sources}
              onChange={(sources) => setState((prev) => ({ ...prev, sources }))}
            />
          )}

          {activeModule === 'agenda' && (
            <AntiDupSchedule
              items={state.schedule}
              onChange={(schedule) => setState((prev) => ({ ...prev, schedule }))}
            />
          )}

          {activeModule === 'prompts' && (
            <PromptGenerator
              value={state.prompts}
              onChange={(prompts) => setState((prev) => ({ ...prev, prompts }))}
            />
          )}

          {activeModule === 'metricas' && (
            <Metrics1h
              items={state.metrics}
              onChange={(metrics) => setState((prev) => ({ ...prev, metrics }))}
            />
          )}

          {activeModule === 'exportar' && <MuseExport state={state} />}
        </div>
      </main>
    </div>
  );
}
