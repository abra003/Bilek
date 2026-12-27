import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Watch as WatchIcon } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import type { WrappedStats } from '../../types';
import { WatchImage } from '../WatchImage';

interface ShareableSummaryCardProps {
  stats: WrappedStats;
}

export function ShareableSummaryCard({ stats }: ShareableSummaryCardProps) {
  const { t, i18n } = useTranslation();
  const { palette } = useTheme();
  const isEnglish = i18n.language?.startsWith('en');

  return (
    <LinearGradient
      colors={[palette.surfaceElevated, palette.surface, palette.background]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, { borderColor: palette.accentBorder }]}
    >
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View
            style={[
              styles.logoMark,
              {
                backgroundColor: palette.accentSoft,
                borderColor: palette.accentBorder,
              },
            ]}
          >
            <WatchIcon color={palette.accent} size={16} strokeWidth={2} />
          </View>
          <Text style={[styles.brandText, { color: palette.accent }]}>
            {isEnglish ? 'BILEK KRONIK' : 'BİLEK KRONİK'}
          </Text>
        </View>
        <Text style={[styles.periodText, { color: palette.textSecondary }]}>
          {stats.periodLabel}
        </Text>
      </View>

      {stats.topWatch ? (
        <View
          style={[
            styles.heroBlock,
            {
              backgroundColor: palette.surfaceElevated,
              borderColor: palette.border,
            },
          ]}
        >
          <View
            style={[styles.heroThumb, { backgroundColor: palette.surface }]}
          >
            <WatchImage
              uri={stats.topWatch.watch.photo_url}
              dialColor={stats.topWatch.watch.dial_color}
              placeholderSize={68}
            />
          </View>
          <View style={styles.heroMeta}>
            <Text style={[styles.label, { color: palette.accent }]}>
              {t('wrapped.slide6TopWatch')}
            </Text>
            {stats.topWatch.watch.brand ? (
              <Text
                style={[styles.watchBrand, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {stats.topWatch.watch.brand}
              </Text>
            ) : null}
            <Text
              style={[styles.watchName, { color: palette.textPrimary }]}
              numberOfLines={2}
            >
              {stats.topWatch.watch.name}
            </Text>
            <Text style={[styles.watchStat, { color: palette.textSecondary }]}>
              {stats.topWatch.count} {t('common.times')} • %
              {stats.topWatch.percentage}
            </Text>
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.metricsRow,
          {
            backgroundColor: palette.surfaceElevated,
            borderColor: palette.border,
          },
        ]}
      >
        <View style={styles.metricBox}>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {stats.longestStreak}
          </Text>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            {t('wrapped.slide6Streak')}
          </Text>
        </View>
        <View
          style={[styles.metricDivider, { backgroundColor: palette.border }]}
        />
        <View style={styles.metricBox}>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {stats.totalUniqueDays}
          </Text>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            {t('wrapped.slide6Days')}
          </Text>
        </View>
        <View
          style={[styles.metricDivider, { backgroundColor: palette.border }]}
        />
        <View style={styles.metricBox}>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            {stats.totalLogs}
          </Text>
          <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>
            {t('wrapped.slide6Logs')}
          </Text>
        </View>
      </View>

      {stats.boxKeeper ? (
        <View style={styles.boxRow}>
          <Text style={[styles.boxLabel, { color: palette.textSecondary }]}>
            {t('wrapped.slide6BoxKeeper')}
          </Text>
          <Text
            style={[styles.boxValue, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {stats.boxKeeper.watch.brand
              ? `${stats.boxKeeper.watch.brand} ${stats.boxKeeper.watch.name}`
              : stats.boxKeeper.watch.name}
          </Text>
        </View>
      ) : null}

      <View style={[styles.footerRow, { borderTopColor: palette.border }]}>
        <View style={styles.paletteRow}>
          {stats.topColors.slice(0, 4).map((colorItem) => (
            <View
              key={colorItem.hex}
              style={[
                styles.colorDot,
                {
                  backgroundColor: colorItem.hex,
                  borderColor: palette.border,
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.watermarkRow}>
          <Image
            source={require('../../../assets/icon.png')}
            style={styles.watermarkIcon}
            contentFit="contain"
          />
          <Text style={[styles.watermark, { color: palette.textTertiary }]}>
            github.com/abra003/Bilek
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: radii.xxl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoMark: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  heroBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  heroThumb: {
    width: 82,
    height: 82,
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  heroMeta: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  watchBrand: {
    fontSize: 12,
    fontWeight: '600',
  },
  watchName: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  watchStat: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 30,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  boxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  boxLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  boxValue: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 6,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  watermark: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  watermarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  watermarkIcon: {
    width: 15,
    height: 15,
  },
});
