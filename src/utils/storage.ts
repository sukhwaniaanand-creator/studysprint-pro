import type {
  AvatarStyleId,
  ConfidenceRating,
  ExamItem,
  StorageLoadResult,
  StoragePayloadV1,
  StorageWriteResult,
  StudySession,
  SubjectCatalogItem,
  TodoItem,
  UserProfilePrefs,
} from '../types/study';
import { addLocalDays, getLocalToday, isValidCalendarDate } from './dateUtils';
import {
  cleanSubjectDisplayName,
  MAX_DAILY_MINUTES,
  MAX_EXAM_TITLE_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_SUBJECT_NAME_LENGTH,
  MAX_WEEKLY_GOAL_MINUTES,
  MIN_WEEKLY_GOAL_MINUTES,
  normalizeSubjectName,
  getLoggedMinutesOnDate,
} from './validation';
import { cleanTodoTitle, MAX_TODO_TITLE_LENGTH } from './todos';

export const STORAGE_KEY = 'studysprint_pro_v1';
export const CORRUPT_BACKUP_KEY = 'studysprint_pro_corrupt_backup';
export const DEFAULT_WEEKLY_GOAL_MINUTES = 600; // 10 hours
export const MAX_DISPLAY_NAME_LENGTH = 36;

const VALID_AVATARS: ReadonlySet<AvatarStyleId> = new Set([
  'scholar',
  'botanist',
  'coder',
  'artist',
]);

export const DEFAULT_PROFILE: UserProfilePrefs = {
  displayName: '',
  avatarId: 'scholar',
  themeMode: 'light',
};

export function sanitizeProfile(raw: unknown): UserProfilePrefs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_PROFILE };
  }
  const obj = raw as Record<string, unknown>;
  const displayName =
    typeof obj.displayName === 'string'
      ? obj.displayName.trim().replace(/\s+/g, ' ').slice(0, MAX_DISPLAY_NAME_LENGTH)
      : '';
  const avatarId =
    typeof obj.avatarId === 'string' && VALID_AVATARS.has(obj.avatarId as AvatarStyleId)
      ? (obj.avatarId as AvatarStyleId)
      : DEFAULT_PROFILE.avatarId;
  const themeMode = obj.themeMode === 'dark' ? 'dark' : 'light';
  return { displayName, avatarId, themeMode };
}

const PREDEFINED_SEED: Array<{ id: string; name: string }> = [
  { id: 'subj_math', name: 'Mathematics' },
  { id: 'subj_physics', name: 'Physics' },
  { id: 'subj_chemistry', name: 'Chemistry' },
  { id: 'subj_biology', name: 'Biology' },
  { id: 'subj_english', name: 'English' },
  { id: 'subj_history', name: 'History' },
  { id: 'subj_geography', name: 'Geography' },
  { id: 'subj_cs', name: 'Computer Science' },
];

export function createPredefinedSubjects(): SubjectCatalogItem[] {
  const now = new Date().toISOString();
  return PREDEFINED_SEED.map((item) => ({
    id: item.id,
    name: item.name,
    normalizedKey: normalizeSubjectName(item.name),
    type: 'predefined',
    status: 'active',
    createdAt: now,
  }));
}

export function createDefaultPayload(): StoragePayloadV1 {
  return {
    schemaVersion: 1,
    weeklyGoalMinutes: DEFAULT_WEEKLY_GOAL_MINUTES,
    subjects: createPredefinedSubjects(),
    sessions: [],
    exams: [],
    todos: [],
    profile: { ...DEFAULT_PROFILE },
    updatedAt: new Date().toISOString(),
  };
}

