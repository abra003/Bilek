import type { Session, User } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type OAuthProvider = 'google' | 'apple';

export interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAnonymous: boolean;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  signUpWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signInWithOAuth: (
    provider: OAuthProvider
  ) => Promise<{ error: string | null; canceled?: boolean }>;
  signInAnonymously: () => Promise<{ error: string | null }>;
  signOut: () => Promise<{ error: string | null }>;
}

function extractAuthParams(url: string): {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  errorDescription: string | null;
} {
  const [withoutHash, hashPart = ''] = url.split('#');
  const queryPart = withoutHash.includes('?')
    ? withoutHash.split('?')[1] ?? ''
    : '';
  const queryParams = new URLSearchParams(queryPart);
  const hashParams = new URLSearchParams(hashPart);

  return {
    code: queryParams.get('code') ?? hashParams.get('code'),
    accessToken:
      hashParams.get('access_token') ?? queryParams.get('access_token'),
    refreshToken:
      hashParams.get('refresh_token') ?? queryParams.get('refresh_token'),
    errorDescription:
      queryParams.get('error_description') ??
      hashParams.get('error_description') ??
      queryParams.get('error') ??
      hashParams.get('error'),
  };
}

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMounted) {
          setSession(data.session ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      return { error: error ? error.message : null };
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        return { error: error.message, needsEmailConfirmation: false };
      }
      return {
        error: null,
        needsEmailConfirmation: data.session === null,
      };
    },
    []
  );

  const signInWithOAuth = useCallback(async (provider: OAuthProvider) => {
    const redirectTo = makeRedirectUri({
      scheme: 'bilek',
      path: 'auth/callback',
    });

    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      return { error: error ? error.message : null };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (error || !data?.url) {
      return { error: error?.message ?? 'OAuth URL could not be created' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success' || !result.url) {
      return { error: null, canceled: true };
    }

    const { code, accessToken, refreshToken, errorDescription } =
      extractAuthParams(result.url);

    if (errorDescription) {
      return { error: errorDescription };
    }

    if (code) {
      const { error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);
      return { error: exchangeError ? exchangeError.message : null };
    }

    if (accessToken && refreshToken) {
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      return { error: sessionError ? sessionError.message : null };
    }

    return { error: 'Authentication response did not include a session.' };
  }, []);

  const signInAnonymously = useCallback(async () => {
    const { error } = await supabase.auth.signInAnonymously();
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      setSession(null);
      return { error: error ? error.message : null };
    } catch (error) {
      setSession(null);
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, []);

  const user = session?.user ?? null;

  return {
    session,
    user,
    loading,
    isAnonymous: Boolean(user?.is_anonymous),
    signInWithEmail,
    signUpWithEmail,
    signInWithOAuth,
    signInAnonymously,
    signOut,
  };
}
