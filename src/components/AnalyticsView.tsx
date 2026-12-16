import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, Plus } from 'lucide-react';
import type {
  ChartScope,
  NavTab,
  StudySession,
  SubjectCatalogItem,
} from '../types/study';
import { formatDateRangeLabel, getLocalToday } from '../utils/dateUtils';
import {
  formatDuration,
  getConfidenceTrendPoints,
  getDailyBreakdown7Days,
  getRolling7DayBounds,
  getSubjectBreakdown,
  getWeeklyComparison,
} from '../utils/analytics';
import { EditorialEmptyIllustration } from './Illustrations';
import { AnimatedNumber } from './MotionPrimitives';

interface AnalyticsViewProps {
  sessions: StudySession[];
  subjects: SubjectCatalogItem[];
  weeklyGoalMinutes: number;
  onNavigate: (tab: NavTab, subjectId?: string) => void;
}

const SLICE_PALETTE = [
  '#2D5E4C',
  '#2B6FD9',
  '#E5B418',
  '#7C2AE8',
  '#D94690',
  '#2A9D8F',
  '#E76F51',
  '#64748B',
];

export function AnalyticsView({
  sessions,
  subjects,
  weeklyGoalMinutes,
  onNavigate,
}: AnalyticsViewProps) {
  const today = getLocalToday();
  const [scope, setScope] = useState<ChartScope>('7d');
  const [hoveredSubjectId, setHoveredSubjectId] = useState<string | null>(null);
  const [hoveredDayDate, setHoveredDayDate] = useState<string | null>(null);
  const [hoveredConfidenceDate, setHoveredConfidenceDate] = useState<string | null>(null);

  const bounds = getRolling7DayBounds(today);
  const rangeLabel = formatDateRangeLabel(bounds.startDate, bounds.endDate);
  const breakdown = getSubjectBreakdown(sessions, subjects, scope, today);
  const comparison = getWeeklyComparison(sessions, today);
  const daily7 = getDailyBreakdown7Days(sessions, today);
  const confidencePoints = getConfidenceTrendPoints(sessions, scope, today);

  const scopedSessions =
    scope === '7d'
      ? sessions.filter(
          (s) => s.date >= bounds.startDate && s.date <= bounds.endDate
        )
      : sessions;
  const scopedTotalMinutes = scopedSessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
  const scopedAvgConfidence =
    scopedSessions.length > 0
      ? scopedSessions.reduce((sum, s) => sum + s.confidence, 0) /
        scopedSessions.length
      : 0;
  const scopedAvgSession =
    scopedSessions.length > 0
      ? Math.round(scopedTotalMinutes / scopedSessions.length)
      : 0;

  // Daily bar chart scale
  const dailyGoalTarget = Math.round(weeklyGoalMinutes / 7);
  const maxDailyMin = Math.max(
    60,
    dailyGoalTarget,
    ...daily7.map((d) => d.minutes)
  );
  const activeDay =
    daily7.find((d) => d.date === hoveredDayDate) ?? null;

  // Donut segments calculation
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let runningOffset = 0;
  const donutSegments = breakdown.map((item, idx) => {
    const fraction =
      scopedTotalMinutes > 0 ? item.totalMinutes / scopedTotalMinutes : 0;
    const strokeLength = fraction * donutCircumference;
    const seg = {
      ...item,
      color: SLICE_PALETTE[idx % SLICE_PALETTE.length],
      strokeDasharray: `${strokeLength} ${donutCircumference}`,
      strokeDashoffset: -runningOffset,
    };
    runningOffset += strokeLength;
    return seg;
  });
  const activeSlice =
    donutSegments.find((s) => s.subjectId === hoveredSubjectId) ?? null;

  // Confidence trend SVG polyline geometry
  const trendWidth = 440;
  const trendHeight = 160;
  const padX = 28;
  const padY = 18;
  const innerW = trendWidth - padX * 2;
  const innerH = trendHeight - padY * 2;

  const trendCoords = confidencePoints.map((pt, idx) => {
    const x =
      confidencePoints.length === 1
        ? padX + innerW / 2
        : padX + (idx / (confidencePoints.length - 1)) * innerW;
    const y = padY + ((5 - pt.avgConfidence) / 4) * innerH;
    return { ...pt, x, y };
  });

  const polylinePoints = trendCoords.map((p) => `${p.x},${p.y}`).join(' ');

  const activeConfidencePoint =
    trendCoords.find((p) => p.date === hoveredConfidenceDate) ?? null;

  if (sessions.length === 0) {
    return (
      <section className="animate-empty-enter rounded-3xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-14 text-center">
        <EditorialEmptyIllustration variant="analytics" />
        <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          Analytics unlock after your first study session
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Log a session to view subject-wise distribution, weekly patterns, confidence trends, and week-over-week comparisons.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('add-session')}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Add First Session</span>
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls & Scope Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-5 py-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Study Performance &amp; Trends
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {scope === '7d'
              ? `Rolling 7-day window · ${rangeLabel}`
              : `All-time history across ${sessions.length} sessions`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time scope"
          className="inline-flex items-center gap-1 rounded-full bg-[#F2F3EE] dark:bg-slate-800 p-1"
        >
          <button
            type="button"
            onClick={() => setScope('7d')}
            aria-pressed={scope === '7d'}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === '7d'
                ? 'bg-[#2D5E4C] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            aria-pressed={scope === 'all'}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              scope === 'all'
                ? 'bg-[#2D5E4C] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* 4 Summary Comparison Cards */}
      <div className="animate-section-enter grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Study Time ({scope === '7d' ? '7 Days' : 'All Time'})
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber
              value={scopedTotalMinutes}
              durationMs={220}
              formatter={(v) => formatDuration(Math.round(v))}
            />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {scopedSessions.length}{' '}
            {scopedSessions.length === 1 ? 'session' : 'sessions'} logged
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            7-Day vs Prior Week
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              <AnimatedNumber
                value={comparison.deltaMinutes}
                durationMs={220}
                formatter={(v) => {
                  const rounded = Math.round(v);
                  if (rounded > 0) return `+${formatDuration(rounded)}`;
                  if (rounded < 0) return `-${formatDuration(Math.abs(rounded))}`;
                  return '0m';
                }}
              />
            </p>
            {comparison.deltaMinutes > 0 ? (
              <ArrowUpRight className="h-4 w-4 text-[#2D5E4C] dark:text-[#5CE0A8]" />
            ) : comparison.deltaMinutes < 0 ? (
              <ArrowDownRight className="h-4 w-4 text-amber-600" />
            ) : (
              <Minus className="h-4 w-4 text-slate-400" />
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Prior 7 days: {formatDuration(comparison.previous7DaysMinutes)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Session Length
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber
              value={scopedAvgSession}
              durationMs={220}
              formatter={(v) => formatDuration(Math.round(v))}
            />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Per logged block
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Confidence
          </span>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber
              value={scopedAvgConfidence}
              durationMs={220}
              formatter={(v) => v.toFixed(1)}
            />
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {' '}
              / 5.0
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {scopedAvgConfidence >= 4
              ? 'Strong mastery'
              : scopedAvgConfidence >= 3
                ? 'Steady progress'
                : scopedSessions.length > 0
                  ? 'Extra revision helpful'
                  : 'No sessions in scope'}
          </p>
        </div>
      </div>

      {/* Main Analytics Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 1. Subject-Wise Distribution Donut */}
        <section
          aria-labelledby="analytics-donut-heading"
          className="lg:col-span-6 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <h3
            id="analytics-donut-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Subject-Wise Study Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Share of total minutes by subject
          </p>

          {breakdown.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No sessions recorded in the selected window. Switch to All Time above to view older subjects.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-5 flex items-center justify-center">
                <div className="relative h-44 w-44">
                  <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90">
                    <circle
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      strokeWidth="20"
                      className="stroke-[#EEF0EA] dark:stroke-slate-800"
                    />
                    {donutSegments.map((seg) => {
                      const highlighted =
                        hoveredSubjectId === null ||
                        hoveredSubjectId === seg.subjectId;
                      return (
                        <circle
                          key={seg.subjectId}
                          cx="80"
                          cy="80"
                          r={donutRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={
                            hoveredSubjectId === seg.subjectId ? '24' : '20'
                          }
                          strokeDasharray={seg.strokeDasharray}
                          strokeDashoffset={seg.strokeDashoffset}
                          opacity={highlighted ? 1 : 0.35}
                          className="transition-all duration-200 cursor-pointer"
                          onMouseEnter={() => setHoveredSubjectId(seg.subjectId)}
                          onMouseLeave={() => setHoveredSubjectId(null)}
                        />
                      );
                    })}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[90px]">
                      {activeSlice ? activeSlice.subjectName : 'Total'}
                    </span>
                    <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {activeSlice
                        ? formatDuration(activeSlice.totalMinutes)
                        : formatDuration(scopedTotalMinutes)}
                    </span>
                    {activeSlice && (
                      <span className="text-[11px] font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] tabular-nums">
                        {activeSlice.percentage}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <ul className="sm:col-span-7 space-y-2">
                {donutSegments.map((seg) => (
                  <li key={seg.subjectId}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredSubjectId(seg.subjectId)}
                      onMouseLeave={() => setHoveredSubjectId(null)}
                      onFocus={() => setHoveredSubjectId(seg.subjectId)}
                      onBlur={() => setHoveredSubjectId(null)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                        hoveredSubjectId === seg.subjectId
                          ? 'bg-[#F5F6F2] dark:bg-slate-800'
                          : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {seg.subjectName}
                        </span>
                      </span>
                      <span className="tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        <strong className="text-slate-900 dark:text-slate-100">
                          {formatDuration(seg.totalMinutes)}
                        </strong>{' '}
                        ({seg.percentage}%)
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 2. Weekly Study Pattern Daily Bar Chart */}
        <section
          aria-labelledby="analytics-pattern-heading"
          className="lg:col-span-6 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3
                id="analytics-pattern-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Weekly Study Pattern
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Daily minutes across the rolling 7-day window vs daily goal pace (
                {formatDuration(dailyGoalTarget)}/day)
              </p>
            </div>
            {activeDay && (
              <span className="rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-3 py-1 text-xs font-semibold text-[#1D4033] dark:text-[#8BF5CA] tabular-nums">
                {activeDay.shortDate}: {formatDuration(activeDay.minutes)}
              </span>
            )}
          </div>

          <div className="mt-6">
            <div className="relative h-44">
              {/* Daily goal pace dashed guideline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#E5B418]"
                style={{
                  bottom: `${Math.min(
                    100,
                    Math.round((dailyGoalTarget / maxDailyMin) * 100)
                  )}%`,
                }}
              />
              <div className="grid h-full grid-cols-7 items-end gap-2 sm:gap-3 pt-4">
                {daily7.map((day) => {
                  const pct =
                    day.minutes > 0
                      ? Math.max(8, Math.round((day.minutes / maxDailyMin) * 100))
                      : 3;
                  const isHovered = hoveredDayDate === day.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onMouseEnter={() => setHoveredDayDate(day.date)}
                      onMouseLeave={() => setHoveredDayDate(null)}
                      onFocus={() => setHoveredDayDate(day.date)}
                      onBlur={() => setHoveredDayDate(null)}
                      aria-label={`${day.shortDate}: ${formatDuration(day.minutes)}`}
                      className="group flex h-full flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
                    >
                      <span className="tabular-nums text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {day.minutes > 0 ? formatDuration(day.minutes) : '—'}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={`w-full max-w-[34px] rounded-t-xl transition-[height,background-color] duration-300 ease-out ${
                            day.minutes === 0
                              ? 'bg-[#EEF0EA] dark:bg-slate-800'
                              : day.isToday || isHovered
                                ? 'bg-[#2D5E4C] dark:bg-[#5CE0A8]'
                                : 'bg-[#2B6FD9]/85 dark:bg-[#3F88E5]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          day.isToday
                            ? 'text-[#2D5E4C] dark:text-[#8BF5CA]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {day.dayLetter}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Confidence Trends Line Chart */}
        <section
          aria-labelledby="analytics-confidence-heading"
          className="lg:col-span-6 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3
                id="analytics-confidence-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Confidence Trends
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Daily average self-rated confidence (1.0 – 5.0)
              </p>
            </div>
            {activeConfidencePoint && (
              <span className="animate-dropdown-pop rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-3 py-1 text-xs font-semibold text-[#1D4033] dark:text-[#8BF5CA] tabular-nums">
                {activeConfidencePoint.shortDate}: {activeConfidencePoint.avgConfidence.toFixed(1)}/5 ·{' '}
                {formatDuration(activeConfidencePoint.totalMinutes)}
              </span>
            )}
          </div>

          {trendCoords.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No confidence ratings logged in this window yet.
            </p>
          ) : (
            <div className="mt-4">
              <svg
                viewBox={`0 0 ${trendWidth} ${trendHeight}`}
                className="w-full h-44 overflow-visible"
                role="img"
                aria-label="Confidence trend line chart"
              >
                {[1, 2, 3, 4, 5].map((tick) => {
                  const y = padY + ((5 - tick) / 4) * innerH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={trendWidth - padX}
                        y2={y}
                        className="stroke-[#EEF0EA] dark:stroke-slate-800"
                        strokeWidth="1"
                      />
                      <text
                        x={padX - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px] tabular-nums"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {trendCoords.length > 1 && (
                  <polyline
                    key={`${scope}-${trendCoords.length}`}
                    fill="none"
                    stroke="#7C2AE8"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                    className="animate-line-draw"
                  />
                )}

                {trendCoords.map((pt) => {
                  const isPointHovered = hoveredConfidenceDate === pt.date;
                  return (
                    <g
                      key={pt.date}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredConfidenceDate(pt.date)}
                      onMouseLeave={() => setHoveredConfidenceDate(null)}
                      onFocus={() => setHoveredConfidenceDate(pt.date)}
                      onBlur={() => setHoveredConfidenceDate(null)}
                      className="cursor-pointer focus:outline-none"
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      {isPointHovered && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="10"
                          fill="#7C2AE8"
                          fillOpacity="0.18"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isPointHovered ? '6.5' : '5'}
                        fill={pt.avgConfidence < 3 ? '#E5B418' : '#2D5E4C'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                        className="transition-all duration-150"
                      />
                      <text
                        x={pt.x}
                        y={trendHeight - 2}
                        textAnchor="middle"
                        className={`text-[9px] tabular-nums transition-colors ${
                          isPointHovered
                            ? 'fill-slate-900 dark:fill-white font-bold'
                            : 'fill-slate-400'
                        }`}
                      >
                        {pt.shortDate}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* 4. Subject Metrics Comparison Table */}
        <section
          aria-labelledby="analytics-table-heading"
          className="lg:col-span-6 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <h3
            id="analytics-table-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Subject Breakdown Summary
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Time, sessions, and mastery confidence per subject
          </p>

          {breakdown.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No subjects logged in this time window.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#EEF0EA] dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-2.5 pr-3">Subject</th>
                    <th className="py-2.5 px-2 text-right">Time</th>
                    <th className="py-2.5 px-2 text-right">Share</th>
                    <th className="py-2.5 px-2 text-right">Confidence</th>
                    <th className="py-2.5 pl-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EA] dark:divide-slate-800">
                  {breakdown.map((item) => (
                    <tr
                      key={item.subjectId}
                      className="transition-colors hover:bg-[#F8F9F6] dark:hover:bg-slate-800/50"
                    >
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">
                        {item.subjectName}
                        <span className="ml-1.5 font-normal text-slate-400 tabular-nums">
                          ({item.sessionCount})
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatDuration(item.totalMinutes)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {item.percentage}%
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-semibold tabular-nums whitespace-nowrap ${
                          item.avgConfidence < 3
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[#2D5E4C] dark:text-[#8BF5CA]'
                        }`}
                      >
                        {item.avgConfidence.toFixed(1)}/5
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        {!item.isArchived ? (
                          <button
                            type="button"
                            onClick={() => onNavigate('add-session', item.subjectId)}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-2.5 py-1 text-[11px] font-semibold text-[#1D4033] dark:text-[#8BF5CA] transition-colors hover:bg-[#D5E6DD] dark:hover:bg-[#2D5E4C]/55"
                          >
                            <span>Log</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Archived</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
