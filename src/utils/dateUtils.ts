const MS_PER_DAY = 86_400_000;
const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface CalendarDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatCalendarParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function getLocalToday(now: Date = new Date()): string {
  return formatCalendarParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parseCalendarDate(dateStr: string): CalendarDateParts | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = DATE_REGEX.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1900 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  // Validate exact calendar rollover (handles leap years and 30/31-day months)
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidCalendarDate(dateStr: string): boolean {
  return parseCalendarDate(dateStr) !== null;
}

/**
 * Converts a validated local YYYY-MM-DD date into an integer UTC-epoch day index.
 * Using integer calendar components avoids timezone and DST off-by-one errors.
 */
export function toEpochDay(dateStr: string): number {
  const parts = parseCalendarDate(dateStr);
  if (!parts) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY);
}

export function addLocalDays(dateStr: string, deltaDays: number): string {
  const epochDay = toEpochDay(dateStr);
  const target = new Date((epochDay + deltaDays) * MS_PER_DAY);
  return formatCalendarParts(
    target.getUTCFullYear(),
    target.getUTCMonth() + 1,
    target.getUTCDate()
  );
}

export function diffLocalDays(laterDateStr: string, earlierDateStr: string): number {
  return toEpochDay(laterDateStr) - toEpochDay(earlierDateStr);
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatShortDate(dateStr: string): string {
  const parts = parseCalendarDate(dateStr);
  if (!parts) return dateStr;
  return `${SHORT_MONTHS[parts.month - 1]} ${parts.day}`;
}

export function formatDisplayDate(dateStr: string): string {
  const parts = parseCalendarDate(dateStr);
  if (!parts) return dateStr;
  return `${SHORT_MONTHS[parts.month - 1]} ${parts.day}, ${parts.year}`;
}

export function formatDateRangeLabel(startDate: string, endDate: string): string {
  const startParts = parseCalendarDate(startDate);
  const endParts = parseCalendarDate(endDate);
  if (!startParts || !endParts) return `${startDate} – ${endDate}`;
  if (startParts.year === endParts.year) {
    return `${SHORT_MONTHS[startParts.month - 1]} ${startParts.day} – ${
      SHORT_MONTHS[endParts.month - 1]
    } ${endParts.day}, ${endParts.year}`;
  }
  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
}
