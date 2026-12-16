import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Info,
  Pencil,
  Plus,
  Target,
  Timer,
} from 'lucide-react';
import type {
  ChartScope,
  NavTab,
  SmartAlert,
  StudySession,
  SubjectCatalogItem,
  TodoItem,
} from '../types/study';
import {
  formatDateRangeLabel,
  formatDisplayDate,
  getLocalToday,
  parseCalendarDate,
} from '../utils/dateUtils';
import {
  formatDuration,
  formatHoursInput,
  getDailyBreakdown7Days,
  getDailyStreak,
  getGoalProgress,
  getRolling7DayBounds,
  getRolling7DayMinutes,
  getSmartAlerts,
  getSubjectBreakdown,
  getSubjectMap,
  getWeakestSubject,
  sortSessionsNewestFirst,
} from '../utils/analytics';
import { validateWeeklyGoalHours } from '../utils/validation';
import { HeroSculpturalArtwork, SubjectSculpture } from './Illustrations';
import { AnimatedNumber } from './MotionPrimitives';
import { SubjectChart } from './SubjectChart';
import { DashboardTodoCard } from './DashboardTodoCard';

interface DashboardViewProps {
  sessions: StudySession[];
  subjects: SubjectCatalogItem[];
  todos: TodoItem[];
  weeklyGoalMinutes: number;
  hasSampleData: boolean;
  onUpdateWeeklyGoal: (minutes: number) => void;
  onAddTodo: (data: {
    title: string;
    subjectId: string | null;
    dueDate: string | null;
  }) => void;
  onToggleTodo: (todoId: string) => void;
  onLoadSampleData: () => void;
  onRemoveSampleData: () => void;
  onNavigate: (tab: NavTab, preselectSubjectId?: string) => void;
}

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatFullMonthDay(dateStr: string): string {
  const parts = parseCalendarDate(dateStr);
  if (!parts) return formatDisplayDate(dateStr);
  return `${FULL_MONTHS[parts.month - 1]} ${parts.day}`;
}

