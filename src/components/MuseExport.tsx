import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { AppState } from '../types';
import { buildMuseMarkdown, ExportOptions } from '../utils/exportMarkdown';
import { copyTextToClipboard, downloadMarkdownFile, getTodayISO, normalizeText } from '../utils/text';

interface MuseExportProps {
  state: AppState;
}

const SECTION_LABELS: { key: keyof ExportOptions; label: string }[] = [
  { key: 'includeChecklist', label: 'Checklist QC e pendentes' },
  { key: 'includeScript', label: 'Roteiro e duração' },
  { key: 'includeSources', label: 'Fontes e fatos' },
  { key: 'includeSchedule', label: 'Agenda anti-duplicação' },
  { key: 'includePrompt', label: 'Último prompt Flow/Firefly' },
  { key: 'includeMetrics', label: 'Métricas 1h' },
];

export function MuseExport({ state }: MuseExportProps) {
  const [options, setOptions] = useState<ExportOptions>({
    includeChecklist: true,
    includeScript: true,
    includeSources: true,
    includeSchedule: true,
    includePrompt: true,
    includeMetrics: true,
  });
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(() => buildMuseMarkdown(state, options), [state, options]);

  function toggleSection(key: keyof ExportOptions) {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleCopy() {
    const ok = await copyTextToClipboard(markdown);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleDownload() {
    const slug = normalizeText(state.checklist.projectName || 'resumo-muse')
      .replace(/\s+/g, '-')
      .slice(0, 48);
    const filename = `legiao-muse-${slug || 'resumo'}-${getTodayISO()}.md`;
    downloadMarkdownFile(filename, markdown);
  }

  return (
    <div className="space-y-6">
      {/* Controls & section toggles */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Consolidar resumo para o Muse</h2>
            <p className="mt-1 text-xs text-slate-400">
              Gera um documento Markdown completo pronto para colar no chat do Muse ou arquivar localmente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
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
                  Copiar Markdown
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#24344f] bg-[#101829] px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:border-sky-400/50 hover:text-white whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Baixar .md
            </button>
          </div>
        </div>

        <div className="border-t border-[#152136] pt-4">
          <div className="mb-2.5 text-xs font-medium text-slate-400">Seções incluídas no arquivo</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SECTION_LABELS.map((item) => {
              const checked = options[item.key];
              return (
                <label
                  key={item.key}
                  className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors select-none ${
                    checked
                      ? 'border-sky-400/40 bg-sky-500/10 text-sky-100'
                      : 'border-[#1c2940] bg-[#060911] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSection(item.key)}
                    className="h-4 w-4 rounded accent-sky-400"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Markdown preview */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1c2940] px-5 py-3.5 sm:px-6">
          <span className="text-sm font-medium text-slate-200">Pré-visualização Markdown</span>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {markdown.length} caracteres
          </span>
        </div>
        <pre className="whitespace-pre-wrap break-words bg-[#060911] p-5 sm:p-6 font-mono text-xs leading-relaxed text-slate-200 max-h-[560px] overflow-y-auto">
          {markdown}
        </pre>
      </section>
    </div>
  );
}
