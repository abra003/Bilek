import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../constants/theme';

interface StoryProgressBarProps {
  total: number;
  currentIndex: number;
}

export function StoryProgressBar({
  total,
  currentIndex,
}: StoryProgressBarProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, idx) => {
        const filled = idx <= currentIndex;
        return (
          <View key={idx} style={styles.track}>
            <View style={[styles.fill, filled && styles.fillActive]} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: spacing.lg,
  },
  track: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
  },
  fill: {
    width: '0%',
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  fillActive: {
    width: '100%',
  },
});
