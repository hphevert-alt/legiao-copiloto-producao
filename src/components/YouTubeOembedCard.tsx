import { FormEvent, useState } from 'react';
import { AlertTriangle, Check, ExternalLink, Loader2, Plus, Search, Youtube } from 'lucide-react';
import { SourceFactItem } from '../types';
import { createId, getTodayISO, isValidSafeUrl, sanitizeUrl } from '../utils/text';

interface YouTubeOembedCardProps {
  onSaveAsSource: (item: SourceFactItem) => void;
}

interface OembedPreview {
  url: string;
  title: string;
  authorName: string;
  authorUrl: string;
  thumbnailUrl: string;
}

function isYouTubeUrl(raw: string): boolean {
  if (!isValidSafeUrl(raw)) return false;
  try {
    const parsed = new URL(sanitizeUrl(raw));
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be' ||
      host === 'www.youtu.be' ||
      host === 'music.youtube.com'
    );
  } catch {
    return false;
  }
}

export function YouTubeOembedCard({ onSaveAsSource }: YouTubeOembedCardProps) {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<OembedPreview | null>(null);
  const [factNote, setFactNote] = useState('');
  const [thumbError, setThumbError] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function handleFetch(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSavedSuccess(false);

    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('Cole um link público de vídeo do YouTube.');
      return;
    }

    if (!isYouTubeUrl(trimmed)) {
      setError(
        'O link informado não parece ser do YouTube. Use um endereço como https://www.youtube.com/watch?v=... ou https://youtu.be/...'
      );
      return;
    }

    const normalizedUrl = sanitizeUrl(trimmed);
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      normalizedUrl
    )}&format=json`;

    setLoading(true);
    setPreview(null);
    setThumbError(false);

    try {
      const response = await fetch(endpoint, { method: 'GET' });
      if (!response.ok) {
        if (response.status === 404 || response.status === 400) {
          setError(
            'Não encontramos dados públicos para este link. Verifique se o vídeo existe e está público.'
          );
        } else if (response.status === 401 || response.status === 403) {
          setError(
            'Este vídeo está privado ou com incorporação desativada pelo canal.'
          );
        } else {
          setError(
            'O serviço público oEmbed do YouTube retornou um erro temporário. Tente novamente em instantes.'
          );
        }
        return;
      }

      const data = (await response.json()) as {
        title?: string;
        author_name?: string;
        author_url?: string;
        thumbnail_url?: string;
      };

      if (!data || typeof data.title !== 'string') {
        setError('A resposta do YouTube não trouxe título válido para este link.');
        return;
      }

      const nextPreview: OembedPreview = {
        url: normalizedUrl,
        title: data.title,
        authorName: typeof data.author_name === 'string' ? data.author_name : 'Canal não informado',
        authorUrl:
          typeof data.author_url === 'string' && isValidSafeUrl(data.author_url)
            ? sanitizeUrl(data.author_url)
            : '',
        thumbnailUrl:
          typeof data.thumbnail_url === 'string' && isValidSafeUrl(data.thumbnail_url)
            ? sanitizeUrl(data.thumbnail_url)
            : '',
      };

      setPreview(nextPreview);
      setFactNote(`Referência de vídeo: ${nextPreview.title} (canal ${nextPreview.authorName}).`);
    } catch {
      setError(
        'Não foi possível consultar o oEmbed público do YouTube agora. Verifique sua conexão ou se o navegador bloqueou a requisição, e se preferir cadastre a fonte manualmente abaixo.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSave() {
    if (!preview) return;
    const newItem: SourceFactItem = {
      id: createId('src'),
      fato: factNote.trim() || `Vídeo: ${preview.title}`,
      fonte: `${preview.authorName} (YouTube)`,
      url: preview.url,
      data: getTodayISO(),
      status: 'pendente',
    };
    onSaveAsSource(newItem);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  }

  return (
    <section className="rounded-xl border border-[#1c2940] bg-[#0b1120] p-5 sm:p-6 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Youtube className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-white">
            Buscar dados de vídeo do YouTube (oEmbed público)
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Consulta gratuita e sem chave ao endereço público do YouTube para trazer título, canal e miniatura.
        </p>
      </div>

      <form onSubmit={handleFetch} className="flex flex-col sm:flex-row gap-2.5">
        <label htmlFor="yt-oembed-url" className="sr-only">
          Link público de vídeo do YouTube
        </label>
        <input
          id="yt-oembed-url"
          type="text"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            if (error) setError('');
          }}
          placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..."
          className="flex-1 min-h-11 rounded-lg border border-[#1c2940] bg-[#060911] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Buscando...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden="true" />
              Buscar dados do vídeo
            </>
          )}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {preview && (
        <div className="rounded-lg border border-[#24344f] bg-[#060911] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:w-48 aspect-video shrink-0 overflow-hidden rounded-lg border border-[#1c2940] bg-[#0b1120] flex items-center justify-center">
              {preview.thumbnailUrl && !thumbError ? (
                <img
                  src={preview.thumbnailUrl}
                  alt={`Miniatura do vídeo ${preview.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate-500 text-xs p-2 text-center">
                  <Youtube className="h-6 w-6 text-slate-600" aria-hidden="true" />
                  <span>Miniatura indisponível</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="text-sm font-semibold text-white leading-snug">
                {preview.title}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                <span>Canal:</span>
                {preview.authorUrl ? (
                  <a
                    href={preview.authorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-sky-400 hover:text-sky-300 hover:underline inline-flex items-center gap-1"
                  >
                    {preview.authorName}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="font-medium text-slate-100">{preview.authorName}</span>
                )}
                <span aria-hidden="true" className="text-slate-600">·</span>
                <a
                  href={preview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 hover:text-sky-300 hover:underline inline-flex items-center gap-1"
                >
                  Abrir vídeo
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-1 pt-1">
                <label htmlFor="yt-fact-note" className="block text-xs font-medium text-slate-400">
                  Descrição editável para salvar como fonte
                </label>
                <input
                  id="yt-fact-note"
                  type="text"
                  value={factNote}
                  onChange={(e) => setFactNote(e.target.value)}
                  className="w-full min-h-10 rounded-lg border border-[#1c2940] bg-[#0b1120] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-400"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#152136]">
            {savedSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <Check className="h-4 w-4" aria-hidden="true" />
                Salvo na lista de Fontes e fatos!
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                O registro será salvo como Pendente para você editar e conferir depois.
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
              Salvar como fonte
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
