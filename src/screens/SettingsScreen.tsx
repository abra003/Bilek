import * as Haptics from 'expo-haptics';
import {
  Bell,
  Bug,
  Clock,
  Download,
  Globe,
  LogOut,
  Palette,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import appJson from '../../app.json';
import { ConfirmModal } from '../components/ConfirmModal';
import { CustomTimeModal } from '../components/CustomTimeModal';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { ThemePickerModal } from '../components/ThemePickerModal';
import { radii, spacing } from '../constants/theme';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage, setAppLanguage } from '../i18n';
import {
  getAnonymousStatsConsent,
  setAnonymousStatsConsent,
} from '../lib/analyticsConsent';
import { exportCollectionData } from '../lib/exportData';
import {
  formatReminderTime,
  type ReminderSettings,
} from '../lib/notifications';
import type { SupportedLanguage, Watch, WristLog } from '../types';

const REMINDER_PRESETS: readonly { hour: number; minute: number }[] = [
  { hour: 8, minute: 0 },
  { hour: 9, minute: 0 },
  { hour: 10, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 20, minute: 0 },
];

interface SettingsScreenProps {
  userEmail: string | null;
  isAnonymous: boolean;
  reminder: ReminderSettings;
  watches: Watch[];
  logs: WristLog[];
  onToggleReminder: (enabled: boolean) => Promise<void>;
  onSelectReminderTime: (hour: number, minute: number) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsScreen({
  userEmail,
  isAnonymous,
  reminder,
  watches,
  logs,
  onToggleReminder,
  onSelectReminderTime,
  onSignOut,
}: SettingsScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { themeId, palette } = useTheme();
  const [updatingReminder, setUpdatingReminder] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'json' | null>(
    null
  );
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);
  const [customTimeModalVisible, setCustomTimeModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [themePickerVisible, setThemePickerVisible] = useState(false);
  const [shareStats, setShareStats] = useState(false);

  useEffect(() => {
    void getAnonymousStatsConsent().then((status) => {
      setShareStats(status === 'granted');
    });
  }, []);

  const handleToggleShareStats = async (next: boolean) => {
    void Haptics.selectionAsync();
    setShareStats(next);
    await setAnonymousStatsConsent(next ? 'granted' : 'denied');
  };
  const currentLang = getCurrentLanguage();

  const isCustomTimeSelected = !REMINDER_PRESETS.some(
    (preset) =>
      preset.hour === reminder.hour && preset.minute === reminder.minute
  );

  const handleLanguage = async (lang: SupportedLanguage) => {
    if (lang === currentLang) return;
    void Haptics.selectionAsync();
    await setAppLanguage(lang);
  };

  const handleOpenThemePicker = () => {
    void Haptics.selectionAsync();
    setThemePickerVisible(true);
  };

  const handleToggleReminder = async (next: boolean) => {
    setUpdatingReminder(true);
    void Haptics.selectionAsync();
    try {
      await onToggleReminder(next);
    } finally {
      setUpdatingReminder(false);
    }
  };

  const handlePickTime = async (hour: number, minute: number) => {
    setUpdatingReminder(true);
    void Haptics.selectionAsync();
    try {
      await onSelectReminderTime(hour, minute);
    } finally {
      setUpdatingReminder(false);
    }
  };

  const confirmSignOut = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSignOutModalVisible(true);
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (exportingFormat !== null) return;
    void Haptics.selectionAsync();
    setExportingFormat(format);
    try {
      await exportCollectionData(format, watches, logs);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showError(error);
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {t('settings.title')}
        </Text>

        {/* Günlük Bildirim */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Bell color={palette.accent} size={17} />
            <Text
              style={[styles.sectionTitle, { color: palette.textSecondary }]}
            >
              {t('settings.notificationsSection')}
            </Text>
          </View>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.switchRow}>
              <View style={styles.switchMeta}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {t('settings.enableReminder')}
                </Text>
                <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                  {reminder.enabled
                    ? t('home.reminderOn', {
                        time: formatReminderTime(
                          reminder.hour,
                          reminder.minute
                        ),
                      })
                    : t('home.reminderOff')}
                </Text>
              </View>
              <Switch
                value={reminder.enabled}
                onValueChange={(value) => void handleToggleReminder(value)}
                disabled={updatingReminder}
                trackColor={{
                  false: '#2C2C34',
                  true: palette.accentBorder,
                }}
                thumbColor={
                  reminder.enabled ? palette.accent : palette.textSecondary
                }
              />
            </View>

            <View
              style={[styles.divider, { backgroundColor: palette.border }]}
            />

            <Text style={[styles.timeLabel, { color: palette.textSecondary }]}>
              {t('settings.reminderTime')}
            </Text>
            <View style={styles.timeRow}>
              {REMINDER_PRESETS.map((preset) => {
                const selected =
                  reminder.hour === preset.hour &&
                  reminder.minute === preset.minute;
                return (
                  <Pressable
                    key={`${preset.hour}:${preset.minute}`}
                    disabled={updatingReminder}
                    onPress={() =>
                      void handlePickTime(preset.hour, preset.minute)
                    }
                    style={({ pressed }) => [
                      styles.timeChip,
                      {
                        backgroundColor: selected
                          ? palette.accentSoft
                          : palette.background,
                        borderColor: selected
                          ? palette.accent
                          : palette.border,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.timeChipText,
                        {
                          color: selected
                            ? palette.accent
                            : palette.textSecondary,
                        },
                      ]}
                    >
                      {formatReminderTime(preset.hour, preset.minute)}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                disabled={updatingReminder}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setCustomTimeModalVisible(true);
                }}
                style={({ pressed }) => [
                  styles.timeChip,
                  styles.customTimeChip,
                  {
                    backgroundColor: isCustomTimeSelected
                      ? palette.accentSoft
                      : palette.background,
                    borderColor: isCustomTimeSelected
                      ? palette.accent
                      : palette.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Clock
                  color={
                    isCustomTimeSelected
                      ? palette.accent
                      : palette.textSecondary
                  }
                  size={13}
                />
                <Text
                  style={[
                    styles.timeChipText,
                    {
                      color: isCustomTimeSelected
                        ? palette.accent
                        : palette.textSecondary,
                    },
                  ]}
                >
                  {isCustomTimeSelected
                    ? `${t('settings.customTime')} · ${formatReminderTime(
                        reminder.hour,
                        reminder.minute
                      )}`
                    : t('settings.customTime')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Gizlilik / Anonim İstatistikler */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ShieldCheck color={palette.accent} size={17} />
            <Text
              style={[styles.sectionTitle, { color: palette.textSecondary }]}
            >
              {t('settings.privacySection')}
            </Text>
          </View>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: spacing.md }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {t('settings.shareAnonymousStats')}
                </Text>
                <Text
                  style={[
                    styles.rowSub,
                    { color: palette.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t('settings.shareAnonymousStatsHint')}
                </Text>
              </View>
              <Switch
                value={shareStats}
                onValueChange={(next) => void handleToggleShareStats(next)}
                trackColor={{
                  false: palette.surfaceElevated,
                  true: palette.accentBorder,
                }}
                thumbColor={shareStats ? palette.accent : palette.textSecondary}
              />
            </View>
          </View>
        </View>

        {/* Yedekleme */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Download color={palette.accent} size={17} />
            <Text
              style={[styles.sectionTitle, { color: palette.textSecondary }]}
            >
              {t('settings.backupSection')}
            </Text>
          </View>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
              {t('settings.exportHint')}
            </Text>
            <View style={styles.exportRow}>
              <Pressable
                onPress={() => void handleExport('csv')}
                disabled={exportingFormat !== null}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                {exportingFormat === 'csv' ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : (
                  <Download color={palette.accent} size={15} />
                )}
                <Text
                  style={[styles.exportBtnText, { color: palette.textPrimary }]}
                  numberOfLines={1}
                >
                  {t('settings.exportCsv')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleExport('json')}
                disabled={exportingFormat !== null}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                {exportingFormat === 'json' ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : (
                  <Download color={palette.accent} size={15} />
                )}
                <Text
                  style={[styles.exportBtnText, { color: palette.textPrimary }]}
                  numberOfLines={1}
                >
                  {t('settings.exportJson')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Hesap */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User color={palette.accent} size={17} />
            <Text
              style={[styles.sectionTitle, { color: palette.textSecondary }]}
            >
              {t('settings.accountSection')}
            </Text>
          </View>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.accountRow}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {isAnonymous
                  ? t('settings.guestAccount')
                  : t('settings.signedInAs')}
              </Text>
              {userEmail ? (
                <Text
                  style={[styles.rowSub, { color: palette.textSecondary }]}
                  numberOfLines={1}
                >
                  {userEmail}
                </Text>
              ) : null}
            </View>

            <View
              style={[styles.divider, { backgroundColor: palette.border }]}
            />

            <Pressable
              onPress={confirmSignOut}
              style={({ pressed }) => [
                styles.signOutBtn,
                { backgroundColor: palette.dangerSoft },
                pressed && styles.pressed,
              ]}
            >
              <LogOut color={palette.danger} size={18} />
              <Text style={[styles.signOutText, { color: palette.danger }]}>
                {t('settings.signOut')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setReportModalVisible(true);
              }}
              style={({ pressed }) => [
                styles.reportBtn,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Bug color={palette.accent} size={17} />
              <Text style={[styles.reportText, { color: palette.textPrimary }]}>
                {t('settings.reportIssue')}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={[styles.versionText, { color: palette.textTertiary }]}>
          {t('settings.version', { version: appJson.expo.version })}
        </Text>
      </ScrollView>

      {/* Sağ altta yan yana Dil & Tema yüzen kapsül baloncuğu */}
      <View
        style={[
          styles.floatingPill,
          {
            backgroundColor: palette.surface,
            borderColor: palette.accentBorder,
          },
        ]}
      >
        <Pressable
          onPress={() =>
            void handleLanguage(currentLang === 'tr' ? 'en' : 'tr')
          }
          accessibilityLabel={t('settings.languageSection')}
          style={({ pressed }) => [
            styles.pillHalf,
            pressed && styles.pressed,
          ]}
        >
          <Globe color={palette.accent} size={15} strokeWidth={2.2} />
          <Text style={[styles.pillText, { color: palette.accent }]}>
            {currentLang.toUpperCase()}
          </Text>
        </Pressable>

        <View
          style={[styles.pillDivider, { backgroundColor: palette.border }]}
        />

        <Pressable
          onPress={handleOpenThemePicker}
          accessibilityLabel="Theme"
          style={({ pressed }) => [
            styles.pillHalf,
            pressed && styles.pressed,
          ]}
        >
          <Palette color={palette.accent} size={15} strokeWidth={2.2} />
          <Text style={[styles.pillText, { color: palette.accent }]}>
            {t(`settings.themes.${themeId}`)}
          </Text>
        </Pressable>
      </View>

      <ConfirmModal
        visible={signOutModalVisible}
        title={t('settings.signOut')}
        message={
          isAnonymous
            ? t('settings.guestSignOutWarning')
            : t('settings.signOutConfirm')
        }
        confirmText={t('settings.signOut')}
        onCancel={() => setSignOutModalVisible(false)}
        onConfirm={() => {
          setSignOutModalVisible(false);
          void onSignOut();
        }}
      />

      <CustomTimeModal
        visible={customTimeModalVisible}
        initialHour={reminder.hour}
        initialMinute={reminder.minute}
        onClose={() => setCustomTimeModalVisible(false)}
        onSave={(hour, minute) => {
          setCustomTimeModalVisible(false);
          void handlePickTime(hour, minute);
        }}
      />

      <ThemePickerModal
        visible={themePickerVisible}
        onClose={() => setThemePickerVisible(false)}
      />

      <ReportIssueModal
        visible={reportModalVisible}
        onClose={() => setReportModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: 2,
    paddingBottom: 96,
    gap: spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchMeta: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 13,
  },
  divider: {
    height: 1,
  },
  timeLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  customTimeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  accountRow: {
    gap: 2,
  },
  exportRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.28)',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  reportText: {
    fontSize: 14,
    fontWeight: '600',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: spacing.sm,
  },
  floatingPill: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  pillHalf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    height: '100%',
  },
  pillDivider: {
    width: 1,
    height: 22,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.84,
  },
});
