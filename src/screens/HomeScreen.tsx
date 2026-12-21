import * as Haptics from 'expo-haptics';
import {
  Bell,
  BellOff,
  CalendarClock,
  CheckCircle2,
  Plus,
  RefreshCw,
  Trash2,
  Watch as WatchIcon,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AddWatchModal } from '../components/AddWatchModal';
import { BackdateLogModal } from '../components/BackdateLogModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { WatchCard } from '../components/WatchCard';
import { WatchImage } from '../components/WatchImage';
import { colors, radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage } from '../i18n';
import {
  formatReminderTime,
  type ReminderSettings,
} from '../lib/notifications';
import type { Watch, WatchInput, WristLog } from '../types';

interface HomeScreenProps {
  watches: Watch[];
  logs: WristLog[];
  todayLogs: WristLog[];
  loading: boolean;
  reminder: ReminderSettings;
  onRefresh: () => Promise<void>;
  onLogWatch: (watchId: string, loggedDate?: string) => Promise<void>;
  onReplaceTodayWatch: (oldLogId: string, newWatchId: string) => Promise<void>;
  onRemoveLog: (logId: string) => Promise<void>;
  onAddWatch: (input: WatchInput) => Promise<void>;
  onOpenSettings: () => void;
}

type SelectionMode =
  | { type: 'none' }
  | { type: 'addSecond' }
  | { type: 'replace'; logId: string };

