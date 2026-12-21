import { Check, Trash2 } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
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
  compact = false,
}: WatchCardProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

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
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: selected ? palette.accent : palette.border,
          },
          compact && styles.cardCompact,
          selected && { backgroundColor: palette.accentSoft },
          pressed && styles.cardPressed,
        ]}
      >
        <View style={[styles.media, compact && styles.mediaCompact]}>
          <WatchImage
            uri={watch.photo_url}
            dialColor={watch.dial_color}
            placeholderSize={compact ? 58 : 72}
          />

          {selected ? (
            <View style={styles.selectedBadge}>
              <Check color={colors.black} size={14} strokeWidth={3} />
            </View>
          ) : null}

          {onDelete ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              hitSlop={8}
              style={({ pressed }) => [
                styles.deleteButton,
                pressed && styles.cardPressed,
              ]}
            >
              <Trash2 color={colors.textSecondary} size={14} strokeWidth={2} />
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
    textTransform: 'uppercase',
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
});
