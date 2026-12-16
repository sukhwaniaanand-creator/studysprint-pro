import test from 'node:test';
import assert from 'node:assert/strict';
import type { SubjectCatalogItem, TodoItem } from '../types/study';
import {
  filterAndPartitionTodos,
  getTodayTodosSummary,
  getTodoProgress,
  validateTodoInput,
} from './todos';
import {
  computeTimerSnapshot,
  createDefaultTimerState,
  formatTimerClock,
  MAX_RECOVERY_GAP_MS,
  recoverTimerState,
  TIMER_PRESETS,
  validateTimerMinutes,
} from './timer';
import { createDefaultPayload, loadFromStorage, saveToStorage } from './storage';
import { validateImportedBackup } from './validation';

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
    id: 'subj_cs',
    name: 'Computer Science',
    normalizedKey: 'computer science',
    type: 'predefined',
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'subj_arch',
    name: 'Latin',
    normalizedKey: 'latin',
    type: 'custom',
    status: 'archived',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

function makeTodo(overrides: Partial<TodoItem> = {}): TodoItem {
  return {
    id: 'todo_1',
    title: 'Solve calculus problems',
    completed: false,
    subjectId: 'subj_math',
    dueDate: '2026-12-16',
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
    completedAt: null,
    ...overrides,
  };
}

test('Todo validation enforces title, optional subject status, and optional calendar due date', () => {
  const emptyTitle = validateTodoInput(
    { title: '   ', subjectId: null, dueDate: null },
    SUBJECTS
  );
  assert.equal(emptyTitle.valid, false);
  assert.ok(emptyTitle.errors.title);

  const archivedSubj = validateTodoInput(
    { title: 'Read chapter 2', subjectId: 'subj_arch', dueDate: null },
    SUBJECTS
  );
  assert.equal(archivedSubj.valid, false);
  assert.ok(archivedSubj.errors.subjectId);

  const badDate = validateTodoInput(
    { title: 'Revise graphs', subjectId: 'subj_cs', dueDate: '2026-02-30' },
    SUBJECTS
  );
  assert.equal(badDate.valid, false);
  assert.ok(badDate.errors.dueDate);

  const validMinimal = validateTodoInput(
    { title: '  Practice   recursion  ', subjectId: null, dueDate: '' },
    SUBJECTS
  );
  assert.equal(validMinimal.valid, true);
  assert.equal(validMinimal.cleanedTitle, 'Practice recursion');
  assert.equal(validMinimal.normalizedSubjectId, null);
  assert.equal(validMinimal.normalizedDueDate, null);
});

test('Todo filtering, partitioning, progress, and today summary behave deterministically', () => {
  const todos: TodoItem[] = [
    makeTodo({ id: 't1', title: 'Undated essay', subjectId: null, dueDate: null, completed: false }),
    makeTodo({
      id: 't2',
      title: 'Binary tree worksheet',
      subjectId: 'subj_cs',
      dueDate: '2026-12-16',
      completed: false,
    }),
    makeTodo({
      id: 't3',
      title: 'Overdue physics notes',
      subjectId: 'subj_math',
      dueDate: '2026-12-14',
      completed: false,
    }),
    makeTodo({
      id: 't4',
      title: 'Completed math drill',
      subjectId: 'subj_math',
      dueDate: '2026-12-16',
      completed: true,
      completedAt: '2026-12-16T09:00:00.000Z',
    }),
  ];

  const allRes = filterAndPartitionTodos(todos, SUBJECTS, {
    status: 'all',
    subjectId: 'all',
    query: '',
  });
  assert.deepEqual(
    allRes.pending.map((t) => t.id),
    ['t3', 't2', 't1']
  );
  assert.deepEqual(
    allRes.completed.map((t) => t.id),
    ['t4']
  );

  const subjFiltered = filterAndPartitionTodos(todos, SUBJECTS, {
    status: 'pending',
    subjectId: 'subj_cs',
    query: '',
  });
  assert.deepEqual(
    subjFiltered.pending.map((t) => t.id),
    ['t2']
  );
  assert.equal(subjFiltered.completed.length, 0);

  const progress = getTodoProgress(todos);
  assert.deepEqual(progress, { total: 4, completed: 1, pending: 3, percent: 25 });

  const todaySummary = getTodayTodosSummary(todos, '2026-12-16');
  assert.equal(todaySummary.todayTotal, 2);
  assert.equal(todaySummary.todayCompleted, 1);
  assert.equal(todaySummary.todayPercent, 50);
  assert.equal(todaySummary.totalPending, 3);
  assert.equal(todaySummary.overdueCount, 1);
});

test('Todos persist cleanly in LocalStorage and survive backup validation', () => {
  const today = '2026-12-16';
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

  const payload = createDefaultPayload();
  payload.todos = [makeTodo({ id: 'todo_persist', title: 'Review integrals' })];

  assert.equal(saveToStorage(payload, mockStorage).ok, true);
  const loaded = loadFromStorage(mockStorage, today);
  assert.equal(loaded.recoveredFromCorruption, false);
  assert.equal(loaded.payload.todos?.length, 1);
  assert.equal(loaded.payload.todos?.[0].title, 'Review integrals');

  const backupCheck = validateImportedBackup(JSON.parse(store.get('studysprint_pro_v1')!), today);
  assert.equal(backupCheck.valid, true);
  if (backupCheck.valid) {
    assert.equal(backupCheck.payload.todos?.length, 1);
  }
});

test('Timer presets, custom duration validation, countdown clock, and refresh recovery work accurately', () => {
  assert.deepEqual([...TIMER_PRESETS], [15, 25, 45, 60]);
  assert.equal(validateTimerMinutes('0').valid, false);
  assert.equal(validateTimerMinutes('181').valid, false);
  assert.equal(validateTimerMinutes('25.5').valid, false);
  assert.equal(validateTimerMinutes('35').minutes, 35);

  const base = createDefaultTimerState(SUBJECTS, 1_000_000);
  assert.equal(base.targetMinutes, 25);

  // Running for 65 seconds
  const running = { ...base, runStartedAtMs: 1_000_000 };
  const snap = computeTimerSnapshot(running, 1_065_000);
  assert.equal(snap.isRunning, true);
  assert.equal(snap.elapsedWholeMinutes, 1);
  assert.equal(formatTimerClock(snap.remainingMs), '23:55');

  // Refresh recovery 10 seconds later while still running
  const recoveredActive = recoverTimerState(running, SUBJECTS, 1_010_000);
  assert.equal(recoveredActive.state.runStartedAtMs, 1_000_000);
  assert.ok(recoveredActive.recoveredNotice);

  // Refresh recovery after timer target already finished (30m after a 25m run started)
  const recoveredDone = recoverTimerState(running, SUBJECTS, 1_000_000 + 30 * 60_000);
  assert.equal(recoveredDone.state.runStartedAtMs, null);
  assert.equal(recoveredDone.state.accumulatedMs, 25 * 60_000);
  assert.ok(recoveredDone.recoveredNotice);

  // Stale abandoned timer (> 24 hours old) safely pauses instead of exploding elapsed hours
  const recoveredStale = recoverTimerState(
    { ...running, accumulatedMs: 120_000 },
    SUBJECTS,
    1_000_000 + MAX_RECOVERY_GAP_MS + 5_000
  );
  assert.equal(recoveredStale.state.runStartedAtMs, null);
  assert.equal(recoveredStale.state.accumulatedMs, 120_000);
});
