import { Trash2, CheckCircle2, ArrowUp, ArrowDown } from 'lucide-react';
import { ScriptState } from '../types';
import { countWords, formatSecondsToMMSS } from '../utils/text';

interface ScriptCalculatorProps {
  value: ScriptState;
  onChange: (next: ScriptState) => void;
}

interface TargetCardData {
  id: string;
  title: string;
  secondsTarget: number;
  wordsTarget: number;
  diffWords: number;
  diffSeconds: number;
  ratio: number;
}

export function ScriptCalculator({ value, onChange }: ScriptCalculatorProps) {
  const words = countWords(value.text);
  const chars = value.text.length;
  const charsNoSpaces = value.text.replace(/\s/g, '').length;
  const wpm = Math.max(60, Math.min(300, value.wpm || 150));
  const estimatedSeconds = words > 0 ? Math.round((words / wpm) * 60) : 0;

  const targets: TargetCardData[] = [
    {
      id: '60s',
      title: 'Meta 60 segundos',
      secondsTarget: 60,
      wordsTarget: Math.round(wpm * 1),
      diffWords: words - Math.round(wpm * 1),
      diffSeconds: estimatedSeconds - 60,
      ratio: Math.min(100, Math.round((words / Math.max(1, Math.round(wpm * 1))) * 100)),
    },
    {
      id: '3min',
      title: 'Meta 3 minutos (180s)',
      secondsTarget: 180,
      wordsTarget: Math.round(wpm * 3),
      diffWords: words - Math.round(wpm * 3),
      diffSeconds: estimatedSeconds - 180,
      ratio: Math.min(100, Math.round((words / Math.max(1, Math.round(wpm * 3))) * 100)),
    },
  ];

  function renderStatus(diffWords: number, diffSeconds: number) {
    if (words === 0) {
      return {
        label: 'Aguardando texto',
        detail: `Faltam ${Math.abs(diffWords)} palavras (${Math.abs(diffSeconds)}s)`,
        colorClass: 'text-slate-400',
        barClass: 'bg-slate-600',
        icon: null,
      };
    }

    if (Math.abs(diffSeconds) <= 4) {
      return {
        label: 'Dentro da meta',
        detail:
          diffWords === 0
            ? 'Exatamente no alvo'
            : diffWords > 0
            ? `Sobra leve: +${diffWords} palavras (+${diffSeconds}s)`
            : `Falta leve: ${Math.abs(diffWords)} palavras (${Math.abs(diffSeconds)}s)`,
        colorClass: 'text-emerald-400',
        barClass: 'bg-emerald-500',
        icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />,
      };
    }

    if (diffWords < 0) {
      return {
        label: 'Abaixo da meta',
        detail: `Faltam ${Math.abs(diffWords)} palavras (${Math.abs(diffSeconds)}s)`,
        colorClass: 'text-sky-400',
        barClass: 'lightning-bar',
        icon: <ArrowDown className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />,
      };
    }

    return {
      label: 'Acima da meta',
      detail: `Sobram ${diffWords} palavras (+${diffSeconds}s)`,
      colorClass: 'text-amber-400',
      barClass: 'bg-amber-500',
      icon: <ArrowUp className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />,
    };
  }

  return (
    <div className="space-y-6">
      {/* Live metrics summary row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-4 sm:p-5">
          <div className="text-xs text-slate-400">Palavras</div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {words}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {charsNoSpaces} sem espaços
          </div>
        </div>

        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-4 sm:p-5">
          <div className="text-xs text-slate-400">Caracteres</div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {chars}
          </div>
          <div className="mt-1 text-xs text-slate-500">Total digitado</div>
        </div>

        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-4 sm:p-5">
          <div className="text-xs text-slate-400">Duração (segundos)</div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-sky-400 tabular-nums">
            {estimatedSeconds}s
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">A {wpm} pal/min</div>
        </div>

        <div className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-4 sm:p-5">
          <div className="text-xs text-slate-400">Duração (mm:ss)</div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {formatSecondsToMMSS(estimatedSeconds)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Tempo estimado</div>
        </div>
      </section>

      {/* Main editor + pace controls */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 flex-1 max-w-md">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="script-wpm" className="text-sm font-medium text-slate-200">
                Ritmo de locução (palavras por minuto)
              </label>
              <span className="font-mono text-xs text-sky-400 tabular-nums">{wpm} ppm</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={90}
                max={220}
                step={5}
                value={wpm}
                aria-label="Ajustar palavras por minuto"
                onChange={(e) => onChange({ ...value, wpm: Number(e.target.value) })}
                className="flex-1 accent-sky-400 cursor-pointer"
              />
              <input
                id="script-wpm"
                type="number"
                min={60}
                max={300}
                value={wpm}
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  onChange({ ...value, wpm: Number.isFinite(parsed) ? parsed : 150 });
                }}
                className="w-20 min-h-10 rounded-lg border border-[#1c2940] bg-[#060911] px-2.5 py-1.5 text-center font-mono text-sm text-slate-100 tabular-nums focus:border-sky-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChange({ ...value, wpm: 150 })}
              className="min-h-10 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
            >
              Padrão (150 ppm)
            </button>
            <button
              type="button"
              disabled={!value.text}
              onClick={() => onChange({ ...value, text: '' })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-rose-400/50 hover:text-rose-200 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar texto
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="script-textarea" className="block text-sm font-medium text-slate-200">
            Roteiro
          </label>
          <textarea
            id="script-textarea"
            rows={10}
            value={value.text}
            onChange={(e) => onChange({ ...value, text: e.target.value })}
            placeholder="Cole ou escreva o roteiro do vídeo aqui para calcular automaticamente o número de palavras, caracteres e a duração em relação às metas de 60s e 3min..."
            className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-4 py-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-sky-400 resize-y"
          />
        </div>
      </section>

      {/* Targets 60s and 3min */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {targets.map((target) => {
          const st = renderStatus(target.diffWords, target.diffSeconds);
          return (
            <div
              key={target.id}
              className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">{target.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    Alvo: {target.wordsTarget} palavras · {target.secondsTarget}s ({formatSecondsToMMSS(target.secondsTarget)})
                  </p>
                </div>
                <div className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${st.colorClass}`}>
                  {st.icon}
                  <span>{st.label}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div
                  role="progressbar"
                  aria-label={`Progresso para ${target.title}`}
                  aria-valuenow={target.ratio}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-[#131d31]"
                >
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-200 ${st.barClass}`}
                    style={{ width: `${target.ratio}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className={st.colorClass}>{st.detail}</span>
                  <span className="font-mono text-slate-400">{target.ratio}%</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-[#152136] pt-3 text-xs tabular-nums">
                <div>
                  <div className="text-slate-500">Atual</div>
                  <div className="mt-0.5 font-mono text-slate-100">{words} pal.</div>
                </div>
                <div>
                  <div className="text-slate-500">Alvo</div>
                  <div className="mt-0.5 font-mono text-slate-100">{target.wordsTarget} pal.</div>
                </div>
                <div>
                  <div className="text-slate-500">Diferença</div>
                  <div className={`mt-0.5 font-mono ${st.colorClass}`}>
                    {target.diffWords > 0 ? `+${target.diffWords}` : target.diffWords} pal.
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
