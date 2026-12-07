export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string }
  | { type: 'assetImage'; alt: string; assetId: string }
  | { type: 'blockedExternalImage'; alt: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; tokens: InlineToken[] }
  | { type: 'paragraph'; tokens: InlineToken[] }
  | { type: 'list'; ordered: boolean; items: InlineToken[][] }
  | { type: 'blockquote'; tokens: InlineToken[] }
  | { type: 'codeblock'; code: string }
  | { type: 'image'; alt: string; assetId: string }
  | { type: 'blockedExternalImage'; alt: string };

const ASSET_REF_REGEX = /!\[[^\]]*\]\(asset:([a-zA-Z0-9-]+)\)/g;

/**
 * Extracts unique local asset IDs referenced in Markdown as ![...](asset:ASSET_ID).
 */
export function parseAssetReferences(markdown: string): string[] {
  const seen = new Set<string>();
  const matches = markdown.matchAll(ASSET_REF_REGEX);
  for (const match of matches) {
    const assetId = match[1]?.trim();
    if (assetId) {
      seen.add(assetId);
    }
  }
  return Array.from(seen);
}

export function isSafeLinkUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))|(`([^`]+)`)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)/g;

  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, index) });
    }

    if (match[1]) {
      // Image syntax: ![alt](src)
      const alt = match[2] ?? '';
      const src = (match[3] ?? '').trim();
      if (src.startsWith('asset:')) {
        const assetId = src.slice('asset:'.length).trim();
        if (/^[a-zA-Z0-9-]+$/.test(assetId)) {
          tokens.push({ type: 'assetImage', alt, assetId });
        } else {
          tokens.push({ type: 'blockedExternalImage', alt });
        }
      } else {
        // Strictly block external image links
        tokens.push({ type: 'blockedExternalImage', alt });
      }
    } else if (match[4]) {
      // Link syntax: [label](href)
      const label = match[5] ?? '';
      const href = (match[6] ?? '').trim();
      if (isSafeLinkUrl(href)) {
        tokens.push({ type: 'link', label, href });
      } else {
        tokens.push({ type: 'text', value: label });
      }
    } else if (match[7]) {
      tokens.push({ type: 'code', value: match[8] ?? '' });
    } else if (match[9]) {
      tokens.push({ type: 'strong', value: match[10] ?? '' });
    } else if (match[11]) {
      tokens.push({ type: 'em', value: match[12] ?? '' });
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      i += 1; // skip closing ```
      blocks.push({ type: 'codeblock', code: codeLines.join('\n') });
      continue;
    }

    // Standalone image line
    const standaloneImageMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (standaloneImageMatch) {
      const alt = standaloneImageMatch[1] ?? '';
      const src = (standaloneImageMatch[2] ?? '').trim();
      if (src.startsWith('asset:')) {
        const assetId = src.slice('asset:'.length).trim();
        if (/^[a-zA-Z0-9-]+$/.test(assetId)) {
          blocks.push({ type: 'image', alt, assetId });
        } else {
          blocks.push({ type: 'blockedExternalImage', alt });
        }
      } else {
        blocks.push({ type: 'blockedExternalImage', alt });
      }
      i += 1;
      continue;
    }

    // Headings (# to ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(6, Math.max(1, headingMatch[1].length)) as
        | 1
        | 2
        | 3
        | 4
        | 5
        | 6;
      blocks.push({
        type: 'heading',
        level,
        tokens: parseInlineTokens(headingMatch[2]),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineTokens(quoteLines.join(' ')),
      });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? '')) {
        const content = (lines[i] ?? '').replace(/^\s*[-*+]\s+/, '');
        items.push(parseInlineTokens(content));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? '')) {
        const content = (lines[i] ?? '').replace(/^\s*\d+\.\s+/, '');
        items.push(parseInlineTokens(content));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const nextLine = lines[i] ?? '';
      const nextTrimmed = nextLine.trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith('```') ||
        /^#{1,6}\s+/.test(nextTrimmed) ||
        nextTrimmed.startsWith('>') ||
        /^[-*+]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed) ||
        /^!\[([^\]]*)\]\(([^)\s]+)\)$/.test(nextTrimmed)
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        tokens: parseInlineTokens(paraLines.join(' ')),
      });
    }
  }

  return blocks;
}
