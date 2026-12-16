import type {
  ChartScope,
  HistoryFilters,
  SmartAlert,
  StreakResult,
  StudySession,
  SubjectBreakdownItem,
  SubjectCatalogItem,
  WeakestSubjectResult,
} from '../types/study';
import {
  addLocalDays,
  diffLocalDays,
  formatDisplayDate,
  formatShortDate,
  getLocalToday,
  parseCalendarDate,
} from './dateUtils';
import { validateHistoryDateRange } from './validation';

export interface DailyBreakdownPoint {
  date: string;
  shortDate: string;
  dayLetter: string;
  minutes: number;
  isToday: boolean;
}

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function getDailyBreakdown7Days(
  sessions: StudySession[],
  today: string = getLocalToday()
): DailyBreakdownPoint[] {
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    byDate.set(s.date, (byDate.get(s.date) ?? 0) + s.durationMinutes);
  }

  const points: DailyBreakdownPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = addLocalDays(today, offset);
    const parts = parseCalendarDate(date);
    const weekdayIdx = parts
      ? new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
      : 0;
    points.push({
      date,
      shortDate: formatShortDate(date),
      dayLetter: WEEKDAY_LETTERS[weekdayIdx],
      minutes: byDate.get(date) ?? 0,
      isToday: date === today,
    });
  }
  return points;
}

