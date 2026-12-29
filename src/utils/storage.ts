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
import { normalizeText } from './text';

export const STORAGE_KEY = 'legiao_copiloto_producao_v1';
export const PREFS_MIGRATION_KEY = 'legiao_copiloto_prefs_migration_v3';
export const CURRENT_BACKUP_VERSION = 3;

export const FIXED_TOP_RULE_TEXT =
  'Comentários de 8 em 8 horas: verificar YouTube/Instagram, responder/curtir, coração positivos, hostil mostrar antes';

export const PRODUCTION_PREFERENCE_RULES: PermanentRuleItem[] = [
  {
    id: 'rule_pref_cinematic',
    text: 'Vídeos cinematográficos são a preferência principal de produção.',
  },
  {
    id: 'rule_pref_fast_pacing',
    text: 'Priorizar movimento rápido e ritmo dinâmico de câmera/ação; evitar cenas lentas ou estáticas sem justificativa narrativa.',
  },
  {
    id: 'rule_pref_sound_design',
    text: 'Em reconstituições, incluir sons de ambiente e, quando o fato envolver, sons de explosão/bomba sincronizados com a imagem.',
  },
  {
    id: 'rule_pref_character_speech',
    text: 'O personagem pode falar na cena; nem sempre usar narrador. Preferir fala do personagem quando for natural e só usar narração quando ela acrescentar contexto.',
  },
  {
    id: 'rule_pref_military_drone',
    text: 'Drone em contexto de guerra deve ser drone militar, nunca drone civil/comercial de hobby.',
  },
  {
    id: 'rule_pref_physics_context',
    text: 'QC de contexto e física/coerência causal: carro não anda sozinho — veículo em movimento precisa de motorista/ocupante ou explicação visível coerente; conferir também objetos, ações e consequências fisicamente plausíveis no contexto da cena.',
  },
  {
    id: 'rule_pref_single_narrator',
    text: 'Quando houver narrador, usar uma única voz de narrador em todo o vídeo.',
  },
  {
    id: 'rule_pref_standard_cover',
    text: 'Usar a capa padrão do canal (com raios azuis).',
  },
];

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
  {
    id: 11,
    label: 'Visual cinematográfico aplicado como preferência principal de produção',
  },
  {
    id: 12,
    label: 'Movimento rápido e ritmo dinâmico de câmera/ação (sem cenas lentas ou estáticas sem justificativa)',
  },
  {
    id: 13,
    label: 'Em reconstituições, sons de ambiente e explosão/bomba (quando aplicável) sincronizados com a imagem',
  },
  {
    id: 14,
    label: 'Fala do personagem priorizada quando natural; narração apenas quando acrescentar contexto',
  },
  {
    id: 15,
    label: 'Drone em contexto de guerra é drone militar (nunca drone civil/comercial de hobby)',
  },
  {
    id: 16,
    label: 'Contexto e física/coerência causal conferidos (carro em movimento com motorista/ocupante ou explicação coerente; objetos e consequências plausíveis)',
  },
];

export const PRODUCTION_PREFERENCE_CLAUSES: PromptClauseItem[] = [
  {
    id: 'clause_pref_cinematic',
    text: 'Vídeos cinematográficos são a preferência principal de produção.',
  },
  {
    id: 'clause_pref_fast_pacing',
    text: 'Priorizar movimento rápido e ritmo dinâmico de câmera/ação; evitar cenas lentas ou estáticas sem justificativa narrativa.',
  },
  {
    id: 'clause_pref_sound_design',
    text: 'Em reconstituições, incluir sons de ambiente e, quando o fato envolver, sons de explosão/bomba sincronizados com a imagem.',
  },
  {
    id: 'clause_pref_character_speech',
    text: 'O personagem pode falar na cena; preferir fala natural do personagem em vez de narrador sempre que fizer sentido, usando narração apenas quando acrescentar contexto.',
  },
  {
    id: 'clause_pref_military_drone',
    text: 'Drone em contexto de guerra deve ser drone militar, nunca drone civil/comercial de hobby.',
  },
  {
    id: 'clause_pref_physics_context',
    text: 'Física e coerência causal: carro não anda sozinho — veículo em movimento precisa de motorista/ocupante ou explicação visível coerente; objetos, ações e consequências devem ser fisicamente plausíveis no contexto da cena.',
  },
  {
    id: 'clause_pref_single_narrator',
    text: 'Quando houver narrador, usar uma única voz de narrador em todo o vídeo.',
  },
  {
    id: 'clause_pref_standard_cover',
    text: 'Usar a capa padrão do canal (com raios azuis).',
  },
];

