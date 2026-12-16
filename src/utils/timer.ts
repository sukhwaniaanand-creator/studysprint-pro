import type { StudyTimerState, SubjectCatalogItem } from '../types/study';

export const TIMER_STORAGE_KEY = 'studysprint_pro_timer_v1';
export const TIMER_PRESETS = [15, 25, 45, 60] as const;
export const DEFAULT_TIMER_MINUTES = 25;
export const MIN_TIMER_MINUTES = 1;
export const MAX_TIMER_MINUTES = 180;
export const MAX_RECOVERY_GAP_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface TimerSnapshot {
  elapsedMs: number;
  targetMs: number;
  remainingMs: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  elapsedWholeMinutes: number;
  progressRatio: number;
}

export function createDefaultTimerState(
  subjects: SubjectCatalogItem[],
  nowMs: number = Date.now()
): StudyTimerState {
  const firstActive = subjects.find((s) => s.status === 'active')?.id ?? '';
  return {
    targetMinutes: DEFAULT_TIMER_MINUTES,
    selectedSubjectId: firstActive,
    accumulatedMs: 0,
    runStartedAtMs: null,
    savedAtMs: nowMs,
  };
}

export function validateTimerMinutes(raw: string): {
  valid: boolean;
  minutes?: number;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: `Enter a whole number between ${MIN_TIMER_MINUTES} and ${MAX_TIMER_MINUTES} minutes.`,
    };
  }
  const parsed = Number(trimmed);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_TIMER_MINUTES ||
    parsed > MAX_TIMER_MINUTES
  ) {
    return {
      valid: false,
      error: `Enter a whole number between ${MIN_TIMER_MINUTES} and ${MAX_TIMER_MINUTES} minutes.`,
    };
  }
  return { valid: true, minutes: parsed };
}

export function computeTimerSnapshot(
  state: StudyTimerState,
  nowMs: number = Date.now()
): TimerSnapshot {
  const isRunning = state.runStartedAtMs !== null;
  const activeDelta =
    state.runStartedAtMs !== null ? Math.max(0, nowMs - state.runStartedAtMs) : 0;
  const elapsedMs = Math.max(0, state.accumulatedMs + activeDelta);
  const targetMs = Math.max(1, state.targetMinutes) * 60_000;
  const remainingMs = Math.max(0, targetMs - elapsedMs);
  const isCompleted = elapsedMs >= targetMs;
  const isPaused = !isRunning && elapsedMs > 0 && !isCompleted;
  const elapsedWholeMinutes = Math.floor(elapsedMs / 60_000);
  const progressRatio = Math.min(1, elapsedMs / targetMs);

  return {
    elapsedMs,
    targetMs,
    remainingMs,
    isRunning,
    isPaused,
    isCompleted,
    elapsedWholeMinutes,
    progressRatio,
  };
}

