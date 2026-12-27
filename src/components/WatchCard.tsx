import { Check, Plus, Trash2 } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import { COMPLICATION_I18N_KEY, STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';
import type { Watch } from '../types';
import { WatchImage } from './WatchImage';

interface WatchCardProps {
  watch: Watch;
  selected?: boolean;
  justLogged?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onDelete?: () => void;
  onMoveToCollection?: () => void;
  compact?: boolean;
}

function getLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function getServiceStatus(
  lastServiceDate: string | null | undefined,
  intervalMonths: number | null | undefined
): 'overdue' | 'dueSoon' | null {
  if (!lastServiceDate || !intervalMonths || intervalMonths <= 0) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastServiceDate.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(year, month, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  const dueDate = new Date(year, month + intervalMonths, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (today > dueDate) {
    return 'overdue';
  }
  const diffDays = (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 30) {
    return 'dueSoon';
  }
  return null;
}

/**
 * Fotoğrafı olmayan saatler için kadran rengini yansıtan minimalist saat kadranı.
 */
export function WatchDialPlaceholder({
  dialColor,
  size = 64,
}: {
  dialColor: string;
  size?: number;
}) {
  const handColor = getLuminance(dialColor) > 155 ? '#1A1A1F' : '#F5F5F7';
  const tickColor =
    getLuminance(dialColor) > 155
      ? 'rgba(26,26,31,0.35)'
      : 'rgba(245,245,247,0.45)';

  return (
    <View
      style={[
        styles.dialOuter,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <View
        style={[
          styles.dialFace,
          {
            width: size - 8,
            height: size - 8,
            borderRadius: (size - 8) / 2,
            backgroundColor: dialColor,
          },
        ]}
      >
        <View
          style={[
            styles.tickTop,
            { backgroundColor: tickColor, top: size * 0.08 },
          ]}
        />
        <View
          style={[
            styles.tickBottom,
            { backgroundColor: tickColor, bottom: size * 0.08 },
          ]}
        />
        <View
          style={[
            styles.tickLeft,
            { backgroundColor: tickColor, left: size * 0.08 },
          ]}
        />
        <View
          style={[
            styles.tickRight,
            { backgroundColor: tickColor, right: size * 0.08 },
          ]}
        />
        {/* 10:10 ibre pozisyonu */}
        <View
          style={[
            styles.hourHand,
            {
              width: size * 0.22,
              backgroundColor: handColor,
              transform: [{ rotate: '-140deg' }, { translateX: size * 0.08 }],
            },
          ]}
        />
        <View
          style={[
            styles.minuteHand,
            {
              width: size * 0.3,
              backgroundColor: handColor,
              transform: [{ rotate: '-35deg' }, { translateX: size * 0.11 }],
            },
          ]}
        />
        <View style={styles.centerPin} />
      </View>
    </View>
  );
}

export function WatchCard({
  watch,
  selected = false,
  justLogged = false,
  onPress,
  onLongPress,
  onDelete,
  onMoveToCollection,
  compact = false,
}: WatchCardProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const complications = watch.complications ?? [];
  const serviceStatus = getServiceStatus(
    watch.last_service_date,
    watch.service_interval_months
  );
  const complicationSummary =
    complications.length > 0
      ? complications
          .slice(0, 2)
          .map((item) => t(COMPLICATION_I18N_KEY[item] ?? item))
          .join(' · ') +
        (complications.length > 2 ? ` +${complications.length - 2}` : '')
      : null;

  const onAccentColor = palette.mode === 'dark' ? palette.black : palette.white;

  useEffect(() => {
    if (!justLogged) return;
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [justLogged, scaleAnim]);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="button"
        accessibilityLabel={
          watch.brand ? `${watch.brand} ${watch.name}` : watch.name
        }
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
          compact && styles.cardCompact,
          selected && {
            borderColor: palette.accent,
            backgroundColor: palette.accentSoft,
          },
          pressed && styles.cardPressed,
        ]}
      >
        <View
          style={[
            styles.media,
            { backgroundColor: palette.surfaceElevated },
            compact && styles.mediaCompact,
          ]}
        >
          <WatchImage
            uri={watch.photo_url}
            dialColor={watch.dial_color}
            placeholderSize={compact ? 58 : 72}
          />

          {selected ? (
            <View
              style={[
                styles.selectedBadge,
                { backgroundColor: palette.accent },
              ]}
            >
              <Check color={onAccentColor} size={14} strokeWidth={3} />
            </View>
          ) : null}

          {onDelete ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${t('collection.deleteTitle')} ${watch.name}`}
              style={({ pressed }) => [
                styles.deleteButton,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
                pressed && styles.cardPressed,
              ]}
            >
              <Trash2 color={palette.textSecondary} size={14} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.meta}>
          {watch.brand ? (
            <Text
              style={[styles.brand, { color: palette.accent }]}
              numberOfLines={1}
            >
              {watch.brand}
            </Text>
          ) : null}
          <Text
            style={[styles.name, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {watch.name}
          </Text>
          {watch.nickname ? (
            <Text
              style={[styles.nickname, { color: palette.accent }]}
              numberOfLines={1}
            >
              “{watch.nickname}”
            </Text>
          ) : null}
          <View style={styles.footerRow}>
            {watch.dial_color ? (
              <View
                style={[
                  styles.colorDot,
                  { backgroundColor: watch.dial_color },
                ]}
              />
            ) : null}
            <Text
              style={[styles.tag, { color: palette.textSecondary }]}
              numberOfLines={1}
            >
              {t(STYLE_TAG_I18N_KEY[watch.style_tag] ?? 'styles.daily')}
              {watch.reference_number ? ` · ${watch.reference_number}` : ''}
            </Text>
          </View>
          {complicationSummary ? (
            <View
              style={[
                styles.complicationPill,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.complicationText,
                  { color: palette.textSecondary },
                ]}
                numberOfLines={1}
              >
                {complicationSummary}
              </Text>
            </View>
          ) : null}
          {serviceStatus ? (
            <View
              style={[
                styles.serviceBadge,
                {
                  backgroundColor:
                    serviceStatus === 'overdue'
                      ? palette.dangerSoft
                      : palette.accentSoft,
                  borderColor:
                    serviceStatus === 'overdue'
                      ? palette.danger
                      : palette.accentBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.serviceBadgeText,
                  {
                    color:
                      serviceStatus === 'overdue'
                        ? palette.danger
                        : palette.accent,
                  },
                ]}
                numberOfLines={1}
              >
                {serviceStatus === 'overdue'
                  ? t('collection.serviceOverdue')
                  : t('collection.serviceDueSoon')}
              </Text>
            </View>
          ) : null}
          {onMoveToCollection ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onMoveToCollection();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t('collection.moveToCollection')} ${watch.name}`}
              style={({ pressed }) => [
                styles.moveBtn,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
                pressed && styles.cardPressed,
              ]}
            >
              <Plus color={palette.accent} size={13} strokeWidth={2.5} />
              <Text
                style={[styles.moveBtnText, { color: palette.accent }]}
                numberOfLines={1}
              >
                {t('collection.moveToCollection')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardCompact: {
    borderRadius: radii.md,
  },
  cardSelected: {
    borderColor: colors.accent,
    backgroundColor: '#1F1D16',
  },
  cardPressed: {
    opacity: 0.84,
  },
  media: {
    height: 128,
    backgroundColor: '#121216',
    position: 'relative',
  },
  mediaCompact: {
    height: 100,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(13,13,15,0.78)',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    padding: spacing.md,
    gap: 2,
  },
  brand: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accent,
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  nickname: {
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.accent,
    marginTop: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tag: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  complicationPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  complicationText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  serviceBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  serviceBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dialOuter: {
    backgroundColor: '#2C2C33',
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialFace: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickTop: {
    position: 'absolute',
    width: 2,
    height: 5,
    borderRadius: 1,
  },
  tickBottom: {
    position: 'absolute',
    width: 2,
    height: 5,
    borderRadius: 1,
  },
  tickLeft: {
    position: 'absolute',
    width: 5,
    height: 2,
    borderRadius: 1,
  },
  tickRight: {
    position: 'absolute',
    width: 5,
    height: 2,
    borderRadius: 1,
  },
  hourHand: {
    position: 'absolute',
    height: 2.5,
    borderRadius: 1.25,
  },
  minuteHand: {
    position: 'absolute',
    height: 1.8,
    borderRadius: 1,
  },
  centerPin: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.accent,
  },
  moveBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  moveBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
