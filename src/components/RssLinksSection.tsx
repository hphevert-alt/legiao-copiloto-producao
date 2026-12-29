import { FormEvent, useState } from 'react';
import { ExternalLink, Pencil, Plus, Rss, Save, Trash2, X } from 'lucide-react';
import { RssLinkItem } from '../types';
import { createId, isValidSafeUrl, sanitizeUrl } from '../utils/text';

interface RssLinksSectionProps {
  items: RssLinkItem[];
  onChange: (next: RssLinkItem[]) => void;
}

export function RssLinksSection({ items, onChange }: RssLinksSectionProps) {
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [addError, setAddError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editError, setEditError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      setAddError('Informe o nome do feed RSS.');
      return;
    }
    if (!isValidSafeUrl(newUrl)) {
      setAddError('Informe uma URL válida (ex.: https://g1.globo.com/rss/g1/).');
      return;
    }
    onChange([
      ...items,
      {
        id: createId('rss'),
        nome: newName.trim(),
        url: sanitizeUrl(newUrl),
        categoria: newCategory.trim(),
      },
    ]);
    setNewName('');
    setNewUrl('');
    setNewCategory('');
    setAddError('');
  }

  function startEdit(item: RssLinkItem) {
    setEditingId(item.id);
    setEditName(item.nome);
    setEditUrl(item.url);
    setEditCategory(item.categoria || '');
    setEditError('');
    setConfirmRemoveId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName('');
    setEditUrl('');
    setEditCategory('');
    setEditError('');
  }

  function saveEdit(id: string) {
    if (!editName.trim()) {
      setEditError('Informe o nome do feed.');
      return;
    }
    if (!isValidSafeUrl(editUrl)) {
      setEditError('Informe uma URL válida.');
      return;
    }
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              nome: editName.trim(),
              url: sanitizeUrl(editUrl),
              categoria: editCategory.trim(),
            }
          : item
      )
    );
    cancelEdit();
  }

  function removeItem(id: string) {
    onChange(items.filter((item) => item.id !== id));
    if (editingId === id) cancelEdit();
    setConfirmRemoveId(null);
  }

  return (
    <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c2940] px-5 py-4 sm:px-6">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Rss className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">
              Links RSS públicos de notícias
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Atalhos clicáveis gratuitos (abrem em nova aba). Edite, adicione ou remova como as demais fontes.
          </p>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          {items.length} {items.length === 1 ? 'link' : 'links'}
        </span>
      </div>

      <ul className="divide-y divide-[#152136]" role="list">
        {items.length === 0 ? (
          <li className="px-6 py-8 text-center text-sm text-slate-400">
            Nenhum link RSS cadastrado. Adicione abaixo.
          </li>
        ) : (
          items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li key={item.id} className="px-5 py-3.5 sm:px-6 hover:bg-[#101829]/60 transition-colors">
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label htmlFor={`rss-name-${item.id}`} className="text-xs text-slate-400">
                          Nome
                        </label>
                        <input
                          id={`rss-name-${item.id}`}
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full min-h-10 rounded-lg border border-sky-400/50 bg-[#060911] px-3 py-1.5 text-sm text-slate-100 focus:border-sky-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`rss-cat-${item.id}`} className="text-xs text-slate-400">
                          Categoria (opcional)
                        </label>
                        <input
                          id={`rss-cat-${item.id}`}
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-1.5 text-sm text-slate-100 focus:border-sky-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`rss-url-${item.id}`} className="text-xs text-slate-400">
                          URL do RSS
                        </label>
                        <input
                          id={`rss-url-${item.id}`}
                          type="text"
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-1.5 text-sm text-slate-100 focus:border-sky-400"
                        />
                      </div>
                    </div>
                    {editError && (
                      <p className="text-xs text-rose-400" role="alert">
                        {editError}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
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
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {isValidSafeUrl(item.url) ? (
                          <a
                            href={sanitizeUrl(item.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-300 hover:text-sky-200 hover:underline underline-offset-2"
                          >
                            {item.nome}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-sm font-medium text-slate-200">{item.nome}</span>
                        )}
                        {item.categoria && (
                          <>
                            <span aria-hidden="true" className="text-slate-600 text-xs">·</span>
                            <span className="text-xs text-slate-400">{item.categoria}</span>
                          </>
                        )}
                      </div>
                      <div className="font-mono text-xs text-slate-500 truncate">{item.url}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Editar
                      </button>
                      {confirmRemoveId === item.id ? (
                        <>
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
                        </>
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

      <form
        onSubmit={handleAdd}
        className="border-t border-[#1c2940] bg-[#080e1a] p-5 sm:px-6 space-y-3"
      >
        <div className="text-xs font-medium text-slate-300">Adicionar link RSS público</div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setAddError('');
            }}
            aria-label="Nome do feed RSS"
            placeholder="Nome (ex.: CNN Brasil RSS)"
            className="md:col-span-3 min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
          />
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            aria-label="Categoria do feed RSS"
            placeholder="Categoria (opcional)"
            className="md:col-span-2 min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
          />
          <input
            type="text"
            value={newUrl}
            onChange={(e) => {
              setNewUrl(e.target.value);
              setAddError('');
            }}
            aria-label="URL do feed RSS"
            placeholder="https://.../rss"
            className="md:col-span-5 min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
          />
          <button
            type="submit"
            className="md:col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            Adicionar
          </button>
        </div>
        {addError && (
          <p className="text-xs text-rose-400" role="alert">
            {addError}
          </p>
        )}
      </form>
    </section>
  );
}
