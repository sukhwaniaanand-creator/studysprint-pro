import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ExamItem, SubjectCatalogItem } from '../types/study';
import { formatDisplayDate, getLocalToday } from '../utils/dateUtils';
import { getDaysUntilExam, getSubjectMap } from '../utils/analytics';
import { MAX_EXAM_TITLE_LENGTH, validateExamInput } from '../utils/validation';
import { EditorialEmptyIllustration } from './Illustrations';

interface ExamsViewProps {
  exams: ExamItem[];
  subjects: SubjectCatalogItem[];
  onAddExam: (data: {
    title: string;
    subjectId: string;
    examDate: string;
  }) => void;
  onUpdateExam: (
    examId: string,
    data: { title: string; subjectId: string; examDate: string }
  ) => void;
  onRequestDeleteExam: (exam: ExamItem) => void;
  onLogStudyForSubject: (subjectId: string) => void;
}

export function ExamsView({
  exams,
  subjects,
  onAddExam,
  onUpdateExam,
  onRequestDeleteExam,
  onLogStudyForSubject,
}: ExamsViewProps) {
  const today = getLocalToday();
  const activeSubjects = subjects.filter((s) => s.status === 'active');
  const subjectMap = getSubjectMap(subjects);
  const examTitleInputRef = useRef<HTMLInputElement | null>(null);

  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(activeSubjects[0]?.id ?? '');
  const [examDate, setExamDate] = useState(today);
  const [errors, setErrors] = useState<{
    title?: string;
    subjectId?: string;
    examDate?: string;
  }>({});

  const editingArchivedSubject =
    editingExamId &&
    subjects.find((s) => s.id === subjectId && s.status === 'archived');
  const selectableSubjects = editingArchivedSubject
    ? [...activeSubjects, editingArchivedSubject]
    : activeSubjects;

  const sortedExams = [...exams].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );

  const resetForm = () => {
    setEditingExamId(null);
    setTitle('');
    setSubjectId(activeSubjects[0]?.id ?? '');
    setExamDate(today);
    setErrors({});
  };

  const handleStartEdit = (exam: ExamItem) => {
    setEditingExamId(exam.id);
    setTitle(exam.title);
    setSubjectId(exam.subjectId);
    setExamDate(exam.examDate);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateExamInput(
      { title, subjectId, examDate },
      subjects,
      {
        today,
        allowArchivedSubjectId: editingArchivedSubject
          ? editingArchivedSubject.id
          : undefined,
      }
    );

    if (!res.valid || !res.cleanedTitle) {
      setErrors(res.errors);
      return;
    }

    if (editingExamId) {
      onUpdateExam(editingExamId, {
        title: res.cleanedTitle,
        subjectId,
        examDate: examDate.trim(),
      });
    } else {
      onAddExam({
        title: res.cleanedTitle,
        subjectId,
        examDate: examDate.trim(),
      });
    }
    resetForm();
  };

  const inputBase =
    'mt-1.5 block w-full rounded-xl border bg-[#F8F9F6] dark:bg-[#141A17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Add / Edit Exam Form */}
      <section className="lg:col-span-4">
        <div className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {editingExamId ? 'Edit Exam' : 'Add Exam Countdown'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Track upcoming tests or deadlines with live local-date countdowns.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="exam-title"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Exam Name <span className="text-rose-600">*</span>
              </label>
              <input
                ref={examTitleInputRef}
                id="exam-title"
                type="text"
                maxLength={MAX_EXAM_TITLE_LENGTH}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g., Physics Unit Test"
                className={`${inputBase} ${
                  errors.title
                    ? 'border-rose-500'
                    : 'border-[#DCE0D8] dark:border-slate-700'
                }`}
              />
              {errors.title && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-700 dark:text-rose-400" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.title}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="exam-subject"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Subject <span className="text-rose-600">*</span>
              </label>
              <select
                id="exam-subject"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  if (errors.subjectId) setErrors((p) => ({ ...p, subjectId: undefined }));
                }}
                className={`${inputBase} ${
                  errors.subjectId
                    ? 'border-rose-500'
                    : 'border-[#DCE0D8] dark:border-slate-700'
                }`}
              >
                <option value="">Select subject</option>
                {selectableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.status === 'archived' ? ' (Archived)' : ''}
                  </option>
                ))}
              </select>
              {errors.subjectId && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-700 dark:text-rose-400" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.subjectId}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="exam-date"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Target Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="exam-date"
                type="date"
                min={today}
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  if (errors.examDate) setErrors((p) => ({ ...p, examDate: undefined }));
                }}
                className={`${inputBase} tabular-nums ${
                  errors.examDate
                    ? 'border-rose-500'
                    : 'border-[#DCE0D8] dark:border-slate-700'
                }`}
              />
              {errors.examDate && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-700 dark:text-rose-400" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errors.examDate}</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {editingExamId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="h-9 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="h-10 rounded-full bg-[#2D5E4C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#234B3C] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              >
                {editingExamId ? 'Save Exam' : 'Add Exam'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Countdown Cards Grid */}
      <section className="lg:col-span-8">
        {sortedExams.length === 0 ? (
          <div className="animate-empty-enter rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] px-6 py-12 text-center">
            <EditorialEmptyIllustration variant="exams" />
            <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
              No exam countdowns added yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Add an upcoming exam to track how many days remain and jump straight into subject revision.
            </p>
            <button
              type="button"
              onClick={() => examTitleInputRef.current?.focus()}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#234B3C] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Exam</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sortedExams.map((exam) => {
              const daysRemaining = getDaysUntilExam(exam.examDate, today);
              const subj = subjectMap.get(exam.subjectId);
              const subjName = subj?.name ?? 'Unknown Subject';

              const countdownLabel =
                daysRemaining === 0
                  ? 'Exam today'
                  : daysRemaining === 1
                    ? '1 day left'
                    : daysRemaining > 1
                      ? `${daysRemaining} days left`
                      : `${Math.abs(daysRemaining)} ${
                          Math.abs(daysRemaining) === 1 ? 'day' : 'days'
                        } ago`;

              const urgencyBorder =
                daysRemaining <= 0
                  ? 'border-rose-200 dark:border-rose-900/60'
                  : daysRemaining <= 3
                    ? 'border-amber-200 dark:border-amber-800/60'
                    : 'border-[#E4E6E0] dark:border-slate-800';

              const urgencyText =
                daysRemaining <= 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : daysRemaining <= 3
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-[#2D5E4C] dark:text-[#8BF5CA]';

              return (
                <article
                  key={exam.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#181F1C] p-5 ${urgencyBorder}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className={`tabular-nums text-sm font-bold ${urgencyText}`}>
                        {countdownLabel}
                      </span>
                      <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        {formatDisplayDate(exam.examDate)}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {exam.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {subjName}
                      {exam.isSample && ' · Demo'}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF0EA] dark:border-slate-800 pt-3">
                    <button
                      type="button"
                      onClick={() => onLogStudyForSubject(exam.subjectId)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Log Study</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(exam)}
                        aria-label={`Edit exam ${exam.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteExam(exam)}
                        aria-label={`Delete exam ${exam.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
