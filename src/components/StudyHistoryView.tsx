import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  HistoryFilters,
  NavTab,
  StudySession,
  SubjectCatalogItem,
} from '../types/study';
import { formatDisplayDate } from '../utils/dateUtils';
import {
  filterSessions,
  formatDuration,
  getSubjectMap,
} from '../utils/analytics';
import { validateHistoryDateRange } from '../utils/validation';
import { EditorialEmptyIllustration } from './Illustrations';

interface StudyHistoryViewProps {
  sessions: StudySession[];
  subjects: SubjectCatalogItem[];
  initialSearchQuery?: string;
  searchTriggerKey?: number;
  onEditSession: (session: StudySession) => void;
  onRequestDeleteSession: (session: StudySession) => void;
  onNavigate: (tab: NavTab) => void;
}

const DEFAULT_FILTERS: HistoryFilters = {
  query: '',
  subjectId: 'all',
  fromDate: '',
  toDate: '',
};

function ConfidenceSegments({ level }: { level: number }) {
  return (
    <div className="inline-flex items-center gap-2">
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-2 w-2 rounded-xs ${
              n <= level
                ? level <= 2
                  ? 'bg-[#E5B418]'
                  : 'bg-[#2D5E4C] dark:bg-[#5CE0A8]'
                : 'bg-[#E4E6E0] dark:bg-slate-700'
            }`}
          />
        ))}
      </div>
      <span className="tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300">
        {level}/5
      </span>
    </div>
  );
}

export function StudyHistoryView({
  sessions,
  subjects,
  initialSearchQuery = '',
  searchTriggerKey = 0,
  onEditSession,
  onRequestDeleteSession,
  onNavigate,
}: StudyHistoryViewProps) {
  const [filters, setFilters] = useState<HistoryFilters>(() => ({
    ...DEFAULT_FILTERS,
    query: initialSearchQuery,
  }));

  useEffect(() => {
    if (searchTriggerKey > 0) {
      setFilters((prev) => ({
        ...prev,
        query: initialSearchQuery,
      }));
    }
  }, [initialSearchQuery, searchTriggerKey]);

  const subjectMap = getSubjectMap(subjects);

  const dateRangeError = validateHistoryDateRange(filters);
  const filtered = filterSessions(sessions, subjects, filters);
  const filteredTotalMinutes = filtered.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.subjectId !== 'all' ||
    filters.fromDate !== '' ||
    filters.toDate !== '';

  const studiedSubjectIds = new Set(sessions.map((s) => s.subjectId));
  const filterSubjects = subjects.filter(
    (s) => s.status === 'active' || studiedSubjectIds.has(s.id)
  );

  return (
    <div className="space-y-5">
      {/* Filter Toolbar (F4) */}
      <section
        aria-label="Filter study history"
        className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label
              htmlFor="history-search"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Search subject or note
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="history-search"
                type="search"
                value={filters.query}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, query: e.target.value }))
                }
                placeholder="Search notes or subject..."
                className="block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="history-subject-filter"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subjectId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, subjectId: e.target.value }))
              }
              className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              <option value="all">All subjects</option>
              {filterSubjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                  {subj.status === 'archived' ? ' (Archived)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="history-from-date"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              From date
            </label>
            <input
              id="history-from-date"
              type="date"
              value={filters.fromDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, fromDate: e.target.value }))
              }
              className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-2 tabular-nums text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="history-to-date"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              To date
            </label>
            <input
              id="history-to-date"
              type="date"
              value={filters.toDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, toDate: e.target.value }))
              }
              className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-2 tabular-nums text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            />
          </div>

          <div className="flex items-end lg:col-span-1">
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              disabled={!hasActiveFilters}
              className="inline-flex h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {dateRangeError && (
          <p
            role="alert"
            className="mt-3 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{dateRangeError}</span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF0EA] dark:border-slate-800 pt-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {filtered.length}
              </strong>{' '}
              of{' '}
              <strong className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {sessions.length}
              </strong>{' '}
              {sessions.length === 1 ? 'session' : 'sessions'}
            </span>
            {hasActiveFilters && (
              <span className="animate-dropdown-pop rounded-full bg-[#E6EFEA] dark:bg-[#2D5E4C]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4033] dark:text-[#8BF5CA]">
                Filtered
              </span>
            )}
          </div>
          <span className="tabular-nums">
            Filtered total:{' '}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {formatDuration(filteredTotalMinutes)}
            </strong>
          </span>
        </div>
      </section>

      {/* Session List */}
      {sessions.length === 0 ? (
        <div className="animate-empty-enter rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-12 text-center">
          <EditorialEmptyIllustration variant="history" />
          <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
            No study sessions recorded yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Start building your study history by logging your first study session. Your records stay saved locally in this browser.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('add-session')}
            className="mt-5 inline-flex h-10 items-center rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            Log First Session
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="animate-empty-enter rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-12 text-center">
          <EditorialEmptyIllustration variant="history" />
          <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
            No matching sessions found
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Adjust your search query, subject filter, or date range to see results.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="mt-4 inline-flex items-center rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E6E0] dark:border-slate-800 bg-[#F5F6F2] dark:bg-[#141A17] text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Topic Note</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-right">Confidence</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0EA] dark:divide-slate-800 text-sm">
                {filtered.map((session) => {
                  const subj = subjectMap.get(session.subjectId);
                  const subjName = subj?.name ?? 'Unknown Subject';

                  return (
                    <tr
                      key={session.id}
                      className="transition-colors hover:bg-[#F8F9F6] dark:hover:bg-slate-800/60"
                    >
                      <td className="py-3 px-4 tabular-nums text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(session.date)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {subjName}
                        {subj?.status === 'archived' && (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                            (Archived)
                          </span>
                        )}
                        {session.isSample && (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                            · Demo
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                        {session.note || (
                          <span className="text-slate-400">No note</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatDuration(session.durationMinutes)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <ConfidenceSegments level={session.confidence} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSession(session)}
                            aria-label={`Edit ${subjName} session on ${session.date}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-[#EEF0EA] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteSession(session)}
                            aria-label={`Delete ${subjName} session on ${session.date}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-rose-700 dark:text-rose-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <ul className="divide-y divide-[#EEF0EA] dark:divide-slate-800 md:hidden">
            {filtered.map((session) => {
              const subj = subjectMap.get(session.subjectId);
              const subjName = subj?.name ?? 'Unknown Subject';

              return (
                <li key={session.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {subjName}
                        {session.isSample && (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                            · Demo
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDisplayDate(session.date)} ·{' '}
                        {formatDuration(session.durationMinutes)}
                      </p>
                    </div>
                    <ConfidenceSegments level={session.confidence} />
                  </div>

                  {session.note && (
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {session.note}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditSession(session)}
                      aria-label={`Edit ${subjName} session on ${session.date}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE0D8] dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSession(session)}
                      aria-label={`Delete ${subjName} session on ${session.date}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-900/60 px-3.5 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
