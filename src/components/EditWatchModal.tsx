import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Star,
  X,
} from 'lucide-react-native';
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
import { radii, spacing } from '../constants/theme';
import {
  COMPLICATIONS,
  COMPLICATION_I18N_KEY,
  STYLE_TAGS,
  STYLE_TAG_I18N_KEY,
} from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';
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
  const { palette } = useTheme();
  const accentButtonTextColor =
    palette.mode === 'dark' ? palette.black : palette.white;

  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [dialColor, setDialColor] = useState<string | null>(null);
  const [styleTag, setStyleTag] = useState<StyleTag>('Günlük');
  const [complications, setComplications] = useState<Complication[]>([]);
  const [complicationsExpanded, setComplicationsExpanded] = useState(false);
  const [dialColorExpanded, setDialColorExpanded] = useState(false);
  const [lastServiceDate, setLastServiceDate] = useState('');
  const [serviceIntervalMonths, setServiceIntervalMonths] = useState<
    number | null
  >(null);
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseCurrency, setPurchaseCurrency] = useState('TRY');
  const [serviceExpanded, setServiceExpanded] = useState(false);
  const [purchaseExpanded, setPurchaseExpanded] = useState(false);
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
    setComplicationsExpanded(false);
    setDialColorExpanded(false);
    setLastServiceDate(watch.last_service_date ?? '');
    setServiceIntervalMonths(watch.service_interval_months ?? null);
    setPurchaseDate(watch.purchase_date ?? '');
    setPurchasePrice(
      watch.purchase_price !== null && watch.purchase_price !== undefined
        ? String(watch.purchase_price)
        : ''
    );
    setPurchaseCurrency(watch.purchase_currency ?? 'TRY');
    setServiceExpanded(false);
    setPurchaseExpanded(false);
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

    const normalizedPrice = purchasePrice.trim().replace(',', '.');
    const rawNumber = normalizedPrice ? Number(normalizedPrice) : NaN;
    const parsedPrice =
      normalizedPrice && Number.isFinite(rawNumber) && rawNumber >= 0
        ? rawNumber
        : null;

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
        last_service_date: lastServiceDate.trim() || null,
        service_interval_months: serviceIntervalMonths,
        purchase_date: purchaseDate.trim() || null,
        purchase_price: parsedPrice,
        purchase_currency: purchaseCurrency,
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
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrapper}
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View
              style={[
                styles.handle,
                { backgroundColor: palette.textTertiary, opacity: 0.4 },
              ]}
            />

            <View
              style={[
                styles.header,
                { borderBottomColor: palette.border },
              ]}
            >
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t('collection.editModalTitle')}
              </Text>
              <Pressable
                onPress={handleClose}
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
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollBody}
            >
              {/* Çoklu Fotoğraf Galerisi & Varsayılan Seçimi */}
              <Text
                style={[styles.sectionLabel, { color: palette.textSecondary }]}
              >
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
                          {
                            backgroundColor: palette.background,
                            borderColor: palette.border,
                          },
                          isDefault && { borderColor: palette.accent },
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
                          accessibilityRole="button"
                          accessibilityLabel={t('collection.removePhoto')}
                          style={[
                            styles.removePhotoBtn,
                            { backgroundColor: palette.overlay },
                          ]}
                        >
                          <X color={palette.white} size={13} />
                        </Pressable>

                        <View
                          style={[
                            styles.defaultBadge,
                            { backgroundColor: palette.overlay },
                            isDefault && { backgroundColor: palette.accent },
                          ]}
                        >
                          <Star
                            color={
                              isDefault ? accentButtonTextColor : palette.white
                            }
                            fill={
                              isDefault ? accentButtonTextColor : 'transparent'
                            }
                            size={11}
                          />
                          <Text
                            style={[
                              styles.defaultBadgeText,
                              { color: palette.white },
                              isDefault && { color: accentButtonTextColor },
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
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.accentBorder,
                    },
                    photos.length >= MAX_PHOTOS_PER_WATCH && { opacity: 0.45 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Camera color={palette.accent} size={18} />
                  <Text
                    style={[styles.photoActionText, { color: palette.accent }]}
                  >
                    {t('collection.takePhoto')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void pickImage('gallery')}
                  style={({ pressed }) => [
                    styles.photoActionBtn,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.accentBorder,
                    },
                    photos.length >= MAX_PHOTOS_PER_WATCH && { opacity: 0.45 },
                    pressed && styles.pressed,
                  ]}
                >
                  <ImagePlus color={palette.accent} size={18} />
                  <Text
                    style={[styles.photoActionText, { color: palette.accent }]}
                  >
                    {t('collection.pickGallery')}
                  </Text>
                </Pressable>
              </View>

              {/* Takma Ad */}
              <View style={styles.field}>
                <Text
                  style={[styles.sectionLabel, { color: palette.textSecondary }]}
                >
                  {t('collection.nicknameLabel')}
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
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder={t('collection.nicknamePlaceholder')}
                  placeholderTextColor={palette.textTertiary}
                />
              </View>

              {/* Marka & İsim */}
              <View style={styles.field}>
                <Text
                  style={[styles.sectionLabel, { color: palette.textSecondary }]}
                >
                  {t('collection.brandLabel')}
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
                  value={brand}
                  onChangeText={setBrand}
                  placeholder={t('collection.brandPlaceholder')}
                  placeholderTextColor={palette.textTertiary}
                />
              </View>

              <View style={styles.field}>
                <Text
                  style={[styles.sectionLabel, { color: palette.textSecondary }]}
                >
                  {t('collection.nameLabel')}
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
                  value={name}
                  onChangeText={setName}
                  placeholder={t('collection.namePlaceholder')}
                  placeholderTextColor={palette.textTertiary}
                />
              </View>

              {/* Referans Numarası */}
              <View style={styles.field}>
                <Text
                  style={[styles.sectionLabel, { color: palette.textSecondary }]}
                >
                  {t('collection.referenceLabel')}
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
                  value={referenceNumber}
                  onChangeText={setReferenceNumber}
                  placeholder={t('collection.referencePlaceholder')}
                  placeholderTextColor={palette.textTertiary}
                  autoCapitalize="characters"
                />
              </View>

              {/* Stil Etiketi */}
              <View style={styles.field}>
                <Text
                  style={[styles.sectionLabel, { color: palette.textSecondary }]}
                >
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
                          {
                            backgroundColor: palette.background,
                            borderColor: palette.border,
                          },
                          active && {
                            backgroundColor: palette.accentSoft,
                            borderColor: palette.accent,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stylePillText,
                            { color: palette.textSecondary },
                            active && { color: palette.accent },
                          ]}
                        >
                          {t(STYLE_TAG_I18N_KEY[tag])}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Komplikasyonlar (Daraltılabilir) */}
              <View style={styles.field}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setComplicationsExpanded((prev) => !prev);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: complicationsExpanded }}
                  style={({ pressed }) => [
                    styles.collapsibleHeader,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.collapsibleTitle,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {t('collection.complicationsLabel')}
                  </Text>
                  <View style={styles.collapsibleRight}>
                    {complications.length > 0 ? (
                      <View
                        style={[
                          styles.countBadge,
                          {
                            backgroundColor: palette.accentSoft,
                            borderColor: palette.accentBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.countBadgeText,
                            { color: palette.accent },
                          ]}
                        >
                          {complications.length}
                        </Text>
                      </View>
                    ) : null}
                    {complicationsExpanded ? (
                      <ChevronUp color={palette.textSecondary} size={18} />
                    ) : (
                      <ChevronDown color={palette.textSecondary} size={18} />
                    )}
                  </View>
                </Pressable>

                {complicationsExpanded ? (
                  <View style={[styles.styleRow, styles.collapsibleBody]}>
                    {COMPLICATIONS.map((comp) => {
                      const active = complications.includes(comp);
                      return (
                        <Pressable
                          key={comp}
                          onPress={() => toggleComplication(comp)}
                          style={({ pressed }) => [
                            styles.stylePill,
                            {
                              backgroundColor: palette.background,
                              borderColor: palette.border,
                            },
                            active && {
                              backgroundColor: palette.accentSoft,
                              borderColor: palette.accent,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stylePillText,
                              { color: palette.textSecondary },
                              active && { color: palette.accent },
                            ]}
                          >
                            {t(COMPLICATION_I18N_KEY[comp])}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>

              {/* Kadran Rengi (Daraltılabilir) */}
              <View style={styles.field}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setDialColorExpanded((prev) => !prev);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: dialColorExpanded }}
                  style={({ pressed }) => [
                    styles.collapsibleHeader,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.collapsibleTitle,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {t('collection.dialColorLabel')}
                  </Text>
                  <View style={styles.collapsibleRight}>
                    {dialColor ? (
                      <View style={styles.colorSummary}>
                        <View
                          style={[
                            styles.colorSummaryDot,
                            {
                              backgroundColor: dialColor,
                              borderColor: palette.border,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.colorSummaryText,
                            { color: palette.textSecondary },
                          ]}
                        >
                          {dialColor.toUpperCase()}
                        </Text>
                      </View>
                    ) : null}
                    {dialColorExpanded ? (
                      <ChevronUp color={palette.textSecondary} size={18} />
                    ) : (
                      <ChevronDown color={palette.textSecondary} size={18} />
                    )}
                  </View>
                </Pressable>

                {dialColorExpanded ? (
                  <View style={styles.collapsibleBody}>
                    <DialColorPicker value={dialColor} onChange={setDialColor} />
                  </View>
                ) : null}
              </View>

              {/* Bakım & Servis (Daraltılabilir) */}
              <View style={styles.field}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setServiceExpanded((prev) => !prev);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: serviceExpanded }}
                  style={({ pressed }) => [
                    styles.collapsibleHeader,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.collapsibleTitle,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {t('collection.serviceSection')}
                  </Text>
                  <View style={styles.collapsibleRight}>
                    {serviceExpanded ? (
                      <ChevronUp color={palette.textSecondary} size={18} />
                    ) : (
                      <ChevronDown color={palette.textSecondary} size={18} />
                    )}
                  </View>
                </Pressable>

                {serviceExpanded ? (
                  <View style={styles.collapsibleBody}>
                    <View style={styles.subField}>
                      <Text
                        style={[
                          styles.sectionLabel,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {t('collection.lastServiceLabel')}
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
                        value={lastServiceDate}
                        onChangeText={setLastServiceDate}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={palette.textTertiary}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={10}
                      />
                    </View>

                    <View style={styles.styleRow}>
                      {(
                        [
                          { value: null, label: t('collection.serviceNone') },
                          { value: 24, label: t('collection.service2Years') },
                          { value: 60, label: t('collection.service5Years') },
                        ] as const
                      ).map((option) => {
                        const active = serviceIntervalMonths === option.value;
                        return (
                          <Pressable
                            key={String(option.value)}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              setServiceIntervalMonths(option.value);
                            }}
                            style={({ pressed }) => [
                              styles.stylePill,
                              {
                                backgroundColor: palette.background,
                                borderColor: palette.border,
                              },
                              active && {
                                backgroundColor: palette.accentSoft,
                                borderColor: palette.accent,
                              },
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text
                              style={[
                                styles.stylePillText,
                                { color: palette.textSecondary },
                                active && { color: palette.accent },
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>

              {/* Satın Alma Bilgileri (Daraltılabilir) */}
              <View style={styles.field}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setPurchaseExpanded((prev) => !prev);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: purchaseExpanded }}
                  style={({ pressed }) => [
                    styles.collapsibleHeader,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.collapsibleTitle,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {t('collection.purchaseSection')}
                  </Text>
                  <View style={styles.collapsibleRight}>
                    {purchaseExpanded ? (
                      <ChevronUp color={palette.textSecondary} size={18} />
                    ) : (
                      <ChevronDown color={palette.textSecondary} size={18} />
                    )}
                  </View>
                </Pressable>

                {purchaseExpanded ? (
                  <View style={styles.collapsibleBody}>
                    <View style={styles.subField}>
                      <Text
                        style={[
                          styles.sectionLabel,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {t('collection.purchaseDateLabel')}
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
                        value={purchaseDate}
                        onChangeText={setPurchaseDate}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={palette.textTertiary}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={10}
                      />
                    </View>

                    <View style={styles.subField}>
                      <Text
                        style={[
                          styles.sectionLabel,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {t('collection.purchasePriceLabel')}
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
                        value={purchasePrice}
                        onChangeText={setPurchasePrice}
                        placeholder="0"
                        placeholderTextColor={palette.textTertiary}
                        keyboardType="decimal-pad"
                      />
                    </View>

                    <View>
                      <Text
                        style={[
                          styles.sectionLabel,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {t('collection.purchaseCurrencyLabel')}
                      </Text>
                      <View style={styles.styleRow}>
                        {(['TRY', 'USD', 'EUR'] as const).map((currency) => {
                          const active = purchaseCurrency === currency;
                          return (
                            <Pressable
                              key={currency}
                              onPress={() => {
                                void Haptics.selectionAsync();
                                setPurchaseCurrency(currency);
                              }}
                              style={({ pressed }) => [
                                styles.stylePill,
                                {
                                  backgroundColor: palette.background,
                                  borderColor: palette.border,
                                },
                                active && {
                                  backgroundColor: palette.accentSoft,
                                  borderColor: palette.accent,
                                },
                                pressed && styles.pressed,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.stylePillText,
                                  { color: palette.textSecondary },
                                  active && { color: palette.accent },
                                ]}
                              >
                                {currency}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            </ScrollView>

            <View
              style={[
                styles.footer,
                {
                  borderTopColor: palette.border,
                  backgroundColor: palette.surface,
                },
              ]}
            >
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={({ pressed }) => [
                  styles.saveButton,
                  { backgroundColor: palette.accent },
                  (pressed || saving) && styles.pressed,
                ]}
              >
                {saving ? (
                  <ActivityIndicator color={accentButtonTextColor} />
                ) : (
                  <Text
                    style={[
                      styles.saveButtonText,
                      { color: accentButtonTextColor },
                    ]}
                  >
                    {t('common.save')}
                  </Text>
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
    justifyContent: 'flex-end',
  },
  sheetWrapper: {
    maxHeight: '92%',
  },
  sheet: {
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    borderTopWidth: 1,
    maxHeight: '100%',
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
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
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
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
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
    borderWidth: 1.5,
    position: 'relative',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultBadge: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: '700',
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  photoActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    marginBottom: spacing.lg,
  },
  subField: {
    marginBottom: spacing.md,
  },
  input: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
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
    borderWidth: 1,
  },
  stylePillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  collapsibleHeader: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collapsibleTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  collapsibleRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  colorSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorSummaryDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  colorSummaryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  collapsibleBody: {
    marginTop: spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxxl : spacing.xl,
    borderTopWidth: 1,
  },
  saveButton: {
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.84,
  },
});
