import { FormEvent, useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { CommentTaskItem, PermanentRuleItem } from '../types';
import { createId } from '../utils/text';

interface RulesCommentsProps {
  rules: PermanentRuleItem[];
  tasks: CommentTaskItem[];
  onRulesChange: (next: PermanentRuleItem[]) => void;
  onTasksChange: (next: CommentTaskItem[]) => void;
}

const PLATFORM_OPTIONS = ['YouTube / Instagram', 'YouTube', 'Instagram', 'TikTok'];

export function RulesComments({
  rules,
  tasks,
  onRulesChange,
  onTasksChange,
}: RulesCommentsProps) {
  // Permanent rules inline edit / add state
  const [newRuleText, setNewRuleText] = useState('');
  const [ruleError, setRuleError] = useState('');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editingRuleText, setEditingRuleText] = useState('');
  const [confirmRemoveRuleId, setConfirmRemoveRuleId] = useState<string | null>(null);

  // Comment 8h tasks inline edit / add state
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [newTaskPlatform, setNewTaskPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [taskError, setTaskError] = useState('');

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskLabel, setEditingTaskLabel] = useState('');
  const [editingTaskPlatform, setEditingTaskPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [editingTaskNotes, setEditingTaskNotes] = useState('');
  const [confirmRemoveTaskId, setConfirmRemoveTaskId] = useState<string | null>(null);

  // Rules handlers
  function handleAddRule(e: FormEvent) {
    e.preventDefault();
    const clean = newRuleText.trim();
    if (!clean) {
      setRuleError('Digite o texto da regra antes de adicionar.');
      return;
    }
    onRulesChange([...rules, { id: createId('rule'), text: clean }]);
    setNewRuleText('');
    setRuleError('');
  }

  function startEditRule(rule: PermanentRuleItem) {
    setEditingRuleId(rule.id);
    setEditingRuleText(rule.text);
    setConfirmRemoveRuleId(null);
  }

  function cancelEditRule() {
    setEditingRuleId(null);
    setEditingRuleText('');
  }

  function saveEditRule(id: string) {
    const clean = editingRuleText.trim();
    if (!clean) return;
    onRulesChange(rules.map((r) => (r.id === id ? { ...r, text: clean } : r)));
    cancelEditRule();
  }

  function removeRule(id: string) {
    onRulesChange(rules.filter((r) => r.id !== id));
    if (editingRuleId === id) cancelEditRule();
    setConfirmRemoveRuleId(null);
  }

  // Comment tasks handlers
  const doneCount = tasks.filter((t) => t.checked).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  function toggleTask(id: string) {
    onTasksChange(tasks.map((t) => (t.id === id ? { ...t, checked: !t.checked } : t)));
  }

  function resetTaskChecks() {
    onTasksChange(tasks.map((t) => ({ ...t, checked: false })));
  }

  function handleAddTask(e: FormEvent) {
    e.preventDefault();
    const clean = newTaskLabel.trim();
    if (!clean) {
      setTaskError('Descreva a tarefa antes de adicionar.');
      return;
    }
    onTasksChange([
      ...tasks,
      {
        id: createId('ctask'),
        label: clean,
        platform: newTaskPlatform,
        checked: false,
        notes: newTaskNotes.trim(),
      },
    ]);
    setNewTaskLabel('');
    setNewTaskNotes('');
    setTaskError('');
  }

  function startEditTask(task: CommentTaskItem) {
    setEditingTaskId(task.id);
    setEditingTaskLabel(task.label);
    setEditingTaskPlatform(task.platform);
    setEditingTaskNotes(task.notes || '');
    setConfirmRemoveTaskId(null);
  }

  function cancelEditTask() {
    setEditingTaskId(null);
    setEditingTaskLabel('');
    setEditingTaskPlatform(PLATFORM_OPTIONS[0]);
    setEditingTaskNotes('');
  }

  function saveEditTask(id: string) {
    const clean = editingTaskLabel.trim();
    if (!clean) return;
    onTasksChange(
      tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              label: clean,
              platform: editingTaskPlatform,
              notes: editingTaskNotes.trim(),
            }
          : t
      )
    );
    cancelEditTask();
  }

  function removeTask(id: string) {
    onTasksChange(tasks.filter((t) => t.id !== id));
    if (editingTaskId === id) cancelEditTask();
    setConfirmRemoveTaskId(null);
  }

  return (
    <div className="space-y-6">
      {/* Permanent Rules CRUD */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-white">Regras permanentes</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Edite, adicione ou remova regras do fluxo de produção. Tudo é salvo automaticamente no navegador.
            </p>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {rules.length} {rules.length === 1 ? 'regra' : 'regras'}
          </span>
        </div>

        <ul className="divide-y divide-[#152136]" role="list">
          {rules.length === 0 ? (
            <li className="px-6 py-8 text-center text-sm text-slate-400">
              Nenhuma regra cadastrada nesta lista.
            </li>
          ) : (
            rules.map((rule, index) => {
              const isEditing = editingRuleId === rule.id;
              return (
                <li key={rule.id} className="px-5 py-4 sm:px-6 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <label htmlFor={`edit-rule-${rule.id}`} className="sr-only">
                        Editar regra {index + 1}
                      </label>
                      <textarea
                        id={`edit-rule-${rule.id}`}
                        rows={2}
                        value={editingRuleText}
                        onChange={(e) => setEditingRuleText(e.target.value)}
                        className="w-full rounded-lg border border-sky-400/50 bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 focus:border-sky-400 resize-y"
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditRule(rule.id)}
                          disabled={!editingRuleText.trim()}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditRule}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span className="font-mono text-xs text-sky-400 tabular-nums mt-0.5 shrink-0">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <p className="text-sm leading-relaxed text-slate-100 break-words">
                          {rule.text}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditRule(rule)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>

                        {confirmRemoveRuleId === rule.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => removeRule(rule.id)}
                              className="min-h-9 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveRuleId(null)}
                              className="min-h-9 rounded-lg border border-[#24344f] px-3 py-1.5 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveRuleId(rule.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
          onSubmit={handleAddRule}
          className="border-t border-[#1c2940] bg-[#080e1a] p-5 sm:px-6 space-y-3"
        >
          <label htmlFor="new-rule-text" className="block text-xs font-medium text-slate-300">
            Nova regra permanente
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="new-rule-text"
              type="text"
              value={newRuleText}
              onChange={(e) => {
                setNewRuleText(e.target.value);
                setRuleError('');
              }}
              placeholder="Ex.: Conferir legendas em português e inglês antes de agendar..."
              className="flex-1 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              Adicionar
            </button>
          </div>
          {ruleError && (
            <p className="text-xs text-rose-400" role="alert">
              {ruleError}
            </p>
          )}
        </form>
      </section>

      {/* 8-hour comment tasks checklist CRUD */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-[#1c2940] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Tarefas de comentários (a cada 8 horas)
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Rotina operacional para YouTube e Instagram. Marque ao concluir o ciclo ou personalize as tarefas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <span className="font-mono text-xs text-sky-300 tabular-nums">
                {doneCount}/{tasks.length} ({pct}%)
              </span>
              <button
                type="button"
                onClick={resetTaskChecks}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                Reiniciar ciclo
              </button>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Progresso das tarefas de comentários"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-[#131d31]"
          >
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-200 ${
                tasks.length > 0 && doneCount === tasks.length ? 'bg-emerald-500' : 'lightning-bar'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <ul className="divide-y divide-[#152136]" role="list">
          {tasks.length === 0 ? (
            <li className="px-6 py-8 text-center text-sm text-slate-400">
              Nenhuma tarefa cadastrada. Adicione a primeira abaixo.
            </li>
          ) : (
            tasks.map((task) => {
              const isEditing = editingTaskId === task.id;
              const checkId = `ctask-${task.id}`;
              return (
                <li
                  key={task.id}
                  className={`px-5 py-4 sm:px-6 transition-colors ${
                    task.checked && !isEditing ? 'bg-sky-500/[0.04]' : ''
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2 space-y-1">
                          <label htmlFor={`edit-ctask-label-${task.id}`} className="text-xs text-slate-400">
                            Tarefa
                          </label>
                          <input
                            id={`edit-ctask-label-${task.id}`}
                            type="text"
                            value={editingTaskLabel}
                            onChange={(e) => setEditingTaskLabel(e.target.value)}
                            className="w-full min-h-10 rounded-lg border border-sky-400/50 bg-[#060911] px-3 py-2 text-sm text-slate-100 focus:border-sky-400"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor={`edit-ctask-plat-${task.id}`} className="text-xs text-slate-400">
                            Plataforma
                          </label>
                          <select
                            id={`edit-ctask-plat-${task.id}`}
                            value={editingTaskPlatform}
                            onChange={(e) => setEditingTaskPlatform(e.target.value)}
                            className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 focus:border-sky-400"
                          >
                            {PLATFORM_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`edit-ctask-notes-${task.id}`} className="text-xs text-slate-400">
                          Observação (opcional)
                        </label>
                        <input
                          id={`edit-ctask-notes-${task.id}`}
                          type="text"
                          value={editingTaskNotes}
                          onChange={(e) => setEditingTaskNotes(e.target.value)}
                          placeholder="Ex.: Mostrar ao responsável antes de responder"
                          className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditTask(task.id)}
                          disabled={!editingTaskLabel.trim()}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditTask}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <label
                        htmlFor={checkId}
                        className="flex items-start gap-3.5 cursor-pointer flex-1 min-w-0 select-none"
                      >
                        <input
                          id={checkId}
                          type="checkbox"
                          checked={task.checked}
                          onChange={() => toggleTask(task.id)}
                          className="sr-only peer"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400 ${
                            task.checked
                              ? 'border-sky-400 bg-sky-500 text-slate-950'
                              : 'border-[#33486b] bg-[#060911] text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm leading-snug ${
                              task.checked
                                ? 'text-slate-400 line-through decoration-slate-500/70'
                                : 'text-slate-100'
                            }`}
                          >
                            {task.label}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                            <span>{task.platform}</span>
                            {task.notes && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-slate-500">{task.notes}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </label>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 lg:pl-0">
                        <button
                          type="button"
                          onClick={() => startEditTask(task)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>

                        {confirmRemoveTaskId === task.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => removeTask(task.id)}
                              className="min-h-9 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveTaskId(null)}
                              className="min-h-9 rounded-lg border border-[#24344f] px-3 py-1.5 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveTaskId(task.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
          onSubmit={handleAddTask}
          className="border-t border-[#1c2940] bg-[#080e1a] p-5 sm:px-6 space-y-3"
        >
          <div className="text-xs font-medium text-slate-300">Adicionar tarefa de comentários</div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={newTaskLabel}
              onChange={(e) => {
                setNewTaskLabel(e.target.value);
                setTaskError('');
              }}
              aria-label="Descrição da nova tarefa"
              placeholder="Ex.: Fixar comentário com pergunta do vídeo"
              className="md:col-span-5 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
            <select
              value={newTaskPlatform}
              onChange={(e) => setNewTaskPlatform(e.target.value)}
              aria-label="Plataforma da nova tarefa"
              className="md:col-span-3 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 focus:border-sky-400"
            >
              {PLATFORM_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newTaskNotes}
              onChange={(e) => setNewTaskNotes(e.target.value)}
              aria-label="Observação da nova tarefa"
              placeholder="Obs. opcional"
              className="md:col-span-2 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              Adicionar
            </button>
          </div>
          {taskError && (
            <p className="text-xs text-rose-400" role="alert">
              {taskError}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
