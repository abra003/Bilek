import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { Flame, Share2, Watch as WatchIcon, X } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { WatchImage } from '../components/WatchImage';
import { ShareableSummaryCard } from '../components/wrapped/ShareableSummaryCard';
import { StoryProgressBar } from '../components/wrapped/StoryProgressBar';
import { colors, radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useErrorModal } from '../contexts/ErrorContext';
import { useWrappedStats } from '../hooks/useWrappedStats';
import type { StatsFilter, Watch, WrappedFilter, WristLog } from '../types';

const TOTAL_SLIDES = 6;
const STORY_DURATION_MS = 7000;

const SLIDE_GRADIENTS: readonly (readonly [string, string, string])[] = [
  ['#2A220F', '#141418', '#0D0D0F'],
  ['#1E1B11', '#181410', '#0D0D0F'],
  ['#181A24', '#121318', '#0D0D0F'],
  ['#2C1911', '#161214', '#0D0D0F'],
  ['#132220', '#121419', '#0D0D0F'],
  ['#221D11', '#121216', '#0D0D0F'],
];

interface WrappedScreenProps {
  watches: Watch[];
  logs: WristLog[];
  filter: StatsFilter;
  isWeekly?: boolean;
  onClose: () => void;
}

export function WrappedScreen({
  watches,
  logs,
  filter,
  isWeekly = false,
  onClose,
}: WrappedScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const effectiveFilter: WrappedFilter = isWeekly ? 'week' : filter;
  const stats = useWrappedStats(watches, logs, effectiveFilter);
  const [slideIndex, setSlideIndex] = useState(0);
  const [sharing, setSharing] = useState(false);
  const shotRef = useRef<ViewShotRef | null>(null);
  const totalSlides = isWeekly ? 1 : TOTAL_SLIDES;

  const goPrev = useCallback(() => {
    if (isWeekly) return;
    setSlideIndex((prev) => {
      if (prev > 0) {
        void Haptics.selectionAsync();
        return prev - 1;
      }
      return prev;
    });
  }, [isWeekly]);

  const goNext = useCallback(() => {
    if (isWeekly) return;
    setSlideIndex((prev) => {
      if (prev < TOTAL_SLIDES - 1) {
        void Haptics.selectionAsync();
        return prev + 1;
      }
      return prev;
    });
  }, [isWeekly]);

  const handleShare = async () => {
    if (!shotRef.current || sharing) return;
    setSharing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        showError(new Error(t('wrapped.sharingUnavailable')));
        return;
      }

      const uri = await shotRef.current.capture();

      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Bilek Kronik',
      });
    } catch (error) {
      showError(error);
    } finally {
      setSharing(false);
    }
  };

  const renderWatchVisual = (watch: Watch) => (
    <View style={styles.watchVisualBox}>
      <WatchImage
        uri={watch.photo_url}
        dialColor={watch.dial_color}
        placeholderSize={140}
      />
    </View>
  );

  const renderSlide = () => {
    if (isWeekly) {
      return (
        <View style={styles.slideBody}>
          <Text style={styles.badge}>{t('wrapped.weeklyBadge')}</Text>
          <ViewShot
            ref={shotRef}
            options={{ format: 'png', quality: 0.95 }}
            style={styles.shareCaptureWrap}
          >
            <ShareableSummaryCard stats={stats} />
          </ViewShot>
          <Pressable
            onPress={() => void handleShare()}
            disabled={sharing}
            style={({ pressed }) => [
              styles.shareButton,
              (pressed || sharing) && styles.pressed,
            ]}
          >
            {sharing ? (
              <ActivityIndicator color={colors.black} />
            ) : (
              <>
                <Share2 color={colors.black} size={18} strokeWidth={2.5} />
                <Text style={styles.shareButtonText}>
                  {t('wrapped.shareButton')}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      );
    }

    switch (slideIndex) {
      case 0:
        return (
          <View style={styles.slideBody}>
            <View style={styles.introLogo}>
              <WatchIcon color={colors.accent} size={42} strokeWidth={1.6} />
            </View>
            <Text style={styles.badge}>{t('wrapped.slide1Badge')}</Text>
            <Text style={styles.periodPill}>{stats.periodLabel}</Text>
            <Text style={styles.heroTitle}>{t('wrapped.slide1Title')}</Text>
            <Text style={styles.heroSub}>
              {stats.totalLogs > 0
                ? t('wrapped.slide1Stat', {
                    days: stats.totalUniqueDays,
                    logs: stats.totalLogs,
                  })
                : t('wrapped.slide1Empty')}
            </Text>
          </View>
        );

      case 1:
        return (
          <View style={styles.slideBody}>
            <Text style={styles.badge}>{t('wrapped.slide2Badge')}</Text>
            <Text style={styles.heroTitle}>{t('wrapped.slide2Title')}</Text>
            {stats.topWatch ? (
              <>
                {renderWatchVisual(stats.topWatch.watch)}
                {stats.topWatch.watch.brand ? (
                  <Text style={styles.watchBrand}>
                    {stats.topWatch.watch.brand}
                  </Text>
                ) : null}
                <Text style={styles.watchName}>
                  {stats.topWatch.watch.name}
                </Text>
                <Text style={styles.heroSub}>
                  {t('wrapped.slide2Stat', {
                    count: stats.topWatch.count,
                    pct: stats.topWatch.percentage,
                  })}
                </Text>
              </>
            ) : (
              <Text style={styles.heroSub}>{t('stats.emptyData')}</Text>
            )}
          </View>
        );

      case 2:
        return (
          <View style={styles.slideBody}>
            <Text style={styles.badge}>{t('wrapped.slide3Badge')}</Text>
            <Text style={styles.heroTitle}>{t('wrapped.slide3Title')}</Text>
            {stats.boxKeeper ? (
              <>
                {renderWatchVisual(stats.boxKeeper.watch)}
                {stats.boxKeeper.watch.brand ? (
                  <Text style={styles.watchBrand}>
                    {stats.boxKeeper.watch.brand}
                  </Text>
                ) : null}
                <Text style={styles.watchName}>
                  {stats.boxKeeper.watch.name}
                </Text>
                <Text style={styles.heroSub}>
                  {stats.boxKeeper.count === 0
                    ? t('wrapped.slide3Never')
                    : t('wrapped.slide3Stat', { count: stats.boxKeeper.count })}
                </Text>
              </>
            ) : (
              <Text style={styles.heroSub}>{t('stats.emptyData')}</Text>
            )}
          </View>
        );

      case 3:
        return (
          <View style={styles.slideBody}>
            <Text style={styles.badge}>{t('wrapped.slide4Badge')}</Text>
            <View style={styles.streakIconWrap}>
              <Flame color={colors.accent} size={56} strokeWidth={1.8} />
            </View>
            <Text style={styles.bigNumber}>{stats.longestStreak}</Text>
            <Text style={styles.heroTitle}>{t('wrapped.slide4Title')}</Text>
            <Text style={styles.heroSub}>
              {t('wrapped.slide4Stat', { days: stats.longestStreak })}
            </Text>
            <Text style={styles.currentStreak}>
              {t('wrapped.slide4Current', { days: stats.currentStreak })}
            </Text>
          </View>
        );

      case 4:
        return (
          <View style={styles.slideBody}>
            <Text style={styles.badge}>{t('wrapped.slide5Badge')}</Text>
            <Text style={styles.heroTitle}>{t('wrapped.slide5Title')}</Text>

            <View style={styles.breakdownCard}>
              <Text style={styles.breakdownLabel}>
                {t('wrapped.slide5Styles')}
              </Text>
              {stats.topStyles.length === 0 ? (
                <Text style={styles.breakdownEmpty}>{t('stats.emptyData')}</Text>
              ) : (
                stats.topStyles.map((item) => (
                  <View key={item.style} style={styles.barRow}>
                    <Text style={styles.barLabel}>
                      {t(STYLE_TAG_I18N_KEY[item.style])}
                    </Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${Math.max(item.percentage, 6)}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.barPct}>%{item.percentage}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.breakdownCard}>
              <Text style={styles.breakdownLabel}>
                {t('wrapped.slide5Colors')}
              </Text>
              {stats.topColors.length === 0 ? (
                <Text style={styles.breakdownEmpty}>{t('stats.emptyData')}</Text>
              ) : (
                <View style={styles.colorRow}>
                  {stats.topColors.map((item) => (
                    <View key={item.hex} style={styles.colorChip}>
                      <View
                        style={[
                          styles.colorCircle,
                          { backgroundColor: item.hex },
                        ]}
                      />
                      <Text style={styles.colorPct}>%{item.percentage}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        );

      default:
        return (
          <View style={styles.slideBody}>
            <Text style={styles.badge}>{t('wrapped.slide6Badge')}</Text>
            <ViewShot
              ref={shotRef}
              options={{ format: 'png', quality: 0.95 }}
              style={styles.shareCaptureWrap}
            >
              <ShareableSummaryCard stats={stats} />
            </ViewShot>
            <Pressable
              onPress={() => void handleShare()}
              disabled={sharing}
              style={({ pressed }) => [
                styles.shareButton,
                (pressed || sharing) && styles.pressed,
              ]}
            >
              {sharing ? (
                <ActivityIndicator color={colors.black} />
              ) : (
                <>
                  <Share2 color={colors.black} size={18} strokeWidth={2.5} />
                  <Text style={styles.shareButtonText}>
                    {t('wrapped.shareButton')}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        );
    }
  };

  return (
    <LinearGradient
      colors={
        isWeekly
          ? SLIDE_GRADIENTS[SLIDE_GRADIENTS.length - 1]
          : (SLIDE_GRADIENTS[slideIndex] ?? SLIDE_GRADIENTS[0])
      }
      style={styles.root}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Üst ilerleme çubuğu & kapatma */}
        <View style={styles.topSection}>
          <StoryProgressBar
            total={totalSlides}
            currentIndex={slideIndex}
            durationMs={STORY_DURATION_MS}
            paused={sharing}
            onComplete={goNext}
          />
          <View style={styles.headerRow}>
            <Text style={styles.headerLabel}>{stats.periodLabel}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <X color={colors.textPrimary} size={20} />
            </Pressable>
          </View>
        </View>

        {/* Dokunma alanları (sağ/sol geçiş) — içerik altı katman */}
        <View style={styles.storyArea}>
          <Pressable
            onPress={goPrev}
            style={styles.tapZoneLeft}
            accessibilityLabel="Previous slide"
          />
          <Pressable
            onPress={goNext}
            style={styles.tapZoneRight}
            accessibilityLabel="Next slide"
          />
          <View pointerEvents="box-none" style={styles.contentOverlay}>
            {renderSlide()}
          </View>
        </View>

        {/* Alt ipucu */}
        {!isWeekly ? (
          <Text style={styles.footerHint}>
            {slideIndex + 1} / {TOTAL_SLIDES} • {t('wrapped.tapHint')}
          </Text>
        ) : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  topSection: {
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  headerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyArea: {
    flex: 1,
    position: 'relative',
  },
  tapZoneLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '36%',
    zIndex: 1,
  },
  tapZoneRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '64%',
    zIndex: 1,
  },
  contentOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    zIndex: 2,
  },
  slideBody: {
    alignItems: 'center',
    gap: spacing.md,
  },
  introLogo: {
    width: 92,
    height: 92,
    borderRadius: 30,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  badge: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  periodPill: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },
  heroTitle: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.9,
  },
  heroSub: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
  },
  watchVisualBox: {
    width: 176,
    height: 176,
    borderRadius: 36,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  watchPhoto: {
    width: '100%',
    height: '100%',
  },
  watchBrand: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  watchName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  streakIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigNumber: {
    fontSize: 64,
    fontWeight: '800',
    color: colors.accent,
    letterSpacing: -2,
    lineHeight: 68,
  },
  currentStreak: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
    marginTop: spacing.xs,
  },
  breakdownCard: {
    width: '100%',
    backgroundColor: 'rgba(26,26,31,0.85)',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  breakdownLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  breakdownEmpty: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  barLabel: {
    width: 68,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  barPct: {
    width: 40,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  colorChip: {
    alignItems: 'center',
    gap: 6,
  },
  colorCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  colorPct: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  shareCaptureWrap: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radii.xxl,
  },
  shareButton: {
    width: '100%',
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.black,
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textTertiary,
    paddingBottom: spacing.md,
  },
  pressed: {
    opacity: 0.84,
  },
});
