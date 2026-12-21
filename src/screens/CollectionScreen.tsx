import * as Haptics from 'expo-haptics';
import { Plus, Watch as WatchIcon } from 'lucide-react-native';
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
import { ConfirmModal } from '../components/ConfirmModal';
import { EditWatchModal } from '../components/EditWatchModal';
import { WatchCard } from '../components/WatchCard';
import { colors, radii, spacing } from '../constants/theme';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Watch, WatchInput, WatchUpdateInput } from '../types';

interface CollectionScreenProps {
  watches: Watch[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onAddWatch: (input: WatchInput) => Promise<void>;
  onUpdateWatch: (watchId: string, input: WatchUpdateInput) => Promise<void>;
  onDeleteWatch: (watchId: string) => Promise<void>;
}

export function CollectionScreen({
  watches,
  loading,
  onRefresh,
  onAddWatch,
  onUpdateWatch,
  onDeleteWatch,
}: CollectionScreenProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { palette } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingWatch, setEditingWatch] = useState<Watch | null>(null);
  const [deletingWatch, setDeletingWatch] = useState<Watch | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const watchRows = useMemo(() => {
    const rows: Watch[][] = [];
    for (let i = 0; i < watches.length; i += 2) {
      rows.push(watches.slice(i, i + 2));
    }
    return rows;
  }, [watches]);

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
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {t('collection.title')}
            </Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              {t('collection.count', { count: watches.length })}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setModalVisible(true);
            }}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: palette.accent },
              pressed && styles.pressed,
            ]}
          >
            <Plus color={colors.black} size={18} strokeWidth={2.6} />
            <Text style={styles.addBtnText}>{t('collection.addWatch')}</Text>
          </Pressable>
        </View>

        {loading && watches.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.accent} size="large" />
          </View>
        ) : watches.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <WatchIcon color={colors.accent} size={32} strokeWidth={1.6} />
            </View>
            <Text style={styles.emptyTitle}>{t('collection.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('collection.emptyBody')}</Text>
            <Pressable
              onPress={() => setModalVisible(true)}
              style={({ pressed }) => [
                styles.emptyBtn,
                pressed && styles.pressed,
              ]}
            >
              <Plus color={colors.black} size={18} strokeWidth={2.6} />
              <Text style={styles.emptyBtnText}>{t('collection.addWatch')}</Text>
            </Pressable>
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
                      setEditingWatch(watch);
                    }}
                    onDelete={() => confirmDelete(watch)}
                    onLongPress={() => confirmDelete(watch)}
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
        onSave={onAddWatch}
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
