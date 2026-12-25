import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Archive,
  ChevronRight,
  Flame,
  Sparkles,
  Trophy,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { HeatmapCalendar } from '../components/HeatmapCalendar';
import { WatchImage } from '../components/WatchImage';
import { colors, radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';
import type { StatsFilter, SupportedLanguage, Watch, WristLog } from '../types';
import { computeStreaks, getPeriodLabel } from '../utils/date';
import {
  buildWatchCounts,
  computeBoxKeeper,
  computeHeatmapDays,
  computeTopThree,
  filterLogsByPeriod,
} from '../utils/stats';

interface StatsScreenProps {
  watches: Watch[];
  logs: WristLog[];
  filter: StatsFilter;
  onFilterChange: (next: StatsFilter) => void;
  onOpenWrapped: () => void;
  onOpenWeeklyWrapped: () => void;
  onRefresh: () => Promise<void>;
}

const FILTER_OPTIONS: readonly StatsFilter[] = ['month', 'year', 'all'];

function isSummaryVisible(filter: StatsFilter, now: Date = new Date()): boolean {
  if (filter === 'all') return true;
  const day = now.getDate();
  if (filter === 'month') return day >= 27;
  return now.getMonth() === 11 && day >= 27;
}

export function StatsScreen({
  watches,
  logs,
  filter,
  onFilterChange,
  onOpenWrapped,
  onOpenWeeklyWrapped,
  onRefresh,
}: StatsScreenProps) {
  const { t, i18n } = useTranslation();
  const { palette } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [weeklyWaitNotice, setWeeklyWaitNotice] = useState(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const language: SupportedLanguage = i18n.language?.startsWith('en')
    ? 'en'
    : 'tr';

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const scopedLogs = useMemo(
    () => filterLogsByPeriod(logs, filter),
    [logs, filter]
  );

  const counts = useMemo(
    () => buildWatchCounts(watches, scopedLogs),
    [watches, scopedLogs]
  );

  const topThree = useMemo(() => computeTopThree(counts), [counts]);
  const boxKeeper = useMemo(() => computeBoxKeeper(counts), [counts]);
  const heatmapDays = useMemo(
    () => computeHeatmapDays(watches, logs, 84),
    [watches, logs]
  );

  const { totalLogs, activeDays, longestStreak } = useMemo(() => {
    const validIds = new Set(watches.map((w) => w.id));
    const valid = scopedLogs.filter((l) => validIds.has(l.watch_id));
    const uniqueDates = [...new Set(valid.map((l) => l.logged_date))];
    const streakDates = [
      ...new Set(
        valid.filter((l) => !l.is_backdated).map((l) => l.logged_date)
      ),
    ];
    const streaks = computeStreaks(streakDates);
    return {
      totalLogs: valid.length,
      activeDays: uniqueDates.length,
      longestStreak: streaks.longestStreak,
    };
  }, [watches, scopedLogs]);

  const showSummaryCta = useMemo(() => isSummaryVisible(filter), [filter]);
  const weeklyRangeLabel = useMemo(
    () => getPeriodLabel('week', language),
    [language]
  );
  const hasWeeklyData = useMemo(() => {
    const validIds = new Set(watches.map((w) => w.id));
    const weekLogs = filterLogsByPeriod(logs, 'week');
    return weekLogs.some((l) => validIds.has(l.watch_id));
  }, [watches, logs]);

  const handlePressWeekly = () => {
    if (hasWeeklyData) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onOpenWeeklyWrapped();
      return;
    }
    void Haptics.selectionAsync();
    setWeeklyWaitNotice(true);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setWeeklyWaitNotice(false);
    }, 2800);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={palette.accent}
          />
        }
      >
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {t('stats.title')}
        </Text>

        {/* Dönem Filtresi */}
        <View style={styles.segmented}>
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option;
            return (
              <Pressable
                key={option}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onFilterChange(option);
                }}
                style={[
                  styles.segmentItem,
                  active && styles.segmentItemActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                >
                  {t(`stats.filters.${option}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Haftalık Kronik Butonu (Her zaman görünür; veri yoksa Pazar gününe kadar soluk) */}
        <Pressable
          onPress={handlePressWeekly}
          style={({ pressed }) => [
            styles.weeklyButton,
            {
              backgroundColor: hasWeeklyData
                ? palette.accentSoft
                : palette.surface,
              borderColor: hasWeeklyData
                ? palette.accentBorder
                : palette.border,
              opacity: hasWeeklyData ? 1 : 0.48,
            },
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.weeklyBtnLeft}>
            <Sparkles
              color={hasWeeklyData ? palette.accent : palette.textSecondary}
              size={16}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.weeklyBtnTitle,
                {
                  color: hasWeeklyData
                    ? palette.accent
                    : palette.textSecondary,
                },
              ]}
            >
              {t('stats.weeklyWrappedCta')}
            </Text>
          </View>
          <View style={styles.weeklyBtnRight}>
            <Text
              style={[styles.weeklyBtnRange, { color: palette.textSecondary }]}
            >
              {weeklyRangeLabel}
            </Text>
            <ChevronRight
              color={hasWeeklyData ? palette.accent : palette.textTertiary}
              size={17}
            />
          </View>
        </Pressable>

        {weeklyWaitNotice ? (
          <View
            style={[
              styles.weeklyNoticeBox,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          >
            <Text
              style={[
                styles.weeklyNoticeText,
                { color: palette.textSecondary },
              ]}
            >
              {t('stats.weeklyWaitNotice')}
            </Text>
          </View>
        ) : null}

        {/* Özet CTA: Tüm Zamanlar'da her zaman, Bu Ay'da ayın 27'sinden sonra, Bu Yıl'da Aralık 27'den sonra görünür */}
        {showSummaryCta ? (
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onOpenWrapped();
            }}
            style={({ pressed }) => [
              styles.wrappedWrap,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={['#2C2410', '#1A1A1F']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.wrappedCard}
            >
              <View style={styles.wrappedIconWrap}>
                <Sparkles color={colors.accent} size={22} strokeWidth={2.2} />
              </View>
              <View style={styles.wrappedTextWrap}>
                <Text style={styles.wrappedTitle}>{t('stats.wrappedCta')}</Text>
                <Text style={styles.wrappedSub}>{t('stats.wrappedCtaSub')}</Text>
              </View>
              <ChevronRight color={colors.accent} size={20} />
            </LinearGradient>
          </Pressable>
        ) : null}

        {/* Özet KPI Kartları */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{totalLogs}</Text>
            <Text style={styles.kpiLabel}>{t('stats.totalLogs')}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{activeDays}</Text>
            <Text style={styles.kpiLabel}>{t('stats.activeDays')}</Text>
          </View>
          <View style={styles.kpiCard}>
            <View style={styles.streakValueRow}>
              <Flame color={colors.accent} size={18} strokeWidth={2.2} />
              <Text style={styles.kpiValue}>{longestStreak}</Text>
            </View>
            <Text style={styles.kpiLabel}>{t('stats.longestStreak')}</Text>
          </View>
        </View>

        {/* En Çok Takılan İlk 3 Saat */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Trophy color={colors.accent} size={18} strokeWidth={2.1} />
            <Text style={styles.sectionTitle}>{t('stats.topThreeTitle')}</Text>
          </View>

          {topThree.length === 0 ? (
            <Text style={styles.emptyText}>{t('stats.emptyData')}</Text>
          ) : (
            <View style={styles.topList}>
              {topThree.map((item, idx) => (
                <View key={item.watch.id} style={styles.topItem}>
                  <Text
                    style={[
                      styles.rank,
                      idx === 0 && styles.rankGold,
                    ]}
                  >
                    #{idx + 1}
                  </Text>

                  <View style={styles.thumb}>
                    <WatchImage
                      uri={item.watch.photo_url}
                      dialColor={item.watch.dial_color}
                      placeholderSize={38}
                    />
                  </View>

                  <View style={styles.topMeta}>
                    <Text style={styles.topName} numberOfLines={1}>
                      {item.watch.brand
                        ? `${item.watch.brand} ${item.watch.name}`
                        : item.watch.name}
                    </Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${Math.max(item.percentage, 6)}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.topCountCol}>
                    <Text style={styles.topCount}>{item.count}x</Text>
                    <Text style={styles.topPct}>%{item.percentage}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Kutu Bekçisi */}
        {boxKeeper ? (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Archive color={colors.textSecondary} size={18} strokeWidth={2} />
              <View>
                <Text style={styles.sectionTitle}>
                  {t('stats.boxKeeperTitle')}
                </Text>
                <Text style={styles.sectionSub}>{t('stats.boxKeeperSub')}</Text>
              </View>
            </View>

            <View style={styles.boxKeeperRow}>
              <View style={styles.boxKeeperThumb}>
                <WatchImage
                  uri={boxKeeper.watch.photo_url}
                  dialColor={boxKeeper.watch.dial_color}
                  placeholderSize={50}
                />
              </View>
              <View style={styles.boxKeeperMeta}>
                {boxKeeper.watch.brand ? (
                  <Text style={styles.boxKeeperBrand}>
                    {boxKeeper.watch.brand}
                  </Text>
                ) : null}
                <Text style={styles.boxKeeperName} numberOfLines={1}>
                  {boxKeeper.watch.name}
                </Text>
                <Text style={styles.boxKeeperStat}>
                  {boxKeeper.count === 0
                    ? t('stats.neverWorn')
                    : `${boxKeeper.count} ${t('common.times')} • ${t(
                        STYLE_TAG_I18N_KEY[boxKeeper.watch.style_tag]
                      )}`}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* Isı Haritası Takvimi */}
        <HeatmapCalendar days={heatmapDays} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: 2,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  wrappedWrap: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  wrappedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  wrappedIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrappedTextWrap: {
    flex: 1,
  },
  wrappedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  wrappedSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  segmentItemActive: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.accent,
  },
  weeklyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  weeklyBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  weeklyBtnTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  weeklyBtnRight: {
    position: 'absolute',
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weeklyBtnRange: {
    fontSize: 12,
    fontWeight: '500',
  },
  weeklyNoticeBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    alignItems: 'center',
  },
  weeklyNoticeText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  streakValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    paddingVertical: spacing.sm,
  },
  topList: {
    gap: spacing.md,
  },
  topItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rank: {
    width: 26,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  rankGold: {
    color: colors.accent,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#121216',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  topMeta: {
    flex: 1,
    gap: 6,
  },
  topName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#26262E',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  topCountCol: {
    alignItems: 'flex-end',
    minWidth: 38,
  },
  topCount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  topPct: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  boxKeeperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  boxKeeperThumb: {
    width: 60,
    height: 60,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#121216',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxKeeperMeta: {
    flex: 1,
    gap: 2,
  },
  boxKeeperBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  boxKeeperName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  boxKeeperStat: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.86,
  },
});
