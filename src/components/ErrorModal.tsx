import * as Haptics from 'expo-haptics';
import { AlertTriangle, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import type { AppErrorInfo } from '../utils/error';

interface ErrorModalOverlayProps {
  error: AppErrorInfo | null;
  onDismiss: () => void;
}

/**
 * İç içe RN <Modal> çakışmalarını önlemek için mutlak konumlu (overlay)
 * lüks koyu tema hata pop-up bileşeni. Hem ekran üstünde hem AddWatchModal içinde
 * sorunsuz görünür.
 */
export function ErrorModalOverlay({
  error,
  onDismiss,
}: ErrorModalOverlayProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (error) {
      Keyboard.dismiss();
    }
  }, [error]);

  if (!error) return null;

  const handleClose = () => {
    void Haptics.selectionAsync();
    onDismiss();
  };

  return (
    <View style={styles.backdrop} pointerEvents="auto">
      <View style={styles.card}>
        <Pressable
          onPress={handleClose}
          hitSlop={10}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        >
          <X color={colors.textSecondary} size={18} />
        </Pressable>

        <View style={styles.iconBadge}>
          <AlertTriangle color={colors.danger} size={26} strokeWidth={2.2} />
        </View>

        <Text style={styles.title}>{error.title}</Text>
        <Text style={styles.message}>{error.userMessage}</Text>

        {error.technicalDetail ? (
          <View style={styles.techBox}>
            <Text style={styles.techLabel}>{t('errors.technicalLabel')}</Text>
            <ScrollView
              style={styles.techScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.techText} selectable>
                {error.technicalDetail}
              </Text>
            </ScrollView>
          </View>
        ) : null}

        <Pressable
          onPress={handleClose}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{t('common.ok')}</Text>
        </Pressable>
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
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.35)',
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
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  techBox: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  techLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  techScroll: {
    maxHeight: 110,
  },
  techText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#F8A5A0',
    fontFamily: 'monospace',
  },
  button: {
    width: '100%',
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.black,
  },
  pressed: {
    opacity: 0.85,
  },
});