export function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getStorage(customStorage?: Storage): Storage | null {
  if (customStorage) return customStorage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizePayload(
  raw: unknown,
  today: string = getLocalToday()
): {
  payload: StoragePayloadV1;
  hadCorruption: boolean;
  droppedSessionCount: number;
  droppedExamCount: number;
} {
  const defaults = createPredefinedSubjects();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      payload: createDefaultPayload(),
      hadCorruption: true,
      droppedSessionCount: 0,
      droppedExamCount: 0,
    };
  }

  const obj = raw as Record<string, unknown>;
  let hadCorruption = obj.schemaVersion !== 1;

  // Weekly goal
  let weeklyGoalMinutes = DEFAULT_WEEKLY_GOAL_MINUTES;
  if (
    typeof obj.weeklyGoalMinutes === 'number' &&
    Number.isInteger(obj.weeklyGoalMinutes) &&
    obj.weeklyGoalMinutes >= MIN_WEEKLY_GOAL_MINUTES &&
    obj.weeklyGoalMinutes <= MAX_WEEKLY_GOAL_MINUTES
  ) {
    weeklyGoalMinutes = obj.weeklyGoalMinutes;
  } else if (obj.weeklyGoalMinutes !== undefined) {
    hadCorruption = true;
  }

  // Subjects: start with predefined map, then merge stored entries
  const subjectById = new Map<string, SubjectCatalogItem>();
  const usedNormalized = new Set<string>();

  if (Array.isArray(obj.subjects)) {
    for (const item of obj.subjects) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        hadCorruption = true;
        continue;
      }
      const s = item as Record<string, unknown>;
      if (typeof s.id !== 'string' || !s.id.trim() || typeof s.name !== 'string') {
        hadCorruption = true;
        continue;
      }
      const cleanedName = cleanSubjectDisplayName(s.name);
      const normalizedKey = normalizeSubjectName(s.name);
      if (
        !cleanedName ||
        cleanedName.length > MAX_SUBJECT_NAME_LENGTH ||
        subjectById.has(s.id) ||
        usedNormalized.has(normalizedKey)
      ) {
        hadCorruption = true;
        continue;
      }
      const type =
        s.type === 'predefined' || s.type === 'custom'
          ? s.type
          : s.isPredefined === true
            ? 'predefined'
            : 'custom';
      const status = s.status === 'archived' ? 'archived' : 'active';
      subjectById.set(s.id, {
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
      usedNormalized.add(normalizedKey);
    }
  } else if (obj.subjects !== undefined) {
    hadCorruption = true;
  }

  // Ensure all predefined subjects exist by ID (without clobbering user renames/archives)
  for (const preset of defaults) {
    if (!subjectById.has(preset.id) && !usedNormalized.has(preset.normalizedKey)) {
      subjectById.set(preset.id, preset);
      usedNormalized.add(preset.normalizedKey);
    }
  }

  const subjects = Array.from(subjectById.values());

  // Sessions
  const sessions: StudySession[] = [];
  const seenSessionIds = new Set<string>();
  const dailyTotals = new Map<string, number>();
  let droppedSessionCount = 0;

  if (Array.isArray(obj.sessions)) {
    for (const item of obj.sessions) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        droppedSessionCount += 1;
        hadCorruption = true;
        continue;
      }
      const row = item as Record<string, unknown>;
      const validId = typeof row.id === 'string' && row.id.trim().length > 0 && !seenSessionIds.has(row.id);
      const validDate = typeof row.date === 'string' && isValidCalendarDate(row.date) && row.date <= today;
      const validSubject = typeof row.subjectId === 'string' && subjectById.has(row.subjectId);
      const validDuration =
        typeof row.durationMinutes === 'number' &&
        Number.isInteger(row.durationMinutes) &&
        row.durationMinutes >= 1 &&
        row.durationMinutes <= MAX_DAILY_MINUTES;
      const validConfidence =
        typeof row.confidence === 'number' &&
        Number.isInteger(row.confidence) &&
        row.confidence >= 1 &&
        row.confidence <= 5;

      if (!validId || !validDate || !validSubject || !validDuration || !validConfidence) {
        droppedSessionCount += 1;
        hadCorruption = true;
        continue;
      }

      const daySum = (dailyTotals.get(row.date as string) ?? 0) + (row.durationMinutes as number);
      if (daySum > MAX_DAILY_MINUTES) {
        droppedSessionCount += 1;
        hadCorruption = true;
        continue;
      }

      dailyTotals.set(row.date as string, daySum);
      seenSessionIds.add(row.id as string);

      const note =
        typeof row.note === 'string' ? row.note.trim().slice(0, MAX_NOTE_LENGTH) : '';
      sessions.push({
        id: row.id as string,
        date: row.date as string,
        subjectId: row.subjectId as string,
        durationMinutes: row.durationMinutes as number,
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
  } else if (obj.sessions !== undefined) {
    hadCorruption = true;
  }

  // Exams
  const exams: ExamItem[] = [];
  const seenExamIds = new Set<string>();
  let droppedExamCount = 0;

  if (Array.isArray(obj.exams)) {
    for (const item of obj.exams) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        droppedExamCount += 1;
        hadCorruption = true;
        continue;
      }
      const ex = item as Record<string, unknown>;
      const validId = typeof ex.id === 'string' && ex.id.trim().length > 0 && !seenExamIds.has(ex.id);
      const validTitle = typeof ex.title === 'string' && ex.title.trim().length > 0;
      const validSubject = typeof ex.subjectId === 'string' && subjectById.has(ex.subjectId);
      const validDate = typeof ex.examDate === 'string' && isValidCalendarDate(ex.examDate);

      if (!validId || !validTitle || !validSubject || !validDate) {
        droppedExamCount += 1;
        hadCorruption = true;
        continue;
      }

      seenExamIds.add(ex.id as string);
      exams.push({
        id: ex.id as string,
        title: (ex.title as string).trim().slice(0, MAX_EXAM_TITLE_LENGTH),
        subjectId: ex.subjectId as string,
        examDate: ex.examDate as string,
        isSample: Boolean(ex.isSample),
        createdAt:
          typeof ex.createdAt === 'string' && ex.createdAt
            ? ex.createdAt
            : new Date().toISOString(),
      });
    }
  } else if (obj.exams !== undefined) {
    hadCorruption = true;
  }

  // Todos (optional in older v1 payloads; sanitized strictly when present)
  const todos: TodoItem[] = [];
  const seenTodoIds = new Set<string>();
  if (Array.isArray(obj.todos)) {
    for (const item of obj.todos) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        hadCorruption = true;
        continue;
      }
      const td = item as Record<string, unknown>;
      const validId =
        typeof td.id === 'string' && td.id.trim().length > 0 && !seenTodoIds.has(td.id);
      const cleanedTitle = typeof td.title === 'string' ? cleanTodoTitle(td.title) : '';
      const validTitle =
        cleanedTitle.length > 0 && cleanedTitle.length <= MAX_TODO_TITLE_LENGTH;
      const validSubject =
        td.subjectId === null ||
        td.subjectId === undefined ||
        (typeof td.subjectId === 'string' &&
          (td.subjectId === '' || subjectById.has(td.subjectId)));
      const validDueDate =
        td.dueDate === null ||
        td.dueDate === undefined ||
        (typeof td.dueDate === 'string' &&
          (td.dueDate === '' || isValidCalendarDate(td.dueDate)));

      if (!validId || !validTitle || !validSubject || !validDueDate) {
        hadCorruption = true;
        continue;
      }

      seenTodoIds.add(td.id as string);
      const completed = Boolean(td.completed);
      const createdAt =
        typeof td.createdAt === 'string' && td.createdAt
          ? td.createdAt
          : new Date().toISOString();
      const updatedAt =
        typeof td.updatedAt === 'string' && td.updatedAt ? td.updatedAt : createdAt;
      const completedAt = completed
        ? typeof td.completedAt === 'string' && td.completedAt
          ? td.completedAt
          : updatedAt
        : null;

      todos.push({
        id: td.id as string,
        title: cleanedTitle,
        completed,
        subjectId:
          typeof td.subjectId === 'string' && td.subjectId.trim()
            ? td.subjectId.trim()
            : null,
        dueDate:
          typeof td.dueDate === 'string' && td.dueDate.trim()
            ? td.dueDate.trim()
            : null,
        createdAt,
        updatedAt,
        completedAt,
      });
    }
  } else if (obj.todos !== undefined) {
    hadCorruption = true;
  }

  return {
    payload: {
      schemaVersion: 1,
      weeklyGoalMinutes,
      subjects,
      sessions,
      exams,
      todos,
      profile: sanitizeProfile(obj.profile),
      updatedAt:
        typeof obj.updatedAt === 'string' && obj.updatedAt
          ? obj.updatedAt
          : new Date().toISOString(),
    },
    hadCorruption,
    droppedSessionCount,
    droppedExamCount,
  };
}