export function formatDuration(totalMinutes: number): string {
  const safeMins = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h 0m`;
  return `${hours}h ${mins}m`;
}

export function formatDurationVerbose(totalMinutes: number): string {
  const safeMins = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  }
  if (mins > 0 || hours === 0) {
    parts.push(`${mins} ${mins === 1 ? 'minute' : 'minutes'}`);
  }
  return parts.join(' and ');
}

export function formatHoursInput(minutes: number): string {
  const hours = minutes / 60;
  if (Number.isInteger(hours)) return String(hours);
  return String(Number(hours.toFixed(2)));
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    if (a.createdAt !== b.createdAt) {
      return b.createdAt.localeCompare(a.createdAt);
    }
    return b.id.localeCompare(a.id);
  });
}

export function getRolling7DayBounds(today: string = getLocalToday()): {
  startDate: string;
  endDate: string;
} {
  return {
    startDate: addLocalDays(today, -6),
    endDate: today,
  };
}

export function getRolling7DaySessions(
  sessions: StudySession[],
  today: string = getLocalToday()
): StudySession[] {
  const { startDate, endDate } = getRolling7DayBounds(today);
  return sessions.filter((s) => s.date >= startDate && s.date <= endDate);
}

export function getRolling7DayMinutes(
  sessions: StudySession[],
  today: string = getLocalToday()
): number {
  return getRolling7DaySessions(sessions, today).reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
}

export function getGoalProgress(
  rolling7DayMinutes: number,
  weeklyGoalMinutes: number
): {
  completedMinutes: number;
  targetMinutes: number;
  remainingMinutes: number;
  surplusMinutes: number;
  percentRaw: number;
  barWidthPercent: number;
  goalReached: boolean;
} {
  const target = Math.max(1, weeklyGoalMinutes);
  const percentRaw = Math.round((rolling7DayMinutes / target) * 100);
  const barWidthPercent = Math.min(100, percentRaw);
  const remainingMinutes = Math.max(0, target - rolling7DayMinutes);
  const surplusMinutes = Math.max(0, rolling7DayMinutes - target);

  return {
    completedMinutes: rolling7DayMinutes,
    targetMinutes: target,
    remainingMinutes,
    surplusMinutes,
    percentRaw,
    barWidthPercent,
    goalReached: rolling7DayMinutes >= target,
  };
}

export function getSubjectMap(
  subjects: SubjectCatalogItem[]
): Map<string, SubjectCatalogItem> {
  const map = new Map<string, SubjectCatalogItem>();
  for (const subj of subjects) {
    map.set(subj.id, subj);
  }
  return map;
}

export function getSubjectBreakdown(
  sessions: StudySession[],
  subjects: SubjectCatalogItem[],
  scope: ChartScope,
  today: string = getLocalToday()
): SubjectBreakdownItem[] {
  const scopedSessions =
    scope === '7d' ? getRolling7DaySessions(sessions, today) : sessions;
  if (scopedSessions.length === 0) return [];

  const subjectMap = getSubjectMap(subjects);
  const totals = new Map<
    string,
    { minutes: number; count: number; confidenceSum: number }
  >();

  let grandTotalMinutes = 0;
  for (const s of scopedSessions) {
    grandTotalMinutes += s.durationMinutes;
    const prev = totals.get(s.subjectId) ?? {
      minutes: 0,
      count: 0,
      confidenceSum: 0,
    };
    totals.set(s.subjectId, {
      minutes: prev.minutes + s.durationMinutes,
      count: prev.count + 1,
      confidenceSum: prev.confidenceSum + s.confidence,
    });
  }

  const items: SubjectBreakdownItem[] = [];
  for (const [subjectId, stats] of totals.entries()) {
    const subject = subjectMap.get(subjectId);
    const subjectName = subject?.name ?? 'Unknown Subject';
    items.push({
      subjectId,
      subjectName,
      isArchived: subject?.status === 'archived',
      totalMinutes: stats.minutes,
      sessionCount: stats.count,
      avgConfidence: stats.confidenceSum / stats.count,
      percentage:
        grandTotalMinutes > 0
          ? Math.round((stats.minutes / grandTotalMinutes) * 100)
          : 0,
    });
  }

  return items.sort((a, b) => {
    if (b.totalMinutes !== a.totalMinutes) {
      return b.totalMinutes - a.totalMinutes;
    }
    return a.subjectName.localeCompare(b.subjectName);
  });
}

export function getWeakestSubject(
  sessions: StudySession[],
  subjects: SubjectCatalogItem[]
): WeakestSubjectResult {
  if (sessions.length === 0) {
    return { status: 'empty' };
  }

  const subjectMap = getSubjectMap(subjects);
  const newestFirst = sortSessionsNewestFirst(sessions);

  const grouped = new Map<
    string,
    {
      confidenceSum: number;
      count: number;
      totalMinutes: number;
      latestConfidence: number;
    }
  >();

  for (const s of newestFirst) {
    const existing = grouped.get(s.subjectId);
    if (!existing) {
      grouped.set(s.subjectId, {
        confidenceSum: s.confidence,
        count: 1,
        totalMinutes: s.durationMinutes,
        latestConfidence: s.confidence, // First seen in newest-first order
      });
    } else {
      existing.confidenceSum += s.confidence;
      existing.count += 1;
      existing.totalMinutes += s.durationMinutes;
    }
  }

  const entries = Array.from(grouped.entries()).map(([subjectId, stats]) => {
    const subject = subjectMap.get(subjectId);
    return {
      subjectId,
      subjectName: subject?.name ?? 'Unknown Subject',
      isArchived: subject?.status === 'archived',
      avgConfidence: stats.confidenceSum / stats.count,
      sessionCount: stats.count,
      totalMinutes: stats.totalMinutes,
      latestConfidence: stats.latestConfidence,
    };
  });

  if (entries.length === 1) {
    const only = entries[0];
    return {
      status: 'single_subject',
      subjectId: only.subjectId,
      subjectName: only.subjectName,
      isArchived: only.isArchived,
      avgConfidence: only.avgConfidence,
      sessionCount: only.sessionCount,
      totalMinutes: only.totalMinutes,
    };
  }

  entries.sort((a, b) => {
    // 1. Lowest average confidence (tolerance for floating-point equality)
    const diff = a.avgConfidence - b.avgConfidence;
    if (Math.abs(diff) > 1e-9) {
      return diff;
    }
    // 2. Deterministic tie-breaker 1: lowest confidence on most recent session
    if (a.latestConfidence !== b.latestConfidence) {
      return a.latestConfidence - b.latestConfidence;
    }
    // 3. Deterministic tie-breaker 2: fewer total study minutes
    if (a.totalMinutes !== b.totalMinutes) {
      return a.totalMinutes - b.totalMinutes;
    }
    // 4. Deterministic tie-breaker 3: alphabetical order
    return a.subjectName.localeCompare(b.subjectName);
  });

  const weakest = entries[0];
  return {
    status: 'ranked',
    subjectId: weakest.subjectId,
    subjectName: weakest.subjectName,
    isArchived: weakest.isArchived,
    avgConfidence: weakest.avgConfidence,
    sessionCount: weakest.sessionCount,
    totalMinutes: weakest.totalMinutes,
    latestLowConfidence: weakest.latestConfidence,
  };
}

export function getSmartAlerts(
  sessions: StudySession[],
  subjects: SubjectCatalogItem[],
  weeklyGoalMinutes: number,
  today: string = getLocalToday()
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const rollingMinutes = getRolling7DayMinutes(sessions, today);
  const goal = getGoalProgress(rollingMinutes, weeklyGoalMinutes);

  if (sessions.length === 0) {
    alerts.push({
      id: 'alert-empty',
      type: 'empty',
      severity: 'info',
      badgeLabel: 'Getting Started',
      message: 'Alerts activate automatically once you log your first study session.',
      detail: `Your weekly goal is currently set to ${formatDurationVerbose(goal.targetMinutes)}.`,
      actionLabel: 'Log First Session',
    });
    return alerts;
  }

  const subjectMap = getSubjectMap(subjects);

  // Build per-subject statistics across all saved sessions (studied subjects only)
  const perSubject = new Map<
    string,
    { latestDate: string; confidenceSum: number; count: number }
  >();

  for (const s of sessions) {
    const prev = perSubject.get(s.subjectId);
    if (!prev) {
      perSubject.set(s.subjectId, {
        latestDate: s.date,
        confidenceSum: s.confidence,
        count: 1,
      });
    } else {
      if (s.date > prev.latestDate) {
        prev.latestDate = s.date;
      }
      prev.confidenceSum += s.confidence;
      prev.count += 1;
    }
  }

  // 1. Subject Inactivity Alerts (>= 3 local days since latest session, studied subjects only)
  const inactivityAlerts: Array<{ daysGap: number; alert: SmartAlert }> = [];
  for (const [subjectId, stats] of perSubject.entries()) {
    const subject = subjectMap.get(subjectId);
    if (!subject) continue;
    // Do not nudge archived subjects unless they are active
    if (subject.status === 'archived') continue;

    const daysGap = diffLocalDays(today, stats.latestDate);
    if (daysGap >= 3) {
      inactivityAlerts.push({
        daysGap,
        alert: {
          id: `alert-inactive-${subjectId}`,
          type: 'inactivity',
          severity: 'warning',
          badgeLabel: 'Inactivity',
          subjectId,
          message: `You haven't studied ${subject.name} for ${daysGap} days. Time to revise it!`,
          detail: `Last session logged on ${formatDisplayDate(stats.latestDate)}.`,
          actionLabel: `Log ${subject.name}`,
        },
      });
    }
  }
  inactivityAlerts
    .sort((a, b) => b.daysGap - a.daysGap || a.alert.message.localeCompare(b.alert.message))
    .forEach((item) => alerts.push(item.alert));

  // 2. Weekly Goal Progress Alert (dynamic based on rolling 7-day total)
  if (goal.goalReached) {
    const surplusText =
      goal.surplusMinutes > 0
        ? ` (+${formatDuration(goal.surplusMinutes)} ahead of target)`
        : '';
    alerts.push({
      id: 'alert-goal-met',
      type: 'goal',
      severity: 'success',
      badgeLabel: 'Goal Achieved',
      message: `Weekly goal of ${formatDurationVerbose(goal.targetMinutes)} reached${surplusText}!`,
      detail: `You logged ${formatDuration(goal.completedMinutes)} over the last 7 days.`,
    });
  } else {
    alerts.push({
      id: 'alert-goal-remaining',
      type: 'goal',
      severity: 'info',
      badgeLabel: 'Weekly Goal',
      message: `You need ${formatDurationVerbose(goal.remainingMinutes)} more to reach your weekly goal.`,
      detail: `${formatDuration(goal.completedMinutes)} of ${formatDuration(
        goal.targetMinutes
      )} completed in the last 7 days (${goal.percentRaw}%).`,
      actionLabel: 'Log Study',
    });
  }

  // 3. Low-Confidence Revision Reminders (avg confidence < 3.0)
  const lowConfAlerts: Array<{ avg: number; alert: SmartAlert }> = [];
  for (const [subjectId, stats] of perSubject.entries()) {
    const subject = subjectMap.get(subjectId);
    if (!subject || subject.status === 'archived') continue;

    const avg = stats.confidenceSum / stats.count;
    if (avg < 3) {
      lowConfAlerts.push({
        avg,
        alert: {
          id: `alert-lowconf-${subjectId}`,
          type: 'low_confidence',
          severity: 'danger',
          badgeLabel: 'Revision Needed',
          subjectId,
          message: `${subject.name} has an average confidence of ${avg.toFixed(1)}/5 — schedule a revision session.`,
          detail: `Based on ${stats.count} recorded ${
            stats.count === 1 ? 'session' : 'sessions'
          }.`,
          actionLabel: `Revise ${subject.name}`,
        },
      });
    }
  }
  lowConfAlerts
    .sort((a, b) => a.avg - b.avg || a.alert.message.localeCompare(b.alert.message))
    .forEach((item) => alerts.push(item.alert));

  return alerts;
}

