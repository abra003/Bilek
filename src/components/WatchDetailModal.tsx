import * as Haptics from 'expo-haptics';
import {
  Calendar,
  Clock,
  Pencil,
  StickyNote,
  Wrench,
  X,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { radii, spacing } from '../constants/theme';
import { COMPLICATION_I18N_KEY, STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage } from '../i18n';
import type { Watch, WristLog } from '../types';
import { parseLocalDate } from '../utils/date';
import { WatchImage } from './WatchImage';

interface WatchDetailModalProps {
  watch: Watch | null;
  logs: WristLog[];
  onClose: () => void;
  onEdit: (watch: Watch) => void;
}

export function WatchDetailModal({
  watch,
  logs,
  onClose,
  onEdit,
}: WatchDetailModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const language = getCurrentLanguage();
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';

  const watchLogs = useMemo(() => {
    if (!watch) return [];
    return logs
      .filter((l) => l.watch_id === watch.id)
      .sort((a, b) => b.logged_date.localeCompare(a.logged_date));
  }, [watch, logs]);

  const lastWornLabel = useMemo(() => {
    if (watchLogs.length === 0) return t('collection.detailNeverWorn');
    const d = parseLocalDate(watchLogs[0].logged_date);
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  }, [watchLogs, locale, t]);

  if (!watch) return null;

  const photos =
    watch.photos && watch.photos.length > 0
      ? watch.photos
      : watch.photo_url
        ? [watch.photo_url]
        : [];

  return (
    <Modal
      visible={Boolean(watch)}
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
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              {watch.brand ? (
                <Text
                  style={[styles.brand, { color: palette.accent }]}
                  numberOfLines={1}
                >
                  {watch.brand}
                </Text>
              ) : null}
              <Text
                style={[styles.title, { color: palette.textPrimary }]}
                numberOfLines={2}
              >
                {watch.name}
              </Text>
              {watch.nickname ? (
                <Text
                  style={[styles.nickname, { color: palette.accent }]}
                  numberOfLines={1}
                >
                  “{watch.nickname}”
                </Text>
              ) : null}
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  onEdit(watch);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('collection.detailEdit')}
                style={({ pressed }) => [
                  styles.editBtn,
                  {
                    backgroundColor: palette.accentSoft,
                    borderColor: palette.accentBorder,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Pencil color={palette.accent} size={15} strokeWidth={2.2} />
                <Text style={[styles.editBtnText, { color: palette.accent }]}>
                  {t('collection.detailEdit')}
                </Text>
              </Pressable>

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
                <X color={palette.textSecondary} size={19} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Görsel / Galeri */}
            {photos.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryRow}
              >
                {photos.map((uri) => (
                  <View
                    key={uri}
                    style={[
                      styles.photoBox,
                      {
                        backgroundColor: palette.surfaceElevated,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <WatchImage
                      uri={uri}
                      dialColor={watch.dial_color}
                      placeholderSize={96}
                      style={styles.photoImg}
                    />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.placeholderHero,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.border,
                  },
                ]}
              >
                <WatchImage
                  uri={null}
                  dialColor={watch.dial_color}
                  placeholderSize={96}
                />
              </View>
            )}

            {/* Etiketler (Stil, Referans, Komplikasyonlar) */}
            <View style={styles.metaChips}>
              <View
                style={[
                  styles.metaChip,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.border,
                  },
                ]}
              >
                {watch.dial_color ? (
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: watch.dial_color },
                    ]}
                  />
                ) : null}
                <Text
                  style={[styles.metaChipText, { color: palette.textPrimary }]}
                >
                  {t(STYLE_TAG_I18N_KEY[watch.style_tag] ?? 'styles.daily')}
                </Text>
              </View>

              {watch.reference_number ? (
                <View
                  style={[
                    styles.metaChip,
                    {
                      backgroundColor: palette.surfaceElevated,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.metaChipText,
                      { color: palette.textSecondary },
                    ]}
                  >
                    Ref: {watch.reference_number}
                  </Text>
                </View>
              ) : null}

              {(watch.complications ?? []).map((comp) => (
                <View
                  key={comp}
                  style={[
                    styles.metaChip,
                    {
                      backgroundColor: palette.accentSoft,
                      borderColor: palette.accentBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.metaChipText, { color: palette.accent }]}
                  >
                    {t(COMPLICATION_I18N_KEY[comp] ?? comp)}
                  </Text>
                </View>
              ))}
            </View>

            {/* İstatistik Özeti */}
            {!watch.is_wishlist ? (
              <View style={styles.kpiRow}>
                <View
                  style={[
                    styles.kpiCard,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Clock color={palette.accent} size={16} />
                  <Text
                    style={[styles.kpiValue, { color: palette.textPrimary }]}
                  >
                    {watchLogs.length}
                  </Text>
                  <Text
                    style={[styles.kpiLabel, { color: palette.textSecondary }]}
                  >
                    {t('collection.detailTotalWears')}
                  </Text>
                </View>

                <View
                  style={[
                    styles.kpiCard,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Calendar color={palette.accent} size={16} />
                  <Text
                    style={[
                      styles.kpiValueSmall,
                      { color: palette.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {lastWornLabel}
                  </Text>
                  <Text
                    style={[styles.kpiLabel, { color: palette.textSecondary }]}
                  >
                    {t('collection.detailLastWorn')}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Bakım & Satın Alma Bilgisi */}
            {watch.last_service_date ||
            watch.purchase_date ||
            watch.purchase_price ? (
              <View
                style={[
                  styles.infoCard,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                ]}
              >
                {watch.last_service_date ? (
                  <View style={styles.infoRow}>
                    <Wrench color={palette.accent} size={14} />
                    <Text
                      style={[
                        styles.infoText,
                        { color: palette.textSecondary },
                      ]}
                    >
                      {t('collection.lastServiceLabel')}:{' '}
                      <Text style={{ color: palette.textPrimary }}>
                        {watch.last_service_date}
                      </Text>
                    </Text>
                  </View>
                ) : null}
                {watch.purchase_date || watch.purchase_price ? (
                  <View style={styles.infoRow}>
                    <Calendar color={palette.accent} size={14} />
                    <Text
                      style={[
                        styles.infoText,
                        { color: palette.textSecondary },
                      ]}
                    >
                      {watch.purchase_date ? `${watch.purchase_date}` : ''}
                      {watch.purchase_date && watch.purchase_price
                        ? ' · '
                        : ''}
                      {watch.purchase_price
                        ? `${watch.purchase_price.toLocaleString(locale)} ${
                            watch.purchase_currency ?? 'TRY'
                          }`
                        : ''}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Zaman Çizelgesi */}
            {!watch.is_wishlist ? (
              <View style={styles.timelineSection}>
                <Text
                  style={[styles.sectionTitle, { color: palette.textSecondary }]}
                >
                  {t('collection.detailTimeline')}
                </Text>

                {watchLogs.length === 0 ? (
                  <Text
                    style={[
                      styles.emptyTimeline,
                      { color: palette.textTertiary },
                    ]}
                  >
                    {t('collection.detailEmptyTimeline')}
                  </Text>
                ) : (
                  <View style={styles.timelineList}>
                    {watchLogs.slice(0, 20).map((log) => {
                      const d = parseLocalDate(log.logged_date);
                      const dateText = new Intl.DateTimeFormat(locale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        weekday: 'short',
                      }).format(d);

                      return (
                        <View
                          key={log.id}
                          style={[
                            styles.timelineRow,
                            {
                              backgroundColor: palette.background,
                              borderColor: palette.border,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.timelineDot,
                              { backgroundColor: palette.accent },
                            ]}
                          />
                          <View style={{ flex: 1, gap: 3 }}>
                            <Text
                              style={[
                                styles.timelineDate,
                                { color: palette.textPrimary },
                              ]}
                            >
                              {dateText}
                            </Text>
                            {log.note ? (
                              <View style={styles.noteRow}>
                                <StickyNote
                                  color={palette.accent}
                                  size={12}
                                />
                                <Text
                                  style={[
                                    styles.timelineNote,
                                    { color: palette.textSecondary },
                                  ]}
                                >
                                  {log.note}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderTopWidth: 1,
    maxHeight: '90%',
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  brand: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  nickname: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  editBtnText: {
    fontSize: 12,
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
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  galleryRow: {
    gap: spacing.md,
  },
  photoBox: {
    width: 170,
    height: 170,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  placeholderHero: {
    height: 150,
    borderRadius: radii.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  kpiValueSmall: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '500',
  },
  timelineSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  emptyTimeline: {
    fontSize: 13,
  },
  timelineList: {
    gap: spacing.xs + 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  timelineDate: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
  },
  timelineNote: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.8,
  },
});
