import type {
  SubjectCatalogItem,
  TodoFilters,
  TodoItem,
} from '../types/study';
import { isValidCalendarDate } from './dateUtils';

export const MAX_TODO_TITLE_LENGTH = 120;

export function cleanTodoTitle(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function validateTodoInput(
  input: {
    title: string;
    subjectId: string | null;
    dueDate: string | null;
  },
  subjects: SubjectCatalogItem[],
  options: { allowArchivedSubjectId?: string | null } = {}
): {
  valid: boolean;
  errors: { title?: string; subjectId?: string; dueDate?: string };
  cleanedTitle?: string;
  normalizedSubjectId?: string | null;
  normalizedDueDate?: string | null;
} {
  const errors: { title?: string; subjectId?: string; dueDate?: string } = {};

  const cleanedTitle = cleanTodoTitle(input.title);
  if (!cleanedTitle) {
    errors.title = 'Please enter a task description.';
  } else if (cleanedTitle.length > MAX_TODO_TITLE_LENGTH) {
    errors.title = `Task description cannot exceed ${MAX_TODO_TITLE_LENGTH} characters.`;
  }

  let normalizedSubjectId: string | null = null;
  if (input.subjectId && input.subjectId.trim()) {
    const trimmedSubj = input.subjectId.trim();
    const matched = subjects.find((s) => s.id === trimmedSubj);
    if (!matched) {
      errors.subjectId = 'Selected subject could not be found.';
    } else if (
      matched.status === 'archived' &&
      matched.id !== options.allowArchivedSubjectId
    ) {
      errors.subjectId = 'Archived subjects cannot be assigned to new tasks.';
    } else {
      normalizedSubjectId = matched.id;
    }
  }

  let normalizedDueDate: string | null = null;
  if (input.dueDate && input.dueDate.trim()) {
    const trimmedDate = input.dueDate.trim();
    if (!isValidCalendarDate(trimmedDate)) {
      errors.dueDate = 'Please choose a valid calendar due date.';
    } else {
      normalizedDueDate = trimmedDate;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleanedTitle,
    normalizedSubjectId,
    normalizedDueDate,
  };
}

export function sortPendingTodos(todos: TodoItem[]): TodoItem[] {
  return [...todos].sort((a, b) => {
    if (a.dueDate && b.dueDate) {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    } else if (a.dueDate && !b.dueDate) {
      return -1;
    } else if (!a.dueDate && b.dueDate) {
      return 1;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function sortCompletedTodos(todos: TodoItem[]): TodoItem[] {
  return [...todos].sort((a, b) => {
    const aTime = a.completedAt ?? a.updatedAt;
    const bTime = b.completedAt ?? b.updatedAt;
    return bTime.localeCompare(aTime);
  });
}

export function filterAndPartitionTodos(
  todos: TodoItem[],
  subjects: SubjectCatalogItem[],
  filters: TodoFilters
): {
  pending: TodoItem[];
  completed: TodoItem[];
  allFiltered: TodoItem[];
} {
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name.toLowerCase()]));
  const query = filters.query.trim().toLowerCase();

  const matching = todos.filter((todo) => {
    if (filters.status === 'pending' && todo.completed) return false;
    if (filters.status === 'completed' && !todo.completed) return false;

    if (filters.subjectId === 'none' && todo.subjectId !== null) return false;
    if (
      filters.subjectId !== 'all' &&
      filters.subjectId !== 'none' &&
      todo.subjectId !== filters.subjectId
    ) {
      return false;
    }

    if (query) {
      const subjName = todo.subjectId ? subjectNameMap.get(todo.subjectId) ?? '' : '';
      const matchesTitle = todo.title.toLowerCase().includes(query);
      const matchesSubj = subjName.includes(query);
      if (!matchesTitle && !matchesSubj) return false;
    }

    return true;
  });

  const pending = sortPendingTodos(matching.filter((t) => !t.completed));
  const completed = sortCompletedTodos(matching.filter((t) => t.completed));

  return {
    pending,
    completed,
    allFiltered: [...pending, ...completed],
  };
}

export function getTodoProgress(todos: TodoItem[]): {
  total: number;
  completed: number;
  pending: number;
  percent: number;
} {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, pending, percent };
}

export function getTodayTodosSummary(
  todos: TodoItem[],
  today: string
): {
  todayTodos: TodoItem[];
  todayCompleted: number;
  todayTotal: number;
  todayPercent: number;
  totalPending: number;
  overdueCount: number;
} {
  const dueTodayRaw = todos.filter((t) => t.dueDate === today);
  const pendingToday = sortPendingTodos(dueTodayRaw.filter((t) => !t.completed));
  const completedToday = sortCompletedTodos(dueTodayRaw.filter((t) => t.completed));
  const todayTodos = [...pendingToday, ...completedToday];

  const todayTotal = todayTodos.length;
  const todayCompleted = completedToday.length;
  const todayPercent =
    todayTotal === 0 ? 0 : Math.round((todayCompleted / todayTotal) * 100);
  const totalPending = todos.filter((t) => !t.completed).length;
  const overdueCount = todos.filter(
    (t) => !t.completed && t.dueDate !== null && t.dueDate < today
  ).length;

  return {
    todayTodos,
    todayCompleted,
    todayTotal,
    todayPercent,
    totalPending,
    overdueCount,
  };
}
