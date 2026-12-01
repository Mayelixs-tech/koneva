import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';

export const CallsScreen: React.FC<{
  onStartCall: (name: string, initials: string, isVideo: boolean) => void;
}> = ({ onStartCall }) => {
  const { colors } = useTheme();
  const { calls } = useKoneva();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('../../assets/images/koneva-logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[TYPOGRAPHY.h2, { color: colors.text }]}>Appels</Text>
        </View>
        <Pressable onPress={() => onStartCall('Marc Lomba', 'ML', true)} style={[styles.newBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="videocam" size={18} color="#FFF" />
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Appeler</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 10, paddingBottom: 24 }}>
        {calls.map((c) => (
          <View key={c.id} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarTxt}>{c.initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.direction === 'missed' ? colors.danger : colors.text, fontSize: 16, fontWeight: '700' }}>
                {c.name}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>
                {c.time} · {c.duration}
              </Text>
            </View>
            <Pressable onPress={() => onStartCall(c.name, c.initials, false)} style={[styles.iconBtn, { backgroundColor: colors.bg }]}>
              <Ionicons name="call-outline" size={20} color={colors.text} />
            </Pressable>
            <Pressable onPress={() => onStartCall(c.name, c.initials, true)} style={[styles.iconBtn, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="videocam-outline" size={20} color={colors.primary} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 30, height: 30 },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: RADIUS.full },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: RADIUS.lg, borderWidth: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
