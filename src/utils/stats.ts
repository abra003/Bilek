import type {
  ColorBreakdownItem,
  HeatmapDay,
  StyleBreakdownItem,
  StyleTag,
  SupportedLanguage,
  Watch,
  WatchCountItem,
  WrappedFilter,
  WrappedStats,
  WristLog,
} from '../types';
import {
  addDays,
  computeStreaks,
  getFilterStartDate,
  getPeriodLabel,
  getTargetWeeklyRange,
  toLocalDateString,
} from './date';

export function filterLogsByPeriod(
  logs: WristLog[],
  filter: WrappedFilter,
  now: Date = new Date()
): WristLog[] {
  if (filter === 'week') {
    const { startStr, endStr } = getTargetWeeklyRange(now);
    return logs.filter(
      (log) => log.logged_date >= startStr && log.logged_date <= endStr
    );
  }
  if (filter === 'prev_year') {
    const prevYear = now.getFullYear() - 1;
    const startStr = `${prevYear}-01-01`;
    const endStr = `${prevYear}-12-31`;
    return logs.filter(
      (log) => log.logged_date >= startStr && log.logged_date <= endStr
    );
  }
  const startDate = getFilterStartDate(filter, now);
  if (!startDate) return logs;
  return logs.filter((log) => log.logged_date >= startDate);
}

export function buildWatchCounts(
  watches: Watch[],
  logs: WristLog[]
): WatchCountItem[] {
  const counts = new Map<string, number>();
  for (const watch of watches) {
    counts.set(watch.id, 0);
  }
  for (const log of logs) {
    if (counts.has(log.watch_id)) {
      counts.set(log.watch_id, (counts.get(log.watch_id) ?? 0) + 1);
    }
  }

  const total = logs.filter((l) => counts.has(l.watch_id)).length;
  return watches
    .map((watch) => {
      const count = counts.get(watch.id) ?? 0;
      return {
        watch,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.watch.name.localeCompare(b.watch.name);
    });
}

export function computeTopThree(counts: WatchCountItem[]): WatchCountItem[] {
  return counts.filter((item) => item.count > 0).slice(0, 3);
}

export function computeBoxKeeper(
  counts: WatchCountItem[]
): WatchCountItem | null {
  if (counts.length < 2) return null;

  const sortedAsc = [...counts].sort((a, b) => {
    if (a.count !== b.count) return a.count - b.count;
    return a.watch.created_at.localeCompare(b.watch.created_at);
  });

  const minCount = sortedAsc[0].count;
  const maxCount = sortedAsc[sortedAsc.length - 1].count;

  // Tüm saatler eşit sayıda takılmışsa (ör. hepsi 0x veya hepsi 3x) Kutu Bekçisi gösterme
  if (minCount === maxCount) return null;

  return sortedAsc[0];
}

export function computeHeatmapDays(
  watches: Watch[],
  logs: WristLog[],
  totalDays: number = 84,
  now: Date = new Date()
): HeatmapDay[] {
  const watchMap = new Map(watches.map((w) => [w.id, w]));
  const byDate = new Map<string, WristLog[]>();

  for (const log of logs) {
    const existing = byDate.get(log.logged_date) ?? [];
    existing.push(log);
    byDate.set(log.logged_date, existing);
  }

  const days: HeatmapDay[] = [];
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const dateStr = toLocalDateString(addDays(now, -offset));
    const dayLogs = byDate.get(dateStr) ?? [];
    const primaryWatch = dayLogs[0]
      ? watchMap.get(dayLogs[0].watch_id)
      : undefined;

    days.push({
      date: dateStr,
      count: dayLogs.length,
      primaryColor: primaryWatch?.dial_color ?? null,
    });
  }

  return days;
}

export function computeStyleBreakdown(
  watches: Watch[],
  logs: WristLog[]
): StyleBreakdownItem[] {
  const watchMap = new Map(watches.map((w) => [w.id, w]));
  const counts = new Map<StyleTag, number>();
  let total = 0;

  for (const log of logs) {
    const watch = watchMap.get(log.watch_id);
    if (!watch) continue;
    counts.set(watch.style_tag, (counts.get(watch.style_tag) ?? 0) + 1);
    total += 1;
  }

  return [...counts.entries()]
    .map(([style, count]) => ({
      style,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export function computeColorBreakdown(
  watches: Watch[],
  logs: WristLog[]
): ColorBreakdownItem[] {
  const watchMap = new Map(watches.map((w) => [w.id, w]));
  const counts = new Map<string, number>();
  let total = 0;

  for (const log of logs) {
    const watch = watchMap.get(log.watch_id);
    if (!watch || !watch.dial_color) continue;
    const hex = watch.dial_color.toUpperCase();
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
    total += 1;
  }

  return [...counts.entries()]
    .map(([hex, count]) => ({
      hex,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export function computeWrappedStats(
  watches: Watch[],
  allLogs: WristLog[],
  filter: WrappedFilter,
  language: SupportedLanguage,
  now: Date = new Date()
): WrappedStats {
  const scopedLogs = filterLogsByPeriod(allLogs, filter, now);
  const validWatchIds = new Set(watches.map((w) => w.id));
  const validLogs = scopedLogs.filter((l) => validWatchIds.has(l.watch_id));
  const uniqueDates = [...new Set(validLogs.map((l) => l.logged_date))];
  const streakDates = [
    ...new Set(
      validLogs.filter((l) => !l.is_backdated).map((l) => l.logged_date)
    ),
  ];

  const counts = buildWatchCounts(watches, validLogs);
  const topThree = computeTopThree(counts);
  const topWatch = topThree[0] ?? null;
  const boxKeeper = computeBoxKeeper(counts);
  const { longestStreak, currentStreak } = computeStreaks(
    streakDates,
    toLocalDateString(now)
  );

  return {
    periodLabel: getPeriodLabel(filter, language, now),
    totalLogs: validLogs.length,
    totalUniqueDays: uniqueDates.length,
    totalWatches: watches.length,
    topWatch,
    boxKeeper,
    longestStreak,
    currentStreak,
    topStyles: computeStyleBreakdown(watches, validLogs).slice(0, 4),
    topColors: computeColorBreakdown(watches, validLogs).slice(0, 4),
    topThree,
  };
}
