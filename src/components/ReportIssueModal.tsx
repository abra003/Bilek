import * as Haptics from 'expo-haptics';
import { Bug, CheckCircle2, Send, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import appJson from '../../app.json';
import { radii, spacing } from '../constants/theme';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ReportIssueModal({ visible, onClose }: ReportIssueModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const { showError } = useErrorModal();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!visible) return null;

  const handleClose = () => {
    if (sending) return;
    setSent(false);
    onClose();
  };

  const handleSend = async () => {
    Keyboard.dismiss();
    const trimmed = message.trim();
    if (!trimmed) {
      showError(new Error(t('settings.reportIssueEmpty')));
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.from('bug_reports').insert({
        message: trimmed,
        platform: `${Platform.OS} (${String(Platform.Version)})`,
        app_version: appJson.expo.version,
      });

      if (error) {
        showError(error);
        return;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage('');
      setSent(true);
      setTimeout(() => {
        setSent(false);
        onClose();
      }, 1300);
    } catch (error) {
      showError(error);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.backdrop} pointerEvents="auto">
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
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

        {sent ? (
          <View style={styles.sentWrap}>
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: palette.successSoft,
                  borderColor: 'rgba(52,199,89,0.35)',
                },
              ]}
            >
              <CheckCircle2 color={palette.success} size={24} />
            </View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {t('settings.reportIssueSuccess')}
            </Text>
          </View>
        ) : (
          <>
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
              ]}
            >
              <Bug color={palette.accent} size={22} />
            </View>

            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {t('settings.reportIssueTitle')}
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                },
              ]}
              value={message}
              onChangeText={setMessage}
              placeholder={t('settings.reportIssuePlaceholder')}
              placeholderTextColor={palette.textTertiary}
              multiline
              textAlignVertical="top"
              editable={!sending}
            />

            <View style={styles.actions}>
              <Pressable
                onPress={handleClose}
                disabled={sending}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.cancelText, { color: palette.textPrimary }]}
                >
                  {t('common.cancel')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSend()}
                disabled={sending}
                style={({ pressed }) => [
                  styles.sendBtn,
                  { backgroundColor: palette.accent },
                  (pressed || sending) && styles.pressed,
                ]}
              >
                {sending ? (
                  <ActivityIndicator color={palette.black} size="small" />
                ) : (
                  <>
                    <Send color={palette.black} size={15} />
                    <Text style={[styles.sendText, { color: palette.black }]}>
                      {t('settings.reportIssueSend')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </>
        )}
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
    maxWidth: 370,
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
  sentWrap: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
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
  input: {
    width: '100%',
    minHeight: 110,
    maxHeight: 160,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    fontSize: 14,
    lineHeight: 20,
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
  sendBtn: {
    flex: 1,
    height: 46,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sendText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
});
