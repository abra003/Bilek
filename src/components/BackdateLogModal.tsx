import * as Haptics from 'expo-haptics';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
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
}

export function BackdateLogModal({
  visible,
  initialDate,
  watches,
  logs,
  onClose,
  onLogWatchForDate,
  onRemoveLog,
}: BackdateLogModalProps) {
  const { t } = useTranslation();
  const language = getCurrentLanguage();
  const todayStr = toLocalDateString();
  const yesterdayStr = toLocalDateString(addDays(new Date(), -1));

  const [selectedDate, setSelectedDate] = useState(yesterdayStr);
  const [busyWatchId, setBusyWatchId] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);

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
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.titleRow}>
              <CalendarClock color={colors.accent} size={20} />
              <Text style={styles.title}>{t('home.backdateTitle')}</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressed,
              ]}
            >
              <X color={colors.textSecondary} size={20} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Streak kuralı bilgilendirmesi */}
            <View style={styles.infoBanner}>
              <Info color={colors.accent} size={16} />
              <Text style={styles.infoText}>{t('home.backdateNote')}</Text>
            </View>

            {/* Gün ileri/geri seçici */}
            <View style={styles.dateStepper}>
              <Pressable
                onPress={() => stepDay(-1)}
                style={({ pressed }) => [
                  styles.stepBtn,
                  pressed && styles.pressed,
                ]}
              >
                <ChevronLeft color={colors.textPrimary} size={18} />
              </Pressable>

              <Text style={styles.dateLabel}>{formattedSelected}</Text>

              <Pressable
                onPress={() => stepDay(1)}
                disabled={!canStepForward}
                style={({ pressed }) => [
                  styles.stepBtn,
                  !canStepForward && styles.stepBtnDisabled,
                  pressed && canStepForward && styles.pressed,
                ]}
              >
                <ChevronRight
                  color={canStepForward ? colors.textPrimary : colors.textTertiary}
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
                    style={[styles.dayChip, active && styles.dayChipActive]}
                  >
                    <Text
                      style={[
                        styles.dayChipText,
                        active && styles.dayChipTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Saat listesi */}
            <Text style={styles.sectionLabel}>
              {t('home.backdateSelectWatch')}
            </Text>

            <View style={styles.watchList}>
              {watches.map((watch) => {
                const logged = logByWatchId.has(watch.id);
                return (
                  <Pressable
                    key={watch.id}
                    onPress={() => void handleToggleWatch(watch)}
                    disabled={busyWatchId === watch.id}
                    style={({ pressed }) => [
                      styles.watchRow,
                      logged && styles.watchRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.thumb}>
                      <WatchImage
                        uri={watch.photo_url}
                        dialColor={watch.dial_color}
                        placeholderSize={38}
                      />
                    </View>
                    <View style={styles.watchMeta}>
                      {watch.brand ? (
                        <Text style={styles.watchBrand} numberOfLines={1}>
                          {watch.brand}
                        </Text>
                      ) : null}
                      <Text style={styles.watchName} numberOfLines={1}>
                        {watch.name}
                      </Text>
                      {logged ? (
                        <Text style={styles.loggedHint}>
                          {t('home.backdateLogged')}
                        </Text>
                      ) : null}
                    </View>
                    <View
                      style={[
                        styles.checkCircle,
                        logged && styles.checkCircleActive,
                      ]}
                    >
                      {logged ? (
                        <Check color={colors.black} size={14} strokeWidth={3} />
                      ) : null}
                    </View>
                  </Pressable>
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
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderTopWidth: 1,
    borderColor: colors.border,
    maxHeight: '88%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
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
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.background,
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
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayChipActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  dayChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dayChipTextActive: {
    color: colors.accent,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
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
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  watchRowSelected: {
    borderColor: colors.accent,
    backgroundColor: '#1E1B13',
  },
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#121216',
  },
  watchMeta: {
    flex: 1,
    gap: 1,
  },
  watchBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
  },
  watchName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  loggedHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  pressed: {
    opacity: 0.84,
  },
});
