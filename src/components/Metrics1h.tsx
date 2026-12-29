import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Trophy, X } from 'lucide-react';
import { MetricItem } from '../types';
import { createId, formatDateBR, getTodayISO } from '../utils/text';
import { Performance7d } from './Performance7d';

interface Metrics1hProps {
  items: MetricItem[];
  onChange: (next: MetricItem[]) => void;
}

export function Metrics1h({ items, onChange }: Metrics1hProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [viewsInput, setViewsInput] = useState('');
  const [data, setData] = useState(getTodayISO());
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const ranked = useMemo(
    () => [...items].sort((a, b) => b.views1h - a.views1h),
    [items]
  );

  const stats = useMemo(() => {
    if (ranked.length === 0) {
      return { max: 0, avg: 0, total: 0, best: null as MetricItem | null };
    }
    const total = ranked.reduce((acc, item) => acc + item.views1h, 0);
    return {
      max: Math.max(...ranked.map((r) => r.views1h), 1),
      avg: total / ranked.length,
      total,
      best: ranked[0],
    };
  }, [ranked]);

  function resetForm() {
    setEditingId(null);
    setTitulo('');
    setViewsInput('');
    setData(getTodayISO());
    setFormError('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = titulo.trim();
    const parsedViews = Number(viewsInput);

    if (!cleanTitle) {
      setFormError('Informe o nome do vídeo.');
      return;
    }
    if (!Number.isFinite(parsedViews) || parsedViews < 0) {
      setFormError('Informe um número válido de visualizações (≥ 0).');
      return;
    }

    const entry: MetricItem = {
      id: editingId ?? createId('met'),
      titulo: cleanTitle,
      views1h: Math.round(parsedViews),
      data: data || undefined,
    };

    if (editingId) {
      onChange(items.map((item) => (item.id === editingId ? entry : item)));
    } else {
      onChange([...items, entry]);
    }
    resetForm();
  }

  function handleEdit(item: MetricItem) {
    setEditingId(item.id);
    setTitulo(item.titulo);
    setViewsInput(String(item.views1h));
    setData(item.data || getTodayISO());
    setFormError('');
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
  }

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Melhor desempenho</span>
            <Trophy className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {stats.best ? `${stats.best.views1h} views` : '—'}
          </div>
          <div className="mt-1 text-xs text-sky-300 truncate">
            {stats.best ? stats.best.titulo : 'Sem registros'}
          </div>
        </div>

        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5">
          <div className="text-xs text-slate-400">Média na primeira hora</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {ranked.length > 0 ? stats.avg.toFixed(1) : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Baseado em {ranked.length} {ranked.length === 1 ? 'vídeo' : 'vídeos'}
          </div>
        </div>

        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5">
          <div className="text-xs text-slate-400">Soma 1h</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">Visualizações acumuladas na 1ª hora</div>
        </div>
      </section>

      {/* Bar chart */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">Comparativo de visualizações (1h)</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Ordenado do maior para o menor desempenho na primeira hora
            </p>
          </div>
          {ranked.length > 0 && (
            <span className="font-mono text-xs text-sky-300 tabular-nums">
              Média: {stats.avg.toFixed(1)} views
            </span>
          )}
        </div>

        {ranked.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Adicione um vídeo abaixo para exibir o gráfico de comparação.
          </p>
        ) : (
          <div className="space-y-4">
            {ranked.map((item, idx) => {
              const pct = Math.max(3, Math.round((item.views1h / stats.max) * 100));
              const isBest = idx === 0;
              const diffAvg = item.views1h - stats.avg;
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        #{idx + 1}
                      </span>
                      <span className={`truncate font-medium ${isBest ? 'text-white' : 'text-slate-200'}`}>
                        {item.titulo}
                      </span>
                      {isBest && (
                        <span className="text-xs text-sky-400 whitespace-nowrap shrink-0">
                          Líder
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                      <span className="font-mono text-sm font-semibold text-white">
                        {item.views1h}
                      </span>
                      <span
                        className={`font-mono text-xs ${
                          diffAvg >= 0 ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        ({diffAvg >= 0 ? `+${diffAvg.toFixed(1)}` : diffAvg.toFixed(1)})
                      </span>
                    </div>
                  </div>
                  <div
                    role="img"
                    aria-label={`${item.titulo}: ${item.views1h} visualizações na primeira hora`}
                    className="h-7 w-full overflow-hidden rounded-lg bg-[#111b2e]"
                  >
                    <div
                      className={`h-full rounded-lg transition-[width] duration-300 ${
                        isBest
                          ? 'lightning-bar'
                          : 'bg-sky-700/75'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / edit form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">
            {editingId ? 'Editar métrica de vídeo' : 'Adicionar novo vídeo'}
          </h3>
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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="met-titulo" className="block text-sm font-medium text-slate-200">
              Vídeo
            </label>
            <input
              id="met-titulo"
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Einstein"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="met-views" className="block text-sm font-medium text-slate-200">
              Views em 1h
            </label>
            <input
              id="met-views"
              type="number"
              min={0}
              step={1}
              value={viewsInput}
              onChange={(e) => setViewsInput(e.target.value)}
              placeholder="Ex.: 85"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 tabular-nums"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="met-data" className="block text-sm font-medium text-slate-200">
              Data
            </label>
            <input
              id="met-data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 tabular-nums"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              {editingId ? 'Salvar' : 'Adicionar'}
            </button>
          </div>
        </div>

        {formError && (
          <p className="text-sm text-rose-400" role="alert">
            {formError}
          </p>
        )}
      </form>

      {/* Ranking table */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1c2940] px-5 py-4 sm:px-6">
          <h3 className="text-base font-semibold text-white">Ranking 1h</h3>
          <span className="text-xs text-slate-400 tabular-nums">{ranked.length} registros</span>
        </div>

        {ranked.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            Nenhum vídeo registrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#152136] text-xs font-medium text-slate-400">
                  <th className="py-3 pl-5 pr-3 sm:pl-6 whitespace-nowrap">Posição</th>
                  <th className="py-3 px-3">Vídeo</th>
                  <th className="py-3 px-3 whitespace-nowrap">Data</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Views 1h</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">vs Média</th>
                  <th className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152136]">
                {ranked.map((item, idx) => {
                  const diff = item.views1h - stats.avg;
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-[#101829]/70">
                      <td className="py-3.5 pl-5 pr-3 sm:pl-6 font-mono text-xs text-slate-400 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-white">{item.titulo}</td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {item.data ? formatDateBR(item.data) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-white tabular-nums">
                        {item.views1h}
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono text-xs tabular-nums ${
                          diff >= 0 ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Desempenho 7 dias — Instagram x YouTube */}
      <Performance7d />
    </div>
  );
}
