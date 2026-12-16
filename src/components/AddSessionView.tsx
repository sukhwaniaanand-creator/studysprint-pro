import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ConfidenceRating,
  NavTab,
  StudySession,
  SubjectCatalogItem,
} from '../types/study';
import { getLocalToday } from '../utils/dateUtils';
import { formatDuration } from '../utils/analytics';
import { getLoggedMinutesOnDate, MAX_DAILY_MINUTES } from '../utils/validation';
import { SessionForm } from './SessionForm';

interface AddSessionViewProps {
  subjects: SubjectCatalogItem[];
  sessions: StudySession[];
  preselectedSubjectId?: string;
  onCreateCustomSubject: (
    name: string
  ) => { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string };
  onAddSession: (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => void;
  onNavigate: (tab: NavTab) => void;
}

export function AddSessionView({
  subjects,
  sessions,
  preselectedSubjectId,
  onCreateCustomSubject,
  onAddSession,
  onNavigate,
}: AddSessionViewProps) {
  const today = getLocalToday();
  const [formKey, setFormKey] = useState(0);
  const [lastSavedSummary, setLastSavedSummary] = useState<{
    subjectName: string;
    durationMinutes: number;
    date: string;
  } | null>(null);

  const todayLogged = getLoggedMinutesOnDate(sessions, today);
  const todayRemaining = Math.max(0, MAX_DAILY_MINUTES - todayLogged);
  const todayCapacityPct = Math.min(
    100,
    Math.round((todayLogged / MAX_DAILY_MINUTES) * 100)
  );

  const handleSave = (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => {
    onAddSession(data);
    const subjName =
      subjects.find((s) => s.id === data.subjectId)?.name ?? 'Subject';
    setLastSavedSummary({
      subjectName: subjName,
      durationMinutes: data.durationMinutes,
      date: data.date,
    });
    setFormKey((k) => k + 1);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6">
          <div className="mb-5 border-b border-[#EEF0EA] dark:border-slate-800 pb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              New Study Session
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Log completed study blocks with your confidence level and optional topic notes.
            </p>
          </div>

          {lastSavedSummary && (
            <div
              role="status"
              className="animate-section-enter mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFE0D0] dark:border-[#2D5E4C] bg-[#ECF5F0] dark:bg-[#2D5E4C]/25 p-3.5 text-sm text-[#17382C] dark:text-[#C7F9E4]"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#2D5E4C] dark:text-[#5CE0A8] shrink-0" />
                <span>
                  Saved <strong>{lastSavedSummary.subjectName}</strong> (
                  <span className="tabular-nums">
                    {formatDuration(lastSavedSummary.durationMinutes)}
                  </span>{' '}
                  on {lastSavedSummary.date}).
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="text-[#2D5E4C] dark:text-[#8BF5CA] underline underline-offset-2 hover:opacity-80"
                >
                  View Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="text-[#2D5E4C] dark:text-[#8BF5CA] underline underline-offset-2 hover:opacity-80"
                >
                  View History
                </button>
              </div>
            </div>
          )}

          <SessionForm
            key={`${formKey}-${preselectedSubjectId ?? 'default'}`}
            subjects={subjects}
            sessions={sessions}
            initialValues={
              preselectedSubjectId ? { subjectId: preselectedSubjectId } : undefined
            }
            submitLabel="Save Study Session"
            onCreateCustomSubject={onCreateCustomSubject}
            onSubmitValid={handleSave}
          />
        </div>
      </div>

      <aside className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Today&apos;s Capacity
            </h3>
            <span className="tabular-nums text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA]">
              {today}
            </span>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF0EA] dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#2D5E4C] dark:bg-[#5CE0A8] transition-[width] duration-300 ease-out"
              style={{ width: `${todayCapacityPct}%` }}
            />
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Logged today</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatDuration(todayLogged)} ({todayLogged.toLocaleString()} min)
              </span>
            </div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Remaining daily cap</span>
              <span className="tabular-nums text-slate-700 dark:text-slate-300">
                {todayRemaining.toLocaleString()} / 1,440 min
              </span>
            </div>
          </div>

          <div className="mt-5 border-t border-[#EEF0EA] dark:border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Recording Rules
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <li>• Log sessions for today or any past local date.</li>
              <li>• Total logged duration per date is capped at 1,440 min.</li>
              <li>• Confidence ratings guide weakest-subject alerts.</li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
