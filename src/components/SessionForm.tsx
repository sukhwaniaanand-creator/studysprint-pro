import { useState, type FormEvent } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import type {
  ConfidenceRating,
  SessionFormInput,
  SessionValidationResult,
  StudySession,
  SubjectCatalogItem,
} from '../types/study';
import { addLocalDays, getLocalToday } from '../utils/dateUtils';
import {
  getLoggedMinutesOnDate,
  MAX_DAILY_MINUTES,
  MAX_NOTE_LENGTH,
  validateSessionForm,
} from '../utils/validation';

interface SessionFormProps {
  subjects: SubjectCatalogItem[];
  sessions: StudySession[];
  initialValues?: Partial<SessionFormInput>;
  editingSessionId?: string;
  submitLabel: string;
  onCancel?: () => void;
  onCreateCustomSubject: (
    name: string
  ) => { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string };
  onSubmitValid: (data: {
    subjectId: string;
    date: string;
    durationMinutes: number;
    confidence: ConfidenceRating;
    note: string;
  }) => void;
}

const CONFIDENCE_OPTIONS: Array<{ value: ConfidenceRating; label: string }> = [
  { value: 1, label: '1 · Struggling' },
  { value: 2, label: '2 · Shaky' },
  { value: 3, label: '3 · Fair' },
  { value: 4, label: '4 · Good' },
  { value: 5, label: '5 · Mastered' },
];

