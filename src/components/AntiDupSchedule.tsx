import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ScheduleItem, ScheduleStatus } from '../types';
import { compareSimilarity, createId, formatDateBR, getTodayISO } from '../utils/text';

interface AntiDupScheduleProps {
  items: ScheduleItem[];
  onChange: (next: ScheduleItem[]) => void;
}

const PLATFORMS = ['YouTube Shorts', 'TikTok', 'Instagram Reels', 'Kwai', 'Múltiplas'];
const STATUS_OPTIONS: ScheduleStatus[] = [
  'Planejado',
  'Em roteiro',
  'Em produção',
  'Pronto',
  'Publicado',
];

interface DuplicateMatch {
  item: ScheduleItem;
  field: 'tema' | 'título' | 'tema e título';
  kind: 'exact' | 'similar';
  score: number;
}

export function AntiDupSchedule({ items, onChange }: AntiDupScheduleProps) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [data, setData] = useState(getTodayISO());
  const [tema, setTema] = useState('');
  const [titulo, setTitulo] = useState('');
  const [plataforma, setPlataforma] = useState(PLATFORMS[0]);
  const [status, setStatus] = useState<ScheduleStatus>('Planejado');
  const [formError, setFormError] = useState('');
  const [confirmSaveWithWarning, setConfirmSaveWithWarning] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const duplicateMatches = useMemo<DuplicateMatch[]>(() => {
    if (!tema.trim() && !titulo.trim()) return [];
    const results: DuplicateMatch[] = [];

    for (const existing of items) {
      if (editingId && existing.id === editingId) continue;

      const temaCmp = tema.trim() ? compareSimilarity(tema, existing.tema) : { score: 0, kind: 'none' as const };
      const tituloCmp = titulo.trim() ? compareSimilarity(titulo, existing.titulo) : { score: 0, kind: 'none' as const };

      if (temaCmp.kind !== 'none' || tituloCmp.kind !== 'none') {
        const field =
          temaCmp.kind !== 'none' && tituloCmp.kind !== 'none'
            ? 'tema e título'
            : temaCmp.kind !== 'none'
            ? 'tema'
            : 'título';
        const kind = temaCmp.kind === 'exact' || tituloCmp.kind === 'exact' ? 'exact' : 'similar';
        const score = Math.max(temaCmp.score, tituloCmp.score);
        results.push({ item: existing, field, kind, score });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }, [items, tema, titulo, editingId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...items].sort((a, b) => b.data.localeCompare(a.data));
    if (!q) return sorted;
    return sorted.filter(
      (item) =>
        item.tema.toLowerCase().includes(q) ||
        item.titulo.toLowerCase().includes(q) ||
        item.plataforma.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        item.data.includes(q)
    );
  }, [items, search]);

  function resetForm() {
    setEditingId(null);
    setData(getTodayISO());
    setTema('');
    setTitulo('');
    setPlataforma(PLATFORMS[0]);
    setStatus('Planejado');
    setFormError('');
    setConfirmSaveWithWarning(false);
  }

  function persistItem() {
    const entry: ScheduleItem = {
      id: editingId ?? createId('sch'),
      data: data || getTodayISO(),
      tema: tema.trim(),
      titulo: titulo.trim(),
      plataforma,
      status,
    };
    if (editingId) {
      onChange(items.map((item) => (item.id === editingId ? entry : item)));
    } else {
      onChange([entry, ...items]);
    }
    resetForm();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tema.trim() || !titulo.trim()) {
      setFormError('Preencha o tema e o título do vídeo.');
      return;
    }
    setFormError('');

    if (duplicateMatches.length > 0 && !confirmSaveWithWarning) {
      setConfirmSaveWithWarning(true);
      return;
    }

    persistItem();
  }

  function handleEdit(item: ScheduleItem) {
    setEditingId(item.id);
    setData(item.data);
    setTema(item.tema);
    setTitulo(item.titulo);
    setPlataforma(item.plataforma);
    setStatus(item.status);
    setFormError('');
    setConfirmSaveWithWarning(false);
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            {editingId ? 'Editar item da agenda' : 'Agendar novo vídeo'}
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="sch-data" className="block text-sm font-medium text-slate-200">
              Data
            </label>
            <input
              id="sch-data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sch-plataforma" className="block text-sm font-medium text-slate-200">
              Plataforma
            </label>
            <select
              id="sch-plataforma"
              value={plataforma}
              onChange={(e) => setPlataforma(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sch-status" className="block text-sm font-medium text-slate-200">
              Status
            </label>
            <select
              id="sch-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ScheduleStatus)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="sch-tema" className="block text-sm font-medium text-slate-200">
              Tema
            </label>
            <input
              id="sch-tema"
              type="text"
              value={tema}
              onChange={(e) => {
                setTema(e.target.value);
                setConfirmSaveWithWarning(false);
              }}
              placeholder="Ex.: Nikola Tesla e a transmissão sem fio"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sch-titulo" className="block text-sm font-medium text-slate-200">
              Título
            </label>
            <input
              id="sch-titulo"
              type="text"
              value={titulo}
              onChange={(e) => {
                setTitulo(e.target.value);
                setConfirmSaveWithWarning(false);
              }}
              placeholder="Ex.: O plano de energia grátis de Tesla"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>
        </div>

        {/* Real-time anti-duplication alert */}
        {duplicateMatches.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 space-y-2.5"
          >
            <div className="flex items-start gap-2.5 text-sm font-medium text-amber-200">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Alerta anti-duplicação: encontramos {duplicateMatches.length}{' '}
                {duplicateMatches.length === 1 ? 'item igual ou muito parecido' : 'itens iguais ou muito parecidos'}{' '}
                na agenda (comparação sem acentos e caixa).
              </span>
            </div>
            <ul className="space-y-1.5 pl-6 text-xs text-amber-100/90">
              {duplicateMatches.slice(0, 4).map((match) => (
                <li key={match.item.id}>
                  <span className="font-semibold text-amber-300">
                    {match.kind === 'exact' ? 'Idêntico' : `Parecido (${Math.round(match.score * 100)}%)`}
                  </span>{' '}
                  em {match.field} · {formatDateBR(match.item.data)} · Tema: “{match.item.tema}” · Título: “
                  {match.item.titulo}”
                </li>
              ))}
            </ul>
            {confirmSaveWithWarning && (
              <p className="pl-6 text-xs text-amber-200 font-medium">
                Revise acima. Se realmente quiser salvar mesmo com alerta, clique em “Salvar mesmo assim”.
              </p>
            )}
          </div>
        )}

        {formError && (
          <p className="text-sm text-rose-400" role="alert">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {confirmSaveWithWarning && (
            <button
              type="button"
              onClick={() => setConfirmSaveWithWarning(false)}
              className="min-h-11 rounded-lg border border-[#24344f] px-4 py-2 text-sm text-slate-300 hover:text-white"
            >
              Revisar
            </button>
          )}
          <button
            type="submit"
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              confirmSaveWithWarning
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            {confirmSaveWithWarning
              ? 'Salvar mesmo assim'
              : editingId
              ? 'Salvar'
              : 'Adicionar'}
          </button>
        </div>
      </form>

      {/* Schedule table/list */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-white">Pautas cadastradas</h3>
            <span className="text-xs text-slate-400 tabular-nums">({items.length})</span>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar agenda..."
              aria-label="Filtrar itens da agenda"
              className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] pl-9 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-300">
              {items.length === 0
                ? 'Sua agenda anti-duplicação está vazia.'
                : 'Nenhum item encontrado com esse filtro.'}
            </p>
            <p className="text-xs text-slate-500">
              {items.length === 0
                ? 'Adicione temas e títulos para evitar repetição em novos vídeos.'
                : 'Ajuste o termo de busca para visualizar outras pautas.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#152136] text-xs font-medium text-slate-400">
                  <th className="py-3 pl-5 pr-3 sm:pl-6 whitespace-nowrap">Data</th>
                  <th className="py-3 px-3">Tema</th>
                  <th className="py-3 px-3">Título</th>
                  <th className="py-3 px-3 whitespace-nowrap">Plataforma</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152136]">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-[#101829]/70">
                    <td className="py-3.5 pl-5 pr-3 sm:pl-6 font-mono text-xs text-slate-300 whitespace-nowrap tabular-nums">
                      {formatDateBR(item.data)}
                    </td>
                    <td className="py-3.5 px-3 text-slate-200 max-w-[220px]">{item.tema}</td>
                    <td className="py-3.5 px-3 font-medium text-white max-w-[260px]">{item.titulo}</td>
                    <td className="py-3.5 px-3 text-xs text-slate-300 whitespace-nowrap">
                      {item.plataforma}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-sky-300 whitespace-nowrap">
                      {item.status}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="min-h-9 rounded-lg bg-rose-500 px-2.5 text-xs font-semibold text-white hover:bg-rose-400 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-9 rounded-lg border border-[#24344f] px-2.5 text-xs text-slate-300 hover:text-white whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#24344f] bg-[#060911] px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remover
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
