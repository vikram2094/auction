'use client';

import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export interface PhotoUploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

export function validatePhotoFile(file: File): string | null {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type.toLowerCase())) {
    return 'Unsupported format. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return 'File is too large. Maximum allowed size is 5 MB.';
  }
  return null;
}

async function compressToDataUrl(file: File, maxDim = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadPlayerPhoto(
  file: File,
  onProgress?: (pct: number) => void
): Promise<PhotoUploadResult> {
  const validationError = validatePhotoFile(file);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  onProgress?.(15);

  const sb = getSupabaseClient();
  if (sb && isSupabaseConfigured()) {
    try {
      const { data: authData } = await sb.auth.getUser();
      const uid = authData.user?.id;
      if (uid) {
        onProgress?.(40);
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `${uid}/${Date.now()}.${ext}`;
        const { error: uploadError } = await sb.storage
          .from('player-photos')
          .upload(path, file, { upsert: true, contentType: file.type });

        if (uploadError) {
          return { ok: false, error: uploadError.message };
        }
        onProgress?.(85);
        const { data: pub } = sb.storage.from('player-photos').getPublicUrl(path);
        onProgress?.(100);
        return { ok: true, url: pub.publicUrl };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Photo upload failed.',
      };
    }
  }

  // Local Demo Mode (no Supabase credentials or unauthenticated local demo)
  try {
    onProgress?.(55);
    const dataUrl = await compressToDataUrl(file, 512);
    onProgress?.(100);
    return { ok: true, url: dataUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to process image.',
    };
  }
}

export async function deletePlayerPhotoFromStorage(photoUrl: string | null): Promise<void> {
  if (!photoUrl || photoUrl.startsWith('data:')) return;
  const sb = getSupabaseClient();
  if (!sb || !isSupabaseConfigured()) return;

  const marker = '/object/public/player-photos/';
  const idx = photoUrl.indexOf(marker);
  if (idx === -1) return;

  const path = photoUrl.slice(idx + marker.length);
  if (path) {
    await sb.storage.from('player-photos').remove([path]);
  }
}

