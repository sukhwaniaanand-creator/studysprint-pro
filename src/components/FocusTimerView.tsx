import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings2,
  X,
} from 'lucide-react';
import type {
  ConfidenceRating,
  StudySession,
  StudyTimerState,
  SubjectCatalogItem,
} from '../types/study';
import { getLocalToday } from '../utils/dateUtils';
import {
  formatTimerClock,
  TIMER_PRESETS,
  type TimerSnapshot,
  validateTimerMinutes,
} from '../utils/timer';
import { StudyCatIllustration } from './Illustrations';
import { SessionForm } from './SessionForm';

interface FocusTimerViewProps {
  subjects: SubjectCatalogItem[];
  sessions: StudySession[];
  timerState: StudyTimerState;
  timerSnapshot: TimerSnapshot;
  recoveryNotice: string | null;
  onDismissRecoveryNotice: () => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onReset: () => void;
  onSelectTargetMinutes: (minutes: number) => void;
  onSelectSubject: (subjectId: string) => void;
  onCreateCustomSubject: (
    name: string
  ) => { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string };
  onSaveSession: (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => void;
}

export function FocusTimerView({
  subjects,
  sessions,
  timerState,
  timerSnapshot,
  recoveryNotice,
  onDismissRecoveryNotice,
  onStartOrResume,
  onPause,
  onReset,
  onSelectTargetMinutes,
  onSelectSubject,
  onCreateCustomSubject,
  onSaveSession,
}: FocusTimerViewProps) {
  const activeSubjects = subjects.filter((s) => s.status === 'active');

  const [customMinutesInput, setCustomMinutesInput] = useState<string>(
    String(timerState.targetMinutes)
  );
  const [customError, setCustomError] = useState<string | null>(null);
  const [settingsExpanded, setSettingsExpanded] = useState<boolean>(true);

  // Review & save state
  const [showSaveReview, setShowSaveReview] = useState<boolean>(false);
  const [earlyConfirmed, setEarlyConfirmed] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setCustomMinutesInput(String(timerState.targetMinutes));
  }, [timerState.targetMinutes]);

  const {
    elapsedMs,
    remainingMs,
    isRunning,
    isPaused,
    isCompleted,
    elapsedWholeMinutes,
    progressRatio,
  } = timerSnapshot;

  const isLocked = isRunning || elapsedMs > 0;

  const selectedSubjectName =
    subjects.find((s) => s.id === timerState.selectedSubjectId)?.name ?? '';

  const catMood: 'idle' | 'running' | 'paused' | 'completed' = isCompleted
    ? 'completed'
    : isRunning
      ? 'running'
      : isPaused
        ? 'paused'
        : 'idle';

  const statusLabel = isCompleted
    ? 'Target Reached!'
    : isRunning
      ? 'Focusing Now'
      : isPaused
        ? 'Timer Paused'
        : 'Focus Time!';

  const handleApplyCustom = () => {
    if (isLocked) return;
    const check = validateTimerMinutes(customMinutesInput);
    if (!check.valid || !check.minutes) {
      setCustomError(check.error ?? 'Enter 1 to 180 minutes.');
      return;
    }
    onSelectTargetMinutes(check.minutes);
    setCustomError(null);
  };

  const handleOpenSaveReview = () => {
    if (isRunning) {
      onPause();
    }
    setEarlyConfirmed(isCompleted);
    setShowSaveReview(true);
  };

  const handleConfirmSave = (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => {
    onSaveSession(data);
    const subjName =
      subjects.find((s) => s.id === data.subjectId)?.name ?? 'Subject';
    setSavedNotice(
      `Logged ${data.durationMinutes} min for ${subjName}. Timer reset to prevent duplicate records.`
    );
    setShowSaveReview(false);
    setEarlyConfirmed(false);
    onReset();
  };

  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <section className="rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-[#FCF9F6] dark:bg-[#181F1C] p-5 sm:p-7">
          {/* Header Row inspired by Mini Study Timer reference */}
          <div className="flex items-center justify-between gap-3 border-b border-[#EAECE6] dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 text-[#2D5E4C] dark:text-[#8BF5CA]">
                <Clock3 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                  Study Focus Timer
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {selectedSubjectName
                    ? `${selectedSubjectName} · ${timerState.targetMinutes}m session`
                    : `${timerState.targetMinutes}m focus countdown`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                data-testid="timer-status-badge"
                className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                  isCompleted
                    ? 'bg-[#DDF5EA] text-[#174E3B] dark:bg-[#2D5E4C]/40 dark:text-[#8BF5CA]'
                    : isRunning
                      ? 'bg-[#2D5E4C] text-white'
                      : isPaused
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'bg-[#E6EFEA] text-[#1D4033] dark:bg-[#2D5E4C]/30 dark:text-[#8BF5CA]'
                }`}
              >
                {isCompleted
                  ? 'Completed'
                  : isRunning
                    ? 'Running'
                    : isPaused
                      ? 'Paused'
                      : `${timerState.targetMinutes}m Ready`}
              </span>
              <button
                type="button"
                onClick={() => setSettingsExpanded((v) => !v)}
                aria-label="Toggle timer presets and custom duration"
                aria-expanded={settingsExpanded}
                title="Toggle presets & custom duration"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] text-slate-600 dark:text-slate-300 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {recoveryNotice && (
            <div
              role="status"
              className="animate-section-enter mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#CBDCEB] dark:border-sky-800/60 bg-[#EFF6FC] dark:bg-sky-950/30 px-3.5 py-2.5 text-xs text-slate-800 dark:text-sky-200"
            >
              <span>{recoveryNotice}</span>
              <button
                type="button"
                onClick={onDismissRecoveryNotice}
                aria-label="Dismiss timer notice"
                className="rounded-lg p-1 text-slate-500 hover:bg-white/60 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="animate-section-enter mt-4 flex items-center gap-2 rounded-xl border border-[#BFE0D0] dark:border-[#2D5E4C] bg-[#ECF5F0] dark:bg-[#2D5E4C]/25 p-3 text-xs text-[#17382C] dark:text-[#C7F9E4]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#2D5E4C] dark:text-[#5CE0A8] shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* Hero Showcase: Study Cat on Books + Circular Gradient Countdown */}
          <div className="mt-6 flex flex-col items-center justify-center gap-6 rounded-2xl border border-[#ECEEE8] dark:border-slate-800/80 bg-white dark:bg-[#141A17] px-4 py-7 sm:flex-row sm:gap-10 sm:px-8">
            {/* Cute Study Cat Illustration */}
            <div className="flex flex-col items-center">
              <div
                className={`transition-transform duration-300 ${
                  isRunning ? 'scale-[1.02]' : ''
                }`}
              >
                <StudyCatIllustration
                  mood={catMood}
                  className="h-40 w-44 sm:h-44 sm:w-48"
                />
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isRunning
                  ? 'Stay steady — counting continuously'
                  : isPaused
                    ? 'Take a breath, resume anytime'
                    : isCompleted
                      ? 'Great work! Ready to log'
                      : 'Pick a duration and press Start'}
              </p>
            </div>

            {/* Circular Countdown Display */}
            <div className="relative flex h-56 w-56 shrink-0 items-center justify-center rounded-full bg-[#FAFBF8] dark:bg-[#181F1C]">
              <svg
                className="h-56 w-56 -rotate-90"
                viewBox="0 0 216 216"
                aria-label="Study timer countdown progress"
              >
                <defs>
                  <linearGradient id="studyRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5CE0A8" />
                    <stop offset="52%" stopColor="#2D5E4C" />
                    <stop offset="100%" stopColor="#2B6FD9" />
                  </linearGradient>
                </defs>
                <circle
                  cx="108"
                  cy="108"
                  r={ringRadius}
                  fill="none"
                  className="stroke-[#E6E9E3] dark:stroke-slate-800"
                  strokeWidth="12"
                />
                <circle
                  cx="108"
                  cy="108"
                  r={ringRadius}
                  fill="none"
                  stroke={isCompleted ? '#45CE9A' : 'url(#studyRingGrad)'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 250ms linear' }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span
                  data-testid="timer-readout"
                  className="font-display tabular-nums text-4xl sm:text-[42px] font-bold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  {formatTimerClock(remainingMs, 'countdown')}
                </span>
                <span
                  data-testid="timer-status-label"
                  className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  {statusLabel}
                </span>
                <span className="mt-1 tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
                  Elapsed: {formatTimerClock(elapsedMs, 'elapsed')}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Action Trio matching reference + Review & Save */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSavedNotice(null);
                  setShowSaveReview(false);
                  setEarlyConfirmed(false);
                  onStartOrResume();
                }}
                disabled={isRunning || isCompleted}
                aria-label={isPaused ? 'Resume' : 'Start'}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2D5E4C] px-6 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98] disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isPaused ? 'Resume' : 'Start'}</span>
              </button>

              <button
                type="button"
                onClick={onPause}
                disabled={!isRunning}
                aria-label="Pause"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-5 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-all duration-150 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-[0.98] disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSaveReview(false);
                  setEarlyConfirmed(false);
                  onReset();
                }}
                disabled={!isRunning && elapsedMs === 0}
                aria-label="Reset"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-150 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-[0.98] disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleOpenSaveReview}
                disabled={elapsedWholeMinutes < 1}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#2D5E4C] dark:border-[#5CE0A8] bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-4 text-sm font-semibold text-[#1D4033] dark:text-[#8BF5CA] transition-all duration-150 hover:bg-[#D5E6DD] dark:hover:bg-[#2D5E4C]/50 active:scale-[0.98] disabled:border-[#E4E6E0] dark:disabled:border-slate-800 disabled:bg-[#F5F6F2] dark:disabled:bg-slate-800/50 disabled:text-slate-400 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                <Save className="h-4 w-4" />
                <span>Review &amp; Save ({elapsedWholeMinutes}m)</span>
              </button>
            </div>

            {elapsedWholeMinutes < 1 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete at least 1 minute to log this focus block to your study history.
              </p>
            )}
          </div>

          {/* Presets, Custom Duration, and Subject Selector */}
          {settingsExpanded && (
            <div className="animate-section-enter mt-6 rounded-2xl border border-[#ECEEE8] dark:border-slate-800 bg-white dark:bg-[#141A17] p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="timer-subject"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Focus Subject
                  </label>
                  <select
                    id="timer-subject"
                    value={timerState.selectedSubjectId}
                    onChange={(e) => onSelectSubject(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#181F1C] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                  >
                    <option value="">Select subject</option>
                    {activeSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration Presets
                  </span>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {TIMER_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          onSelectTargetMinutes(mins);
                          setCustomError(null);
                        }}
                        className={`h-9 rounded-full border px-3.5 tabular-nums text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 ${
                          timerState.targetMinutes === mins
                            ? 'border-[#2D5E4C] bg-[#E6EFEA] text-[#1D4033] dark:border-[#5CE0A8] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                            : 'border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#181F1C] text-slate-700 dark:text-slate-200 hover:bg-[#ECEEE7] dark:hover:bg-slate-800'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2.5 border-t border-[#F0F2EC] dark:border-slate-800 pt-3.5">
                <div>
                  <label
                    htmlFor="timer-custom-minutes"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Custom duration (1–180 min)
                  </label>
                  <input
                    id="timer-custom-minutes"
                    type="number"
                    min={1}
                    max={180}
                    step={1}
                    disabled={isLocked}
                    value={customMinutesInput}
                    onChange={(e) => {
                      setCustomMinutesInput(e.target.value);
                      if (customError) setCustomError(null);
                    }}
                    className="mt-1 w-28 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#181F1C] px-3 py-1.5 tabular-nums text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                  />
                </div>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={handleApplyCustom}
                  className="h-9 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
                >
                  Set Custom
                </button>
                {isLocked && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Reset timer to change duration.
                  </span>
                )}
                {customError && (
                  <p className="w-full text-xs text-rose-700 dark:text-rose-400" role="alert">
                    {customError}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Review & Save Column */}
      <div className="lg:col-span-5">
        <section className="rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Session Review &amp; Save
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Your timer continues running accurately while you browse tasks, history, or analytics.
          </p>

          {!showSaveReview ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] p-6 text-center">
              <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-100">
                No pending timer review
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Run the study timer for at least 1 full minute, then click{' '}
                <strong>Review &amp; Save</strong> to record your confidence rating and notes.
              </p>
            </div>
          ) : (
            <div className="animate-section-enter mt-4 space-y-4">
              {!isCompleted && !earlyConfirmed ? (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                      <p className="font-semibold">Session ended before target</p>
                      <p className="mt-1">
                        You set a {timerState.targetMinutes}-minute target and have{' '}
                        <strong className="tabular-nums">
                          {elapsedWholeMinutes} elapsed{' '}
                          {elapsedWholeMinutes === 1 ? 'minute' : 'minutes'}
                        </strong>
                        . Do you want to save this partial session?
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEarlyConfirmed(true)}
                      className="h-8 rounded-full bg-amber-700 px-3.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      Confirm Partial Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSaveReview(false)}
                      className="h-8 rounded-full border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#181F1C] px-3.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                    >
                      Keep Timing
                    </button>
                  </div>
                </div>
              ) : (
                <SessionForm
                  key={`timer-${elapsedWholeMinutes}-${timerState.selectedSubjectId}`}
                  subjects={subjects}
                  sessions={sessions}
                  initialValues={{
                    subjectId: timerState.selectedSubjectId,
                    date: getLocalToday(),
                    durationMinutes: String(elapsedWholeMinutes),
                    confidence: 3,
                    note: '',
                  }}
                  submitLabel={`Save ${elapsedWholeMinutes}m Session`}
                  onCancel={() => setShowSaveReview(false)}
                  onCreateCustomSubject={onCreateCustomSubject}
                  onSubmitValid={handleConfirmSave}
                />
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
