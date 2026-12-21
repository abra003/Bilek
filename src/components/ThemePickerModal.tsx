import * as Haptics from 'expo-haptics';
import { Check, Palette, X } from 'lucide-react-native';
import React from 'react';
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
import {
  THEME_OPTIONS,
  useTheme,
  type ThemeId,
} from '../contexts/ThemeContext';

interface ThemePickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ThemePickerModal({ visible, onClose }: ThemePickerModalProps) {
  const { t } = useTranslation();
  const { themeId, palette, setThemeMode } = useTheme();

  const handleSelect = async (id: ThemeId) => {
    void Haptics.selectionAsync();
    await setThemeMode(id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: palette.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Palette color={palette.accent} size={18} strokeWidth={2.2} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t('settings.themePickerTitle')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: palette.surfaceElevated },
                pressed && styles.pressed,
              ]}
            >
              <X color={palette.textSecondary} size={16} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.grid}
          >
            {THEME_OPTIONS.map((opt) => {
              const isSelected = opt.id === themeId;
              const p = opt.palette;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => void handleSelect(opt.id)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      backgroundColor: isSelected
                        ? palette.accentSoft
                        : palette.surfaceElevated,
                      borderColor: isSelected
                        ? palette.accentBorder
                        : palette.border,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.swatchRow}>
                    <View
                      style={[
                        styles.swatchPreview,
                        {
                          backgroundColor: p.background,
                          borderColor: p.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.swatchSurface,
                          { backgroundColor: p.surface },
                        ]}
                      />
                      <View
                        style={[
                          styles.swatchAccent,
                          { backgroundColor: p.accent },
                        ]}
                      />
                    </View>
                    {isSelected ? (
                      <View
                        style={[
                          styles.checkBadge,
                          { backgroundColor: palette.accent },
                        ]}
                      >
                        <Check
                          color={palette.mode === 'dark' ? '#000' : '#FFF'}
                          size={11}
                          strokeWidth={3}
                        />
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.optionLabel,
                      {
                        color: isSelected
                          ? palette.accent
                          : palette.textPrimary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {t(opt.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.doneButton,
              { backgroundColor: palette.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.doneText,
                { color: palette.mode === 'dark' ? palette.black : palette.white },
              ]}
            >
              {t('common.ok')}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%',
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionCard: {
    width: '48.5%',
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.sm + 2,
    gap: 8,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  swatchPreview: {
    width: 48,
    height: 28,
    borderRadius: radii.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 4,
  },
  swatchSurface: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  swatchAccent: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  checkBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  doneButton: {
    borderRadius: radii.lg,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
