import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Upload, X, AlertTriangle } from 'lucide-react';
import { AppState } from '../types';
import {
  ALL_EXPORT_OPTIONS,
  buildJsonBackup,
  buildMuseMarkdown,
  parseBackupInput,
} from '../utils/exportMarkdown';
import { sanitizeImportedState } from '../utils/storage';
import {
  copyTextToClipboard,
  downloadJsonFile,
  downloadMarkdownFile,
  getTodayISO,
  normalizeText,
} from '../utils/text';

interface ExportModalProps {
  state: AppState;
  onClose: () => void;
}

export function ExportSummaryModal({ state, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<'json' | 'markdown'>('json');
  const [copied, setCopied] = useState(false);

  const jsonContent = useMemo(() => buildJsonBackup(state), [state]);
  const markdownContent = useMemo(() => buildMuseMarkdown(state, ALL_EXPORT_OPTIONS), [state]);
  const activeText = format === 'json' ? jsonContent : markdownContent;

  const slug =
    normalizeText(state.checklist.projectName || 'resumo')
      .replace(/\s+/g, '-')
      .slice(0, 40) || 'resumo';

  async function handleCopy() {
    const ok = await copyTextToClipboard(activeText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleDownload() {
    const date = getTodayISO();
    if (format === 'json') {
      downloadJsonFile(`legiao-copiloto-${slug}-${date}.json`, jsonContent);
    } else {
      downloadMarkdownFile(`legiao-copiloto-${slug}-${date}.md`, markdownContent);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#24344f] bg-[#0b1120] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#1c2940] px-5 py-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-white">
              Exportar resumo
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Inclui todas as seções editadas. Use JSON para restaurar depois via Importar resumo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de exportação"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[#24344f] text-slate-300 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-[#1c2940] bg-[#060911] p-1">
            <button
              type="button"
              onClick={() => {
                setFormat('json');
                setCopied(false);
              }}
              className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                format === 'json'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              JSON (restaurável)
            </button>
            <button
              type="button"
              onClick={() => {
                setFormat('markdown');
                setCopied(false);
              }}
              className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                format === 'markdown'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Texto / Markdown
            </button>
          </div>

          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {activeText.length} caracteres
          </span>
        </div>

        <div className="p-5 flex-1 overflow-y-auto">
          <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#1c2940] bg-[#060911] p-4 font-mono text-xs leading-relaxed text-slate-200 max-h-[360px] overflow-y-auto">
            {activeText}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1c2940] bg-[#080e1a] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-[#24344f] bg-[#101829] px-4 py-2 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              copied
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copiar {format === 'json' ? 'JSON' : 'resumo'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Baixar {format === 'json' ? '.json' : '.md'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ImportModalProps {
  onImport: (next: AppState) => void;
  onClose: () => void;
}

export function ImportSummaryModal({ onImport, onClose }: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    const parsed = parseBackupInput(rawText);
    if (!parsed.ok) return { ok: false as const, error: parsed.error || 'Arquivo inválido.' };
    const sanitized = sanitizeImportedState(parsed.raw);
    if (!sanitized) {
      return {
        ok: false as const,
        error: 'O conteúdo não contém seções válidas do Legião Copiloto de Produção.',
      };
    }
    return { ok: true as const, data: sanitized };
  }, [rawText]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      } else {
        setError('Não foi possível ler o arquivo selecionado.');
      }
    };
    reader.onerror = () => setError('Erro ao abrir o arquivo.');
    reader.readAsText(file, 'utf-8');
  }

  function handleConfirmImport() {
    if (!preview || !preview.ok) {
      setError(preview && !preview.ok ? preview.error : 'Cole ou selecione um arquivo JSON válido.');
      return;
    }
    onImport(preview.data);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#24344f] bg-[#0b1120] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between gap-3 border-b border-[#1c2940] px-5 py-4">
          <div>
            <h2 id="import-modal-title" className="text-base font-semibold text-white">
              Importar resumo
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Selecione um arquivo .json exportado anteriormente ou cole o conteúdo abaixo para restaurar os dados.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de importação"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[#24344f] text-slate-300 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt,.md,application/json,text/plain,text/markdown"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Selecionar arquivo .json
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setError('');
                }}
                className="min-h-10 rounded-lg px-3 py-2 text-xs text-slate-400 hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="import-json-textarea" className="block text-xs font-medium text-slate-300">
              Ou cole aqui o JSON exportado
            </label>
            <textarea
              id="import-json-textarea"
              rows={8}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setError('');
              }}
              placeholder='{"app": "Legião Copiloto de Produção", "data": { ... }}'
              className="w-full rounded-lg border border-[#1c2940] bg-[#060911] p-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 resize-y"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200" role="alert">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {preview && !preview.ok && !error && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200" role="alert">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <span>{preview.error}</span>
            </div>
          )}

          {preview && preview.ok && (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2 text-xs">
              <div className="font-semibold text-emerald-300">
                Resumo válido pronto para restaurar
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-slate-200 tabular-nums">
                <span>Regras: {preview.data.permanentRules.length}</span>
                <span>Tarefas 8h: {preview.data.commentTasks.length}</span>
                <span>Itens QC: {preview.data.checklist.items.length}</span>
                <span>Fontes e fatos: {preview.data.sources.length}</span>
                <span>Links RSS: {preview.data.rssLinks.length}</span>
                <span>Agenda: {preview.data.schedule.length}</span>
                <span>Métricas 1h: {preview.data.metrics.length}</span>
                <span>Cláusulas prompt: {preview.data.prompts.clauses.length}</span>
                <span>Prompts salvos: {preview.data.prompts.savedPrompts.length}</span>
              </div>
              <p className="text-slate-400 pt-1">
                Ao clicar em Salvar, os dados atuais serão substituídos e salvos no navegador.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1c2940] bg-[#080e1a] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-[#24344f] bg-[#101829] px-4 py-2 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!preview || !preview.ok}
            onClick={handleConfirmImport}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Salvar e restaurar
          </button>
        </div>
      </div>
    </div>
  );
}
