import { BookOpen, Lock, Pencil, Plus, Search, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import { filterJournalEntries, getAllJournalTags } from '../services/mindScore';
import type { UpsertJournalInput } from '../services/mindService';
import type { JournalEntry } from '../types';

interface JournalTabProps {
  entries: JournalEntry[];
  isAppLocked: boolean;
  onSaveEntry: (input: UpsertJournalInput) => void;
  onDeleteEntry: (id: string) => void;
}

export function JournalTab({
  entries,
  isAppLocked,
  onSaveEntry,
  onDeleteEntry,
}: JournalTabProps) {
  const today = getLocalDateString();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('');

  const allTags = useMemo(() => getAllJournalTags(entries), [entries]);
  const filteredEntries = useMemo(
    () => filterJournalEntries(entries, searchQuery, selectedTag),
    [entries, searchQuery, selectedTag],
  );

  if (isAppLocked) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
        <Lock className="h-6 w-6 mx-auto text-slate-400" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          Journal entries are hidden while screen lock is active.
        </p>
      </div>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setDate(today);
    setTitle('');
    setBody('');
    setTagsInput('');
    setFormError(null);
  };

  const handleStartEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setTitle(entry.title);
    setBody(entry.body);
    setTagsInput(entry.tags.join(', '));
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!date) {
      setFormError('Date is required.');
      return;
    }
    if (!trimmedTitle) {
      setFormError('Enter a journal title.');
      return;
    }
    if (!trimmedBody) {
      setFormError('Write your journal entry before saving.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSaveEntry({
      id: editingId ?? undefined,
      date,
      title: trimmedTitle,
      body: trimmedBody,
      tags: parsedTags,
    });

    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Create / Edit Journal Entry */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Journal Entry' : 'New Journal Entry'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="journal-title"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Title
            </label>
            <input
              id="journal-title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Evening reflection"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="journal-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Date
            </label>
            <input
              id="journal-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="journal-body"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Entry
          </label>
          <textarea
            id="journal-body"
            rows={5}
            maxLength={10000}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Write freely — thoughts, clarity, what went well, what needs attention..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor="journal-tags"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Tags (comma-separated, optional)
          </label>
          <input
            id="journal-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g. clarity, work, gratitude"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Save Changes' : 'Save Entry'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Search & Tag Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search journal by keyword or tag..."
            aria-label="Search journal entries"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={selectedTag}
          onChange={(e) => setSelectedTag(e.target.value)}
          aria-label="Filter journal entries by tag"
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All tags</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>
              #{tag}
            </option>
          ))}
        </select>
      </div>

      {/* Entries List */}
      <div className="space-y-4">
        {filteredEntries.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {entries.length === 0
                ? 'No journal entries yet'
                : 'No entries match your search'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {entries.length === 0
                ? 'Write your first entry above to start building your private journal.'
                : 'Try clearing the keyword or tag filter.'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <BookOpen
                    className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-1 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 break-words">
                      {entry.title}
                    </h3>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {entry.date}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(entry)}
                    aria-label={`Edit "${entry.title}"`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <ConfirmDeleteButton
                    onConfirm={() => {
                      if (editingId === entry.id) resetForm();
                      onDeleteEntry(entry.id);
                    }}
                    label={`Delete journal entry "${entry.title}"`}
                  />
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed break-words">
                {entry.body}
              </p>

              {entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {entry.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTag((prev) => (prev === tag ? '' : tag))
                      }
                      className={`px-2 py-0.5 rounded-md text-xs font-medium transition-colors ${
                        selectedTag === tag
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
