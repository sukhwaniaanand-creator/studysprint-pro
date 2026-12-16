import type {
  ConfidenceRating,
  ExamItem,
  HistoryFilters,
  SessionFormInput,
  SessionValidationResult,
  StoragePayloadV1,
  StudySession,
  SubjectCatalogItem,
  TodoItem,
} from '../types/study';
import { getLocalToday, isValidCalendarDate, parseCalendarDate } from './dateUtils';
import { cleanTodoTitle, MAX_TODO_TITLE_LENGTH } from './todos';

export const MAX_DAILY_MINUTES = 1440;
export const MAX_NOTE_LENGTH = 140;
export const MAX_SUBJECT_NAME_LENGTH = 40;
export const MAX_EXAM_TITLE_LENGTH = 60;
export const MIN_WEEKLY_GOAL_MINUTES = 15;
export const MAX_WEEKLY_GOAL_MINUTES = 10080; // 168 hours

export function normalizeSubjectName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function cleanSubjectDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function getLoggedMinutesOnDate(
  sessions: StudySession[],
  date: string,
  excludeSessionId?: string
): number {
  let total = 0;
  for (const session of sessions) {
    if (session.date === date && session.id !== excludeSessionId) {
      total += session.durationMinutes;
    }
  }
  return total;
}

export function validateSessionForm(
  input: SessionFormInput,
  subjects: SubjectCatalogItem[],
  existingSessions: StudySession[],
  options: {
    editingSessionId?: string;
    today?: string;
    allowArchivedSubjectId?: string;
  } = {}
): SessionValidationResult {
  const today = options.today ?? getLocalToday();
  const errors: SessionValidationResult['errors'] = {};

  // Subject check
  const trimmedSubjectId = input.subjectId.trim();
  const matchedSubject = subjects.find((s) => s.id === trimmedSubjectId);
  if (!trimmedSubjectId || !matchedSubject) {
    errors.subjectId = 'Please select a valid subject.';
  } else if (
    matchedSubject.status === 'archived' &&
    matchedSubject.id !== options.allowArchivedSubjectId
  ) {
    errors.subjectId = 'This subject is archived. Restore it in Settings or choose an active subject.';
  }

  // Date check
  const trimmedDate = input.date.trim();
  if (!trimmedDate) {
    errors.date = 'Please choose a study date.';
  } else if (!isValidCalendarDate(trimmedDate)) {
    errors.date = 'Please enter a valid calendar date.';
  } else if (trimmedDate > today) {
    errors.date = 'Future dates are not allowed. Choose today or a past date.';
  }

  // Duration check
  const rawDuration = input.durationMinutes.trim();
  let parsedDuration: number | undefined;
  if (!rawDuration) {
    errors.durationMinutes = 'Please enter a duration in minutes.';
  } else if (!/^-?\d+(\.\d+)?$/.test(rawDuration)) {
    errors.durationMinutes = 'Duration must be a whole number of minutes.';
  } else {
    const num = Number(rawDuration);
    if (!Number.isInteger(num) || num < 1) {
      errors.durationMinutes = 'Duration must be a positive whole number (at least 1 minute).';
    } else if (num > MAX_DAILY_MINUTES) {
      errors.durationMinutes = `A single session cannot exceed ${MAX_DAILY_MINUTES.toLocaleString()} minutes (24 hours).`;
    } else {
      parsedDuration = num;
    }
  }

  // Daily 1,440-minute cap check (only if date and duration are both valid)
  if (!errors.date && parsedDuration !== undefined) {
    const alreadyLogged = getLoggedMinutesOnDate(
      existingSessions,
      trimmedDate,
      options.editingSessionId
    );
    const remainingBudget = Math.max(0, MAX_DAILY_MINUTES - alreadyLogged);
    if (alreadyLogged + parsedDuration > MAX_DAILY_MINUTES) {
      errors.durationMinutes = `Daily limit is 1,440 minutes (24h). You already have ${alreadyLogged.toLocaleString()} min logged on ${trimmedDate} (${remainingBudget.toLocaleString()} min remaining).`;
    }
  }

  // Confidence check
  let parsedConfidence: ConfidenceRating | undefined;
  if (
    input.confidence === null ||
    !Number.isInteger(input.confidence) ||
    input.confidence < 1 ||
    input.confidence > 5
  ) {
    errors.confidence = 'Please select a confidence rating from 1 to 5.';
  } else {
    parsedConfidence = input.confidence as ConfidenceRating;
  }

  // Note check
  const trimmedNote = input.note.trim();
  if (trimmedNote.length > MAX_NOTE_LENGTH) {
    errors.note = `Topic note cannot exceed ${MAX_NOTE_LENGTH} characters.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedDuration,
    parsedConfidence,
  };
}

export function validateSubjectName(
  rawName: string,
  subjects: SubjectCatalogItem[],
  excludeSubjectId?: string
): { valid: boolean; cleanedName: string; normalizedKey: string; error?: string; duplicateSubject?: SubjectCatalogItem } {
  const cleanedName = cleanSubjectDisplayName(rawName);
  const normalizedKey = normalizeSubjectName(rawName);

  if (!cleanedName) {
    return {
      valid: false,
      cleanedName,
      normalizedKey,
      error: 'Subject name cannot be empty or whitespace only.',
    };
  }

  if (cleanedName.length > MAX_SUBJECT_NAME_LENGTH) {
    return {
      valid: false,
      cleanedName,
      normalizedKey,
      error: `Subject name cannot exceed ${MAX_SUBJECT_NAME_LENGTH} characters.`,
    };
  }

  const duplicate = subjects.find(
    (s) => s.normalizedKey === normalizedKey && s.id !== excludeSubjectId
  );

  if (duplicate) {
    return {
      valid: false,
      cleanedName,
      normalizedKey,
      error:
        duplicate.status === 'archived'
          ? `"${duplicate.name}" already exists in archived subjects. Restore it in Settings instead.`
          : `"${duplicate.name}" already exists in your subject catalogue.`,
      duplicateSubject: duplicate,
    };
  }

  return { valid: true, cleanedName, normalizedKey };
}

export function validateWeeklyGoalHours(rawHours: string): {
  valid: boolean;
  minutes?: number;
  error?: string;
} {
  const trimmed = rawHours.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a weekly goal in hours.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { valid: false, error: 'Weekly goal must be a positive number of hours.' };
  }
  const minutes = Math.round(num * 60);
  if (minutes < MIN_WEEKLY_GOAL_MINUTES) {
    return { valid: false, error: 'Weekly goal must be at least 0.25 hours (15 minutes).' };
  }
  if (minutes > MAX_WEEKLY_GOAL_MINUTES) {
    return { valid: false, error: 'Weekly goal cannot exceed 168 hours (7 days).' };
  }
  return { valid: true, minutes };
}

export function validateHistoryDateRange(filters: HistoryFilters): string | null {
  const from = filters.fromDate.trim();
  const to = filters.toDate.trim();

  if (from && !isValidCalendarDate(from)) {
    return 'From date is not a valid calendar date.';
  }
  if (to && !isValidCalendarDate(to)) {
    return 'To date is not a valid calendar date.';
  }
  if (from && to && from > to) {
    return 'Start date cannot be after end date.';
  }
  return null;
}

export function validateExamInput(
  input: { title: string; subjectId: string; examDate: string },
  subjects: SubjectCatalogItem[],
  options: { today?: string; allowArchivedSubjectId?: string } = {}
): {
  valid: boolean;
  errors: { title?: string; subjectId?: string; examDate?: string };
  cleanedTitle?: string;
} {
  const today = options.today ?? getLocalToday();
  const errors: { title?: string; subjectId?: string; examDate?: string } = {};

  const cleanedTitle = input.title.trim().replace(/\s+/g, ' ');
  if (!cleanedTitle) {
    errors.title = 'Please enter an exam name.';
  } else if (cleanedTitle.length > MAX_EXAM_TITLE_LENGTH) {
    errors.title = `Exam name cannot exceed ${MAX_EXAM_TITLE_LENGTH} characters.`;
  }

  const subject = subjects.find((s) => s.id === input.subjectId);
  if (!subject) {
    errors.subjectId = 'Please select a valid subject.';
  } else if (subject.status === 'archived' && subject.id !== options.allowArchivedSubjectId) {
    errors.subjectId = 'Archived subjects cannot be assigned to new exams.';
  }

  const trimmedDate = input.examDate.trim();
  if (!trimmedDate) {
    errors.examDate = 'Please select an exam date.';
  } else if (!parseCalendarDate(trimmedDate)) {
    errors.examDate = 'Please enter a valid calendar date.';
  } else if (trimmedDate < today) {
    errors.examDate = 'Exam date cannot be in the past.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleanedTitle,
  };
}

export function validateImportedBackup(
  raw: unknown,
  today: string = getLocalToday()
): { valid: true; payload: StoragePayloadV1 } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Backup file must contain a valid JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return {
      valid: false,
      error: 'Unsupported backup schema version. Expected schemaVersion: 1.',
    };
  }

  if (
    typeof obj.weeklyGoalMinutes !== 'number' ||
    !Number.isInteger(obj.weeklyGoalMinutes) ||
    obj.weeklyGoalMinutes < MIN_WEEKLY_GOAL_MINUTES ||
    obj.weeklyGoalMinutes > MAX_WEEKLY_GOAL_MINUTES
  ) {
    return {
      valid: false,
      error: 'Backup contains an invalid weeklyGoalMinutes value (must be 15 to 10,080 minutes).',
    };
  }

  if (!Array.isArray(obj.subjects) || !Array.isArray(obj.sessions)) {
    return {
      valid: false,
      error: 'Backup is missing required subjects or sessions arrays.',
    };
  }

  const seenSubjectIds = new Set<string>();
  const seenNormalizedKeys = new Set<string>();
  const validatedSubjects: SubjectCatalogItem[] = [];

  for (const item of obj.subjects) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Backup contains a malformed subject record.' };
    }
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || !s.id.trim()) {
      return { valid: false, error: 'A subject in the backup is missing a valid id.' };
    }
    if (typeof s.name !== 'string') {
      return { valid: false, error: `Subject "${s.id}" is missing a display name.` };
    }
    const cleanedName = cleanSubjectDisplayName(s.name);
    const normalizedKey = normalizeSubjectName(s.name);
    if (!cleanedName || cleanedName.length > MAX_SUBJECT_NAME_LENGTH) {
      return { valid: false, error: `Subject "${s.name}" has an invalid length.` };
    }
    if (seenSubjectIds.has(s.id) || seenNormalizedKeys.has(normalizedKey)) {
      return { valid: false, error: `Duplicate subject found in backup ("${cleanedName}").` };
    }
    const type = s.type === 'predefined' || s.type === 'custom' ? s.type : null;
    const status = s.status === 'active' || s.status === 'archived' ? s.status : 'active';
    if (!type) {
      return { valid: false, error: `Subject "${cleanedName}" has an invalid type.` };
    }
    seenSubjectIds.add(s.id);
    seenNormalizedKeys.add(normalizedKey);
    validatedSubjects.push({
      id: s.id,
      name: cleanedName,
      normalizedKey,
      type,
      status,
      createdAt:
        typeof s.createdAt === 'string' && s.createdAt
          ? s.createdAt
          : new Date().toISOString(),
    });
  }

  const seenSessionIds = new Set<string>();
  const dailyTotals = new Map<string, number>();
  const validatedSessions: StudySession[] = [];

  for (const item of obj.sessions) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Backup contains a malformed study session.' };
    }
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || !row.id.trim() || seenSessionIds.has(row.id)) {
      return { valid: false, error: 'Backup contains a session with a missing or duplicate id.' };
    }
    if (typeof row.date !== 'string' || !isValidCalendarDate(row.date)) {
      return { valid: false, error: `Session "${row.id}" has an invalid calendar date.` };
    }
    if (row.date > today) {
      return {
        valid: false,
        error: `Session "${row.id}" has a future date (${row.date}), which is not permitted.`,
      };
    }
    if (typeof row.subjectId !== 'string' || !seenSubjectIds.has(row.subjectId)) {
      return {
        valid: false,
        error: `Session "${row.id}" references an unknown subjectId.`,
      };
    }
    if (
      typeof row.durationMinutes !== 'number' ||
      !Number.isInteger(row.durationMinutes) ||
      row.durationMinutes < 1 ||
      row.durationMinutes > MAX_DAILY_MINUTES
    ) {
      return {
        valid: false,
        error: `Session "${row.id}" has an invalid duration (must be integer 1..1440).`,
      };
    }
    const daySum = (dailyTotals.get(row.date) ?? 0) + row.durationMinutes;
    if (daySum > MAX_DAILY_MINUTES) {
      return {
        valid: false,
        error: `Sessions on ${row.date} exceed the 1,440-minute daily limit.`,
      };
    }
    dailyTotals.set(row.date, daySum);

    if (
      typeof row.confidence !== 'number' ||
      !Number.isInteger(row.confidence) ||
      row.confidence < 1 ||
      row.confidence > 5
    ) {
      return {
        valid: false,
        error: `Session "${row.id}" has an invalid confidence rating (must be integer 1..5).`,
      };
    }

    const note = typeof row.note === 'string' ? row.note.trim().slice(0, MAX_NOTE_LENGTH) : '';
    seenSessionIds.add(row.id);
    validatedSessions.push({
      id: row.id,
      date: row.date,
      subjectId: row.subjectId,
      durationMinutes: row.durationMinutes,
      confidence: row.confidence as ConfidenceRating,
      note,
      isSample: Boolean(row.isSample),
      createdAt:
        typeof row.createdAt === 'string' && row.createdAt
          ? row.createdAt
          : new Date().toISOString(),
      updatedAt:
        typeof row.updatedAt === 'string' && row.updatedAt
          ? row.updatedAt
          : new Date().toISOString(),
    });
  }

  const rawExams = Array.isArray(obj.exams) ? obj.exams : [];
  const seenExamIds = new Set<string>();
  const validatedExams: ExamItem[] = [];

  for (const item of rawExams) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Backup contains a malformed exam record.' };
    }
    const ex = item as Record<string, unknown>;
    if (typeof ex.id !== 'string' || !ex.id.trim() || seenExamIds.has(ex.id)) {
      return { valid: false, error: 'Backup contains an exam with a missing or duplicate id.' };
    }
    if (typeof ex.title !== 'string' || !ex.title.trim()) {
      return { valid: false, error: `Exam "${ex.id}" is missing a title.` };
    }
    if (typeof ex.subjectId !== 'string' || !seenSubjectIds.has(ex.subjectId)) {
      return { valid: false, error: `Exam "${ex.title}" references an unknown subjectId.` };
    }
    if (typeof ex.examDate !== 'string' || !isValidCalendarDate(ex.examDate)) {
      return { valid: false, error: `Exam "${ex.title}" has an invalid examDate.` };
    }
    seenExamIds.add(ex.id);
    validatedExams.push({
      id: ex.id,
      title: ex.title.trim().slice(0, MAX_EXAM_TITLE_LENGTH),
      subjectId: ex.subjectId,
      examDate: ex.examDate,
      isSample: Boolean(ex.isSample),
      createdAt:
        typeof ex.createdAt === 'string' && ex.createdAt
          ? ex.createdAt
          : new Date().toISOString(),
    });
  }

  const rawProfile =
    obj.profile && typeof obj.profile === 'object' && !Array.isArray(obj.profile)
      ? (obj.profile as Record<string, unknown>)
      : null;
  const profile = rawProfile
    ? {
        displayName:
          typeof rawProfile.displayName === 'string'
            ? rawProfile.displayName.trim().replace(/\s+/g, ' ').slice(0, 36)
            : '',
        avatarId: (
          rawProfile.avatarId === 'botanist' ||
          rawProfile.avatarId === 'coder' ||
          rawProfile.avatarId === 'artist'
            ? rawProfile.avatarId
            : 'scholar'
        ) as 'scholar' | 'botanist' | 'coder' | 'artist',
        themeMode: (rawProfile.themeMode === 'dark' ? 'dark' : 'light') as 'light' | 'dark',
      }
    : undefined;

  const rawTodos = Array.isArray(obj.todos) ? obj.todos : [];
  if (obj.todos !== undefined && !Array.isArray(obj.todos)) {
    return { valid: false, error: 'Backup contains a malformed todos field.' };
  }
  const seenTodoIds = new Set<string>();
  const validatedTodos: TodoItem[] = [];

  for (const item of rawTodos) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Backup contains a malformed to-do task.' };
    }
    const td = item as Record<string, unknown>;
    if (typeof td.id !== 'string' || !td.id.trim() || seenTodoIds.has(td.id)) {
      return { valid: false, error: 'Backup contains a to-do task with a missing or duplicate id.' };
    }
    const cleanedTitle = typeof td.title === 'string' ? cleanTodoTitle(td.title) : '';
    if (!cleanedTitle || cleanedTitle.length > MAX_TODO_TITLE_LENGTH) {
      return { valid: false, error: `To-do task "${td.id}" has an invalid title.` };
    }
    const subjectId =
      typeof td.subjectId === 'string' && td.subjectId.trim() ? td.subjectId.trim() : null;
    if (subjectId !== null && !seenSubjectIds.has(subjectId)) {
      return { valid: false, error: `To-do task "${cleanedTitle}" references an unknown subjectId.` };
    }
    const dueDate =
      typeof td.dueDate === 'string' && td.dueDate.trim() ? td.dueDate.trim() : null;
    if (dueDate !== null && !isValidCalendarDate(dueDate)) {
      return { valid: false, error: `To-do task "${cleanedTitle}" has an invalid dueDate.` };
    }
    seenTodoIds.add(td.id);
    const completed = Boolean(td.completed);
    const createdAt =
      typeof td.createdAt === 'string' && td.createdAt ? td.createdAt : new Date().toISOString();
    const updatedAt =
      typeof td.updatedAt === 'string' && td.updatedAt ? td.updatedAt : createdAt;
    validatedTodos.push({
      id: td.id,
      title: cleanedTitle,
      completed,
      subjectId,
      dueDate,
      createdAt,
      updatedAt,
      completedAt: completed
        ? typeof td.completedAt === 'string' && td.completedAt
          ? td.completedAt
          : updatedAt
        : null,
    });
  }

  return {
    valid: true,
    payload: {
      schemaVersion: 1,
      weeklyGoalMinutes: obj.weeklyGoalMinutes,
      subjects: validatedSubjects,
      sessions: validatedSessions,
      exams: validatedExams,
      todos: validatedTodos,
      ...(profile ? { profile } : {}),
      updatedAt: new Date().toISOString(),
    },
  };
}
