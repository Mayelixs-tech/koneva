import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, useTheme } from '../theme/theme';
import { ActiveCallSession } from '../types/models';
import { formatDuration } from '../lib/media';

interface ActiveCallScreenProps {
  session: ActiveCallSession;
  onEnd: (durationLabel: string, isVideo: boolean) => void;
}

export const ActiveCallScreen: React.FC<ActiveCallScreenProps> = ({ session, onEnd }) => {
  const { colors } = useTheme();
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isVideo, setIsVideo] = useState(session.isVideo);
  const [speaker, setSpeaker] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <View style={styles.pill}>
          <Text style={styles.name}>{session.contactName}</Text>
          <Text style={styles.timer}>
            ● {formatDuration(seconds)} · {isVideo ? 'Vidéo HD' : 'Audio léger'}
          </Text>
        </View>
        {isVideo && (
          <View style={[styles.pip, { borderColor: colors.primary }]}>
            <Text style={{ color: '#FFF', fontWeight: '800' }}>MOI</Text>
          </View>
        )}
      </View>

      <View style={styles.center}>
        <View style={[styles.bigAvatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.bigAvatarTxt}>{session.initials}</Text>
        </View>
        <Text style={styles.statusTxt}>
          {muted ? 'Micro coupé' : isVideo ? 'Appel vidéo chiffré' : 'Appel vocal économiseur de données'}
        </Text>
      </View>

      <View style={styles.dock}>
        <Pressable onPress={() => setMuted((v) => !v)} style={[styles.ctrl, muted && styles.ctrlActive]}>
          <Ionicons name={muted ? 'mic-off' : 'mic'} size={24} color={muted ? '#0B0D14' : '#FFF'} />
        </Pressable>
        <Pressable onPress={() => setIsVideo((v) => !v)} style={[styles.ctrl, isVideo && styles.ctrlActive]}>
          <Ionicons name={isVideo ? 'videocam' : 'videocam-off'} size={24} color={isVideo ? '#0B0D14' : '#FFF'} />
        </Pressable>
        <Pressable onPress={() => setSpeaker((v) => !v)} style={[styles.ctrl, speaker && { backgroundColor: colors.primary }]}>
          <Ionicons name={speaker ? 'volume-high' : 'volume-mute'} size={24} color="#FFF" />
        </Pressable>
        <Pressable onPress={() => onEnd(formatDuration(Math.max(1, seconds)), isVideo)} style={[styles.ctrl, { backgroundColor: colors.danger }]}>
          <Ionicons name="call" size={24} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D14', justifyContent: 'space-between', padding: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pill: { backgroundColor: '#141824', paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  name: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  timer: { color: '#60A5FA', fontSize: 13, marginTop: 2, fontWeight: '600' },
  pip: { width: 82, height: 112, borderRadius: RADIUS.lg, backgroundColor: '#141824', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  bigAvatar: { width: 128, height: 128, borderRadius: 64, alignItems: 'center', justifyContent: 'center' },
  bigAvatarTxt: { color: '#FFF', fontSize: 40, fontWeight: '800' },
  statusTxt: { color: '#94A3B8', fontSize: 15, marginTop: 18 },
  dock: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#141824', paddingVertical: 14, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  ctrl: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  ctrlActive: { backgroundColor: '#FFFFFF' },
});
