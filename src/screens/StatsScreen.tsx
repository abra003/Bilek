import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Archive,
  Award,
  ChevronRight,
  Flame,
  Lock,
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
import { radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';
import type { StatsFilter, Watch, WristLog } from '../types';
import { computeStreaks } from '../utils/date';
import { computeMilestones } from '../utils/milestones';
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
  onOpenYearlyWrapped: () => void;
  onRefresh: () => Promise<void>;
}

const FILTER_OPTIONS: readonly StatsFilter[] = ['month', 'year', 'all'];

function isSummaryVisible(filter: StatsFilter): boolean {
  return filter === 'all';
}

export function StatsScreen({
  watches,
  logs,
  filter,
  onFilterChange,
  onOpenWrapped,
  onOpenWeeklyWrapped,
  onOpenYearlyWrapped,
  onRefresh,
}: StatsScreenProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [weeklyWaitNotice, setWeeklyWaitNotice] = useState(false);
  const [yearlyWaitNotice, setYearlyWaitNotice] = useState(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const yearlyNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
      if (yearlyNoticeTimerRef.current) {
        clearTimeout(yearlyNoticeTimerRef.current);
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
  const milestones = useMemo(
    () => computeMilestones(watches, logs),
    [watches, logs]
  );
  const unlockedMilestonesCount = useMemo(
    () => milestones.filter((m) => m.unlocked).length,
    [milestones]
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
  const prevYear = new Date().getFullYear() - 1;
  const hasPrevYearData = useMemo(() => {
    const validIds = new Set(watches.map((w) => w.id));
    const prevLogs = filterLogsByPeriod(logs, 'prev_year');
    return prevLogs.some((l) => validIds.has(l.watch_id));
  }, [watches, logs]);

  const handlePressYearly = () => {
    if (hasPrevYearData) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onOpenYearlyWrapped();
      return;
    }
    void Haptics.selectionAsync();
    setYearlyWaitNotice(true);
    if (yearlyNoticeTimerRef.current) {
      clearTimeout(yearlyNoticeTimerRef.current);
    }
    yearlyNoticeTimerRef.current = setTimeout(() => {
      setYearlyWaitNotice(false);
    }, 2800);
  };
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
            colors={[palette.accent]}
          />
        }
      >
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {t('stats.title')}
        </Text>

        {/* Dönem Filtresi */}
        <View
          style={[
            styles.segmented,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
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
                  active && [
                    styles.segmentItemActive,
                    {
                      backgroundColor: palette.surfaceElevated,
                      borderColor: palette.accentBorder,
                    },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? palette.accent : palette.textSecondary },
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

        {/* Yıllık Kronik CTA: Yalnızca Bu Yıl sekmesinde görünür (geçmiş yıl tamamlandıysa aktif) */}
        {filter === 'year' ? (
          <>
            <Pressable
              onPress={handlePressYearly}
              style={({ pressed }) => [
                styles.wrappedWrap,
                {
                  borderColor: hasPrevYearData
                    ? palette.accentBorder
                    : palette.border,
                  opacity: hasPrevYearData ? 1 : 0.5,
                },
                pressed && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={[palette.accentSoft, palette.surfaceElevated]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.wrappedCard}
              >
                <View
                  style={[
                    styles.wrappedIconWrap,
                    {
                      backgroundColor: palette.accentSoft,
                      borderColor: palette.accentBorder,
                    },
                  ]}
                >
                  <Sparkles
                    color={
                      hasPrevYearData ? palette.accent : palette.textSecondary
                    }
                    size={22}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={styles.wrappedTextWrap}>
                  <Text
                    style={[
                      styles.wrappedTitle,
                      {
                        color: hasPrevYearData
                          ? palette.textPrimary
                          : palette.textSecondary,
                      },
                    ]}
                  >
                    {t('stats.yearlyWrappedCta', { year: prevYear })}
                  </Text>
                  <Text
                    style={[styles.wrappedSub, { color: palette.textSecondary }]}
                  >
                    {t('stats.yearlyWrappedCtaSub')}
                  </Text>
                </View>
                <ChevronRight
                  color={
                    hasPrevYearData ? palette.accent : palette.textTertiary
                  }
                  size={20}
                />
              </LinearGradient>
            </Pressable>

            {yearlyWaitNotice ? (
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
                  {t('stats.yearlyWaitNotice')}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}

        {/* Özet CTA: Yalnızca Tüm Zamanlar sekmesinde görünür */}
        {showSummaryCta ? (
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onOpenWrapped();
            }}
            style={({ pressed }) => [
              styles.wrappedWrap,
              { borderColor: palette.accentBorder },
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={[palette.accentSoft, palette.surfaceElevated]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.wrappedCard}
            >
              <View
                style={[
                  styles.wrappedIconWrap,
                  {
                    backgroundColor: palette.accentSoft,
                    borderColor: palette.accentBorder,
                  },
                ]}
              >
                <Sparkles color={palette.accent} size={22} strokeWidth={2.2} />
              </View>
              <View style={styles.wrappedTextWrap}>
                <Text
                  style={[styles.wrappedTitle, { color: palette.textPrimary }]}
                >
                  {t('stats.wrappedCta')}
                </Text>
                <Text
                  style={[styles.wrappedSub, { color: palette.textSecondary }]}
                >
                  {t('stats.wrappedCtaSub')}
                </Text>
              </View>
              <ChevronRight color={palette.accent} size={20} />
            </LinearGradient>
          </Pressable>
        ) : null}

        {/* Özet KPI Kartları */}
        <View style={styles.kpiRow}>
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
              {totalLogs}
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]}>
              {t('stats.totalLogs')}
            </Text>
          </View>
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
              {activeDays}
            </Text>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]}>
              {t('stats.activeDays')}
            </Text>
          </View>
          <View
            style={[
              styles.kpiCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.streakValueRow}>
              <Flame color={palette.accent} size={18} strokeWidth={2.2} />
              <Text style={[styles.kpiValue, { color: palette.textPrimary }]}>
                {longestStreak}
              </Text>
            </View>
            <Text style={[styles.kpiLabel, { color: palette.textSecondary }]}>
              {t('stats.longestStreak')}
            </Text>
          </View>
        </View>

        {/* En Çok Takılan İlk 3 Saat */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.sectionHeader}>
            <Trophy color={palette.accent} size={18} strokeWidth={2.1} />
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {t('stats.topThreeTitle')}
            </Text>
          </View>

          {topThree.length === 0 ? (
            <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
              {t('stats.emptyData')}
            </Text>
          ) : (
            <View style={styles.topList}>
              {topThree.map((item, idx) => (
                <View key={item.watch.id} style={styles.topItem}>
                  <Text
                    style={[
                      styles.rank,
                      {
                        color:
                          idx === 0 ? palette.accent : palette.textSecondary,
                      },
                    ]}
                  >
                    #{idx + 1}
                  </Text>

                  <View
                    style={[
                      styles.thumb,
                      { backgroundColor: palette.surfaceElevated },
                    ]}
                  >
                    <WatchImage
                      uri={item.watch.photo_url}
                      dialColor={item.watch.dial_color}
                      placeholderSize={38}
                    />
                  </View>

                  <View style={styles.topMeta}>
                    <Text
                      style={[styles.topName, { color: palette.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.watch.brand
                        ? `${item.watch.brand} ${item.watch.name}`
                        : item.watch.name}
                    </Text>
                    <View
                      style={[
                        styles.barTrack,
                        { backgroundColor: palette.surfaceElevated },
                      ]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(item.percentage, 6)}%`,
                            backgroundColor: palette.accent,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.topCountCol}>
                    <Text
                      style={[styles.topCount, { color: palette.textPrimary }]}
                    >
                      {item.count}x
                    </Text>
                    <Text
                      style={[styles.topPct, { color: palette.textSecondary }]}
                    >
                      %{item.percentage}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Kutu Bekçisi */}
        {boxKeeper ? (
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Archive color={palette.textSecondary} size={18} strokeWidth={2} />
              <View>
                <Text
                  style={[styles.sectionTitle, { color: palette.textPrimary }]}
                >
                  {t('stats.boxKeeperTitle')}
                </Text>
                <Text
                  style={[styles.sectionSub, { color: palette.textSecondary }]}
                >
                  {t('stats.boxKeeperSub')}
                </Text>
              </View>
            </View>

            <View style={styles.boxKeeperRow}>
              <View
                style={[
                  styles.boxKeeperThumb,
                  { backgroundColor: palette.surfaceElevated },
                ]}
              >
                <WatchImage
                  uri={boxKeeper.watch.photo_url}
                  dialColor={boxKeeper.watch.dial_color}
                  placeholderSize={50}
                />
              </View>
              <View style={styles.boxKeeperMeta}>
                {boxKeeper.watch.brand ? (
                  <Text
                    style={[styles.boxKeeperBrand, { color: palette.accent }]}
                  >
                    {boxKeeper.watch.brand}
                  </Text>
                ) : null}
                <Text
                  style={[styles.boxKeeperName, { color: palette.textPrimary }]}
                  numberOfLines={1}
                >
                  {boxKeeper.watch.name}
                </Text>
                <Text
                  style={[
                    styles.boxKeeperStat,
                    { color: palette.textSecondary },
                  ]}
                >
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

        {/* Koleksiyon Rozetleri */}
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.sectionHeader}>
            <Award color={palette.accent} size={18} strokeWidth={2.1} />
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {t('stats.milestonesTitle')}
            </Text>
            <Text
              style={[
                styles.milestonesSubText,
                { color: palette.textSecondary },
              ]}
            >
              {t('stats.milestonesSub', {
                unlocked: unlockedMilestonesCount,
                total: milestones.length,
              })}
            </Text>
          </View>

          <View style={styles.milestonesGrid}>
            {milestones.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.milestoneCard,
                  {
                    backgroundColor: m.unlocked
                      ? palette.accentSoft
                      : palette.surfaceElevated,
                    borderColor: m.unlocked
                      ? palette.accentBorder
                      : palette.border,
                    opacity: m.unlocked ? 1 : 0.72,
                  },
                ]}
              >
                <View style={styles.milestoneTop}>
                  {m.unlocked ? (
                    <Award
                      color={palette.accent}
                      size={16}
                      strokeWidth={2.2}
                    />
                  ) : (
                    <Lock color={palette.textTertiary} size={14} />
                  )}
                  <Text
                    style={[
                      styles.milestoneProgress,
                      {
                        color: m.unlocked
                          ? palette.accent
                          : palette.textTertiary,
                      },
                    ]}
                  >
                    {m.progressText}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.milestoneName,
                    {
                      color: m.unlocked
                        ? palette.textPrimary
                        : palette.textSecondary,
                    },
                  ]}
                  numberOfLines={2}
                >
                  {t(`stats.milestones.${m.id}`)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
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
  },
  wrappedWrap: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrappedTextWrap: {
    flex: 1,
  },
  wrappedTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  wrappedSub: {
    fontSize: 13,
    marginTop: 2,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  segmentItemActive: {
    borderWidth: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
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
    borderRadius: radii.lg,
    borderWidth: 1,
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
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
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
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 1,
  },
  emptyText: {
    fontSize: 14,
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
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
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
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  topCountCol: {
    alignItems: 'flex-end',
    minWidth: 38,
  },
  topCount: {
    fontSize: 14,
    fontWeight: '700',
  },
  topPct: {
    fontSize: 11,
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
    letterSpacing: 0.4,
  },
  boxKeeperName: {
    fontSize: 16,
    fontWeight: '700',
  },
  boxKeeperStat: {
    fontSize: 13,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.86,
  },
  milestonesSubText: {
    marginLeft: 'auto',
    fontSize: 12,
    fontWeight: '600',
  },
  milestonesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  milestoneCard: {
    width: '48.5%',
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm + 2,
    gap: 6,
  },
  milestoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  milestoneProgress: {
    fontSize: 11,
    fontWeight: '700',
  },
  milestoneName: {
    fontSize: 13,
    fontWeight: '600',
  },
});
