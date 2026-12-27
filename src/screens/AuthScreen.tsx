import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, Watch as WatchIcon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ConsentModal } from '../components/ConsentModal';
import { radii, spacing } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import type { OAuthProvider } from '../hooks/useAuth';
import { getCurrentLanguage, setAppLanguage } from '../i18n';
import {
  getAnonymousStatsConsent,
  setAnonymousStatsConsent,
} from '../lib/analyticsConsent';
import { isSupabaseConfigured } from '../lib/supabase';

function GoogleLogo() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-2H12z"
      />
    </Svg>
  );
}

interface AuthScreenProps {
  onSignInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  onSignUpWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  onSignInWithOAuth: (
    provider: OAuthProvider
  ) => Promise<{ error: string | null; canceled?: boolean }>;
  onSignInAnonymously: () => Promise<{ error: string | null }>;
}

export function AuthScreen({
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignInWithOAuth,
  onSignInAnonymously,
}: AuthScreenProps) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [oauthSubmitting, setOauthSubmitting] = useState<OAuthProvider | null>(
    null
  );
  const [guestSubmitting, setGuestSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [consentVisible, setConsentVisible] = useState(false);

  useEffect(() => {
    void getAnonymousStatsConsent().then((status) => {
      if (status === 'unset') {
        setConsentVisible(true);
      }
    });
  }, []);

  const handleConsentChoice = async (choice: 'granted' | 'denied') => {
    setConsentVisible(false);
    await setAnonymousStatsConsent(choice);
  };

  const currentLang = getCurrentLanguage();
  const busy = submitting || guestSubmitting || oauthSubmitting !== null;

  const handleToggleLanguage = async () => {
    void Haptics.selectionAsync();
    await setAppLanguage(currentLang === 'tr' ? 'en' : 'tr');
  };

  const handleSubmit = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert(t('auth.missingConfigTitle'), t('auth.missingConfigBody'));
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@') || password.length < 6) {
      setErrorMsg(t('auth.invalidInput'));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'signIn') {
        const { error } = await onSignInWithEmail(trimmedEmail, password);
        if (error) {
          setErrorMsg(error);
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error
          );
        } else {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        }
      } else {
        const { error, needsEmailConfirmation } = await onSignUpWithEmail(
          trimmedEmail,
          password
        );
        if (error) {
          setErrorMsg(error);
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error
          );
        } else if (needsEmailConfirmation) {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
          Alert.alert(t('auth.checkEmailTitle'), t('auth.checkEmailBody'));
          setMode('signIn');
        } else {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthLogin = async (provider: OAuthProvider) => {
    if (!isSupabaseConfigured) {
      Alert.alert(t('auth.missingConfigTitle'), t('auth.missingConfigBody'));
      return;
    }

    setErrorMsg(null);
    setOauthSubmitting(provider);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const { error, canceled } = await onSignInWithOAuth(provider);
      if (canceled) {
        return;
      }
      if (error) {
        const lower = error.toLowerCase();
        setErrorMsg(
          lower.includes('provider is not enabled') ||
            lower.includes('unsupported provider')
            ? t('auth.providerNotEnabled')
            : error
        );
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      }
    } finally {
      setOauthSubmitting(null);
    }
  };

  const handleGuestLogin = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert(t('auth.missingConfigTitle'), t('auth.missingConfigBody'));
      return;
    }

    setErrorMsg(null);
    setGuestSubmitting(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const { error } = await onSignInAnonymously();
      if (error) {
        const lower = error.toLowerCase();
        setErrorMsg(
          lower.includes('provider is not enabled') ||
            lower.includes('unsupported provider')
            ? t('auth.providerNotEnabled')
            : error
        );
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      }
    } finally {
      setGuestSubmitting(false);
    }
  };

  const onAccentTextColor =
    palette.mode === 'dark' ? palette.black : palette.white;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <LinearGradient
        colors={[palette.accentSoft, 'transparent']}
        style={styles.topGlow}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.topBar}>
              <Pressable
                onPress={handleToggleLanguage}
                style={({ pressed }) => [
                  styles.langChip,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.langChipText, { color: palette.textSecondary }]}
                >
                  {currentLang === 'tr' ? 'TR / EN' : 'EN / TR'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.hero}>
              <View
                style={[
                  styles.logoBadge,
                  {
                    backgroundColor: palette.accentSoft,
                    borderColor: palette.accentBorder,
                  },
                ]}
              >
                <WatchIcon color={palette.accent} size={32} strokeWidth={1.7} />
              </View>
              <Text style={[styles.brandName, { color: palette.textPrimary }]}>
                {t('appName')}
              </Text>
              <Text style={[styles.tagline, { color: palette.accent }]}>
                {t('auth.tagline')}
              </Text>
              <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
                {t('auth.subtitle')}
              </Text>
            </View>

            {!isSupabaseConfigured ? (
              <View
                style={[
                  styles.warningCard,
                  {
                    backgroundColor: palette.dangerSoft,
                    borderColor: palette.danger,
                  },
                ]}
              >
                <Text style={[styles.warningTitle, { color: palette.danger }]}>
                  {t('auth.missingConfigTitle')}
                </Text>
                <Text style={[styles.warningBody, { color: palette.textPrimary }]}>
                  {t('auth.missingConfigBody')}
                </Text>
              </View>
            ) : null}

            <View
              style={[
                styles.card,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  },
                ]}
                value={email}
                onChangeText={setEmail}
                placeholder={t('auth.emailPlaceholder')}
                placeholderTextColor={palette.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                editable={!busy}
              />

              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  },
                ]}
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={palette.textTertiary}
                secureTextEntry
                autoCapitalize="none"
                textContentType={
                  mode === 'signIn' ? 'password' : 'newPassword'
                }
                editable={!busy}
                onSubmitEditing={handleSubmit}
              />

              {errorMsg ? (
                <Text style={[styles.errorText, { color: palette.danger }]}>
                  {errorMsg}
                </Text>
              ) : null}

              <Pressable
                onPress={handleSubmit}
                disabled={busy}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: palette.accent },
                  (pressed || busy) && styles.pressed,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator color={onAccentTextColor} />
                ) : (
                  <Text
                    style={[
                      styles.primaryButtonText,
                      { color: onAccentTextColor },
                    ]}
                  >
                    {mode === 'signIn' ? t('auth.signIn') : t('auth.signUp')}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setMode((prev) => (prev === 'signIn' ? 'signUp' : 'signIn'));
                }}
                disabled={busy}
                style={styles.switchButton}
              >
                <Text
                  style={[
                    styles.switchButtonText,
                    { color: palette.textSecondary },
                  ]}
                >
                  {mode === 'signIn'
                    ? t('auth.switchToSignUp')
                    : t('auth.switchToSignIn')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.dividerRow}>
              <View
                style={[styles.dividerLine, { backgroundColor: palette.border }]}
              />
              <Text
                style={[styles.dividerText, { color: palette.textTertiary }]}
              >
                {t('common.or')}
              </Text>
              <View
                style={[styles.dividerLine, { backgroundColor: palette.border }]}
              />
            </View>

            <View style={styles.oauthStack}>
              <Pressable
                onPress={() => void handleOAuthLogin('google')}
                disabled={busy}
                style={({ pressed }) => [
                  styles.oauthButton,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  },
                  (pressed || busy) && styles.pressed,
                ]}
              >
                {oauthSubmitting === 'google' ? (
                  <ActivityIndicator color={palette.textPrimary} />
                ) : (
                  <>
                    <GoogleLogo />
                    <Text
                      style={[
                        styles.oauthButtonText,
                        { color: palette.textPrimary },
                      ]}
                    >
                      {t('auth.continueWithGoogle')}
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={handleGuestLogin}
                disabled={busy}
                style={({ pressed }) => [
                  styles.guestButton,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.accentBorder,
                  },
                  (pressed || busy) && styles.pressed,
                ]}
              >
                {guestSubmitting ? (
                  <ActivityIndicator color={palette.accent} />
                ) : (
                  <>
                    <Sparkles color={palette.accent} size={18} strokeWidth={2} />
                    <Text
                      style={[styles.guestButtonText, { color: palette.accent }]}
                    >
                      {t('auth.continueGuest')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>

            <Text style={[styles.guestNote, { color: palette.textTertiary }]}>
              {t('auth.guestNote')}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ConsentModal
        visible={consentVisible}
        onAllow={() => void handleConsentChoice('granted')}
        onDecline={() => void handleConsentChoice('denied')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 340,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    justifyContent: 'center',
  },
  topBar: {
    alignItems: 'flex-end',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  langChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  langChipText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  hero: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  brandName: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: spacing.sm,
    maxWidth: 300,
  },
  warningCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  warningBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    gap: spacing.md,
  },
  input: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
  },
  primaryButton: {
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  switchButton: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  switchButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  oauthStack: {
    gap: spacing.sm,
  },
  oauthButton: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  oauthButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  guestButton: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  guestButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  guestNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
