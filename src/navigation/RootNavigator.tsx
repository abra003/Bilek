import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BarChart3, Grid2x2, Settings, Watch } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SwipeableTabView } from '../components/SwipeableTabView';
import { spacing } from '../constants/theme';
import { useErrorModal } from '../contexts/ErrorContext';
import { useTheme } from '../contexts/ThemeContext';
import { getCurrentLanguage } from '../i18n';
import { useAuth } from '../hooks/useAuth';
import { useWatches } from '../hooks/useWatches';
import { useWristLogs } from '../hooks/useWristLogs';
import { reportAnonymousWatchWear } from '../lib/analyticsConsent';
import {
  disableDailyReminder,
  scheduleDailyReminder,
  type ReminderSettings,
} from '../lib/notifications';
import { toLocalDateString } from '../utils/date';
import { AuthScreen } from '../screens/AuthScreen';
import { CollectionScreen } from '../screens/CollectionScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { WrappedScreen } from '../screens/WrappedScreen';
import type { StatsFilter, WatchInput, WatchUpdateInput } from '../types';
import { formatLongDate } from '../utils/date';

type RootStackParamList = {
  MainTabs: undefined;
  Wrapped: undefined;
};

type MainTabParamList = {
  Home: undefined;
  Collection: undefined;
  Stats: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

interface RootNavigatorProps {
  reminder: ReminderSettings;
  onReminderChange: (next: ReminderSettings) => void;
}

export function RootNavigator({
  reminder,
  onReminderChange,
}: RootNavigatorProps) {
  const { t } = useTranslation();
  const { showError } = useErrorModal();
  const { mode, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBottomPadding = Math.max(insets.bottom, 8);
  const auth = useAuth();
  const userId = auth.user?.id;

  const navigationTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.accent,
        background: palette.background,
        card: palette.surface,
        text: palette.textPrimary,
        border: palette.border,
        notification: palette.accent,
      },
    };
  }, [mode, palette]);

  const watchesState = useWatches(userId);
  const ownedWatches = useMemo(
    () => watchesState.watches.filter((w) => !w.is_wishlist),
    [watchesState.watches]
  );
  const logsState = useWristLogs(userId);
  const [statsFilter, setStatsFilter] = useState<StatsFilter>('month');
  const [wrappedMode, setWrappedMode] = useState<
    'standard' | 'weekly' | 'yearly'
  >('standard');

  const refreshAll = useCallback(async () => {
    await Promise.all([watchesState.refresh(), logsState.refresh()]);
  }, [watchesState, logsState]);

  const handleAddWatch = useCallback(
    async (input: WatchInput) => {
      await watchesState.addWatch(input);
    },
    [watchesState]
  );

  const handleUpdateWatch = useCallback(
    async (watchId: string, input: WatchUpdateInput) => {
      await watchesState.updateWatch(watchId, input);
    },
    [watchesState]
  );

  const handleDeleteWatch = useCallback(
    async (watchId: string) => {
      await watchesState.deleteWatch(watchId);
      await logsState.refresh();
    },
    [watchesState, logsState]
  );

  const handleLogWatch = useCallback(
    async (watchId: string, loggedDate?: string) => {
      const targetDate = loggedDate ?? toLocalDateString();
      const alreadyLogged = logsState.logs.some(
        (l) => l.watch_id === watchId && l.logged_date === targetDate
      );
      await logsState.logWatch(watchId, loggedDate);
      if (!alreadyLogged) {
        const watch = watchesState.watches.find((w) => w.id === watchId);
        if (watch) {
          void reportAnonymousWatchWear(watch);
        }
      }
    },
    [logsState, watchesState.watches]
  );

  const handleToggleReminder = useCallback(
    async (enabled: boolean) => {
      try {
        if (!enabled) {
          const next = await disableDailyReminder(
            reminder.hour,
            reminder.minute
          );
          onReminderChange(next);
          return;
        }

        const result = await scheduleDailyReminder(
          reminder.hour,
          reminder.minute,
          t('settings.notificationTitle'),
          t('settings.notificationBody')
        );
        onReminderChange(result.settings);
        if (result.unsupportedOnWeb) {
          showError(new Error(t('settings.notificationWebUnsupported')));
        } else if (!result.granted) {
          showError(new Error(t('settings.notificationPermission')));
        }
      } catch (error) {
        showError(error);
      }
    },
    [onReminderChange, reminder.hour, reminder.minute, showError, t]
  );

  const handleSelectReminderTime = useCallback(
    async (hour: number, minute: number) => {
      try {
        if (!reminder.enabled) {
          onReminderChange({ enabled: false, hour, minute });
          return;
        }

        const result = await scheduleDailyReminder(
          hour,
          minute,
          t('settings.notificationTitle'),
          t('settings.notificationBody')
        );
        onReminderChange(result.settings);
        if (result.unsupportedOnWeb) {
          showError(new Error(t('settings.notificationWebUnsupported')));
        } else if (!result.granted) {
          showError(new Error(t('settings.notificationPermission')));
        }
      } catch (error) {
        showError(error);
      }
    },
    [onReminderChange, reminder.enabled, showError, t]
  );

  const handleSignOut = useCallback(async () => {
    const { error } = await auth.signOut();
    if (error) {
      showError(new Error(error));
    }
  }, [auth, showError]);

  if (auth.loading) {
    return (
      <View style={[styles.splash, { backgroundColor: palette.background }]}>
        <ActivityIndicator color={palette.accent} size="large" />
      </View>
    );
  }

  if (!auth.session) {
    return (
      <AuthScreen
        onSignInWithEmail={auth.signInWithEmail}
        onSignUpWithEmail={auth.signUpWithEmail}
        onSignInWithOAuth={auth.signInWithOAuth}
        onSignInAnonymously={auth.signInAnonymously}
      />
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs">
          {({ navigation: stackNav }) => (
            <SafeAreaView
              style={[styles.mainWrap, { backgroundColor: palette.background }]}
              edges={['top']}
            >
              <View style={styles.persistentDateBar}>
                <Text
                  style={[
                    styles.persistentDateText,
                    { color: palette.accent },
                  ]}
                >
                  {formatLongDate(new Date(), getCurrentLanguage())}
                </Text>
              </View>

              <Tab.Navigator
                screenOptions={{
                  headerShown: false,
                  animation: 'shift',
                  transitionSpec: {
                    animation: 'timing',
                    config: { duration: 240 },
                  },
                  tabBarStyle: [
                    styles.tabBar,
                    {
                      height: 58 + tabBottomPadding,
                      paddingBottom: tabBottomPadding,
                      backgroundColor: palette.tabBar,
                      borderTopColor: palette.border,
                    },
                  ],
                  tabBarActiveTintColor: palette.accent,
                  tabBarInactiveTintColor: palette.textSecondary,
                  tabBarLabelStyle: styles.tabLabel,
                }}
              >
              <Tab.Screen
                name="Home"
                options={{
                  title: t('tabs.home'),
                  tabBarIcon: ({ color, size }) => (
                    <Watch color={color} size={size} strokeWidth={2} />
                  ),
                }}
              >
                {({ navigation: tabNav }) => (
                  <SwipeableTabView
                    onSwipeLeft={() => tabNav.navigate('Collection')}
                  >
                    <HomeScreen
                      watches={ownedWatches}
                      logs={logsState.logs}
                      todayLogs={logsState.todayLogs}
                      loading={watchesState.loading || logsState.loading}
                      reminder={reminder}
                      onRefresh={refreshAll}
                      onLogWatch={handleLogWatch}
                      onReplaceTodayWatch={logsState.replaceTodayWatch}
                      onRemoveLog={logsState.removeLog}
                      onUpdateLogNote={logsState.updateLogNote}
                      onAddWatch={handleAddWatch}
                      onOpenSettings={() => tabNav.navigate('Settings')}
                    />
                  </SwipeableTabView>
                )}
              </Tab.Screen>

              <Tab.Screen
                name="Collection"
                options={{
                  title: t('tabs.collection'),
                  tabBarIcon: ({ color, size }) => (
                    <Grid2x2 color={color} size={size} strokeWidth={2} />
                  ),
                }}
              >
                {({ navigation: tabNav }) => (
                  <SwipeableTabView
                    onSwipeRight={() => tabNav.navigate('Home')}
                    onSwipeLeft={() => tabNav.navigate('Stats')}
                  >
                    <CollectionScreen
                      watches={watchesState.watches}
                      logs={logsState.logs}
                      loading={watchesState.loading}
                      onRefresh={watchesState.refresh}
                      onAddWatch={handleAddWatch}
                      onUpdateWatch={handleUpdateWatch}
                      onDeleteWatch={handleDeleteWatch}
                      onMoveToCollection={watchesState.moveToCollection}
                    />
                  </SwipeableTabView>
                )}
              </Tab.Screen>

              <Tab.Screen
                name="Stats"
                options={{
                  title: t('tabs.stats'),
                  tabBarIcon: ({ color, size }) => (
                    <BarChart3 color={color} size={size} strokeWidth={2} />
                  ),
                }}
              >
                {({ navigation: tabNav }) => (
                  <SwipeableTabView
                    onSwipeRight={() => tabNav.navigate('Collection')}
                    onSwipeLeft={() => tabNav.navigate('Settings')}
                  >
                    <StatsScreen
                      watches={ownedWatches}
                      logs={logsState.logs}
                      filter={statsFilter}
                      onFilterChange={setStatsFilter}
                      onOpenWrapped={() => {
                        setWrappedMode('standard');
                        stackNav.navigate('Wrapped');
                      }}
                      onOpenWeeklyWrapped={() => {
                        setWrappedMode('weekly');
                        stackNav.navigate('Wrapped');
                      }}
                      onOpenYearlyWrapped={() => {
                        setWrappedMode('yearly');
                        stackNav.navigate('Wrapped');
                      }}
                      onRefresh={refreshAll}
                    />
                  </SwipeableTabView>
                )}
              </Tab.Screen>

              <Tab.Screen
                name="Settings"
                options={{
                  title: t('tabs.settings'),
                  tabBarIcon: ({ color, size }) => (
                    <Settings color={color} size={size} strokeWidth={2} />
                  ),
                }}
              >
                {({ navigation: tabNav }) => (
                  <SwipeableTabView
                    onSwipeRight={() => tabNav.navigate('Stats')}
                  >
                    <SettingsScreen
                      userEmail={auth.user?.email ?? null}
                      isAnonymous={auth.isAnonymous}
                      watches={watchesState.watches}
                      logs={logsState.logs}
                      reminder={reminder}
                      onToggleReminder={handleToggleReminder}
                      onSelectReminderTime={handleSelectReminderTime}
                      onSignOut={handleSignOut}
                    />
                  </SwipeableTabView>
                )}
              </Tab.Screen>
            </Tab.Navigator>
            </SafeAreaView>
          )}
        </Stack.Screen>

        <Stack.Screen
          name="Wrapped"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
          }}
        >
          {({ navigation }) => (
            <WrappedScreen
              watches={ownedWatches}
              logs={logsState.logs}
              filter={statsFilter}
              wrappedMode={wrappedMode}
              onClose={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainWrap: {
    flex: 1,
  },
  persistentDateBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: 2,
  },
  persistentDateText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tabBar: {
    borderTopWidth: 1,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
