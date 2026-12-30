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
import { radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { useWrappedStats } from '../hooks/useWrappedStats';
import type { StatsFilter, Watch, WrappedFilter, WristLog } from '../types';

const TOTAL_SLIDES = 6;
const STORY_DURATION_MS = 7000;

interface WrappedScreenProps {
  watches: Watch[];
  logs: WristLog[];
  filter: StatsFilter;
  wrappedMode?: 'standard' | 'weekly' | 'yearly';
  onClose: () => void;
}

export function WrappedScreen({
  watches,
  logs,
  filter,
  wrappedMode = 'standard',
  onClose,
}: WrappedScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { palette } = useTheme();
  const onAccentColor = palette.mode === 'dark' ? palette.black : palette.white;
  const isWeekly = wrappedMode === 'weekly';
  const effectiveFilter: WrappedFilter =
    wrappedMode === 'weekly'
      ? 'week'
      : wrappedMode === 'yearly'
        ? 'prev_year'
        : filter;
  const stats = useWrappedStats(watches, logs, effectiveFilter);
  const [slideIndex, setSlideIndex] = useState(0);
  const [sharing, setSharing] = useState(false);
  const shotRef = useRef<ViewShotRef | null>(null);
  const totalSlides = isWeekly ? 1 : TOTAL_SLIDES;

  const slideGradients: readonly (readonly [string, string, string])[] = [
    [palette.surfaceElevated, palette.surface, palette.background],
    [palette.surface, palette.background, palette.surfaceElevated],
    [palette.surfaceElevated, palette.background, palette.background],
    [palette.surface, palette.surfaceElevated, palette.background],
    [palette.surfaceElevated, palette.surface, palette.background],
    [palette.surface, palette.background, palette.background],
  ];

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
    <View
      style={[
        styles.watchVisualBox,
        {
          backgroundColor: palette.surface,
          borderColor: palette.accentBorder,
        },
      ]}
    >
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
          <Text style={[styles.badge, { color: palette.accent }]}>
            {t('wrapped.weeklyBadge')}
          </Text>
          <ViewShot
            ref={shotRef}
            options={{ format: 'png', quality: 0.95 }}
            style={[
              styles.shareCaptureWrap,
              { backgroundColor: palette.background },
            ]}
          >
            <ShareableSummaryCard stats={stats} />
          </ViewShot>
          <Pressable
            onPress={() => void handleShare()}
            disabled={sharing}
            style={({ pressed }) => [
              styles.shareButton,
              { backgroundColor: palette.accent },
              (pressed || sharing) && styles.pressed,
            ]}
          >
            {sharing ? (
              <ActivityIndicator color={onAccentColor} />
            ) : (
              <>
                <Share2 color={onAccentColor} size={18} strokeWidth={2.5} />
                <Text
                  style={[styles.shareButtonText, { color: onAccentColor }]}
                >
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
            <View
              style={[
                styles.introLogo,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
              ]}
            >
              <WatchIcon color={palette.accent} size={42} strokeWidth={1.6} />
            </View>
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide1Badge')}
            </Text>
            <Text
              style={[
                styles.periodPill,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceElevated,
                },
              ]}
            >
              {stats.periodLabel}
            </Text>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {t('wrapped.slide1Title')}
            </Text>
            <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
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
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide2Badge')}
            </Text>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {t('wrapped.slide2Title')}
            </Text>
            {stats.topWatch ? (
              <>
                {renderWatchVisual(stats.topWatch.watch)}
                {stats.topWatch.watch.brand ? (
                  <Text style={[styles.watchBrand, { color: palette.accent }]}>
                    {stats.topWatch.watch.brand}
                  </Text>
                ) : null}
                <Text
                  style={[styles.watchName, { color: palette.textPrimary }]}
                >
                  {stats.topWatch.watch.name}
                </Text>
                <Text
                  style={[styles.heroSub, { color: palette.textSecondary }]}
                >
                  {t('wrapped.slide2Stat', {
                    count: stats.topWatch.count,
                    pct: stats.topWatch.percentage,
                  })}
                </Text>
              </>
            ) : (
              <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
                {t('stats.emptyData')}
              </Text>
            )}
          </View>
        );

      case 2:
        return (
          <View style={styles.slideBody}>
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide3Badge')}
            </Text>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {t('wrapped.slide3Title')}
            </Text>
            {stats.boxKeeper ? (
              <>
                {renderWatchVisual(stats.boxKeeper.watch)}
                {stats.boxKeeper.watch.brand ? (
                  <Text style={[styles.watchBrand, { color: palette.accent }]}>
                    {stats.boxKeeper.watch.brand}
                  </Text>
                ) : null}
                <Text
                  style={[styles.watchName, { color: palette.textPrimary }]}
                >
                  {stats.boxKeeper.watch.name}
                </Text>
                <Text
                  style={[styles.heroSub, { color: palette.textSecondary }]}
                >
                  {stats.boxKeeper.count === 0
                    ? t('wrapped.slide3Never')
                    : t('wrapped.slide3Stat', { count: stats.boxKeeper.count })}
                </Text>
              </>
            ) : (
              <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
                {t('stats.emptyData')}
              </Text>
            )}
          </View>
        );

      case 3:
        return (
          <View style={styles.slideBody}>
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide4Badge')}
            </Text>
            <View
              style={[
                styles.streakIconWrap,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
              ]}
            >
              <Flame color={palette.accent} size={56} strokeWidth={1.8} />
            </View>
            <Text style={[styles.bigNumber, { color: palette.accent }]}>
              {stats.longestStreak}
            </Text>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {t('wrapped.slide4Title')}
            </Text>
            <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
              {t('wrapped.slide4Stat', { days: stats.longestStreak })}
            </Text>
            <Text style={[styles.currentStreak, { color: palette.accent }]}>
              {t('wrapped.slide4Current', { days: stats.currentStreak })}
            </Text>
          </View>
        );

      case 4:
        return (
          <View style={styles.slideBody}>
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide5Badge')}
            </Text>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {t('wrapped.slide5Title')}
            </Text>

            <View
              style={[
                styles.breakdownCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.breakdownLabel,
                  { color: palette.textSecondary },
                ]}
              >
                {t('wrapped.slide5Styles')}
              </Text>
              {stats.topStyles.length === 0 ? (
                <Text
                  style={[
                    styles.breakdownEmpty,
                    { color: palette.textSecondary },
                  ]}
                >
                  {t('stats.emptyData')}
                </Text>
              ) : (
                stats.topStyles.map((item) => (
                  <View key={item.style} style={styles.barRow}>
                    <Text
                      style={[styles.barLabel, { color: palette.textPrimary }]}
                    >
                      {t(STYLE_TAG_I18N_KEY[item.style] ?? 'styles.daily')}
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
                    <Text style={[styles.barPct, { color: palette.accent }]}>
                      %{item.percentage}
                    </Text>
                  </View>
                ))
              )}
            </View>

            <View
              style={[
                styles.breakdownCard,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.breakdownLabel,
                  { color: palette.textSecondary },
                ]}
              >
                {t('wrapped.slide5Colors')}
              </Text>
              {stats.topColors.length === 0 ? (
                <Text
                  style={[
                    styles.breakdownEmpty,
                    { color: palette.textSecondary },
                  ]}
                >
                  {t('stats.emptyData')}
                </Text>
              ) : (
                <View style={styles.colorRow}>
                  {stats.topColors.map((item) => (
                    <View key={item.hex} style={styles.colorChip}>
                      <View
                        style={[
                          styles.colorCircle,
                          {
                            backgroundColor: item.hex,
                            borderColor: palette.border,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.colorPct,
                          { color: palette.textPrimary },
                        ]}
                      >
                        %{item.percentage}
                      </Text>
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
            <Text style={[styles.badge, { color: palette.accent }]}>
              {t('wrapped.slide6Badge')}
            </Text>
            <ViewShot
              ref={shotRef}
              options={{ format: 'png', quality: 0.95 }}
              style={[
                styles.shareCaptureWrap,
                { backgroundColor: palette.background },
              ]}
            >
              <ShareableSummaryCard stats={stats} />
            </ViewShot>
            <Pressable
              onPress={() => void handleShare()}
              disabled={sharing}
              style={({ pressed }) => [
                styles.shareButton,
                { backgroundColor: palette.accent },
                (pressed || sharing) && styles.pressed,
              ]}
            >
              {sharing ? (
                <ActivityIndicator color={onAccentColor} />
              ) : (
                <>
                  <Share2 color={onAccentColor} size={18} strokeWidth={2.5} />
                  <Text
                    style={[styles.shareButtonText, { color: onAccentColor }]}
                  >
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
          ? slideGradients[slideGradients.length - 1]
          : (slideGradients[slideIndex] ?? slideGradients[0])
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
            <Text
              style={[styles.headerLabel, { color: palette.textSecondary }]}
            >
              {stats.periodLabel}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={({ pressed }) => [
                styles.closeButton,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                  borderWidth: 1,
                },
                pressed && styles.pressed,
              ]}
            >
              <X color={palette.textPrimary} size={20} />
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
          <Text style={[styles.footerHint, { color: palette.textTertiary }]}>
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
    textTransform: 'capitalize',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  badge: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  periodPill: {
    fontSize: 13,
    fontWeight: '600',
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
    textAlign: 'center',
    letterSpacing: -0.9,
  },
  heroSub: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 290,
  },
  watchVisualBox: {
    width: 176,
    height: 176,
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 1,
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
  },
  watchName: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  streakIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigNumber: {
    fontSize: 64,
    fontWeight: '800',
    letterSpacing: -2,
    lineHeight: 68,
  },
  currentStreak: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  breakdownCard: {
    width: '100%',
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  breakdownLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  breakdownEmpty: {
    fontSize: 14,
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
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  barPct: {
    width: 40,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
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
  },
  colorPct: {
    fontSize: 12,
    fontWeight: '700',
  },
  shareCaptureWrap: {
    width: '100%',
    borderRadius: radii.xxl,
  },
  shareButton: {
    width: '100%',
    height: 54,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    paddingBottom: spacing.md,
  },
  pressed: {
    opacity: 0.84,
  },
});