export function loadFromStorage(
  customStorage?: Storage,
  today: string = getLocalToday()
): StorageLoadResult {
  const storage = getStorage(customStorage);
  if (!storage) {
    return {
      payload: createDefaultPayload(),
      recoveredFromCorruption: false,
      droppedSessionCount: 0,
      droppedExamCount: 0,
      storageAvailable: false,
      errorMessage:
        'Browser LocalStorage is unavailable or restricted. Changes in this session will not persist after closing.',
    };
  }

  let rawText: string | null = null;
  try {
    rawText = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      payload: createDefaultPayload(),
      recoveredFromCorruption: false,
      droppedSessionCount: 0,
      droppedExamCount: 0,
      storageAvailable: false,
      errorMessage:
        'Unable to read from browser LocalStorage due to security or privacy restrictions.',
    };
  }

  if (rawText === null) {
    return {
      payload: createDefaultPayload(),
      recoveredFromCorruption: false,
      droppedSessionCount: 0,
      droppedExamCount: 0,
      storageAvailable: true,
      errorMessage: null,
    };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    const sanitized = sanitizePayload(parsed, today);
    if (sanitized.hadCorruption) {
      try {
        storage.setItem(CORRUPT_BACKUP_KEY, rawText);
        storage.setItem(STORAGE_KEY, JSON.stringify(sanitized.payload));
      } catch {
        // Best-effort backup/rewrite
      }
      return {
        payload: sanitized.payload,
        recoveredFromCorruption: true,
        droppedSessionCount: sanitized.droppedSessionCount,
        droppedExamCount: sanitized.droppedExamCount,
        storageAvailable: true,
        errorMessage: null,
      };
    }

    return {
      payload: sanitized.payload,
      recoveredFromCorruption: false,
      droppedSessionCount: 0,
      droppedExamCount: 0,
      storageAvailable: true,
      errorMessage: null,
    };
  } catch {
    try {
      storage.setItem(CORRUPT_BACKUP_KEY, rawText);
    } catch {
      // Best-effort backup
    }
    const fresh = createDefaultPayload();
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore secondary write failure
    }
    return {
      payload: fresh,
      recoveredFromCorruption: true,
      droppedSessionCount: 0,
      droppedExamCount: 0,
      storageAvailable: true,
      errorMessage: null,
    };
  }
}