export function getDailyStreak(
  sessions: StudySession[],
  today: string = getLocalToday()
): StreakResult {
  if (sessions.length === 0) {
    return {
      days: 0,
      status: 'inactive',
      label: 'Start a session today',
    };
  }

  const studyDates = new Set(sessions.map((s) => s.date));
  const yesterday = addLocalDays(today, -1);

  if (studyDates.has(today)) {
    let count = 0;
    let cursor = today;
    while (studyDates.has(cursor)) {
      count += 1;
      cursor = addLocalDays(cursor, -1);
    }
    return {
      days: count,
      status: 'active_today',
      label: 'Active · Logged today',
    };
  }

  if (studyDates.has(yesterday)) {
    let count = 0;
    let cursor = yesterday;
    while (studyDates.has(cursor)) {
      count += 1;
      cursor = addLocalDays(cursor, -1);
    }
    return {
      days: count,
      status: 'at_risk_yesterday',
      label: 'Log today to extend',
    };
  }

  return {
    days: 0,
    status: 'inactive',
    label: 'Start a session today',
  };
}

export function filterSessions(
  sessions: StudySession[],
  subjects: SubjectCatalogItem[],
  filters: HistoryFilters
): StudySession[] {
  const newestFirst = sortSessionsNewestFirst(sessions);
  const dateRangeError = validateHistoryDateRange(filters);
  if (dateRangeError) {
    return [];
  }

  const subjectMap = getSubjectMap(subjects);
  const query = filters.query.trim().toLowerCase();
  const from = filters.fromDate.trim();
  const to = filters.toDate.trim();

  return newestFirst.filter((session) => {
    if (filters.subjectId !== 'all' && session.subjectId !== filters.subjectId) {
      return false;
    }
    if (from && session.date < from) {
      return false;
    }
    if (to && session.date > to) {
      return false;
    }
    if (query) {
      const subjectName = (subjectMap.get(session.subjectId)?.name ?? '').toLowerCase();
      const note = session.note.toLowerCase();
      if (!subjectName.includes(query) && !note.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function getDaysUntilExam(
  examDate: string,
  today: string = getLocalToday()
): number {
  return diffLocalDays(examDate, today);
}

export interface WeeklyComparisonSummary {
  current7DaysMinutes: number;
  previous7DaysMinutes: number;
  deltaMinutes: number;
  deltaPercent: number | null;
  currentSessionCount: number;
  previousSessionCount: number;
  avgSessionMinutesCurrent: number;
}

export function getWeeklyComparison(
  sessions: StudySession[],
  today: string = getLocalToday()
): WeeklyComparisonSummary {
  const currentStart = addLocalDays(today, -6);
  const prevEnd = addLocalDays(today, -7);
  const prevStart = addLocalDays(today, -13);

  let current7DaysMinutes = 0;
  let currentSessionCount = 0;
  let previous7DaysMinutes = 0;
  let previousSessionCount = 0;

  for (const s of sessions) {
    if (s.date >= currentStart && s.date <= today) {
      current7DaysMinutes += s.durationMinutes;
      currentSessionCount += 1;
    } else if (s.date >= prevStart && s.date <= prevEnd) {
      previous7DaysMinutes += s.durationMinutes;
      previousSessionCount += 1;
    }
  }

  const deltaMinutes = current7DaysMinutes - previous7DaysMinutes;
  const deltaPercent =
    previous7DaysMinutes > 0
      ? Math.round((deltaMinutes / previous7DaysMinutes) * 100)
      : null;

  return {
    current7DaysMinutes,
    previous7DaysMinutes,
    deltaMinutes,
    deltaPercent,
    currentSessionCount,
    previousSessionCount,
    avgSessionMinutesCurrent:
      currentSessionCount > 0
        ? Math.round(current7DaysMinutes / currentSessionCount)
        : 0,
  };
}

export interface ConfidenceTrendPoint {
  date: string;
  shortDate: string;
  avgConfidence: number;
  sessionCount: number;
  totalMinutes: number;
}

export function getConfidenceTrendPoints(
  sessions: StudySession[],
  scope: ChartScope,
  today: string = getLocalToday()
): ConfidenceTrendPoint[] {
  const scoped =
    scope === '7d' ? getRolling7DaySessions(sessions, today) : sessions;
  if (scoped.length === 0) return [];

  const byDate = new Map<
    string,
    { confidenceSum: number; count: number; totalMinutes: number }
  >();
  for (const s of scoped) {
    const prev = byDate.get(s.date) ?? {
      confidenceSum: 0,
      count: 0,
      totalMinutes: 0,
    };
    byDate.set(s.date, {
      confidenceSum: prev.confidenceSum + s.confidence,
      count: prev.count + 1,
      totalMinutes: prev.totalMinutes + s.durationMinutes,
    });
  }

  return Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, stats]) => ({
      date,
      shortDate: formatShortDate(date),
      avgConfidence: Number((stats.confidenceSum / stats.count).toFixed(2)),
      sessionCount: stats.count,
      totalMinutes: stats.totalMinutes,
    }));
}

