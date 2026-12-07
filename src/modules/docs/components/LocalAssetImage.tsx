import { ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { assetStore } from '../../../storage';

interface LocalAssetImageProps {
  assetId: string;
  alt: string;
  onEnlarge?: (src: string, alt: string) => void;
}

export function LocalAssetImage({ assetId, alt, onEnlarge }: LocalAssetImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;
    setStatus('loading');
    setObjectUrl(null);

    assetStore
      .getUrl(assetId)
      .then((url) => {
        if (cancelled) {
          if (url && typeof URL !== 'undefined') {
            URL.revokeObjectURL(url);
          }
          return;
        }
        if (!url) {
          setStatus('missing');
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('missing');
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl && typeof URL !== 'undefined') {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [assetId]);

  if (status === 'loading') {
    return (
      <div className="my-3 h-40 w-full max-w-md animate-pulse rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60" />
    );
  }

  if (status === 'missing' || !objectUrl) {
    return (
      <div className="my-3 inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
        <ImageOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Image missing{alt ? `: ${alt}` : ''}</span>
      </div>
    );
  }

  return (
    <figure className="my-4">
      <button
        type="button"
        onClick={() => onEnlarge?.(objectUrl, alt)}
        className="group block text-left rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label={alt ? `Enlarge image: ${alt}` : 'Enlarge image'}
      >
        <img
          src={objectUrl}
          alt={alt || 'Document image'}
          className="max-h-[420px] w-auto max-w-full object-contain transition-transform group-hover:scale-[1.01]"
        />
      </button>
      {alt && (
        <figcaption className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}
