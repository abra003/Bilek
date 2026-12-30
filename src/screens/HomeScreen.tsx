import * as Haptics from 'expo-haptics';
import {
  Bell,
  BellOff,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Dices,
  Flame,
  Plus,
  RefreshCw,
  Shuffle,
  StickyNote,
  Trash2,
  Watch as WatchIcon,
  Wrench,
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
  TextInput,
  View,
} from 'react-native';
import { AddWatchModal } from '../components/AddWatchModal';
import { BackdateLogModal } from '../components/BackdateLogModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { WatchCard } from '../components/WatchCard';
import { WatchImage } from '../components/WatchImage';
import { radii, spacing } from '../constants/theme';
import { STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage } from '../i18n';
import {
  formatReminderTime,
  type ReminderSettings,
} from '../lib/notifications';
import type { Watch, WatchInput, WristLog } from '../types';
import { addDays, computeStreaks, parseLocalDate, toLocalDateString } from '../utils/date';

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
  onUpdateLogNote: (logId: string, note: string | null) => Promise<void>;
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
  onUpdateLogNote,
  onAddWatch,
  onOpenSettings,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { palette } = useTheme();
  const accentButtonTextColor =
    palette.mode === 'dark' ? palette.black : palette.white;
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
  const [editingNoteLogId, setEditingNoteLogId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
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

  const handleStartEditNote = (log: WristLog) => {
    void Haptics.selectionAsync();
    setEditingNoteLogId(log.id);
    setNoteDraft(log.note ?? '');
  };

  const handleSaveNote = async (logId: string) => {
    if (savingNote) return;
    setSavingNote(true);
    try {
      const trimmed = noteDraft.trim();
      await onUpdateLogNote(logId, trimmed.length > 0 ? trimmed : null);
      setEditingNoteLogId(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showError(error);
    } finally {
      setSavingNote(false);
    }
  };

  const hasLoggedToday = todayLogs.length > 0;
  const showPickerGrid =
    watches.length > 0 && (!hasLoggedToday || selectionMode.type !== 'none');

  const { currentStreak, weekActiveDays } = useMemo(() => {
    const validIds = new Set(watches.map((w) => w.id));
    const valid = logs.filter((l) => validIds.has(l.watch_id));
    const streakDates = [
      ...new Set(
        valid.filter((l) => !l.is_backdated).map((l) => l.logged_date)
      ),
    ];
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const mondayStr = toLocalDateString(addDays(now, -diffToMonday));
    const todayStr = toLocalDateString(now);
    const weekDates = new Set(
      valid
        .filter((l) => l.logged_date >= mondayStr && l.logged_date <= todayStr)
        .map((l) => l.logged_date)
    );
    const streaks = computeStreaks(streakDates, todayStr);
    return {
      currentStreak: streaks.currentStreak,
      weekActiveDays: weekDates.size,
    };
  }, [watches, logs]);

  const serviceAlerts = useMemo(() => {
    const todayStr = toLocalDateString();
    const todayMs = parseLocalDate(todayStr).getTime();
    const alerts: { watch: Watch; overdue: boolean }[] = [];
    for (const w of watches) {
      if (
        !w.last_service_date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(w.last_service_date) ||
        !w.service_interval_months ||
        w.service_interval_months <= 0
      ) {
        continue;
      }
      const due = parseLocalDate(w.last_service_date);
      due.setMonth(due.getMonth() + w.service_interval_months);
      const diffDays = Math.round((due.getTime() - todayMs) / 86_400_000);
      if (diffDays < 0) {
        alerts.push({ watch: w, overdue: true });
      } else if (diffDays <= 30) {
        alerts.push({ watch: w, overdue: false });
      }
    }
    return alerts;
  }, [watches]);

  const pickerWatches = useMemo(
    () =>
      selectionMode.type === 'addSecond'
        ? watches.filter((w) => !loggedWatchIds.has(w.id))
        : watches,
    [selectionMode.type, watches, loggedWatchIds]
  );

  const [suggestedWatchId, setSuggestedWatchId] = useState<string | null>(null);

  const lastWornByWatch = useMemo(() => {
    const map = new Map<string, string>();
    for (const log of logs) {
      const existing = map.get(log.watch_id);
      if (!existing || log.logged_date > existing) {
        map.set(log.watch_id, log.logged_date);
      }
    }
    return map;
  }, [logs]);

  const longestWaitingWatch = useMemo(() => {
    if (pickerWatches.length === 0) return null;
    let best: Watch | null = null;
    let bestDate: string | null = null;

    for (const w of pickerWatches) {
      const lastDate = lastWornByWatch.get(w.id) ?? null;
      if (lastDate === null) {
        return w;
      }
      if (bestDate === null || lastDate < bestDate) {
        best = w;
        bestDate = lastDate;
      }
    }
    return best;
  }, [pickerWatches, lastWornByWatch]);

  const activeSuggestion = useMemo(() => {
    if (!suggestedWatchId) return null;
    const found = pickerWatches.find((w) => w.id === suggestedWatchId) ?? null;
    if (!found) return null;
    const lastDate = lastWornByWatch.get(found.id) ?? null;
    let daysWaiting: number | null = null;
    if (lastDate) {
      const diffMs =
        parseLocalDate(toLocalDateString()).getTime() -
        parseLocalDate(lastDate).getTime();
      daysWaiting = Math.max(0, Math.round(diffMs / 86_400_000));
    }
    return { watch: found, daysWaiting };
  }, [suggestedWatchId, pickerWatches, lastWornByWatch]);

  const handleOpenSuggestion = () => {
    if (!longestWaitingWatch) return;
    void Haptics.selectionAsync();
    if (suggestedWatchId === longestWaitingWatch.id) {
      setSuggestedWatchId(null);
      return;
    }
    setSuggestedWatchId(longestWaitingWatch.id);
  };

  const handleShuffleSuggestion = () => {
    if (pickerWatches.length < 2) return;
    void Haptics.selectionAsync();
    const candidates = pickerWatches.filter((w) => w.id !== suggestedWatchId);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) {
      setSuggestedWatchId(pick.id);
    }
  };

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
            tintColor={palette.accent}
            colors={[palette.accent]}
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
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
              reminder.enabled && {
                backgroundColor: palette.accentSoft,
                borderColor: palette.accentBorder,
              },
              pressed && styles.pressed,
            ]}
          >
            {reminder.enabled ? (
              <Bell color={palette.accent} size={14} strokeWidth={2.2} />
            ) : (
              <BellOff color={palette.textSecondary} size={14} strokeWidth={2} />
            )}
            <Text
              style={[
                styles.reminderPillText,
                { color: palette.textSecondary },
                reminder.enabled && { color: palette.accent },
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
          <View
            style={[
              styles.toast,
              {
                backgroundColor: palette.successSoft,
                borderColor: palette.success,
              },
            ]}
          >
            <CheckCircle2 color={palette.success} size={16} strokeWidth={2.4} />
            <Text
              style={[styles.toastText, { color: palette.textPrimary }]}
              numberOfLines={1}
            >
              {toastText}
            </Text>
          </View>
        ) : null}

        {/* Günün Özeti Şeridi (Seri • Bu Hafta • Koleksiyon) */}
        {watches.length > 0 ? (
          <View
            style={[
              styles.pulseStrip,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.pulseItem}>
              <Flame color={palette.accent} size={14} strokeWidth={2.2} />
              <Text style={[styles.pulseText, { color: palette.textPrimary }]}>
                {t('home.pulseStreak', { count: currentStreak })}
              </Text>
            </View>
            <View
              style={[styles.pulseDivider, { backgroundColor: palette.border }]}
            />
            <View style={styles.pulseItem}>
              <Calendar color={palette.accent} size={14} strokeWidth={2.1} />
              <Text style={[styles.pulseText, { color: palette.textPrimary }]}>
                {t('home.pulseWeek', { count: weekActiveDays })}
              </Text>
            </View>
            <View
              style={[styles.pulseDivider, { backgroundColor: palette.border }]}
            />
            <View style={styles.pulseItem}>
              <WatchIcon color={palette.accent} size={14} strokeWidth={2.1} />
              <Text style={[styles.pulseText, { color: palette.textPrimary }]}>
                {t('home.pulseBox', { count: watches.length })}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Yaklaşan / Geciken Bakım Şeridi (Yalnızca zamanı gelen saat varsa) */}
        {serviceAlerts.length > 0 ? (
          <View
            style={[
              styles.serviceStrip,
              {
                backgroundColor: serviceAlerts.some((a) => a.overdue)
                  ? palette.dangerSoft
                  : palette.accentSoft,
                borderColor: serviceAlerts.some((a) => a.overdue)
                  ? palette.danger
                  : palette.accentBorder,
              },
            ]}
          >
            <Wrench
              color={
                serviceAlerts.some((a) => a.overdue)
                  ? palette.danger
                  : palette.accent
              }
              size={14}
              strokeWidth={2.2}
            />
            <Text
              style={[styles.serviceStripText, { color: palette.textPrimary }]}
              numberOfLines={1}
            >
              {`${serviceAlerts[0].watch.name} · ${
                serviceAlerts[0].overdue
                  ? t('collection.serviceOverdue')
                  : t('collection.serviceDueSoon')
              }${serviceAlerts.length > 1 ? ` (+${serviceAlerts.length - 1})` : ''}`}
            </Text>
          </View>
        ) : null}

        {loading && watches.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={palette.accent} size="large" />
          </View>
        ) : watches.length === 0 ? (
          /* Boş Koleksiyon Durumu */
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
              ]}
            >
              <WatchIcon color={palette.accent} size={32} strokeWidth={1.6} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              {t('home.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
              {t('home.emptyBody')}
            </Text>
            <Pressable
              onPress={() => setAddModalVisible(true)}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: palette.accent },
                pressed && styles.pressed,
              ]}
            >
              <Plus color={accentButtonTextColor} size={18} strokeWidth={2.6} />
              <Text
                style={[
                  styles.primaryButtonText,
                  { color: accentButtonTextColor },
                ]}
              >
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
                    <View
                      key={log.id}
                      style={[
                        styles.heroCard,
                        {
                          backgroundColor: palette.surface,
                          borderColor: palette.accentBorder,
                        },
                      ]}
                    >
                      <View style={styles.heroTopRow}>
                        <View
                          style={[
                            styles.heroMedia,
                            { backgroundColor: palette.surfaceElevated },
                          ]}
                        >
                          <WatchImage
                            uri={watch.photo_url}
                            dialColor={watch.dial_color}
                            placeholderSize={76}
                          />
                        </View>

                        <View style={styles.heroInfo}>
                          <View style={styles.badgeRow}>
                            <CheckCircle2
                              color={palette.accent}
                              size={14}
                              strokeWidth={2.4}
                            />
                            <Text
                              style={[
                                styles.heroBadgeText,
                                { color: palette.accent },
                              ]}
                            >
                              {todayLogs.length > 1
                                ? `#${index + 1}`
                                : t('home.savedToast')}
                            </Text>
                          </View>

                          {watch.brand ? (
                            <Text
                              style={[
                                styles.heroBrand,
                                { color: palette.textSecondary },
                              ]}
                              numberOfLines={1}
                            >
                              {watch.brand}
                            </Text>
                          ) : null}
                          <Text
                            style={[
                              styles.heroName,
                              { color: palette.textPrimary },
                            ]}
                            numberOfLines={2}
                          >
                            {watch.name}
                          </Text>
                          {watch.nickname ? (
                            <Text
                              style={[
                                styles.heroNickname,
                                { color: palette.accent },
                              ]}
                              numberOfLines={1}
                            >
                              “{watch.nickname}”
                            </Text>
                          ) : null}

                          <View style={styles.heroTagRow}>
                            {watch.dial_color ? (
                              <View
                                style={[
                                  styles.colorDot,
                                  {
                                    backgroundColor: watch.dial_color,
                                    borderColor: palette.border,
                                  },
                                ]}
                              />
                            ) : null}
                            <Text
                              style={[
                                styles.heroTag,
                                { color: palette.textSecondary },
                              ]}
                            >
                              {t(STYLE_TAG_I18N_KEY[watch.style_tag] ?? 'styles.daily')}
                              {watch.reference_number
                                ? ` · ${watch.reference_number}`
                                : ''}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Bilek Notu */}
                      {editingNoteLogId === log.id ? (
                        <View style={styles.noteEditRow}>
                          <TextInput
                            value={noteDraft}
                            onChangeText={setNoteDraft}
                            placeholder={t('home.notePlaceholder')}
                            placeholderTextColor={palette.textTertiary}
                            autoFocus
                            maxLength={200}
                            returnKeyType="done"
                            onSubmitEditing={() => void handleSaveNote(log.id)}
                            editable={!savingNote}
                            style={[
                              styles.noteInput,
                              {
                                backgroundColor: palette.surfaceElevated,
                                borderColor: palette.accentBorder,
                                color: palette.textPrimary,
                              },
                            ]}
                          />
                          <Pressable
                            onPress={() => void handleSaveNote(log.id)}
                            disabled={savingNote}
                            accessibilityRole="button"
                            accessibilityLabel={t('common.save')}
                            style={({ pressed }) => [
                              styles.noteSaveBtn,
                              { backgroundColor: palette.accent },
                              pressed && styles.pressed,
                            ]}
                          >
                            {savingNote ? (
                              <ActivityIndicator
                                size="small"
                                color={accentButtonTextColor}
                              />
                            ) : (
                              <Check
                                color={accentButtonTextColor}
                                size={17}
                                strokeWidth={2.5}
                              />
                            )}
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => handleStartEditNote(log)}
                          style={({ pressed }) => [
                            styles.noteRow,
                            {
                              backgroundColor: palette.surfaceElevated,
                              borderColor: palette.border,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          <StickyNote
                            color={
                              log.note ? palette.accent : palette.textTertiary
                            }
                            size={14}
                            strokeWidth={2}
                          />
                          <Text
                            style={[
                              styles.noteText,
                              {
                                color: log.note
                                  ? palette.textPrimary
                                  : palette.textTertiary,
                              },
                            ]}
                            numberOfLines={2}
                          >
                            {log.note || t('home.notePlaceholder')}
                          </Text>
                        </Pressable>
                      )}

                      <View style={styles.heroActions}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setSelectionMode({ type: 'replace', logId: log.id });
                          }}
                          style={({ pressed }) => [
                            styles.secondaryBtn,
                            {
                              backgroundColor: palette.surfaceElevated,
                              borderColor: palette.border,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          <RefreshCw color={palette.textPrimary} size={15} />
                          <Text
                            style={[
                              styles.secondaryBtnText,
                              { color: palette.textPrimary },
                            ]}
                          >
                            {t('home.replace')}
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => handleConfirmRemove(log)}
                          accessibilityRole="button"
                          accessibilityLabel={t('common.delete')}
                          style={({ pressed }) => [
                            styles.iconDangerBtn,
                            {
                              backgroundColor: palette.dangerSoft,
                              borderColor: palette.danger,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          <Trash2 color={palette.danger} size={16} />
                        </Pressable>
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
                      {
                        backgroundColor: palette.accentSoft,
                        borderColor: palette.accentBorder,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Plus color={palette.accent} size={18} strokeWidth={2.4} />
                    <Text
                      style={[
                        styles.addSecondBtnText,
                        { color: palette.accent },
                      ]}
                    >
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
                  <Text
                    style={[
                      styles.pickerTitle,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {selectionMode.type === 'addSecond'
                      ? t('home.pickSecondTitle')
                      : selectionMode.type === 'replace'
                        ? t('home.pickReplaceTitle')
                        : t('home.tapHint')}
                  </Text>
                  <View style={styles.pickerHeaderRight}>
                    {pickerWatches.length >= 2 &&
                    selectionMode.type === 'none' ? (
                      <Pressable
                        onPress={handleOpenSuggestion}
                        accessibilityRole="button"
                        accessibilityLabel={t('home.suggestWatch')}
                        style={({ pressed }) => [
                          styles.suggestPill,
                          {
                            backgroundColor: activeSuggestion
                              ? palette.accentSoft
                              : palette.surface,
                            borderColor: activeSuggestion
                              ? palette.accentBorder
                              : palette.border,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Dices
                          color={palette.accent}
                          size={14}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.suggestPillText,
                            { color: palette.accent },
                          ]}
                        >
                          {t('home.suggestWatch')}
                        </Text>
                      </Pressable>
                    ) : null}
                    {selectionMode.type !== 'none' ? (
                      <Pressable
                        onPress={() => setSelectionMode({ type: 'none' })}
                        hitSlop={8}
                      >
                        <Text
                          style={[styles.cancelLink, { color: palette.accent }]}
                        >
                          {t('home.cancelSelection')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                {activeSuggestion ? (
                  <View
                    style={[
                      styles.suggestCard,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.accentBorder,
                      },
                    ]}
                  >
                    <View style={styles.suggestTop}>
                      <View
                        style={[
                          styles.suggestThumb,
                          { backgroundColor: palette.surfaceElevated },
                        ]}
                      >
                        <WatchImage
                          uri={activeSuggestion.watch.photo_url}
                          dialColor={activeSuggestion.watch.dial_color}
                          placeholderSize={44}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        {activeSuggestion.watch.brand ? (
                          <Text
                            style={[
                              styles.suggestBrand,
                              { color: palette.accent },
                            ]}
                            numberOfLines={1}
                          >
                            {activeSuggestion.watch.brand}
                          </Text>
                        ) : null}
                        <Text
                          style={[
                            styles.suggestName,
                            { color: palette.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {activeSuggestion.watch.name}
                        </Text>
                        <Text
                          style={[
                            styles.suggestSub,
                            { color: palette.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {activeSuggestion.daysWaiting === null
                            ? t('home.suggestNeverWorn')
                            : t('home.suggestWaiting', {
                                days: activeSuggestion.daysWaiting,
                              })}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.suggestActions}>
                      <Pressable
                        onPress={() => {
                          const target = activeSuggestion.watch;
                          setSuggestedWatchId(null);
                          void handlePickWatch(target);
                        }}
                        style={({ pressed }) => [
                          styles.suggestWearBtn,
                          { backgroundColor: palette.accent },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Check
                          color={accentButtonTextColor}
                          size={15}
                          strokeWidth={2.5}
                        />
                        <Text
                          style={[
                            styles.suggestWearText,
                            { color: accentButtonTextColor },
                          ]}
                        >
                          {t('home.suggestWearThis')}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={handleShuffleSuggestion}
                        style={({ pressed }) => [
                          styles.suggestShuffleBtn,
                          {
                            backgroundColor: palette.surfaceElevated,
                            borderColor: palette.border,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Shuffle color={palette.textSecondary} size={14} />
                        <Text
                          style={[
                            styles.suggestShuffleText,
                            { color: palette.textSecondary },
                          ]}
                        >
                          {t('home.suggestShuffle')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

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
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <CalendarClock color={palette.textSecondary} size={16} />
              <Text
                style={[
                  styles.backdateBtnText,
                  { color: palette.textSecondary },
                ]}
              >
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
        onUpdateLogNote={onUpdateLogNote}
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  reminderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: 4,
  },
  reminderPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  loadingWrap: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  emptyCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xxxl,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  primaryButton: {
    height: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  loggedSection: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  heroCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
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
    alignItems: 'center',
    justifyContent: 'center',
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
    letterSpacing: 0.6,
  },
  heroBrand: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heroNickname: {
    fontSize: 13,
    fontStyle: 'italic',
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
  },
  heroTag: {
    fontSize: 13,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  noteEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  noteInput: {
    flex: 1,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  noteSaveBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  iconDangerBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSecondBtn: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  addSecondBtnText: {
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
  },
  cancelLink: {
    fontSize: 14,
    fontWeight: '600',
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  backdateBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.84,
  },
  pickerHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  suggestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  suggestPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  suggestCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  suggestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  suggestThumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestBrand: {
    fontSize: 11,
    fontWeight: '700',
  },
  suggestName: {
    fontSize: 15,
    fontWeight: '700',
  },
  suggestSub: {
    fontSize: 12,
  },
  suggestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  suggestWearBtn: {
    flex: 1,
    height: 38,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  suggestWearText: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestShuffleBtn: {
    height: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  suggestShuffleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pulseStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  pulseItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pulseText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pulseDivider: {
    width: 1,
    height: 16,
  },
  serviceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    marginBottom: spacing.md,
  },
  serviceStripText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
});
