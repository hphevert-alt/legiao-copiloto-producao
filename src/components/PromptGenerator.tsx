import { FormEvent, useState } from 'react';
import {
  Check,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PromptClauseItem, PromptPlatform, PromptState, SavedPromptItem } from '../types';
import { createId, copyTextToClipboard } from '../utils/text';

interface PromptGeneratorProps {
  value: PromptState;
  onChange: (next: PromptState) => void;
}

const DURATION_OPTIONS = ['4s', '5s', '6s', '7s', '8s'];

function buildPromptText(state: PromptState): string {
  const parts: string[] = [];

  parts.push(`Plataforma alvo: ${state.plataforma}.`);
  if (state.duracao.trim()) {
    parts.push(`Duração da cena: ${state.duracao.trim()}.`);
  }
  if (state.personagem.trim()) {
    parts.push(`Personagem e perfil fixo: ${state.personagem.trim()}.`);
  }
  if (state.cena.trim()) {
    parts.push(`Cena: ${state.cena.trim()}.`);
  }
  if (state.acao.trim()) {
    parts.push(`Ação: ${state.acao.trim()}.`);
  }
  if (state.ambiente.trim()) {
    parts.push(`Ambiente: ${state.ambiente.trim()}.`);
  }
  if (state.iluminacao.trim()) {
    parts.push(`Iluminação: ${state.iluminacao.trim()}.`);
  }
  if (state.estilo.trim()) {
    parts.push(`Estilo visual: ${state.estilo.trim()}.`);
  }

  if (state.clauses.length > 0) {
    parts.push('');
    parts.push('Regras obrigatórias de continuidade e enquadramento:');
    state.clauses.forEach((clause) => {
      parts.push(`- ${clause.text}`);
    });
  }

  if (state.plataforma === 'Google Flow') {
    parts.push(
      'Orientação Flow: movimento fluido e natural em plano contínuo, respeitando o limite máximo de 8 segundos por tomada.'
    );
  } else {
    parts.push(
      'Orientação Firefly: composição cinematográfica limpa, consistência tonal e movimento controlado sem distorções anatômicas.'
    );
  }

  return parts.join('\n');
}

