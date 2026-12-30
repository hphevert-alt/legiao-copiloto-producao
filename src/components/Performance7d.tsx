import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Plus } from 'lucide-react';

// Base real (padrao no codigo): views em janelas marcadas de ~1h,
// NAO e total do dia. Excecoes vao rotuladas no nome do video
// (~2h, acumulado, total). Lacunas ficam em branco (nunca zero).
type Row = { date: string; video: string; igViews: string; ytViews: string; igEng: string; ytEng: string };
const KEY = 'legiao-perf7d-v2';

function seed(): Row[] {
  const r = (date: string, video: string, igViews = '', ytViews = ''): Row => ({ date, video, igViews, ytViews, igEng: '', ytEng: '' });
  return [
    r('2026-12-23', ''),
    r('2026-12-24', 'Emocional (~2h)', '', '89'),
    r('2026-12-25', 'Grebennikov', '', '849'),
    r('2026-12-25', 'Tesla', '', '72'),
    r('2026-12-26', 'IA chinesa', '', '4'),
    r('2026-12-26', 'Tesla sol', '2', ''),
    r('2026-12-27', 'Dobra', '', '71'),
    r('2026-12-27', 'Curie', '', '28'),
    r('2026-12-28', 'Cuba', '', '3'),
    r('2026-12-28', 'Cuba', '', '2'),
    r('2026-12-28', 'Cuba lab (acumulado)', '122', ''),
    r('2026-12-28', 'Cuba 16h30 - episodio 0', '2', ''),
    r('2026-12-29', 'Cuba', '', '5-6'),
    r('2026-12-29', 'Cuba (total)', '34', ''),
  ];
}

function load(): Row[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p) && p.length) return p; }
  } catch {}
  return seed();
}

const num = (v: string) => (/^\d+$/.test(String(v).trim()) ? Number(v) : 0);
const fmtDate = (iso: string) => { const p = String(iso).split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : iso; };

export default function Performance7d() {
  const [rows, setRows] = useState<Row[]>(load);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);
  const skipNextChangedRef = useRef(false);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch {}
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (skipNextChangedRef.current) {
      skipNextChangedRef.current = false;
      return;
    }
    window.dispatchEvent(new CustomEvent('legiao-perf7d-changed'));
  }, [rows]);
  useEffect(() => {
    const onRemote = () => {
      skipNextChangedRef.current = true;
      setRows(load());
    };
    window.addEventListener('legiao-perf7d-remote', onRemote);
    return () => window.removeEventListener('legiao-perf7d-remote', onRemote);
  }, []);
  const max = Math.max(1, ...rows.map((d) => Math.max(num(d.igViews), num(d.ytViews))));
  const sumIg = rows.reduce((s, d) => s + num(d.igViews), 0);
  const sumYt = rows.reduce((s, d) => s + num(d.ytViews), 0);
  const set = (i: number, field: keyof Row, value: string) => setRows((prev) => prev.map((d, j) => (j === i ? { ...d, [field]: value } : d)));
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'performance-7d.json'; a.click();
    URL.revokeObjectURL(a.href);
  };
  const importJson = (file: File) => {
    file.text().then((t) => {
      try { const p = JSON.parse(t); if (Array.isArray(p) && p.length) { setRows(p); setMsg('Importado.'); } else setMsg('Arquivo sem linhas validas.'); }
      catch { setMsg('JSON invalido.'); }
    });
  };
  const inputCls = 'w-full min-w-[64px] rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 [color-scheme:dark]';
  const btnCls = 'inline-flex items-center gap-1 rounded border border-zinc-700 px-3 py-2 text-sm text-zinc-100';
  return (
    <section className="space-y-4 text-zinc-100">
      <header>
        <h2 className="text-xl font-bold">Performance 7 dias - base real</h2>
        <p className="text-sm text-zinc-400">Views em janelas marcadas de ~1h (nao e total do dia). Excecoes rotuladas: ~2h, acumulado e total. Lacunas em branco.</p>
      </header>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setRows((p) => [...p, { date: '2026-12-29', video: '', igViews: '', ytViews: '', igEng: '', ytEng: '' }])} className="inline-flex items-center gap-1 rounded bg-zinc-100 px-3 py-2 text-sm font-semibold text-zinc-900"><Plus size={16} /> Linha</button>
        <button type="button" onClick={exportJson} className={btnCls}><Download size={16} /> Exportar</button>
        <button type="button" onClick={() => fileRef.current?.click()} className={btnCls}><Upload size={16} /> Importar</button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); }} />
        <button type="button" onClick={() => { setRows(seed()); setMsg('Base real restaurada.'); }} className={btnCls}><RotateCcw size={16} /> Restaurar base real</button>
      </div>
      {msg && <p className="text-sm text-zinc-400">{msg}</p>}
      <div className="space-y-1" aria-label="Grafico das janelas marcadas">
        {rows.filter((d) => num(d.igViews) || num(d.ytViews)).map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-24 shrink-0 truncate">{fmtDate(d.date)} {d.video}</span>
            <div className="h-3 rounded bg-pink-500" style={{ width: `${(num(d.igViews) / max) * 40}%` }} />
            <div className="h-3 rounded bg-red-600" style={{ width: `${(num(d.ytViews) / max) * 40}%` }} />
            <span>{d.igViews && `IG ${d.igViews}`} {d.ytViews && `YT ${d.ytViews}`}</span>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr className="text-left text-zinc-400"><th className="p-2">Data</th><th className="p-2">Video / janela</th><th className="p-2">Views IG</th><th className="p-2">Views YT</th><th className="p-2">Engaj. IG</th><th className="p-2">Engaj. YT</th></tr></thead>
          <tbody>
            {rows.map((d, i) => (
              <tr key={i} className="border-t border-zinc-800">
                <td className="p-1"><input aria-label="Data" type="date" className={inputCls} value={d.date} onChange={(e) => set(i, 'date', e.target.value)} /></td>
                <td className="p-1"><input aria-label="Video" className={`${inputCls} min-w-[140px]`} value={d.video} onChange={(e) => set(i, 'video', e.target.value)} /></td>
                <td className="p-1"><input aria-label="Views Instagram" className={inputCls} value={d.igViews} onChange={(e) => set(i, 'igViews', e.target.value)} /></td>
                <td className="p-1"><input aria-label="Views YouTube" className={inputCls} value={d.ytViews} onChange={(e) => set(i, 'ytViews', e.target.value)} /></td>
                <td className="p-1"><input aria-label="Engajamentos Instagram" className={inputCls} value={d.igEng} onChange={(e) => set(i, 'igEng', e.target.value)} /></td>
                <td className="p-1"><input aria-label="Engajamentos YouTube" className={inputCls} value={d.ytEng} onChange={(e) => set(i, 'ytEng', e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t border-zinc-700 font-semibold"><td className="p-2" colSpan={2}>Soma das janelas marcadas (nao e total do dia)</td><td className="p-2">{sumIg}</td><td className="p-2">{sumYt}</td><td /><td /></tr></tfoot>
        </table>
      </div>
    </section>
  );
}
export { Performance7d };
