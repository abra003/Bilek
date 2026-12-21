import * as Haptics from 'expo-haptics';
import { AlertCircle } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme';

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

  if (!visible) return null;

  return (
    <View style={styles.backdrop} pointerEvents="auto">
      <View style={styles.card}>
        <View
          style={[
            styles.iconBadge,
            !destructive && styles.iconBadgeGold,
          ]}
        >
          <AlertCircle
            color={destructive ? colors.danger : colors.accent}
            size={24}
            strokeWidth={2.2}
          />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.actions}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              onCancel();
            }}
            style={({ pressed }) => [
              styles.cancelBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onConfirm();
            }}
            style={({ pressed }) => [
              styles.confirmBtn,
              destructive ? styles.confirmBtnDanger : styles.confirmBtnGold,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.confirmText,
                !destructive && styles.confirmTextDark,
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
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeGold: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDanger: {
    backgroundColor: colors.danger,
  },
  confirmBtnGold: {
    backgroundColor: colors.accent,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  confirmTextDark: {
    color: colors.black,
  },
  pressed: {
    opacity: 0.84,
  },
});
