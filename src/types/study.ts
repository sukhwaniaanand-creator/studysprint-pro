export type SubjectType = 'predefined' | 'custom';
export type SubjectStatus = 'active' | 'archived';

export interface SubjectCatalogItem {
  id: string;
  name: string;
  normalizedKey: string;
  type: SubjectType;
  status: SubjectStatus;
  createdAt: string;
}

export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // Local calendar YYYY-MM-DD
  subjectId: string;
  durationMinutes: number; // Integer 1..1440
  confidence: ConfidenceRating;
  note: string; // Trimmed 0..140 chars
  isSample: boolean;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface ExamItem {
  id: string;
  title: string;
  subjectId: string;
  examDate: string; // Local calendar YYYY-MM-DD
  isSample: boolean;
  createdAt: string;
}

export type ThemeMode = 'light' | 'dark';
export type AvatarStyleId = 'scholar' | 'botanist' | 'coder' | 'artist';

export interface UserProfilePrefs {
  displayName: string;
  avatarId: AvatarStyleId;
  themeMode: ThemeMode;
}

export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  subjectId: string | null; // Optional stable subject ID
  dueDate: string | null; // Optional local calendar YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type TodoFilterStatus = 'all' | 'pending' | 'completed';

export interface TodoFilters {
  status: TodoFilterStatus;
  subjectId: string; // 'all' | 'none' | subjectId
  query: string;
}

export interface StudyTimerState {
  targetMinutes: number;
  selectedSubjectId: string;
  accumulatedMs: number;
  runStartedAtMs: number | null;
  savedAtMs: number;
}

export interface StoragePayloadV1 {
  schemaVersion: 1;
  weeklyGoalMinutes: number;
  subjects: SubjectCatalogItem[];
  sessions: StudySession[];
  exams: ExamItem[];
  todos?: TodoItem[];
  profile?: UserProfilePrefs;
  updatedAt: string;
}

export interface StorageLoadResult {
  payload: StoragePayloadV1;
  recoveredFromCorruption: boolean;
  droppedSessionCount: number;
  droppedExamCount: number;
  storageAvailable: boolean;
  errorMessage: string | null;
}

export interface StorageWriteResult {
  ok: boolean;
  errorMessage: string | null;
}

export type NavTab =
  | 'dashboard'
  | 'analytics'
  | 'add-session'
  | 'history'
  | 'timer'
  | 'todos'
  | 'exams'
  | 'settings';

export type ChartScope = '7d' | 'all';

export interface SessionFormInput {
  subjectId: string;
  date: string;
  durationMinutes: string;
  confidence: number | null;
  note: string;
}

export interface SessionValidationResult {
  valid: boolean;
  errors: {
    subjectId?: string;
    date?: string;
    durationMinutes?: string;
    confidence?: string;
    note?: string;
    general?: string;
  };
  parsedDuration?: number;
  parsedConfidence?: ConfidenceRating;
}

export interface SubjectBreakdownItem {
  subjectId: string;
  subjectName: string;
  isArchived: boolean;
  totalMinutes: number;
  sessionCount: number;
  avgConfidence: number;
  percentage: number;
}

export type WeakestSubjectResult =
  | { status: 'empty' }
  | {
      status: 'single_subject';
      subjectId: string;
      subjectName: string;
      isArchived: boolean;
      avgConfidence: number;
      sessionCount: number;
      totalMinutes: number;
    }
  | {
      status: 'ranked';
      subjectId: string;
      subjectName: string;
      isArchived: boolean;
      avgConfidence: number;
      sessionCount: number;
      totalMinutes: number;
      latestLowConfidence: number;
    };

export type SmartAlertType = 'inactivity' | 'goal' | 'low_confidence' | 'empty';
export type SmartAlertSeverity = 'warning' | 'info' | 'success' | 'danger';

export interface SmartAlert {
  id: string;
  type: SmartAlertType;
  severity: SmartAlertSeverity;
  badgeLabel: string;
  message: string;
  detail?: string;
  subjectId?: string;
  actionLabel?: string;
}

export interface StreakResult {
  days: number;
  status: 'active_today' | 'at_risk_yesterday' | 'inactive';
  label: string;
}

export interface HistoryFilters {
  query: string;
  subjectId: string; // 'all' or subjectId
  fromDate: string;
  toDate: string;
}
