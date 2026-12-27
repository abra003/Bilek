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
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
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
  const { palette } = useTheme();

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
    <View
      style={[styles.backdrop, { backgroundColor: palette.overlay }]}
      pointerEvents="auto"
    >
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.danger },
        ]}
      >
        <Pressable
          onPress={handleClose}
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
              backgroundColor: palette.dangerSoft,
              borderColor: palette.danger,
            },
          ]}
        >
          <AlertTriangle color={palette.danger} size={26} strokeWidth={2.2} />
        </View>

        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {error.title}
        </Text>
        <Text style={[styles.message, { color: palette.textSecondary }]}>
          {error.userMessage}
        </Text>

        {error.technicalDetail ? (
          <View
            style={[
              styles.techBox,
              {
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.techLabel, { color: palette.textTertiary }]}>
              {t('errors.technicalLabel')}
            </Text>
            <ScrollView
              style={styles.techScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.techText, { color: palette.danger }]} selectable>
                {error.technicalDetail}
              </Text>
            </ScrollView>
          </View>
        ) : null}

        <Pressable
          onPress={handleClose}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: palette.accent },
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color:
                  palette.mode === 'dark' ? palette.black : palette.white,
              },
            ]}
          >
            {t('common.ok')}
          </Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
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
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  techBox: {
    width: '100%',
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 6,
  },
  techLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  techScroll: {
    maxHeight: 110,
  },
  techText: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'monospace',
  },
  button: {
    width: '100%',
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
