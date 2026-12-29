import { FormEvent, useState } from 'react';
import { AlertTriangle, Check, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { ChecklistState } from '../types';
import { createDefaultChecklistItems } from '../utils/storage';

interface ChecklistQCProps {
  value: ChecklistState;
  onChange: (next: ChecklistState) => void;
}

export function ChecklistQC({ value, onChange }: ChecklistQCProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);

  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemError, setNewItemError] = useState('');

  const completedCount = value.items.filter((item) => item.checked).length;
  const totalCount = value.items.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isComplete = totalCount > 0 && completedCount === totalCount;

  function toggleItem(id: number) {
    const nextItems = value.items.map((item) =>
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    onChange({ ...value, items: nextItems });
  }

  function startEdit(id: number, label: string) {
    setEditingId(id);
    setEditingLabel(label);
    setConfirmRemoveId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingLabel('');
  }

  function saveEdit(id: string | number) {
    const clean = editingLabel.trim();
    if (!clean) return;
    onChange({
      ...value,
      items: value.items.map((item) => (item.id === id ? { ...item, label: clean } : item)),
    });
    cancelEdit();
  }

  function removeItem(id: number) {
    onChange({
      ...value,
      items: value.items.filter((item) => item.id !== id),
    });
    if (editingId === id) cancelEdit();
    setConfirmRemoveId(null);
  }

  function handleAddItem(e: FormEvent) {
    e.preventDefault();
    const clean = newItemLabel.trim();
    if (!clean) {
      setNewItemError('Digite o texto do item antes de adicionar.');
      return;
    }
    const maxId = value.items.reduce((acc, item) => Math.max(acc, item.id), 0);
    onChange({
      ...value,
      items: [...value.items, { id: maxId + 1, label: clean, checked: false }],
    });
    setNewItemLabel('');
    setNewItemError('');
  }

  function handleReset() {
    onChange({
      projectName: '',
      notes: '',
      items: createDefaultChecklistItems(),
    });
    setConfirmReset(false);
    cancelEdit();
  }

  function handleResetChecksOnly() {
    onChange({
      ...value,
      items: value.items.map((item) => ({ ...item, checked: false })),
    });
    setConfirmReset(false);
  }

  return (
    <div className="space-y-6">
      {/* Top project and progress bar strip */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7 space-y-2">
            <label
              htmlFor="qc-project-name"
              className="block text-sm font-medium text-slate-200"
            >
              Vídeo ou projeto atual
            </label>
            <input
              id="qc-project-name"
              type="text"
              value={value.projectName}
              onChange={(e) => onChange({ ...value, projectName: e.target.value })}
              placeholder="Ex.: Tesla — A bobina que desafiou a época"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400"
            />
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-300 tabular-nums">
              <span className="text-2xl font-semibold text-white">{completedCount}</span>
              <span className="text-slate-400"> / {totalCount} itens</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
              <span className={isComplete ? 'text-emerald-400 font-medium' : 'text-sky-400 font-medium'}>
                {progressPercent}% {isComplete ? 'Aprovado' : 'em revisão'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmReset((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#24344f] bg-[#101829] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Reiniciar
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-label="Progresso do Checklist QC"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full overflow-hidden rounded-full bg-[#131d31]"
          >
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-200 ${
                isComplete ? 'bg-emerald-500' : 'lightning-bar'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              {totalCount === 0
                ? 'Adicione itens ao checklist abaixo.'
                : isComplete
                ? `Todos os ${totalCount} pontos de verificação foram conferidos.`
                : `Faltam ${totalCount - completedCount} ${
                    totalCount - completedCount === 1 ? 'item' : 'itens'
                  } para liberar o envio ao Muse.`}
            </span>
            <span className="font-mono text-slate-400 tabular-nums">
              Voz ref.: HTLfc2aVrtY
            </span>
          </div>
        </div>

        {confirmReset && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm">
            <div className="flex items-start gap-2.5 text-amber-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
              <span>Deseja apenas desmarcar os itens atuais ou restaurar os 10 itens padrão e limpar o projeto?</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetChecksOnly}
                className="min-h-9 rounded-md border border-amber-400/40 bg-[#0b1120] px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/20 whitespace-nowrap"
              >
                Só desmarcar itens
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-9 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
              >
                Restaurar padrão
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-9 rounded-md px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Editable QC items */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-white">
            Itens obrigatórios de controle de qualidade
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {totalCount} {totalCount === 1 ? 'verificação' : 'verificações'}
          </span>
        </div>

        <ul className="divide-y divide-[#152136]" role="list">
          {value.items.length === 0 ? (
            <li className="px-6 py-8 text-center text-sm text-slate-400">
              Nenhum item no checklist. Adicione abaixo ou clique em Reiniciar → Restaurar padrão.
            </li>
          ) : (
            value.items.map((item, idx) => {
              const inputId = `qc-item-${item.id}`;
              const isEditing = editingId === item.id;
              return (
                <li
                  key={item.id}
                  className={`transition-colors ${
                    item.checked && !isEditing ? 'bg-sky-500/[0.05]' : ''
                  }`}
                >
                  {isEditing ? (
                    <div className="px-5 py-3.5 sm:px-6 space-y-3">
                      <label htmlFor={`edit-qc-${item.id}`} className="sr-only">
                        Editar item {idx + 1}
                      </label>
                      <input
                        id={`edit-qc-${item.id}`}
                        type="text"
                        value={editingLabel}
                        onChange={(e) => setEditingLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEdit(item.id);
                          } else if (e.key === 'Escape') {
                            cancelEdit();
                          }
                        }}
                        className="w-full min-h-10 rounded-lg border border-sky-400/50 bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400"
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          disabled={!editingLabel.trim()}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-5 py-3.5 sm:px-6 hover:bg-[#101829]/70">
                      <label
                        htmlFor={inputId}
                        className="flex min-h-9 cursor-pointer items-center gap-3.5 flex-1 min-w-0 select-none"
                      >
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => toggleItem(item.id)}
                          className="sr-only peer"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#0b1120] ${
                            item.checked
                              ? 'border-sky-400 bg-sky-500 text-slate-950'
                              : 'border-[#33486b] bg-[#060911] text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[2.75]" />
                        </span>

                        <span className="font-mono text-xs text-slate-500 tabular-nums w-6 shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>

                        <span
                          className={`flex-1 text-sm leading-snug break-words transition-colors ${
                            item.checked
                              ? 'text-slate-300 line-through decoration-slate-500/70'
                              : 'text-slate-100'
                          }`}
                        >
                          {item.label}
                        </span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2 pl-9 md:pl-0 shrink-0">
                        <span
                          className={`text-xs font-medium whitespace-nowrap mr-1 ${
                            item.checked ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {item.checked ? 'Conferido' : 'Pendente'}
                        </span>

                        <button
                          type="button"
                          onClick={() => startEdit(item.id, item.label)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Editar
                        </button>

                        {confirmRemoveId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="min-h-8 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              className="min-h-8 rounded-lg border border-[#24344f] px-2.5 py-1 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(item.id)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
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

        {/* Add new QC item */}
        <form
          onSubmit={handleAddItem}
          className="border-t border-[#1c2940] bg-[#080e1a] p-5 sm:px-6 space-y-2.5"
        >
          <label htmlFor="new-qc-item" className="block text-xs font-medium text-slate-300">
            Adicionar novo item ao Checklist QC
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="new-qc-item"
              type="text"
              value={newItemLabel}
              onChange={(e) => {
                setNewItemLabel(e.target.value);
                setNewItemError('');
              }}
              placeholder="Ex.: Verificar volume da trilha de fundo (-18 dB)"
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
          {newItemError && (
            <p className="text-xs text-rose-400" role="alert">
              {newItemError}
            </p>
          )}
        </form>
      </section>

      {/* Notes field */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-2.5">
        <label htmlFor="qc-notes" className="block text-sm font-medium text-slate-200">
          Observações de produção
        </label>
        <textarea
          id="qc-notes"
          rows={4}
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
          placeholder="Registre ajustes de áudio, créditos pendentes, observações sobre a capa ou pontos para o Muse revisar..."
          className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400 resize-y"
        />
      </section>
    </div>
  );
}
