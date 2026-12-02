import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { APPWRITE_CONFIG, ID, isAppwriteConfigured, storage } from './appwrite';

export type MediaFolder = 'voices' | 'photos' | 'statuses' | 'reels';

export interface UploadResult {
  url: string;
  provider: 'r2' | 'appwrite' | 'local';
}

export async function startVoiceRecording(): Promise<Audio.Recording | null> {
  try {
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) return null;
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
    const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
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
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.75 });
    if (res.canceled || !res.assets?.[0]) return null;
    return { uri: res.assets[0].uri, fileName: res.assets[0].fileName || `photo_${Date.now()}.jpg` };
  } catch {
    return null;
  }
}

export async function pickReelVideo(): Promise<{ uri: string; fileName: string; durationSec: number } | null> {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: true, videoMaxDuration: 60, quality: 0.7 });
    if (res.canceled || !res.assets?.[0]) return null;
    const durationSec = Math.max(1, Math.round((res.assets[0].duration || 15000) / 1000));
    return { uri: res.assets[0].uri, fileName: res.assets[0].fileName || `reel_${Date.now()}.mp4`, durationSec };
  } catch {
    return null;
  }
}

export async function uploadMediaFile(params: {
  localUri: string;
  folder: MediaFolder;
  mimeType: string;
  extension: string;
}): Promise<UploadResult> {
  const { localUri, folder, mimeType, extension } = params;
  const fileName = `${folder}_${Date.now()}.${extension}`;

  // 1. Cloudflare R2 (0 $/Go de bande passante sortante)
  const r2Endpoint = process.env.EXPO_PUBLIC_R2_UPLOAD_ENDPOINT ?? '';
  if (r2Endpoint && !r2Endpoint.includes('VOTRE-COMPTE')) {
    try {
      const resp = await fetch(localUri);
      const blob = await resp.blob();
      const uploadRes = await fetch(`${r2Endpoint}?key=${encodeURIComponent(`${folder}/${fileName}`)}`, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: blob,
      });
      if (uploadRes.ok) {
        const data = (await uploadRes.json()) as { publicUrl?: string };
        const base = (process.env.EXPO_PUBLIC_R2_PUBLIC_URL ?? '').replace(/\/$/, '');
        return { url: data.publicUrl || `${base}/${folder}/${fileName}`, provider: 'r2' };
      }
    } catch {
      // Bascule vers Appwrite Storage
    }
  }

  // 2. Appwrite Storage (2 Go gratuits inclus)
  if (isAppwriteConfigured) {
    try {
      const created = await storage.createFile(APPWRITE_CONFIG.bucketId, ID.unique(), {
        name: fileName,
        type: mimeType,
        size: 0,
        uri: localUri,
      });
      const url = `${APPWRITE_CONFIG.endpoint}/storage/buckets/${APPWRITE_CONFIG.bucketId}/files/${created.$id}/view?project=${APPWRITE_CONFIG.projectId}`;
      return { url, provider: 'appwrite' };
    } catch {
      // Bascule locale
    }
  }

  return { url: localUri, provider: 'local' };
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
