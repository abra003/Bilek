import type { StatsFilter, SupportedLanguage, WrappedFilter } from '../types';

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * Yerel saat dilimine göre YYYY-MM-DD formatında tarih döndürür.
 * (UTC kaymasını önlemek için toISOString kullanılmaz.)
 */
export function toLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function formatLongDate(
  date: Date,
  language: SupportedLanguage
): string {
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatMonthYear(
  date: Date,
  language: SupportedLanguage
): string {
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export interface WeeklyDateRange {
  start: Date;
  end: Date;
  startStr: string;
  endStr: string;
}

export function getTargetWeeklyRange(
  now: Date = new Date()
): WeeklyDateRange {
  const day = now.getDay();
  // Pazar günü bu haftanın (Pzt-Paz) özetini; Pzt-Cmt arası ise tamamlanan son haftanın (geçen Pzt-Paz) özetini alır
  const end = day === 0 ? now : addDays(now, -day);
  const start = addDays(end, -6);
  return {
    start,
    end,
    startStr: toLocalDateString(start),
    endStr: toLocalDateString(end),
  };
}

export function formatWeekRangeLabel(
  start: Date,
  end: Date,
  language: SupportedLanguage
): string {
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();

  if (sameMonth) {
    const monthYear = new Intl.DateTimeFormat(locale, {
      month: 'short',
      year: 'numeric',
    }).format(end);
    if (language === 'tr') {
      return `${start.getDate()}–${end.getDate()} ${monthYear}`;
    }
    const monthOnly = new Intl.DateTimeFormat(locale, {
      month: 'short',
    }).format(end);
    return `${monthOnly} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
  }

  const startPart = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  }).format(start);
  const endPart = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(end);
  return `${startPart} – ${endPart}`;
}

export function getPeriodLabel(
  filter: WrappedFilter,
  language: SupportedLanguage,
  now: Date = new Date()
): string {
  if (filter === 'week') {
    const { start, end } = getTargetWeeklyRange(now);
    return formatWeekRangeLabel(start, end, language);
  }
  if (filter === 'month') {
    return formatMonthYear(now, language);
  }
  if (filter === 'prev_year') {
    return String(now.getFullYear() - 1);
  }
  if (filter === 'year') {
    return String(now.getFullYear());
  }
  return language === 'tr' ? 'Tüm Zamanlar' : 'All Time';
}

export function getFilterStartDate(
  filter: WrappedFilter,
  now: Date = new Date()
): string | null {
  if (filter === 'week') {
    return getTargetWeeklyRange(now).startStr;
  }
  if (filter === 'month') {
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-01`;
  }
  if (filter === 'prev_year') {
    return `${now.getFullYear() - 1}-01-01`;
  }
  if (filter === 'year') {
    return `${now.getFullYear()}-01-01`;
  }
  return null;
}

export interface StreakResult {
  longestStreak: number;
  currentStreak: number;
}

export function computeStreaks(
  uniqueDates: string[],
  todayStr: string = toLocalDateString()
): StreakResult {
  if (uniqueDates.length === 0) {
    return { longestStreak: 0, currentStreak: 0 };
  }

  const sorted = [...new Set(uniqueDates)].sort();
  let longest = 1;
  let running = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = parseLocalDate(sorted[i - 1]);
    const curr = parseLocalDate(sorted[i]);
    const diffMs = curr.getTime() - prev.getTime();
    const diffDays = Math.round(diffMs / 86_400_000);

    if (diffDays === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  const dateSet = new Set(sorted);
  const yesterdayStr = toLocalDateString(addDays(parseLocalDate(todayStr), -1));
  let anchor = dateSet.has(todayStr)
    ? todayStr
    : dateSet.has(yesterdayStr)
      ? yesterdayStr
      : null;

  let current = 0;
  if (anchor) {
    let cursor = parseLocalDate(anchor);
    while (dateSet.has(toLocalDateString(cursor))) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return { longestStreak: longest, currentStreak: current };
}
