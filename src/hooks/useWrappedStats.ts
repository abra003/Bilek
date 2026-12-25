import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SupportedLanguage, Watch, WrappedFilter, WrappedStats, WristLog } from '../types';
import { computeWrappedStats } from '../utils/stats';

export function useWrappedStats(
  watches: Watch[],
  logs: WristLog[],
  filter: WrappedFilter
): WrappedStats {
  const { i18n } = useTranslation();
  const language: SupportedLanguage = i18n.language?.startsWith('en')
    ? 'en'
    : 'tr';

  return useMemo(
    () => computeWrappedStats(watches, logs, filter, language),
    [watches, logs, filter, language]
  );
}
