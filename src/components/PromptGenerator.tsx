import { useState } from 'react';
import { Check, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { PromptPlatform, PromptState } from '../types';
import { MANDATORY_PROMPT_CLAUSES } from '../utils/storage';
import { copyTextToClipboard } from '../utils/text';

interface PromptGeneratorProps {
  value: PromptState;
  onChange: (next: PromptState) => void;
}

const DURATION_OPTIONS = ['4s', '5s', '6s', '7s', '8s'];

function buildPromptText(state: PromptState): string {
  const parts: string[] = [];

  parts.push(`Plataforma alvo: ${state.plataforma}.`);
  if (state.duracao.trim()) {
    parts.push(`Duração da cena: ${state.duracao.trim()}.`);
  }
  if (state.personagem.trim()) {
    parts.push(`Personagem e perfil fixo: ${state.personagem.trim()}.`);
  }
  if (state.cena.trim()) {
    parts.push(`Cena: ${state.cena.trim()}.`);
  }
  if (state.acao.trim()) {
    parts.push(`Ação: ${state.acao.trim()}.`);
  }
  if (state.ambiente.trim()) {
    parts.push(`Ambiente: ${state.ambiente.trim()}.`);
  }
  if (state.iluminacao.trim()) {
    parts.push(`Iluminação: ${state.iluminacao.trim()}.`);
  }
  if (state.estilo.trim()) {
    parts.push(`Estilo visual: ${state.estilo.trim()}.`);
  }

  parts.push('');
  parts.push('Regras obrigatórias de continuidade e enquadramento:');
  MANDATORY_PROMPT_CLAUSES.forEach((clause) => {
    parts.push(`- ${clause}`);
  });

  if (state.plataforma === 'Google Flow') {
    parts.push(
      'Orientação Flow: movimento fluido e natural em plano contínuo, respeitando o limite máximo de 8 segundos por tomada.'
    );
  } else {
    parts.push(
      'Orientação Firefly: composição cinematográfica limpa, consistência tonal e movimento controlado sem distorções anatômicas.'
    );
  }

  return parts.join('\n');
}

export function PromptGenerator({ value, onChange }: PromptGeneratorProps) {
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const livePrompt = buildPromptText(value);
  const isDirty = Boolean(value.lastGeneratedPrompt) && value.lastGeneratedPrompt !== livePrompt;

  function updateField<K extends keyof PromptState>(key: K, fieldValue: PromptState[K]) {
    onChange({ ...value, [key]: fieldValue });
    setJustSaved(false);
  }

  function handleGenerate() {
    onChange({
      ...value,
      lastGeneratedPrompt: livePrompt,
      lastGeneratedAt: new Date().toLocaleString('pt-BR'),
    });
    setCopied(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  }

  async function handleCopy() {
    onChange({
      ...value,
      lastGeneratedPrompt: livePrompt,
      lastGeneratedAt: new Date().toLocaleString('pt-BR'),
    });
    const ok = await copyTextToClipboard(livePrompt);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleClearFields() {
    onChange({
      ...value,
      personagem: '',
      cena: '',
      acao: '',
      ambiente: '',
      iluminacao: '',
      estilo: '',
      duracao: '8s',
    });
    setJustSaved(false);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Input fields */}
      <section className="xl:col-span-7 rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Parâmetros da cena</h2>
          <button
            type="button"
            onClick={handleClearFields}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#24344f] bg-[#101829] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar campos
          </button>
        </div>

        {/* Platform segmented selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-200">Plataforma</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#1c2940] bg-[#060911] p-1">
              {(['Google Flow', 'Adobe Firefly'] as PromptPlatform[]).map((platform) => (
                <button
                  key={platform}
                  type="button"
                  aria-pressed={value.plataforma === platform}
                  onClick={() => updateField('plataforma', platform)}
                  className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    value.plataforma === platform
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-duracao" className="block text-sm font-medium text-slate-200">
              Duração da tomada
            </label>
            <div className="flex items-center gap-2">
              <input
                id="prompt-duracao"
                type="text"
                value={value.duracao}
                onChange={(e) => updateField('duracao', e.target.value)}
                placeholder="Ex.: 8s"
                className="flex-1 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
              />
              <div className="hidden sm:flex items-center gap-1">
                {DURATION_OPTIONS.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => updateField('duracao', dur)}
                    className={`min-h-11 rounded-lg border px-2.5 text-xs font-mono transition-colors ${
                      value.duracao === dur
                        ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                        : 'border-[#1c2940] bg-[#060911] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prompt-personagem" className="block text-sm font-medium text-slate-200">
            Personagem / perfil fixo
          </label>
          <textarea
            id="prompt-personagem"
            rows={2}
            value={value.personagem}
            onChange={(e) => updateField('personagem', e.target.value)}
            placeholder="Ex.: Homem de 38 anos, cabelo castanho curto, jaqueta azul-marinho fosca, expressão focada e serena..."
            className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="prompt-cena" className="block text-sm font-medium text-slate-200">
              Cena
            </label>
            <textarea
              id="prompt-cena"
              rows={2}
              value={value.cena}
              onChange={(e) => updateField('cena', e.target.value)}
              placeholder="Ex.: Plano médio em bancada de laboratório com bobina elétrica ao fundo."
              className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-acao" className="block text-sm font-medium text-slate-200">
              Ação
            </label>
            <textarea
              id="prompt-acao"
              rows={2}
              value={value.acao}
              onChange={(e) => updateField('acao', e.target.value)}
              placeholder="Ex.: Ajusta lentamente uma alavanca de cobre enquanto observa faíscas azuis sutis."
              className="w-full rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 resize-y"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="prompt-ambiente" className="block text-sm font-medium text-slate-200">
              Ambiente
            </label>
            <input
              id="prompt-ambiente"
              type="text"
              value={value.ambiente}
              onChange={(e) => updateField('ambiente', e.target.value)}
              placeholder="Ex.: Oficina histórica escura com madeira e aço escovado"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-iluminacao" className="block text-sm font-medium text-slate-200">
              Iluminação
            </label>
            <input
              id="prompt-iluminacao"
              type="text"
              value={value.iluminacao}
              onChange={(e) => updateField('iluminacao', e.target.value)}
              placeholder="Ex.: Luz lateral azul-fria com recorte suave e sombras profundas"
              className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prompt-estilo" className="block text-sm font-medium text-slate-200">
            Estilo visual
          </label>
          <input
            id="prompt-estilo"
            type="text"
            value={value.estilo}
            onChange={(e) => updateField('estilo', e.target.value)}
            placeholder="Ex.: Documentário cinematográfico realista, granulação sutil, alto contraste"
            className="w-full min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
          />
        </div>

        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
          >
            {justSaved ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Prompt salvo
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Gerar e salvar prompt
              </>
            )}
          </button>
        </div>
      </section>

      {/* Output panel + mandatory rules */}
      <div className="xl:col-span-5 space-y-5">
        <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Prompt pronto para copiar</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {isDirty
                  ? 'Alterações pendentes · clique em gerar ou copiar para salvar no resumo'
                  : value.lastGeneratedAt
                  ? `Salvo em ${value.lastGeneratedAt}`
                  : 'Pré-visualização automática · clique em gerar para fixar no resumo'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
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
                  Copiar prompt
                </>
              )}
            </button>
          </div>

          <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#1c2940] bg-[#060911] p-4 font-mono text-xs leading-relaxed text-slate-200 max-h-[420px] overflow-y-auto">
            {livePrompt}
          </pre>
        </section>

        <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Cláusulas fixas incluídas sempre</h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            {MANDATORY_PROMPT_CLAUSES.map((clause, index) => (
              <li key={clause} className="flex items-start gap-2.5">
                <span className="font-mono text-sky-400 tabular-nums shrink-0">
                  {String(index + 1).padStart(2, '0')}.
                </span>
                <span>{clause}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
