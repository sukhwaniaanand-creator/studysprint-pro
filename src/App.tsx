import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type {
  ConfidenceRating,
  ExamItem,
  NavTab,
  StoragePayloadV1,
  StudySession,
  StudyTimerState,
  SubjectCatalogItem,
  TodoItem,
  UserProfilePrefs,
} from './types/study';
import { getLocalToday } from './utils/dateUtils';
import { formatDuration, getSmartAlerts } from './utils/analytics';
import {
  computeTimerSnapshot,
  formatTimerClock,
  loadTimerState,
  saveTimerState,
} from './utils/timer';
import {
  cleanSubjectDisplayName,
  normalizeSubjectName,
  validateSubjectName,
} from './utils/validation';
import {
  buildSampleWeekData,
  createUniqueId,
  DEFAULT_PROFILE,
  loadFromStorage,
  removeSampleWeekData,
  sanitizeProfile,
  saveToStorage,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { AnalyticsView } from './components/AnalyticsView';
import { AddSessionView } from './components/AddSessionView';
import { StudyHistoryView } from './components/StudyHistoryView';
import { FocusTimerView } from './components/FocusTimerView';
import { TodoListView } from './components/TodoListView';
import { ExamsView } from './components/ExamsView';
import { SettingsView } from './components/SettingsView';
import { ConfirmModal, EditSessionModal } from './components/Modals';
import { ToastViewport, type ToastMessage } from './components/MotionPrimitives';

export default function App() {
  const [initialLoad] = useState(() => loadFromStorage());
  const [payload, setPayload] = useState<StoragePayloadV1>(initialLoad.payload);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.recoveredFromCorruption
      ? `Recovered from corrupted LocalStorage data (${initialLoad.droppedSessionCount} invalid session${
          initialLoad.droppedSessionCount === 1 ? '' : 's'
        } skipped).`
      : initialLoad.errorMessage
  );

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [preselectedSubjectId, setPreselectedSubjectId] = useState<
    string | undefined
  >(undefined);
  const [historySearchState, setHistorySearchState] = useState<{
    query: string;
    key: number;
  }>({ query: '', key: 0 });

  const effectiveProfile = payload.profile ?? DEFAULT_PROFILE;
  const todos = payload.todos ?? [];

  useEffect(() => {
    const isDark = effectiveProfile.themeMode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [effectiveProfile.themeMode]);

  // Persistent wall-clock Study Timer state (single interval, survives page navigation & refresh)
  const [initialTimer] = useState(() => loadTimerState(initialLoad.payload.subjects));
  const [timerState, setTimerState] = useState<StudyTimerState>(initialTimer.state);
  const [timerRecoveryNotice, setTimerRecoveryNotice] = useState<string | null>(
    initialTimer.recoveredNotice
  );
  const [timerNowMs, setTimerNowMs] = useState<number>(() => Date.now());

  const updateTimerState = useCallback(
    (updater: (prev: StudyTimerState) => StudyTimerState) => {
      setTimerState((prev) => {
        const next = updater(prev);
        saveTimerState(next);
        return next;
      });
    },
    []
  );

  const isTimerRunning = timerState.runStartedAtMs !== null;

  useEffect(() => {
    if (!isTimerRunning) return;
    const syncNow = () => setTimerNowMs(Date.now());
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    const id = window.setInterval(syncNow, 250);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncNow);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncNow);
    };
  }, [isTimerRunning]);

  const timerSnapshot = computeTimerSnapshot(timerState, timerNowMs);

  // Sync browser tab title when focus timer is active
  useEffect(() => {
    if (timerSnapshot.isRunning) {
      document.title = `${formatTimerClock(timerSnapshot.remainingMs, 'countdown')} · Focus Timer — StudySprint Pro`;
    } else {
      document.title = 'StudySprint Pro — Smart Study Planner & Analytics';
    }
  }, [timerSnapshot.isRunning, timerSnapshot.remainingMs]);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      tone: 'success' | 'info' | 'error' = 'success'
    ) => {
      const id = createUniqueId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Auto-settle running timer cleanly once target countdown reaches zero
  useEffect(() => {
    if (timerState.runStartedAtMs !== null && timerSnapshot.isCompleted) {
      const targetMs = timerState.targetMinutes * 60_000;
      updateTimerState((prev) => ({
        ...prev,
        accumulatedMs: targetMs,
        runStartedAtMs: null,
      }));
      pushToast(
        'Focus session complete',
        `Your ${timerState.targetMinutes}-minute timer reached 00:00. Ready to review and save!`
      );
    }
  }, [
    timerState.runStartedAtMs,
    timerState.targetMinutes,
    timerSnapshot.isCompleted,
    updateTimerState,
    pushToast,
  ]);

  // Modals state
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState<StudySession | null>(null);
  const [deletingExam, setDeletingExam] = useState<ExamItem | null>(null);
  const [confirmClearCompletedTodos, setConfirmClearCompletedTodos] = useState(false);
  const [pendingImportPayload, setPendingImportPayload] =
    useState<StoragePayloadV1 | null>(null);

  const persistPayload = (next: StoragePayloadV1) => {
    setPayload(next);
    const writeRes = saveToStorage(next);
    if (!writeRes.ok) {
      setStorageWarning(writeRes.errorMessage);
    } else if (
      storageWarning &&
      !storageWarning.startsWith('Recovered from corrupted')
    ) {
      setStorageWarning(null);
    }
  };

  const handleNavigate = (tab: NavTab, subjectId?: string) => {
    setPreselectedSubjectId(subjectId);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSearchHistory = (query: string) => {
    setHistorySearchState((prev) => ({
      query: query.trim(),
      key: prev.key + 1,
    }));
    setActiveTab('history');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleUpdateProfile = (patch: Partial<UserProfilePrefs>) => {
    const nextProfile = sanitizeProfile({
      ...effectiveProfile,
      ...patch,
    });
    persistPayload({
      ...payload,
      profile: nextProfile,
      updatedAt: new Date().toISOString(),
    });
    if (patch.displayName !== undefined) {
      pushToast(
        'Personalisation saved',
        nextProfile.displayName
          ? `Greeting updated to ${nextProfile.displayName}.`
          : 'Display name cleared.',
        'info'
      );
    }
  };

  const handleCreateCustomSubject = (
    rawName: string
  ): { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string } => {
    const check = validateSubjectName(rawName, payload.subjects);
    if (!check.valid) {
      return { ok: false, error: check.error ?? 'Invalid subject name.' };
    }
    const newSubject: SubjectCatalogItem = {
      id: createUniqueId('subj_c'),
      name: check.cleanedName,
      normalizedKey: check.normalizedKey,
      type: 'custom',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    persistPayload({
      ...payload,
      subjects: [...payload.subjects, newSubject],
      updatedAt: new Date().toISOString(),
    });
    pushToast('Subject added', `${newSubject.name} is ready for logging.`);
    return { ok: true, subject: newSubject };
  };

  const handleRenameSubject = (
    subjectId: string,
    newName: string
  ): { ok: true } | { ok: false; error: string } => {
    const check = validateSubjectName(newName, payload.subjects, subjectId);
    if (!check.valid) {
      return { ok: false, error: check.error ?? 'Invalid subject name.' };
    }
    const cleaned = cleanSubjectDisplayName(newName);
    const normalizedKey = normalizeSubjectName(newName);
    persistPayload({
      ...payload,
      subjects: payload.subjects.map((s) =>
        s.id === subjectId ? { ...s, name: cleaned, normalizedKey } : s
      ),
      updatedAt: new Date().toISOString(),
    });
    pushToast('Subject renamed', `Updated to "${cleaned}" across all records.`);
    return { ok: true };
  };

  const handleToggleArchiveSubject = (subjectId: string) => {
    const target = payload.subjects.find((s) => s.id === subjectId);
    const nextStatus: SubjectCatalogItem['status'] =
      target?.status === 'active' ? 'archived' : 'active';
    const nextSubjects: SubjectCatalogItem[] = payload.subjects.map((s) =>
      s.id === subjectId ? { ...s, status: nextStatus } : s
    );
    persistPayload({
      ...payload,
      subjects: nextSubjects,
      updatedAt: new Date().toISOString(),
    });
    if (nextStatus === 'archived' && timerState.selectedSubjectId === subjectId) {
      const fallbackActive = nextSubjects.find((s) => s.status === 'active')?.id ?? '';
      updateTimerState((prev) => ({
        ...prev,
        selectedSubjectId: fallbackActive,
      }));
    }
    if (target) {
      pushToast(
        nextStatus === 'archived' ? 'Subject archived' : 'Subject restored',
        target.name,
        'info'
      );
    }
  };

  const handleDeleteCustomSubject = (
    subjectId: string
  ): { ok: true } | { ok: false; error: string } => {
    const target = payload.subjects.find((s) => s.id === subjectId);
    if (!target || target.type !== 'custom') {
      return { ok: false, error: 'Only unused custom subjects can be deleted.' };
    }
    const hasSessions = payload.sessions.some((s) => s.subjectId === subjectId);
    const hasExams = payload.exams.some((e) => e.subjectId === subjectId);
    if (hasSessions || hasExams) {
      return {
        ok: false,
        error: 'Subjects with historical sessions or exams must be archived instead.',
      };
    }
    const nextSubjects = payload.subjects.filter((s) => s.id !== subjectId);
    persistPayload({
      ...payload,
      subjects: nextSubjects,
      todos: todos.map((t) =>
        t.subjectId === subjectId ? { ...t, subjectId: null } : t
      ),
      updatedAt: new Date().toISOString(),
    });
    if (timerState.selectedSubjectId === subjectId) {
      const fallbackActive = nextSubjects.find((s) => s.status === 'active')?.id ?? '';
      updateTimerState((prev) => ({
        ...prev,
        selectedSubjectId: fallbackActive,
      }));
    }
    pushToast('Custom subject deleted', target.name, 'info');
    return { ok: true };
  };

  const handleAddSession = (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => {
    const nowIso = new Date().toISOString();
    const newSession: StudySession = {
      id: createUniqueId('sess'),
      date: data.date,
      subjectId: data.subjectId,
      durationMinutes: data.durationMinutes,
      confidence: data.confidence,
      note: data.note,
      isSample: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    persistPayload({
      ...payload,
      sessions: [newSession, ...payload.sessions],
      updatedAt: nowIso,
    });
    const subjectName =
      payload.subjects.find((s) => s.id === data.subjectId)?.name ?? 'Study';
    pushToast(
      'Study session logged',
      `${subjectName} · ${formatDuration(data.durationMinutes)} (${data.confidence}/5 confidence)`
    );
  };

  const handleSaveEditedSession = (
    sessionId: string,
    data: {
      subjectId: string;
      date: string;
      durationMinutes: number;
      confidence: ConfidenceRating;
      note: string;
    }
  ) => {
    const nowIso = new Date().toISOString();
    persistPayload({
      ...payload,
      sessions: payload.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              subjectId: data.subjectId,
              date: data.date,
              durationMinutes: data.durationMinutes,
              confidence: data.confidence,
              note: data.note,
              updatedAt: nowIso,
            }
          : s
      ),
      updatedAt: nowIso,
    });
    setEditingSession(null);
    const subjectName =
      payload.subjects.find((s) => s.id === data.subjectId)?.name ?? 'Session';
    pushToast(
      'Session updated',
      `${subjectName} · ${formatDuration(data.durationMinutes)}`
    );
  };

  const handleConfirmDeleteSession = () => {
    if (!deletingSession) return;
    const subjectName =
      payload.subjects.find((s) => s.id === deletingSession.subjectId)?.name ??
      'Session';
    persistPayload({
      ...payload,
      sessions: payload.sessions.filter((s) => s.id !== deletingSession.id),
      updatedAt: new Date().toISOString(),
    });
    setDeletingSession(null);
    pushToast('Session deleted', `${subjectName} record removed.`, 'info');
  };

  const handleUpdateWeeklyGoal = (minutes: number) => {
    persistPayload({
      ...payload,
      weeklyGoalMinutes: minutes,
      updatedAt: new Date().toISOString(),
    });
    pushToast('Weekly goal updated', `New 7-day target: ${formatDuration(minutes)}`);
  };

  const handleAddExam = (data: {
    title: string;
    subjectId: string;
    examDate: string;
  }) => {
    const newExam: ExamItem = {
      id: createUniqueId('exam'),
      title: data.title,
      subjectId: data.subjectId,
      examDate: data.examDate,
      isSample: false,
      createdAt: new Date().toISOString(),
    };
    persistPayload({
      ...payload,
      exams: [...payload.exams, newExam],
      updatedAt: new Date().toISOString(),
    });
    pushToast('Exam countdown added', `${data.title} on ${data.examDate}`);
  };

  const handleUpdateExam = (
    examId: string,
    data: { title: string; subjectId: string; examDate: string }
  ) => {
    persistPayload({
      ...payload,
      exams: payload.exams.map((ex) =>
        ex.id === examId
          ? {
              ...ex,
              title: data.title,
              subjectId: data.subjectId,
              examDate: data.examDate,
            }
          : ex
      ),
      updatedAt: new Date().toISOString(),
    });
    pushToast('Exam updated', `${data.title} (${data.examDate})`);
  };

  const handleConfirmDeleteExam = () => {
    if (!deletingExam) return;
    const title = deletingExam.title;
    persistPayload({
      ...payload,
      exams: payload.exams.filter((e) => e.id !== deletingExam.id),
      updatedAt: new Date().toISOString(),
    });
    setDeletingExam(null);
    pushToast('Exam removed', title, 'info');
  };

  const handleLoadSampleData = () => {
    const next = buildSampleWeekData(payload, getLocalToday());
    persistPayload(next);
    pushToast(
      'Sample week loaded',
      'Explore charts, alerts, and exam countdowns with demo data.'
    );
  };

  const handleRemoveSampleData = () => {
    const next = removeSampleWeekData(payload);
    persistPayload(next);
    pushToast(
      'Sample data removed',
      'Your personal records and custom subjects remain untouched.',
      'info'
    );
  };

  const handleConfirmImportBackup = () => {
    if (!pendingImportPayload) return;
    const sessionCount = pendingImportPayload.sessions.length;
    persistPayload(pendingImportPayload);
    setPendingImportPayload(null);
    setActiveTab('dashboard');
    pushToast(
      'Backup imported',
      `Restored ${sessionCount} study session${sessionCount === 1 ? '' : 's'}.`
    );
  };

  // Study Timer Handlers
  const handleStartOrResumeTimer = () => {
    setTimerRecoveryNotice(null);
    const now = Date.now();
    setTimerNowMs(now);
    updateTimerState((prev) => {
      if (prev.runStartedAtMs !== null) return prev;
      return {
        ...prev,
        runStartedAtMs: now,
      };
    });
  };

  const handlePauseTimer = () => {
    const now = Date.now();
    setTimerNowMs(now);
    updateTimerState((prev) => {
      if (prev.runStartedAtMs === null) return prev;
      const added = Math.max(0, now - prev.runStartedAtMs);
      return {
        ...prev,
        accumulatedMs: prev.accumulatedMs + added,
        runStartedAtMs: null,
      };
    });
  };

  const handleResetTimer = () => {
    setTimerRecoveryNotice(null);
    const now = Date.now();
    setTimerNowMs(now);
    updateTimerState((prev) => ({
      ...prev,
      accumulatedMs: 0,
      runStartedAtMs: null,
    }));
  };

  const handleSelectTimerMinutes = (minutes: number) => {
    updateTimerState((prev) => {
      if (prev.runStartedAtMs !== null || prev.accumulatedMs > 0) return prev;
      return {
        ...prev,
        targetMinutes: minutes,
      };
    });
  };

  const handleSelectTimerSubject = (subjectId: string) => {
    updateTimerState((prev) => ({
      ...prev,
      selectedSubjectId: subjectId,
    }));
  };

  // Study To-Do Handlers
  const handleAddTodo = (data: {
    title: string;
    subjectId: string | null;
    dueDate: string | null;
  }) => {
    const nowIso = new Date().toISOString();
    const newTodo: TodoItem = {
      id: createUniqueId('todo'),
      title: data.title,
      completed: false,
      subjectId: data.subjectId,
      dueDate: data.dueDate,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    };
    persistPayload({
      ...payload,
      todos: [newTodo, ...todos],
      updatedAt: nowIso,
    });
    pushToast('Task added', newTodo.title);
  };

  const handleUpdateTodo = (
    todoId: string,
    data: { title: string; subjectId: string | null; dueDate: string | null }
  ) => {
    const nowIso = new Date().toISOString();
    persistPayload({
      ...payload,
      todos: todos.map((t) =>
        t.id === todoId
          ? {
              ...t,
              title: data.title,
              subjectId: data.subjectId,
              dueDate: data.dueDate,
              updatedAt: nowIso,
            }
          : t
      ),
      updatedAt: nowIso,
    });
    pushToast('Task updated', data.title);
  };

  const handleToggleTodo = (todoId: string) => {
    const nowIso = new Date().toISOString();
    const target = todos.find((t) => t.id === todoId);
    if (!target) return;
    const nextCompleted = !target.completed;
    persistPayload({
      ...payload,
      todos: todos.map((t) =>
        t.id === todoId
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? nowIso : null,
              updatedAt: nowIso,
            }
          : t
      ),
      updatedAt: nowIso,
    });
    pushToast(
      nextCompleted ? 'Task completed' : 'Task reopened',
      target.title,
      nextCompleted ? 'success' : 'info'
    );
  };

  const handleDeleteTodo = (todoId: string) => {
    const target = todos.find((t) => t.id === todoId);
    persistPayload({
      ...payload,
      todos: todos.filter((t) => t.id !== todoId),
      updatedAt: new Date().toISOString(),
    });
    if (target) {
      pushToast('Task deleted', target.title, 'info');
    }
  };

  const handleConfirmClearCompletedTodos = () => {
    const completedCount = todos.filter((t) => t.completed).length;
    setConfirmClearCompletedTodos(false);
    if (completedCount === 0) return;
    persistPayload({
      ...payload,
      todos: todos.filter((t) => !t.completed),
      updatedAt: new Date().toISOString(),
    });
    pushToast(
      'Completed tasks cleared',
      `Removed ${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'}.`,
      'info'
    );
  };

  const hasSampleData =
    payload.sessions.some((s) => s.isSample) ||
    payload.exams.some((e) => e.isSample);

  const today = getLocalToday();
  const upcomingExamCount = payload.exams.filter((e) => e.examDate >= today).length;
  const pendingTodoCount = todos.filter((t) => !t.completed).length;
  const runningTimerClock = timerSnapshot.isRunning
    ? formatTimerClock(timerSnapshot.remainingMs, 'countdown')
    : null;
  const alerts = getSmartAlerts(
    payload.sessions,
    payload.subjects,
    payload.weeklyGoalMinutes,
    today
  );

  return (
    <div className="min-h-screen bg-[#F5F6F2] dark:bg-[#0E1311] text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar
        activeTab={activeTab}
        themeMode={effectiveProfile.themeMode}
        onSelectTab={(tab) => handleNavigate(tab)}
        onToggleTheme={() =>
          handleUpdateProfile({
            themeMode: effectiveProfile.themeMode === 'dark' ? 'light' : 'dark',
          })
        }
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        sessionCount={payload.sessions.length}
        upcomingExamCount={upcomingExamCount}
        pendingTodoCount={pendingTodoCount}
        timerRunning={timerSnapshot.isRunning}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeTab={activeTab}
          profile={effectiveProfile}
          alerts={alerts}
          runningTimerClock={runningTimerClock}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onNavigate={handleNavigate}
          onSearchHistory={handleSearchHistory}
          onUpdateProfile={handleUpdateProfile}
        />

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {storageWarning && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{storageWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setStorageWarning(null)}
                aria-label="Dismiss storage warning"
                className="rounded-lg p-1 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div key={activeTab} className="animate-page-enter">
            {activeTab === 'dashboard' && (
              <DashboardView
                sessions={payload.sessions}
                subjects={payload.subjects}
                todos={todos}
                weeklyGoalMinutes={payload.weeklyGoalMinutes}
                hasSampleData={hasSampleData}
                onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
                onAddTodo={handleAddTodo}
                onToggleTodo={handleToggleTodo}
                onLoadSampleData={handleLoadSampleData}
                onRemoveSampleData={handleRemoveSampleData}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                sessions={payload.sessions}
                subjects={payload.subjects}
                weeklyGoalMinutes={payload.weeklyGoalMinutes}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'add-session' && (
              <AddSessionView
                subjects={payload.subjects}
                sessions={payload.sessions}
                preselectedSubjectId={preselectedSubjectId}
                onCreateCustomSubject={handleCreateCustomSubject}
                onAddSession={handleAddSession}
                onNavigate={(tab) => handleNavigate(tab)}
              />
            )}

            {activeTab === 'history' && (
              <StudyHistoryView
                sessions={payload.sessions}
                subjects={payload.subjects}
                initialSearchQuery={historySearchState.query}
                searchTriggerKey={historySearchState.key}
                onEditSession={(session) => setEditingSession(session)}
                onRequestDeleteSession={(session) => setDeletingSession(session)}
                onNavigate={(tab) => handleNavigate(tab)}
              />
            )}

            {activeTab === 'timer' && (
              <FocusTimerView
                subjects={payload.subjects}
                sessions={payload.sessions}
                timerState={timerState}
                timerSnapshot={timerSnapshot}
                recoveryNotice={timerRecoveryNotice}
                onDismissRecoveryNotice={() => setTimerRecoveryNotice(null)}
                onStartOrResume={handleStartOrResumeTimer}
                onPause={handlePauseTimer}
                onReset={handleResetTimer}
                onSelectTargetMinutes={handleSelectTimerMinutes}
                onSelectSubject={handleSelectTimerSubject}
                onCreateCustomSubject={handleCreateCustomSubject}
                onSaveSession={handleAddSession}
              />
            )}

            {activeTab === 'todos' && (
              <TodoListView
                todos={todos}
                subjects={payload.subjects}
                onAddTodo={handleAddTodo}
                onUpdateTodo={handleUpdateTodo}
                onToggleTodo={handleToggleTodo}
                onDeleteTodo={handleDeleteTodo}
                onClearCompleted={() => setConfirmClearCompletedTodos(true)}
              />
            )}

            {activeTab === 'exams' && (
              <ExamsView
                exams={payload.exams}
                subjects={payload.subjects}
                onAddExam={handleAddExam}
                onUpdateExam={handleUpdateExam}
                onRequestDeleteExam={(exam) => setDeletingExam(exam)}
                onLogStudyForSubject={(subjId) =>
                  handleNavigate('add-session', subjId)
                }
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                payload={payload}
                sessions={payload.sessions}
                exams={payload.exams}
                subjects={payload.subjects}
                profile={effectiveProfile}
                hasSampleData={hasSampleData}
                onUpdateProfile={handleUpdateProfile}
                onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
                onCreateCustomSubject={handleCreateCustomSubject}
                onRenameSubject={handleRenameSubject}
                onToggleArchiveSubject={handleToggleArchiveSubject}
                onDeleteCustomSubject={handleDeleteCustomSubject}
                onLoadSampleData={handleLoadSampleData}
                onRemoveSampleData={handleRemoveSampleData}
                onRequestImportBackup={(validated) =>
                  setPendingImportPayload(validated)
                }
              />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <EditSessionModal
        session={editingSession}
        subjects={payload.subjects}
        sessions={payload.sessions}
        onClose={() => setEditingSession(null)}
        onCreateCustomSubject={handleCreateCustomSubject}
        onSaveEdit={handleSaveEditedSession}
      />

      <ConfirmModal
        open={Boolean(deletingSession)}
        title="Delete Study Session?"
        description={
          deletingSession
            ? `This will permanently remove your ${
                payload.subjects.find((s) => s.id === deletingSession.subjectId)
                  ?.name ?? 'study'
              } session (${deletingSession.durationMinutes} min on ${
                deletingSession.date
              }) and immediately recalculate your dashboard and alerts.`
            : ''
        }
        confirmLabel="Delete Session"
        destructive
        onCancel={() => setDeletingSession(null)}
        onConfirm={handleConfirmDeleteSession}
      />

      <ConfirmModal
        open={Boolean(deletingExam)}
        title="Delete Exam Countdown?"
        description={
          deletingExam
            ? `Remove "${deletingExam.title}" (${deletingExam.examDate}) from your exam countdown list?`
            : ''
        }
        confirmLabel="Delete Exam"
        destructive
        onCancel={() => setDeletingExam(null)}
        onConfirm={handleConfirmDeleteExam}
      />

      <ConfirmModal
        open={confirmClearCompletedTodos}
        title="Clear Completed Tasks?"
        description={`Remove all ${todos.filter((t) => t.completed).length} completed study ${
          todos.filter((t) => t.completed).length === 1 ? 'task' : 'tasks'
        } from your to-do list? Pending tasks will remain intact.`}
        confirmLabel="Clear Completed"
        destructive
        onCancel={() => setConfirmClearCompletedTodos(false)}
        onConfirm={handleConfirmClearCompletedTodos}
      />

      <ConfirmModal
        open={Boolean(pendingImportPayload)}
        title="Replace Existing Data with Backup?"
        description={
          pendingImportPayload
            ? `This validated backup contains ${pendingImportPayload.sessions.length} study sessions, ${pendingImportPayload.subjects.length} subjects, ${pendingImportPayload.exams.length} exams, and ${pendingImportPayload.todos?.length ?? 0} to-do tasks. Importing will replace your current browser records.`
            : ''
        }
        confirmLabel="Confirm Import"
        onCancel={() => setPendingImportPayload(null)}
        onConfirm={handleConfirmImportBackup}
      />

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
