import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radii, spacing } from '../constants/theme';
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
      return { backgroundColor: palette.surfaceElevated };
    }
    if (day.count === 1) {
      return { backgroundColor: palette.accentSoft, borderWidth: 1, borderColor: palette.accentBorder };
    }
    return { backgroundColor: palette.accent };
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
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>
            {t('stats.heatmapLess')}
          </Text>
          <View
            style={[
              styles.legendDot,
              { backgroundColor: palette.surfaceElevated },
            ]}
          />
          <View
            style={[
              styles.legendDot,
              {
                backgroundColor: palette.accentSoft,
                borderWidth: 1,
                borderColor: palette.accentBorder,
              },
            ]}
          />
          <View
            style={[styles.legendDot, { backgroundColor: palette.accent }]}
          />
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>
            {t('stats.heatmapMore')}
          </Text>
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
                    active && {
                      borderWidth: 1.5,
                      borderColor: palette.textPrimary,
                    },
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>

      {selectedDay ? (
        <View style={[styles.tooltip, { borderTopColor: palette.border }]}>
          <Text style={[styles.tooltipDate, { color: palette.textSecondary }]}>
            {selectedDay.date}
          </Text>
          <View style={styles.tooltipRight}>
            {selectedDay.primaryColor ? (
              <View
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: selectedDay.primaryColor,
                    borderColor: palette.border,
                  },
                ]}
              />
            ) : null}
            <Text style={[styles.tooltipCount, { color: palette.accent }]}>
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
    borderRadius: radii.xl,
    borderWidth: 1,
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
  tooltip: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tooltipDate: {
    fontSize: 12,
    fontWeight: '600',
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
  },
  tooltipCount: {
    fontSize: 12,
    fontWeight: '700',
  },
});
