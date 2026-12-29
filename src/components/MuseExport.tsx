import { useMemo, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { AppState } from '../types';
import {
  ALL_EXPORT_OPTIONS,
  buildJsonBackup,
  buildMuseMarkdown,
  ExportOptions,
} from '../utils/exportMarkdown';
import {
  copyTextToClipboard,
  downloadJsonFile,
  downloadMarkdownFile,
  getTodayISO,
  normalizeText,
} from '../utils/text';

interface MuseExportProps {
  state: AppState;
  onOpenImport: () => void;
}

const SECTION_LABELS: { key: keyof ExportOptions; label: string }[] = [
  { key: 'includeRules', label: 'Regras permanentes' },
  { key: 'includeCommentTasks', label: 'Tarefas de comentários 8h' },
  { key: 'includeChecklist', label: 'Checklist QC e pendentes' },
  { key: 'includeScript', label: 'Roteiro e duração' },
  { key: 'includeSources', label: 'Fontes e fatos' },
  { key: 'includeSchedule', label: 'Agenda anti-duplicação' },
  { key: 'includePrompt', label: 'Prompts Flow/Firefly e salvos' },
  { key: 'includeMetrics', label: 'Métricas 1h' },
];

export function MuseExport({ state, onOpenImport }: MuseExportProps) {
  const [options, setOptions] = useState<ExportOptions>(ALL_EXPORT_OPTIONS);
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const markdown = useMemo(() => buildMuseMarkdown(state, options), [state, options]);
  const jsonBackup = useMemo(() => buildJsonBackup(state), [state]);

  const slug =
    normalizeText(state.checklist.projectName || 'resumo-muse')
      .replace(/\s+/g, '-')
      .slice(0, 48) || 'resumo';

  function toggleSection(key: keyof ExportOptions) {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleCopyMarkdown() {
    const ok = await copyTextToClipboard(markdown);
    if (ok) {
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2200);
    }
  }

  async function handleCopyJson() {
    const ok = await copyTextToClipboard(jsonBackup);
    if (ok) {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2200);
    }
  }

  function handleDownloadMd() {
    downloadMarkdownFile(`legiao-muse-${slug}-${getTodayISO()}.md`, markdown);
  }

  function handleDownloadJson() {
    downloadJsonFile(`legiao-copiloto-${slug}-${getTodayISO()}.json`, jsonBackup);
  }

  return (
    <div className="space-y-6">
      {/* Controls & section toggles */}
      <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Consolidar resumo para o Muse</h2>
            <p className="mt-1 text-xs text-slate-400">
              Exporte em Markdown para colar no Muse ou em JSON para restaurar todos os dados editados depois.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                copiedMd
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              {copiedMd ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar Markdown
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadMd}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400/50 hover:text-white whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Baixar .md
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                copiedJson
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-[#24344f] bg-[#101829] text-slate-100 hover:border-sky-400/50 hover:text-white'
              }`}
            >
              {copiedJson ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  JSON copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  Copiar JSON
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#24344f] bg-[#101829] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400/50 hover:text-white whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Baixar JSON
            </button>

            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Importar resumo
            </button>
          </div>
        </div>

        <div className="border-t border-[#152136] pt-4">
          <div className="mb-2.5 text-xs font-medium text-slate-400">Seções incluídas no Markdown</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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
