import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { WristLog } from '../types';
import { toLocalDateString } from '../utils/date';
import { toAppError } from '../utils/error';

function normalizeLog(raw: Partial<WristLog> & Pick<WristLog, 'id' | 'user_id' | 'watch_id' | 'logged_date' | 'created_at'>): WristLog {
  const createdLocalDate = toLocalDateString(new Date(raw.created_at));
  return {
    id: raw.id,
    user_id: raw.user_id,
    watch_id: raw.watch_id,
    logged_date: raw.logged_date,
    is_backdated: Boolean(raw.is_backdated) || createdLocalDate !== raw.logged_date,
    note: raw.note ?? null,
    created_at: raw.created_at,
  };
}

export function useWristLogs(userId: string | undefined) {
  const [logs, setLogs] = useState<WristLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const today = toLocalDateString();

  const refresh = useCallback(async () => {
    if (!userId) {
      setLogs([]);
      setLoading(false);
      return;
    }

    setError(null);
    const { data, error: fetchError } = await supabase
      .from('wrist_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    setLogs(((data ?? []) as WristLog[]).map(normalizeLog));
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const todayLogs = useMemo(
    () => logs.filter((log) => log.logged_date === today),
    [logs, today]
  );

  const logWatch = useCallback(
    async (
      watchId: string,
      loggedDate: string = toLocalDateString()
    ): Promise<WristLog | null> => {
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const existing = logs.find(
        (l) => l.watch_id === watchId && l.logged_date === loggedDate
      );
      if (existing) {
        return existing;
      }

      const isBackdated = loggedDate < toLocalDateString();
      const payload: Record<string, unknown> = {
        user_id: userId,
        watch_id: watchId,
        logged_date: loggedDate,
      };
      if (isBackdated) {
        payload.is_backdated = true;
      }

      let { data, error: insertError } = await supabase
        .from('wrist_logs')
        .insert(payload)
        .select('*')
        .single();

      // Eğer DB'de is_backdated sütunu henüz yoksa (PGRST204) sütunsuz tekrar dene
      if (insertError?.code === 'PGRST204' && isBackdated) {
        const retry = await supabase
          .from('wrist_logs')
          .insert({
            user_id: userId,
            watch_id: watchId,
            logged_date: loggedDate,
          })
          .select('*')
          .single();
        data = retry.data;
        insertError = retry.error;
      }

      if (insertError) {
        // Aynı gün aynı saat zaten kayıtlıysa sessizce yoksay (23505 = unique violation)
        if (insertError.code === '23505') {
          await refresh();
          return null;
        }
        console.error('[useWristLogs.logWatch]', insertError);
        throw toAppError(insertError);
      }

      const created = normalizeLog(data as WristLog);
      setLogs((prev) => [created, ...prev]);
      return created;
    },
    [logs, refresh, userId]
  );

  const replaceTodayWatch = useCallback(
    async (oldLogId: string, newWatchId: string): Promise<void> => {
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const todayStr = toLocalDateString();
      const target = logs.find((l) => l.id === oldLogId);
      if (!target || target.watch_id === newWatchId) return;

      const { error: deleteError } = await supabase
        .from('wrist_logs')
        .delete()
        .eq('id', oldLogId)
        .eq('user_id', userId);

      if (deleteError) {
        console.error('[useWristLogs.replaceTodayWatch]', deleteError);
        throw toAppError(deleteError);
      }

      const alreadyHasNew = logs.some(
        (l) =>
          l.id !== oldLogId &&
          l.watch_id === newWatchId &&
          l.logged_date === todayStr
      );

      if (alreadyHasNew) {
        setLogs((prev) => prev.filter((l) => l.id !== oldLogId));
        return;
      }

      const { data, error: insertError } = await supabase
        .from('wrist_logs')
        .insert({
          user_id: userId,
          watch_id: newWatchId,
          logged_date: todayStr,
        })
        .select('*')
        .single();

      if (insertError) {
        await refresh();
        console.error('[useWristLogs.replaceTodayWatch]', insertError);
        throw toAppError(insertError);
      }

      const created = normalizeLog(data as WristLog);
      setLogs((prev) => [created, ...prev.filter((l) => l.id !== oldLogId)]);
    },
    [logs, refresh, userId]
  );

  const removeLog = useCallback(
    async (logId: string): Promise<void> => {
      if (!userId) return;

      const { error: deleteError } = await supabase
        .from('wrist_logs')
        .delete()
        .eq('id', logId)
        .eq('user_id', userId);

      if (deleteError) {
        console.error('[useWristLogs.removeLog]', deleteError);
        throw toAppError(deleteError);
      }

      setLogs((prev) => prev.filter((l) => l.id !== logId));
    },
    [userId]
  );

  const updateLogNote = useCallback(
    async (logId: string, note: string | null): Promise<void> => {
      if (!userId) return;

      const trimmed = note?.trim() || null;
      const { error: updateError } = await supabase
        .from('wrist_logs')
        .update({ note: trimmed })
        .eq('id', logId)
        .eq('user_id', userId);

      if (updateError) {
        console.error('[useWristLogs.updateLogNote]', updateError);
        throw toAppError(updateError);
      }

      setLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, note: trimmed } : l))
      );
    },
    [userId]
  );

  return {
    logs,
    todayLogs,
    loading,
    error,
    refresh,
    logWatch,
    replaceTodayWatch,
    removeLog,
    updateLogNote,
  };
}
