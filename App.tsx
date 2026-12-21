import './src/i18n';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorProvider } from './src/contexts/ErrorContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { hydrateLanguage } from './src/i18n';
import {
  DEFAULT_REMINDER_SETTINGS,
  loadReminderSettings,
  type ReminderSettings,
} from './src/lib/notifications';
import { RootNavigator } from './src/navigation/RootNavigator';

void SplashScreen.preventAutoHideAsync();

function AppShell({
  ready,
  reminder,
  onReminderChange,
}: {
  ready: boolean;
  reminder: ReminderSettings;
  onReminderChange: (next: ReminderSettings) => void;
}) {
  const { mode, palette } = useTheme();
  const [showSplashOverlay, setShowSplashOverlay] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!ready) return;

    void SplashScreen.hideAsync();

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => {
        setShowSplashOverlay(false);
      });
    }, 1100);

    return () => clearTimeout(timer);
  }, [fadeAnim, ready]);

  return (
    <GestureHandlerRootView
      style={[styles.root, { backgroundColor: palette.background }]}
    >
      <SafeAreaProvider>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <ErrorProvider>
          {ready ? (
            <RootNavigator
              reminder={reminder}
              onReminderChange={onReminderChange}
            />
          ) : null}
        </ErrorProvider>

        {showSplashOverlay ? (
          <Animated.View
            style={[styles.splashOverlay, { opacity: fadeAnim }]}
            pointerEvents="none"
          >
            <Image
              source={require('./assets/splash-icon.png')}
              style={styles.splashLogo}
              contentFit="contain"
            />
            <Text style={styles.splashBrand}>Bilek</Text>
            <Text style={styles.splashMaker}>Abra</Text>
          </Animated.View>
        ) : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [reminder, setReminder] = useState<ReminderSettings>(
    DEFAULT_REMINDER_SETTINGS
  );

  useEffect(() => {
    let active = true;

    Promise.all([hydrateLanguage(), loadReminderSettings()])
      .then(([, loadedReminder]) => {
        if (!active) return;
        setReminder(loadedReminder);
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ThemeProvider>
      <AppShell
        ready={ready}
        reminder={reminder}
        onReminderChange={setReminder}
      />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  splashLogo: {
    width: 164,
    height: 164,
  },
  splashBrand: {
    marginTop: 12,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#F5F5F7',
  },
  splashMaker: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    color: '#e2bb68',
  },
});
