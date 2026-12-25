import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Watch } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

export type ConsentStatus = 'unset' | 'granted' | 'denied';

const CONSENT_STORAGE_KEY = 'bilek.anonymousStatsConsent';

export async function getAnonymousStatsConsent(): Promise<ConsentStatus> {
  try {
    const raw = await AsyncStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'granted' || raw === 'denied') {
      return raw;
    }
    return 'unset';
  } catch {
    return 'unset';
  }
}

export async function setAnonymousStatsConsent(
  next: 'granted' | 'denied'
): Promise<void> {
  try {
    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, next);
  } catch {
    // AsyncStorage yazılamasa da oturum devam eder
  }
}

export async function reportAnonymousWatchWear(
  watch: Pick<Watch, 'brand' | 'name' | 'reference_number'>
): Promise<void> {
  if (!isSupabaseConfigured) return;

  try {
    const consent = await getAnonymousStatsConsent();
    if (consent !== 'granted') return;

    await supabase.rpc('increment_popular_watch_stat', {
      p_brand: watch.brand?.trim() || null,
      p_name: watch.name.trim(),
      p_reference_number: watch.reference_number?.trim() || null,
    });
  } catch {
    // Anonim istatistik hatası kullanıcı deneyimini asla kesmemeli
  }
}