export const MANDATORY_PROMPT_CLAUSES = [
  'Manter exatamente o mesmo perfil, rosto e aparência do personagem em toda a cena.',
  'Garantir continuidade visual rigorosa entre cenas (figurino, proporções, paleta e iluminação).',
  'Nunca mostrar câmera, tripé, microfone ou qualquer equipamento de filmagem.',
  'Sem texto na imagem, sem legendas, sem marcas d’água e sem letras geradas.',
];

// Deduplicating matchers for append-only migrations
const RULE_MATCHERS: Record<string, (norm: string) => boolean> = {
  rule_comments_8h: (n) => n.includes('comentarios de 8 em 8 horas'),
  rule_pref_cinematic: (n) => n.includes('cinematografic') && n.includes('preferencia'),
  rule_pref_fast_pacing: (n) => n.includes('movimento rapido') && n.includes('ritmo dinamico'),
  rule_pref_sound_design: (n) => n.includes('sons de ambiente') && n.includes('explosao'),
  rule_pref_character_speech: (n) => n.includes('personagem pode falar') || (n.includes('fala do personagem') && n.includes('narrador')),
  rule_pref_military_drone: (n) => n.includes('drone militar'),
  rule_pref_physics_context: (n) => n.includes('carro nao anda sozinho') || n.includes('coerencia causal'),
  rule_pref_single_narrator: (n) => n.includes('unica voz de narrador') || (n.includes('narrador') && n.includes('unica voz')),
  rule_pref_standard_cover: (n) => n.includes('capa padrao'),
};

const CLAUSE_MATCHERS: Record<string, (norm: string) => boolean> = {
  clause_pref_cinematic: (n) => n.includes('cinematografic') && n.includes('preferencia'),
  clause_pref_fast_pacing: (n) => n.includes('movimento rapido') && n.includes('ritmo dinamico'),
  clause_pref_sound_design: (n) => n.includes('sons de ambiente') && n.includes('explosao'),
  clause_pref_character_speech: (n) => n.includes('fala natural do personagem') || n.includes('personagem pode falar'),
  clause_pref_military_drone: (n) => n.includes('drone militar'),
  clause_pref_physics_context: (n) => n.includes('carro nao anda sozinho') || n.includes('coerencia causal'),
  clause_pref_single_narrator: (n) => n.includes('unica voz de narrador') || (n.includes('narrador') && n.includes('unica voz')),
  clause_pref_standard_cover: (n) => n.includes('capa padrao'),
};

const QC_MATCHERS: Record<number, (norm: string) => boolean> = {
  1: (n) => n.includes('narrador') && n.includes('unic'),
  3: (n) => n.includes('capa padrao'),
  11: (n) => n.includes('cinematografic'),
  12: (n) => n.includes('movimento rapido') || n.includes('ritmo dinamico'),
  13: (n) => n.includes('sons de ambiente') || n.includes('explosao'),
  14: (n) => n.includes('fala do personagem') || n.includes('personagem pode falar'),
  15: (n) => n.includes('drone militar'),
  16: (n) => n.includes('carro') && (n.includes('motorista') || n.includes('coerencia causal')),
};

export function appendMissingPermanentPreferences(state: AppState): {
  next: AppState;
  changed: boolean;
} {
  let changed = false;

  // 1) Permanent rules (append-only, no duplicates)
  const rules = [...state.permanentRules];
  const defaultRules = createDefaultPermanentRules();
  for (const target of defaultRules) {
    const targetNorm = normalizeText(target.text);
    const matcher = RULE_MATCHERS[target.id];
    const exists = rules.some((existing) => {
      if (existing.id === target.id) return true;
      const existingNorm = normalizeText(existing.text);
      if (existingNorm === targetNorm) return true;
      return matcher ? matcher(existingNorm) : false;
    });
    if (!exists) {
      rules.push({ ...target });
      changed = true;
    }
  }

  // 2) Prompt fixed clauses (append-only, no duplicates)
  const clauses = [...state.prompts.clauses];
  for (const target of PRODUCTION_PREFERENCE_CLAUSES) {
    const targetNorm = normalizeText(target.text);
    const matcher = CLAUSE_MATCHERS[target.id];
    const exists = clauses.some((existing) => {
      if (existing.id === target.id) return true;
      const existingNorm = normalizeText(existing.text);
      if (existingNorm === targetNorm) return true;
      return matcher ? matcher(existingNorm) : false;
    });
    if (!exists) {
      clauses.push({ ...target });
      changed = true;
    }
  }

  // 3) Applicable Checklist QC items (append-only, no duplicates; skips #1/#3 if already present)
  const qcItems = [...state.checklist.items];
  const applicableQcTargets = QC_TEMPLATE_ITEMS.filter((item) => item.id >= 11);
  for (const target of applicableQcTargets) {
    const targetNorm = normalizeText(target.label);
    const matcher = QC_MATCHERS[target.id];
    const exists = qcItems.some((existing) => {
      const existingNorm = normalizeText(existing.label);
      if (existingNorm === targetNorm) return true;
      return matcher ? matcher(existingNorm) : false;
    });
    if (!exists) {
      const nextId = Math.max(target.id, qcItems.reduce((max, i) => Math.max(max, i.id), 0) + 1);
      qcItems.push({ id: nextId, label: target.label, checked: false });
      changed = true;
    }
  }

  if (!changed) {
    return { next: state, changed: false };
  }

  return {
    changed: true,
    next: {
      ...state,
      permanentRules: rules,
      checklist: {
        ...state.checklist,
        items: qcItems,
      },
      prompts: {
        ...state.prompts,
        clauses,
      },
    },
  };
}

