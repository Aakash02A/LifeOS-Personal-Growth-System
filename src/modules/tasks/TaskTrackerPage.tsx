import {
  Bell,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Clock3,
  GripVertical,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { getLocalDateString } from '../../utils/date';
import { generateId } from '../../utils/id';
import { ConfirmationModal, type ConfirmationModalOptions } from '../../components/ConfirmationModal';
import { useTaskTracker, type TaskInput } from './useTaskTracker';
import type { TaskPriority, TrackerTask, TrackerTaskStatus } from './types';

type InternalSection =
  | 'overview'
  | 'tasks'
  | 'trash'
  | 'settings';

type WorkspaceView = 'list' | 'kanban';

const SECTION_TABS: Array<{ key: InternalSection; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'trash', label: 'Trash' },
  { key: 'settings', label: 'Settings' },
];

const STATUS_LABELS: Record<TrackerTaskStatus, string> = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

const priorityStyles: Record<TaskPriority, string> = {
  high: 'bg-red-50 text-[#DC2626] dark:bg-red-950/40 dark:text-red-400',
  medium: 'bg-amber-50 text-[#D97706] dark:bg-amber-950/40 dark:text-amber-400',
  low: 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-300',
};

const TINT_BADGE = 'bg-[#E6F8EF] text-[#0B3D2E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#7FEBBB]';
const PRIMARY_BTN = 'bg-[#0E9F6E] text-white hover:bg-[#0B7D56] dark:bg-[#34D399] dark:text-[#0A110E] dark:hover:bg-[#6EE7B7]';

function isOverdue(task: TrackerTask, today = getLocalDateString()) {
  return task.status !== 'completed' && !task.trashedAt && !!task.dueDate && task.dueDate < today;
}

function formatDate(date: string | null) {
  if (!date) return 'No date';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(`${date}T12:00:00`),
  );
}

