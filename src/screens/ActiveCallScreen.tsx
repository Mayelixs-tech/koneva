import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  mediaDevices,
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCView,
} from 'react-native-webrtc';
import { RADIUS, useTheme } from '../theme/theme';
import { ActiveCallSession } from '../types/models';
import { formatDuration } from '../lib/media';
import {
  buildRoomId,
  getIceServers,
  requestWebRTCPermissions,
  sendCallSignal,
  subscribeCallSignals,
} from '../lib/webrtc';
import { isAppwriteConfigured } from '../lib/appwrite';

interface ActiveCallScreenProps {
  session: ActiveCallSession;
  onEnd: (durationLabel: string, isVideo: boolean) => void;
}

export const ActiveCallScreen: React.FC<ActiveCallScreenProps> = ({ session, onEnd }) => {
  const { colors } = useTheme();
  const roomId = useMemo(() => buildRoomId(session.contactName), [session.contactName]);
  const myPeerId = useMemo(() => `peer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, []);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isVideo, setIsVideo] = useState(session.isVideo);
  const [speaker, setSpeaker] = useState(true);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [statusNote, setStatusNote] = useState<string>(
    isAppwriteConfigured ? 'Initialisation WebRTC (Cloudflare STUN/TURN)...' : 'Mode caméra locale (configurez Appwrite pour appeler)'
  );

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    let unsubSignals: (() => void) | null = null;

    const startWebRTC = async () => {
      try {
        const permOk = await requestWebRTCPermissions(session.isVideo);
        if (!permOk) {
          setStatusNote('Permissions micro/caméra refusées');
          return;
        }

        const stream = (await mediaDevices.getUserMedia({
          audio: true,
          video: session.isVideo ? { facingMode: 'user', frameRate: 24, width: 640, height: 480 } : false,
        })) as MediaStream;

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        setLocalStream(stream);

        const iceServers = await getIceServers();
        const pc = new RTCPeerConnection({ iceServers });
        pcRef.current = pc;

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        const pcAny = pc as unknown as {
          onicecandidate: ((e: { candidate: RTCIceCandidate | null }) => void) | null;
          ontrack: ((e: { streams: MediaStream[] }) => void) | null;
          onconnectionstatechange: (() => void) | null;
          connectionState?: string;
        };

        pcAny.ontrack = (event) => {
          if (event.streams && event.streams[0]) {
            setRemoteStream(event.streams[0]);
            setStatusNote(`${session.contactName} connecté en direct`);
          }
        };

        pcAny.onicecandidate = (event) => {
          if (event.candidate) {
            void sendCallSignal({
              roomId,
              senderId: myPeerId,
              kind: 'candidate',
              data: JSON.stringify(event.candidate),
            });
          }
        };

        pcAny.onconnectionstatechange = () => {
          const st = pcAny.connectionState;
          if (st === 'connected') setStatusNote(`${session.contactName} en ligne (WebRTC P2P)`);
          else if (st === 'disconnected' || st === 'failed') setStatusNote('Reconnexion réseau...');
        };

        // Écouter les signaux Appwrite Realtime pour ce salon
        unsubSignals = subscribeCallSignals(roomId, myPeerId, async (sig) => {
          const peer = pcRef.current;
          if (!peer) return;
          try {
            if (sig.kind === 'offer') {
              await peer.setRemoteDescription(new RTCSessionDescription(JSON.parse(sig.data)));
              const answer = await peer.createAnswer();
              await peer.setLocalDescription(answer);
              await sendCallSignal({ roomId, senderId: myPeerId, kind: 'answer', data: JSON.stringify(answer) });
              setStatusNote(`Appel accepté avec ${session.contactName}`);
            } else if (sig.kind === 'answer') {
              await peer.setRemoteDescription(new RTCSessionDescription(JSON.parse(sig.data)));
            } else if (sig.kind === 'candidate') {
              await peer.addIceCandidate(new RTCIceCandidate(JSON.parse(sig.data)));
            } else if (sig.kind === 'hangup') {
              setStatusNote(`${session.contactName} a raccroché`);
              setRemoteStream(null);
            }
          } catch {
            // Ignore les signaux désynchronisés
          }
        });

        // Envoyer l'offre WebRTC initiale dans le salon Appwrite
        if (isAppwriteConfigured) {
          const offer = await pc.createOffer({});
          await pc.setLocalDescription(offer);
          await sendCallSignal({ roomId, senderId: myPeerId, kind: 'offer', data: JSON.stringify(offer) });
          setStatusNote(`Salon prêt · En attente de ${session.contactName}...`);
        }
      } catch {
        setStatusNote('WebRTC indisponible sur cet environnement');
      }
    };

    void startWebRTC();

    return () => {
      active = false;
      if (unsubSignals) unsubSignals();
      try {
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        pcRef.current?.close();
      } catch {
        // Ignore cleanup
      }
      localStreamRef.current = null;
      pcRef.current = null;
    };
  }, [myPeerId, roomId, session.contactName, session.isVideo]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
  };

  const handleToggleVideo = () => {
    const next = !isVideo;
    setIsVideo(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = next; });
  };

  const handleSwitchCamera = () => {
    const vTrack = localStreamRef.current?.getVideoTracks()[0] as unknown as { _switchCamera?: () => void } | undefined;
    if (vTrack && typeof vTrack._switchCamera === 'function') {
      vTrack._switchCamera();
    }
  };

  const handleHangUp = () => {
    void sendCallSignal({ roomId, senderId: myPeerId, kind: 'hangup', data: '{}' });
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
    } catch {
      // Ignore
    }
    onEnd(formatDuration(Math.max(1, seconds)), isVideo);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Flux vidéo distant plein écran */}
      {isVideo && remoteStream && (
        <RTCView
          streamURL={remoteStream.toURL()}
          style={StyleSheet.absoluteFill}
          objectFit="cover"
        />
      )}

      {/* En-tête + Vignette caméra locale PiP */}
      <View style={styles.top}>
        <View style={styles.pill}>
          <Text style={styles.name}>{session.contactName}</Text>
          <Text style={styles.timer}>
            ● {formatDuration(seconds)} · {isVideo ? 'WebRTC Vidéo' : 'WebRTC Audio'}
          </Text>
          <Text style={styles.roomLabel}>Salon : {roomId}</Text>
        </View>

        {isVideo && (
          <View style={[styles.pip, { borderColor: colors.primary }]}>
            {localStream ? (
              <RTCView
                streamURL={localStream.toURL()}
                style={StyleSheet.absoluteFill}
                objectFit="cover"
                zOrder={1}
                mirror
              />
            ) : (
              <Text style={{ color: '#FFF', fontWeight: '800' }}>MOI</Text>
            )}
          </View>
        )}
      </View>

      {/* Avatar central tant que le flux distant n'est pas arrivé */}
      {!(isVideo && remoteStream) && (
        <View style={styles.center}>
          <View style={[styles.bigAvatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.bigAvatarTxt}>{session.initials}</Text>
          </View>
          <Text style={styles.statusTxt}>{muted ? 'Micro coupé' : statusNote}</Text>
        </View>
      )}

      {/* Barre de contrôles flottante */}
      <View style={styles.dock}>
        <Pressable onPress={handleToggleMute} style={[styles.ctrl, muted && styles.ctrlActive]}>
          <Ionicons name={muted ? 'mic-off' : 'mic'} size={23} color={muted ? '#0A1020' : '#FFF'} />
        </Pressable>

        <Pressable onPress={handleToggleVideo} style={[styles.ctrl, isVideo && styles.ctrlActive]}>
          <Ionicons name={isVideo ? 'videocam' : 'videocam-off'} size={23} color={isVideo ? '#0A1020' : '#FFF'} />
        </Pressable>

        {isVideo && (
          <Pressable onPress={handleSwitchCamera} style={styles.ctrl}>
            <Ionicons name="camera-reverse-outline" size={23} color="#FFF" />
          </Pressable>
        )}

        <Pressable
          onPress={() => setSpeaker((v) => !v)}
          style={[styles.ctrl, speaker && { backgroundColor: colors.primary }]}
        >
          <Ionicons name={speaker ? 'volume-high' : 'volume-mute'} size={23} color="#FFF" />
        </Pressable>

        <Pressable onPress={handleHangUp} style={[styles.ctrl, { backgroundColor: colors.danger }]}>
          <Ionicons name="call" size={23} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1020', justifyContent: 'space-between', padding: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 10 },
  pill: {
    backgroundColor: 'rgba(18, 27, 49, 0.88)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  name: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  timer: { color: '#60A5FA', fontSize: 13, marginTop: 2, fontWeight: '600' },
  roomLabel: { color: '#94A3B8', fontSize: 11, marginTop: 3 },
  pip: {
    width: 96,
    height: 132,
    borderRadius: RADIUS.lg,
    backgroundColor: '#121B31',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  center: { alignItems: 'center', zIndex: 5 },
  bigAvatar: { width: 128, height: 128, borderRadius: 64, alignItems: 'center', justifyContent: 'center' },
  bigAvatarTxt: { color: '#FFF', fontSize: 40, fontWeight: '800' },
  statusTxt: { color: '#CBD5E1', fontSize: 15, marginTop: 18, textAlign: 'center', paddingHorizontal: 16 },
  dock: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(18, 27, 49, 0.92)',
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    zIndex: 10,
  },
  ctrl: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlActive: { backgroundColor: '#FFFFFF' },
});
