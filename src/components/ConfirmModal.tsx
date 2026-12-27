import * as Haptics from 'expo-haptics';
import { AlertCircle } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Web (Simple Browser dahil), iOS ve Android'de birebir çalışan
 * koyu tema onay pop-up'ı (RN Web'de Alert.alert butonları çalışmadığı için).
 */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmText,
  destructive = true,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();

  if (!visible) return null;

  return (
    <View
      style={[styles.backdrop, { backgroundColor: palette.overlay }]}
      pointerEvents="auto"
    >
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: destructive
                ? palette.dangerSoft
                : palette.accentSoft,
              borderColor: destructive
                ? palette.danger
                : palette.accentBorder,
            },
          ]}
        >
          <AlertCircle
            color={destructive ? palette.danger : palette.accent}
            size={24}
            strokeWidth={2.2}
          />
        </View>

        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.message, { color: palette.textSecondary }]}>
          {message}
        </Text>

        <View style={styles.actions}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              onCancel();
            }}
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
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onConfirm();
            }}
            style={({ pressed }) => [
              styles.confirmBtn,
              {
                backgroundColor: destructive ? palette.danger : palette.accent,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.confirmText,
                {
                  color: destructive
                    ? palette.white
                    : palette.mode === 'dark'
                      ? palette.black
                      : palette.white,
                },
              ]}
            >
              {confirmText ?? t('common.ok')}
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xxl,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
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
  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
});
