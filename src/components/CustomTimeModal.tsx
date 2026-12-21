import * as Haptics from 'expo-haptics';
import { Clock, Minus, Plus, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { pad2 } from '../utils/date';

interface CustomTimeModalProps {
  visible: boolean;
  initialHour: number;
  initialMinute: number;
  onClose: () => void;
  onSave: (hour: number, minute: number) => void;
}

export function CustomTimeModal({
  visible,
  initialHour,
  initialMinute,
  onClose,
  onSave,
}: CustomTimeModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);

  useEffect(() => {
    if (visible) {
      setHour(initialHour);
      setMinute(initialMinute);
    }
  }, [initialHour, initialMinute, visible]);

  if (!visible) return null;

  const adjustHour = (delta: number) => {
    void Haptics.selectionAsync();
    setHour((prev) => (prev + delta + 24) % 24);
  };

  const adjustMinute = (delta: number) => {
    void Haptics.selectionAsync();
    setMinute((prev) => (prev + delta + 60) % 60);
  };

  return (
    <View style={styles.backdrop} pointerEvents="auto">
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.accentBorder,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [
            styles.closeBtn,
            { backgroundColor: palette.background },
            pressed && styles.pressed,
          ]}
        >
          <X color={palette.textSecondary} size={18} />
        </Pressable>

        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: palette.accentSoft,
              borderColor: palette.accentBorder,
            },
          ]}
        >
          <Clock color={palette.accent} size={22} />
        </View>

        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {t('settings.customTimeTitle')}
        </Text>

        <View style={styles.pickerRow}>
          {/* Saat */}
          <View style={styles.col}>
            <Text style={[styles.colLabel, { color: palette.textSecondary }]}>
              {t('settings.hourLabel')}
            </Text>
            <Pressable
              onPress={() => adjustHour(1)}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Plus color={palette.accent} size={18} />
            </Pressable>
            <Text style={[styles.valueText, { color: palette.textPrimary }]}>
              {pad2(hour)}
            </Text>
            <Pressable
              onPress={() => adjustHour(-1)}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Minus color={palette.accent} size={18} />
            </Pressable>
          </View>

          <Text style={[styles.colon, { color: palette.accent }]}>:</Text>

          {/* Dakika */}
          <View style={styles.col}>
            <Text style={[styles.colLabel, { color: palette.textSecondary }]}>
              {t('settings.minuteLabel')}
            </Text>
            <Pressable
              onPress={() => adjustMinute(5)}
              onLongPress={() => adjustMinute(1)}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Plus color={palette.accent} size={18} />
            </Pressable>
            <Text style={[styles.valueText, { color: palette.textPrimary }]}>
              {pad2(minute)}
            </Text>
            <Pressable
              onPress={() => adjustMinute(-5)}
              onLongPress={() => adjustMinute(-1)}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Minus color={palette.accent} size={18} />
            </Pressable>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.cancelBtn,
              {
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.cancelText, { color: palette.textPrimary }]}>
              {t('common.cancel')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              onSave(hour, minute);
            }}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: palette.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.saveText, { color: palette.black }]}>
              {t('common.save')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9998,
    elevation: 9998,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radii.xxl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginVertical: spacing.xs,
  },
  col: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  colLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  stepBtn: {
    width: 56,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    minWidth: 56,
    textAlign: 'center',
  },
  colon: {
    fontSize: 32,
    fontWeight: '800',
    marginTop: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.xs,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
});