export function HomeScreen({
  watches,
  logs,
  todayLogs,
  loading,
  reminder,
  onRefresh,
  onLogWatch,
  onReplaceTodayWatch,
  onRemoveLog,
  onAddWatch,
  onOpenSettings,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { palette } = useTheme();
  const language = getCurrentLanguage();

  const [refreshing, setRefreshing] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>({
    type: 'none',
  });
  const [recentlyLoggedId, setRecentlyLoggedId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [backdateModalVisible, setBackdateModalVisible] = useState(false);
  const [removingLog, setRemovingLog] = useState<WristLog | null>(null);
  void language;

  const watchMap = useMemo(
    () => new Map(watches.map((w) => [w.id, w])),
    [watches]
  );

  const loggedWatchIds = useMemo(
    () => new Set(todayLogs.map((l) => l.watch_id)),
    [todayLogs]
  );

  const showToast = (message: string) => {
    setToastText(message);
    setTimeout(() => {
      setToastText((current) => (current === message ? null : current));
    }, 1800);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePickWatch = async (watch: Watch) => {
    try {
      if (selectionMode.type === 'replace') {
        await onReplaceTodayWatch(selectionMode.logId, watch.id);
        setSelectionMode({ type: 'none' });
      } else {
        await onLogWatch(watch.id);
        setSelectionMode({ type: 'none' });
      }

      setRecentlyLoggedId(watch.id);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`${t('home.savedToast')} • ${watch.name}`);

      setTimeout(() => {
        setRecentlyLoggedId((curr) => (curr === watch.id ? null : curr));
      }, 700);
    } catch (error) {
      showError(error);
    }
  };

  const handleConfirmRemove = (log: WristLog) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRemovingLog(log);
  };

  const hasLoggedToday = todayLogs.length > 0;
  const showPickerGrid =
    watches.length > 0 && (!hasLoggedToday || selectionMode.type !== 'none');

  const pickerWatches =
    selectionMode.type === 'addSecond'
      ? watches.filter((w) => !loggedWatchIds.has(w.id))
      : watches;

  // 2 sütunlu grid için çiftlere böl
  const watchRows = useMemo(() => {
    const rows: Watch[][] = [];
    for (let i = 0; i < pickerWatches.length; i += 2) {
      rows.push(pickerWatches.slice(i, i + 2));
    }
    return rows;
  }, [pickerWatches]);

  return (
    <View style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
      >
        {/* Üst Başlık ve Günlük Bildirim Durumu */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {hasLoggedToday ? t('home.loggedTitle') : t('home.title')}
            </Text>
          </View>
          <Pressable
            onPress={onOpenSettings}
            style={({ pressed }) => [
              styles.reminderPill,
              reminder.enabled && styles.reminderPillActive,
              pressed && styles.pressed,
            ]}
          >
            {reminder.enabled ? (
              <Bell color={colors.accent} size={14} strokeWidth={2.2} />
            ) : (
              <BellOff color={colors.textSecondary} size={14} strokeWidth={2} />
            )}
            <Text
              style={[
                styles.reminderPillText,
                reminder.enabled && styles.reminderPillTextActive,
              ]}
            >
              {reminder.enabled
                ? formatReminderTime(reminder.hour, reminder.minute)
                : t('home.reminderOff')}
            </Text>
          </Pressable>
        </View>

        {/* Onay Toast'u */}
        {toastText ? (
          <View style={styles.toast}>
            <CheckCircle2 color={colors.success} size={16} strokeWidth={2.4} />
            <Text style={styles.toastText} numberOfLines={1}>
              {toastText}
            </Text>
          </View>
        ) : null}

        {loading && watches.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.accent} size="large" />
          </View>
        ) : watches.length === 0 ? (
          /* Boş Koleksiyon Durumu */
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <WatchIcon color={colors.accent} size={32} strokeWidth={1.6} />
            </View>
            <Text style={styles.emptyTitle}>{t('home.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('home.emptyBody')}</Text>
            <Pressable
              onPress={() => setAddModalVisible(true)}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Plus color={colors.black} size={18} strokeWidth={2.6} />
              <Text style={styles.primaryButtonText}>
                {t('home.addFirstWatch')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Bugün Seçilen Saat Kartları */}
            {hasLoggedToday ? (
              <View style={styles.loggedSection}>
                {todayLogs.map((log, index) => {
                  const watch = watchMap.get(log.watch_id);
                  if (!watch) return null;

                  return (
                    <View key={log.id} style={styles.heroCard}>
                      <View style={styles.heroTopRow}>
                        <View style={styles.heroMedia}>
                          <WatchImage
                            uri={watch.photo_url}
                            dialColor={watch.dial_color}
                            placeholderSize={76}
                          />
                        </View>

                        <View style={styles.heroInfo}>
                          <View style={styles.badgeRow}>
                            <CheckCircle2
                              color={colors.accent}
                              size={14}
                              strokeWidth={2.4}
                            />
                            <Text style={styles.heroBadgeText}>
                              {todayLogs.length > 1
                                ? `#${index + 1}`
                                : t('home.savedToast')}
                            </Text>
                          </View>

                          {watch.brand ? (
                            <Text style={styles.heroBrand} numberOfLines={1}>
                              {watch.brand}
                            </Text>
                          ) : null}
                          <Text style={styles.heroName} numberOfLines={2}>
                            {watch.name}
                          </Text>
                          {watch.nickname ? (
                            <Text style={styles.heroNickname} numberOfLines={1}>
                              “{watch.nickname}”
                            </Text>
                          ) : null}

                          <View style={styles.heroTagRow}>
                            {watch.dial_color ? (
                              <View
                                style={[
                                  styles.colorDot,
                                  { backgroundColor: watch.dial_color },
                                ]}
                              />
                            ) : null}
                            <Text style={styles.heroTag}>
                              {t(STYLE_TAG_I18N_KEY[watch.style_tag] ?? 'styles.daily')}
                              {watch.reference_number
                                ? ` · ${watch.reference_number}`
                                : ''}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.heroActions}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setSelectionMode({ type: 'replace', logId: log.id });
                          }}
                          style={({ pressed }) => [
                            styles.secondaryBtn,
                            pressed && styles.pressed,
                          ]}
                        >
                          <RefreshCw color={colors.textPrimary} size={15} />
                          <Text style={styles.secondaryBtnText}>
                            {t('home.replace')}
                          </Text>
                        </Pressable>

                        {todayLogs.length > 1 ? (
                          <Pressable
                            onPress={() => handleConfirmRemove(log)}
                            style={({ pressed }) => [
                              styles.iconDangerBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Trash2 color={colors.danger} size={16} />
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}

                {/* 2. Saat Ekle Butonu */}
                {todayLogs.length < 2 &&
                watches.length > todayLogs.length &&
                selectionMode.type === 'none' ? (
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectionMode({ type: 'addSecond' });
                    }}
                    style={({ pressed }) => [
                      styles.addSecondBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Plus color={colors.accent} size={18} strokeWidth={2.4} />
                    <Text style={styles.addSecondBtnText}>
                      {t('home.addSecond')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Tek Dokunuşlu Saat Seçim Izgarası */}
            {showPickerGrid ? (
              <View style={styles.pickerSection}>
                <View style={styles.pickerHeader}>
                  <Text style={styles.pickerTitle}>
                    {selectionMode.type === 'addSecond'
                      ? t('home.pickSecondTitle')
                      : selectionMode.type === 'replace'
                        ? t('home.pickReplaceTitle')
                        : t('home.tapHint')}
                  </Text>
                  {selectionMode.type !== 'none' ? (
                    <Pressable
                      onPress={() => setSelectionMode({ type: 'none' })}
                      hitSlop={8}
                    >
                      <Text style={styles.cancelLink}>
                        {t('home.cancelSelection')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.grid}>
                  {watchRows.map((row, rowIndex) => (
                    <View key={rowIndex} style={styles.gridRow}>
                      {row.map((watch) => (
                        <WatchCard
                          key={watch.id}
                          watch={watch}
                          selected={loggedWatchIds.has(watch.id)}
                          justLogged={recentlyLoggedId === watch.id}
                          onPress={() => void handlePickWatch(watch)}
                        />
                      ))}
                      {row.length === 1 ? <View style={styles.spacer} /> : null}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Geçmiş Güne Saat Ekle (Streak Sayılmaz) */}
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setBackdateModalVisible(true);
              }}
              style={({ pressed }) => [
                styles.backdateBtn,
                pressed && styles.pressed,
              ]}
            >
              <CalendarClock color={colors.textSecondary} size={16} />
              <Text style={styles.backdateBtnText}>
                {t('home.backdateButton')}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <AddWatchModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSave={onAddWatch}
      />

      <BackdateLogModal
        visible={backdateModalVisible}
        watches={watches}
        logs={logs}
        onClose={() => setBackdateModalVisible(false)}
        onLogWatchForDate={async (watchId, loggedDate) => {
          await onLogWatch(watchId, loggedDate);
        }}
        onRemoveLog={onRemoveLog}
      />

      <ConfirmModal
        visible={removingLog !== null}
        title={t('common.delete')}
        message={t('home.removeLogConfirm')}
        confirmText={t('common.delete')}
        onCancel={() => setRemovingLog(null)}
        onConfirm={() => {
          const target = removingLog;
          setRemovingLog(null);
          if (target) {
            void onRemoveLog(target.id);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: 2,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  reminderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
  },
  reminderPillActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  reminderPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  reminderPillTextActive: {
    color: colors.accent,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.35)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  toastText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  loadingWrap: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxxl,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  primaryButton: {
    height: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryButtonText: {
    color: colors.black,
    fontSize: 15,
    fontWeight: '700',
  },
  loggedSection: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    padding: spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  heroMedia: {
    width: 96,
    height: 96,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: '#121216',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroInfo: {
    flex: 1,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroBrand: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  heroNickname: {
    fontSize: 13,
    fontStyle: 'italic',
    color: colors.accent,
  },
  heroTagRow: {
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
  heroTag: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  iconDangerBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,69,58,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSecondBtn: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  addSecondBtnText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  pickerSection: {
    gap: spacing.md,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  cancelLink: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  grid: {
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  spacer: {
    flex: 1,
  },
  backdateBtn: {
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  backdateBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.84,
  },
});
