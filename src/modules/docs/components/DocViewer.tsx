import { ArrowLeft, Pencil, Star } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { useDocs } from '../hooks/useDocs';
import { MarkdownRenderer } from './MarkdownRenderer';

export function DocViewer() {
  const { docId } = useParams<{ docId: string }>();
  const navigate = useNavigate();
  const { categories, docs, toggleFavourite, deleteDoc } = useDocs();

  const doc = useMemo(
    () => docs.find((d) => d.id === docId) ?? null,
    [docs, docId],
  );

  const category = useMemo(
    () => (doc ? categories.find((c) => c.id === doc.categoryId) ?? null : null),
    [categories, doc],
  );

  if (!doc) {
    return (
      <section className="space-y-4">
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Docs
        </Link>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
          <p className="text-base font-medium text-slate-900 dark:text-slate-100">
            Document not found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This document may have been deleted.
          </p>
        </div>
      </section>
    );
  }

  const handleDelete = async () => {
    const returnPath = category ? `/docs/category/${category.id}` : '/docs';
    await deleteDoc(doc.id);
    navigate(returnPath);
  };

  return (
    <article className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
        <Link
          to={category ? `/docs/category/${category.id}` : '/docs'}
          className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {category ? category.name : 'Docs'}
        </Link>
      </div>

      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 break-words">
            {doc.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {category && (
              <Link
                to={`/docs/category/${category.id}`}
                className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
              >
                {category.name}
              </Link>
            )}
            <span className="tabular-nums">
              Updated {new Date(doc.updatedAt).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => toggleFavourite(doc.id)}
            aria-label={doc.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
            aria-pressed={doc.isFavourite}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-amber-500 transition-colors"
          >
            <Star
              className={`h-4 w-4 ${doc.isFavourite ? 'fill-amber-500 text-amber-500' : ''}`}
              aria-hidden="true"
            />
          </button>

          <Link
            to={`/docs/${doc.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Link>

          <ConfirmDeleteButton
            label={`Delete document ${doc.title}`}
            onConfirm={() => {
              void handleDelete();
            }}
          />
        </div>
      </header>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <MarkdownRenderer content={doc.content} />
      </div>
    </article>
  );
}
