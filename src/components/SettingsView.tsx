import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Download,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AvatarStyleId,
  ExamItem,
  StoragePayloadV1,
  StudySession,
  SubjectCatalogItem,
  UserProfilePrefs,
} from '../types/study';
import { getLocalToday } from '../utils/dateUtils';
import { formatDuration, formatHoursInput } from '../utils/analytics';
import {
  validateImportedBackup,
  validateWeeklyGoalHours,
} from '../utils/validation';
import { StudentAvatar } from './Illustrations';

interface SettingsViewProps {
  payload: StoragePayloadV1;
  sessions: StudySession[];
  exams: ExamItem[];
  subjects: SubjectCatalogItem[];
  profile: UserProfilePrefs;
  hasSampleData: boolean;
  onUpdateProfile: (patch: Partial<UserProfilePrefs>) => void;
  onUpdateWeeklyGoal: (minutes: number) => void;
  onCreateCustomSubject: (
    name: string
  ) => { ok: true; subject: SubjectCatalogItem } | { ok: false; error: string };
  onRenameSubject: (
    subjectId: string,
    newName: string
  ) => { ok: true } | { ok: false; error: string };
  onToggleArchiveSubject: (subjectId: string) => void;
  onDeleteCustomSubject: (
    subjectId: string
  ) => { ok: true } | { ok: false; error: string };
  onLoadSampleData: () => void;
  onRemoveSampleData: () => void;
  onRequestImportBackup: (validatedPayload: StoragePayloadV1) => void;
}

const AVATAR_OPTIONS: Array<{ id: AvatarStyleId; label: string }> = [
  { id: 'scholar', label: 'Scholar' },
  { id: 'botanist', label: 'Botanist' },
  { id: 'coder', label: 'Coder' },
  { id: 'artist', label: 'Artist' },
];

