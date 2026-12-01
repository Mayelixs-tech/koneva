import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { isSupabaseConfigured, supabase } from './supabase';

export type MediaFolder = 'voices' | 'photos' | 'statuses' | 'reels';

export interface UploadResult {
  url: string;
  provider: 'r2' | 'supabase' | 'local';
}

export async function startVoiceRecording(): Promise<Audio.Recording | null> {
  try {
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) return null;

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    return recording;
  } catch {
    return null;
  }
}

export async function stopVoiceRecording(
  recording: Audio.Recording | null
): Promise<{ uri: string | null; durationSec: number }> {
  if (!recording) return { uri: null, durationSec: 1 };
  try {
    const status = await recording.getStatusAsync();
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    const durationSec = Math.max(
      1,
      Math.round(('durationMillis' in status && status.durationMillis ? status.durationMillis : 1000) / 1000)
    );
    return { uri, durationSec };
  } catch {
    return { uri: null, durationSec: 1 };
  }
}

export async function pickImageMedia(): Promise<{ uri: string; fileName: string } | null> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    const asset = res.assets[0];
    return { uri: asset.uri, fileName: asset.fileName || `photo_${Date.now()}.jpg` };
  } catch {
    return null;
  }
}

export async function pickReelVideo(): Promise<{ uri: string; fileName: string; durationSec: number } | null> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      videoMaxDuration: 60,
      quality: 0.7,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    const asset = res.assets[0];
    const durationSec = Math.max(1, Math.round((asset.duration || 15000) / 1000));
    return { uri: asset.uri, fileName: asset.fileName || `reel_${Date.now()}.mp4`, durationSec };
  } catch {
    return null;
  }
}

/**
 * Téléverse un fichier (audio, photo ou vidéo) :
 * 1) Vers Cloudflare R2 si EXPO_PUBLIC_R2_UPLOAD_ENDPOINT est configuré (0 $/Go de bande passante sortante)
 * 2) Sinon vers Supabase Storage (bucket 'koneva-media') si Supabase est configuré
 * 3) Sinon conserve l'URI locale en mode démonstration hors ligne.
 */
export async function uploadMediaFile(params: {
  localUri: string;
  folder: MediaFolder;
  mimeType: string;
  extension: string;
}): Promise<UploadResult> {
  const { localUri, folder, mimeType, extension } = params;
  const objectKey = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${extension}`;

  // 1. Priorité Cloudflare R2 (via Worker sécurisé)
  const r2Endpoint = process.env.EXPO_PUBLIC_R2_UPLOAD_ENDPOINT ?? '';
  if (r2Endpoint && !r2Endpoint.includes('VOTRE-COMPTE')) {
    try {
      const resp = await fetch(localUri);
      const blob = await resp.blob();
      const uploadRes = await fetch(`${r2Endpoint}?key=${encodeURIComponent(objectKey)}`, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: blob,
      });
      if (uploadRes.ok) {
        const data = (await uploadRes.json()) as { publicUrl?: string };
        const publicBase = (process.env.EXPO_PUBLIC_R2_PUBLIC_URL ?? '').replace(/\/$/, '');
        return { url: data.publicUrl || `${publicBase}/${objectKey}`, provider: 'r2' };
      }
    } catch {
      // Bascule automatique vers Supabase Storage
    }
  }

  // 2. Repli Supabase Storage (bucket public 'koneva-media')
  if (isSupabaseConfigured && supabase) {
    try {
      const resp = await fetch(localUri);
      const arrayBuffer = await resp.arrayBuffer();
      const { error } = await supabase.storage
        .from('koneva-media')
        .upload(objectKey, arrayBuffer, { contentType: mimeType, upsert: false });

      if (!error) {
        const { data } = supabase.storage.from('koneva-media').getPublicUrl(objectKey);
        if (data?.publicUrl) return { url: data.publicUrl, provider: 'supabase' };
      }
    } catch {
      // Bascule locale
    }
  }

  // 3. Mode démo local
  return { url: localUri, provider: 'local' };
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
