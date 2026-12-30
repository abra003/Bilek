import * as Haptics from 'expo-haptics';
import {
  Eye,
  EyeOff,
  Plus,
  Search,
  Watch as WatchIcon,
  X,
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
import { ConfirmModal } from '../components/ConfirmModal';
import { EditWatchModal } from '../components/EditWatchModal';
import { WatchCard } from '../components/WatchCard';
import { WatchDetailModal } from '../components/WatchDetailModal';
import { colors, radii, spacing } from '../constants/theme';
import { STYLE_TAGS, STYLE_TAG_I18N_KEY } from '../constants/watches';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import type {
  StyleTag,
  Watch,
  WatchInput,
  WatchUpdateInput,
  WristLog,
} from '../types';

interface CollectionScreenProps {
  watches: Watch[];
  logs: WristLog[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onAddWatch: (input: WatchInput) => Promise<void>;
  onUpdateWatch: (watchId: string, input: WatchUpdateInput) => Promise<void>;
  onDeleteWatch: (watchId: string) => Promise<void>;
  onMoveToCollection: (watchId: string) => Promise<void>;
}

export function CollectionScreen({
  watches,
  logs,
  loading,
  onRefresh,
  onAddWatch,
  onUpdateWatch,
  onDeleteWatch,
  onMoveToCollection,
}: CollectionScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { palette } = useTheme();
  const [activeTab, setActiveTab] = useState<'collection' | 'wishlist'>(
    'collection'
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [viewingWatch, setViewingWatch] = useState<Watch | null>(null);
  const [editingWatch, setEditingWatch] = useState<Watch | null>(null);
  const [deletingWatch, setDeletingWatch] = useState<Watch | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<StyleTag | 'all'>('all');
  const [hideValue, setHideValue] = useState(false);

  const ownedWatches = useMemo(
    () => watches.filter((w) => !w.is_wishlist),
    [watches]
  );
  const wishlistWatches = useMemo(
    () => watches.filter((w) => w.is_wishlist),
    [watches]
  );
  const tabWatches = activeTab === 'wishlist' ? wishlistWatches : ownedWatches;

  const valueTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const w of ownedWatches) {
      if (w.purchase_price && w.purchase_price > 0) {
        const currency = w.purchase_currency || 'TRY';
        totals[currency] = (totals[currency] ?? 0) + w.purchase_price;
      }
    }
    return Object.entries(totals);
  }, [ownedWatches]);

  const formattedValueSummary = useMemo(
    () =>
      valueTotals
        .map(
          ([currency, amount]) =>
            `${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`
        )
        .join(' · '),
    [valueTotals]
  );

  const showFilterBar = tabWatches.length >= 4;
  const onAccentColor = palette.mode === 'dark' ? palette.black : palette.white;

  const availableStyles = useMemo(() => {
    const present = new Set(tabWatches.map((w) => w.style_tag));
    return STYLE_TAGS.filter((tag) => present.has(tag));
  }, [tabWatches]);

  const activeStyle =
    selectedStyle !== 'all' && availableStyles.includes(selectedStyle)
      ? selectedStyle
      : 'all';

  const filteredWatches = useMemo(() => {
    if (!showFilterBar) return tabWatches;
    const query = searchQuery.trim().toLowerCase();
    return tabWatches.filter((w) => {
      if (activeStyle !== 'all' && w.style_tag !== activeStyle) {
        return false;
      }
      if (!query) return true;
      const haystack = [w.brand, w.name, w.reference_number, w.nickname]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [tabWatches, showFilterBar, searchQuery, activeStyle]);

  const watchRows = useMemo(() => {
    const rows: Watch[][] = [];
    for (let i = 0; i < filteredWatches.length; i += 2) {
      rows.push(filteredWatches.slice(i, i + 2));
    }
    return rows;
  }, [filteredWatches]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = (watch: Watch) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDeletingWatch(watch);
  };

  const handleMoveToCollection = async (watch: Watch) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await onMoveToCollection(watch.id);
    } catch (error) {
      showError(error);
    }
  };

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
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {activeTab === 'wishlist'
                ? t('collection.tabWishlist')
                : t('collection.title')}
            </Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              {activeTab === 'wishlist'
                ? t('collection.wishlistCount', { count: wishlistWatches.length })
                : t('collection.count', { count: ownedWatches.length })}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setModalVisible(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={
              activeTab === 'wishlist'
                ? t('collection.addWishlistWatch')
                : t('collection.addWatch')
            }
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: palette.accent },
              pressed && styles.pressed,
            ]}
          >
            <Plus color={onAccentColor} size={18} strokeWidth={2.6} />
            <Text style={[styles.addBtnText, { color: onAccentColor }]}>
              {t('collection.addWatch')}
            </Text>
          </Pressable>
        </View>

        {/* Koleksiyonum / İstek Listesi Geçişi */}
        <View
          style={[
            styles.tabSwitch,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          {(
            [
              {
                key: 'collection',
                label: `${t('collection.tabCollection')} (${ownedWatches.length})`,
              },
              {
                key: 'wishlist',
                label: `${t('collection.tabWishlist')} (${wishlistWatches.length})`,
              },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setActiveTab(tab.key);
                  setSearchQuery('');
                  setSelectedStyle('all');
                }}
                accessibilityRole="button"
                style={[
                  styles.tabSwitchItem,
                  isActive && {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.accentBorder,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabSwitchText,
                    {
                      color: isActive ? palette.accent : palette.textSecondary,
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'collection' && valueTotals.length > 0 ? (
          <View
            style={[
              styles.valueCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.valueCardTextWrap}>
              <Text
                style={[styles.valueCardLabel, { color: palette.textSecondary }]}
              >
                {t('collection.collectionValueTitle')}
              </Text>
              <Text
                style={[styles.valueCardAmount, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {hideValue ? '••••••' : formattedValueSummary}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setHideValue((prev) => !prev);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('collection.collectionValueTitle')}
              style={({ pressed }) => [
                styles.valueToggleBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}
            >
              {hideValue ? (
                <EyeOff color={palette.textSecondary} size={18} strokeWidth={2} />
              ) : (
                <Eye color={palette.textSecondary} size={18} strokeWidth={2} />
              )}
            </Pressable>
          </View>
        ) : null}

        {showFilterBar ? (
          <View style={styles.filterSection}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Search color={palette.textTertiary} size={16} strokeWidth={2} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('collection.collectionSearchPlaceholder')}
                placeholderTextColor={palette.textTertiary}
                style={[styles.searchInput, { color: palette.textPrimary }]}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                >
                  <X color={palette.textSecondary} size={15} strokeWidth={2.2} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSelectedStyle('all');
                }}
                accessibilityRole="button"
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      activeStyle === 'all'
                        ? palette.accentSoft
                        : palette.surface,
                    borderColor:
                      activeStyle === 'all' ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color:
                        activeStyle === 'all'
                          ? palette.accent
                          : palette.textSecondary,
                      fontWeight: activeStyle === 'all' ? '700' : '500',
                    },
                  ]}
                >
                  {t('collection.allStyles')}
                </Text>
              </Pressable>

              {availableStyles.map((styleTag) => {
                const isActive = activeStyle === styleTag;
                return (
                  <Pressable
                    key={styleTag}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedStyle(styleTag);
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isActive
                          ? palette.accentSoft
                          : palette.surface,
                        borderColor: isActive ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isActive
                            ? palette.accent
                            : palette.textSecondary,
                          fontWeight: isActive ? '700' : '500',
                        },
                      ]}
                    >
                      {t(STYLE_TAG_I18N_KEY[styleTag])}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {loading && watches.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={palette.accent} size="large" />
          </View>
        ) : tabWatches.length === 0 ? (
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
              {activeTab === 'wishlist'
                ? t('collection.wishlistEmptyTitle')
                : t('collection.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
              {activeTab === 'wishlist'
                ? t('collection.wishlistEmptyBody')
                : t('collection.emptyBody')}
            </Text>
            <Pressable
              onPress={() => setModalVisible(true)}
              style={({ pressed }) => [
                styles.emptyBtn,
                { backgroundColor: palette.accent },
                pressed && styles.pressed,
              ]}
            >
              <Plus color={onAccentColor} size={18} strokeWidth={2.6} />
              <Text style={[styles.emptyBtnText, { color: onAccentColor }]}>
                {activeTab === 'wishlist'
                  ? t('collection.addWishlistWatch')
                  : t('collection.addWatch')}
              </Text>
            </Pressable>
          </View>
        ) : filteredWatches.length === 0 ? (
          <View
            style={[
              styles.emptySearchCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Search color={palette.textTertiary} size={24} strokeWidth={1.8} />
            <Text
              style={[styles.emptySearchText, { color: palette.textSecondary }]}
            >
              {t('collection.noSearchResults')}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {watchRows.map((row, index) => (
              <View key={index} style={styles.gridRow}>
                {row.map((watch) => (
                  <WatchCard
                    key={watch.id}
                    watch={watch}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setViewingWatch(watch);
                    }}
                    onDelete={() => confirmDelete(watch)}
                    onLongPress={() => confirmDelete(watch)}
                    onMoveToCollection={
                      activeTab === 'wishlist'
                        ? () => void handleMoveToCollection(watch)
                        : undefined
                    }
                  />
                ))}
                {row.length === 1 ? <View style={styles.spacer} /> : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <AddWatchModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={(input) =>
          onAddWatch({ ...input, is_wishlist: activeTab === 'wishlist' })
        }
      />

      <WatchDetailModal
        watch={viewingWatch}
        logs={logs}
        onClose={() => setViewingWatch(null)}
        onEdit={(targetWatch) => {
          setViewingWatch(null);
          setEditingWatch(targetWatch);
        }}
      />

      <EditWatchModal
        watch={editingWatch}
        onClose={() => setEditingWatch(null)}
        onSave={onUpdateWatch}
      />

      <ConfirmModal
        visible={deletingWatch !== null}
        title={t('collection.deleteTitle')}
        message={t('collection.deleteBody', {
          name: deletingWatch?.name ?? '',
        })}
        confirmText={t('common.delete')}
        onCancel={() => setDeletingWatch(null)}
        onConfirm={() => {
          const target = deletingWatch;
          setDeletingWatch(null);
          if (target) {
            void onDeleteWatch(target.id).catch((error) => {
              showError(error);
            });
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 2,
  },
  tabSwitch: {
    flexDirection: 'row',
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 4,
    marginBottom: spacing.lg,
  },
  tabSwitchItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  tabSwitchText: {
    fontSize: 13,
    fontWeight: '700',
  },
  valueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  valueCardTextWrap: {
    flex: 1,
    gap: 2,
  },
  valueCardLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  valueCardAmount: {
    fontSize: 17,
    fontWeight: '700',
  },
  valueToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    height: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addBtnText: {
    color: colors.black,
    fontSize: 14,
    fontWeight: '700',
  },
  filterSection: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  searchBar: {
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipsRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
  },
  emptySearchCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  emptySearchText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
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
  emptyBtn: {
    height: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyBtnText: {
    color: colors.black,
    fontSize: 15,
    fontWeight: '700',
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
  pressed: {
    opacity: 0.84,
  },
});
