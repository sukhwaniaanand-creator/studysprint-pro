import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ListTodo,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  SubjectCatalogItem,
  TodoFilters,
  TodoFilterStatus,
  TodoItem,
} from '../types/study';
import { formatDisplayDate, getLocalToday } from '../utils/dateUtils';
import {
  filterAndPartitionTodos,
  getTodoProgress,
  MAX_TODO_TITLE_LENGTH,
  validateTodoInput,
} from '../utils/todos';
import { EditorialEmptyIllustration } from './Illustrations';
import { AnimatedNumber } from './MotionPrimitives';

interface TodoListViewProps {
  todos: TodoItem[];
  subjects: SubjectCatalogItem[];
  onAddTodo: (data: {
    title: string;
    subjectId: string | null;
    dueDate: string | null;
  }) => void;
  onUpdateTodo: (
    todoId: string,
    data: { title: string; subjectId: string | null; dueDate: string | null }
  ) => void;
  onToggleTodo: (todoId: string) => void;
  onDeleteTodo: (todoId: string) => void;
  onClearCompleted: () => void;
}

export function TodoListView({
  todos,
  subjects,
  onAddTodo,
  onUpdateTodo,
  onToggleTodo,
  onDeleteTodo,
  onClearCompleted,
}: TodoListViewProps) {
  const today = getLocalToday();
  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.status === 'active'),
    [subjects]
  );
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  // Composer state
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filters state
  const [filters, setFilters] = useState<TodoFilters>({
    status: 'all',
    subjectId: 'all',
    query: '',
  });

  // Inline Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubjectId, setEditSubjectId] = useState<string>('');
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const progress = useMemo(() => getTodoProgress(todos), [todos]);
  const { pending, completed } = useMemo(
    () => filterAndPartitionTodos(todos, subjects, filters),
    [todos, subjects, filters]
  );

  const hasActiveFilters =
    filters.status !== 'all' ||
    filters.subjectId !== 'all' ||
    filters.query.trim().length > 0;

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateTodoInput(
      {
        title,
        subjectId: subjectId || null,
        dueDate: dueDate || null,
      },
      subjects
    );
    if (!check.valid) {
      setFormError(
        check.errors.title ??
          check.errors.subjectId ??
          check.errors.dueDate ??
          'Please check your task details.'
      );
      return;
    }
    onAddTodo({
      title: check.cleanedTitle ?? title.trim(),
      subjectId: check.normalizedSubjectId ?? null,
      dueDate: check.normalizedDueDate ?? null,
    });
    setTitle('');
    setSubjectId('');
    setDueDate('');
    setFormError(null);
  };

  const beginEdit = (todo: TodoItem) => {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditSubjectId(todo.subjectId ?? '');
    setEditDueDate(todo.dueDate ?? '');
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditSubjectId('');
    setEditDueDate('');
    setEditError(null);
  };

  const handleSaveEdit = (todo: TodoItem) => {
    const check = validateTodoInput(
      {
        title: editTitle,
        subjectId: editSubjectId || null,
        dueDate: editDueDate || null,
      },
      subjects,
      { allowArchivedSubjectId: todo.subjectId }
    );
    if (!check.valid) {
      setEditError(
        check.errors.title ??
          check.errors.subjectId ??
          check.errors.dueDate ??
          'Please check your task details.'
      );
      return;
    }
    onUpdateTodo(todo.id, {
      title: check.cleanedTitle ?? editTitle.trim(),
      subjectId: check.normalizedSubjectId ?? null,
      dueDate: check.normalizedDueDate ?? null,
    });
    cancelEdit();
  };

  const renderDueLabel = (dateStr: string | null, isCompleted: boolean) => {
    if (!dateStr) return null;
    const isOverdue = !isCompleted && dateStr < today;
    const isToday = dateStr === today;
    return (
      <span
        className={`inline-flex items-center gap-1 tabular-nums ${
          isOverdue
            ? 'font-semibold text-rose-700 dark:text-rose-400'
            : isToday
              ? 'font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]'
              : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <Calendar className="h-3 w-3 shrink-0" />
        <span>
          {isToday
            ? 'Due Today'
            : isOverdue
              ? `Overdue · ${formatDisplayDate(dateStr)}`
              : `Due ${formatDisplayDate(dateStr)}`}
        </span>
      </span>
    );
  };

  const renderTodoRow = (todo: TodoItem) => {
    const subj = todo.subjectId ? subjectMap.get(todo.subjectId) : undefined;
    const isEditing = editingId === todo.id;
    const editSelectableSubjects = subjects.filter(
      (s) => s.status === 'active' || s.id === todo.subjectId
    );

    if (isEditing) {
      return (
        <li
          key={todo.id}
          className="animate-section-enter rounded-2xl border border-[#2D5E4C] dark:border-[#5CE0A8] bg-[#F8FBF9] dark:bg-[#141A17] p-4"
        >
          <div className="space-y-3">
            <div>
              <label htmlFor={`edit-todo-title-${todo.id}`} className="sr-only">
                Task description
              </label>
              <input
                id={`edit-todo-title-${todo.id}`}
                type="text"
                maxLength={MAX_TODO_TITLE_LENGTH}
                value={editTitle}
                onChange={(e) => {
                  setEditTitle(e.target.value);
                  if (editError) setEditError(null);
                }}
                className="w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`edit-todo-subj-${todo.id}`}
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                >
                  Subject (optional)
                </label>
                <select
                  id={`edit-todo-subj-${todo.id}`}
                  value={editSubjectId}
                  onChange={(e) => setEditSubjectId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                >
                  <option value="">No subject</option>
                  {editSelectableSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.status === 'archived' ? ' (Archived)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`edit-todo-date-${todo.id}`}
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                >
                  Due Date (optional)
                </label>
                <div className="mt-1 flex items-center gap-1.5">
                  <input
                    id={`edit-todo-date-${todo.id}`}
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-3 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                  />
                  {editDueDate && (
                    <button
                      type="button"
                      onClick={() => setEditDueDate('')}
                      aria-label="Clear due date"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {editError && (
              <p className="flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{editError}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="h-8 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveEdit(todo)}
                className="h-8 rounded-full bg-[#2D5E4C] px-4 text-xs font-semibold text-white hover:bg-[#234B3C]"
              >
                Save Task
              </button>
            </div>
          </div>
        </li>
      );
    }

    return (
      <li
        key={todo.id}
        className={`group flex items-start justify-between gap-3 rounded-2xl border p-3.5 sm:px-4 transition-all duration-150 ${
          todo.completed
            ? 'border-[#ECEEE8] dark:border-slate-800/80 bg-[#F9FAF7] dark:bg-[#141A17]/70'
            : 'border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] hover:border-[#C5CFC7] dark:hover:border-slate-700'
        }`}
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={todo.completed}
            aria-label={
              todo.completed
                ? `Mark "${todo.title}" as pending`
                : `Mark "${todo.title}" as completed`
            }
            onClick={() => onToggleTodo(todo.id)}
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
              todo.completed
                ? 'border-[#2D5E4C] bg-[#2D5E4C] text-white dark:border-[#5CE0A8] dark:bg-[#5CE0A8] dark:text-slate-950'
                : 'border-[#C5CCC4] dark:border-slate-600 bg-white dark:bg-[#141A17] hover:border-[#2D5E4C]'
            }`}
          >
            {todo.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </button>

          <div className="min-w-0 flex-1">
            <p
              className={`text-sm font-medium leading-snug break-words transition-colors ${
                todo.completed
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {todo.title}
            </p>
            {(subj || todo.dueDate) && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                {subj && (
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {subj.name}
                    {subj.status === 'archived' ? ' (Archived)' : ''}
                  </span>
                )}
                {subj && todo.dueDate && <span aria-hidden="true">·</span>}
                {renderDueLabel(todo.dueDate, todo.completed)}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => beginEdit(todo)}
            aria-label={`Edit task "${todo.title}"`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-[#F3F4F0] hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTodo(todo.id)}
            aria-label={`Delete task "${todo.title}"`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LEFT: Task Composer + Completion Progress */}
      <div className="space-y-5 lg:col-span-4">
        {/* Progress Summary Card */}
        <section
          aria-label="To-do completion progress"
          className="animate-section-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 text-[#2D5E4C] dark:text-[#8BF5CA]">
                <ListTodo className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Task Progress
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {progress.completed} of {progress.total} completed
                </p>
              </div>
            </div>
            <span
              data-testid="todo-progress-percent"
              className="font-display text-2xl font-bold text-[#2D5E4C] dark:text-[#8BF5CA] tabular-nums"
            >
              <AnimatedNumber
                value={progress.percent}
                durationMs={220}
                formatter={(v) => `${Math.round(v)}%`}
              />
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Study task completion progress"
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF0EA] dark:bg-slate-800"
          >
            <div
              className="h-full rounded-full bg-[#2D5E4C] dark:bg-[#5CE0A8] transition-[width] duration-300 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{progress.pending} pending</span>
            <span>{progress.completed} done</span>
          </div>
        </section>

        {/* New Task Form */}
        <section
          aria-labelledby="add-todo-heading"
          className="animate-section-enter animate-delay-1 rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-[#FCF9F6] dark:bg-[#181F1C] p-5"
        >
          <h2
            id="add-todo-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Add Study Task
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Break revision chapters or assignments into actionable checkpoints.
          </p>

          <form onSubmit={handleAddSubmit} noValidate className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="todo-title-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Task Title <span className="text-rose-600">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="todo-title-input"
                type="text"
                maxLength={MAX_TODO_TITLE_LENGTH}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g., Complete Chapter 4 Physics problems"
                className={`mt-1.5 block w-full rounded-xl border bg-white dark:bg-[#141A17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                  formError
                    ? 'border-rose-500'
                    : 'border-[#DCE0D8] dark:border-slate-700'
                }`}
              />
              {formError && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{formError}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="todo-subject-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Subject <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <select
                id="todo-subject-select"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <option value="">No subject</option>
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="todo-due-date"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Due Date <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDueDate(today)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      dueDate === today
                        ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                        : 'text-slate-500 hover:bg-[#ECEEE7] dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    Today
                  </button>
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <input
                id="todo-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Task</span>
            </button>
          </form>
        </section>
      </div>

      {/* RIGHT: Filters + Pending & Completed Lists */}
      <div className="space-y-5 lg:col-span-8">
        {/* Filter Controls */}
        <section
          aria-label="Filter study tasks"
          className="animate-section-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Status Segmented Filter */}
            <div
              role="group"
              aria-label="Task status filter"
              className="inline-flex rounded-full bg-[#F0F2EC] dark:bg-[#141A17] p-1 border border-[#E4E6E0] dark:border-slate-800 self-start"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'completed', label: 'Completed' },
                ] as Array<{ id: TodoFilterStatus; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, status: tab.id }))}
                  aria-pressed={filters.status === tab.id}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    filters.status === tab.id
                      ? 'bg-[#2D5E4C] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-44 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  aria-label="Search tasks"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="Search tasks..."
                  className="h-9 w-full rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                />
              </div>

              <select
                aria-label="Filter tasks by subject"
                value={filters.subjectId}
                onChange={(e) => setFilters((f) => ({ ...f, subjectId: e.target.value }))}
                className="h-9 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <option value="all">All Subjects</option>
                <option value="none">No Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.status === 'archived' ? ' (Archived)' : ''}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters({ status: 'all', subjectId: 'all', query: '' })}
                  className="h-9 rounded-full border border-[#DCE0D8] dark:border-slate-700 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Empty State vs Task Sections */}
        {todos.length === 0 ? (
          <section className="animate-empty-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-12 text-center">
            <EditorialEmptyIllustration variant="todos" />
            <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Your study to-do list is clear
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Add chapters, problem sets, or revision goals to track daily completion alongside your study timer.
            </p>
            <button
              type="button"
              onClick={() => titleInputRef.current?.focus()}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-all hover:bg-[#234B3C] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Task</span>
            </button>
          </section>
        ) : pending.length === 0 && completed.length === 0 ? (
          <section className="animate-empty-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-12 text-center">
            <EditorialEmptyIllustration variant="todos" />
            <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
              No tasks match your filters
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Try clearing the subject, status, or search filters to view your full study task list.
            </p>
            <button
              type="button"
              onClick={() => setFilters({ status: 'all', subjectId: 'all', query: '' })}
              className="mt-5 inline-flex h-9 items-center rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
            >
              Reset Filters
            </button>
          </section>
        ) : (
          <div className="space-y-5">
            {/* Pending Tasks Section */}
            {filters.status !== 'completed' && (
              <section
                aria-labelledby="pending-tasks-heading"
                className="animate-section-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF0EA] dark:border-slate-800">
                  <h2
                    id="pending-tasks-heading"
                    className="font-display text-sm font-bold text-slate-900 dark:text-slate-100"
                  >
                    Pending Tasks
                  </h2>
                  <span className="tabular-nums text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]">
                    {pending.length} {pending.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>

                {pending.length === 0 ? (
                  <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-[#ECF5F0] dark:bg-[#2D5E4C]/20 px-4 py-3 text-xs font-medium text-[#1D4033] dark:text-[#8BF5CA]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>All matching pending tasks are complete!</span>
                  </div>
                ) : (
                  <ul className="mt-3.5 space-y-2.5" data-testid="pending-todos-list">
                    {pending.map(renderTodoRow)}
                  </ul>
                )}
              </section>
            )}

            {/* Completed Tasks Section */}
            {filters.status !== 'pending' && (
              <section
                aria-labelledby="completed-tasks-heading"
                className="animate-section-enter animate-delay-1 rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF0EA] dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <h2
                      id="completed-tasks-heading"
                      className="font-display text-sm font-bold text-slate-900 dark:text-slate-100"
                    >
                      Completed Tasks
                    </h2>
                    <span className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                      ({completed.length})
                    </span>
                  </div>
                  {completed.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearCompleted}
                      className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                    >
                      Clear completed
                    </button>
                  )}
                </div>

                {completed.length === 0 ? (
                  <p className="mt-3.5 text-xs text-slate-500 dark:text-slate-400">
                    Completed tasks will appear here once checked off.
                  </p>
                ) : (
                  <ul className="mt-3.5 space-y-2.5" data-testid="completed-todos-list">
                    {completed.map(renderTodoRow)}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
