import * as Haptics from 'expo-haptics';
import { Ban, Check, Palette } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { radii, spacing } from '../constants/theme';
import { DIAL_COLOR_PALETTE } from '../constants/watches';
import { useTheme } from '../contexts/ThemeContext';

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
  const { palette } = useTheme();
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
              <View
                style={[
                  styles.ring,
                  selected && { borderColor: palette.accent },
                ]}
              >
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: option.hex },
                    light && [
                      styles.swatchLightBorder,
                      { borderColor: palette.border },
                    ],
                  ]}
                >
                  {selected ? (
                    <Check
                      size={16}
                      strokeWidth={3}
                      color={light ? palette.black : palette.white}
                    />
                  ) : null}
                </View>
              </View>
              <Text
                style={[
                  styles.label,
                  { color: palette.textSecondary },
                  selected && [styles.labelSelected, { color: palette.accent }],
                ]}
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
          {
            borderColor: palette.border,
            backgroundColor: palette.background,
          },
          normalized === null && {
            borderColor: palette.accent,
            backgroundColor: palette.accentSoft,
          },
          pressed && styles.pressed,
        ]}
      >
        <Ban
          size={15}
          color={normalized === null ? palette.accent : palette.textSecondary}
        />
        <Text
          style={[
            styles.noColorText,
            { color: palette.textSecondary },
            normalized === null && { color: palette.accent },
          ]}
        >
          {t('collection.noColorOption')}
        </Text>
      </Pressable>

      <View
        style={[
          styles.customRow,
          {
            backgroundColor: palette.background,
            borderColor: palette.border,
          },
        ]}
      >
        <View style={styles.customLabelWrap}>
          <Palette color={palette.accent} size={15} />
          <Text style={[styles.customLabel, { color: palette.textSecondary }]}>
            {t('collection.customColorLabel')}
          </Text>
        </View>
        <View style={styles.customInputWrap}>
          <View
            style={[
              styles.customSwatch,
              {
                backgroundColor: validPreview,
                borderColor: palette.border,
              },
            ]}
          />
          <TextInput
            style={[
              styles.hexInput,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
            value={hexInput}
            onChangeText={handleHexChange}
            placeholder="#D4AF37"
            placeholderTextColor={palette.textTertiary}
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
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLightBorder: {
    borderWidth: 1,
  },
  label: {
    marginTop: 4,
    fontSize: 11,
    textAlign: 'center',
  },
  labelSelected: {
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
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
  },
  hexInput: {
    width: 82,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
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
  },
  noColorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
