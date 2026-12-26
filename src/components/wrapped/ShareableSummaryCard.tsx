import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Watch as WatchIcon } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../../constants/theme';
import type { WrappedStats } from '../../types';
import { WatchImage } from '../WatchImage';

interface ShareableSummaryCardProps {
  stats: WrappedStats;
}

export function ShareableSummaryCard({ stats }: ShareableSummaryCardProps) {
  const { t, i18n } = useTranslation();
  const isEnglish = i18n.language?.startsWith('en');

  return (
    <LinearGradient
      colors={['#1F1B12', '#121216', '#0D0D0F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <WatchIcon color={colors.accent} size={16} strokeWidth={2} />
          </View>
          <Text style={styles.brandText}>
            {isEnglish ? 'BILEK KRONIK' : 'BİLEK KRONİK'}
          </Text>
        </View>
        <Text style={styles.periodText}>{stats.periodLabel}</Text>
      </View>

      {stats.topWatch ? (
        <View style={styles.heroBlock}>
          <View style={styles.heroThumb}>
            <WatchImage
              uri={stats.topWatch.watch.photo_url}
              dialColor={stats.topWatch.watch.dial_color}
              placeholderSize={68}
            />
          </View>
          <View style={styles.heroMeta}>
            <Text style={styles.label}>{t('wrapped.slide6TopWatch')}</Text>
            {stats.topWatch.watch.brand ? (
              <Text style={styles.watchBrand} numberOfLines={1}>
                {stats.topWatch.watch.brand}
              </Text>
            ) : null}
            <Text style={styles.watchName} numberOfLines={2}>
              {stats.topWatch.watch.name}
            </Text>
            <Text style={styles.watchStat}>
              {stats.topWatch.count} {t('common.times')} • %
              {stats.topWatch.percentage}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricValue}>{stats.longestStreak}</Text>
          <Text style={styles.metricLabel}>{t('wrapped.slide6Streak')}</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Text style={styles.metricValue}>{stats.totalUniqueDays}</Text>
          <Text style={styles.metricLabel}>{t('wrapped.slide6Days')}</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricBox}>
          <Text style={styles.metricValue}>{stats.totalLogs}</Text>
          <Text style={styles.metricLabel}>{t('wrapped.slide6Logs')}</Text>
        </View>
      </View>

      {stats.boxKeeper ? (
        <View style={styles.boxRow}>
          <Text style={styles.boxLabel}>{t('wrapped.slide6BoxKeeper')}</Text>
          <Text style={styles.boxValue} numberOfLines={1}>
            {stats.boxKeeper.watch.brand
              ? `${stats.boxKeeper.watch.brand} ${stats.boxKeeper.watch.name}`
              : stats.boxKeeper.watch.name}
          </Text>
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <View style={styles.paletteRow}>
          {stats.topColors.slice(0, 4).map((colorItem) => (
            <View
              key={colorItem.hex}
              style={[
                styles.colorDot,
                { backgroundColor: colorItem.hex },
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
          <Text style={styles.watermark}>github.com/abra003/Bilek</Text>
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
    borderColor: colors.accentBorder,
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
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: colors.accent,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  heroBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroThumb: {
    width: 82,
    height: 82,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#121216',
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
    color: colors.accent,
    marginBottom: 2,
  },
  watchBrand: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  watchName: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  watchStat: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: radii.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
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
    color: colors.textSecondary,
  },
  boxValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
    borderColor: 'rgba(255,255,255,0.28)',
  },
  watermark: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    color: colors.textTertiary,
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