export function formatTimerClock(ms: number, mode: 'countdown' | 'elapsed' = 'countdown'): string {
  const clamped = Math.max(0, ms);
  const totalSeconds =
    mode === 'countdown'
      ? clamped === 0
        ? 0
        : Math.ceil(clamped / 1000)
      : Math.floor(clamped / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function recoverTimerState(
  raw: unknown,
  subjects: SubjectCatalogItem[],
  nowMs: number = Date.now()
): { state: StudyTimerState; recoveredNotice: string | null } {
  const fallback = createDefaultTimerState(subjects, nowMs);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: fallback, recoveredNotice: null };
  }

  const obj = raw as Record<string, unknown>;
  const targetMinutes =
    typeof obj.targetMinutes === 'number' &&
    Number.isInteger(obj.targetMinutes) &&
    obj.targetMinutes >= MIN_TIMER_MINUTES &&
    obj.targetMinutes <= MAX_TIMER_MINUTES
      ? obj.targetMinutes
      : DEFAULT_TIMER_MINUTES;

  const subjectIds = new Set(subjects.map((s) => s.id));
  const selectedSubjectId =
    typeof obj.selectedSubjectId === 'string' &&
    (obj.selectedSubjectId === '' || subjectIds.has(obj.selectedSubjectId))
      ? obj.selectedSubjectId
      : fallback.selectedSubjectId;

  const targetMs = targetMinutes * 60_000;
  const maxAccumulated = MAX_TIMER_MINUTES * 60_000;
  const rawAccumulated =
    typeof obj.accumulatedMs === 'number' &&
    Number.isFinite(obj.accumulatedMs) &&
    obj.accumulatedMs >= 0
      ? Math.min(maxAccumulated, obj.accumulatedMs)
      : 0;

  const rawRunStarted =
    typeof obj.runStartedAtMs === 'number' &&
    Number.isFinite(obj.runStartedAtMs) &&
    obj.runStartedAtMs > 0
      ? obj.runStartedAtMs
      : null;

  if (rawRunStarted === null) {
    const recoveredPaused =
      rawAccumulated > 0
        ? `Restored your paused ${targetMinutes}m timer (${formatTimerClock(Math.max(0, targetMs - rawAccumulated))} remaining).`
        : null;
    return {
      state: {
        targetMinutes,
        selectedSubjectId,
        accumulatedMs: rawAccumulated,
        runStartedAtMs: null,
        savedAtMs: nowMs,
      },
      recoveredNotice: recoveredPaused,
    };
  }

  // Handle clock skew or abandoned multi-day running timers sensibly
  const awayGapMs = nowMs - rawRunStarted;
  if (awayGapMs < -60_000 || awayGapMs > MAX_RECOVERY_GAP_MS) {
    const cappedAccumulated = Math.min(targetMs, rawAccumulated);
    return {
      state: {
        targetMinutes,
        selectedSubjectId,
        accumulatedMs: cappedAccumulated,
        runStartedAtMs: null,
        savedAtMs: nowMs,
      },
      recoveredNotice:
        'An older timer session was paused safely on reload. Resume or reset whenever ready.',
    };
  }

  const totalElapsedMs = rawAccumulated + Math.max(0, awayGapMs);
  if (totalElapsedMs >= targetMs) {
    // Target finished while tab was closed/reloaded: settle cleanly at completed state (paused at targetMs)
    return {
      state: {
        targetMinutes,
        selectedSubjectId,
        accumulatedMs: targetMs,
        runStartedAtMs: null,
        savedAtMs: nowMs,
      },
      recoveredNotice: `Your ${targetMinutes}-minute focus block finished! You can review and log it now.`,
    };
  }

  return {
    state: {
      targetMinutes,
      selectedSubjectId,
      accumulatedMs: rawAccumulated,
      runStartedAtMs: rawRunStarted,
      savedAtMs: nowMs,
    },
    recoveredNotice:
      awayGapMs > 1500
        ? `Resumed your ${targetMinutes}m timer seamlessly across reload.`
        : null,
  };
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

export function loadTimerState(
  subjects: SubjectCatalogItem[],
  customStorage?: Storage,
  nowMs: number = Date.now()
): { state: StudyTimerState; recoveredNotice: string | null } {
  const storage = getStorage(customStorage);
  if (!storage) {
    return { state: createDefaultTimerState(subjects, nowMs), recoveredNotice: null };
  }
  try {
    const rawText = storage.getItem(TIMER_STORAGE_KEY);
    if (!rawText) {
      return { state: createDefaultTimerState(subjects, nowMs), recoveredNotice: null };
    }
    const parsed = JSON.parse(rawText) as unknown;
    return recoverTimerState(parsed, subjects, nowMs);
  } catch {
    return { state: createDefaultTimerState(subjects, nowMs), recoveredNotice: null };
  }
}

export function saveTimerState(
  state: StudyTimerState,
  customStorage?: Storage
): void {
  const storage = getStorage(customStorage);
  if (!storage) return;
  try {
    storage.setItem(
      TIMER_STORAGE_KEY,
      JSON.stringify({
        ...state,
        savedAtMs: Date.now(),
      })
    );
  } catch {
    // Best-effort persistence for timer state
  }
}
