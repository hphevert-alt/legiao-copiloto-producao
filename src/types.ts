export type ModuleId =
  | 'qc'
  | 'roteiro'
  | 'fontes'
  | 'agenda'
  | 'prompts'
  | 'metricas'
  | 'exportar';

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
}

export interface MetricItem {
  id: string;
  titulo: string;
  views1h: number;
  data?: string;
}

export interface AppState {
  checklist: ChecklistState;
  script: ScriptState;
  sources: SourceFactItem[];
  schedule: ScheduleItem[];
  prompts: PromptState;
  metrics: MetricItem[];
}
