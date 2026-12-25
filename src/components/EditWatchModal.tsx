import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, Star, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import {
  COMPLICATIONS,
  COMPLICATION_I18N_KEY,
  STYLE_TAGS,
  STYLE_TAG_I18N_KEY,
} from '../constants/watches';
import type {
  Complication,
  StyleTag,
  Watch,
  WatchUpdateInput,
} from '../types';
import { parseAppError, type AppErrorInfo } from '../utils/error';
import { DialColorPicker } from './DialColorPicker';
import { ErrorModalOverlay } from './ErrorModal';
import { getWatchImageSource } from './WatchImage';

interface EditWatchModalProps {
  watch: Watch | null;
  onClose: () => void;
  onSave: (watchId: string, input: WatchUpdateInput) => Promise<void>;
}

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;
const MAX_PHOTOS_PER_WATCH = 3;

export function EditWatchModal({
  watch,
  onClose,
  onSave,
}: EditWatchModalProps) {
  const { t } = useTranslation();

  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [dialColor, setDialColor] = useState<string | null>(null);
  const [styleTag, setStyleTag] = useState<StyleTag>('Günlük');
  const [complications, setComplications] = useState<Complication[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [defaultPhoto, setDefaultPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);

  useEffect(() => {
    if (!watch) return;
    setBrand(watch.brand ?? '');
    setName(watch.name);
    setNickname(watch.nickname ?? '');
    setReferenceNumber(watch.reference_number ?? '');
    setDialColor(watch.dial_color);
    setStyleTag(watch.style_tag);
    setComplications(watch.complications ?? []);
    setPhotos(watch.photos ?? (watch.photo_url ? [watch.photo_url] : []));
    setDefaultPhoto(watch.photo_url);
    setSaving(false);
    setErrorInfo(null);
  }, [watch]);

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const toggleComplication = (comp: Complication) => {
    void Haptics.selectionAsync();
    setComplications((prev) =>
      prev.includes(comp) ? prev.filter((c) => c !== comp) : [...prev, comp]
    );
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
    if (photos.length >= MAX_PHOTOS_PER_WATCH) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo({
        title: t('errors.title'),
        userMessage: t('collection.photoLimitReached', {
          max: MAX_PHOTOS_PER_WATCH,
        }),
        technicalDetail: '',
      });
      return;
    }

    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setErrorInfo({
          title: t('errors.title'),
          userMessage: t('collection.permissionDenied'),
          technicalDetail: '',
        });
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.55,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.55,
            });

      if (!result.canceled && result.assets[0]?.uri) {
        const uri = result.assets[0].uri;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setPhotos((prev) => [...prev, uri]);
        setDefaultPhoto((prev) => prev ?? uri);
      }
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
    }
  };

  const handleSetDefault = (uri: string) => {
    void Haptics.selectionAsync();
    setDefaultPhoto(uri);
  };

  const handleRemovePhoto = (uri: string) => {
    void Haptics.selectionAsync();
    setPhotos((prev) => {
      const next = prev.filter((item) => item !== uri);
      if (defaultPhoto === uri) {
        setDefaultPhoto(next[0] ?? null);
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!watch) return;
    Keyboard.dismiss();

    const trimmedName = name.trim();
    if (!trimmedName) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo({
        title: t('errors.title'),
        userMessage: t('collection.nameRequired'),
        technicalDetail: '',
      });
      return;
    }

    if (dialColor !== null && !HEX_REGEX.test(dialColor)) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo({
        title: t('errors.title'),
        userMessage: t('collection.customColorInvalid'),
        technicalDetail: '',
      });
      return;
    }

    setSaving(true);
    try {
      await onSave(watch.id, {
        name: trimmedName,
        brand: brand.trim() || null,
        nickname: nickname.trim() || null,
        reference_number: referenceNumber.trim() || null,
        dial_color: dialColor ? dialColor.toUpperCase() : null,
        style_tag: styleTag,
        complications,
        photo_url: defaultPhoto,
        photos,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={watch !== null}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrapper}
        >
          <View style={styles.sheet}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title}>{t('collection.editModalTitle')}</Text>
              <Pressable
                onPress={handleClose}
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
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollBody}
            >
              {/* Çoklu Fotoğraf Galerisi & Varsayılan Seçimi */}
              <Text style={styles.sectionLabel}>
                {`${t('collection.photosLabel')} (${photos.length}/${MAX_PHOTOS_PER_WATCH})`}
              </Text>

              {photos.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryRow}
                >
                  {photos.map((uri) => {
                    const isDefault = defaultPhoto === uri;
                    return (
                      <Pressable
                        key={uri}
                        onPress={() => handleSetDefault(uri)}
                        style={[
                          styles.galleryItem,
                          isDefault && styles.galleryItemDefault,
                        ]}
                      >
                        <Image
                          source={getWatchImageSource(uri)}
                          style={styles.galleryImg}
                          contentFit="cover"
                        />

                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            handleRemovePhoto(uri);
                          }}
                          hitSlop={6}
                          style={styles.removePhotoBtn}
                        >
                          <X color={colors.white} size={13} />
                        </Pressable>

                        <View
                          style={[
                            styles.defaultBadge,
                            isDefault && styles.defaultBadgeActive,
                          ]}
                        >
                          <Star
                            color={isDefault ? colors.black : colors.textPrimary}
                            fill={isDefault ? colors.black : 'transparent'}
                            size={11}
                          />
                          <Text
                            style={[
                              styles.defaultBadgeText,
                              isDefault && styles.defaultBadgeTextActive,
                            ]}
                          >
                            {isDefault
                              ? t('collection.defaultPhotoBadge')
                              : t('collection.setDefaultPhoto')}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              <View style={styles.photoBtnRow}>
                <Pressable
                  onPress={() => void pickImage('camera')}
                  style={({ pressed }) => [
                    styles.photoActionBtn,
                    photos.length >= MAX_PHOTOS_PER_WATCH && { opacity: 0.45 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Camera color={colors.accent} size={18} />
                  <Text style={styles.photoActionText}>
                    {t('collection.takePhoto')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void pickImage('gallery')}
                  style={({ pressed }) => [
                    styles.photoActionBtn,
                    photos.length >= MAX_PHOTOS_PER_WATCH && { opacity: 0.45 },
                    pressed && styles.pressed,
                  ]}
                >
                  <ImagePlus color={colors.accent} size={18} />
                  <Text style={styles.photoActionText}>
                    {t('collection.pickGallery')}
                  </Text>
                </Pressable>
              </View>

              {/* Takma Ad */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.nicknameLabel')}
                </Text>
                <TextInput
                  style={styles.input}
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder={t('collection.nicknamePlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              {/* Marka & İsim */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.brandLabel')}
                </Text>
                <TextInput
                  style={styles.input}
                  value={brand}
                  onChangeText={setBrand}
                  placeholder={t('collection.brandPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.nameLabel')}
                </Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder={t('collection.namePlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              {/* Referans Numarası */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.referenceLabel')}
                </Text>
                <TextInput
                  style={styles.input}
                  value={referenceNumber}
                  onChangeText={setReferenceNumber}
                  placeholder={t('collection.referencePlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  autoCapitalize="characters"
                />
              </View>

              {/* Stil Etiketi */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.styleLabel')}
                </Text>
                <View style={styles.styleRow}>
                  {STYLE_TAGS.map((tag) => {
                    const active = styleTag === tag;
                    return (
                      <Pressable
                        key={tag}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setStyleTag(tag);
                        }}
                        style={({ pressed }) => [
                          styles.stylePill,
                          active && styles.stylePillActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stylePillText,
                            active && styles.stylePillTextActive,
                          ]}
                        >
                          {t(STYLE_TAG_I18N_KEY[tag])}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Komplikasyonlar (Çoklu Seçim) */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.complicationsLabel')}
                </Text>
                <View style={styles.styleRow}>
                  {COMPLICATIONS.map((comp) => {
                    const active = complications.includes(comp);
                    return (
                      <Pressable
                        key={comp}
                        onPress={() => toggleComplication(comp)}
                        style={({ pressed }) => [
                          styles.stylePill,
                          active && styles.stylePillActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stylePillText,
                            active && styles.stylePillTextActive,
                          ]}
                        >
                          {t(COMPLICATION_I18N_KEY[comp])}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Kadran Rengi (Palet + Özel Hex) */}
              <View style={styles.field}>
                <Text style={styles.sectionLabel}>
                  {t('collection.dialColorLabel')}
                </Text>
                <DialColorPicker value={dialColor} onChange={setDialColor} />
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={({ pressed }) => [
                  styles.saveButton,
                  (pressed || saving) && styles.pressed,
                ]}
              >
                {saving ? (
                  <ActivityIndicator color={colors.black} />
                ) : (
                  <Text style={styles.saveButtonText}>{t('common.save')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>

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
  sheetWrapper: {
    maxHeight: '92%',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderTopWidth: 1,
    borderColor: colors.border,
    maxHeight: '100%',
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
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  galleryRow: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  galleryItem: {
    width: 106,
    height: 106,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    position: 'relative',
  },
  galleryItemDefault: {
    borderColor: colors.accent,
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultBadge: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(13,13,15,0.82)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  defaultBadgeActive: {
    backgroundColor: colors.accent,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  defaultBadgeTextActive: {
    color: colors.black,
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoActionBtn: {
    flex: 1,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  photoActionText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    marginBottom: spacing.lg,
  },
  input: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    color: colors.textPrimary,
    fontSize: 15,
  },
  styleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stylePill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stylePillActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  stylePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stylePillTextActive: {
    color: colors.accent,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxxl : spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  saveButton: {
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: colors.black,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
});
