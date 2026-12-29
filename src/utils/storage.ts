import {
  AppState,
  ChecklistItem,
  CommentTaskItem,
  MetricItem,
  PermanentRuleItem,
  PromptClauseItem,
  RssLinkItem,
  SavedPromptItem,
  ScheduleItem,
  SourceFactItem,
} from '../types';

export const STORAGE_KEY = 'legiao_copiloto_producao_v1';

export const FIXED_TOP_RULE_TEXT =
  'Comentários de 8 em 8 horas: verificar YouTube/Instagram, responder/curtir, coração positivos, hostil mostrar antes';

export const QC_TEMPLATE_ITEMS: Omit<ChecklistItem, 'checked'>[] = [
  { id: 1, label: 'Narrador único confirmado' },
  { id: 2, label: 'Dobra/voz HTLfc2aVrtY ouvida e aprovada' },
  { id: 3, label: 'Capa padrão com raios azuis aplicada' },
  { id: 4, label: 'Primeiro frame igual à miniatura' },
  { id: 5, label: 'Duração do áudio igual à duração do vídeo' },
  { id: 6, label: 'Cenas reais de hoje, cada uma ≤8s, com crédito' },
  { id: 7, label: 'Fatos conferidos com fonte' },
  { id: 8, label: 'CTA correto para a plataforma' },
  { id: 9, label: 'Traduções revisadas' },
  { id: 10, label: 'Anti-duplicação conferida (tema/título não repetidos)' },
];

export const MANDATORY_PROMPT_CLAUSES = [
  'Manter exatamente o mesmo perfil, rosto e aparência do personagem em toda a cena.',
  'Garantir continuidade visual rigorosa entre cenas (figurino, proporções, paleta e iluminação).',
  'Nunca mostrar câmera, tripé, microfone ou qualquer equipamento de filmagem.',
  'Sem texto na imagem, sem legendas, sem marcas d’água e sem letras geradas.',
];

export function createDefaultPermanentRules(): PermanentRuleItem[] {
  return [
    {
      id: 'rule_comments_8h',
      text: FIXED_TOP_RULE_TEXT,
    },
  ];
}

export function createDefaultCommentTasks(): CommentTaskItem[] {
  return [
    {
      id: 'ctask_check',
      label: 'Verificar novos comentários no YouTube e Instagram',
      platform: 'YouTube / Instagram',
      checked: false,
      notes: 'Checar a cada 8 horas.',
    },
    {
      id: 'ctask_reply_like',
      label: 'Responder e curtir comentários legítimos e dúvidas',
      platform: 'YouTube / Instagram',
      checked: false,
      notes: '',
    },
    {
      id: 'ctask_heart',
      label: 'Dar coração nos comentários positivos',
      platform: 'YouTube / Instagram',
      checked: false,
      notes: '',
    },
    {
      id: 'ctask_hostile',
      label: 'Separar comentários hostis e mostrar antes de responder',
      platform: 'YouTube / Instagram',
      checked: false,
      notes: 'Não responder automaticamente.',
    },
  ];
}

export function createDefaultPromptClauses(): PromptClauseItem[] {
  return MANDATORY_PROMPT_CLAUSES.map((text, index) => ({
    id: `clause_default_${index + 1}`,
    text,
  }));
}

export function createDefaultChecklistItems(): ChecklistItem[] {
  return QC_TEMPLATE_ITEMS.map((item) => ({ ...item, checked: false }));
}

export function createDefaultRssLinks(): RssLinkItem[] {
  return [
    {
      id: 'rss_gnews_br',
      nome: 'Google Notícias — Brasil',
      url: 'https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419',
      categoria: 'Notícias gerais',
    },
    {
      id: 'rss_gnews_science',
      nome: 'Google Notícias — Ciência',
      url: 'https://news.google.com/rss/headlines/section/topic/SCIENCE?hl=pt-BR&gl=BR&ceid=BR:pt-419',
      categoria: 'Ciência',
    },
    {
      id: 'rss_g1_geral',
      nome: 'G1 — Últimas notícias',
      url: 'https://g1.globo.com/rss/g1/',
      categoria: 'Brasil',
    },
    {
      id: 'rss_g1_ciencia',
      nome: 'G1 — Ciência e Saúde',
      url: 'https://g1.globo.com/rss/g1/ciencia-e-saude/',
      categoria: 'Ciência',
    },
  ];
}

