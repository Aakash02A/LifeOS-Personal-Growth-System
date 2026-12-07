import {
  Check,
  FilePlus2,
  FileText,
  FolderPlus,
  Pencil,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useDocs } from '../hooks/useDocs';
import {
  countDocsByCategory,
  filterDocs,
  getRecentlyUpdatedDocs,
} from '../services/docsService';
import type { DocCategory } from '../types';

export function DocsHome() {
  const { categories, docs, addCategory, renameCategory, toggleFavourite } = useDocs();

  const [query, setQuery] = useState('');
  const [favouritesOnly, setFavouritesOnly] = useState(false);

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');
  const [editCatError, setEditCatError] = useState<string | null>(null);

  const categoryById = useMemo(() => {
    const map = new Map<string, DocCategory>();
    for (const cat of categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const docCounts = useMemo(() => countDocsByCategory(docs), [docs]);
  const recentDocs = useMemo(() => getRecentlyUpdatedDocs(docs, 5), [docs]);

  const isFiltering = Boolean(query.trim()) || favouritesOnly;
  const filteredDocs = useMemo(
    () => (isFiltering ? filterDocs(docs, { query, favouritesOnly }) : []),
    [docs, isFiltering, query, favouritesOnly],
  );

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    try {
      addCategory(newCatName, newCatDesc);
      setNewCatName('');
      setNewCatDesc('');
      setCatError(null);
      setShowAddCategory(false);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Could not add category.');
    }
  };

  const startRenameCategory = (cat: DocCategory) => {
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
    setEditCatDesc(cat.description);
    setEditCatError(null);
  };

  const handleSaveRename = (e: FormEvent, categoryId: string) => {
    e.preventDefault();
    try {
      renameCategory(categoryId, editCatName, editCatDesc);
      setEditingCatId(null);
      setEditCatError(null);
    } catch (err) {
      setEditCatError(err instanceof Error ? err.message : 'Could not rename category.');
    }
  };

  return (
    <section className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Docs
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your personal library of guides, playbooks, and notes across life areas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setShowAddCategory((prev) => !prev);
              setCatError(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            Add Category
          </button>

          <Link
            to="/docs/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New Document
          </Link>
        </div>
      </header>

      {/* Search & Favourites Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents by title or content..."
            aria-label="Search documents by title or content"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="button"
          onClick={() => setFavouritesOnly((prev) => !prev)}
          aria-pressed={favouritesOnly}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
            favouritesOnly
              ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Star
            className={`h-4 w-4 ${favouritesOnly ? 'fill-amber-500 text-amber-500' : ''}`}
            aria-hidden="true"
          />
          Favourites
        </button>
      </div>

      {/* Add Category Form */}
      {showAddCategory && (
        <form
          onSubmit={handleCreateCategory}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Custom Category
            </h2>
            <button
              type="button"
              onClick={() => setShowAddCategory(false)}
              aria-label="Close add category form"
              className="rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="new-cat-name"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Category Name
              </label>
              <input
                id="new-cat-name"
                type="text"
                required
                maxLength={120}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Creativity & Craft"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="new-cat-desc"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Short Description
              </label>
              <input
                id="new-cat-desc"
                type="text"
                maxLength={300}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="e.g. writing, sketching, side projects"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {catError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{catError}</p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Create Category
            </button>
            <button
              type="button"
              onClick={() => setShowAddCategory(false)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search / Favourites Results OR Recently Updated */}
      {isFiltering ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {favouritesOnly && !query.trim()
                ? 'Favourite Documents'
                : `Matching Documents (${filteredDocs.length})`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFavouritesOnly(false);
              }}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Clear filters
            </button>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
              <FileText className="h-6 w-6 mx-auto text-slate-400" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No documents match your filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try another search term or clear the Favourites filter.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDocs.map((doc) => {
                const cat = categoryById.get(doc.categoryId);
                return (
                  <div
                    key={doc.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <Link to={`/docs/${doc.id}`} className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                          {doc.title}
                        </span>
                        {cat && (
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                            {cat.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Updated {new Date(doc.updatedAt).toLocaleDateString()}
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
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recently Updated
          </h2>

          {recentDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Your personal library is empty
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pick a category below or create your first document to capture guides, principles, and personal standards.
                </p>
              </div>
              <Link
                to="/docs/new"
                className="self-start sm:self-center inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Write First Document
              </Link>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {recentDocs.map((doc) => {
                const cat = categoryById.get(doc.categoryId);
                return (
                  <div
                    key={doc.id}
                    className="p-3.5 sm:px-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <Link to={`/docs/${doc.id}`} className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                          {doc.title}
                        </span>
                        {cat && (
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                            {cat.name}
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums hidden sm:inline">
                        {new Date(doc.updatedAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFavourite(doc.id)}
                        aria-label={
                          doc.isFavourite ? 'Remove from favourites' : 'Add to favourites'
                        }
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-amber-500 transition-colors"
                      >
                        <Star
                          className={`h-4 w-4 ${doc.isFavourite ? 'fill-amber-500 text-amber-500' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Categories Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Categories
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const count = docCounts[cat.id] ?? 0;
            const isEditing = editingCatId === cat.id;

            if (isEditing) {
              return (
                <form
                  key={cat.id}
                  onSubmit={(e) => handleSaveRename(e, cat.id)}
                  className="rounded-xl border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={editCatName}
                    onChange={(e) => setEditCatName(e.target.value)}
                    aria-label="Category name"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    maxLength={300}
                    value={editCatDesc}
                    onChange={(e) => setEditCatDesc(e.target.value)}
                    aria-label="Category description"
                    placeholder="Short description"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {editCatError && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {editCatError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={cat.id}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/docs/category/${cat.id}`}
                    className="min-w-0 flex-1 space-y-1 focus:outline-none"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {cat.description || 'No description'}
                    </p>
                  </Link>

                  <button
                    type="button"
                    onClick={() => startRenameCategory(cat)}
                    aria-label={`Rename ${cat.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Link
                    to={`/docs/category/${cat.id}`}
                    className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {count} {count === 1 ? 'document' : 'documents'}
                  </Link>
                  {!cat.isDefault && (
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      Custom
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
