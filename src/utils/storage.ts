import { AppState, ChecklistItem } from '../types';

export const STORAGE_KEY = 'legiao_copiloto_producao_v1';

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

export function createDefaultChecklistItems(): ChecklistItem[] {
  return QC_TEMPLATE_ITEMS.map((item) => ({ ...item, checked: false }));
}

export function getInitialState(): AppState {
  return {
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
    },
    metrics: [
      { id: 'metric_tesla', titulo: 'Tesla', views1h: 72 },
      { id: 'metric_dobra', titulo: 'Dobra', views1h: 71 },
      { id: 'metric_curie', titulo: 'Curie', views1h: 28 },
    ],
  };
}

export function loadState(): AppState {
  const defaults = getInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    // Always enforce exactly the 10 canonical QC items while keeping saved checked flags
    const savedCheckedMap = new Map<number, boolean>();
    if (Array.isArray(parsed.checklist?.items)) {
      for (const item of parsed.checklist.items) {
        if (item && typeof item.id === 'number') {
          savedCheckedMap.set(item.id, Boolean(item.checked));
        }
      }
    }

    const checklistItems: ChecklistItem[] = QC_TEMPLATE_ITEMS.map((tpl) => ({
      id: tpl.id,
      label: tpl.label,
      checked: savedCheckedMap.get(tpl.id) ?? false,
    }));

    return {
      checklist: {
        projectName: typeof parsed.checklist?.projectName === 'string' ? parsed.checklist.projectName : '',
        notes: typeof parsed.checklist?.notes === 'string' ? parsed.checklist.notes : '',
        items: checklistItems,
      },
      script: {
        text: typeof parsed.script?.text === 'string' ? parsed.script.text : '',
        wpm:
          typeof parsed.script?.wpm === 'number' && parsed.script.wpm >= 60 && parsed.script.wpm <= 300
            ? parsed.script.wpm
            : 150,
      },
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
      prompts: {
        personagem: typeof parsed.prompts?.personagem === 'string' ? parsed.prompts.personagem : '',
        cena: typeof parsed.prompts?.cena === 'string' ? parsed.prompts.cena : '',
        acao: typeof parsed.prompts?.acao === 'string' ? parsed.prompts.acao : '',
        ambiente: typeof parsed.prompts?.ambiente === 'string' ? parsed.prompts.ambiente : '',
        iluminacao: typeof parsed.prompts?.iluminacao === 'string' ? parsed.prompts.iluminacao : '',
        estilo: typeof parsed.prompts?.estilo === 'string' ? parsed.prompts.estilo : '',
        duracao: typeof parsed.prompts?.duracao === 'string' ? parsed.prompts.duracao : '8s',
        plataforma: parsed.prompts?.plataforma === 'Adobe Firefly' ? 'Adobe Firefly' : 'Google Flow',
        lastGeneratedPrompt:
          typeof parsed.prompts?.lastGeneratedPrompt === 'string' ? parsed.prompts.lastGeneratedPrompt : '',
        lastGeneratedAt: typeof parsed.prompts?.lastGeneratedAt === 'string' ? parsed.prompts.lastGeneratedAt : '',
      },
      metrics: Array.isArray(parsed.metrics) ? parsed.metrics : defaults.metrics,
    };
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
