import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarCheck,
  Check,
  CheckSquare,
  Clock,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Radar,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { AppState, ModuleId } from './types';
import {
  CURRENT_BACKUP_VERSION,
  FIXED_TOP_RULE_TEXT,
  loadState,
  sanitizeImportedState,
  saveState,
} from './utils/storage';
import {
  ALLOWED_EMAIL,
  PERF7D_CHANGED_EVENT,
  SyncPayload,
  areSyncPayloadsEqual,
  computeSyncContentHash,
  fetchSyncPayload,
  isAuthorizedUser,
  pushSyncPayload,
  readLocalPerf7d,
  readSyncMeta,
  signInWithGoogle,
  signOutFirebase,
  watchAuth,
  watchSyncPayload,
  writeLocalPerf7d,
  writeSyncMeta,
} from './utils/firebaseSync';
import { countWords, formatSecondsToMMSS } from './utils/text';
import { ChecklistQC } from './components/ChecklistQC';
import { RulesComments } from './components/RulesComments';
import { ScriptCalculator } from './components/ScriptCalculator';
import { SourcesFacts } from './components/SourcesFacts';
import { AntiDupSchedule } from './components/AntiDupSchedule';
import { PromptGenerator } from './components/PromptGenerator';
import { Metrics1h } from './components/Metrics1h';
import { TrendsRadar } from './components/TrendsRadar';
import { MuseExport } from './components/MuseExport';
import { ExportSummaryModal, ImportSummaryModal } from './components/BackupModals';
import { PWAInstallButton } from './components/PWAInstallButton';

const BASE_URL = import.meta.env.BASE_URL || './';
const BANNER_SRC = `${BASE_URL}src/assets/images/lightning_studio_banner_1798496762578.jpg`;
const LOGO_SRC = `${BASE_URL}logo.png`;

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
    id: 'radar',
    label: 'Radar de tendências',
    shortLabel: 'Radar',
    title: 'Radar de tendências',
    description: 'Tendências gratuitas do Google Trends em 8 países, classificadas por nicho (Instagram e YouTube).',
    icon: Radar,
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

type SyncStatus =
  | 'signed_out'
  | 'loading'
  | 'synced'
  | 'syncing'
  | 'conflict'
  | 'unauthorized'
  | 'error';

const SYNC_DEBOUNCE_MS = 1200;

function formatSyncTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeModule, setActiveModule] = useState<ModuleId>('qc');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);

  // Firebase sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('signed_out');
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [conflictCloud, setConflictCloud] = useState<SyncPayload | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const stateRef = useRef(state);
  const authUserRef = useRef<User | null>(null);
  const syncReadyRef = useRef(false);
  const suppressPushRef = useRef(false);
  const lastSentUpdatedAtRef = useRef('');
  const lastSyncedHashRef = useRef('');
  const debounceTimerRef = useRef<number | null>(null);
  const unsubSnapshotRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const clearSyncTimersAndListener = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (unsubSnapshotRef.current) {
      unsubSnapshotRef.current();
      unsubSnapshotRef.current = null;
    }
    syncReadyRef.current = false;
  }, []);

  const applyRemotePayload = useCallback((uid: string, payload: SyncPayload) => {
    const validatedState = sanitizeImportedState({
      version: CURRENT_BACKUP_VERSION,
      data: payload.state,
    });
    if (!validatedState) {
      setSyncStatus('error');
      setSyncMessage('Dados da nuvem inválidos.');
      return;
    }

    const remotePerf = Array.isArray(payload.perf7d) ? payload.perf7d : [];
    const nextHash = computeSyncContentHash({ state: validatedState, perf7d: remotePerf });

    suppressPushRef.current = true;
    saveState(validatedState);
    setState(validatedState);
    writeLocalPerf7d(remotePerf);

    lastSyncedHashRef.current = nextHash;
    if (payload.updatedAt) {
      writeSyncMeta({ uid, updatedAt: payload.updatedAt });
      setLastSyncedAt(payload.updatedAt);
    }

    window.setTimeout(() => {
      suppressPushRef.current = false;
    }, 0);
  }, []);

  const pushCurrentLocal = useCallback(async (uid: string) => {
    const perf7d = readLocalPerf7d();
    const currentState = stateRef.current;
    const updatedAt = new Date().toISOString();
    const nextHash = computeSyncContentHash({ state: currentState, perf7d });

    setSyncStatus('syncing');
    setSyncMessage('Enviando alterações para a nuvem...');
    lastSentUpdatedAtRef.current = updatedAt;

    try {
      await pushSyncPayload(uid, { state: currentState, perf7d, updatedAt });
      lastSyncedHashRef.current = nextHash;
      writeSyncMeta({ uid, updatedAt });
      setLastSyncedAt(updatedAt);
      setSyncStatus('synced');
      setSyncMessage('');
    } catch {
      lastSentUpdatedAtRef.current = '';
      setSyncStatus('error');
      setSyncMessage('Não foi possível salvar na nuvem agora. Dados seguem salvos localmente.');
    }
  }, []);

  const attachSnapshotListener = useCallback(
    (uid: string) => {
      if (unsubSnapshotRef.current) {
        unsubSnapshotRef.current();
      }
      unsubSnapshotRef.current = watchSyncPayload(
        uid,
        (remotePayload, hasPendingWrites) => {
          if (hasPendingWrites || !remotePayload) return;
          if (remotePayload.updatedAt && remotePayload.updatedAt === lastSentUpdatedAtRef.current) {
            return;
          }

          const validatedState = sanitizeImportedState({
            version: CURRENT_BACKUP_VERSION,
            data: remotePayload.state,
          });
          if (!validatedState) return;

          const remotePerf = Array.isArray(remotePayload.perf7d) ? remotePayload.perf7d : [];
          const remoteHash = computeSyncContentHash({ state: validatedState, perf7d: remotePerf });
          const localHash = computeSyncContentHash({
            state: stateRef.current,
            perf7d: readLocalPerf7d(),
          });

          if (remoteHash === localHash) {
            lastSyncedHashRef.current = remoteHash;
            if (remotePayload.updatedAt) {
              writeSyncMeta({ uid, updatedAt: remotePayload.updatedAt });
              setLastSyncedAt(remotePayload.updatedAt);
            }
            setSyncStatus('synced');
            setSyncMessage('');
            return;
          }

          // Do not clobber newer unsent local edits waiting on debounce
          if (debounceTimerRef.current !== null) {
            return;
          }

          const localMeta = readSyncMeta();
          const localTs = localMeta && localMeta.uid === uid ? Date.parse(localMeta.updatedAt) : NaN;
          const remoteTs = remotePayload.updatedAt ? Date.parse(remotePayload.updatedAt) : NaN;
          if (Number.isFinite(localTs) && Number.isFinite(remoteTs) && localTs > remoteTs) {
            return;
          }

          applyRemotePayload(uid, {
            state: validatedState,
            perf7d: remotePerf,
            updatedAt: remotePayload.updatedAt,
          });
          setSyncStatus('synced');
          setSyncMessage('Atualizado de outro aparelho.');
        },
        () => {
          setSyncStatus('error');
          setSyncMessage('Falha ao ouvir atualizações da nuvem.');
        }
      );
    },
    [applyRemotePayload]
  );

  const scheduleCloudPush = useCallback(() => {
    const user = authUserRef.current;
    if (!user || !syncReadyRef.current || suppressPushRef.current) return;

    const currentHash = computeSyncContentHash({
      state: stateRef.current,
      perf7d: readLocalPerf7d(),
    });
    if (currentHash === lastSyncedHashRef.current) return;

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    setSyncStatus('syncing');
    setSyncMessage('Sincronizando alterações...');
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      const activeUser = authUserRef.current;
      if (!activeUser || !syncReadyRef.current || suppressPushRef.current) return;
      void pushCurrentLocal(activeUser.uid);
    }, SYNC_DEBOUNCE_MS);
  }, [pushCurrentLocal]);

  // Automatic persistence to localStorage on every state change (+ debounced cloud push when synced)
  useEffect(() => {
    saveState(state);
    scheduleCloudPush();
  }, [state, scheduleCloudPush]);

  // Listen to local changes coming from Performance7d
  useEffect(() => {
    const onPerfChanged = () => {
      scheduleCloudPush();
    };
    window.addEventListener(PERF7D_CHANGED_EVENT, onPerfChanged);
    return () => window.removeEventListener(PERF7D_CHANGED_EVENT, onPerfChanged);
  }, [scheduleCloudPush]);

  // Watch Firebase authentication and reconcile local vs cloud state
  useEffect(() => {
    let active = true;

    const unsubAuth = watchAuth(
      (user) => {
        if (!active) return;
        clearSyncTimersAndListener();
        setConflictCloud(null);

        if (!user) {
          authUserRef.current = null;
          setAuthUser(null);
          setLastSyncedAt('');
          setSyncStatus((prev) => (prev === 'unauthorized' ? 'unauthorized' : 'signed_out'));
          return;
        }

        if (!isAuthorizedUser(user)) {
          authUserRef.current = null;
          setAuthUser(null);
          setSyncStatus('unauthorized');
          setSyncMessage(
            `Conta não autorizada (${user.email ?? 'desconhecida'}). Use ${ALLOWED_EMAIL} com e-mail verificado.`
          );
          void signOutFirebase().catch(() => {});
          return;
        }

        authUserRef.current = user;
        setAuthUser(user);
        setSyncStatus('loading');
        setSyncMessage('Verificando dados na nuvem...');

        void (async () => {
          try {
            const remote = await fetchSyncPayload(user.uid);
            if (!active || authUserRef.current?.uid !== user.uid) return;

            const localPayload = {
              state: stateRef.current,
              perf7d: readLocalPerf7d(),
            };

            if (!remote) {
              await pushCurrentLocal(user.uid);
              if (!active || authUserRef.current?.uid !== user.uid) return;
              syncReadyRef.current = true;
              attachSnapshotListener(user.uid);
              return;
            }

            const validatedRemoteState = sanitizeImportedState({
              version: CURRENT_BACKUP_VERSION,
              data: remote.state,
            });
            if (!validatedRemoteState) {
              setSyncStatus('error');
              setSyncMessage('Documento na nuvem em formato inválido.');
              return;
            }

            const normalizedRemote: SyncPayload = {
              state: validatedRemoteState,
              perf7d: Array.isArray(remote.perf7d) ? remote.perf7d : [],
              updatedAt: remote.updatedAt,
            };

            if (areSyncPayloadsEqual(localPayload, normalizedRemote)) {
              lastSyncedHashRef.current = computeSyncContentHash(normalizedRemote);
              if (normalizedRemote.updatedAt) {
                writeSyncMeta({ uid: user.uid, updatedAt: normalizedRemote.updatedAt });
                setLastSyncedAt(normalizedRemote.updatedAt);
              }
              syncReadyRef.current = true;
              setSyncStatus('synced');
              setSyncMessage('');
              attachSnapshotListener(user.uid);
              return;
            }

            const localMeta = readSyncMeta();
            if (localMeta && localMeta.uid === user.uid) {
              const localTs = Date.parse(localMeta.updatedAt);
              const remoteTs = Date.parse(normalizedRemote.updatedAt);
              if (Number.isFinite(localTs) && Number.isFinite(remoteTs)) {
                if (localTs > remoteTs) {
                  await pushCurrentLocal(user.uid);
                  if (!active || authUserRef.current?.uid !== user.uid) return;
                  syncReadyRef.current = true;
                  attachSnapshotListener(user.uid);
                  return;
                }
                if (remoteTs > localTs) {
                  applyRemotePayload(user.uid, normalizedRemote);
                  syncReadyRef.current = true;
                  setSyncStatus('synced');
                  setSyncMessage('Dados mais recentes carregados da nuvem.');
                  attachSnapshotListener(user.uid);
                  return;
                }
              }
            }

            // No local meta (or ambiguous timestamp) and different content -> ask user before overwriting
            setConflictCloud(normalizedRemote);
            setSyncStatus('conflict');
            setSyncMessage('Este aparelho e a nuvem têm dados diferentes.');
          } catch {
            if (!active) return;
            setSyncStatus('error');
            setSyncMessage('Erro ao conectar com a nuvem. Dados locais preservados.');
          }
        })();
      },
      () => {
        if (!active) return;
        setSyncStatus('error');
        setSyncMessage('Não foi possível verificar o login Google.');
      }
    );

    return () => {
      active = false;
      unsubAuth();
      clearSyncTimersAndListener();
    };
  }, [applyRemotePayload, attachSnapshotListener, clearSyncTimersAndListener, pushCurrentLocal]);

  async function handleGoogleSignIn() {
    setAuthBusy(true);
    setSyncMessage('');
    try {
      await signInWithGoogle();
    } catch {
      setSyncStatus('error');
      setSyncMessage('Falha ao entrar com Google. Tente novamente.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleSignOut() {
    setAuthBusy(true);
    clearSyncTimersAndListener();
    setConflictCloud(null);
    setSyncMessage('');
    try {
      await signOutFirebase();
      setSyncStatus('signed_out');
    } catch {
      setSyncStatus('error');
      setSyncMessage('Erro ao sair da conta Google.');
    } finally {
      setAuthBusy(false);
    }
  }

  function handleUseCloud() {
    const user = authUserRef.current;
    if (!user || !conflictCloud) return;
    applyRemotePayload(user.uid, conflictCloud);
    setConflictCloud(null);
    syncReadyRef.current = true;
    setSyncStatus('synced');
    setSyncMessage('Dados da nuvem aplicados.');
    attachSnapshotListener(user.uid);
  }

  async function handlePushLocalOverride() {
    const user = authUserRef.current;
    if (!user) return;
    setConflictCloud(null);
    await pushCurrentLocal(user.uid);
    if (authUserRef.current?.uid === user.uid) {
      syncReadyRef.current = true;
      attachSnapshotListener(user.uid);
    }
  }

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
      case 'radar':
        return '8 países';
      case 'exportar':
        return '.md';
    }
  }

  function selectModule(id: ModuleId) {
    setActiveModule(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 pt-14 flex flex-col lg:flex-row">
      {/* Fixed top header visible on mobile and desktop */}
      <header className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-[#162238] bg-[#080d18]/95 px-3 sm:px-4 backdrop-blur lg:px-6">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {emblemError ? (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-500/40 bg-red-600/20">
              <Zap className="h-4 w-4 text-red-400" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={LOGO_SRC}
              alt="Logo Legião Oficial"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-9 w-9 shrink-0 rounded-full border border-red-500/40 bg-white object-contain p-0.5"
            />
          )}
          <span className="truncate text-sm sm:text-base font-semibold tracking-tight text-white">
            Legião Copiloto de Produção
          </span>
          <PWAInstallButton />
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Fechar menu de módulos' : 'Abrir menu de módulos'}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[#24344f] bg-[#101829] text-slate-100 shrink-0 lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col border-r border-[#162238] bg-[#080d18]">
        <div className="flex items-center gap-3.5 px-5 py-5 border-b border-[#162238]">
          {emblemError ? (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-500/40 bg-red-600/20">
              <Zap className="h-5 w-5 text-red-400" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={LOGO_SRC}
              alt="Logo Legião Oficial"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-11 w-11 shrink-0 rounded-full border border-red-500/40 bg-white object-contain p-0.5"
            />
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight text-white tracking-tight">
              Legião Oficial
            </div>
            <div className="text-xs text-sky-300/90 leading-tight mt-0.5">
              Copiloto de Produção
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
          <div className="font-medium text-slate-300">Armazenamento local + nuvem</div>
          <p className="text-slate-500 leading-relaxed">
            Salvo automaticamente neste navegador. Com login Google, sincroniza com a nuvem.
          </p>
        </div>
      </aside>

      {/* Mobile slide-down drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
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

        {/* Cloud sync strip */}
        <section
          aria-label="Sincronização"
          className={`border-b ${
            syncStatus === 'conflict'
              ? 'border-amber-500/40 bg-amber-500/10'
              : syncStatus === 'unauthorized' || syncStatus === 'error'
              ? 'border-red-500/35 bg-red-500/10'
              : syncStatus === 'synced'
              ? 'border-emerald-500/30 bg-emerald-500/10'
              : 'border-[#1c2940] bg-[#0a1220]'
          }`}
        >
          <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0 text-xs sm:text-sm">
              {syncStatus === 'conflict' || syncStatus === 'unauthorized' || syncStatus === 'error' ? (
                <AlertTriangle
                  className={`h-4 w-4 mt-0.5 sm:mt-0 shrink-0 ${
                    syncStatus === 'conflict' ? 'text-amber-400' : 'text-red-400'
                  }`}
                  aria-hidden="true"
                />
              ) : authUser ? (
                <Cloud
                  className={`h-4 w-4 mt-0.5 sm:mt-0 shrink-0 ${
                    syncStatus === 'synced' ? 'text-emerald-400' : 'text-sky-400'
                  }`}
                  aria-hidden="true"
                />
              ) : (
                <CloudOff
                  className="h-4 w-4 mt-0.5 sm:mt-0 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              )}

              <div className="min-w-0 leading-snug text-slate-200">
                <span className="font-semibold text-white">Sincronização</span>
                <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
                {syncStatus === 'signed_out' && (
                  <span className="text-slate-300">Desconectada — salvo apenas neste navegador.</span>
                )}
                {syncStatus === 'loading' && (
                  <span className="text-sky-200">{syncMessage || 'Verificando nuvem...'}</span>
                )}
                {syncStatus === 'syncing' && (
                  <span className="text-sky-200">{syncMessage || 'Sincronizando...'}</span>
                )}
                {syncStatus === 'synced' && (
                  <span className="text-emerald-200">
                    Sincronizado
                    {lastSyncedAt ? ` às ${formatSyncTime(lastSyncedAt)}` : ''}
                    {authUser?.email ? ` (${authUser.email})` : ''}
                    {syncMessage ? ` · ${syncMessage}` : ''}
                  </span>
                )}
                {syncStatus === 'conflict' && (
                  <span className="text-amber-200">
                    {syncMessage || 'Conflito entre este aparelho e a nuvem.'}
                  </span>
                )}
                {syncStatus === 'unauthorized' && (
                  <span className="text-red-200">{syncMessage}</span>
                )}
                {syncStatus === 'error' && (
                  <span className="text-red-200">{syncMessage || 'Erro na sincronização.'}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {syncStatus === 'conflict' && conflictCloud && (
                <>
                  <button
                    type="button"
                    onClick={handleUseCloud}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                  >
                    Usar a nuvem
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePushLocalOverride()}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#0b1120] px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20 whitespace-nowrap"
                  >
                    Enviar este aparelho
                  </button>
                </>
              )}

              {authUser ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleSignOut()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#2a3b58] bg-[#101829] px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#162238] disabled:opacity-60 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sair
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25 disabled:opacity-60 whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Entrar com Google
                </button>
              )}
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

          {activeModule === 'radar' && <TrendsRadar />}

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
