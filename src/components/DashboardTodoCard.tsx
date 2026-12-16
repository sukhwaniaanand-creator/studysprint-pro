import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ListTodo,
  Plus,
} from 'lucide-react';
import type { NavTab, SubjectCatalogItem, TodoItem } from '../types/study';
import { getLocalToday } from '../utils/dateUtils';
import {
  getTodayTodosSummary,
  MAX_TODO_TITLE_LENGTH,
  validateTodoInput,
} from '../utils/todos';
import { AnimatedNumber } from './MotionPrimitives';

interface DashboardTodoCardProps {
  todos: TodoItem[];
  subjects: SubjectCatalogItem[];
  onAddTodo: (data: {
    title: string;
    subjectId: string | null;
    dueDate: string | null;
  }) => void;
  onToggleTodo: (todoId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export function DashboardTodoCard({
  todos,
  subjects,
  onAddTodo,
  onToggleTodo,
  onNavigate,
}: DashboardTodoCardProps) {
  const today = getLocalToday();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSubjectId, setQuickSubjectId] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.status === 'active'),
    [subjects]
  );
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const summary = useMemo(
    () => getTodayTodosSummary(todos, today),
    [todos, today]
  );

  const handleQuickAdd = (e: FormEvent) => {
    e.preventDefault();
    const check = validateTodoInput(
      {
        title: quickTitle,
        subjectId: quickSubjectId || null,
        dueDate: today,
      },
      subjects
    );
    if (!check.valid) {
      setQuickError(check.errors.title ?? 'Please enter a task.');
      return;
    }
    onAddTodo({
      title: check.cleanedTitle ?? quickTitle.trim(),
      subjectId: check.normalizedSubjectId ?? null,
      dueDate: today,
    });
    setQuickTitle('');
    setQuickSubjectId('');
    setQuickError(null);
  };

  const visibleTodayTodos = summary.todayTodos.slice(0, 4);

  return (
    <section
      aria-labelledby="dashboard-todo-heading"
      data-testid="dashboard-todo-card"
      className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4 space-y-3"
    >
      {/* Header + Pending Count + Link to Complete To-Do Page */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ListTodo className="h-4 w-4 text-[#2D5E4C] dark:text-[#8BF5CA] shrink-0" />
          <h3
            id="dashboard-todo-heading"
            className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate"
          >
            Today&apos;s Tasks
          </h3>
          <span
            data-testid="dashboard-todo-pending-count"
            className="tabular-nums text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            · {summary.totalPending} pending
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('todos')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline whitespace-nowrap shrink-0"
        >
          <span>Full list</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Completion Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mb-1">
          <span>
            {summary.todayTotal > 0
              ? `Today's completion: ${summary.todayCompleted}/${summary.todayTotal}`
              : 'No tasks scheduled for today'}
          </span>
          <span className="font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]">
            <AnimatedNumber
              value={summary.todayPercent}
              durationMs={200}
              formatter={(v) => `${Math.round(v)}%`}
            />
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={summary.todayPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Today's task completion progress"
          className="h-2 w-full overflow-hidden rounded-full bg-[#EEF0EA] dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-[#2D5E4C] dark:bg-[#5CE0A8] transition-[width] duration-300 ease-out"
            style={{ width: `${summary.todayPercent}%` }}
          />
        </div>
      </div>

      {/* Quick Task Creation (defaults due date to Today) */}
      <form onSubmit={handleQuickAdd} noValidate className="space-y-2">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            aria-label="Quick add task for today"
            maxLength={MAX_TODO_TITLE_LENGTH}
            value={quickTitle}
            onChange={(e) => {
              setQuickTitle(e.target.value);
              if (quickError) setQuickError(null);
            }}
            placeholder="Quick task for today..."
            className={`h-9 flex-1 min-w-0 rounded-xl border bg-[#F8F9F6] dark:bg-[#141A17] px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
              quickError
                ? 'border-rose-500'
                : 'border-[#DCE0D8] dark:border-slate-700'
            }`}
          />
          <select
            aria-label="Quick task subject"
            value={quickSubjectId}
            onChange={(e) => setQuickSubjectId(e.target.value)}
            className="h-9 max-w-[105px] rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-2 text-[11px] text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <option value="">Subject</option>
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            aria-label="Add quick task"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2D5E4C] text-white transition-all hover:bg-[#234B3C] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        {quickError && (
          <p className="flex items-center gap-1 text-[11px] text-rose-700 dark:text-rose-400" role="alert">
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{quickError}</span>
          </p>
        )}
      </form>

      {/* Today's Task List */}
      {visibleTodayTodos.length === 0 ? (
        <div className="rounded-xl bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-3 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {summary.totalPending > 0
              ? `Nothing due today · ${summary.totalPending} pending in your To-Do List.`
              : 'Add a quick task above or open the full To-Do List.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-1.5" data-testid="dashboard-today-todos">
          {visibleTodayTodos.map((todo) => {
            const subjName = todo.subjectId ? subjectMap.get(todo.subjectId) : null;
            return (
              <li
                key={todo.id}
                className="flex items-center gap-2.5 rounded-xl border border-[#EEF0EA] dark:border-slate-800/80 bg-[#FAFBF8] dark:bg-[#141A17] px-2.5 py-2"
              >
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
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                    todo.completed
                      ? 'border-[#2D5E4C] bg-[#2D5E4C] text-white dark:border-[#5CE0A8] dark:bg-[#5CE0A8] dark:text-slate-950'
                      : 'border-[#C5CCC4] dark:border-slate-600 bg-white dark:bg-[#181F1C]'
                  }`}
                >
                  {todo.completed && <Check className="h-3 w-3 stroke-[2.5]" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-medium truncate ${
                      todo.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {todo.title}
                  </p>
                  {subjName && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {subjName}
                    </p>
                  )}
                </div>
                {todo.completed && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2D5E4C] dark:text-[#5CE0A8]" />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {summary.todayTodos.length > visibleTodayTodos.length && (
        <button
          type="button"
          onClick={() => onNavigate('todos')}
          className="w-full text-center text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline"
        >
          View all {summary.todayTodos.length} tasks due today
        </button>
      )}
    </section>
  );
}
