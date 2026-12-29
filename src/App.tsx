import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Check,
  CheckSquare,
  Clock,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Menu,
  MessageSquare,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { AppState, ModuleId } from './types';
import { FIXED_TOP_RULE_TEXT, loadState, saveState } from './utils/storage';
import { countWords, formatSecondsToMMSS } from './utils/text';
import { ChecklistQC } from './components/ChecklistQC';
import { RulesComments } from './components/RulesComments';
import { ScriptCalculator } from './components/ScriptCalculator';
import { SourcesFacts } from './components/SourcesFacts';
import { AntiDupSchedule } from './components/AntiDupSchedule';
import { PromptGenerator } from './components/PromptGenerator';
import { Metrics1h } from './components/Metrics1h';
import { MuseExport } from './components/MuseExport';
import { ExportSummaryModal, ImportSummaryModal } from './components/BackupModals';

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
    description: 'Verificações obrigatórias editáveis antes de liberar o vídeo curto para publicação.',
    icon: CheckSquare,
  },
  {
    id: 'regras',
    label: 'Regras e comentários',
    shortLabel: 'Regras',
    title: 'Regras permanentes e comentários 8h',
    description: 'Edite regras permanentes e a lista de tarefas de comentários de 8 em 8 horas.',
    icon: MessageSquare,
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
    label: 'Analytics',
    shortLabel: 'Analytics',
    title: 'Analytics',
    description: 'Fusão de views, inscritos, temas, formato, tempo, retenção, comentários e compartilhamentos, com as 3 perguntas antes de criar.',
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
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);

  // Automatic persistence to localStorage on every state change
  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentMeta = MODULES.find((m) => m.id === activeModule) ?? MODULES[0];

  const qcDone = state.checklist.items.filter((item) => item.checked).length;
  const qcTotal = state.checklist.items.length;
  const ctaskDone = state.commentTasks.filter((item) => item.checked).length;
  const scriptWords = countWords(state.script.text);
  const scriptSecs = scriptWords > 0 ? Math.round((scriptWords / (state.script.wpm || 150)) * 60) : 0;

  function handleImportState(next: AppState) {
    setState(next);
    saveState(next);
    setImportSuccess(true);
    setTimeout(() => setImportSuccess(false), 3500);
  }

  function getNavHint(id: ModuleId): string {
    switch (id) {
      case 'qc':
        return `${qcDone}/${qcTotal}`;
      case 'regras':
        return `${ctaskDone}/${state.commentTasks.length}`;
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
        {/* Always-visible permanent rule banner */}
        <section
          aria-label="Regras permanentes"
          className="border-b border-sky-400/30 bg-sky-500/10"
        >
          <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-10 flex items-start sm:items-center gap-3">
            <Clock
              className="h-4 w-4 mt-0.5 sm:mt-0 shrink-0 text-sky-400"
              aria-hidden="true"
            />
            <div className="text-sm leading-snug text-slate-100">
              <span className="font-semibold text-sky-300">Regra permanente</span>
              <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
              <span>{FIXED_TOP_RULE_TEXT}</span>
            </div>
          </div>
        </section>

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

          <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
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

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
              {state.checklist.projectName.trim() && (
                <div className="text-xs text-slate-300 sm:text-right sm:mr-2">
                  <span className="text-slate-400">Projeto ativo</span>
                  <div className="mt-0.5 text-sm font-medium text-white max-w-[200px] truncate">
                    {state.checklist.projectName}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://hphevert-alt.github.io/legiao-criador-videos/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-500/20 px-3.5 py-2 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/30 hover:text-white whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Legião Criador de Vídeos
                </a>
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Exportar resumo
                </button>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-[#0b1120]/90 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/20 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Importar resumo
                </button>
              </div>
            </div>
          </div>

          {importSuccess && (
            <div
              role="status"
              className="relative border-t border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200"
            >
              <div className="mx-auto max-w-6xl sm:px-6 lg:px-10 flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>Resumo importado e salvo automaticamente no navegador.</span>
              </div>
            </div>
          )}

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

          {activeModule === 'regras' && (
            <RulesComments
              rules={state.permanentRules}
              tasks={state.commentTasks}
              onRulesChange={(permanentRules) => setState((prev) => ({ ...prev, permanentRules }))}
              onTasksChange={(commentTasks) => setState((prev) => ({ ...prev, commentTasks }))}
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
              rssLinks={state.rssLinks}
              onRssLinksChange={(rssLinks) => setState((prev) => ({ ...prev, rssLinks }))}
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

          {activeModule === 'exportar' && (
            <MuseExport state={state} onOpenImport={() => setImportModalOpen(true)} />
          )}
        </div>
      </main>

      {exportModalOpen && (
        <ExportSummaryModal state={state} onClose={() => setExportModalOpen(false)} />
      )}

      {importModalOpen && (
        <ImportSummaryModal
          onImport={handleImportState}
          onClose={() => setImportModalOpen(false)}
        />
      )}
    </div>
  );
}
