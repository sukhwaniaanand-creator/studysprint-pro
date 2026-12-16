import test from 'node:test';
import assert from 'node:assert/strict';
import type { StudySession, SubjectCatalogItem } from '../types/study';
import { addLocalDays, diffLocalDays, isValidCalendarDate } from './dateUtils';
import {
  filterSessions,
  getConfidenceTrendPoints,
  getDailyBreakdown7Days,
  getDailyStreak,
  getGoalProgress,
  getRolling7DayMinutes,
  getSmartAlerts,
  getSubjectBreakdown,
  getWeakestSubject,
  getWeeklyComparison,
  sortSessionsNewestFirst,
} from './analytics';
import {
  validateExamInput,
  validateImportedBackup,
  validateSessionForm,
  validateSubjectName,
  validateWeeklyGoalHours,
} from './validation';
import {
  buildSampleWeekData,
  createDefaultPayload,
  loadFromStorage,
  removeSampleWeekData,
  saveToStorage,
} from './storage';

const SUBJECTS: SubjectCatalogItem[] = [
  {
    id: 'subj_math',
    name: 'Mathematics',
    normalizedKey: 'mathematics',
    type: 'predefined',
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'subj_physics',
    name: 'Physics',
    normalizedKey: 'physics',
    type: 'predefined',
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'subj_chemistry',
    name: 'Chemistry',
    normalizedKey: 'chemistry',
    type: 'predefined',
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

function makeSession(
  id: string,
  date: string,
  subjectId: string,
  durationMinutes: number,
  confidence: 1 | 2 | 3 | 4 | 5,
  createdAt = `${date}T12:00:00.000Z`,
  note = ''
): StudySession {
  return {
    id,
    date,
    subjectId,
    durationMinutes,
    confidence,
    note,
    isSample: false,
    createdAt,
    updatedAt: createdAt,
  };
}

test('calendar date validation rejects impossible dates and handles leap years', () => {
  assert.equal(isValidCalendarDate('2026-02-29'), false);
  assert.equal(isValidCalendarDate('2024-02-29'), true);
  assert.equal(isValidCalendarDate('2026-02-30'), false);
  assert.equal(isValidCalendarDate('2026-04-31'), false);
  assert.equal(isValidCalendarDate('2026-12-16'), true);
  assert.equal(addLocalDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffLocalDays('2026-12-16', '2026-12-13'), 3);
});

test('F1 & F3 validation enforces required fields, future dates, integer bounds, and daily 1440-min cap', () => {
  const today = '2026-12-16';
  const existing: StudySession[] = [
    makeSession('s1', '2026-12-16', 'subj_math', 1300, 4),
  ];

  // Empty fields
  const emptyRes = validateSessionForm(
    { subjectId: '', date: '', durationMinutes: '', confidence: null, note: '' },
    SUBJECTS,
    existing,
    { today }
  );
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.subjectId);
  assert.ok(emptyRes.errors.date);
  assert.ok(emptyRes.errors.durationMinutes);
  assert.ok(emptyRes.errors.confidence);

  // Future date
  const futureRes = validateSessionForm(
    { subjectId: 'subj_math', date: '2026-12-17', durationMinutes: '60', confidence: 4, note: '' },
    SUBJECTS,
    existing,
    { today }
  );
  assert.equal(futureRes.valid, false);
  assert.match(futureRes.errors.date ?? '', /Future dates/);

  // Decimal / >1440 duration
  const decimalRes = validateSessionForm(
    { subjectId: 'subj_math', date: '2026-12-15', durationMinutes: '45.5', confidence: 4, note: '' },
    SUBJECTS,
    existing,
    { today }
  );
  assert.equal(decimalRes.valid, false);

  // Daily cap exceeded when adding 200 min onto 1300 min
  const capAddRes = validateSessionForm(
    { subjectId: 'subj_physics', date: '2026-12-16', durationMinutes: '200', confidence: 3, note: '' },
    SUBJECTS,
    existing,
    { today }
  );
  assert.equal(capAddRes.valid, false);
  assert.match(capAddRes.errors.durationMinutes ?? '', /140 min remaining/);

  // Editing s1 (1300 min) to 1440 min excludes s1 original duration and succeeds
  const capEditRes = validateSessionForm(
    { subjectId: 'subj_math', date: '2026-12-16', durationMinutes: '1440', confidence: 5, note: '' },
    SUBJECTS,
    existing,
    { today, editingSessionId: 's1' }
  );
  assert.equal(capEditRes.valid, true);
});

test('F5 rolling 7-day calculation includes [today-6, today] and excludes today-7', () => {
  const today = '2026-12-16';
  const sessions = [
    makeSession('s1', '2026-12-16', 'subj_math', 60, 4), // Day 0 (included)
    makeSession('s2', '2026-12-10', 'subj_physics', 45, 3), // Day -6 (included)
    makeSession('s3', '2026-12-09', 'subj_chemistry', 120, 5), // Day -7 (excluded)
  ];
  const mins = getRolling7DayMinutes(sessions, today);
  assert.equal(mins, 105);

  const goalMet = getGoalProgress(150, 100);
  assert.equal(goalMet.percentRaw, 150);
  assert.equal(goalMet.barWidthPercent, 100);
  assert.equal(goalMet.surplusMinutes, 50);
  assert.equal(goalMet.remainingMinutes, 0);
  assert.equal(goalMet.goalReached, true);
});

test('F5 weakest subject handles empty, single-subject, and deterministic tie-breaking', () => {
  // Empty
  assert.equal(getWeakestSubject([], SUBJECTS).status, 'empty');

  // Single subject
  const oneSubj = getWeakestSubject(
    [makeSession('s1', '2026-12-16', 'subj_math', 60, 5)],
    SUBJECTS
  );
  assert.equal(oneSubj.status, 'single_subject');

  // Tie-breaker 1: equal avg confidence (3.0), lowest most-recent confidence wins
  const tieRecent = getWeakestSubject(
    [
      makeSession('m1', '2026-12-14', 'subj_math', 60, 2),
      makeSession('m2', '2026-12-16', 'subj_math', 60, 4), // avg 3.0, latest 4
      makeSession('p1', '2026-12-14', 'subj_physics', 60, 4),
      makeSession('p2', '2026-12-16', 'subj_physics', 60, 2), // avg 3.0, latest 2 -> weaker
    ],
    SUBJECTS
  );
  assert.equal(tieRecent.status, 'ranked');
  if (tieRecent.status === 'ranked') {
    assert.equal(tieRecent.subjectId, 'subj_physics');
  }

  // Tie-breaker 2: equal avg and equal latest confidence -> fewer total minutes wins
  const tieMinutes = getWeakestSubject(
    [
      makeSession('m1', '2026-12-16', 'subj_math', 90, 3),
      makeSession('p1', '2026-12-16', 'subj_physics', 45, 3),
    ],
    SUBJECTS
  );
  assert.equal(tieMinutes.status, 'ranked');
  if (tieMinutes.status === 'ranked') {
    assert.equal(tieMinutes.subjectId, 'subj_physics');
  }

  // Tie-breaker 3: equal avg, latest, and minutes -> alphabetical wins (Chemistry < Physics)
  const tieAlpha = getWeakestSubject(
    [
      makeSession('p1', '2026-12-16', 'subj_physics', 60, 3),
      makeSession('c1', '2026-12-16', 'subj_chemistry', 60, 3),
    ],
    SUBJECTS
  );
  assert.equal(tieAlpha.status, 'ranked');
  if (tieAlpha.status === 'ranked') {
    assert.equal(tieAlpha.subjectId, 'subj_chemistry');
  }
});

test('F6 smart alerts trigger 3-day inactivity only on studied subjects and update goal/low-confidence alerts', () => {
  const today = '2026-12-16';
  // Chemistry is NOT studied -> must NOT emit inactivity alert
  // Physics last studied 3 days ago (2026-12-13) with confidence 2 -> emits inactivity AND low-confidence
  const sessions = [
    makeSession('s1', '2026-12-13', 'subj_physics', 60, 2),
    makeSession('s2', '2026-12-16', 'subj_math', 120, 4),
  ];

  const alerts = getSmartAlerts(sessions, SUBJECTS, 600, today);
  const inactivePhysics = alerts.find((a) => a.id === 'alert-inactive-subj_physics');
  const inactiveChem = alerts.find((a) => a.id === 'alert-inactive-subj_chemistry');
  const lowConfPhysics = alerts.find((a) => a.id === 'alert-lowconf-subj_physics');
  const goalAlert = alerts.find((a) => a.type === 'goal');

  assert.ok(inactivePhysics);
  assert.equal(inactiveChem, undefined);
  assert.ok(lowConfPhysics);
  assert.match(goalAlert?.message ?? '', /7 hours/); // 600 - 180 = 420m = 7 hours
});

test('F4 filtering & newest-first sorting do not mutate source sessions', () => {
  const sessions = [
    makeSession('s1', '2026-12-10', 'subj_math', 40, 4, '2026-12-10T09:00:00Z', 'Algebra'),
    makeSession('s2', '2026-12-16', 'subj_physics', 60, 3, '2026-12-16T09:00:00Z', 'Optics'),
    makeSession('s3', '2026-12-16', 'subj_math', 30, 5, '2026-12-16T14:00:00Z', 'Calculus'),
  ];

  const sorted = sortSessionsNewestFirst(sessions);
  assert.deepEqual(
    sorted.map((s) => s.id),
    ['s3', 's2', 's1']
  );

  const filtered = filterSessions(sessions, SUBJECTS, {
    query: 'calc',
    subjectId: 'subj_math',
    fromDate: '2026-12-15',
    toDate: '2026-12-16',
  });
  assert.deepEqual(
    filtered.map((s) => s.id),
    ['s3']
  );
});

test('O1 daily streak preserves active streak from yesterday and resets on missed day', () => {
  const today = '2026-12-16';
  const yesterdayStreak = getDailyStreak(
    [
      makeSession('s1', '2026-12-15', 'subj_math', 30, 4),
      makeSession('s2', '2026-12-14', 'subj_math', 30, 4),
    ],
    today
  );
  assert.equal(yesterdayStreak.days, 2);
  assert.equal(yesterdayStreak.status, 'at_risk_yesterday');

  const brokenStreak = getDailyStreak(
    [makeSession('s1', '2026-12-14', 'subj_math', 30, 4)],
    today
  );
  assert.equal(brokenStreak.days, 0);
  assert.equal(brokenStreak.status, 'inactive');
});

test('Subject normalization prevents case-insensitive duplicates and breakdown uses renamed display name', () => {
  const dup = validateSubjectName('  mathematics ', SUBJECTS);
  assert.equal(dup.valid, false);
  assert.ok(dup.duplicateSubject);

  const renamedSubjects = SUBJECTS.map((s) =>
    s.id === 'subj_math'
      ? { ...s, name: 'AP Calculus', normalizedKey: 'ap calculus' }
      : s
  );
  const breakdown = getSubjectBreakdown(
    [makeSession('s1', '2026-12-16', 'subj_math', 90, 4)],
    renamedSubjects,
    '7d',
    '2026-12-16'
  );
  assert.equal(breakdown[0].subjectName, 'AP Calculus');
});

test('Sample data isolation, storage corruption recovery, and JSON backup validation work cleanly', () => {
  const today = '2026-12-16';
  const base = createDefaultPayload();
  base.sessions.push(makeSession('personal_1', today, 'subj_math', 100, 5));

  const withSample = buildSampleWeekData(base, today);
  assert.ok(withSample.sessions.some((s) => s.id === 'personal_1' && !s.isSample));
  assert.ok(withSample.sessions.some((s) => s.isSample));

  const removed = removeSampleWeekData(withSample);
  assert.equal(removed.sessions.length, 1);
  assert.equal(removed.sessions[0].id, 'personal_1');

  // Mock Storage for corruption recovery + quota check
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  } as Storage;

  store.set('studysprint_pro_v1', '{not valid json');
  const recovered = loadFromStorage(mockStorage, today);
  assert.equal(recovered.recoveredFromCorruption, true);
  assert.equal(recovered.payload.subjects.length, 8);

  const saveRes = saveToStorage(removed, mockStorage);
  assert.equal(saveRes.ok, true);

  // Backup validation rejects invalid payload & accepts valid payload
  assert.equal(validateImportedBackup({ schemaVersion: 2 }, today).valid, false);
  const validImport = validateImportedBackup(JSON.parse(store.get('studysprint_pro_v1')!), today);
  assert.equal(validImport.valid, true);

  // Goal & Exam validations
  assert.equal(validateWeeklyGoalHours('12.5').minutes, 750);
  assert.equal(validateWeeklyGoalHours('0').valid, false);
  assert.equal(
    validateExamInput({ title: 'Midterm', subjectId: 'subj_math', examDate: '2026-12-15' }, SUBJECTS, {
      today,
    }).valid,
    false
  );
  assert.equal(
    validateExamInput({ title: 'Midterm', subjectId: 'subj_math', examDate: '2026-12-16' }, SUBJECTS, {
      today,
    }).valid,
    true
  );
});

