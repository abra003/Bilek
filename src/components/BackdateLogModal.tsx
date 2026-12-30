import * as Haptics from 'expo-haptics';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  StickyNote,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage } from '../i18n';
import type { Watch, WristLog } from '../types';
import { addDays, parseLocalDate, toLocalDateString } from '../utils/date';
import { parseAppError, type AppErrorInfo } from '../utils/error';
import { ErrorModalOverlay } from './ErrorModal';
import { WatchImage } from './WatchImage';

interface BackdateLogModalProps {
  visible: boolean;
  initialDate?: string | null;
  watches: Watch[];
  logs: WristLog[];
  onClose: () => void;
  onLogWatchForDate: (watchId: string, loggedDate: string) => Promise<void>;
  onRemoveLog: (logId: string) => Promise<void>;
  onUpdateLogNote?: (logId: string, note: string | null) => Promise<void>;
}

export function BackdateLogModal({
  visible,
  initialDate,
  watches,
  logs,
  onClose,
  onLogWatchForDate,
  onRemoveLog,
  onUpdateLogNote,
}: BackdateLogModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const language = getCurrentLanguage();
  const todayStr = toLocalDateString();
  const yesterdayStr = toLocalDateString(addDays(new Date(), -1));

  const [selectedDate, setSelectedDate] = useState(yesterdayStr);
  const [busyWatchId, setBusyWatchId] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);
  const [editingNoteLogId, setEditingNoteLogId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const handleSaveNote = async (logId: string) => {
    if (!onUpdateLogNote || savingNote) return;
    setSavingNote(true);
    try {
      await onUpdateLogNote(logId, noteDraft.trim() || null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditingNoteLogId(null);
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
    } finally {
      setSavingNote(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    if (initialDate && initialDate < todayStr) {
      setSelectedDate(initialDate);
    } else {
      setSelectedDate(toLocalDateString(addDays(new Date(), -1)));
    }
    setErrorInfo(null);
  }, [initialDate, todayStr, visible]);

  // Son 14 gün için hızlı seçim şeridi
  const recentPastDays = useMemo(() => {
    const locale = language === 'tr' ? 'tr-TR' : 'en-US';
    const formatter = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
    });
    const now = new Date();
    const items: { date: string; label: string }[] = [];

    for (let offset = 1; offset <= 14; offset += 1) {
      const d = addDays(now, -offset);
      const dateStr = toLocalDateString(d);
      items.push({
        date: dateStr,
        label: offset === 1 ? t('home.backdateYesterday') : formatter.format(d),
      });
    }
    return items;
  }, [language, t]);

  const formattedSelected = useMemo(() => {
    const locale = language === 'tr' ? 'tr-TR' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parseLocalDate(selectedDate));
  }, [language, selectedDate]);

  const logsForSelectedDate = useMemo(
    () => logs.filter((l) => l.logged_date === selectedDate),
    [logs, selectedDate]
  );

  const logByWatchId = useMemo(
    () => new Map(logsForSelectedDate.map((l) => [l.watch_id, l])),
    [logsForSelectedDate]
  );

  const canStepForward = selectedDate < yesterdayStr;

  const stepDay = (delta: number) => {
    const next = toLocalDateString(
      addDays(parseLocalDate(selectedDate), delta)
    );
    if (next >= todayStr) return;
    void Haptics.selectionAsync();
    setSelectedDate(next);
  };

  const handleToggleWatch = async (watch: Watch) => {
    if (busyWatchId) return;
    setBusyWatchId(watch.id);
    try {
      const existing = logByWatchId.get(watch.id);
      if (existing) {
        await onRemoveLog(existing.id);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        await onLogWatchForDate(watch.id, selectedDate);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      }
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
    } finally {
      setBusyWatchId(null);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />

          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <View style={styles.titleRow}>
              <CalendarClock color={palette.accent} size={20} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t('home.backdateTitle')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={({ pressed }) => [
                styles.closeBtn,
                { backgroundColor: palette.background },
                pressed && styles.pressed,
              ]}
            >
              <X color={palette.textSecondary} size={20} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Streak kuralı bilgilendirmesi */}
            <View
              style={[
                styles.infoBanner,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentBorder,
                },
              ]}
            >
              <Info color={palette.accent} size={16} />
              <Text style={[styles.infoText, { color: palette.textPrimary }]}>
                {t('home.backdateNote')}
              </Text>
            </View>

            {/* Gün ileri/geri seçici */}
            <View
              style={[
                styles.dateStepper,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
              ]}
            >
              <Pressable
                onPress={() => stepDay(-1)}
                style={({ pressed }) => [
                  styles.stepBtn,
                  { backgroundColor: palette.surface },
                  pressed && styles.pressed,
                ]}
              >
                <ChevronLeft color={palette.textPrimary} size={18} />
              </Pressable>

              <Text style={[styles.dateLabel, { color: palette.textPrimary }]}>
                {formattedSelected}
              </Text>

              <Pressable
                onPress={() => stepDay(1)}
                disabled={!canStepForward}
                style={({ pressed }) => [
                  styles.stepBtn,
                  { backgroundColor: palette.surface },
                  !canStepForward && styles.stepBtnDisabled,
                  pressed && canStepForward && styles.pressed,
                ]}
              >
                <ChevronRight
                  color={
                    canStepForward ? palette.textPrimary : palette.textTertiary
                  }
                  size={18}
                />
              </Pressable>
            </View>

            {/* Son 14 gün hızlı şeridi */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {recentPastDays.map((item) => {
                const active = item.date === selectedDate;
                return (
                  <Pressable
                    key={item.date}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedDate(item.date);
                    }}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: active
                          ? palette.accentSoft
                          : palette.background,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayChipText,
                        {
                          color: active
                            ? palette.accent
                            : palette.textSecondary,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Saat listesi */}
            <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
              {t('home.backdateSelectWatch')}
            </Text>

            <View style={styles.watchList}>
              {watches.map((watch) => {
                const existingLog = logByWatchId.get(watch.id);
                const logged = Boolean(existingLog);
                const isEditingNote =
                  existingLog && editingNoteLogId === existingLog.id;

                return (
                  <View key={watch.id} style={styles.watchItemWrap}>
                    <Pressable
                      onPress={() => void handleToggleWatch(watch)}
                      disabled={busyWatchId === watch.id}
                      style={({ pressed }) => [
                        styles.watchRow,
                        {
                          backgroundColor: logged
                            ? palette.accentSoft
                            : palette.background,
                          borderColor: logged ? palette.accent : palette.border,
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.thumb,
                          { backgroundColor: palette.surfaceElevated },
                        ]}
                      >
                        <WatchImage
                          uri={watch.photo_url}
                          dialColor={watch.dial_color}
                          placeholderSize={38}
                        />
                      </View>
                      <View style={styles.watchMeta}>
                        {watch.brand ? (
                          <Text
                            style={[styles.watchBrand, { color: palette.accent }]}
                            numberOfLines={1}
                          >
                            {watch.brand}
                          </Text>
                        ) : null}
                        <Text
                          style={[
                            styles.watchName,
                            { color: palette.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {watch.name}
                        </Text>
                        {logged ? (
                          <Text
                            style={[
                              styles.loggedHint,
                              { color: palette.textSecondary },
                            ]}
                          >
                            {t('home.backdateLogged')}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        style={[
                          styles.checkCircle,
                          { borderColor: palette.border },
                          logged && {
                            backgroundColor: palette.accent,
                            borderColor: palette.accent,
                          },
                        ]}
                      >
                        {logged ? (
                          <Check
                            color={
                              palette.mode === 'dark'
                                ? palette.black
                                : palette.white
                            }
                            size={14}
                            strokeWidth={3}
                          />
                        ) : null}
                      </View>
                    </Pressable>

                    {existingLog && (existingLog.note || onUpdateLogNote) ? (
                      isEditingNote ? (
                        <View style={styles.noteEditRow}>
                          <TextInput
                            value={noteDraft}
                            onChangeText={setNoteDraft}
                            placeholder={t('home.notePlaceholder')}
                            placeholderTextColor={palette.textTertiary}
                            autoFocus
                            maxLength={200}
                            returnKeyType="done"
                            onSubmitEditing={() =>
                              void handleSaveNote(existingLog.id)
                            }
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
                            onPress={() => void handleSaveNote(existingLog.id)}
                            disabled={savingNote}
                            style={({ pressed }) => [
                              styles.noteSaveBtn,
                              { backgroundColor: palette.accent },
                              pressed && styles.pressed,
                            ]}
                          >
                            {savingNote ? (
                              <ActivityIndicator
                                size="small"
                                color={
                                  palette.mode === 'dark'
                                    ? palette.black
                                    : palette.white
                                }
                              />
                            ) : (
                              <Check
                                color={
                                  palette.mode === 'dark'
                                    ? palette.black
                                    : palette.white
                                }
                                size={16}
                                strokeWidth={2.5}
                              />
                            )}
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => {
                            if (!onUpdateLogNote) return;
                            void Haptics.selectionAsync();
                            setNoteDraft(existingLog.note ?? '');
                            setEditingNoteLogId(existingLog.id);
                          }}
                          disabled={!onUpdateLogNote}
                          style={({ pressed }) => [
                            styles.notePreviewBtn,
                            {
                              backgroundColor: palette.surfaceElevated,
                              borderColor: palette.border,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          <StickyNote
                            color={
                              existingLog.note
                                ? palette.accent
                                : palette.textTertiary
                            }
                            size={13}
                          />
                          <Text
                            style={[
                              styles.notePreviewText,
                              {
                                color: existingLog.note
                                  ? palette.textPrimary
                                  : palette.textTertiary,
                              },
                            ]}
                            numberOfLines={2}
                          >
                            {existingLog.note || t('home.notePlaceholder')}
                          </Text>
                        </Pressable>
                      )
                    ) : null}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <ErrorModalOverlay
          error={errorInfo}
          onDismiss={() => setErrorInfo(null)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  watchItemWrap: {
    gap: 6,
  },
  notePreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    marginLeft: spacing.sm,
  },
  notePreviewText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  noteEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginLeft: spacing.sm,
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
  sheet: {
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderTopWidth: 1,
    maxHeight: '88%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxxl : spacing.xl,
    gap: spacing.md,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  chipRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  dayChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dayChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginTop: spacing.xs,
  },
  watchList: {
    gap: spacing.sm,
  },
  watchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
  },
  watchMeta: {
    flex: 1,
    gap: 1,
  },
  watchBrand: {
    fontSize: 11,
    fontWeight: '700',
  },
  watchName: {
    fontSize: 14,
    fontWeight: '600',
  },
  loggedHint: {
    fontSize: 11,
    marginTop: 2,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.84,
  },
});