export function SettingsView({
  payload,
  sessions,
  exams,
  subjects,
  profile,
  hasSampleData,
  onUpdateProfile,
  onUpdateWeeklyGoal,
  onCreateCustomSubject,
  onRenameSubject,
  onToggleArchiveSubject,
  onDeleteCustomSubject,
  onLoadSampleData,
  onRemoveSampleData,
  onRequestImportBackup,
}: SettingsViewProps) {
  // Profile & Appearance state
  const [displayNameInput, setDisplayNameInput] = useState(profile.displayName);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  useEffect(() => {
    setDisplayNameInput(profile.displayName);
  }, [profile.displayName]);

  // Weekly Goal state
  const [goalHoursInput, setGoalHoursInput] = useState<string>(
    formatHoursInput(payload.weeklyGoalMinutes)
  );
  useEffect(() => {
    setGoalHoursInput(formatHoursInput(payload.weeklyGoalMinutes));
  }, [payload.weeklyGoalMinutes]);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalSavedMsg, setGoalSavedMsg] = useState<string | null>(null);

  // Subject Catalogue state
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectError, setNewSubjectError] = useState<string | null>(null);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [subjectNotice, setSubjectNotice] = useState<string | null>(null);

  // Backup Import/Export state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);

  const sessionCountBySubject = new Map<string, number>();
  for (const s of sessions) {
    sessionCountBySubject.set(
      s.subjectId,
      (sessionCountBySubject.get(s.subjectId) ?? 0) + 1
    );
  }
  const examCountBySubject = new Map<string, number>();
  for (const e of exams) {
    examCountBySubject.set(
      e.subjectId,
      (examCountBySubject.get(e.subjectId) ?? 0) + 1
    );
  }

  const handleSaveProfileName = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = displayNameInput.trim().replace(/\s+/g, ' ').slice(0, 36);
    onUpdateProfile({ displayName: cleaned });
    setProfileSavedMsg(
      cleaned
        ? `Greeting updated to "${cleaned}" (saved locally in this browser).`
        : 'Greeting reset to "Student" (saved locally).'
    );
  };

  const handleSaveGoal = (e: FormEvent) => {
    e.preventDefault();
    const res = validateWeeklyGoalHours(goalHoursInput);
    if (!res.valid || !res.minutes) {
      setGoalError(res.error ?? 'Invalid weekly goal.');
      setGoalSavedMsg(null);
      return;
    }
    onUpdateWeeklyGoal(res.minutes);
    setGoalError(null);
    setGoalSavedMsg(`Weekly goal updated to ${formatDuration(res.minutes)}.`);
  };

  const handleAddSubject = (e: FormEvent) => {
    e.preventDefault();
    const res = onCreateCustomSubject(newSubjectName);
    if (!res.ok) {
      setNewSubjectError(res.error);
      return;
    }
    setNewSubjectName('');
    setNewSubjectError(null);
    setSubjectNotice(`Added "${res.subject.name}" to your subject catalogue.`);
  };

  const handleConfirmRename = (subjectId: string) => {
    const res = onRenameSubject(subjectId, editingSubjectName);
    if (!res.ok) {
      setRenameError(res.error);
      return;
    }
    setEditingSubjectId(null);
    setEditingSubjectName('');
    setRenameError(null);
    setSubjectNotice('Subject renamed across all historical sessions and charts.');
  };

  const handleExportJson = () => {
    setBackupError(null);
    try {
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `studysprint-pro-backup-${getLocalToday()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupSuccess('Exported JSON backup file.');
    } catch {
      setBackupError('Failed to generate JSON backup download.');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    setBackupSuccess(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateImportedBackup(parsed, getLocalToday());
      if (!result.valid) {
        setBackupError(result.error);
        return;
      }
      onRequestImportBackup(result.payload);
    } catch {
      setBackupError(
        'Could not parse the selected file as valid JSON. Existing records were not modified.'
      );
    }
  };

  const activeSubjects = subjects.filter((s) => s.status === 'active');
  const archivedSubjects = subjects.filter((s) => s.status === 'archived');

  return (
    <div className="space-y-6">
      {/* 1. Appearance & Personalisation */}
      <section
        aria-labelledby="settings-personalisation-heading"
        className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
      >
        <div className="border-b border-[#EEF0EA] dark:border-slate-800 pb-4">
          <h2
            id="settings-personalisation-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Appearance &amp; Personalisation
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Customise your local workspace greeting, student avatar illustration, and light/dark theme. Preferences stay saved in this browser only.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Display Name & Theme */}
          <div className="lg:col-span-6 space-y-5">
            <form onSubmit={handleSaveProfileName} className="space-y-2">
              <label
                htmlFor="settings-display-name"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Display name <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  id="settings-display-name"
                  type="text"
                  maxLength={36}
                  value={displayNameInput}
                  onChange={(e) => {
                    setDisplayNameInput(e.target.value);
                    if (profileSavedMsg) setProfileSavedMsg(null);
                  }}
                  placeholder="e.g., Alex Rivera"
                  className="flex-1 min-w-[180px] rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                />
                <button
                  type="submit"
                  className="h-10 rounded-full bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#234B3C] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                >
                  Save Name
                </button>
              </div>
              {profileSavedMsg && (
                <p className="flex items-center gap-1.5 text-xs text-[#2D5E4C] dark:text-[#8BF5CA]" role="status">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{profileSavedMsg}</span>
                </p>
              )}
            </form>

            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Theme Mode
              </span>
              <div
                role="group"
                aria-label="Theme mode preference"
                className="mt-2 inline-flex rounded-full bg-[#F2F3EE] dark:bg-slate-800 p-1"
              >
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ themeMode: 'light' })}
                  aria-pressed={profile.themeMode === 'light'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    profile.themeMode === 'light'
                      ? 'bg-[#2D5E4C] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ themeMode: 'dark' })}
                  aria-pressed={profile.themeMode === 'dark'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    profile.themeMode === 'dark'
                      ? 'bg-[#2D5E4C] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </div>

          {/* Illustrated Avatar Picker */}
          <div className="lg:col-span-6">
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Illustrated Student Avatar
            </span>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Choose an avatar style for your top-bar profile badge.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {AVATAR_OPTIONS.map((av) => {
                const selected = profile.avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      onUpdateProfile({ avatarId: av.id });
                      setProfileSavedMsg(`Avatar updated to ${av.label}.`);
                    }}
                    aria-pressed={selected}
                    className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-[#2D5E4C] bg-[#E6EFEA] text-[#1D4033] dark:border-[#5CE0A8] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                        : 'border-[#E4E6E0] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] text-slate-700 dark:text-slate-300 hover:bg-[#F2F3EE] dark:hover:bg-slate-800'
                    }`}
                  >
                    <StudentAvatar avatarId={av.id} sizeClass="h-12 w-12" />
                    <span>{av.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Weekly Study Goal */}
      <section
        aria-labelledby="settings-goal-heading"
        className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
      >
        <div>
          <h2
            id="settings-goal-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Weekly Study Goal
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Set your rolling 7-day study target in hours. Changes update the dashboard progress and alerts immediately.
          </p>
        </div>

        <form onSubmit={handleSaveGoal} noValidate className="mt-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="settings-goal-hours"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Target hours per week
              </label>
              <input
                id="settings-goal-hours"
                type="number"
                step="0.25"
                min="0.25"
                max="168"
                value={goalHoursInput}
                onChange={(e) => {
                  setGoalHoursInput(e.target.value);
                  setGoalError(null);
                  setGoalSavedMsg(null);
                }}
                className="mt-1.5 w-36 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3 py-2 tabular-nums text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
              {[5, 10, 15, 20].map((hrs) => {
                const isSelected = Number(goalHoursInput) === hrs;
                return (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => {
                      setGoalHoursInput(String(hrs));
                      setGoalError(null);
                      setGoalSavedMsg(null);
                    }}
                    className={`h-9 rounded-full border px-3.5 tabular-nums text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[#2D5E4C] bg-[#E6EFEA] text-[#1D4033] dark:border-[#5CE0A8] dark:bg-[#2D5E4C]/35 dark:text-[#8BF5CA]'
                        : 'border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] text-slate-700 dark:text-slate-300 hover:bg-[#F5F6F2] dark:hover:bg-slate-800'
                    }`}
                  >
                    {hrs}h
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              className="h-10 rounded-full bg-[#2D5E4C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#234B3C] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            >
              Save Goal
            </button>
          </div>

          {goalError && (
            <p className="flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{goalError}</span>
            </p>
          )}
          {goalSavedMsg && (
            <p className="flex items-center gap-1.5 text-xs text-[#2D5E4C] dark:text-[#8BF5CA]" role="status">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{goalSavedMsg}</span>
            </p>
          )}
        </form>
      </section>

      {/* 3. Subject Catalogue Management (Section 11.A) */}
      <section
        aria-labelledby="settings-subjects-heading"
        className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
      >
        <div className="border-b border-[#EEF0EA] dark:border-slate-800 pb-4">
          <h2
            id="settings-subjects-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Subject Catalogue
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Subjects use stable internal IDs. Renaming updates all historical sessions and charts; archiving hides subjects from new sessions without deleting history.
          </p>
        </div>

        {/* Add Custom Subject */}
        <form onSubmit={handleAddSubject} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label
              htmlFor="settings-new-subject"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Add custom subject
            </label>
            <input
              id="settings-new-subject"
              type="text"
              maxLength={40}
              value={newSubjectName}
              onChange={(e) => {
                setNewSubjectName(e.target.value);
                if (newSubjectError) setNewSubjectError(null);
              }}
              placeholder="e.g., Economics, French, Statistics"
              className="mt-1.5 block w-full rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-[#F8F9F6] dark:bg-[#141A17] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#181F1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-slate-900 dark:bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-[#234B3C] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Subject</span>
          </button>
        </form>

        {newSubjectError && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{newSubjectError}</span>
          </p>
        )}
        {subjectNotice && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-[#2D5E4C] dark:text-[#8BF5CA]" role="status">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{subjectNotice}</span>
          </p>
        )}

        {/* Active Subjects List */}
        <div className="mt-6">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Active Subjects ({activeSubjects.length})
          </h3>
          <ul className="mt-2 divide-y divide-[#EEF0EA] dark:divide-slate-800 border-t border-[#E4E6E0] dark:border-slate-800">
            {activeSubjects.map((subj) => {
              const sessCount = sessionCountBySubject.get(subj.id) ?? 0;
              const examCount = examCountBySubject.get(subj.id) ?? 0;
              const canDelete =
                subj.type === 'custom' && sessCount === 0 && examCount === 0;
              const isEditing = editingSubjectId === subj.id;

              return (
                <li
                  key={subj.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            htmlFor={`rename-subject-${subj.id}`}
                            className="sr-only"
                          >
                            Rename {subj.name}
                          </label>
                          <input
                            id={`rename-subject-${subj.id}`}
                            type="text"
                            maxLength={40}
                            value={editingSubjectName}
                            onChange={(e) => {
                              setEditingSubjectName(e.target.value);
                              if (renameError) setRenameError(null);
                            }}
                            className="w-56 rounded-xl border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5E4C]"
                          />
                          <button
                            type="button"
                            onClick={() => handleConfirmRename(subj.id)}
                            className="h-8 rounded-full bg-[#2D5E4C] px-3.5 text-xs font-semibold text-white hover:bg-[#234B3C]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSubjectId(null);
                              setRenameError(null);
                            }}
                            className="h-8 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#F5F6F2] dark:hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                        {renameError && (
                          <p className="text-xs text-rose-700 dark:text-rose-400" role="alert">
                            {renameError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {subj.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {subj.type === 'predefined' ? 'Predefined' : 'Custom'} ·{' '}
                          {sessCount} {sessCount === 1 ? 'session' : 'sessions'}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubjectId(subj.id);
                          setEditingSubjectName(subj.name);
                          setRenameError(null);
                        }}
                        aria-label={`Rename subject ${subj.name}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Rename</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onToggleArchiveSubject(subj.id);
                          setSubjectNotice(
                            `Archived "${subj.name}". Historical sessions remain intact.`
                          );
                        }}
                        aria-label={`Archive subject ${subj.name}`}
                        disabled={activeSubjects.length <= 1}
                        title={
                          activeSubjects.length <= 1
                            ? 'At least one active subject must remain'
                            : 'Archive subject'
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 whitespace-nowrap"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>Archive</span>
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onDeleteCustomSubject(subj.id);
                            if (res.ok) {
                              setSubjectNotice(`Deleted unused custom subject "${subj.name}".`);
                            }
                          }}
                          aria-label={`Delete custom subject ${subj.name}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-rose-700 dark:text-rose-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Archived Subjects List */}
        {archivedSubjects.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Archived Subjects ({archivedSubjects.length})
            </h3>
            <ul className="mt-2 divide-y divide-[#EEF0EA] dark:divide-slate-800 border-t border-[#E4E6E0] dark:border-slate-800">
              {archivedSubjects.map((subj) => {
                const sessCount = sessionCountBySubject.get(subj.id) ?? 0;
                return (
                  <li
                    key={subj.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {subj.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Archived · {sessCount} historical{' '}
                        {sessCount === 1 ? 'session' : 'sessions'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleArchiveSubject(subj.id);
                        setSubjectNotice(`Restored "${subj.name}" to active subjects.`);
                      }}
                      aria-label={`Restore subject ${subj.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-3 text-xs font-semibold text-[#2D5E4C] dark:text-[#8BF5CA] transition-colors hover:bg-[#E6EFEA] dark:hover:bg-[#2D5E4C]/35 whitespace-nowrap"
                    >
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      <span>Restore</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* 4. Sample Data & JSON Backup / Recovery (Section 11.B) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="settings-sample-heading"
          className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <h2
            id="settings-sample-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Demonstration Data
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Load a realistic 7-day sample week tagged separately as demo records. Removing sample data never deletes your own study sessions or custom subjects.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="h-10 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {hasSampleData ? 'Reload Sample Week' : 'Load Sample Week'}
            </button>
            {hasSampleData && (
              <button
                type="button"
                onClick={onRemoveSampleData}
                className="h-10 rounded-full border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-5 text-sm font-semibold text-rose-800 dark:text-rose-300 transition-colors hover:bg-rose-100 dark:hover:bg-rose-900/50 whitespace-nowrap"
              >
                Remove Sample Data
              </button>
            )}
          </div>
        </section>

        <section
          aria-labelledby="settings-backup-heading"
          className="rounded-2xl border border-[#E4E6E0] dark:border-slate-800 bg-white dark:bg-[#181F1C] p-5 sm:p-6"
        >
          <h2
            id="settings-backup-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Data Backup &amp; Recovery
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Export all subjects, study sessions, to-do tasks, weekly goals, profile preferences, and exams as a JSON file, or restore from a previous backup. Invalid files are rejected before changing any existing data.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-900 dark:bg-[#2D5E4C] px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-[#234B3C] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Export JSON Backup</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#DCE0D8] dark:border-slate-700 bg-white dark:bg-[#141A17] px-5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#F5F6F2] dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>Import JSON Backup</span>
            </button>
          </div>

          {backupError && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-rose-700 dark:text-rose-400" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{backupError}</span>
            </p>
          )}
          {backupSuccess && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#2D5E4C] dark:text-[#8BF5CA]" role="status">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{backupSuccess}</span>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
