import {
  AlertCircle,
  ArrowLeft,
  Eye,
  FileCode2,
  ImagePlus,
  Save,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { assetStore } from '../../../storage';
import { generateId } from '../../../utils/id';
import { DOC_STARTER_TEMPLATE } from '../constants';
import { useDocs } from '../hooks/useDocs';
import { MarkdownRenderer } from './MarkdownRenderer';

export function DocEditor() {
  const { docId } = useParams<{ docId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categories, docs, saveDoc } = useDocs();

  const existingDoc = useMemo(
    () => (docId ? docs.find((d) => d.id === docId) ?? null : null),
    [docs, docId],
  );

  const isEditMode = Boolean(docId);
  const [draftId] = useState<string>(() => docId ?? generateId());

  const initialCategoryId = useMemo(() => {
    if (existingDoc) return existingDoc.categoryId;
    const requested = searchParams.get('categoryId');
    if (requested && categories.some((c) => c.id === requested)) {
      return requested;
    }
    return categories[0]?.id ?? '';
  }, [existingDoc, searchParams, categories]);

  const [title, setTitle] = useState(existingDoc?.title ?? '');
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [content, setContent] = useState(existingDoc?.content ?? '');
  const [isFavourite, setIsFavourite] = useState(existingDoc?.isFavourite ?? false);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');

  const [saveError, setSaveError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const sessionUploadedAssetIdsRef = useRef<string[]>([]);

  if (isEditMode && !existingDoc) {
    return (
      <section className="space-y-4">
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Docs
        </Link>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-base font-medium text-slate-900 dark:text-slate-100">
            Document not found
          </p>
        </div>
      </section>
    );
  }

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }

    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);

    requestAnimationFrame(() => {
      el.focus();
      const nextCursor = start + snippet.length;
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleImageFile = async (file: File) => {
    setImageError(null);
    setUploadingImage(true);
    try {
      const record = await assetStore.add(draftId, file);
      sessionUploadedAssetIdsRef.current.push(record.id);
      const caption = file.name.replace(/\.[^.]+$/, '') || 'image';
      insertAtCursor(`![${caption}](asset:${record.id})`);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : 'Could not save image locally. You can still save your document text.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
    if (!file) return;
    await handleImageFile(file);
  };

  const handlePaste = async (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (!imageItem) return;

    const file = imageItem.getAsFile();
    if (!file) return;

    e.preventDefault();
    await handleImageFile(file);
  };

  const handleUseTemplate = () => {
    if (!content.trim()) {
      setContent(DOC_STARTER_TEMPLATE);
      return;
    }
    insertAtCursor(`\n\n${DOC_STARTER_TEMPLATE}`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    try {
      const saved = saveDoc({
        id: draftId,
        title,
        categoryId,
        content,
        isFavourite,
      });
      navigate(`/docs/${saved.id}`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save document.');
    }
  };

  const handleCancel = async () => {
    if (!isEditMode && sessionUploadedAssetIdsRef.current.length > 0) {
      await assetStore.deleteByDoc(draftId).catch(() => {});
    }
    if (existingDoc) {
      navigate(`/docs/${existingDoc.id}`);
    } else if (categoryId) {
      navigate(`/docs/category/${categoryId}`);
    } else {
      navigate('/docs');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            void handleCancel();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
          {isEditMode ? 'Edit Document' : 'New Document'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="doc-title"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Title
            </label>
            <input
              id="doc-title"
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Morning Skincare Routine"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="doc-category"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Category
            </label>
            <select
              id="doc-category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Editor Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div
            role="group"
            aria-label="Editor view mode"
            className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setMode('edit')}
              aria-pressed={mode === 'edit'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                mode === 'edit'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              aria-pressed={mode === 'preview'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                mode === 'preview'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Use starter template
            </button>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploadingImage ? 'Processing...' : 'Insert image'}</span>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploadingImage}
                onChange={(e) => {
                  void handleImageInputChange(e);
                }}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => setIsFavourite((prev) => !prev)}
              aria-pressed={isFavourite}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isFavourite
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${isFavourite ? 'fill-amber-500 text-amber-500' : ''}`}
                aria-hidden="true"
              />
              Favourite
            </button>
          </div>
        </div>

        {imageError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{imageError}</span>
          </div>
        )}

        {mode === 'edit' ? (
          <div className="space-y-1.5">
            <label htmlFor="doc-content" className="sr-only">
              Document Markdown content
            </label>
            <textarea
              ref={textareaRef}
              id="doc-content"
              rows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onPaste={(e) => {
                void handlePaste(e);
              }}
              placeholder="Write in Markdown... Paste or insert PNG, JPEG, WebP, or GIF images (stored locally on this device)."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-3 font-mono text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports Markdown headings, lists, links, and local image uploads or pasted screenshots (max 10 MB, resized to 1600 px). External image URLs are disabled.
            </p>
          </div>
        ) : (
          <div className="min-h-[320px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-5">
            <MarkdownRenderer content={content} />
          </div>
        )}

        {saveError && (
          <p role="alert" className="text-xs sm:text-sm font-medium text-red-600 dark:text-red-400">
            {saveError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            disabled={!title.trim() || !categoryId}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Document
          </button>
          <button
            type="button"
            onClick={() => {
              void handleCancel();
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
