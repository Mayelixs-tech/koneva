import { PermissionsAndroid, Platform } from 'react-native';
import { APPWRITE_CONFIG, appwriteClient, databases, ID, isAppwriteConfigured } from './appwrite';

export interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface SignalPayload {
  roomId: string;
  senderId: string;
  kind: 'offer' | 'answer' | 'candidate' | 'hangup';
  data: string;
}

const DEFAULT_STUN_SERVERS: IceServerConfig[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
];

export function buildRoomId(contactName: string): string {
  const slug = contactName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `koneva_${slug || 'call'}`.slice(0, 48);
}

export async function requestWebRTCPermissions(isVideo: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const req = isVideo
      ? [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, PermissionsAndroid.PERMISSIONS.CAMERA]
      : [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
    const res = await PermissionsAndroid.requestMultiple(req);
    const micOk = res[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;
    const camOk = !isVideo || res[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED;
    return micOk && camOk;
  } catch {
    return false;
  }
}

/**
 * Récupère les serveurs ICE :
 * - Toujours STUN Cloudflare gratuit illimité (stun.cloudflare.com)
 * - + Identifiants TURN temporaires Cloudflare Realtime (1 000 Go gratuits/mois) si le Worker est configuré
 */
export async function getIceServers(): Promise<IceServerConfig[]> {
  const turnUrl = process.env.EXPO_PUBLIC_CF_TURN_WORKER_URL ?? '';
  if (turnUrl && !turnUrl.includes('VOTRE-COMPTE')) {
    try {
      const resp = await fetch(turnUrl, { method: 'POST' });
      if (resp.ok) {
        const json = (await resp.json()) as { iceServers?: IceServerConfig | IceServerConfig[] };
        if (json.iceServers) {
          const list = Array.isArray(json.iceServers) ? json.iceServers : [json.iceServers];
          return [...DEFAULT_STUN_SERVERS, ...list];
        }
      }
    } catch {
      // Repli automatique sur STUN Cloudflare gratuit illimité
    }
  }
  return DEFAULT_STUN_SERVERS;
}

/**
 * Envoie un signal WebRTC (offer / answer / candidate / hangup) via Appwrite Databases
 * pour qu'Appwrite Realtime le pousse instantanément à l'autre téléphone.
 */
export async function sendCallSignal(payload: SignalPayload): Promise<void> {
  if (!isAppwriteConfigured) return;
  try {
    await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.callSignals,
      ID.unique(),
      {
        roomId: payload.roomId,
        senderId: payload.senderId,
        kind: payload.kind,
        data: payload.data,
      }
    );
  } catch {
    // Silencieux si la collection call_signals n'est pas encore créée
  }
}

/**
 * S'abonne aux signaux WebRTC entrants d'un salon via Appwrite Realtime.
 */
export function subscribeCallSignals(
  roomId: string,
  myPeerId: string,
  onSignal: (sig: SignalPayload) => void
): () => void {
  if (!isAppwriteConfigured) return () => {};
  const channel = `databases.${APPWRITE_CONFIG.databaseId}.collections.${APPWRITE_CONFIG.collections.callSignals}.documents`;
  return appwriteClient.subscribe(channel, (res) => {
    if (!res.events.some((e) => e.endsWith('.create'))) return;
    const doc = res.payload as Record<string, unknown>;
    if (!doc || String(doc.roomId) !== roomId) return;
    if (String(doc.senderId) === myPeerId) return;
    onSignal({
      roomId: String(doc.roomId),
      senderId: String(doc.senderId),
      kind: doc.kind as SignalPayload['kind'],
      data: String(doc.data || ''),
    });
  });
}
