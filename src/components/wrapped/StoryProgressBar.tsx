import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

interface StoryProgressBarProps {
  total: number;
  currentIndex: number;
  durationMs?: number;
  paused?: boolean;
  onComplete?: () => void;
}

export function StoryProgressBar({
  total,
  currentIndex,
  durationMs = 7000,
  paused = false,
  onComplete,
}: StoryProgressBarProps) {
  const { palette } = useTheme();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (total <= 1) {
      progressAnim.setValue(1);
      return;
    }

    progressAnim.setValue(0);
    if (paused) return;

    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished) {
        onCompleteRef.current?.();
      }
    });

    return () => {
      anim.stop();
    };
  }, [currentIndex, total, durationMs, paused, progressAnim]);

  const activeWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, idx) => {
        const isPast = idx < currentIndex;
        const isActive = idx === currentIndex;

        return (
          <View
            key={idx}
            style={[
              styles.track,
              {
                backgroundColor:
                  palette.mode === 'dark'
                    ? 'rgba(255, 255, 255, 0.2)'
                    : 'rgba(0, 0, 0, 0.14)',
              },
            ]}
          >
            {isPast ? (
              <View
                style={[
                  styles.fill,
                  styles.fillFull,
                  { backgroundColor: palette.accent },
                ]}
              />
            ) : isActive ? (
              <Animated.View
                style={[
                  styles.fill,
                  { backgroundColor: palette.accent, width: activeWidth },
                ]}
              />
            ) : (
              <View style={[styles.fill, { backgroundColor: palette.accent }]} />
            )}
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
    borderRadius: 2,
  },
  fillFull: {
    width: '100%',
  },
});
