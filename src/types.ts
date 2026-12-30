export type ModuleId =
  | 'qc'
  | 'regras'
  | 'roteiro'
  | 'fontes'
  | 'agenda'
  | 'prompts'
  | 'metricas'
  | 'radar'
  | 'exportar';

export interface PermanentRuleItem {
  id: string;
  text: string;
}

export interface CommentTaskItem {
  id: string;
  label: string;
  platform: string;
  checked: boolean;
  notes?: string;
}

export interface ChecklistItem {
  id: number;
  label: string;
  checked: boolean;
}

export interface ChecklistState {
  projectName: string;
  notes: string;
  items: ChecklistItem[];
}

export interface ScriptState {
  text: string;
  wpm: number;
}

export type SourceStatus = 'pendente' | 'conferido';

export interface SourceFactItem {
  id: string;
  fato: string;
  fonte: string;
  url: string;
  data: string;
  status: SourceStatus;
}

export type ScheduleStatus = 'Planejado' | 'Em roteiro' | 'Em produção' | 'Pronto' | 'Publicado';

export interface ScheduleItem {
  id: string;
  data: string;
  tema: string;
  titulo: string;
  plataforma: string;
  status: ScheduleStatus;
}

export type PromptPlatform = 'Google Flow' | 'Adobe Firefly';

export interface PromptClauseItem {
  id: string;
  text: string;
}

export interface SavedPromptItem {
  id: string;
  titulo: string;
  plataforma: PromptPlatform;
  duracao: string;
  content: string;
  updatedAt: string;
}

export interface PromptState {
  personagem: string;
  cena: string;
  acao: string;
  ambiente: string;
  iluminacao: string;
  estilo: string;
  duracao: string;
  plataforma: PromptPlatform;
  lastGeneratedPrompt: string;
  lastGeneratedAt: string;
  clauses: PromptClauseItem[];
  savedPrompts: SavedPromptItem[];
}

export interface MetricItem {
  id: string;
  titulo: string;
  views1h: number;   status?: 'ideia' | 'publicado';   tema?: string;   formato?: string;   hora?: string;   duracaoSeg?: number;   views?: number;   inscritos?: number;   retencaoPct?: number;   comentarios?: number;   compartilhamentos?: number;   perguntaCompartilhar?: string;   loucura?: string;   solucao?: string;
  data?: string;
}

export interface RssLinkItem {
  id: string;
  nome: string;
  url: string;
  categoria?: string;
}

export interface AppState {
  permanentRules: PermanentRuleItem[];
  commentTasks: CommentTaskItem[];
  checklist: ChecklistState;
  script: ScriptState;
  sources: SourceFactItem[];
  rssLinks: RssLinkItem[];
  schedule: ScheduleItem[];
  prompts: PromptState;
  metrics: MetricItem[];
}
