import { useCallback, useEffect, useState } from 'react';
import {
  deleteWatchPhoto,
  deleteWatchPhotoByUrl,
  uploadWatchPhoto,
} from '../lib/storage';
import { supabase } from '../lib/supabase';
import type { Watch, WatchInput, WatchUpdateInput } from '../types';
import { toAppError } from '../utils/error';

function normalizeWatch(raw: Partial<Watch> & Pick<Watch, 'id' | 'user_id' | 'name' | 'dial_color' | 'style_tag' | 'created_at'>): Watch {
  const photoUrl = raw.photo_url ?? null;
  const rawPhotos = Array.isArray(raw.photos) ? raw.photos : [];
  const photos =
    rawPhotos.length > 0
      ? rawPhotos
      : photoUrl
        ? [photoUrl]
        : [];

  return {
    id: raw.id,
    user_id: raw.user_id,
    name: raw.name,
    brand: raw.brand ?? null,
    nickname: raw.nickname ?? null,
    reference_number: raw.reference_number ?? null,
    dial_color: raw.dial_color ?? null,
    style_tag: raw.style_tag,
    complications: Array.isArray(raw.complications) ? raw.complications : [],
    is_wishlist: Boolean(raw.is_wishlist),
    last_service_date: raw.last_service_date ?? null,
    service_interval_months:
      typeof raw.service_interval_months === 'number'
        ? raw.service_interval_months
        : null,
    purchase_date: raw.purchase_date ?? null,
    purchase_price:
      typeof raw.purchase_price === 'number' ? raw.purchase_price : null,
    purchase_currency: raw.purchase_currency ?? 'TRY',
    photo_url: photoUrl,
    photos,
    created_at: raw.created_at,
  };
}