test('getDailyBreakdown7Days returns 7 chronological days ending on today with accurate totals', () => {
  const today = '2026-12-16';
  const sessions = [
    makeSession('s1', '2026-12-16', 'subj_math', 45, 4),
    makeSession('s2', '2026-12-16', 'subj_physics', 30, 5),
    makeSession('s3', '2026-12-10', 'subj_chemistry', 60, 3),
    makeSession('s4', '2026-12-09', 'subj_math', 120, 4), // outside 7-day window
  ];

  const days = getDailyBreakdown7Days(sessions, today);
  assert.equal(days.length, 7);
  assert.equal(days[0].date, '2026-12-10');
  assert.equal(days[0].minutes, 60);
  assert.equal(days[0].isToday, false);
  assert.equal(days[6].date, '2026-12-16');
  assert.equal(days[6].minutes, 75);
  assert.equal(days[6].isToday, true);
});

test('getWeeklyComparison and getConfidenceTrendPoints compute accurate period deltas and daily confidence', () => {
  const today = '2026-12-16';
  const sessions = [
    makeSession('s1', '2026-12-16', 'subj_math', 90, 5),
    makeSession('s2', '2026-12-16', 'subj_physics', 30, 3),
    makeSession('s3', '2026-12-12', 'subj_chemistry', 60, 4),
    makeSession('s4', '2026-12-09', 'subj_math', 60, 2), // prev 7d
    makeSession('s5', '2026-12-03', 'subj_math', 30, 4), // prev 7d
    makeSession('s6', '2026-12-02', 'subj_math', 99, 5), // older than prev 7d
  ];

  const comparison = getWeeklyComparison(sessions, today);
  assert.equal(comparison.current7DaysMinutes, 180);
  assert.equal(comparison.previous7DaysMinutes, 90);
  assert.equal(comparison.deltaMinutes, 90);
  assert.equal(comparison.deltaPercent, 100);
  assert.equal(comparison.avgSessionMinutesCurrent, 60);

  const trend = getConfidenceTrendPoints(sessions, '7d', today);
  assert.equal(trend.length, 2);
  assert.equal(trend[0].date, '2026-12-12');
  assert.equal(trend[0].avgConfidence, 4);
  assert.equal(trend[1].date, '2026-12-16');
  assert.equal(trend[1].avgConfidence, 4);
});


