import { File } from 'expo-file-system';
import { supabase } from './supabase';

const BUCKET_NAME = 'watch-photos';

export async function uploadWatchPhoto(
  userId: string,
  watchId: string,
  localUri: string
): Promise<string> {
  const file = new File(localUri);
  const buffer = await file.arrayBuffer();
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `${userId}/${watchId}_${uniqueSuffix}.jpg`;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, buffer, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteWatchPhotoByUrl(
  userId: string,
  photoUrl: string
): Promise<void> {
  const marker = `/${BUCKET_NAME}/`;
  const idx = photoUrl.indexOf(marker);
  if (idx === -1) return;

  const rawPath = photoUrl.slice(idx + marker.length).split('?')[0];
  if (!rawPath || !rawPath.startsWith(`${userId}/`)) return;

  await supabase.storage.from(BUCKET_NAME).remove([rawPath]);
}

export async function deleteWatchPhoto(
  userId: string,
  watchId: string
): Promise<void> {
  const legacyPath = `${userId}/${watchId}.jpg`;
  await supabase.storage.from(BUCKET_NAME).remove([legacyPath]);
}