export function saveToStorage(
  payload: StoragePayloadV1,
  customStorage?: Storage
): StorageWriteResult {
  const storage = getStorage(customStorage);
  if (!storage) {
    return {
      ok: false,
      errorMessage:
        'Browser LocalStorage is unavailable. Your recent change could not be saved permanently.',
    };
  }

  try {
    const serialized = JSON.stringify({
      ...payload,
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    });
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: true, errorMessage: null };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' ||
        err.message.toLowerCase().includes('quota'));
    return {
      ok: false,
      errorMessage: isQuota
        ? 'Browser LocalStorage quota exceeded. Export a JSON backup and remove old records before saving more data.'
        : 'Failed to write to browser LocalStorage. Your latest change is kept in memory only and was not saved permanently.',
    };
  }
}

export function buildSampleWeekData(
  current: StoragePayloadV1,
  today: string = getLocalToday()
): StoragePayloadV1 {
  // Remove any existing sample items first so toggling/reloading never duplicates samples
  const personalSessions = current.sessions.filter((s) => !s.isSample);
  const personalExams = current.exams.filter((e) => !e.isSample);

  const nowIso = new Date().toISOString();

  // Ensure predefined IDs exist (even if renamed, we attach to the stable ID)
  const subjectIds = new Set(current.subjects.map((s) => s.id));
  const subjects = [...current.subjects];
  for (const preset of createPredefinedSubjects()) {
    if (!subjectIds.has(preset.id)) {
      subjects.push(preset);
    }
  }

  const candidateSessions: Array<Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>> = [
    {
      date: today,
      subjectId: 'subj_math',
      durationMinutes: 90,
      confidence: 4,
      note: 'Integration by parts and definite integral practice problems',
      isSample: true,
    },
    {
      date: addLocalDays(today, -1),
      subjectId: 'subj_cs',
      durationMinutes: 75,
      confidence: 5,
      note: 'Binary search trees and recursion tracing worksheet',
      isSample: true,
    },
    {
      date: addLocalDays(today, -1),
      subjectId: 'subj_chemistry',
      durationMinutes: 50,
      confidence: 3,
      note: 'Chemical equilibrium constants and Le Chatelier examples',
      isSample: true,
    },
    {
      date: addLocalDays(today, -2),
      subjectId: 'subj_english',
      durationMinutes: 45,
      confidence: 4,
      note: 'Analytical essay outline and thesis revision',
      isSample: true,
    },
    {
      date: addLocalDays(today, -4),
      subjectId: 'subj_physics',
      durationMinutes: 60,
      confidence: 2,
      note: 'Electromagnetic induction numericals — need extra review',
      isSample: true,
    },
    {
      date: addLocalDays(today, -5),
      subjectId: 'subj_physics',
      durationMinutes: 40,
      confidence: 2,
      note: 'Faraday law derivations and conceptual questions',
      isSample: true,
    },
    {
      date: addLocalDays(today, -6),
      subjectId: 'subj_biology',
      durationMinutes: 65,
      confidence: 4,
      note: 'Cellular respiration diagrams and ATP yield summary',
      isSample: true,
    },
  ];

  const mergedSessions = [...personalSessions];

  candidateSessions.forEach((sample, idx) => {
    const existingForDay = getLoggedMinutesOnDate(mergedSessions, sample.date);
    const available = MAX_DAILY_MINUTES - existingForDay;
    if (available <= 0) return;

    const durationMinutes = Math.min(sample.durationMinutes, available);
    const ts = new Date(Date.now() - idx * 60_000).toISOString();
    mergedSessions.push({
      id: `sample_sess_${idx + 1}_${Date.now().toString(36)}`,
      date: sample.date,
      subjectId: sample.subjectId,
      durationMinutes,
      confidence: sample.confidence,
      note: sample.note,
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  const sampleExams: ExamItem[] = [
    {
      id: `sample_exam_1_${Date.now().toString(36)}`,
      title: 'Physics Unit Test: Electromagnetism',
      subjectId: 'subj_physics',
      examDate: addLocalDays(today, 5),
      isSample: true,
      createdAt: nowIso,
    },
    {
      id: `sample_exam_2_${Date.now().toString(36)}`,
      title: 'Calculus Midterm Exam',
      subjectId: 'subj_math',
      examDate: addLocalDays(today, 12),
      isSample: true,
      createdAt: nowIso,
    },
  ];

  return {
    ...current,
    subjects,
    sessions: mergedSessions,
    exams: [...personalExams, ...sampleExams],
    updatedAt: nowIso,
  };
}

export function removeSampleWeekData(current: StoragePayloadV1): StoragePayloadV1 {
  return {
    ...current,
    sessions: current.sessions.filter((s) => !s.isSample),
    exams: current.exams.filter((e) => !e.isSample),
    updatedAt: new Date().toISOString(),
  };
}
