import * as Haptics from 'expo-haptics';
import React, { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface SwipeableTabViewProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

/**
 * Sekmeler arası yatay kaydırma (dikey ScrollView ile çakışmaz).
 */
export function SwipeableTabView({
  children,
  onSwipeLeft,
  onSwipeRight,
}: SwipeableTabViewProps) {
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-28, 28])
        .failOffsetY([-18, 18])
        .onEnd((event) => {
          const isLeft =
            event.translationX < -55 || event.velocityX < -550;
          const isRight =
            event.translationX > 55 || event.velocityX > 550;

          if (isLeft && onSwipeLeft) {
            void Haptics.selectionAsync();
            onSwipeLeft();
          } else if (isRight && onSwipeRight) {
            void Haptics.selectionAsync();
            onSwipeRight();
          }
        }),
    [onSwipeLeft, onSwipeRight]
  );

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.flex}>{children}</View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