export function getInitialState(): AppState {
  return {
    permanentRules: createDefaultPermanentRules(),
    commentTasks: createDefaultCommentTasks(),
    checklist: {
      projectName: '',
      notes: '',
      items: createDefaultChecklistItems(),
    },
    script: {
      text: '',
      wpm: 150,
    },
    sources: [],
    rssLinks: createDefaultRssLinks(),
    schedule: [],
    prompts: {
      personagem: '',
      cena: '',
      acao: '',
      ambiente: '',
      iluminacao: '',
      estilo: '',
      duracao: '8s',
      plataforma: 'Google Flow',
      lastGeneratedPrompt: '',
      lastGeneratedAt: '',
      clauses: createDefaultPromptClauses(),
      savedPrompts: [],
    },
    metrics: [
      { id: 'metric_tesla', titulo: 'Tesla', views1h: 72 },
      { id: 'metric_dobra', titulo: 'Dobra', views1h: 71 },
      { id: 'metric_curie', titulo: 'Curie', views1h: 28 },
    ],
  };
}

export function sanitizeImportedState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<AppState> & { data?: Partial<AppState> };
  // Support either direct AppState JSON or wrapped { version, exportedAt, data: AppState }
  const payload =
    parsed.data && typeof parsed.data === 'object' ? parsed.data : (parsed as Partial<AppState>);

  if (!payload || typeof payload !== 'object') return null;

  const hasKnownKey =
    'checklist' in payload ||
    'script' in payload ||
    'sources' in payload ||
    'rssLinks' in payload ||
    'schedule' in payload ||
    'prompts' in payload ||
    'metrics' in payload ||
    'permanentRules' in payload ||
    'commentTasks' in payload;

  if (!hasKnownKey) return null;

  const defaults = getInitialState();

  const permanentRules: PermanentRuleItem[] = Array.isArray(payload.permanentRules)
    ? payload.permanentRules
        .filter((item): item is PermanentRuleItem => Boolean(item && typeof item.text === 'string'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `rule_imp_${idx + 1}`,
          text: item.text,
        }))
    : defaults.permanentRules;

  const commentTasks: CommentTaskItem[] = Array.isArray(payload.commentTasks)
    ? payload.commentTasks
        .filter((item): item is CommentTaskItem => Boolean(item && typeof item.label === 'string'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `ctask_imp_${idx + 1}`,
          label: item.label,
          platform: typeof item.platform === 'string' ? item.platform : 'YouTube / Instagram',
          checked: Boolean(item.checked),
          notes: typeof item.notes === 'string' ? item.notes : '',
        }))
    : defaults.commentTasks;

  const checklistItems: ChecklistItem[] =
    Array.isArray(payload.checklist?.items) && payload.checklist.items.length > 0
      ? payload.checklist.items
          .filter((item): item is ChecklistItem => Boolean(item && typeof item.label === 'string'))
          .map((item, idx) => ({
            id: typeof item.id === 'number' && Number.isFinite(item.id) ? item.id : idx + 1,
            label: item.label,
            checked: Boolean(item.checked),
          }))
      : Array.isArray(payload.checklist?.items) && payload.checklist.items.length === 0
      ? []
      : defaults.checklist.items;

  const sources: SourceFactItem[] = Array.isArray(payload.sources)
    ? payload.sources
        .filter((item): item is SourceFactItem => Boolean(item && typeof item.fato === 'string'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `src_imp_${idx + 1}`,
          fato: item.fato,
          fonte: typeof item.fonte === 'string' ? item.fonte : '',
          url: typeof item.url === 'string' ? item.url : '',
          data: typeof item.data === 'string' ? item.data : '',
          status: item.status === 'conferido' ? 'conferido' : 'pendente',
        }))
    : defaults.sources;

  const schedule: ScheduleItem[] = Array.isArray(payload.schedule)
    ? payload.schedule
        .filter(
          (item): item is ScheduleItem =>
            Boolean(item && typeof item.tema === 'string' && typeof item.titulo === 'string')
        )
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `sch_imp_${idx + 1}`,
          data: typeof item.data === 'string' ? item.data : '',
          tema: item.tema,
          titulo: item.titulo,
          plataforma: typeof item.plataforma === 'string' ? item.plataforma : 'YouTube Shorts',
          status:
            item.status === 'Em roteiro' ||
            item.status === 'Em produção' ||
            item.status === 'Pronto' ||
            item.status === 'Publicado'
              ? item.status
              : 'Planejado',
        }))
    : defaults.schedule;

  const clauses: PromptClauseItem[] = Array.isArray(payload.prompts?.clauses)
    ? payload.prompts.clauses
        .filter((item): item is PromptClauseItem => Boolean(item && typeof item.text === 'string'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `clause_imp_${idx + 1}`,
          text: item.text,
        }))
    : defaults.prompts.clauses;

  const savedPrompts: SavedPromptItem[] = Array.isArray(payload.prompts?.savedPrompts)
    ? payload.prompts.savedPrompts
        .filter(
          (item): item is SavedPromptItem =>
            Boolean(item && typeof item.titulo === 'string' && typeof item.content === 'string')
        )
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `pr_imp_${idx + 1}`,
          titulo: item.titulo,
          plataforma: item.plataforma === 'Adobe Firefly' ? 'Adobe Firefly' : 'Google Flow',
          duracao: typeof item.duracao === 'string' ? item.duracao : '8s',
          content: item.content,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
        }))
    : defaults.prompts.savedPrompts;

  const metrics: MetricItem[] = Array.isArray(payload.metrics)
    ? payload.metrics
        .filter((item): item is MetricItem => Boolean(item && typeof item.titulo === 'string'))
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `met_imp_${idx + 1}`,
          titulo: item.titulo,
          views1h:
            typeof item.views1h === 'number' && Number.isFinite(item.views1h) && item.views1h >= 0
              ? Math.round(item.views1h)
              : 0,
          data: typeof item.data === 'string' && item.data ? item.data : undefined,
        }))
    : defaults.metrics;

  const rssLinks: RssLinkItem[] = Array.isArray(payload.rssLinks)
    ? payload.rssLinks
        .filter(
          (item): item is RssLinkItem =>
            Boolean(item && typeof item.nome === 'string' && typeof item.url === 'string')
        )
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id ? item.id : `rss_imp_${idx + 1}`,
          nome: item.nome,
          url: item.url,
          categoria: typeof item.categoria === 'string' ? item.categoria : '',
        }))
    : defaults.rssLinks;

  return {
    permanentRules,
    commentTasks,
    checklist: {
      projectName: typeof payload.checklist?.projectName === 'string' ? payload.checklist.projectName : '',
      notes: typeof payload.checklist?.notes === 'string' ? payload.checklist.notes : '',
      items: checklistItems,
    },
    script: {
      text: typeof payload.script?.text === 'string' ? payload.script.text : '',
      wpm:
        typeof payload.script?.wpm === 'number' && payload.script.wpm >= 60 && payload.script.wpm <= 300
          ? payload.script.wpm
          : 150,
    },
    sources,
    rssLinks,
    schedule,
    prompts: {
      personagem: typeof payload.prompts?.personagem === 'string' ? payload.prompts.personagem : '',
      cena: typeof payload.prompts?.cena === 'string' ? payload.prompts.cena : '',
      acao: typeof payload.prompts?.acao === 'string' ? payload.prompts.acao : '',
      ambiente: typeof payload.prompts?.ambiente === 'string' ? payload.prompts.ambiente : '',
      iluminacao: typeof payload.prompts?.iluminacao === 'string' ? payload.prompts.iluminacao : '',
      estilo: typeof payload.prompts?.estilo === 'string' ? payload.prompts.estilo : '',
      duracao: typeof payload.prompts?.duracao === 'string' ? payload.prompts.duracao : '8s',
      plataforma: payload.prompts?.plataforma === 'Adobe Firefly' ? 'Adobe Firefly' : 'Google Flow',
      lastGeneratedPrompt:
        typeof payload.prompts?.lastGeneratedPrompt === 'string' ? payload.prompts.lastGeneratedPrompt : '',
      lastGeneratedAt: typeof payload.prompts?.lastGeneratedAt === 'string' ? payload.prompts.lastGeneratedAt : '',
      clauses,
      savedPrompts,
    },
    metrics,
  };
}

export function loadState(): AppState {
  const defaults = getInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return sanitizeImportedState(parsed) ?? defaults;
  } catch {
    return defaults;
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/storage restrictions silently
  }
}