export function createDefaultPermanentRules(): PermanentRuleItem[] {
  return [
    {
      id: 'rule_comments_8h',
      text: FIXED_TOP_RULE_TEXT,
    },
    ...PRODUCTION_PREFERENCE_RULES.map((rule) => ({ ...rule })),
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
  return [
    ...MANDATORY_PROMPT_CLAUSES.map((text, index) => ({
      id: `clause_default_${index + 1}`,
      text,
    })),
    ...PRODUCTION_PREFERENCE_CLAUSES.map((clause) => ({ ...clause })),
  ];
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
  const parsed = raw as Partial<AppState> & { data?: Partial<AppState>; version?: number };
  const backupVersion = typeof parsed.version === 'number' ? parsed.version : 0;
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
          status: item.status === 'ideia' ? 'ideia' : 'publicado', tema: typeof item.tema === 'string' ? item.tema : '', formato: typeof item.formato === 'string' ? item.formato : '', hora: typeof item.hora === 'string' ? item.hora : '', duracaoSeg: typeof item.duracaoSeg === 'number' && Number.isFinite(item.duracaoSeg) ? Math.max(0, item.duracaoSeg) : 0, views: typeof item.views === 'number' && Number.isFinite(item.views) ? Math.max(0, Math.floor(item.views)) : 0, inscritos: typeof item.inscritos === 'number' && Number.isFinite(item.inscritos) ? Math.floor(item.inscritos) : 0, retencaoPct: typeof item.retencaoPct === 'number' && Number.isFinite(item.retencaoPct) ? Math.min(100, Math.max(0, item.retencaoPct)) : 0, comentarios: typeof item.comentarios === 'number' && Number.isFinite(item.comentarios) ? Math.max(0, Math.floor(item.comentarios)) : 0, compartilhamentos: typeof item.compartilhamentos === 'number' && Number.isFinite(item.compartilhamentos) ? Math.max(0, Math.floor(item.compartilhamentos)) : 0, perguntaCompartilhar: typeof item.perguntaCompartilhar === 'string' ? item.perguntaCompartilhar : '', loucura: typeof item.loucura === 'string' ? item.loucura : '', solucao: typeof item.solucao === 'string' ? item.solucao : '', views1h:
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

  const sanitized: AppState = {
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

  // For older backups (version < 3), append missing permanent preferences without duplicating or deleting anything
  if (backupVersion < CURRENT_BACKUP_VERSION) {
    return appendMissingPermanentPreferences(sanitized).next;
  }

  return sanitized;
}

export function loadState(): AppState {
  const defaults = getInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PREFS_MIGRATION_KEY, 'done');
      return defaults;
    }

    const parsed = JSON.parse(raw);
    const alreadyMigrated = window.localStorage.getItem(PREFS_MIGRATION_KEY) === 'done';

    // When loading live localStorage, preserve exact user edits after the one-time v3 append migration runs
    const baseState = sanitizeImportedState(
      alreadyMigrated && parsed && typeof parsed === 'object'
        ? { version: CURRENT_BACKUP_VERSION, data: parsed.data ?? parsed }
        : parsed
    );

    if (!baseState) {
      window.localStorage.setItem(PREFS_MIGRATION_KEY, 'done');
      return defaults;
    }

    if (!alreadyMigrated) {
      const migrated = appendMissingPermanentPreferences(baseState);
      if (migrated.changed) {
        saveState(migrated.next);
      }
      window.localStorage.setItem(PREFS_MIGRATION_KEY, 'done');
      return migrated.next;
    }

    return baseState;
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
