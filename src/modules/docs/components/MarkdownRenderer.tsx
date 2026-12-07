import { ExternalLink, X } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  parseMarkdownBlocks,
  type InlineToken,
  type MarkdownBlock,
} from '../services/markdown';
import { LocalAssetImage } from './LocalAssetImage';

interface MarkdownRendererProps {
  content: string;
}

function renderInlineTokens(
  tokens: InlineToken[],
  onEnlarge: (src: string, alt: string) => void,
): ReactNode[] {
  return tokens.map((token, idx) => {
    switch (token.type) {
      case 'text':
        return <Fragment key={idx}>{token.value}</Fragment>;
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
            {token.value}
          </strong>
        );
      case 'em':
        return (
          <em key={idx} className="italic">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:text-slate-200"
          >
            {token.value}
          </code>
        );
      case 'link': {
        const isExternal = /^https?:\/\//i.test(token.href);
        return (
          <a
            key={idx}
            href={token.href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300"
          >
            <span>{token.label}</span>
            {isExternal && <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />}
          </a>
        );
      }
      case 'assetImage':
        return (
          <LocalAssetImage
            key={`${token.assetId}-${idx}`}
            assetId={token.assetId}
            alt={token.alt}
            onEnlarge={onEnlarge}
          />
        );
      case 'blockedExternalImage':
        return (
          <span
            key={idx}
            className="inline-block rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2 py-0.5 text-xs text-slate-500 dark:text-slate-400"
          >
            External image disabled{token.alt ? ` (${token.alt})` : ''}
          </span>
        );
      default:
        return null;
    }
  });
}

function renderBlock(
  block: MarkdownBlock,
  index: number,
  onEnlarge: (src: string, alt: string) => void,
): ReactNode {
  switch (block.type) {
    case 'heading': {
      const children = renderInlineTokens(block.tokens, onEnlarge);
      if (block.level === 1) {
        return (
          <h2
            key={index}
            className="mt-6 first:mt-0 text-xl font-semibold text-slate-900 dark:text-slate-100"
          >
            {children}
          </h2>
        );
      }
      if (block.level === 2) {
        return (
          <h3
            key={index}
            className="mt-5 first:mt-0 text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {children}
          </h3>
        );
      }
      return (
        <h4
          key={index}
          className="mt-4 first:mt-0 text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          {children}
        </h4>
      );
    }
    case 'paragraph':
      return (
        <p key={index} className="text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300">
          {renderInlineTokens(block.tokens, onEnlarge)}
        </p>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      const listClass = block.ordered ? 'list-decimal' : 'list-disc';
      return (
        <Tag
          key={index}
          className={`${listClass} pl-6 space-y-1.5 text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300`}
        >
          {block.items.map((itemTokens, itemIdx) => (
            <li key={itemIdx}>{renderInlineTokens(itemTokens, onEnlarge)}</li>
          ))}
        </Tag>
      );
    }
    case 'blockquote':
      return (
        <blockquote
          key={index}
          className="border-l-4 border-slate-300 dark:border-slate-700 pl-4 py-1 text-sm sm:text-base italic text-slate-600 dark:text-slate-400"
        >
          {renderInlineTokens(block.tokens, onEnlarge)}
        </blockquote>
      );
    case 'codeblock':
      return (
        <pre
          key={index}
          className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3.5 font-mono text-xs text-slate-800 dark:text-slate-200"
        >
          <code>{block.code}</code>
        </pre>
      );
    case 'image':
      return (
        <LocalAssetImage
          key={`${block.assetId}-${index}`}
          assetId={block.assetId}
          alt={block.alt}
          onEnlarge={onEnlarge}
        />
      );
    case 'blockedExternalImage':
      return (
        <div
          key={index}
          className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400"
        >
          External image links are disabled{block.alt ? `: ${block.alt}` : ''}
        </div>
      );
    default:
      return null;
  }
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(content), [content]);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightbox]);

  if (blocks.length === 0) {
    return (
      <p className="text-sm italic text-slate-500 dark:text-slate-400">
        No content written yet.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {blocks.map((block, index) =>
          renderBlock(block, index, (src, alt) => setLightbox({ src, alt })),
        )}
      </div>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt || 'Enlarged image'}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl max-h-[90vh] flex flex-col items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close enlarged image"
              className="self-end rounded-lg bg-slate-900/90 text-white p-2 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={lightbox.src}
              alt={lightbox.alt || 'Enlarged document image'}
              className="max-h-[82vh] max-w-full rounded-lg object-contain bg-slate-900"
            />
            {lightbox.alt && (
              <p className="text-xs text-slate-200">{lightbox.alt}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