export function DashboardView({
  sessions,
  subjects,
  todos,
  weeklyGoalMinutes,
  hasSampleData,
  onUpdateWeeklyGoal,
  onAddTodo,
  onToggleTodo,
  onLoadSampleData,
  onRemoveSampleData,
  onNavigate,
}: DashboardViewProps) {
  const today = getLocalToday();
  const [chartScope, setChartScope] = useState<ChartScope>('7d');
  const [rightScope, setRightScope] = useState<ChartScope>('7d');
  const [selectedDayDate, setSelectedDayDate] = useState<string>(today);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalHoursInput, setGoalHoursInput] = useState(
    formatHoursInput(weeklyGoalMinutes)
  );
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalUpdatedPulse, setGoalUpdatedPulse] = useState(false);

  useEffect(() => {
    if (!goalUpdatedPulse) return;
    const t = window.setTimeout(() => setGoalUpdatedPulse(false), 1100);
    return () => window.clearTimeout(t);
  }, [goalUpdatedPulse]);

  const bounds = getRolling7DayBounds(today);
  const rangeLabel = formatDateRangeLabel(bounds.startDate, bounds.endDate);
  const rolling7DayMinutes = getRolling7DayMinutes(sessions, today);
  const allTimeMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const goal = getGoalProgress(rolling7DayMinutes, weeklyGoalMinutes);
  const weakest = getWeakestSubject(sessions, subjects);
  const streak = getDailyStreak(sessions, today);
  const chartItems = getSubjectBreakdown(sessions, subjects, chartScope, today);
  const rollingItems = getSubjectBreakdown(sessions, subjects, '7d', today);
  const allTimeItems = getSubjectBreakdown(sessions, subjects, 'all', today);
  const daily7 = getDailyBreakdown7Days(sessions, today);
  const alerts = getSmartAlerts(sessions, subjects, weeklyGoalMinutes, today);
  const recentSessions = sortSessionsNewestFirst(sessions).slice(0, 5);
  const subjectMap = getSubjectMap(subjects);

  const selectedDayPoint =
    daily7.find((d) => d.date === selectedDayDate) ?? daily7[daily7.length - 1];

  // Top 3 subject spotlight cards (real studied subjects, or active catalog preview when empty)
  const spotlightSubjects =
    rollingItems.length > 0
      ? rollingItems.slice(0, 3)
      : allTimeItems.length > 0
        ? allTimeItems.slice(0, 3)
        : subjects
            .filter((s) => s.status === 'active')
            .slice(0, 3)
            .map((s) => ({
              subjectId: s.id,
              subjectName: s.name,
              isArchived: false,
              totalMinutes: 0,
              sessionCount: 0,
              avgConfidence: 0,
              percentage: 0,
            }));

  const handleSaveGoal = () => {
    const res = validateWeeklyGoalHours(goalHoursInput);
    if (!res.valid || !res.minutes) {
      setGoalError(res.error ?? 'Invalid goal');
      return;
    }
    onUpdateWeeklyGoal(res.minutes);
    setGoalError(null);
    setEditingGoal(false);
    setGoalUpdatedPulse(true);
  };

  const renderAlertIcon = (alert: SmartAlert) => {
    if (alert.severity === 'success') {
      return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5E4C] dark:text-[#5CE0A8]" />;
    }
    if (alert.severity === 'warning') {
      return <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />;
    }
    if (alert.severity === 'danger') {
      return <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />;
    }
    return <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2B6FD9]" />;
  };

  return (
    <div className="space-y-5">
      {hasSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2D5E4C]/20 dark:border-[#5CE0A8]/25 bg-[#E6EFEA] dark:bg-[#192822] px-4 py-2.5 text-xs text-[#1D4033] dark:text-[#CBE9DC]">
          <span>
            <strong className="font-semibold">Sample week active</strong> · Demo records are tagged separately and never overwrite your personal history.
          </span>
          <button
            type="button"
            onClick={onRemoveSampleData}
            className="font-semibold underline underline-offset-2 hover:opacity-80 whitespace-nowrap"
          >
            Remove Sample Data
          </button>
        </div>
      )}

      {/* Main 2-Zone Editorial Grid matching Reference Composition */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* LEFT MAIN CANVAS (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          {/* 1. Deep Forest Green Hero Banner */}
          <section
            aria-label="Study overview hero"
            className="animate-section-enter relative overflow-hidden rounded-3xl bg-[#2D5E4C] px-6 py-6 sm:px-8 sm:py-7 text-white shadow-sm"
          >
            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              <div className="md:col-span-7 space-y-3.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-white">
                  Study today,
                  <br />
                  master tomorrow!
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-[#D8EAE2]">
                  {sessions.length === 0
                    ? 'Record your first study block to unlock live weekly goal tracking, subject distribution, and tailored revision alerts.'
                    : `${formatDuration(rolling7DayMinutes)} logged across ${rollingItems.length} ${
                        rollingItems.length === 1 ? 'subject' : 'subjects'
                      } in the last 7 days — ${
                        goal.goalReached
                          ? 'weekly goal reached!'
                          : `${formatDuration(goal.remainingMinutes)} left for your ${formatDuration(goal.targetMinutes)} target.`
                      }`}
                </p>

                <div className="flex max-w-full flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('add-session')}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs sm:text-sm font-semibold text-[#1D4033] transition-all duration-150 hover:bg-[#F3F6F4] hover:shadow-sm active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2D5E4C]"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Add Study Session</span>
                  </button>

                  {!hasSampleData && sessions.length === 0 ? (
                    <button
                      type="button"
                      onClick={onLoadSampleData}
                      className="inline-flex h-10 items-center rounded-full border border-white/35 bg-white/10 px-4 text-xs sm:text-sm font-medium text-white transition-all duration-150 hover:bg-white/20 active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      Load Sample Week
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('analytics')}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/35 bg-white/10 px-4 text-xs sm:text-sm font-medium text-white transition-all duration-150 hover:bg-white/20 active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <span>Explore Analytics</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                </div>
              </div>

              <div className="md:col-span-5 flex items-center justify-center">
                <HeroSculpturalArtwork />
              </div>
            </div>
          </section>

          {/* 2. Reference Trio of Distinct Metric Cards (Ochre / Cobalt / Violet) */}
          <section aria-label="Weekly KPIs" className="animate-section-enter animate-delay-1 space-y-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Ochre Card: Rolling 7-Day Time */}
              <div className="rounded-2xl bg-[#E5B418] p-5 text-[#1F1B0C] transition-transform duration-200 hover:-translate-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>Weekly study</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <p
                    data-testid="kpi-weekly-time"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums"
                  >
                    <AnimatedNumber
                      value={rolling7DayMinutes}
                      durationMs={220}
                      formatter={(v) => formatDuration(Math.round(v))}
                    />
                  </p>
                  <span
                    data-testid="kpi-goal-percent"
                    className="rounded-full bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#1F1B0C] tabular-nums"
                  >
                    <AnimatedNumber
                      value={goal.percentRaw}
                      durationMs={220}
                      formatter={(v) => `${Math.round(v)}%`}
                    />
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#3A3214]">
                  {rollingItems.length} {rollingItems.length === 1 ? 'subject' : 'subjects'} · {rangeLabel}
                </p>
              </div>

              {/* Cobalt Blue Card: Weekly Goal & Remaining */}
              <div className="rounded-2xl bg-[#2B6FD9] p-5 text-white transition-transform duration-200 hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    <Target className="h-4 w-4 shrink-0" />
                    <span>{goal.goalReached ? 'Goal achieved' : 'Goal remaining'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGoalHoursInput(formatHoursInput(weeklyGoalMinutes));
                      setGoalError(null);
                      setEditingGoal((v) => !v);
                    }}
                    aria-label="Edit weekly goal"
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-white/20 px-2.5 text-[11px] font-semibold text-white transition-all duration-150 hover:bg-white/30 active:scale-95"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">
                    {goal.goalReached ? (
                      goal.surplusMinutes > 0 ? (
                        <AnimatedNumber
                          value={goal.surplusMinutes}
                          durationMs={220}
                          formatter={(v) => `+${formatDuration(Math.round(v))}`}
                        />
                      ) : (
                        'Done'
                      )
                    ) : (
                      <AnimatedNumber
                        value={goal.remainingMinutes}
                        durationMs={220}
                        formatter={(v) => formatDuration(Math.round(v))}
                      />
                    )}
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1E4E9C] tabular-nums">
                    {formatDuration(goal.targetMinutes)} goal
                  </span>
                </div>
                <p className="mt-2 text-xs text-blue-100 tabular-nums">
                  {formatDuration(goal.completedMinutes)} of {formatDuration(goal.targetMinutes)} completed
                </p>
              </div>

              {/* Royal Violet Card: Daily Streak */}
              <div className="rounded-2xl bg-[#7C2AE8] p-5 text-white transition-transform duration-200 hover:-translate-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Flame className="h-4 w-4 shrink-0" />
                  <span>Daily streak</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <p
                    data-testid="kpi-streak"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums"
                  >
                    <AnimatedNumber
                      value={streak.days}
                      durationMs={220}
                      formatter={(v) => {
                        const d = Math.round(v);
                        return `${d} ${d === 1 ? 'day' : 'days'}`;
                      }}
                    />
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5A18B8]">
                    {streak.status === 'active_today'
                      ? 'Active today'
                      : streak.status === 'at_risk_yesterday'
                        ? 'Extend today'
                        : 'New start'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-purple-100">{streak.label}</p>
              </div>
            </div>

            {/* Goal Progress Bar & Optional Inline Editor */}
            <div
              className={`rounded-2xl border bg-white dark:bg-[#181F1C] px-5 py-3.5 transition-all duration-300 ${
                goalUpdatedPulse
                  ? 'border-[#2D5E4C] ring-2 ring-[#2D5E4C]/30 dark:border-[#5CE0A8] dark:ring-[#5CE0A8]/30'
                  : 'border-[#E4E6E0] dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Rolling 7-Day Goal Progress
                  </span>
                  {goalUpdatedPulse && (
                    <span className="animate-dropdown-pop rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/40 px-2 py-0.5 text-[10px] font-bold text-[#2D5E4C] dark:text-[#8BF5CA]">
                      Goal updated
                    </span>
                  )}
                </div>
                <span className="tabular-nums font-bold text-[#2D5E4C] dark:text-[#8BF5CA]">
                  {goal.percentRaw}% ({formatDuration(goal.completedMinutes)} /{' '}
                  {formatDuration(goal.targetMinutes)})
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={goal.percentRaw}
                aria-valuemin={0}
                aria-valuemax={Math.max(100, goal.percentRaw)}
                aria-label="Weekly goal progress"
                className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF0EA] dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-[#2D5E4C] dark:bg-[#5CE0A8] transition-[width] duration-300 ease-out"
                  style={{ width: `${goal.barWidthPercent}%` }}
                />
              </div>

              {editingGoal && (
                <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-[#EEF0EA] dark:border-slate-800 pt-3">
                  <label
                    htmlFor="inline-goal-hours"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Weekly target (hours):
                  </label>
                  <input
                    id="inline-goal-hours"
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="168"
                    value={goalHoursInput}
                    onChange={(e) => {
                      setGoalHoursInput(e.target.value);
                      if (goalError) setGoalError(null);
                    }}
                    className="w-24 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveGoal}
                    className="h-8 rounded-full bg-[#2D5E4C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#234B3C]"
                  >
                    Save Goal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGoal(false);
                      setGoalError(null);
                    }}
                    className="h-8 rounded-full border border-[#DCE0D8] dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  {goalError && (
                    <p className="w-full text-xs text-rose-600" role="alert">
                      {goalError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 3. Sculpted Subject Mastery Spotlight Row (matching Reference's Active Courses) */}
          <section aria-label="Featured subjects" className="animate-section-enter animate-delay-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Active subjects
                </h2>
                <span className="rounded-full bg-[#2D5E4C]/12 dark:bg-[#2D5E4C]/35 px-2.5 py-0.5 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] tabular-nums">
                  {rollingItems.length > 0
                    ? `${rollingItems.length} studied this week`
                    : `${subjects.filter((s) => s.status === 'active').length} available`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:text-[#2D5E4C] dark:hover:text-[#8BF5CA]"
              >
                <span>View analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {spotlightSubjects.map((subj, idx) => (
                <article
                  key={subj.subjectId}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C5CFC7] dark:hover:border-slate-700 hover:shadow-md hover:shadow-slate-900/5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {subj.subjectName}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {subj.sessionCount > 0
                            ? `${subj.sessionCount} ${
                                subj.sessionCount === 1 ? 'session' : 'sessions'
                              } · ${subj.avgConfidence.toFixed(1)}/5 avg`
                            : 'Ready to log'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('add-session', subj.subjectId)}
                        aria-label={`Log session for ${subj.subjectName}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2F3EE] dark:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all duration-150 hover:bg-[#2D5E4C] hover:text-white active:scale-90"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="my-3 flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03]">
                      <SubjectSculpture index={idx} />
                    </div>
                  </div>

                  <div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF0EA] dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#2D5E4C] dark:bg-[#5CE0A8] transition-[width] duration-300 ease-out"
                        style={{
                          width: `${
                            subj.totalMinutes > 0 ? Math.max(8, subj.percentage) : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {subj.totalMinutes > 0
                          ? formatDuration(subj.totalMinutes)
                          : '0m logged'}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {subj.percentage}% share
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 4. Interactive Subject Performance Chart */}
          <SubjectChart
            items={chartItems}
            scope={chartScope}
            rangeLabel={rangeLabel}
            onChangeScope={setChartScope}
            onLogSession={() => onNavigate('add-session')}
          />
        </div>

        {/* RIGHT WARM UTILITY & SCHEDULE PANEL (4 cols) */}
        <aside className="animate-section-enter animate-delay-2 xl:col-span-4 space-y-5 rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-[#F0F2EC] dark:bg-[#141A17] p-5">
          {/* 1. Rolling 7-Day Activity Calendar Strip matching Reference Top-Right */}
          <section aria-label="7-day study rhythm">
            <div className="flex items-center justify-between gap-2 rounded-full bg-white dark:bg-[#1C2421] p-1 border border-[#E4E6E0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRightScope('7d')}
                aria-pressed={rightScope === '7d'}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-all duration-180 active:scale-[0.98] ${
                  rightScope === '7d'
                    ? 'bg-[#2D5E4C] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setRightScope('all')}
                aria-pressed={rightScope === 'all'}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-all duration-180 active:scale-[0.98] ${
                  rightScope === 'all'
                    ? 'bg-[#2D5E4C] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Time
              </button>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatFullMonthDay(today)}
              </h2>
              <span className="tabular-nums text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]">
                {rightScope === '7d'
                  ? `${formatDuration(rolling7DayMinutes)} / 7d`
                  : `${formatDuration(allTimeMinutes)} total`}
              </span>
            </div>

            {/* 7-Day Interactive Strip */}
            <div className="mt-3 rounded-2xl bg-[#2D5E4C]/12 dark:bg-[#1D2D26] p-2">
              <div className="grid grid-cols-7 gap-1 text-center">
                {daily7.map((pt) => {
                  const parts = parseCalendarDate(pt.date);
                  const dayNum = parts ? parts.day : '';
                  const isSelected = selectedDayPoint?.date === pt.date;
                  const hasMinutes = pt.minutes > 0;

                  return (
                    <button
                      key={pt.date}
                      type="button"
                      onClick={() => setSelectedDayDate(pt.date)}
                      aria-label={`${pt.shortDate}: ${formatDuration(pt.minutes)} studied`}
                      aria-pressed={isSelected}
                      className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition-all duration-180 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                        isSelected
                          ? 'bg-white dark:bg-[#2D5E4C] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="text-[10px] font-medium opacity-75">
                        {pt.dayLetter}
                      </span>
                      <span className="mt-0.5 tabular-nums text-xs font-bold">
                        {dayNum}
                      </span>
                      <span
                        className={`mt-1 h-1.5 w-1.5 rounded-full transition-transform duration-150 ${
                          hasMinutes
                            ? isSelected
                              ? 'scale-110 bg-[#2D5E4C] dark:bg-[#8BF5CA]'
                              : 'bg-[#2D5E4C] dark:bg-[#5CE0A8]'
                            : 'bg-transparent'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedDayPoint && (
              <p className="mt-2 text-center text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedDayPoint.isToday ? 'Today' : selectedDayPoint.shortDate}:
                </strong>{' '}
                {selectedDayPoint.minutes > 0
                  ? `${formatDuration(selectedDayPoint.minutes)} studied`
                  : 'No sessions logged'}
              </p>
            )}

            {/* Quick Action Buttons matching Reference's "Add a note" & "+ New event" */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('timer')}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#D4DBD4] dark:border-slate-700 bg-white dark:bg-[#1C2421] px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-all duration-150 hover:bg-[#F7F8F5] dark:hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap"
              >
                <Timer className="h-3.5 w-3.5 text-[#2D5E4C] dark:text-[#8BF5CA]" />
                <span>Focus Timer</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('add-session')}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#2D5E4C] px-3 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Session</span>
              </button>
            </div>
          </section>

          {/* 2. Compact Today's Study To-Dos */}
          <DashboardTodoCard
            todos={todos}
            subjects={subjects}
            onAddTodo={onAddTodo}
            onToggleTodo={onToggleTodo}
            onNavigate={(tab) => onNavigate(tab)}
          />

          {/* 3. Weakest Subject & Smart Alerts ("Study Insights") */}
          <section aria-labelledby="study-insights-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="study-insights-heading"
                className="font-display text-sm font-bold text-slate-900 dark:text-slate-100"
              >
                Study Insights &amp; Alerts
              </h2>
              <span className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'}
              </span>
            </div>

            {/* Weakest Subject Card */}
            <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Weakest Subject Focus
              </span>

              {weakest.status === 'empty' && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Log sessions with confidence ratings (1–5) to pinpoint which subject needs revision first.
                </p>
              )}

              {weakest.status === 'single_subject' && (
                <div className="mt-1">
                  <p
                    data-testid="kpi-weakest-subject"
                    className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    {weakest.subjectName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Avg {weakest.avgConfidence.toFixed(1)}/5 · Only subject studied so far
                  </p>
                </div>
              )}

              {weakest.status === 'ranked' && (
                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      data-testid="kpi-weakest-subject"
                      className="font-display text-base font-bold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {weakest.subjectName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {weakest.avgConfidence.toFixed(1)}/5 avg · {weakest.sessionCount}{' '}
                      {weakest.sessionCount === 1 ? 'session' : 'sessions'} ·{' '}
                      {formatDuration(weakest.totalMinutes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('add-session', weakest.subjectId)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/40 px-3 text-xs font-semibold text-[#1D4033] dark:text-[#8BF5CA] transition-colors hover:bg-[#D4E4DC]"
                  >
                    <span>Revise</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Smart Alerts Cards */}
            <div className="space-y-2.5" data-testid="smart-alerts-list">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-3.5 transition-colors hover:border-[#C5CFC7] dark:hover:border-slate-700"
                >
                  <div className="flex items-start gap-2.5">
                    {renderAlertIcon(alert)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {alert.badgeLabel}
                        </span>
                        {alert.actionLabel && (
                          <button
                            type="button"
                            onClick={() => onNavigate('add-session', alert.subjectId)}
                            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline whitespace-nowrap"
                          >
                            <span>{alert.actionLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {alert.message}
                      </p>
                      {alert.detail && (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {alert.detail}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Recent Study Activity */}
          <section aria-labelledby="recent-sessions-heading" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="recent-sessions-heading"
                className="font-display text-sm font-bold text-slate-900 dark:text-slate-100"
              >
                Recent Sessions
              </h2>
              {sessions.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline whitespace-nowrap"
                >
                  <span>View all ({sessions.length})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {recentSessions.length === 0 ? (
              <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No study sessions recorded yet.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {recentSessions.map((session) => {
                  const subj = subjectMap.get(session.subjectId);
                  const subjName = subj?.name ?? 'Unknown Subject';

                  return (
                    <li
                      key={session.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-3.5 py-2.5 transition-colors hover:border-[#C5CFC7] dark:hover:border-slate-700"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {subjName}
                          {session.isSample && (
                            <span className="ml-1.5 font-normal text-slate-400">
                              · Demo
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {formatDisplayDate(session.date)}
                          {session.note ? ` · ${session.note}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {formatDuration(session.durationMinutes)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {session.confidence}/5
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
