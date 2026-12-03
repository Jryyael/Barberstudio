import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fileToCompressedImage } from '../utils/imageUtils';

export const BARBER_MEDIA_BUCKET = 'barber-media';

export type MediaCategory = 'cover' | 'logo' | 'barber' | 'service';

export interface UploadBarberMediaOptions {
  slug: string;
  category: MediaCategory;
  maxDimension?: number;
}

export interface UploadBarberMediaResult {
  url: string;
  source: 'supabase' | 'local';
}

function sanitizePathSegment(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'studio'
  );
}

/**
 * Sube una imagen al bucket público 'barber-media' de Supabase Storage obteniendo su URL permanente.
 * Si Supabase no está configurado o falla la subida, hace fallback automático a DataURL JPEG comprimido (máx 900px, calidad 0.78).
 */
export async function uploadBarberMedia(
  file: File,
  options: UploadBarberMediaOptions
): Promise<UploadBarberMediaResult> {
  const maxDimension = options.maxDimension ?? 900;
  const compressed = await fileToCompressedImage(file, maxDimension, 0.78);

  if (!isSupabaseConfigured() || !supabase) {
    return { url: compressed.dataUrl, source: 'local' };
  }

  const safeSlug = sanitizePathSegment(options.slug);
  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const storagePath = `${safeSlug}/${options.category}/${fileId}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(BARBER_MEDIA_BUCKET)
      .upload(storagePath, compressed.blob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.warn('Fallo al subir a Supabase Storage, usando respaldo Base64:', uploadError.message);
      return { url: compressed.dataUrl, source: 'local' };
    }

    const { data } = supabase.storage.from(BARBER_MEDIA_BUCKET).getPublicUrl(storagePath);
    if (!data?.publicUrl) {
      return { url: compressed.dataUrl, source: 'local' };
    }

    return { url: data.publicUrl, source: 'supabase' };
  } catch (err) {
    console.warn('Error inesperado en Supabase Storage, usando respaldo Base64:', err);
    return { url: compressed.dataUrl, source: 'local' };
  }
}
