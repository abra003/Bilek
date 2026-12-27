import type { Watch, WristLog } from '../types';
import { computeStreaks } from './date';

export type MilestoneId =
  | 'firstLog'
  | 'streak7'
  | 'streak30'
  | 'active30'
  | 'collector5'
  | 'fullRotation';

export interface MilestoneItem {
  id: MilestoneId;
  unlocked: boolean;
  progressText: string;
}

export function computeMilestones(
  watches: Watch[],
  logs: WristLog[]
): MilestoneItem[] {
  const validIds = new Set(watches.map((w) => w.id));
  const validLogs = logs.filter((l) => validIds.has(l.watch_id));

  const uniqueDates = [...new Set(validLogs.map((l) => l.logged_date))];
  const streakDates = [
    ...new Set(
      validLogs.filter((l) => !l.is_backdated).map((l) => l.logged_date)
    ),
  ];
  const { longestStreak } = computeStreaks(streakDates);

  const wornWatchIds = new Set(validLogs.map((l) => l.watch_id));
  const wornOwnedCount = watches.filter((w) => wornWatchIds.has(w.id)).length;
  const watchCount = watches.length;

  return [
    {
      id: 'firstLog',
      unlocked: validLogs.length >= 1,
      progressText: `${Math.min(validLogs.length, 1)}/1`,
    },
    {
      id: 'streak7',
      unlocked: longestStreak >= 7,
      progressText: `${Math.min(longestStreak, 7)}/7`,
    },
    {
      id: 'streak30',
      unlocked: longestStreak >= 30,
      progressText: `${Math.min(longestStreak, 30)}/30`,
    },
    {
      id: 'active30',
      unlocked: uniqueDates.length >= 30,
      progressText: `${Math.min(uniqueDates.length, 30)}/30`,
    },
    {
      id: 'collector5',
      unlocked: watchCount >= 5,
      progressText: `${Math.min(watchCount, 5)}/5`,
    },
    {
      id: 'fullRotation',
      unlocked: watchCount >= 2 && wornOwnedCount === watchCount,
      progressText:
        watchCount > 0 ? `${wornOwnedCount}/${watchCount}` : '0/0',
    },
  ];
}
