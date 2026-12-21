import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import type { HeatmapDay } from '../types';

interface HeatmapCalendarProps {
  days: HeatmapDay[];
}

export function HeatmapCalendar({ days }: HeatmapCalendarProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null);

  // 7 günlük sütunlara (haftalara) böl
  const weeks = useMemo(() => {
    const result: HeatmapDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7));
    }
    return result;
  }, [days]);

  const getCellStyle = (day: HeatmapDay) => {
    if (day.count <= 0) {
      return { backgroundColor: '#232329' };
    }
    if (day.count === 1) {
      return { backgroundColor: 'rgba(212, 175, 55, 0.52)' };
    }
    return { backgroundColor: colors.accent };
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {t('stats.heatmapTitle')}
        </Text>
        <View style={styles.legend}>
          <Text style={styles.legendText}>{t('stats.heatmapLess')}</Text>
          <View style={[styles.legendDot, { backgroundColor: '#232329' }]} />
          <View
            style={[
              styles.legendDot,
              { backgroundColor: 'rgba(212, 175, 55, 0.52)' },
            ]}
          />
          <View
            style={[styles.legendDot, { backgroundColor: colors.accent }]}
          />
          <Text style={styles.legendText}>{t('stats.heatmapMore')}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {weeks.map((week, weekIdx) => (
          <View key={weekIdx} style={styles.column}>
            {week.map((day) => {
              const active = selectedDay?.date === day.date;
              return (
                <Pressable
                  key={day.date}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedDay((prev) =>
                      prev?.date === day.date ? null : day
                    );
                  }}
                  style={[
                    styles.cell,
                    getCellStyle(day),
                    active && styles.cellSelected,
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>

      {selectedDay ? (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipDate}>{selectedDay.date}</Text>
          <View style={styles.tooltipRight}>
            {selectedDay.primaryColor ? (
              <View
                style={[
                  styles.colorDot,
                  { backgroundColor: selectedDay.primaryColor },
                ]}
              />
            ) : null}
            <Text style={styles.tooltipCount}>
              {selectedDay.count} {t('common.times')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  column: {
    flex: 1,
    gap: 4,
  },
  cell: {
    aspectRatio: 1,
    borderRadius: 4,
  },
  cellSelected: {
    borderWidth: 1.5,
    borderColor: colors.textPrimary,
  },
  tooltip: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tooltipDate: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tooltipRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tooltipCount: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
});
