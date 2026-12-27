import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Search,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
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
import popularWatchesJson from '../../assets/popular_watches.json';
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
  PopularWatch,
  StyleTag,
  WatchInput,
} from '../types';
import { parseAppError, type AppErrorInfo } from '../utils/error';
import { DialColorPicker } from './DialColorPicker';
import { ErrorModalOverlay } from './ErrorModal';
import { getWatchImageSource } from './WatchImage';

const POPULAR_WATCHES = popularWatchesJson as PopularWatch[];

function normalizeBase(str: string): string {
  return str
    .replace(/İ/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function toCompact(str: string): string {
  return normalizeBase(str).replace(/[^a-z0-9]+/g, '');
}

function toWordsText(str: string): string {
  return normalizeBase(str)
    .replace(/[-_./]+/g, ' ')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface IndexedWatch {
  item: PopularWatch;
  compactRef: string;
  compactAll: string;
  wordsAll: string;
}

let cachedSearchIndex: IndexedWatch[] | null = null;

function getSearchIndex(): IndexedWatch[] {
  if (cachedSearchIndex) return cachedSearchIndex;
  cachedSearchIndex = POPULAR_WATCHES.map((item) => {
    const ref = item.reference_number ?? '';
    const combined = `${item.brand} ${item.name} ${ref}`;
    return {
      item,
      compactRef: toCompact(ref),
      compactAll: toCompact(combined),
      wordsAll: toWordsText(combined),
    };
  });
  return cachedSearchIndex;
}

interface AddWatchModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (input: WatchInput) => Promise<void>;
}

export function AddWatchModal({ visible, onClose, onSave }: AddWatchModalProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const accentButtonTextColor =
    palette.mode === 'dark' ? palette.black : palette.white;

  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [dialColor, setDialColor] = useState<string | null>(null);
  const [styleTag, setStyleTag] = useState<StyleTag>('Günlük');
  const [complications, setComplications] = useState<Complication[]>([]);
  const [complicationsExpanded, setComplicationsExpanded] = useState(false);
  const [dialColorExpanded, setDialColorExpanded] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);

  const suggestions = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return POPULAR_WATCHES.slice(0, 8);

    const compactQuery = toCompact(trimmed);
    const tokens = toWordsText(trimmed).split(' ').filter(Boolean);
    if (!compactQuery && tokens.length === 0) {
      return POPULAR_WATCHES.slice(0, 8);
    }

    const searchIndex = getSearchIndex();
    const scored: { item: PopularWatch; score: number }[] = [];

    for (let i = 0; i < searchIndex.length; i++) {
      const entry = searchIndex[i];

      // 1) Ayraçsız tam/alt-metin eşleşmesi (ör. "mtp 1302d" -> "mtp1302d")
      const matchesCompact =
        compactQuery.length > 0 && entry.compactAll.includes(compactQuery);

      // 2) Sıra bağımsız çoklu kelime eşleşmesi (ör. "casio 1302" veya "seiko green")
      const matchesTokens =
        tokens.length > 0 &&
        tokens.every(
          (tok) =>
            entry.wordsAll.includes(tok) || entry.compactAll.includes(tok)
        );

      if (!matchesCompact && !matchesTokens) continue;

      let score = 0;
      if (compactQuery) {
        if (entry.compactRef === compactQuery) score += 100;
        else if (entry.compactRef.startsWith(compactQuery)) score += 60;
        else if (entry.compactRef.includes(compactQuery)) score += 40;
        else if (entry.compactAll.startsWith(compactQuery)) score += 25;
        else if (matchesCompact) score += 15;
      }

      if (matchesTokens) {
        score += 10;
        for (const tok of tokens) {
          if (entry.wordsAll.startsWith(tok)) score += 4;
        }
      }

      scored.push({ item: entry.item, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 20).map((s) => s.item);
  }, [query]);

  const resetForm = () => {
    setQuery('');
    setBrand('');
    setName('');
    setNickname('');
    setReferenceNumber('');
    setDialColor(null);
    setStyleTag('Günlük');
    setComplications([]);
    setComplicationsExpanded(false);
    setDialColorExpanded(false);
    setPhotoUri(null);
    setSaving(false);
    setErrorInfo(null);
  };

  const handleClose = () => {
    if (saving) return;
    resetForm();
    onClose();
  };

  const handleSelectSuggestion = (item: PopularWatch) => {
    void Haptics.selectionAsync();
    setBrand(item.brand);
    setName(item.name);
    setReferenceNumber(item.reference_number ?? '');
    setDialColor(item.dial_color);
    setStyleTag(item.style_tag);
    setQuery(`${item.brand} ${item.name}`);
  };

  const toggleComplication = (comp: Complication) => {
    void Haptics.selectionAsync();
    setComplications((prev) =>
      prev.includes(comp) ? prev.filter((c) => c !== comp) : [...prev, comp]
    );
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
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
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setPhotoUri(result.assets[0].uri);
      }
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
    }
  };

  const handleSave = async () => {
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

    setSaving(true);
    try {
      await onSave({
        name: trimmedName,
        brand: brand.trim() || null,
        nickname: nickname.trim() || null,
        reference_number: referenceNumber.trim() || null,
        dial_color: dialColor,
        style_tag: styleTag,
        complications,
        photo_uri: photoUri,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetForm();
      onClose();
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorInfo(parseAppError(error));
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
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
                {t('collection.addModalTitle')}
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
              {/* Popüler saat katalog araması */}
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Search color={palette.textTertiary} size={18} />
                <TextInput
                  style={[styles.searchInput, { color: palette.textPrimary }]}
                  value={query}
                  onChangeText={setQuery}
                  placeholder={t('collection.searchPlaceholder')}
                  placeholderTextColor={palette.textTertiary}
                  autoCorrect={false}
                />
                {query.length > 0 ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <X color={palette.textTertiary} size={16} />
                  </Pressable>
                ) : null}
              </View>

              {suggestions.length > 0 ? (
                <View style={styles.suggestionsBlock}>
                  <Text
                    style={[
                      styles.sectionLabel,
                      { color: palette.textSecondary },
                    ]}
                  >
                    {t('collection.suggestions')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.suggestionList}
                  >
                    {suggestions.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => handleSelectSuggestion(item)}
                        style={({ pressed }) => [
                          styles.suggestionChip,
                          {
                            backgroundColor: palette.background,
                            borderColor: palette.border,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.suggestionDot,
                            {
                              backgroundColor: item.dial_color,
                              borderColor: palette.border,
                            },
                          ]}
                        />
                        <View>
                          <Text
                            style={[
                              styles.suggestionBrand,
                              { color: palette.accent },
                            ]}
                          >
                            {item.brand}
                            {item.reference_number
                              ? ` · ${item.reference_number}`
                              : ''}
                          </Text>
                          <Text
                            style={[
                              styles.suggestionName,
                              { color: palette.textPrimary },
                            ]}
                            numberOfLines={1}
                          >
                            {item.name}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              {/* Fotoğraf seçici */}
              <Text
                style={[styles.sectionLabel, { color: palette.textSecondary }]}
              >
                {t('collection.photoLabel')}
              </Text>
              <View style={styles.photoRow}>
                {photoUri ? (
                  <View
                    style={[
                      styles.photoPreviewWrap,
                      { borderColor: palette.accentBorder },
                    ]}
                  >
                    <Image
                      source={getWatchImageSource(photoUri)}
                      style={styles.photoPreview}
                      contentFit="cover"
                    />
                    <Pressable
                      onPress={() => setPhotoUri(null)}
                      accessibilityRole="button"
                      accessibilityLabel={t('collection.removePhoto')}
                      style={[
                        styles.removePhotoBtn,
                        { backgroundColor: palette.overlay },
                      ]}
                    >
                      <X color={palette.white} size={14} />
                    </Pressable>
                  </View>
                ) : null}

                <Pressable
                  onPress={() => void pickImage('camera')}
                  style={({ pressed }) => [
                    styles.photoActionBtn,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.accentBorder,
                    },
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 46,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  suggestionsBlock: {
    marginBottom: spacing.lg,
  },
  suggestionList: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  suggestionDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  suggestionBrand: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  suggestionName: {
    fontSize: 13,
    fontWeight: '500',
    maxWidth: 140,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: spacing.sm,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoPreviewWrap: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    opacity: 0.82,
  },
});
