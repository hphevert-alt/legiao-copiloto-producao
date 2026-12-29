import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Upload, TrendingUp, TrendingDown, Minus, RotateCcw } from 'lucide-react';

type Day = { date: string; video: string; igViews: number; ytViews: number; igEng: number; ytEng: number };
const KEY = 'legiao-perf7d-v1';
const known = [
  { title: 'Tesla', views1h: 72 },
  { title: 'Dobra', views1h: 71 },
  { title: 'Curie', views1h: 28 },
];
function seed(): Day[] {
  const out: Day[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    out.push({ date: d.toISOString().slice(0, 10), video: '', igViews: 0, ytViews: 0, igEng: 0, ytEng: 0 });
  }
  return out;
}
function load(): Day[] {
  try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw); if (Array.isArray(p) && p.length) return p.slice(-7); } } catch {}
  return seed();
}
const total = (d: Day) => (Number(d.igViews) || 0) + (Number(d.ytViews) || 0);
const eng = (d: Day) => (Number(d.igEng) || 0) + (Number(d.ytEng) || 0);
const pct = (a: number, b: number) => b === 0 ? (a === 0 ? 0 : 100) : Math.round(((a - b) / b) * 100);

export default function Performance7d() {
  const [days, setDays] = useState<Day[]>(load);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(days)); } catch {} }, [days]);
  const max = Math.max(1, ...days.map(d => Math.max(d.igViews || 0, d.ytViews || 0)));
  const today = days[days.length - 1]; const yesterday = days[days.length - 2];
  const delta = today && yesterday ? pct(total(today), total(yesterday)) : 0;
  const last3 = days.slice(-3).reduce((s, d) => s + total(d), 0);
  const prev3 = days.slice(-6, -3).reduce((s, d) => s + total(d), 0);
  const trend = pct(last3, prev3);
  const igTotal = days.reduce((s, d) => s + (d.igViews || 0), 0);
  const ytTotal = days.reduce((s, d) => s + (d.ytViews || 0), 0);
  const filled = days.filter(d => total(d) > 0);
  const best = filled.length ? [...filled].sort((a, b) => total(b) - total(a))[0] : null;
  const worst = filled.length > 1 ? [...filled].sort((a, b) => total(a) - total(b))[0] : null;
  const thermo = Math.max(-100, Math.min(100, trend));
  const reading = useMemo(() => {
    if (!filled.length) return { hit: 'Ainda sem dados diários por plataforma. Referência real conhecida (1h): Tesla 72, Dobra 71 e Curie 28 visualizações — sem repartir por Instagram/YouTube para não inventar.', fix: 'Preencha os 7 dias com os números reais dos Insights/Studio. A leitura de acerto e melhoria aparece automaticamente.' };
    const leader = igTotal === ytTotal ? 'empate entre plataformas' : igTotal > ytTotal ? 'Instagram lidera em visualizações' : 'YouTube lidera em visualizações';
    return {
      hit: 'Acerto: ' + leader + ' (' + igTotal + ' IG x ' + ytTotal + ' YT em 7 dias). Melhor dia: ' + (best ? best.date + (best.video ? ' — ' + best.video : '') + ' com ' + total(best) + ' visualizações' : '—') + '. Repita gancho, tema e horário desse dia.',
      fix: 'Melhorar: ' + (worst ? 'dia mais fraco ' + worst.date + (worst.video ? ' — ' + worst.video : '') + ' com ' + total(worst) + '. Revise os 2 primeiros segundos, título/capa e CTA. ' : '') + (trend < 0 ? 'Tendência de descida: teste novo gancho e poste no horário do melhor dia.' : trend > 0 ? 'Tendência de subida: mantenha o formato e aumente a frequência com variações do tema vencedor.' : 'Tendência estável: teste um formato novo para romper o platô.'),
    };
  }, [filled.length, igTotal, ytTotal, best, worst, trend]);
  const update = (i: number, field: keyof Day, value: string) => setDays(ds => ds.map((d, j) => j === i ? { ...d, [field]: field === 'date' || field === 'video' ? value : Math.max(0, Number(value) || 0) } : d));
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), known1h: known, days }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'desempenho-7-dias.json'; a.click(); URL.revokeObjectURL(a.href);
    setMsg('Exportado em JSON.');
  };
  const importJson = async (f: File) => {
    try { const p = JSON.parse(await f.text()); const arr = Array.isArray(p) ? p : p.days; if (!Array.isArray(arr) || !arr.length) throw new Error('formato'); setDays(arr.slice(-7).map((d: any) => ({ date: String(d.date || ''), video: String(d.video || ''), igViews: Number(d.igViews) || 0, ytViews: Number(d.ytViews) || 0, igEng: Number(d.igEng) || 0, ytEng: Number(d.ytEng) || 0 }))); setMsg('Importado e salvo no navegador.'); }
    catch { setMsg('Arquivo inválido. Use o JSON exportado aqui.'); }
  };
  const inputCls = 'w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100';
  return (
    <section className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-zinc-100">Desempenho 7 dias — Instagram x YouTube</h3>
          <p className="text-[11px] text-zinc-400">Editável, salvo em localStorage neste navegador. Não inventa dados: só usa o que você preencher.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportJson} className="flex items-center gap-1 text-[11px] bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg px-2 py-1.5"><Download className="w-3.5 h-3.5" /> Exportar</button>
          <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1 text-[11px] bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg px-2 py-1.5"><Upload className="w-3.5 h-3.5" /> Importar</button>
          <button onClick={() => { setDays(seed()); setMsg('Reiniciado para os últimos 7 dias.'); }} className="flex items-center gap-1 text-[11px] bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg px-2 py-1.5"><RotateCcw className="w-3.5 h-3.5" /> Reiniciar</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
        </div>
      </div>
      {msg && <p className="text-[11px] text-amber-300">{msg}</p>}
      <div className="grid grid-cols-3 gap-2 text-center">
        {known.map(k => (<div key={k.title} className="bg-zinc-950 border border-zinc-800 rounded-xl p-2"><p className="text-[10px] text-zinc-500">Real conhecido · 1h</p><p className="text-xs font-bold text-zinc-100">{k.title}: {k.views1h}</p><p className="text-[10px] text-zinc-500">visualizações</p></div>))}
      </div>
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px]"><span className="font-bold text-zinc-200">Termômetro (últimos 3 dias x 3 anteriores)</span><span className={trend > 0 ? 'text-emerald-400 font-bold' : trend < 0 ? 'text-red-400 font-bold' : 'text-zinc-400 font-bold'}>{trend > 0 ? '▲ Subida +' : trend < 0 ? '▼ Descida ' : '■ Estável '}{trend}%</span></div>
        <div className="relative h-3 rounded-full bg-gradient-to-r from-red-500 via-zinc-700 to-emerald-500"><div className="absolute -top-1 w-1.5 h-5 bg-white rounded" style={{ left: 'calc(' + ((thermo + 100) / 2) + '% - 3px)' }} /></div>
        <p className="text-[11px] text-zinc-400 flex items-center gap-1">{delta > 0 ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> : delta < 0 ? <TrendingDown className="w-3.5 h-3.5 text-red-400" /> : <Minus className="w-3.5 h-3.5" />} Hoje x ontem: {delta > 0 ? '+' : ''}{delta}% ({today ? total(today) : 0} x {yesterday ? total(yesterday) : 0} visualizações) · Engajamento hoje: {today ? eng(today) : 0}</p>
      </div>
      <div>
        <div className="flex gap-4 text-[11px] mb-2"><span className="text-pink-400">■ Instagram ({igTotal})</span><span className="text-red-400">■ YouTube ({ytTotal})</span></div>
        <div className="flex items-end gap-2 h-36 border-b border-zinc-800 pb-1">
          {days.map((d, i) => { const prev = i ? total(days[i - 1]) : 0; const diff = i ? pct(total(d), prev) : 0; return (
            <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 h-full" title={d.date + ' IG ' + d.igViews + ' YT ' + d.ytViews}>
              <span className={i === 0 ? 'text-[9px] text-zinc-600' : diff > 0 ? 'text-[9px] text-emerald-400' : diff < 0 ? 'text-[9px] text-red-400' : 'text-[9px] text-zinc-500'}>{i === 0 ? '—' : (diff > 0 ? '+' : '') + diff + '%'}</span>
              <div className="flex items-end gap-0.5 w-full justify-center flex-1">
                <div className="w-3 sm:w-4 bg-pink-500 rounded-t" style={{ height: Math.max(2, ((d.igViews || 0) / max) * 100) + '%' }} />
                <div className="w-3 sm:w-4 bg-red-500 rounded-t" style={{ height: Math.max(2, ((d.ytViews || 0) / max) * 100) + '%' }} />
              </div>
              <span className="text-[9px] text-zinc-500">{d.date ? d.date.slice(8, 10) + '/' + d.date.slice(5, 7) : 'dia ' + (i + 1)}</span>
            </div>); })}
        </div>
        <p className="text-[10px] text-zinc-500 mt-1">% acima de cada dia = comparação do total (IG+YT) com o dia anterior.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-zinc-300 min-w-[640px]">
          <thead><tr className="text-zinc-500 text-left"><th className="p-1">Data</th><th className="p-1">Vídeo</th><th className="p-1">IG views</th><th className="p-1">YT views</th><th className="p-1">IG engaj.</th><th className="p-1">YT engaj.</th><th className="p-1">Total</th></tr></thead>
          <tbody>{days.map((d, i) => (<tr key={i} className="border-t border-zinc-800">
            <td className="p-1"><input type="date" className={inputCls} value={d.date} onChange={e => update(i, 'date', e.target.value)} /></td>
            <td className="p-1"><input className={inputCls} placeholder="Título do vídeo" value={d.video} onChange={e => update(i, 'video', e.target.value)} /></td>
            <td className="p-1"><input type="number" min="0" className={inputCls} value={d.igViews} onChange={e => update(i, 'igViews', e.target.value)} /></td>
            <td className="p-1"><input type="number" min="0" className={inputCls} value={d.ytViews} onChange={e => update(i, 'ytViews', e.target.value)} /></td>
            <td className="p-1"><input type="number" min="0" className={inputCls} value={d.igEng} onChange={e => update(i, 'igEng', e.target.value)} /></td>
            <td className="p-1"><input type="number" min="0" className={inputCls} value={d.ytEng} onChange={e => update(i, 'ytEng', e.target.value)} /></td>
            <td className="p-1 font-bold text-zinc-100">{total(d)}</td>
          </tr>))}</tbody>
        </table>
      </div>
      <div className="grid sm:grid-cols-2 gap-2 text-[11px] leading-relaxed">
        <p className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl p-3">{reading.hit}</p>
        <p className="bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl p-3">{reading.fix}</p>
      </div>
    </section>
  );
}
