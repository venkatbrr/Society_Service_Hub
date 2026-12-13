import { decode } from 'base64-arraybuffer';
import Toast from 'react-native-toast-message';
import { supabase } from './supabase';

/**
 * Upload a dish image (data URI or file/blob URI) to the `food-images` bucket
 * under `<userId>/<timestamp>.<ext>` and return its public URL.
 */
export async function uploadFoodImage(
  uri: string,
  userId: string | null | undefined,
): Promise<string | null> {
  if (!userId) return null;
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  try {
    let body: ArrayBuffer | Blob;
    let contentType = 'image/jpeg';
    let ext = 'jpg';

    if (uri.startsWith('data:')) {
      const match = uri.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        Toast.show({ type: 'error', text1: 'Invalid image format' });
        return null;
      }
      contentType = match[1] || 'image/jpeg';
      ext = contentType.includes('png')
        ? 'png'
        : contentType.includes('webp')
          ? 'webp'
          : 'jpg';
      body = decode(match[2]);
    } else {
      const response = await fetch(uri);
      const blob = await response.blob();
      contentType = blob.type || 'image/jpeg';
      body = blob;
    }

    const filePath = `${userId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('food-images')
      .upload(filePath, body, { contentType, upsert: false });

    if (error) {
      console.error('food-images upload error:', error);
      Toast.show({
        type: 'error',
        text1: 'Image upload failed',
        text2: error.message,
      });
      return null;
    }

    const { data } = supabase.storage.from('food-images').getPublicUrl(filePath);
    return data.publicUrl;
  } catch (err: any) {
    console.error('food-images upload exception:', err);
    Toast.show({
      type: 'error',
      text1: 'Image upload failed',
      text2: err?.message || 'Could not upload image',
    });
    return null;
  }
}
