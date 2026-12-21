import * as Haptics from 'expo-haptics';
import { Ban, Check, Palette } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import { DIAL_COLOR_PALETTE } from '../constants/watches';

interface DialColorPickerProps {
  value: string | null;
  onChange: (hex: string | null) => void;
}

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 175;
}

export function DialColorPicker({ value, onChange }: DialColorPickerProps) {
  const { t } = useTranslation();
  const normalized = value ? value.toUpperCase() : null;
  const [hexInput, setHexInput] = useState(normalized ?? '');

  useEffect(() => {
    setHexInput(normalized ?? '');
  }, [normalized]);

  const handleHexChange = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setHexInput('');
      return;
    }
    const cleaned = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    const upper = cleaned.slice(0, 7).toUpperCase();
    setHexInput(upper);
    if (HEX_REGEX.test(upper)) {
      onChange(upper);
    }
  };

  const validPreview = HEX_REGEX.test(hexInput)
    ? hexInput
    : normalized ?? 'transparent';

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {DIAL_COLOR_PALETTE.map((option) => {
          const selected = option.hex.toUpperCase() === normalized;
          const light = isLightColor(option.hex);

          return (
            <Pressable
              key={option.hex}
              onPress={() => {
                void Haptics.selectionAsync();
                onChange(option.hex);
              }}
              style={styles.item}
            >
              <View style={[styles.ring, selected && styles.ringSelected]}>
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: option.hex },
                    light && styles.swatchLightBorder,
                  ]}
                >
                  {selected ? (
                    <Check
                      size={16}
                      strokeWidth={3}
                      color={light ? colors.black : colors.white}
                    />
                  ) : null}
                </View>
              </View>
              <Text
                style={[styles.label, selected && styles.labelSelected]}
                numberOfLines={1}
              >
                {t(option.key)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          onChange(null);
        }}
        style={({ pressed }) => [
          styles.noColorBtn,
          normalized === null && styles.noColorBtnActive,
          pressed && styles.pressed,
        ]}
      >
        <Ban
          size={15}
          color={normalized === null ? colors.accent : colors.textSecondary}
        />
        <Text
          style={[
            styles.noColorText,
            normalized === null && styles.noColorTextActive,
          ]}
        >
          {t('collection.noColorOption')}
        </Text>
      </Pressable>

      <View style={styles.customRow}>
        <View style={styles.customLabelWrap}>
          <Palette color={colors.accent} size={15} />
          <Text style={styles.customLabel}>{t('collection.customColorLabel')}</Text>
        </View>
        <View style={styles.customInputWrap}>
          <View
            style={[
              styles.customSwatch,
              { backgroundColor: validPreview },
            ]}
          />
          <TextInput
            style={styles.hexInput}
            value={hexInput}
            onChangeText={handleHexChange}
            placeholder="#D4AF37"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={7}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  item: {
    width: '22%',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  ring: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringSelected: {
    borderColor: colors.accent,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLightBorder: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  label: {
    marginTop: 4,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  labelSelected: {
    color: colors.accent,
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  customLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  customLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  customInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  customSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  hexInput: {
    width: 82,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  noColorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  noColorBtnActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  noColorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  noColorTextActive: {
    color: colors.accent,
  },
  pressed: {
    opacity: 0.78,
  },
});
