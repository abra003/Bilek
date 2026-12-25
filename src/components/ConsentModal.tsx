import * as Haptics from 'expo-haptics';
import { BarChart3, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

interface ConsentModalProps {
  visible: boolean;
  onAllow: () => void;
  onDecline: () => void;
}

export function ConsentModal({
  visible,
  onAllow,
  onDecline,
}: ConsentModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDecline}
    >
      <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.surface,
              borderColor: palette.accentBorder,
            },
          ]}
        >
          <View
            style={[styles.iconWrap, { backgroundColor: palette.accentSoft }]}
          >
            <BarChart3 color={palette.accent} size={26} strokeWidth={2.2} />
          </View>

          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {t('consent.title')}
          </Text>

          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {t('consent.body')}
          </Text>

          <View
            style={[
              styles.privacyNote,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          >
            <ShieldCheck color={palette.accent} size={16} />
            <Text
              style={[styles.privacyNoteText, { color: palette.textSecondary }]}
            >
              {t('consent.privacyNote')}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                onDecline();
              }}
              style={({ pressed }) => [
                styles.declineBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.declineText, { color: palette.textSecondary }]}
              >
                {t('consent.decline')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAllow();
              }}
              style={({ pressed }) => [
                styles.allowBtn,
                { backgroundColor: palette.accent },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.allowText,
                  {
                    color:
                      palette.mode === 'dark' ? palette.black : palette.white,
                  },
                ]}
              >
                {t('consent.allow')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  privacyNote: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  privacyNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineText: {
    fontSize: 14,
    fontWeight: '600',
  },
  allowBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
