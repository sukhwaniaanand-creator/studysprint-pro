import { useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  ConfidenceRating,
  StudySession,
  SubjectCatalogItem,
} from '../types/study';
import { SessionForm } from './SessionForm';

interface EditSessionModalProps {
  session: StudySession | null;
  subjects: SubjectCatalogItem[];
  sessions: StudySession[];
  onClose: () => void;
  onCreateCustomSubject: (
    name: string
  ) => { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string };
  onSaveEdit: (
    sessionId: string,
    data: {
      subjectId: string;
      date: string;
      durationMinutes: number;
      confidence: ConfidenceRating;
      note: string;
    }
  ) => void;
}

export function EditSessionModal({
  session,
  subjects,
  sessions,
  onClose,
  onCreateCustomSubject,
  onSaveEdit,
}: EditSessionModalProps) {
  useEffect(() => {
    if (!session) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, onClose]);

  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-modal-title"
    >
      <div
        className="animate-backdrop-fade fixed inset-0 bg-slate-950/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="animate-modal-pop relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E4E6E0] dark:border-slate-700 bg-white dark:bg-[#181F1C] p-5 sm:p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#EEF0EA] dark:border-slate-800 pb-4">
          <h2
            id="edit-session-modal-title"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Edit Study Session
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <SessionForm
          key={session.id}
          subjects={subjects}
          sessions={sessions}
          editingSessionId={session.id}
          initialValues={{
            subjectId: session.subjectId,
            date: session.date,
            durationMinutes: String(session.durationMinutes),
            confidence: session.confidence,
            note: session.note,
          }}
          submitLabel="Save Changes"
          onCancel={onClose}
          onCreateCustomSubject={onCreateCustomSubject}
          onSubmitValid={(data) => onSaveEdit(session.id, data)}
        />
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="animate-backdrop-fade fixed inset-0 bg-slate-950/50"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="animate-modal-pop relative z-10 w-full max-w-md rounded-2xl border border-[#E4E6E0] dark:border-slate-700 bg-white dark:bg-[#181F1C] p-5 sm:p-6 shadow-xl">
        <h2
          id="confirm-modal-title"
          className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-150 hover:bg-[#F5F6F2] dark:hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 rounded-full px-5 text-sm font-semibold text-white transition-all duration-150 active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              destructive
                ? 'bg-rose-700 hover:bg-rose-800 focus-visible:ring-rose-700'
                : 'bg-[#2D5E4C] hover:bg-[#234B3C] focus-visible:ring-[#2D5E4C]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