export function SessionForm({
  subjects,
  sessions,
  initialValues,
  editingSessionId,
  submitLabel,
  onCancel,
  onCreateCustomSubject,
  onSubmitValid,
}: SessionFormProps) {
  const today = getLocalToday();
  const yesterday = addLocalDays(today, -1);

  const activeSubjects = subjects.filter((s) => s.status === 'active');
  const editingArchivedSubject =
    initialValues?.subjectId &&
    subjects.find((s) => s.id === initialValues.subjectId && s.status === 'archived');

  const availableSubjects = editingArchivedSubject
    ? [...activeSubjects, editingArchivedSubject]
    : activeSubjects;

  const [subjectId, setSubjectId] = useState<string>(
    initialValues?.subjectId ?? (activeSubjects[0]?.id ?? '')
  );
  const [date, setDate] = useState<string>(initialValues?.date ?? today);
  const [durationMinutes, setDurationMinutes] = useState<string>(
    initialValues?.durationMinutes ?? ''
  );
  const [confidence, setConfidence] = useState<number | null>(
    initialValues?.confidence ?? 3
  );
  const [note, setNote] = useState<string>(initialValues?.note ?? '');

  const [errors, setErrors] = useState<SessionValidationResult['errors']>({});

  // Inline custom subject creation
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectError, setNewSubjectError] = useState<string | null>(null);

  const loggedOnSelectedDate = date
    ? getLoggedMinutesOnDate(sessions, date, editingSessionId)
    : 0;
  const remainingForSelectedDate = Math.max(0, MAX_DAILY_MINUTES - loggedOnSelectedDate);

  const handleAddSubject = () => {
    const res = onCreateCustomSubject(newSubjectName);
    if (!res.ok) {
      setNewSubjectError(res.error);
      return;
    }
    setSubjectId(res.subject.id);
    setNewSubjectName('');
    setNewSubjectError(null);
    setShowAddSubject(false);
    setErrors((prev) => ({ ...prev, subjectId: undefined }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateSessionForm(
      { subjectId, date, durationMinutes, confidence, note },
      subjects,
      sessions,
      {
        editingSessionId,
        today,
        allowArchivedSubjectId: editingArchivedSubject ? editingArchivedSubject.id : undefined,
      }
    );

    if (!validation.valid || !validation.parsedDuration || !validation.parsedConfidence) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onSubmitValid({
      subjectId,
      date: date.trim(),
      durationMinutes: validation.parsedDuration,
      confidence: validation.parsedConfidence,
      note: note.trim(),
    });
  };

  const inputBase =
    'block w-full rounded-xl border bg-[#F8F9F6] dark:bg-[#141A17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 transition-colors focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Subject */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="session-subject"
            className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Subject <span className="text-rose-600">*</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setShowAddSubject((v) => !v);
              setNewSubjectError(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{showAddSubject ? 'Close custom subject' : 'Add custom subject'}</span>
          </button>
        </div>

        <select
          id="session-subject"
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            if (errors.subjectId) setErrors((prev) => ({ ...prev, subjectId: undefined }));
          }}
          aria-invalid={Boolean(errors.subjectId)}
          className={`mt-1.5 ${inputBase} ${
            errors.subjectId
              ? 'border-rose-500'
              : 'border-[#DCE0D8] dark:border-slate-700'
          }`}
        >
          <option value="">Select a subject</option>
          {availableSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.status === 'archived' ? ' (Archived)' : ''}
            </option>
          ))}
        </select>
        {errors.subjectId && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.subjectId}</span>
          </p>
        )}

        {showAddSubject && (
          <div className="mt-2.5 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F5F6F2] dark:bg-[#141A17] p-3">
            <label
              htmlFor="inline-custom-subject"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              New custom subject name
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="inline-custom-subject"
                type="text"
                value={newSubjectName}
                onChange={(e) => {
                  setNewSubjectName(e.target.value);
                  if (newSubjectError) setNewSubjectError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubject();
                  }
                }}
                placeholder="e.g., Economics or French"
                maxLength={40}
                className="block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#181F1C] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              />
              <button
                type="button"
                onClick={handleAddSubject}
                className="h-9 rounded-full bg-slate-900 dark:bg-[#2D5E4C] px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-[#234B3C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                Create
              </button>
            </div>
            {newSubjectError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{newSubjectError}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Date & Duration row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="session-date" className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Date <span className="text-rose-600">*</span>
            </label>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setDate(today);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                  date === today
                    ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-[#F2F3EE] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setDate(yesterday);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                  date === yesterday
                    ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-[#F2F3EE] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Yesterday
              </button>
            </div>
          </div>

          <input
            id="session-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
            className={`mt-1.5 tabular-nums ${inputBase} ${
              errors.date
                ? 'border-rose-500'
                : 'border-[#DCE0D8] dark:border-slate-700'
            }`}
          />
          {errors.date ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.date}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {remainingForSelectedDate.toLocaleString()} / 1,440 min remaining on this date
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="session-duration"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Duration (minutes) <span className="text-rose-600">*</span>
            </label>
            <div className="flex items-center gap-1 text-xs">
              {[25, 45, 60, 90].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDurationMinutes(String(preset));
                    if (errors.durationMinutes) {
                      setErrors((prev) => ({ ...prev, durationMinutes: undefined }));
                    }
                  }}
                  className={`rounded-full px-2 py-0.5 tabular-nums transition-colors ${
                    durationMinutes === String(preset)
                      ? 'bg-[#E6EFEA] text-[#2D5E4C] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA] font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-[#F2F3EE] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>

          <input
            id="session-duration"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            step={1}
            value={durationMinutes}
            onChange={(e) => {
              setDurationMinutes(e.target.value);
              if (errors.durationMinutes) {
                setErrors((prev) => ({ ...prev, durationMinutes: undefined }));
              }
            }}
            placeholder="e.g., 45"
            aria-invalid={Boolean(errors.durationMinutes)}
            className={`mt-1.5 tabular-nums ${inputBase} ${
              errors.durationMinutes
                ? 'border-rose-500'
                : 'border-[#DCE0D8] dark:border-slate-700'
            }`}
          />
          {errors.durationMinutes && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.durationMinutes}</span>
            </p>
          )}
        </div>
      </div>

      {/* Confidence Rating */}
      <div>
        <span
          id="confidence-group-label"
          className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Confidence Rating (1–5) <span className="text-rose-600">*</span>
        </span>
        <div
          role="radiogroup"
          aria-labelledby="confidence-group-label"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {CONFIDENCE_OPTIONS.map((opt) => {
            const selected = confidence === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setConfidence(opt.value);
                  if (errors.confidence) {
                    setErrors((prev) => ({ ...prev, confidence: undefined }));
                  }
                }}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] ${
                  selected
                    ? 'border-[#2D5E4C] bg-[#E6EFEA] text-[#1D4033] dark:border-[#5CE0A8] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                    : 'border-[#E4E6E0] dark:border-slate-700 bg-white dark:bg-[#141A17] text-slate-700 dark:text-slate-300 hover:border-[#C5CEC7] dark:hover:border-slate-600 hover:bg-[#F5F6F2] dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {errors.confidence && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.confidence}</span>
          </p>
        )}
      </div>

      {/* Note */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="session-note" className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
            Topic Note <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
          </label>
          <span className="tabular-nums text-xs text-slate-400">
            {note.trim().length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
        <textarea
          id="session-note"
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
          }}
          placeholder="What did you cover or want to review next?"
          className={`mt-1.5 ${inputBase} ${
            errors.note
              ? 'border-rose-500'
              : 'border-[#DCE0D8] dark:border-slate-700'
          }`}
        />
        {errors.note && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.note}</span>
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#EEF0EA] dark:border-slate-800 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="h-10 rounded-full bg-[#2D5E4C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#234B3C] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C] focus-visible:ring-offset-2"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
