import { BookMarked, Check, Pencil, Plus, Star, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import { computeBooksFinishedInYear } from '../services/learnScore';
import type { UpsertReadingInput } from '../services/learnService';
import type { ReadingItem, ReadingStatus, SkillLevel } from '../types';

interface ReadingTabProps {
  readingItems: ReadingItem[];
  onSaveBook: (input: UpsertReadingInput) => void;
  onLogPages: (id: string, nextPagesRead: number) => void;
  onToggleReadToday: (id: string) => void;
  onDeleteBook: (id: string) => void;
}

const STATUS_LABELS: Record<ReadingStatus, string> = {
  to_read: 'To Read',
  reading: 'Reading',
  finished: 'Finished',
};

export function ReadingTab({
  readingItems,
  onSaveBook,
  onLogPages,
  onToggleReadToday,
  onDeleteBook,
}: ReadingTabProps) {
  const today = getLocalDateString();
  const currentYear = new Date().getFullYear();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('250');
  const [pagesRead, setPagesRead] = useState('0');
  const [status, setStatus] = useState<ReadingStatus>('reading');
  const [rating, setRating] = useState<SkillLevel | null>(null);
  const [finishedDate, setFinishedDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | ReadingStatus>('all');

  const finishedThisYear = useMemo(
    () => computeBooksFinishedInYear(readingItems, currentYear),
    [readingItems, currentYear],
  );

  const visibleBooks = useMemo(() => {
    if (statusFilter === 'all') return readingItems;
    return readingItems.filter((b) => b.status === statusFilter);
  }, [readingItems, statusFilter]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAuthor('');
    setTotalPages('250');
    setPagesRead('0');
    setStatus('reading');
    setRating(null);
    setFinishedDate(today);
    setNotes('');
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const total = Math.round(Number(totalPages));
    const read = status === 'finished' ? total : Math.round(Number(pagesRead));

    if (!trimmedTitle) {
      setFormError('Enter a book title.');
      return;
    }
    if (!Number.isFinite(total) || total < 1 || total > 10000) {
      setFormError('Total pages must be between 1 and 10,000.');
      return;
    }
    if (!Number.isFinite(read) || read < 0 || read > total) {
      setFormError(`Pages read must be between 0 and ${total}.`);
      return;
    }

    onSaveBook({
      id: editingId ?? undefined,
      title: trimmedTitle,
      author,
      totalPages: total,
      pagesRead: read,
      status,
      rating,
      notes,
      finishedDate: status === 'finished' ? finishedDate || today : null,
    });
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Books Finished This Year Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <BookMarked className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Books Finished in {currentYear}
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {finishedThisYear.length}{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                {finishedThisYear.length === 1 ? 'book' : 'books'}
              </span>
            </p>
          </div>
        </div>

        {finishedThisYear.length > 0 && (
          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            {finishedThisYear.slice(0, 4).map((b) => (
              <span
                key={b.id}
                className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-[180px]"
              >
                {b.title}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Book Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Book' : 'Add Book'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <label
              htmlFor="book-title"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Book Title
            </label>
            <input
              id="book-title"
              type="text"
              maxLength={180}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Pragmatic Programmer"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="book-author"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Author (optional)
            </label>
            <input
              id="book-author"
              type="text"
              maxLength={120}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. David Thomas"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="book-status"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Status
            </label>
            <select
              id="book-status"
              value={status}
              onChange={(e) => {
                const next = e.target.value as ReadingStatus;
                setStatus(next);
                if (next === 'finished') {
                  setPagesRead(totalPages);
                }
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="to_read">To Read</option>
              <option value="reading">Reading</option>
              <option value="finished">Finished</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="book-pages-read"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Pages Read
            </label>
            <input
              id="book-pages-read"
              type="number"
              min={0}
              max={10000}
              disabled={status === 'finished'}
              value={status === 'finished' ? totalPages : pagesRead}
              onChange={(e) => {
                setPagesRead(e.target.value);
                if (formError) setFormError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="book-total-pages"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Total Pages
            </label>
            <input
              id="book-total-pages"
              type="number"
              min={1}
              max={10000}
              value={totalPages}
              onChange={(e) => {
                setTotalPages(e.target.value);
                if (formError) setFormError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Rating (optional)
            </span>
            <div role="group" aria-label="Book rating" className="flex items-center gap-1">
              {([1, 2, 3, 4, 5] as const).map((r) => {
                const active = rating !== null && r <= rating;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRating((prev) => (prev === r ? null : r))}
                    aria-label={`Rate ${r} out of 5`}
                    aria-pressed={rating === r}
                    className={`min-h-[38px] flex-1 rounded-md border flex items-center justify-center transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-500'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {status === 'finished' && (
            <div>
              <label
                htmlFor="book-finished-date"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Finished Date
              </label>
              <input
                id="book-finished-date"
                type="date"
                value={finishedDate}
                onChange={(e) => setFinishedDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="book-notes"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Notes / Takeaways (optional)
          </label>
          <textarea
            id="book-notes"
            rows={2}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key takeaways or quotes..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {editingId ? 'Save Book' : 'Add Book'}
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter reading list by status"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {(['all', 'reading', 'to_read', 'finished'] as const).map((item) => {
            const active = statusFilter === item;
            const label = item === 'all' ? 'All' : STATUS_LABELS[item];
            return (
              <button
                key={item}
                type="button"
                onClick={() => setStatusFilter(item)}
                aria-pressed={active}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {visibleBooks.length} {visibleBooks.length === 1 ? 'book' : 'books'}
        </span>
      </div>

      {/* Books List */}
      <div className="space-y-3">
        {visibleBooks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {readingItems.length === 0
                ? 'Your reading list is empty'
                : 'No books match this status'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add books above and log daily reading progress to count toward your Knowledge pillar score.
            </p>
          </div>
        ) : (
          visibleBooks.map((book) => {
            const percent = Math.round(
              (Math.min(book.pagesRead, book.totalPages) / Math.max(1, book.totalPages)) *
                100,
            );
            const readToday =
              book.readDates.includes(today) || book.finishedDate === today;

            return (
              <div
                key={book.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                        {book.title}
                      </h3>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          book.status === 'finished'
                            ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                            : book.status === 'reading'
                              ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {STATUS_LABELS[book.status]}
                      </span>
                      {book.rating !== null && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-xs text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          {book.rating}/5
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {[book.author || null, book.finishedDate ? `Finished ${book.finishedDate}` : null]
                        .filter(Boolean)
                        .join(' · ') || 'No author specified'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleReadToday(book.id)}
                      aria-pressed={readToday}
                      className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                        readToday
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {readToday ? 'Read today' : 'Mark read'}
                    </button>

                    {book.status !== 'finished' && (
                      <button
                        type="button"
                        onClick={() => onLogPages(book.id, book.pagesRead + 15)}
                        className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        +15p
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(book.id);
                        setTitle(book.title);
                        setAuthor(book.author);
                        setTotalPages(String(book.totalPages));
                        setPagesRead(String(book.pagesRead));
                        setStatus(book.status);
                        setRating(book.rating);
                        setFinishedDate(book.finishedDate ?? today);
                        setNotes(book.notes);
                        setFormError(null);
                      }}
                      aria-label={`Edit "${book.title}"`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <ConfirmDeleteButton
                      onConfirm={() => {
                        if (editingId === book.id) resetForm();
                        onDeleteBook(book.id);
                      }}
                      label={`Delete book "${book.title}"`}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${book.title} reading progress`}
                    className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        book.status === 'finished'
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {book.pagesRead}/{book.totalPages} p ({percent}%)
                  </span>
                </div>

                {book.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5 whitespace-pre-wrap break-words">
                    {book.notes}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