function formatTimeAgo(timestamp: string) {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 60_000));
  if (!Number.isFinite(elapsedMinutes) || elapsedMinutes < 1) return 'Just now';
  if (elapsedMinutes < 60) return `${elapsedMinutes} minute${elapsedMinutes === 1 ? '' : 's'} ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours} hour${elapsedHours === 1 ? '' : 's'} ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays} day${elapsedDays === 1 ? '' : 's'} ago`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function TaskTrackerPage() {
  const tracker = useTaskTracker();
  const [section, setSection] = useState<InternalSection>('overview');
  const [view, setView] = useState<WorkspaceView>('list');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [statusTab, setStatusTab] = useState<TrackerTaskStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'due' | 'priority' | 'title'>('newest');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TrackerTask | null>(null);
  const [details, setDetails] = useState<TrackerTask | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(new Date()));
  const [calendarMode, setCalendarMode] = useState<'month' | 'week'>('month');
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [chartRange, setChartRange] = useState<7 | 30>(30);
  const [notifiedReminderIds, setNotifiedReminderIds] = useState<Set<string>>(new Set());
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [tagError, setTagError] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationModalOptions | null>(null);

  const today = getLocalDateString();
  const activeTasks = tracker.tasks.filter((task) => !task.trashedAt);
  const trashedTasks = tracker.tasks.filter((task) => !!task.trashedAt);
  const focusTasks = activeTasks
    .filter((task) => task.status !== 'completed' && task.dueDate && task.dueDate <= today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const overdueTasks = focusTasks.filter((task) => isOverdue(task, today));

  useEffect(() => {
    if (details) {
      const updated = tracker.tasks.find((task) => task.id === details.id);
      if (!updated) setDetails(null);
      else setDetails(updated);
    }
  }, [tracker.tasks]);

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const now = Date.now();
    tracker.tasks.forEach((task) => {
      if (!task.reminder || task.status === 'completed' || task.trashedAt || notifiedReminderIds.has(task.id)) return;
      if (new Date(task.reminder).getTime() <= now) {
        new Notification(task.title, { body: task.description || 'Task reminder', tag: task.id });
        setNotifiedReminderIds((current) => new Set(current).add(task.id));
      }
    });
  }, [tracker.tasks, notifiedReminderIds]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = activeTasks.filter((task) => {
      if (query && !task.title.toLowerCase().includes(query) && !task.description.toLowerCase().includes(query) && !task.tags.some((tag) => tag.toLowerCase().includes(query))) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (statusTab !== 'all' && task.status !== statusTab) return false;
      if (categoryFilter !== 'all' && task.categoryId !== categoryFilter) return false;
      return true;
    });

    const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    result = [...result].sort((a, b) => {
      if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sort === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
      if (sort === 'title') return a.title.localeCompare(b.title);
      return (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31');
    });
    return result;
  }, [activeTasks, search, priorityFilter, statusTab, categoryFilter, sort]);

  const sectionTasks = filteredTasks;

  const openAdd = (dueDate?: string) => {
    setEditing(dueDate ? ({ dueDate } as TrackerTask) : null);
    setFormOpen(true);
  };

  const openEdit = (task: TrackerTask) => {
    setEditing(task);
    setDetails(null);
    setFormOpen(true);
  };

  const confirmDelete = (task: TrackerTask) => {
    setConfirmation({
      title: 'Move task to Trash?',
      message: `Move "${task.title}" to Trash? You can restore it later.`,
      confirmLabel: 'Move to Trash',
      onConfirm: () => tracker.trashTask(task.id),
    });
  };

  const changeTaskStatus = (task: TrackerTask, status: TrackerTaskStatus) => {
    if (status === 'completed' && task.status !== 'completed') {
      const incompleteCount = task.subtasks.filter((subtask) => !subtask.completed).length;
      if (incompleteCount > 0) {
        setConfirmation({
          title: 'Complete the subtasks first',
          message: `Complete all ${incompleteCount} remaining subtask${incompleteCount === 1 ? '' : 's'} before completing this task.`,
          kind: 'notice',
        });
        return;
      }
      setConfirmation({
        title: 'Complete this task?',
        message: `Mark "${task.title}" as completed?`,
        confirmLabel: 'Complete task',
        onConfirm: () => tracker.setStatus(task.id, status),
      });
      return;
    }
    tracker.setStatus(task.id, status);
  };

  const permanentlyDelete = (task: TrackerTask) => {
    setConfirmation({
      title: 'Permanently delete task?',
      message: `Permanently delete "${task.title}"? This cannot be undone.`,
      confirmLabel: 'Delete permanently',
      onConfirm: () => tracker.deleteTask(task.id),
    });
  };

  const quickCreateTask = (event: FormEvent) => {
    event.preventDefault();
    const title = quickTaskTitle.trim();
    if (!title) return;
    tracker.addTask({
      title,
      description: '',
      status: 'todo',
      priority: 'medium',
      categoryId: null,
      tags: [],
      subtasks: [],
      startDate: null,
      dueDate: null,
      dueTime: '',
      estimatedDuration: null,
      progress: 0,
      notes: '',
      reminder: null,
      recurrence: null,
    });
    setQuickTaskTitle('');
  };

  const addCategoryFromSettings = (event: FormEvent) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) {
      setCategoryError('Enter a category name before adding it.');
      return;
    }
    if (tracker.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      setCategoryError('A category with this name already exists.');
      return;
    }
    tracker.addCategory(name);
    setNewCategoryName('');
    setCategoryError('');
  };

  const addTagFromSettings = (event: FormEvent) => {
    event.preventDefault();
    const name = newTagName.trim().replace(/^#/, '');
    if (!name) {
      setTagError('Enter a tag name before adding it.');
      return;
    }
    if (tracker.tags.some((tag) => tag.name.toLowerCase() === name.toLowerCase())) {
      setTagError('A tag with this name already exists.');
      return;
    }
    tracker.addTag(name);
    setNewTagName('');
    setTagError('');
  };

  const completionPercent = activeTasks.length
    ? Math.round((activeTasks.filter((task) => task.status === 'completed').length / activeTasks.length) * 100)
    : 0;

  const renderTaskCard = (task: TrackerTask) => {
    const category = tracker.categories.find((item) => item.id === task.categoryId);
    return (
      <article
        key={task.id}
        draggable
        onDragStart={(event: DragEvent) => event.dataTransfer.setData('text/task-id', task.id)}
        onClick={() => setDetails(task)}
        className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-5 text-slate-900 dark:text-slate-100">{task.title}</h3>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={(event) => { event.stopPropagation(); openEdit(task); }} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label={`Edit ${task.title}`}>
              <MoreVertical className="h-4 w-4" />
            </button>
            <button type="button" onClick={(event) => { event.stopPropagation(); confirmDelete(task); }} className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30" aria-label={`Move ${task.title} to Trash`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
        {task.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{task.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityStyles[task.priority]}`}>
            {task.priority}
          </span>
          {category && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {category.name}
            </span>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className={isOverdue(task, today) ? 'font-semibold text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}>
            {isOverdue(task, today) ? 'Overdue · ' : ''}{formatDate(task.dueDate)}
          </span>
          {task.progress > 0 && <span className="text-slate-500">{task.progress}%</span>}
        </div>
        {task.progress > 0 && (
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-[#0E9F6E] dark:bg-[#34D399]" style={{ width: `${task.progress}%` }} />
          </div>
        )}
      </article>
    );
  };

  const renderKanban = (tasks: TrackerTask[]) => {
    const columns: TrackerTaskStatus[] = ['todo', 'in-progress', 'completed'];
    return (
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[760px] grid-cols-3 gap-4">
          {columns.map((status) => {
            const columnTasks = tasks.filter((task) => task.status === status);
            return (
              <section
                key={status}
                onDragOver={(event) => event.preventDefault()}
                onDragEnter={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const id = event.dataTransfer.getData('text/task-id');
                  if (id) {
                    const task = tracker.tasks.find((item) => item.id === id);
                    if (task) changeTaskStatus(task, status);
                  }
                }}
                className="min-h-64 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{STATUS_LABELS[status]}</h2>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{columnTasks.length}</span>
                  </div>
                  <button type="button" onClick={() => openAdd()} className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-[#0E9F6E] dark:hover:bg-slate-900 dark:hover:text-[#34D399]" aria-label={`Add task to ${STATUS_LABELS[status]}`}>
                    <CirclePlus className="h-4 w-4" />
                  </button>
                </div>
                <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                  {columnTasks.map(renderTaskCard)}
                  {columnTasks.length === 0 && (
                    <button type="button" onClick={() => openAdd()} className="flex min-h-20 w-full items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 hover:border-[#0E9F6E] hover:bg-[#E6F8EF]/60 dark:border-slate-700 dark:hover:border-[#34D399] dark:hover:bg-[rgba(52,211,153,0.08)]">
                      Add a task
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTable = (tasks: TrackerTask[]) => {
    const groups: Array<{ status: TrackerTaskStatus; label: string }> = [
      { status: 'todo', label: 'Pending Tasks' },
      { status: 'in-progress', label: 'In Progress' },
      { status: 'completed', label: 'Completed Tasks' },
    ];
    return (
      <div className="space-y-5">
        {groups.map(({ status, label }) => {
          const group = tasks.filter((task) => task.status === status);
          if (!group.length) return null;
          return (
            <section key={status} className="border-b border-slate-200 pb-5 last:border-0 dark:border-slate-800">
              <h2 className="mb-3 text-xs font-semibold text-slate-500">{label} ({group.length})</h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {group.map((task) => {
                  const category = tracker.categories.find((item) => item.id === task.categoryId);
                  const completedSubtasks = task.subtasks.filter((item) => item.completed).length;
                  return (
                    <article key={task.id} className={`group rounded-xl border bg-white p-4 shadow-xs transition-shadow hover:shadow-sm dark:bg-slate-900 ${isOverdue(task, today) ? 'border-red-300 dark:border-red-900' : 'border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={task.status === 'completed'} onChange={() => changeTaskStatus(task, task.status === 'completed' ? 'todo' : 'completed')} className="mt-1 h-4 w-4 shrink-0 accent-[#0E9F6E] dark:accent-[#34D399]" aria-label={`Mark ${task.title} complete`} />
                        <button type="button" onClick={() => setDetails(task)} className="min-w-0 flex-1 text-left">
                          <span className={`block truncate text-sm font-semibold ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-slate-100'}`}>{task.title}</span>
                          {task.description && <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-500 dark:text-slate-400">{task.description}</span>}
                        </button>
                        <span className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold ${priorityStyles[task.priority]}`}>{task.priority[0].toUpperCase() + task.priority.slice(1)}</span>
                      </div>
                      <div className="ml-7 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                        <span className={`inline-flex items-center gap-1 ${isOverdue(task, today) ? 'font-semibold text-red-600 dark:text-red-400' : 'text-slate-500'}`}>
                          {isOverdue(task, today) && <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />}
                          {task.dueDate ? `${formatDate(task.dueDate)}${isOverdue(task, today) ? ' (Overdue)' : ''}` : 'No due date'}
                        </span>
                        {task.subtasks.length > 0 && <span className="text-slate-500">{completedSubtasks}/{task.subtasks.length} subtasks</span>}
                        {category && <span className="text-slate-600 dark:text-slate-300">• {category.name}</span>}
                        {task.tags.map((tag) => <span key={tag} className={`rounded px-1.5 py-0.5 ${TINT_BADGE}`}>#{tag}</span>)}
                        <div className="ml-auto flex shrink-0 items-center gap-1">
                          <button type="button" onClick={() => openEdit(task)} aria-label={`Edit ${task.title}`} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"><MoreVertical className="h-4 w-4" /></button>
                          <button type="button" onClick={() => confirmDelete(task)} aria-label={`Move ${task.title} to Trash`} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
        {tasks.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500 dark:border-slate-700">No tasks match these filters.</div>}
      </div>
    );
  };

  const renderCalendar = (tasks: TrackerTask[]) => {
    const monthStart = startOfMonth(calendarMonth);
    const gridStart = new Date(monthStart);
    gridStart.setDate(1 - gridStart.getDay());
    const days = calendarMode === 'week'
      ? Array.from({ length: 7 }, (_, index) => { const date = new Date(gridStart); date.setDate(new Date(selectedDate + 'T12:00:00').getDate() - new Date(selectedDate + 'T12:00:00').getDay() + index); return date; })
      : Array.from({ length: 42 }, (_, index) => { const date = new Date(gridStart); date.setDate(gridStart.getDate() + index); return date; });

    return (
      <div className="flex h-full min-h-72 flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-1 border-b border-slate-200 px-2 py-2 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-0.5">
            <button type="button" onClick={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() - (calendarMode === 'month' ? 1 : 0), current.getDate()))} className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Previous calendar period"><ChevronLeft className="h-4 w-4" /></button>
            <h2 className="whitespace-nowrap text-xs font-semibold">{calendarMonth.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</h2>
            <button type="button" onClick={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + (calendarMode === 'month' ? 1 : 0), current.getDate()))} className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Next calendar period"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['month', 'week'] as const).map((mode) => <button key={mode} type="button" onClick={() => setCalendarMode(mode)} className={`rounded-md px-2 py-1 text-[10px] font-medium ${calendarMode === mode ? 'bg-white shadow-xs dark:bg-slate-900' : 'text-slate-500'}`}>{mode === 'month' ? 'Month' : 'Week'}</button>)}
          </div>
        </div>
        <div className="grid grid-cols-7">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="border-b border-slate-200 px-1 py-1 text-center text-[9px] font-semibold text-slate-500 dark:border-slate-800">{day}</div>)}
          {days.map((date) => {
            const dateKey = getLocalDateString(date);
            const dayTasks = tasks.filter((task) => task.dueDate === dateKey);
            const muted = date.getMonth() !== calendarMonth.getMonth();
            return (
              <button
                type="button"
                key={dateKey}
                aria-label={`${dateKey}${dayTasks.length ? `, ${dayTasks.length} task${dayTasks.length === 1 ? '' : 's'}` : ''}`}
                onClick={() => { setSelectedDate(dateKey); if (dayTasks.length) setDetails(dayTasks[0]); else openAdd(dateKey); }}
                className={`flex min-h-8 flex-col items-center justify-center gap-0.5 border-b border-r border-slate-200 p-0.5 text-center transition hover:bg-[#E6F8EF]/60 dark:border-slate-800 dark:hover:bg-[rgba(52,211,153,0.08)] ${muted ? 'bg-slate-50/60 text-slate-400 dark:bg-slate-950/40' : 'bg-white dark:bg-slate-950'}`}
              >
                <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${dateKey === today ? 'bg-[#0E9F6E] font-semibold text-white dark:bg-[#34D399] dark:text-[#0A110E]' : ''}`}>{date.getDate()}</span>
                {dayTasks.length > 0 && <span className="flex h-1 gap-0.5">{dayTasks.slice(0, 3).map((task) => <i key={task.id} title={task.title} className={`h-1 w-1 rounded-full ${task.status === 'completed' ? 'bg-[#0E9F6E] dark:bg-[#34D399]' : isOverdue(task, today) ? 'bg-red-500' : 'bg-[#0F5C44] dark:bg-[#12A474]'}`} />)}</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-auto flex items-center justify-between gap-1 px-2 py-1.5 text-[9px] text-slate-400"><span>{tasks.filter((task) => task.dueDate?.slice(0, 7) === `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}`).length} due</span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-[#0F5C44] dark:bg-[#12A474]" />Pending <i className="h-1.5 w-1.5 rounded-full bg-[#0E9F6E] dark:bg-[#34D399]" />Done <i className="h-1.5 w-1.5 rounded-full bg-red-500" />Late</span></div>
      </div>
    );
  };

  const renderAnalytics = () => {
    const trend = Array.from({ length: chartRange }, (_, index) => {
      const date = new Date(`${today}T12:00:00`);
      date.setDate(date.getDate() - (chartRange - 1 - index));
      const key = getLocalDateString(date);
      return {
        label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        created: tracker.tasks.filter((task) => task.createdAt.slice(0, 10) === key).length,
        completed: tracker.tasks.filter((task) => task.completedAt?.slice(0, 10) === key).length,
      };
    });
    const hasActivity = trend.some((item) => item.created > 0 || item.completed > 0);
    const maxTrend = Math.max(1, ...trend.flatMap((item) => [item.created, item.completed]));
    const makePoints = (key: 'created' | 'completed') => trend
      .map((item, index) => `${(index / Math.max(1, trend.length - 1)) * 700},${118 - (item[key] / maxTrend) * 100}`)
      .join(' ');
    return (
      <div className="flex h-full min-h-72 flex-col rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-semibold">Task performance</h2><p className="mt-1 text-xs text-slate-500">Created and completed each day</p></div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">{([7, 30] as const).map((range) => <button key={range} type="button" onClick={() => setChartRange(range)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${chartRange === range ? 'bg-white shadow-xs dark:bg-slate-900' : 'text-slate-500'}`}>{range} days</button>)}</div>
        </div>
        {hasActivity ? <div className="mt-3 flex flex-1 flex-col">
          <svg viewBox="0 0 700 140" role="img" aria-label={`${chartRange}-day task creation and completion trend`} className="min-h-28 w-full flex-1 overflow-visible">
            {[18, 68, 118].map((y) => <line key={y} x1="0" x2="700" y1={y} y2={y} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeDasharray="3 5" />)}
            <polyline points={makePoints('created')} fill="none" className="stroke-[#0F5C44] dark:stroke-[#12A474]" strokeWidth="2" strokeDasharray="5 4" />
            <polyline points={makePoints('completed')} fill="none" className="stroke-[#0E9F6E] dark:stroke-[#34D399]" strokeWidth="3" />
            {trend.map((item, index) => <circle key={item.label} cx={(index / Math.max(1, trend.length - 1)) * 700} cy={118 - (item.completed / maxTrend) * 100} r="2.5" className="fill-[#0E9F6E] dark:fill-[#34D399]" />)}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-400"><span>{trend[0]?.label}</span><span>{trend[Math.floor(trend.length / 2)]?.label}</span><span>{trend[trend.length - 1]?.label}</span></div>
          <div className="mt-3 flex gap-4 text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#0E9F6E] dark:bg-[#34D399]" />Completed</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#0F5C44] dark:bg-[#12A474]" />Created</span></div>
        </div> : <div className="flex min-h-36 flex-1 items-center justify-center px-4 text-center text-sm text-slate-400">Task activity will appear here as you create and complete tasks.</div>}
      </div>
    );
  };

  const overviewCard = (title: string, value: number, icon: ReactNode, caption: string, tone: string) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between text-sm text-slate-500"><span>{title}</span><span className={`rounded-lg p-2 ${tone}`}>{icon}</span></div>
      <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{caption}</p>
    </div>
  );

  if (details) {
    return (
      <>
        <TaskDetails
          task={details}
          categoryName={tracker.categories.find((category) => category.id === details.categoryId)?.name}
          onClose={() => { setDetails(null); setSection('tasks'); }}
          onStatusChange={(status) => changeTaskStatus(details, status)}
          onUpdate={(patch) => tracker.updateTask(details.id, patch)}
          onRequestConfirmation={(options) => setConfirmation(options)}
          onDelete={() => confirmDelete(details)}
        />
        <ConfirmationModal options={confirmation} onClose={() => setConfirmation(null)} />
      </>
    );
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {section === 'overview' ? (
            <>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{section === 'tasks' ? 'All Tasks' : section === 'trash' ? 'Trash' : 'Task Tracker Settings'}</h1>
              <p className="mt-1 text-sm text-slate-500">{section === 'tasks' ? `${activeTasks.length} task${activeTasks.length === 1 ? '' : 's'}` : section === 'trash' ? 'Deleted tasks can be restored or removed permanently.' : 'Manage categories and reminders.'}</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {section === 'settings' && 'Notification' in window && Notification.permission === 'default' && (
            <button type="button" onClick={() => { void Notification.requestPermission(); }} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Bell className="h-4 w-4" />Enable reminders</button>
          )}
          {section === 'tasks' && (
            <div className="inline-flex rounded-lg border border-slate-200 p-1 dark:border-slate-800" role="group" aria-label="Task view">
              {(['list', 'kanban'] as WorkspaceView[]).map((item) => <button key={item} type="button" aria-pressed={view === item} onClick={() => setView(item)} className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 text-xs font-medium capitalize transition-colors ${view === item ? PRIMARY_BTN : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{item === 'list' ? <List className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}{item}</button>)}
            </div>
          )}
          {(section === 'overview' || section === 'tasks') && <button type="button" onClick={() => openAdd()} className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold shadow-sm transition-colors ${PRIMARY_BTN}`}><CirclePlus className="h-4 w-4" />New Task</button>}
          {section === 'trash' && trashedTasks.length > 0 && <button type="button" onClick={() => setConfirmation({ title: 'Empty Trash?', message: `Permanently delete all ${trashedTasks.length} trashed tasks? This cannot be undone.`, confirmLabel: 'Empty Trash', onConfirm: () => trashedTasks.forEach((task) => tracker.deleteTask(task.id)) })} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"><Trash2 className="h-4 w-4" />Empty Trash ({trashedTasks.length})</button>}
        </div>
      </header>

      <nav aria-label="Task Tracker sections" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 dark:border-slate-800">
        {SECTION_TABS.map((tab) => <button key={tab.key} type="button" onClick={() => setSection(tab.key)} aria-current={section === tab.key ? 'page' : undefined} className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 text-sm font-medium transition-colors ${section === tab.key ? 'border-[#0E9F6E] text-[#0E9F6E] dark:border-[#34D399] dark:text-[#34D399]' : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'}`}>{tab.label}</button>)}
      </nav>

      {section === 'overview' && (
        <div className="space-y-5">
          <form onSubmit={quickCreateTask} className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-lg text-[#0E9F6E] dark:text-[#34D399]">✦</span>
            <input value={quickTaskTitle} onChange={(event) => setQuickTaskTitle(event.target.value)} placeholder="Capture a thought or task..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" aria-label="Quick add a task" />
            <button type="submit" disabled={!quickTaskTitle.trim()} className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${PRIMARY_BTN}`}>+ Task</button>
          </form>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {overviewCard('Total tasks', activeTasks.length, <List className="h-4 w-4" />, `${activeTasks.length - activeTasks.filter((task) => task.status === 'completed').length} active · ${activeTasks.filter((task) => task.status === 'completed').length} completed`, 'bg-[#E6F8EF] text-[#0E9F6E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#34D399]')}
            {overviewCard('Completed tasks', activeTasks.filter((task) => task.status === 'completed').length, <Check className="h-4 w-4" />, `${completionPercent}% of all tasks`, 'bg-[#E6F8EF] text-[#0E9F6E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#34D399]')}
            {overviewCard('Overdue tasks', overdueTasks.length, <Clock3 className="h-4 w-4" />, 'Need your attention', overdueTasks.length > 0 ? 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400' : 'bg-[#E6F8EF] text-[#0E9F6E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#34D399]')}
            {overviewCard('Upcoming tasks', activeTasks.filter((task) => task.status !== 'completed' && task.dueDate && task.dueDate > today && task.dueDate <= (() => { const date = new Date(`${today}T12:00:00`); date.setDate(date.getDate() + 7); return getLocalDateString(date); })()).length, <CalendarDays className="h-4 w-4" />, 'Due in the next 7 days', 'bg-[#E6F8EF] text-[#0E9F6E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#34D399]')}
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-[1.55fr_1fr]">
            {renderAnalytics()}
            <div className="h-full min-w-0">{renderCalendar(activeTasks)}</div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="font-semibold">Recent activity</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Changes still available on this device</p>
              </div>
              <div className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
                {[...activeTasks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6).map((task) => {
                  const wasUpdated = task.updatedAt !== task.createdAt;
                  return (
                    <button type="button" key={task.id} onClick={() => setDetails(task)} className="flex w-full items-center gap-3 py-3 text-left hover:text-[#0E9F6E] dark:hover:text-[#34D399]">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6F8EF] text-[#0E9F6E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#34D399]"><CheckSquare className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{wasUpdated ? 'Task updated' : 'Task created'}</span>
                        <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{task.title}</span>
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">{formatTimeAgo(task.updatedAt)}</span>
                    </button>
                  );
                })}
                {!activeTasks.length && <p className="py-8 text-center text-sm text-slate-500">No tasks yet. Add one above to get started.</p>}
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Clock3 className="h-5 w-5 text-[#0E9F6E] dark:text-[#34D399]" />
                  <h2 className="font-semibold">Today’s focus</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TINT_BADGE}`}>{focusTasks.length}</span>
                </div>
                <button type="button" onClick={() => setSection('tasks')} className="inline-flex items-center gap-1 text-sm font-medium text-[#0E9F6E] hover:text-[#0B7D56] dark:text-[#34D399] dark:hover:text-[#6EE7B7]">All tasks <ChevronRight className="h-4 w-4" /></button>
              </div>
              {overdueTasks.length > 0 && (
                <button type="button" onClick={() => { setSort('due'); setSection('tasks'); }} className="mt-3 flex w-full items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-left text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 shrink-0" /><span><strong>{overdueTasks.length} overdue task{overdueTasks.length === 1 ? '' : 's'}</strong> need attention.</span></span>
                  <span className="shrink-0 font-medium underline underline-offset-2">Review</span>
                </button>
              )}
              <div className="mt-3 space-y-2">
                {focusTasks.slice(0, 4).map((task) => {
                  const category = tracker.categories.find((item) => item.id === task.categoryId);
                  const overdue = isOverdue(task, today);
                  return (
                    <article key={task.id} className={`rounded-xl border p-4 ${overdue ? 'border-red-300 dark:border-red-900' : 'border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={task.status === 'completed'} onChange={() => changeTaskStatus(task, 'completed')} aria-label={`Complete ${task.title}`} className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded accent-[#0E9F6E] dark:accent-[#34D399]" />
                        <button type="button" onClick={() => setDetails(task)} className="min-w-0 flex-1 text-left">
                          <span className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{task.title}</span>
                            <span className={`shrink-0 rounded-lg border px-2 py-1 text-xs font-medium capitalize ${priorityStyles[task.priority]}`}>{task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low'}</span>
                          </span>
                          {task.description && <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{task.description}</span>}
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                        <span className={`inline-flex items-center gap-1.5 ${overdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          <Clock3 className="h-3.5 w-3.5" />{formatDate(task.dueDate).replace(/, \d{4}$/, '')}{overdue ? ' (Overdue)' : ''}
                        </span>
                        {category && <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: category.color }} />{category.name}</span>}
                      </div>
                    </article>
                  );
                })}
                {focusTasks.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No overdue or due-today tasks. You’re all caught up.</p>}
                {focusTasks.length > 4 && <button type="button" onClick={() => setSection('tasks')} className="w-full py-2 text-center text-sm font-medium text-[#0E9F6E] hover:text-[#0B7D56] dark:text-[#34D399] dark:hover:text-[#6EE7B7]">View all {focusTasks.length} tasks</button>}
              </div>
            </section>
          </div>
        </div>
      )}

      {section === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <label className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks by title or description..." className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#0E9F6E] dark:border-slate-800 dark:bg-slate-900 dark:focus:border-[#34D399]" /></label>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category" className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-slate-900"><option value="all">All Categories</option>{tracker.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
            <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Sort tasks" className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-slate-900"><option value="newest">Sort by: Created Date</option><option value="due">Sort by: Due Date</option><option value="priority">Sort by: Priority</option><option value="title">Sort by: Name</option><option value="oldest">Sort by: Oldest</option></select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">{([{ key: 'all', label: 'All Statuses' }, { key: 'todo', label: 'To Do' }, { key: 'in-progress', label: 'In Progress' }, { key: 'completed', label: 'Completed' }] as const).map(({ key, label }) => <button type="button" key={key} onClick={() => setStatusTab(key)} className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${statusTab === key ? TINT_BADGE : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'}`}>{label}</button>)}</div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs"><span className="mr-1 text-slate-400">Priority:</span>{(['all', 'high', 'medium', 'low'] as const).map((priority) => {
              const selected = priorityFilter === priority;
              const selectedClass = priority === 'all'
                ? 'border-[#0E9F6E] bg-[#0E9F6E] text-white dark:border-[#34D399] dark:bg-[#34D399] dark:text-[#0A110E]'
                : priority === 'high'
                  ? 'border-[#DC2626] bg-red-50 text-[#DC2626] dark:bg-red-950/40 dark:text-red-400'
                  : priority === 'medium'
                    ? 'border-[#D97706] bg-amber-50 text-[#D97706] dark:bg-amber-950/40 dark:text-amber-400'
                    : 'border-[#64748B] bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-300';
              return <button type="button" key={priority} onClick={() => setPriorityFilter(priority)} className={`rounded-lg border px-2.5 py-1.5 capitalize font-medium transition-colors ${selected ? selectedClass : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>{priority === 'all' ? 'All' : priority === 'high' ? 'Urgent' : priority}</button>;
            })}</div>
          </div>
          {view === 'kanban' ? renderKanban(sectionTasks) : renderTable(sectionTasks)}
        </div>
      )}

      {section === 'trash' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-500"><Trash2 className="h-4 w-4" />Deleted tasks ({trashedTasks.length})</div>
          {trashedTasks.length > 0 ? trashedTasks.map((task) => (
            <article key={task.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">TASK</span><span className="truncate text-sm font-medium">{task.title}</span></div><p className="mt-1 text-xs text-slate-400">Deleted {task.trashedAt ? new Date(task.trashedAt).toLocaleString() : ''}</p></div>
              <div className="flex items-center gap-2"><button type="button" onClick={() => setConfirmation({ title: 'Restore task?', message: `Restore "${task.title}" from Trash?`, confirmLabel: 'Restore task', onConfirm: () => tracker.restoreTask(task.id) })} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><RotateCcw className="h-3.5 w-3.5" />Restore</button><button type="button" onClick={() => permanentlyDelete(task)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30" aria-label={`Permanently delete ${task.title}`}><Trash2 className="h-4 w-4" /></button></div>
            </article>
          )) : <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500 dark:border-slate-700">Trash is empty.</div>}
        </section>
      )}

      {section === 'settings' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">Categories</h2>
            <p className="mt-1 text-sm text-slate-500">Create and remove categories used by Task Tracker tasks.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {tracker.categories.map((category) => <span key={category.id} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />{category.name}<button type="button" onClick={() => setConfirmation({ title: 'Delete category?', message: `Delete category "${category.name}"? Tasks in it will become uncategorized.`, confirmLabel: 'Delete category', onConfirm: () => tracker.deleteCategory(category.id) })} className="rounded p-0.5 text-slate-400 hover:text-red-600" aria-label={`Delete ${category.name} category`}><X className="h-3.5 w-3.5" /></button></span>)}
              {tracker.categories.length === 0 && <p className="text-sm text-slate-400">No categories yet.</p>}
            </div>
            <form onSubmit={addCategoryFromSettings} className="mt-4 flex max-w-md gap-2">
              <input value={newCategoryName} onChange={(event) => { setNewCategoryName(event.target.value); setCategoryError(''); }} maxLength={60} placeholder="New category name" className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${PRIMARY_BTN}`}><CirclePlus className="h-4 w-4" />Add category</button>
            </form>
            {categoryError && <p role="alert" className="mt-2 text-xs text-red-600">{categoryError}</p>}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">Tags</h2>
            <p className="mt-1 text-sm text-slate-500">Manage available task tags here. Remove a tag to remove it from existing tasks.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {tracker.tags.map((tag) => <span key={tag.id} className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 ${TINT_BADGE}`}>#{tag.name}<button type="button" onClick={() => setConfirmation({ title: 'Delete tag?', message: `Delete tag "#${tag.name}" from Task Tracker? It will be removed from existing tasks.`, confirmLabel: 'Delete tag', onConfirm: () => tracker.deleteTag(tag.id) })} className="rounded p-0.5 text-slate-500 hover:text-red-600 dark:text-slate-400" aria-label={`Delete ${tag.name} tag`}><X className="h-3.5 w-3.5" /></button></span>)}
              {tracker.tags.length === 0 && <p className="text-sm text-slate-400">No tags yet. Add tags here to make them selectable on tasks.</p>}
            </div>
            <form onSubmit={addTagFromSettings} className="mt-4 flex max-w-md gap-2">
              <input value={newTagName} onChange={(event) => { setNewTagName(event.target.value); setTagError(''); }} maxLength={40} placeholder="New tag name" className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${PRIMARY_BTN}`}><CirclePlus className="h-4 w-4" />Add tag</button>
            </form>
            {tagError && <p role="alert" className="mt-2 text-xs text-red-600">{tagError}</p>}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">Reminders</h2><p className="mt-1 text-sm text-slate-500">Browser notifications are optional and stay on this device.</p>
            <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-950"><span className="text-sm">{'Notification' in window ? `Permission: ${Notification.permission}` : 'Notifications are not supported in this browser.'}</span>{'Notification' in window && Notification.permission === 'default' && <button type="button" onClick={() => { void Notification.requestPermission(); }} className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${PRIMARY_BTN}`}>Enable</button>}</div>
          </section>
        </div>
      )}

      {formOpen && (
        <TaskForm
          task={editing?.id ? editing : null}
          defaultDueDate={editing && !editing.id ? editing.dueDate : null}
          categories={tracker.categories}
          availableTags={tracker.tags.map((tag) => tag.name)}
          onRequestConfirmation={(options) => setConfirmation(options)}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSubmit={(input) => {
            if (input.status === 'completed' && editing?.status !== 'completed') {
              const incompleteCount = input.subtasks.filter((subtask) => !subtask.completed).length;
              if (incompleteCount > 0) {
                setConfirmation({
                  title: 'Complete the subtasks first',
                  message: `Complete all ${incompleteCount} remaining subtask${incompleteCount === 1 ? '' : 's'} before completing this task.`,
                  kind: 'notice',
                });
                return;
              }
              setConfirmation({
                title: 'Complete this task?',
                message: `Mark "${input.title}" as completed?`,
                confirmLabel: 'Complete task',
                onConfirm: () => {
                  if (editing?.id) tracker.updateTask(editing.id, input);
                  else tracker.addTask(input);
                  setFormOpen(false);
                  setEditing(null);
                },
              });
              return;
            }
            if (editing?.id) tracker.updateTask(editing.id, input);
            else tracker.addTask(input);
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmationModal options={confirmation} onClose={() => setConfirmation(null)} />

    </section>
  );
}

function TaskForm({ task, defaultDueDate, categories, availableTags, onClose, onSubmit, onRequestConfirmation }: {
  task: TrackerTask | null;
  defaultDueDate: string | null;
  categories: Array<{ id: string; name: string; color: string }>;
  availableTags: string[];
  onClose: () => void;
  onSubmit: (input: TaskInput) => void;
  onRequestConfirmation: (options: ConfirmationModalOptions) => void;
}) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'medium');
  const [status, setStatus] = useState<TrackerTaskStatus>(task?.status ?? 'todo');
  const [categoryId, setCategoryId] = useState<string | null>(task?.categoryId ?? null);
  const [tags, setTags] = useState<string[]>(task?.tags ?? []);
  const [subtasks, setSubtasks] = useState<TrackerTask['subtasks']>(task?.subtasks ?? []);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('');
  const [startDate, setStartDate] = useState<string>(task?.startDate ?? '');
  const [dueDate, setDueDate] = useState<string>(task?.dueDate ?? defaultDueDate ?? '');
  const [dueTime, setDueTime] = useState(task?.dueTime ?? '');
  const [estimatedDuration, setEstimatedDuration] = useState(task?.estimatedDuration?.toString() ?? '');
  const [progress, setProgress] = useState(task?.progress ?? 0);
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [reminder, setReminder] = useState(task?.reminder ? task.reminder.slice(0, 16) : '');
  const [recurrenceType, setRecurrenceType] = useState(task?.recurrence?.type ?? '');
  const [recurrenceInterval, setRecurrenceInterval] = useState(task?.recurrence?.interval?.toString() ?? '1');
  const [recurrenceEnd, setRecurrenceEnd] = useState<string>(task?.recurrence?.endDate ?? '');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      status,
      categoryId,
      tags,
      subtasks,
      startDate: startDate || null,
      dueDate: dueDate || null,
      dueTime,
      estimatedDuration: estimatedDuration ? Number(estimatedDuration) : null,
      progress,
      notes: notes.trim(),
      reminder: reminder ? new Date(reminder).toISOString() : null,
      recurrence: recurrenceType ? { type: recurrenceType as 'daily' | 'weekly' | 'monthly' | 'custom', interval: Number(recurrenceInterval) || 1, endDate: recurrenceEnd || null } : null,
    });
  };

  const addSubtask = () => {
    const newTitle = subtaskInput.trim();
    if (!newTitle) return;
    setSubtasks((current) => [...current, { id: generateId(), title: newTitle, completed: false }]);
    setSubtaskInput('');
  };

  const reorderSubtasks = (sourceIndex: number, targetIndex: number) => {
    setSubtasks((current) => {
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex >= current.length || targetIndex >= current.length || sourceIndex === targetIndex) {
        return current;
      }
      const reordered = [...current];
      const [moved] = reordered.splice(sourceIndex, 1);
      reordered.splice(targetIndex, 0, moved);
      return reordered;
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:p-6" role="dialog" aria-modal="true" aria-label={task ? 'Edit task' : 'Add task'}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold">{task ? 'Edit Task' : 'Create New Task'}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Task Title *<input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Audit IndexedDB storage & transactions" className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 px-4 font-normal outline-none transition focus:border-[#0E9F6E] focus:ring-2 focus:ring-[#E6F8EF] dark:border-slate-700 dark:bg-slate-950 dark:focus:border-[#34D399] dark:focus:ring-[rgba(52,211,153,0.12)]" /></label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} placeholder="Add details or context..." className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-4 py-2.5 font-normal outline-none transition focus:border-[#0E9F6E] focus:ring-2 focus:ring-[#E6F8EF] dark:border-slate-700 dark:bg-slate-950 dark:focus:border-[#34D399] dark:focus:ring-[rgba(52,211,153,0.12)]" /></label>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Status<select value={status} onChange={(event) => setStatus(event.target.value as TrackerTaskStatus)} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950"><option value="todo">To Do</option><option value="in-progress">In Progress</option><option value="completed">Completed</option></select></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Priority<select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200"><span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399]" />Due Date</span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950" /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Category<select value={categoryId ?? ''} onChange={(event) => setCategoryId(event.target.value || null)} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950"><option value="">Uncategorized</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          </div>
          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Tags</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const selected = tags.includes(tag);
                return <button key={tag} type="button" aria-pressed={selected} onClick={() => setTags((current) => selected ? current.filter((value) => value !== tag) : [...current, tag])} className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${selected ? `border-[#0E9F6E]/40 dark:border-[#34D399]/40 ${TINT_BADGE}` : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#0E9F6E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>#{tag}{selected && <span aria-hidden="true"> ×</span>}</button>;
              })}
              {availableTags.length === 0 && <p className="text-xs text-slate-400">Create tags in Task Tracker Settings to use them here.</p>}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="task-subtasks" className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"><CheckSquare className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399]" />Subtasks / Checklist</label>
              <span className="text-xs text-slate-400">{subtasks.filter((item) => item.completed).length}/{subtasks.length} done</span>
            </div>
            {subtasks.length > 0 && <div className="mt-2 space-y-1.5">{subtasks.map((subtask, index) => <div
              key={subtask.id}
              draggable
              onDragStart={(event: DragEvent<HTMLDivElement>) => { event.dataTransfer.setData('text/task-subtask-index', String(index)); event.dataTransfer.effectAllowed = 'move'; }}
              onDragOver={(event: DragEvent<HTMLDivElement>) => event.preventDefault()}
              onDrop={(event: DragEvent<HTMLDivElement>) => { event.preventDefault(); const source = event.dataTransfer.getData('text/task-subtask-index'); if (source !== '') reorderSubtasks(Number(source), index); }}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-950"
            >
              <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400 active:cursor-grabbing" aria-label="Drag to reorder" />
              <input type="checkbox" checked={subtask.completed} onChange={() => setSubtasks((current) => current.map((item) => item.id === subtask.id ? { ...item, completed: !item.completed } : item))} aria-label={`Mark ${subtask.title} complete`} />
              {editingSubtaskId === subtask.id ? (
                <>
                  <input autoFocus value={editingSubtaskTitle} onChange={(event) => setEditingSubtaskTitle(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); const title = editingSubtaskTitle.trim(); if (title) setSubtasks((current) => current.map((item) => item.id === subtask.id ? { ...item, title } : item)); setEditingSubtaskId(null); } }} className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" aria-label="Rename subtask" />
                  <button type="button" onClick={() => { const title = editingSubtaskTitle.trim(); if (title) setSubtasks((current) => current.map((item) => item.id === subtask.id ? { ...item, title } : item)); setEditingSubtaskId(null); }} className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40" aria-label="Save subtask name"><Check className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setEditingSubtaskId(null)} className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Cancel subtask rename"><X className="h-4 w-4" /></button>
                </>
              ) : (
                <>
                  <span className={`min-w-0 flex-1 truncate text-sm ${subtask.completed ? 'text-slate-400 line-through' : ''}`}>{subtask.title}</span>
                  <button type="button" onClick={() => { setEditingSubtaskId(subtask.id); setEditingSubtaskTitle(subtask.title); }} className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-[#0E9F6E] dark:hover:bg-slate-800 dark:hover:text-[#34D399]" aria-label={`Edit ${subtask.title}`}><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => onRequestConfirmation({ title: 'Delete subtask?', message: `Delete subtask "${subtask.title}"?`, confirmLabel: 'Delete subtask', onConfirm: () => setSubtasks((current) => current.filter((item) => item.id !== subtask.id)) })} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30" aria-label={`Delete ${subtask.title}`}><Trash2 className="h-4 w-4" /></button>
                </>
              )}
            </div>)}</div>}
            <div className="mt-1.5 flex gap-2"><input id="task-subtasks" value={subtaskInput} onChange={(event) => setSubtaskInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSubtask(); } }} placeholder="Add a subtask item..." className="min-h-9 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" /><button type="button" onClick={addSubtask} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"><CirclePlus className="h-4 w-4" />Add</button></div>
          </div>
          <details className="rounded-xl border border-slate-200 dark:border-slate-800" open={Boolean(task && (task.startDate || task.dueTime || task.estimatedDuration || task.reminder || task.recurrence || task.notes))}>
            <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">More options</summary>
            <div className="grid gap-4 border-t border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-800">
              <label className="text-sm font-medium">Start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label>
              <label className="text-sm font-medium">Due time<input type="time" value={dueTime} onChange={(event) => setDueTime(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label>
              <label className="text-sm font-medium">Estimated duration (minutes)<input type="number" min="1" max="10080" value={estimatedDuration} onChange={(event) => setEstimatedDuration(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label>
              <label className="text-sm font-medium">Progress ({progress}%)<input type="range" min="0" max="100" step="5" value={progress} onChange={(event) => setProgress(Number(event.target.value))} className="mt-3 w-full" /></label>
              <label className="text-sm font-medium">Reminder<input type="datetime-local" value={reminder} onChange={(event) => setReminder(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label>
              <label className="text-sm font-medium">Recurrence<select value={recurrenceType} onChange={(event) => setRecurrenceType(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950"><option value="">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="custom">Custom</option></select></label>
              {recurrenceType && <><label className="text-sm font-medium">Repeat every<input type="number" min="1" max="365" value={recurrenceInterval} onChange={(event) => setRecurrenceInterval(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label><label className="text-sm font-medium">Repeat until<input type="date" value={recurrenceEnd} onChange={(event) => setRecurrenceEnd(event.target.value)} className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-950" /></label></>}
              <label className="text-sm font-medium sm:col-span-2">Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-950" /></label>
            </div>
          </details>
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white pt-3 dark:border-slate-800 dark:bg-slate-900"><button type="button" onClick={onClose} className="min-h-10 rounded-lg px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button><button type="submit" disabled={!title.trim()} className={`min-h-10 rounded-xl px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${PRIMARY_BTN}`}>{task ? 'Save Changes' : 'Create Task'}</button></div>
        </form>
      </div>
    </div>
  );
}

function TaskDetails({ task, categoryName, onClose, onStatusChange, onUpdate, onDelete, onRequestConfirmation }: {
  task: TrackerTask;
  categoryName?: string;
  onClose: () => void;
  onStatusChange: (status: TrackerTaskStatus) => void;
  onUpdate: (patch: Partial<TaskInput>) => void;
  onDelete: () => void;
  onRequestConfirmation: (options: ConfirmationModalOptions) => void;
}) {
  const [subtaskInput, setSubtaskInput] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('');

  const updateSubtask = (id: string, patch: Partial<TrackerTask['subtasks'][number]>) => {
    onUpdate({ subtasks: task.subtasks.map((subtask) => subtask.id === id ? { ...subtask, ...patch } : subtask) });
  };

  const reorderSubtasks = (sourceIndex: number, targetIndex: number) => {
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex >= task.subtasks.length || targetIndex >= task.subtasks.length || sourceIndex === targetIndex) return;
    const reordered = [...task.subtasks];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    onUpdate({ subtasks: reordered });
  };

  const saveSubtaskTitle = (id: string) => {
    const title = editingSubtaskTitle.trim();
    if (title) updateSubtask(id, { title });
    setEditingSubtaskId(null);
  };

  const addSubtask = (event: FormEvent) => {
    event.preventDefault();
    const title = subtaskInput.trim();
    if (!title) return;
    onUpdate({ subtasks: [...task.subtasks, { id: generateId(), title, completed: false }] });
    setSubtaskInput('');
  };

  return (
    <section className="space-y-6" aria-label="Task details">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <button type="button" onClick={onClose} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0E9F6E] dark:text-slate-300 dark:hover:text-[#34D399]"><ChevronLeft className="h-4 w-4" />Back to All Tasks</button>
        <div className="flex items-center gap-4">
          <button type="button" onClick={onDelete} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400"><Trash2 className="h-4 w-4" />Delete Task</button>
        </div>
      </header>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <input type="checkbox" checked={task.status === 'completed'} onChange={() => onStatusChange(task.status === 'completed' ? 'todo' : 'completed')} aria-label={`${task.status === 'completed' ? 'Reopen' : 'Complete'} ${task.title}`} className="h-5 w-5 shrink-0 cursor-pointer rounded accent-[#0E9F6E] dark:accent-[#34D399]" />
          <h1 className={`min-w-0 flex-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl ${task.status === 'completed' ? 'line-through opacity-60' : ''}`}>{task.title}</h1>
        </div>
        <div className="grid gap-4 border-b border-slate-100 py-5 dark:border-slate-800 md:grid-cols-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Status
            <select value={task.status} onChange={(event) => onStatusChange(event.target.value as TrackerTaskStatus)} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium normal-case text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <option value="todo">To Do</option><option value="in-progress">In Progress</option><option value="completed">Completed</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Priority
            <select value={task.priority} onChange={(event) => onUpdate({ priority: event.target.value as TaskPriority })} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium normal-case text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Due date
            <input type="date" value={task.dueDate ?? ''} onChange={(event) => onUpdate({ dueDate: event.target.value || null })} className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium normal-case text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200" />
          </label>
        </div>
        <div className="space-y-5 pt-5">
          {task.description && <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">{task.description}</p>}
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><CheckSquare className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399]" />Subtasks Checklist</h2>
              <span className="text-xs text-slate-400">{task.subtasks.filter((subtask) => subtask.completed).length}/{task.subtasks.length} done</span>
            </div>
            {task.subtasks.length > 0 && <div className="mt-3 space-y-2">{task.subtasks.map((subtask, index) => (
              <div
                key={subtask.id}
                draggable
                onDragStart={(event: DragEvent<HTMLDivElement>) => { event.dataTransfer.setData('text/task-subtask-index', String(index)); event.dataTransfer.effectAllowed = 'move'; }}
                onDragOver={(event: DragEvent<HTMLDivElement>) => event.preventDefault()}
                onDrop={(event: DragEvent<HTMLDivElement>) => { event.preventDefault(); const source = event.dataTransfer.getData('text/task-subtask-index'); if (source !== '') reorderSubtasks(Number(source), index); }}
                className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-950"
              >
                <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" aria-label="Drag to reorder" />
                <input type="checkbox" checked={subtask.completed} onChange={() => updateSubtask(subtask.id, { completed: !subtask.completed })} aria-label={`Mark ${subtask.title} complete`} className="accent-[#0E9F6E] dark:accent-[#34D399]" />
                {editingSubtaskId === subtask.id ? (
                  <>
                    <input autoFocus value={editingSubtaskTitle} onChange={(event) => setEditingSubtaskTitle(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); saveSubtaskTitle(subtask.id); } }} aria-label="Rename subtask" className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" />
                    <button type="button" onClick={() => saveSubtaskTitle(subtask.id)} aria-label="Save subtask name" className="rounded p-1 text-emerald-600 hover:bg-emerald-50"><Check className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setEditingSubtaskId(null)} aria-label="Cancel subtask rename" className="rounded p-1 text-slate-400 hover:bg-slate-200"><X className="h-4 w-4" /></button>
                  </>
                ) : (
                  <>
                    <span className={`min-w-0 flex-1 truncate text-sm ${subtask.completed ? 'text-slate-400 line-through' : ''}`}>{subtask.title}</span>
                    <button type="button" onClick={() => { setEditingSubtaskId(subtask.id); setEditingSubtaskTitle(subtask.title); }} aria-label={`Edit ${subtask.title}`} className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-[#0E9F6E] dark:hover:text-[#34D399]"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => onRequestConfirmation({ title: 'Delete subtask?', message: `Delete subtask "${subtask.title}"?`, confirmLabel: 'Delete subtask', onConfirm: () => onUpdate({ subtasks: task.subtasks.filter((item) => item.id !== subtask.id) }) })} aria-label={`Delete ${subtask.title}`} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </>
                )}
              </div>
            ))}</div>}
            <form onSubmit={addSubtask} className="mt-3 flex gap-2">
              <input value={subtaskInput} onChange={(event) => setSubtaskInput(event.target.value)} placeholder="Add a new subtask..." aria-label="Add a new subtask" className="min-h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" disabled={!subtaskInput.trim()} className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${PRIMARY_BTN}`}><CirclePlus className="h-4 w-4" />Add</button>
            </form>
          </div>
          {(categoryName || task.tags.length > 0 || task.notes || task.reminder || task.recurrence || task.estimatedDuration) && (
            <dl className="grid gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
              <div><dt className="text-xs text-slate-400">Category</dt><dd className="mt-1 font-medium">{categoryName ?? 'Uncategorized'}</dd></div>
              {task.tags.length > 0 && <div><dt className="text-xs text-slate-400">Tags</dt><dd className="mt-1 flex flex-wrap gap-1.5">{task.tags.map((tag) => <span key={tag} className={`rounded-md px-2 py-1 text-xs ${TINT_BADGE}`}>#{tag}</span>)}</dd></div>}
              {task.estimatedDuration && <div><dt className="text-xs text-slate-400">Estimated duration</dt><dd className="mt-1 font-medium">{task.estimatedDuration} min</dd></div>}
              {task.reminder && <div><dt className="text-xs text-slate-400">Reminder</dt><dd className="mt-1 font-medium">{new Date(task.reminder).toLocaleString()}</dd></div>}
              {task.recurrence && <div><dt className="text-xs text-slate-400">Recurrence</dt><dd className="mt-1 font-medium">Every {task.recurrence.interval} {task.recurrence.type}{task.recurrence.endDate ? ` until ${formatDate(task.recurrence.endDate)}` : ''}</dd></div>}
              {task.notes && <div className="sm:col-span-2"><dt className="text-xs text-slate-400">Notes</dt><dd className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{task.notes}</dd></div>}
            </dl>
          )}
        </div>
      </article>
    </section>
  );
}

