import { useState } from 'react';
import type { ChartScope, SubjectBreakdownItem } from '../types/study';
import { formatDuration } from '../utils/analytics';
import { EditorialEmptyIllustration } from './Illustrations';

interface SubjectChartProps {
  items: SubjectBreakdownItem[];
  scope: ChartScope;
  rangeLabel: string;
  onChangeScope: (scope: ChartScope) => void;
  onLogSession: () => void;
}

const BAR_COLORS = [
  '#2D5E4C',
  '#2B6FD9',
  '#E5B418',
  '#7C2AE8',
  '#D94690',
  '#2A9D8F',
  '#E76F51',
];

export function SubjectChart({
  items,
  scope,
  rangeLabel,
  onChangeScope,
  onLogSession,
}: SubjectChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const maxMinutes =
    items.length > 0 ? Math.max(...items.map((i) => i.totalMinutes)) : 60;
  const midMinutes = Math.round(maxMinutes / 2);
  const totalMinutes = items.reduce((acc, item) => acc + item.totalMinutes, 0);
  const activeItem = items.find((i) => i.subjectId === activeId) ?? null;

  return (
    <section
      aria-labelledby="subject-chart-heading"
      className="animate-section-enter animate-delay-3 rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF0EA] dark:border-slate-800 pb-4">
        <div>
          <h2
            id="subject-chart-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Subject Performance · {scope === '7d' ? 'Last 7 Days' : 'All Time'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {scope === '7d' ? rangeLabel : 'Across all recorded study sessions'}
            {items.length > 0 && (
              <>
                {' · '}
                <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                  {formatDuration(totalMinutes)} total
                </span>
              </>
            )}
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart time range"
          className="inline-flex items-center gap-1 rounded-full bg-[#F2F3EE] dark:bg-slate-800 p-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeScope('7d')}
            aria-pressed={scope === '7d'}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-180 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
              scope === '7d'
                ? 'bg-[#2D5E4C] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => onChangeScope('all')}
            aria-pressed={scope === 'all'}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-180 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
              scope === 'all'
                ? 'bg-[#2D5E4C] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="animate-empty-enter flex flex-col items-center justify-center py-10 text-center">
          <EditorialEmptyIllustration variant="analytics" />
          <p className="mt-3 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            {scope === '7d'
              ? 'No study sessions in the last 7 days'
              : 'No study sessions recorded yet'}
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {scope === '7d'
              ? 'Log a session from the last 7 days or switch to All Time to view older history.'
              : 'Record your first study session to see time distribution and confidence by subject.'}
          </p>
          <button
            type="button"
            onClick={onLogSession}
            className="mt-4 inline-flex h-9 items-center rounded-full border border-[#D4DBD4] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all duration-150 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap"
          >
            Add Study Session
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <div className="mb-3 min-h-[26px] text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
            {activeItem ? (
              <span className="inline-flex items-center rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-3 py-1 tabular-nums font-semibold text-[#1D4033] dark:text-[#8BF5CA]">
                {activeItem.subjectName}: {formatDuration(activeItem.totalMinutes)} (
                {activeItem.percentage}%) · {activeItem.sessionCount}{' '}
                {activeItem.sessionCount === 1 ? 'session' : 'sessions'} · Avg{' '}
                {activeItem.avgConfidence.toFixed(1)}/5
              </span>
            ) : (
              <span>Hover or focus a subject bar to inspect sessions and confidence.</span>
            )}
          </div>

          <div className="space-y-3" data-testid="subject-chart-bars">
            {items.map((item, idx) => {
              const widthPct = Math.max(
                3,
                Math.round((item.totalMinutes / maxMinutes) * 100)
              );
              const isActive = activeId === item.subjectId;
              const barColor = BAR_COLORS[idx % BAR_COLORS.length];

              return (
                <div
                  key={item.subjectId}
                  tabIndex={0}
                  onMouseEnter={() => setActiveId(item.subjectId)}
                  onMouseLeave={() => setActiveId(null)}
                  onFocus={() => setActiveId(item.subjectId)}
                  onBlur={() => setActiveId(null)}
                  aria-label={`${item.subjectName}: ${formatDuration(item.totalMinutes)}, ${item.percentage}%, average confidence ${item.avgConfidence.toFixed(1)} out of 5`}
                  className={`rounded-xl px-2.5 py-1.5 -mx-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                    isActive ? 'bg-[#F5F6F2] dark:bg-slate-800/70' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 self-center"
                        style={{ backgroundColor: barColor }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.subjectName}
                      </span>
                      {item.isArchived && (
                        <span className="text-xs text-slate-400 shrink-0">
                          (Archived)
                        </span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        · {item.avgConfidence.toFixed(1)}/5 avg
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums text-xs">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {formatDuration(item.totalMinutes)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        ({item.percentage}%)
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5">
                    <svg
                      viewBox="0 0 400 10"
                      preserveAspectRatio="none"
                      className="h-2.5 w-full rounded-full"
                      role="img"
                      aria-hidden="true"
                    >
                      <rect
                        x="0"
                        y="0"
                        width="400"
                        height="10"
                        rx="5"
                        className="fill-[#EEF0EA] dark:fill-slate-800"
                      />
                      <rect
                        x="0"
                        y="0"
                        width={(400 * widthPct) / 100}
                        height="10"
                        rx="5"
                        fill={barColor}
                        fillOpacity={isActive ? 1 : 0.9}
                        style={{
                          transition:
                            'width 260ms cubic-bezier(0.16, 1, 0.3, 1), fill-opacity 150ms ease',
                        }}
                      />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="mt-4 flex items-center justify-between border-t border-[#EEF0EA] dark:border-slate-800 pt-2 text-[11px] text-slate-400 tabular-nums"
          >
            <span>0m</span>
            <span>{formatDuration(midMinutes)}</span>
            <span>{formatDuration(maxMinutes)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