export function PromptGenerator({ value, onChange }: PromptGeneratorProps) {
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Editable clauses state
  const [newClauseText, setNewClauseText] = useState('');
  const [editingClauseId, setEditingClauseId] = useState<string | null>(null);
  const [editingClauseText, setEditingClauseText] = useState('');
  const [confirmRemoveClauseId, setConfirmRemoveClauseId] = useState<string | null>(null);

  // Saved prompts library state
  const [saveTitle, setSaveTitle] = useState('');
  const [editingSavedId, setEditingSavedId] = useState<string | null>(null);
  const [editingSavedTitle, setEditingSavedTitle] = useState('');
  const [editingSavedContent, setEditingSavedContent] = useState('');
  const [confirmRemoveSavedId, setConfirmRemoveSavedId] = useState<string | null>(null);
  const [copiedSavedId, setCopiedSavedId] = useState<string | null>(null);

  const livePrompt = buildPromptText(value);
  const isDirty = Boolean(value.lastGeneratedPrompt) && value.lastGeneratedPrompt !== livePrompt;

  function updateField<K extends keyof PromptState>(key: K, fieldValue: PromptState[K]) {
    onChange({ ...value, [key]: fieldValue });
    setJustSaved(false);
  }

  function handleGenerate() {
    onChange({
      ...value,
      lastGeneratedPrompt: livePrompt,
      lastGeneratedAt: new Date().toLocaleString('pt-BR'),
    });
    setCopied(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  }

  async function handleCopy() {
    onChange({
      ...value,
      lastGeneratedPrompt: livePrompt,
      lastGeneratedAt: new Date().toLocaleString('pt-BR'),
    });
    const ok = await copyTextToClipboard(livePrompt);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleClearFields() {
    onChange({
      ...value,
      personagem: '',
      cena: '',
      acao: '',
      ambiente: '',
      iluminacao: '',
      estilo: '',
      duracao: '8s',
    });
    setJustSaved(false);
  }

  // Clauses CRUD
  function handleAddClause(e: FormEvent) {
    e.preventDefault();
    const clean = newClauseText.trim();
    if (!clean) return;
    const nextClause: PromptClauseItem = { id: createId('clause'), text: clean };
    onChange({ ...value, clauses: [...value.clauses, nextClause] });
    setNewClauseText('');
  }

  function saveClauseEdit(id: string) {
    const clean = editingClauseText.trim();
    if (!clean) return;
    onChange({
      ...value,
      clauses: value.clauses.map((c) => (c.id === id ? { ...c, text: clean } : c)),
    });
    setEditingClauseId(null);
    setEditingClauseText('');
  }

  function removeClause(id: string) {
    onChange({ ...value, clauses: value.clauses.filter((c) => c.id !== id) });
    if (editingClauseId === id) {
      setEditingClauseId(null);
      setEditingClauseText('');
    }
    setConfirmRemoveClauseId(null);
  }

  // Saved prompts CRUD
  function handleSavePromptToLibrary(e: FormEvent) {
    e.preventDefault();
    const title = saveTitle.trim() || `Prompt ${value.savedPrompts.length + 1} (${value.plataforma})`;
    const nowLabel = new Date().toLocaleString('pt-BR');
    const entry: SavedPromptItem = {
      id: createId('pr'),
      titulo: title,
      plataforma: value.plataforma,
      duracao: value.duracao || '8s',
      content: livePrompt,
      updatedAt: nowLabel,
    };
    onChange({
      ...value,
      lastGeneratedPrompt: livePrompt,
      lastGeneratedAt: nowLabel,
      savedPrompts: [entry, ...value.savedPrompts],
    });
    setSaveTitle('');
  }

  function startEditSaved(item: SavedPromptItem) {
    setEditingSavedId(item.id);
    setEditingSavedTitle(item.titulo);
    setEditingSavedContent(item.content);
    setConfirmRemoveSavedId(null);
  }

  function saveEditSaved(id: string) {
    const cleanTitle = editingSavedTitle.trim();
    const cleanContent = editingSavedContent.trim();
    if (!cleanTitle || !cleanContent) return;
    onChange({
      ...value,
      savedPrompts: value.savedPrompts.map((item) =>
        item.id === id
          ? {
              ...item,
              titulo: cleanTitle,
              content: cleanContent,
              updatedAt: new Date().toLocaleString('pt-BR'),
            }
          : item
      ),
    });
    setEditingSavedId(null);
    setEditingSavedTitle('');
    setEditingSavedContent('');
  }

  function removeSaved(id: string) {
    onChange({
      ...value,
      savedPrompts: value.savedPrompts.filter((item) => item.id !== id),
    });
    if (editingSavedId === id) {
      setEditingSavedId(null);
    }
    setConfirmRemoveSavedId(null);
  }

  async function copySaved(item: SavedPromptItem) {
    const ok = await copyTextToClipboard(item.content);
    if (ok) {
      setCopiedSavedId(item.id);
      setTimeout(() => setCopiedSavedId(null), 2000);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Input fields */}
        <section className="xl:col-span-7 rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">Parâmetros da cena</h2>
            <button
              type="button"
              onClick={handleClearFields}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar campos
            </button>
          </div>

          {/* Platform segmented selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-200">Plataforma</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#1c2940] bg-[#060911] p-1">
                {(['Google Flow', 'Adobe Firefly'] as PromptPlatform[]).map((platform) => (
                  <button
                    key={platform}
                    type="button"
                    aria-pressed={value.plataforma === platform}
                    onClick={() => updateField('plataforma', platform)}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      value.plataforma === platform
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prompt-duracao" className="block text-sm font-medium text-slate-200">
                Duração da tomada
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="prompt-duracao"
                  type="text"
                  value={value.duracao}
                  onChange={(e) => updateField('duracao', e.target.value)}
                  placeholder="Ex.: 8s"
                  className="flex-1 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
                />
                <div className="hidden sm:flex items-center gap-1">
                  {DURATION_OPTIONS.map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => updateField('duracao', dur)}
                      className={`min-h-11 rounded-lg border px-2.5 text-xs font-mono transition-colors ${
                        value.duracao === dur
                          ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                          : 'border-[#1c2940] bg-[#060911] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-personagem" className="block text-sm font-medium text-slate-200">
              Personagem / perfil fixo
            </label>
            <textarea
              id="prompt-personagem"
              rows={2}
              value={value.personagem}
              onChange={(e) => updateField('personagem', e.target.value)}
              placeholder="Ex.: Homem de 38 anos, cabelo castanho curto, jaqueta azul-marinho fosca, expressão focada e serena..."
              className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prompt-cena" className="block text-sm font-medium text-slate-200">
                Cena
              </label>
              <textarea
                id="prompt-cena"
                rows={2}
                value={value.cena}
                onChange={(e) => updateField('cena', e.target.value)}
                placeholder="Ex.: Plano médio em bancada de laboratório com bobina elétrica ao fundo."
                className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prompt-acao" className="block text-sm font-medium text-slate-200">
                Ação
              </label>
              <textarea
                id="prompt-acao"
                rows={2}
                value={value.acao}
                onChange={(e) => updateField('acao', e.target.value)}
                placeholder="Ex.: Ajusta lentamente uma alavanca de cobre enquanto observa faíscas azuis sutis."
                className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prompt-ambiente" className="block text-sm font-medium text-slate-200">
                Ambiente
              </label>
              <input
                id="prompt-ambiente"
                type="text"
                value={value.ambiente}
                onChange={(e) => updateField('ambiente', e.target.value)}
                placeholder="Ex.: Oficina histórica escura com madeira e aço escovado"
                className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prompt-iluminacao" className="block text-sm font-medium text-slate-200">
                Iluminação
              </label>
              <input
                id="prompt-iluminacao"
                type="text"
                value={value.iluminacao}
                onChange={(e) => updateField('iluminacao', e.target.value)}
                placeholder="Ex.: Luz lateral azul-fria com recorte suave e sombras profundas"
                className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-estilo" className="block text-sm font-medium text-slate-200">
              Estilo visual
            </label>
            <input
              id="prompt-estilo"
              type="text"
              value={value.estilo}
              onChange={(e) => updateField('estilo', e.target.value)}
              placeholder="Ex.: Documentário cinematográfico realista, granulação sutil, alto contraste"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              {justSaved ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Salvo
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Salvar prompt atual
                </>
              )}
            </button>
          </div>
        </section>

        {/* Output panel + editable clauses */}
        <div className="xl:col-span-5 space-y-5">
          <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">Prompt pronto para copiar</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isDirty
                    ? 'Alterações pendentes · clique em Salvar ou Copiar'
                    : value.lastGeneratedAt
                    ? `Salvo em ${value.lastGeneratedAt}`
                    : 'Pré-visualização automática'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copiar prompt
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#1c2940] bg-[#060911] p-4 font-mono text-xs leading-relaxed text-slate-200 max-h-[360px] overflow-y-auto">
              {livePrompt}
            </pre>

            <form
              onSubmit={handleSavePromptToLibrary}
              className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#152136]"
            >
              <input
                type="text"
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                aria-label="Nome para salvar prompt na lista"
                placeholder="Nome da cena para guardar na lista..."
                className="flex-1 min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
              />
              <button
                type="submit"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                Adicionar à lista
              </button>
            </form>
          </section>

          {/* Editable clauses */}
          <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#1c2940] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">Cláusulas fixas (editáveis)</h3>
              <span className="text-xs text-slate-400 tabular-nums">{value.clauses.length}</span>
            </div>

            <ul className="divide-y divide-[#152136]" role="list">
              {value.clauses.length === 0 ? (
                <li className="px-5 py-4 text-xs text-slate-400">
                  Nenhuma cláusula cadastrada. Adicione abaixo.
                </li>
              ) : (
                value.clauses.map((clause, index) => {
                  const isEditing = editingClauseId === clause.id;
                  return (
                    <li key={clause.id} className="px-5 py-3 space-y-2.5 text-xs">
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={editingClauseText}
                            onChange={(e) => setEditingClauseText(e.target.value)}
                            className="w-full rounded-lg border border-sky-400/50 bg-[#060911] p-2.5 text-xs text-slate-100 focus:border-sky-400 resize-y"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveClauseEdit(clause.id)}
                              disabled={!editingClauseText.trim()}
                              className="inline-flex min-h-8 items-center gap-1 rounded-md bg-sky-500 px-3 py-1 font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
                            >
                              <Save className="h-3 w-3" aria-hidden="true" />
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClauseId(null);
                                setEditingClauseText('');
                              }}
                              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#24344f] px-3 py-1 text-slate-300 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-slate-300 leading-relaxed">
                            <span className="font-mono text-sky-400 tabular-nums shrink-0">
                              {String(index + 1).padStart(2, '0')}.
                            </span>
                            <span className="flex-1 break-words">{clause.text}</span>
                          </div>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClauseId(clause.id);
                                setEditingClauseText(clause.text);
                                setConfirmRemoveClauseId(null);
                              }}
                              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[#24344f] bg-[#060911] px-2.5 py-0.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/50 hover:text-white"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              Editar
                            </button>
                            {confirmRemoveClauseId === clause.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => removeClause(clause.id)}
                                  className="min-h-7 rounded-md bg-rose-500 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-400"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveClauseId(null)}
                                  className="min-h-7 rounded-md border border-[#24344f] px-2.5 py-0.5 text-[11px] text-slate-300"
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveClauseId(clause.id)}
                                className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[#24344f] bg-[#060911] px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                Remover
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })
              )}
            </ul>

            <form
              onSubmit={handleAddClause}
              className="border-t border-[#1c2940] bg-[#080e1a] p-4 flex gap-2"
            >
              <input
                type="text"
                value={newClauseText}
                onChange={(e) => setNewClauseText(e.target.value)}
                aria-label="Nova cláusula fixa"
                placeholder="Adicionar cláusula..."
                className="flex-1 min-h-9 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={!newClauseText.trim()}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Saved prompts library */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-base font-semibold text-white">Prompts salvos</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Guarde prompts por cena para editar, copiar ou remover quando precisar.
            </p>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {value.savedPrompts.length}
          </span>
        </div>

        {value.savedPrompts.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-400">
            Nenhum prompt salvo ainda. Use “Adicionar à lista” acima para guardar o prompt atual.
          </div>
        ) : (
          <ul className="divide-y divide-[#152136]" role="list">
            {value.savedPrompts.map((item) => {
              const isEditing = editingSavedId === item.id;
              return (
                <li key={item.id} className="p-5 sm:px-6 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editingSavedTitle}
                        onChange={(e) => setEditingSavedTitle(e.target.value)}
                        className="w-full min-h-10 rounded-lg border border-sky-400/50 bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400"
                      />
                      <textarea
                        rows={6}
                        value={editingSavedContent}
                        onChange={(e) => setEditingSavedContent(e.target.value)}
                        className="w-full rounded-lg border border-sky-400/50 bg-[#060911] p-3 font-mono text-xs text-slate-100 focus:border-sky-400 resize-y"
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditSaved(item.id)}
                          disabled={!editingSavedTitle.trim() || !editingSavedContent.trim()}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSavedId(null)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white">{item.titulo}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {item.plataforma} · {item.duracao}
                            {item.updatedAt ? ` · ${item.updatedAt}` : ''}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copySaved(item)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
                          >
                            {copiedSavedId === item.id ? (
                              <>
                                <Check className="h-3 w-3" aria-hidden="true" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                Copiar
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditSaved(item)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Editar
                          </button>
                          {confirmRemoveSavedId === item.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => removeSaved(item.id)}
                                className="min-h-8 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveSavedId(null)}
                                className="min-h-8 rounded-lg border border-[#24344f] px-2.5 py-1 text-xs text-slate-300"
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveSavedId(item.id)}
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Remover
                            </button>
                          )}
                        </div>
                      </div>
                      <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#152136] bg-[#060911] p-3.5 font-mono text-xs leading-relaxed text-slate-300 max-h-40 overflow-y-auto">
                        {item.content}
                      </pre>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
