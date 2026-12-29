import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { RssLinkItem, SourceFactItem, SourceStatus } from '../types';
import { createId, formatDateBR, getTodayISO, isValidSafeUrl, sanitizeUrl } from '../utils/text';
import { YouTubeOembedCard } from './YouTubeOembedCard';
import { RssLinksSection } from './RssLinksSection';

interface SourcesFactsProps {
  items: SourceFactItem[];
  onChange: (next: SourceFactItem[]) => void;
  rssLinks: RssLinkItem[];
  onRssLinksChange: (next: RssLinkItem[]) => void;
}

export function SourcesFacts({
  items,
  onChange,
  rssLinks,
  onRssLinksChange,
}: SourcesFactsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | SourceStatus>('todos');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [fato, setFato] = useState('');
  const [fonte, setFonte] = useState('');
  const [url, setUrl] = useState('');
  const [data, setData] = useState(getTodayISO());
  const [status, setStatus] = useState<SourceStatus>('pendente');
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const conferidos = items.filter((i) => i.status === 'conferido').length;
    return { total: items.length, conferidos, pendentes: items.length - conferidos };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.fato.toLowerCase().includes(q) ||
        item.fonte.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.data.includes(q)
      );
    });
  }, [items, search, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setFato('');
    setFonte('');
    setUrl('');
    setData(getTodayISO());
    setStatus('pendente');
    setFormError('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fato.trim()) {
      setFormError('Descreva o fato antes de salvar.');
      return;
    }
    if (!fonte.trim()) {
      setFormError('Informe o nome da fonte.');
      return;
    }
    const cleanUrl = url.trim();
    if (cleanUrl && !isValidSafeUrl(cleanUrl)) {
      setFormError('Informe uma URL válida (ex.: https://exemplo.com/artigo).');
      return;
    }

    const entry: SourceFactItem = {
      id: editingId ?? createId('src'),
      fato: fato.trim(),
      fonte: fonte.trim(),
      url: cleanUrl ? sanitizeUrl(cleanUrl) : '',
      data: data || getTodayISO(),
      status,
    };

    if (editingId) {
      onChange(items.map((item) => (item.id === editingId ? entry : item)));
    } else {
      onChange([entry, ...items]);
    }
    resetForm();
  }

  function handleEdit(item: SourceFactItem) {
    setEditingId(item.id);
    setFato(item.fato);
    setFonte(item.fonte);
    setUrl(item.url);
    setData(item.data);
    setStatus(item.status);
    setFormError('');
  }

  function toggleStatus(id: string) {
    onChange(
      items.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'conferido' ? 'pendente' : 'conferido' }
          : item
      )
    );
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
  }

  function handleSaveFromYouTube(entry: SourceFactItem) {
    onChange([entry, ...items]);
  }

  return (
    <div className="space-y-6">
      {/* Free public YouTube oEmbed lookup */}
      <YouTubeOembedCard onSaveAsSource={handleSaveFromYouTube} />

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            {editingId ? 'Editar fonte e fato' : 'Adicionar fonte e fato'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#24344f] px-3 py-1 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancelar
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="src-fato" className="block text-sm font-medium text-slate-200">
            Fato
          </label>
          <textarea
            id="src-fato"
            rows={2}
            value={fato}
            onChange={(e) => setFato(e.target.value)}
            placeholder="Ex.: Marie Curie foi a primeira pessoa a ganhar dois prêmios Nobel em áreas científicas distintas."
            className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="src-fonte" className="block text-sm font-medium text-slate-200">
              Fonte
            </label>
            <input
              id="src-fonte"
              type="text"
              value={fonte}
              onChange={(e) => setFonte(e.target.value)}
              placeholder="Ex.: NobelPrize.org"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="src-url" className="block text-sm font-medium text-slate-200">
              URL (opcional)
            </label>
            <input
              id="src-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="src-data" className="block text-sm font-medium text-slate-200">
              Data
            </label>
            <input
              id="src-data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="src-status" className="block text-sm font-medium text-slate-200">
              Status
            </label>
            <select
              id="src-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SourceStatus)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400"
            >
              <option value="pendente">Pendente</option>
              <option value="conferido">Conferido</option>
            </select>
          </div>
        </div>

        {formError && (
          <p className="text-sm text-rose-400" role="alert">
            {formError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white whitespace-nowrap"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            {editingId ? 'Salvar' : 'Adicionar'}
          </button>
        </div>
      </form>

      {/* Search + filter + list */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar fato, fonte, URL ou data..."
              aria-label="Buscar fontes e fatos"
              className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] pl-9 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-[#1c2940] bg-[#060911] p-1">
              {(['todos', 'pendente', 'conferido'] as const).map((tab) => {
                const label =
                  tab === 'todos'
                    ? `Todos (${counts.total})`
                    : tab === 'pendente'
                    ? `Pendentes (${counts.pendentes})`
                    : `Conferidos (${counts.conferidos})`;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                      statusFilter === tab
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-300">
              {items.length === 0
                ? 'Nenhuma fonte ou fato cadastrado ainda.'
                : 'Nenhum registro encontrado para essa busca ou filtro.'}
            </p>
            <p className="text-xs text-slate-500">
              {items.length === 0
                ? 'Use o formulário acima para registrar fontes verificáveis do seu vídeo.'
                : 'Tente limpar a busca ou mudar o filtro de status.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#152136]" role="list">
            {filteredItems.map((item) => (
              <li
                key={item.id}
                className="px-5 py-4 sm:px-6 transition-colors hover:bg-[#101829]/70"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <p className="text-sm leading-relaxed text-slate-100">{item.fato}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-medium text-slate-300">{item.fonte}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="tabular-nums">{formatDateBR(item.data)}</span>
                      {item.url && isValidSafeUrl(item.url) && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <a
                            href={sanitizeUrl(item.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 underline-offset-2 hover:underline break-all"
                          >
                            Abrir fonte
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(item.id)}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        item.status === 'conferido'
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          : 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                      }`}
                    >
                      {item.status === 'conferido' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Conferido
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Pendente
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="min-h-9 rounded-lg bg-rose-500 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-9 rounded-lg border border-[#24344f] px-3 py-1 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#060911] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Public editable RSS news links */}
      <RssLinksSection items={rssLinks} onChange={onRssLinksChange} />
    </div>
  );
}
