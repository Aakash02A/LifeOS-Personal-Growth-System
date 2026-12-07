import { ArrowLeft, Check, FilePlus2, FileText, Pencil, Star } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { useDocs } from '../hooks/useDocs';
import { filterDocs } from '../services/docsService';

export function CategoryView() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const {
    categories,
    docs,
    renameCategory,
    deleteCategory,
    toggleFavourite,
  } = useDocs();

  const category = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );

  const categoryDocs = useMemo(
    () => (categoryId ? filterDocs(docs, { categoryId }) : []),
    [docs, categoryId],
  );

  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  if (!category) {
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
            Category not found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This category may have been removed.
          </p>
        </div>
      </section>
    );
  }

  const startRename = () => {
    setNameInput(category.name);
    setDescInput(category.description);
    setActionError(null);
    setRenaming(true);
  };

  const handleRenameSubmit = (e: FormEvent) => {
    e.preventDefault();
    try {
      renameCategory(category.id, nameInput, descInput);
      setRenaming(false);
      setActionError(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not rename category.');
    }
  };

  const handleDeleteCategory = () => {
    try {
      deleteCategory(category.id);
      navigate('/docs');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete category.');
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Docs
        </Link>
      </div>

      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {renaming ? (
          <form onSubmit={handleRenameSubmit} className="flex-1 max-w-lg space-y-3">
            <input
              type="text"
              required
              maxLength={120}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              aria-label="Category name"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-base font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              maxLength={300}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              aria-label="Category description"
              placeholder="Short description"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {category.name}
            </h1>
            {category.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {category.description}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!renaming && (
            <button
              type="button"
              onClick={startRename}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Rename
            </button>
          )}

          {!category.isDefault && (
            <ConfirmDeleteButton
              label={`Delete category ${category.name}`}
              onConfirm={handleDeleteCategory}
            />
          )}

          <Link
            to={`/docs/new?categoryId=${category.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New Document
          </Link>
        </div>
      </header>

      {actionError && (
        <p role="alert" className="text-xs sm:text-sm font-medium text-red-600 dark:text-red-400">
          {actionError}
        </p>
      )}

      {categoryDocs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <FileText className="h-7 w-7 mx-auto text-slate-400" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No documents in {category.name} yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create a guide, checklist, or personal notes for this area.
            </p>
          </div>
          <div>
            <Link
              to={`/docs/new?categoryId=${category.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New Document
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {categoryDocs.map((doc) => {
            const firstLine =
              doc.content
                .split('\n')
                .map((l) => l.replace(/^#+\s*/, '').trim())
                .find((l) => l.length > 0) ?? '';
            return (
              <div
                key={doc.id}
                className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <Link to={`/docs/${doc.id}`} className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 truncate">
                    {doc.title}
                  </h2>
                  {firstLine && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {firstLine}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    Updated {new Date(doc.updatedAt).toLocaleString()}
                  </p>
                </Link>

                <button
                  type="button"
                  onClick={() => toggleFavourite(doc.id)}
                  aria-label={
                    doc.isFavourite ? 'Remove from favourites' : 'Add to favourites'
                  }
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-amber-500 transition-colors shrink-0"
                >
                  <Star
                    className={`h-4 w-4 ${doc.isFavourite ? 'fill-amber-500 text-amber-500' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