export function useWatches(userId: string | undefined) {
  const [watches, setWatches] = useState<Watch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setWatches([]);
      setLoading(false);
      return;
    }

    setError(null);
    const { data, error: fetchError } = await supabase
      .from('watches')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

    setWatches(((data ?? []) as Watch[]).map(normalizeWatch));
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const addWatch = useCallback(
    async (input: WatchInput): Promise<Watch> => {
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const insertPayload: Record<string, unknown> = {
        user_id: userId,
        name: input.name.trim(),
        brand: input.brand?.trim() || null,
        dial_color: input.dial_color,
        style_tag: input.style_tag,
        complications: input.complications ?? [],
        is_wishlist: Boolean(input.is_wishlist),
        photo_url: null,
      };
      if (input.nickname?.trim()) {
        insertPayload.nickname = input.nickname.trim();
      }
      if (input.reference_number?.trim()) {
        insertPayload.reference_number = input.reference_number.trim();
      }

      let { data: created, error: insertError } = await supabase
        .from('watches')
        .insert(insertPayload)
        .select('*')
        .single();

      // Eğer DB'de yeni sütunlar (nickname/reference_number) henüz yoksa temel sütunlarla kaydet
      if (insertError?.code === 'PGRST204') {
        const retry = await supabase
          .from('watches')
          .insert({
            user_id: userId,
            name: input.name.trim(),
            brand: input.brand?.trim() || null,
            dial_color: input.dial_color,
            style_tag: input.style_tag,
            photo_url: null,
          })
          .select('*')
          .single();
        created = retry.data;
        insertError = retry.error;
      }

      if (insertError || !created) {
        console.error('[useWatches.addWatch]', insertError);
        throw toAppError(insertError, 'Could not create watch');
      }

      let finalWatch = normalizeWatch(created as Watch);

      if (input.photo_uri) {
        try {
          const publicUrl = await uploadWatchPhoto(
            userId,
            finalWatch.id,
            input.photo_uri
          );
          let { data: updated, error: updateError } = await supabase
            .from('watches')
            .update({ photo_url: publicUrl, photos: [publicUrl] })
            .eq('id', finalWatch.id)
            .eq('user_id', userId)
            .select('*')
            .single();

          if (updateError?.code === 'PGRST204') {
            const retryUpdate = await supabase
              .from('watches')
              .update({ photo_url: publicUrl })
              .eq('id', finalWatch.id)
              .eq('user_id', userId)
              .select('*')
              .single();
            updated = retryUpdate.data;
            updateError = retryUpdate.error;
          }

          if (!updateError && updated) {
            finalWatch = normalizeWatch(updated as Watch);
          }
        } catch {
          // Fotoğraf yüklemesi başarısız olsa da saat koleksiyona eklenmiş kalır
        }
      }

      setWatches((prev) => [finalWatch, ...prev]);
      return finalWatch;
    },
    [userId]
  );

  const updateWatch = useCallback(
    async (watchId: string, input: WatchUpdateInput): Promise<Watch> => {
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const previous = watches.find((w) => w.id === watchId);
      const uploadedUrlMap = new Map<string, string>();

      // Yeni eklenen yerel fotoğrafları (file:// veya content://) Storage'a yükle
      const resolvedPhotos: string[] = [];
      for (const uri of input.photos) {
        if (/^https?:\/\//i.test(uri)) {
          resolvedPhotos.push(uri);
        } else {
          const publicUrl = await uploadWatchPhoto(userId, watchId, uri);
          uploadedUrlMap.set(uri, publicUrl);
          resolvedPhotos.push(publicUrl);
        }
      }

      let resolvedDefault: string | null = null;
      if (input.photo_url) {
        resolvedDefault =
          uploadedUrlMap.get(input.photo_url) ?? input.photo_url;
        if (!resolvedPhotos.includes(resolvedDefault)) {
          resolvedDefault = resolvedPhotos[0] ?? null;
        }
      } else {
        resolvedDefault = resolvedPhotos[0] ?? null;
      }

      let { data: updated, error: updateError } = await supabase
        .from('watches')
        .update({
          name: input.name.trim(),
          brand: input.brand?.trim() || null,
          nickname: input.nickname?.trim() || null,
          reference_number: input.reference_number?.trim() || null,
          dial_color: input.dial_color,
          style_tag: input.style_tag,
          complications: input.complications ?? [],
          last_service_date: input.last_service_date ?? null,
          service_interval_months: input.service_interval_months ?? null,
          purchase_date: input.purchase_date ?? null,
          purchase_price: input.purchase_price ?? null,
          purchase_currency: input.purchase_currency ?? 'TRY',
          photo_url: resolvedDefault,
          photos: resolvedPhotos,
        })
        .eq('id', watchId)
        .eq('user_id', userId)
        .select('*')
        .single();

      // Eğer DB'de yeni sütunlar (nickname/reference_number/photos) henüz yoksa temel sütunları güncelle
      if (updateError?.code === 'PGRST204') {
        const retryUpdate = await supabase
          .from('watches')
          .update({
            name: input.name.trim(),
            brand: input.brand?.trim() || null,
            dial_color: input.dial_color,
            style_tag: input.style_tag,
            photo_url: resolvedDefault,
          })
          .eq('id', watchId)
          .eq('user_id', userId)
          .select('*')
          .single();
        updated = retryUpdate.data;
        updateError = retryUpdate.error;
      }

      if (updateError || !updated) {
        console.error('[useWatches.updateWatch]', updateError);
        throw toAppError(updateError, 'Could not update watch');
      }

      // Silinen fotoğrafları Storage'dan da temizle
      if (previous) {
        const nextSet = new Set(resolvedPhotos);
        for (const oldUrl of previous.photos) {
          if (!nextSet.has(oldUrl)) {
            void deleteWatchPhotoByUrl(userId, oldUrl);
          }
        }
      }

      const normalized = normalizeWatch(updated as Watch);
      setWatches((prev) =>
        prev.map((w) => (w.id === watchId ? normalized : w))
      );
      return normalized;
    },
    [userId, watches]
  );

  const deleteWatch = useCallback(
    async (watchId: string): Promise<void> => {
      if (!userId) return;

      const target = watches.find((w) => w.id === watchId);

      const { error: deleteError } = await supabase
        .from('watches')
        .delete()
        .eq('id', watchId)
        .eq('user_id', userId);

      if (deleteError) {
        console.error('[useWatches.deleteWatch]', deleteError);
        throw toAppError(deleteError);
      }

      void deleteWatchPhoto(userId, watchId);
      if (target) {
        for (const url of target.photos) {
          void deleteWatchPhotoByUrl(userId, url);
        }
      }

      setWatches((prev) => prev.filter((watch) => watch.id !== watchId));
    },
    [userId, watches]
  );

  const moveToCollection = useCallback(
    async (watchId: string): Promise<void> => {
      if (!userId) return;

      const { error: updateError } = await supabase
        .from('watches')
        .update({ is_wishlist: false })
        .eq('id', watchId)
        .eq('user_id', userId);

      if (updateError) {
        console.error('[useWatches.moveToCollection]', updateError);
        throw toAppError(updateError);
      }

      setWatches((prev) =>
        prev.map((watch) =>
          watch.id === watchId ? { ...watch, is_wishlist: false } : watch
        )
      );
    },
    [userId]
  );

  return {
    watches,
    loading,
    error,
    refresh,
    addWatch,
    updateWatch,
    deleteWatch,
    moveToCollection,
  };
}
