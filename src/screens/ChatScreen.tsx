import React, { useRef, useState } from 'react';
import {
  Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';
import { formatDuration, pickImageMedia, startVoiceRecording, stopVoiceRecording, uploadMediaFile } from '../lib/media';

interface ChatScreenProps {
  chatId: string;
  onBack: () => void;
  onStartCall: (name: string, initials: string, isVideo: boolean) => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ chatId, onBack, onStartCall }) => {
  const { colors } = useTheme();
  const { chats, sendTextMessage, sendVoiceMessage, sendPhotoMessage, cycleMessageReaction, createAppointment } = useKoneva();
  const chat = chats.find((c) => c.id === chatId) || chats[0];

  const [draft, setDraft] = useState('');
  const [recordingObj, setRecordingObj] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showRdvModal, setShowRdvModal] = useState(false);
  const [rdvTitle, setRdvTitle] = useState('');
  const [rdvSlot, setRdvSlot] = useState('15:30 - 16:00');
  const scrollRef = useRef<ScrollView>(null);

  const handleSend = () => {
    if (!draft.trim()) return;
    sendTextMessage(chat.id, draft.trim());
    setDraft('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handleToggleRec = async () => {
    if (!isRecording) {
      setIsRecording(true);
      const rec = await startVoiceRecording();
      setRecordingObj(rec);
    } else {
      setIsRecording(false);
      const { uri, durationSec } = await stopVoiceRecording(recordingObj);
      setRecordingObj(null);
      let finalUri = uri || undefined;
      if (uri) {
        const uploaded = await uploadMediaFile({ localUri: uri, folder: 'voices', mimeType: 'audio/m4a', extension: 'm4a' });
        finalUri = uploaded.url;
      }
      sendVoiceMessage(chat.id, formatDuration(durationSec), finalUri);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }
  };

  const handlePlayVoice = async (uri?: string) => {
    if (!uri) return;
    try {
      const { sound } = await Audio.Sound.createAsync({ uri });
      await sound.playAsync();
    } catch {
      // Fallback silencieux si audio simulé
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarTxt}>{chat.initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{chat.name}</Text>
          <Text style={{ fontSize: 12, color: chat.online ? colors.mint : colors.textMuted }}>
            {chat.online ? 'En ligne' : 'Vu récemment'}
          </Text>
        </View>
        <Pressable onPress={() => onStartCall(chat.name, chat.initials, true)} style={styles.callIcon}>
          <Ionicons name="videocam-outline" size={23} color={colors.primary} />
        </Pressable>
        <Pressable onPress={() => onStartCall(chat.name, chat.initials, false)} style={styles.callIcon}>
          <Ionicons name="call-outline" size={21} color={colors.text} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.feed} showsVerticalScrollIndicator={false}>
          {chat.messages.map((m) => {
            const isMe = m.from === 'me';
            if (m.type === 'appointment') {
              return (
                <View key={m.id} style={[styles.rdvCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
                  <View style={styles.rdvTop}>
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>📅 Rendez-vous</Text>
                    <Text style={{ color: colors.mint, fontWeight: '700', fontSize: 12 }}>{m.status}</Text>
                  </View>
                  <Text style={[TYPOGRAPHY.h3, { color: colors.text, marginTop: 4 }]}>{m.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 14, marginTop: 2 }}>{m.day} · {m.timeSlot}</Text>
                  <Pressable onPress={() => onStartCall(chat.name, chat.initials, true)} style={[styles.joinBtn, { backgroundColor: colors.primary }]}>
                    <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Rejoindre l’appel vidéo</Text>
                  </Pressable>
                </View>
              );
            }

            if (m.type === 'voice') {
              return (
                <View key={m.id} style={{ alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                  <Pressable
                    onPress={() => handlePlayVoice(m.audioUri)}
                    style={[styles.voiceBubble, { backgroundColor: isMe ? colors.primary : colors.card, borderColor: colors.border }]}
                  >
                    <Ionicons name="play-circle" size={30} color={isMe ? '#FFF' : colors.primary} />
                    <Text style={{ color: isMe ? '#FFF' : colors.text, fontWeight: '600', fontSize: 14 }}>
                      Note vocale · {m.duration}
                    </Text>
                  </Pressable>
                </View>
              );
            }

            return (
              <View key={m.id} style={{ alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                <Pressable
                  onPress={() => cycleMessageReaction(chat.id, m.id)}
                  style={[
                    styles.bubble,
                    { backgroundColor: isMe ? colors.primary : colors.card, borderColor: isMe ? colors.primary : colors.border },
                  ]}
                >
                  {m.type === 'photo' && m.photoUri ? (
                    <Image source={{ uri: m.photoUri }} style={{ width: 200, height: 150, borderRadius: 12, marginBottom: 4 }} resizeMode="cover" />
                  ) : null}
                  <Text style={{ color: isMe ? '#FFF' : colors.text, fontSize: 15, lineHeight: 21 }}>
                    {m.type === 'photo' ? `🖼️ ${m.caption}` : m.text}
                  </Text>
                  <Text style={{ color: isMe ? 'rgba(255,255,255,0.75)' : colors.textMuted, fontSize: 11, textAlign: 'right', marginTop: 4 }}>
                    {m.time}
                  </Text>
                </Pressable>
                {Boolean(m.reaction) && (
                  <View style={[styles.reactionPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={{ fontSize: 14 }}>{m.reaction}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>

        {/* Composer */}
        <View style={[styles.composer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <Pressable onPress={() => setShowRdvModal(true)} style={[styles.smallBtn, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={async () => {
              const picked = await pickImageMedia();
              if (!picked) {
                sendPhotoMessage(chat.id, 'Photo_Koneva.jpg');
                return;
              }
              const uploaded = await uploadMediaFile({ localUri: picked.uri, folder: 'photos', mimeType: 'image/jpeg', extension: 'jpg' });
              sendPhotoMessage(chat.id, picked.fileName, uploaded.url);
            }}
            style={[styles.smallBtn, { backgroundColor: colors.bg }]}
          >
            <Ionicons name="image-outline" size={20} color={colors.textMuted} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={isRecording ? 'Enregistrement vocal...' : 'Message...'}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]}
          />
          <Pressable onPress={handleToggleRec} style={[styles.smallBtn, { backgroundColor: isRecording ? colors.danger : colors.bg }]}>
            <Ionicons name={isRecording ? 'stop' : 'mic-outline'} size={20} color={isRecording ? '#FFF' : colors.text} />
          </Pressable>
          <Pressable onPress={handleSend} style={[styles.smallBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="send" size={18} color="#FFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Inline Appointment Modal */}
      <Modal visible={showRdvModal} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>Proposer un rendez-vous</Text>
            <TextInput value={rdvTitle} onChangeText={setRdvTitle} placeholder="Titre du rendez-vous" placeholderTextColor={colors.textMuted}
              style={[styles.mInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <TextInput value={rdvSlot} onChangeText={setRdvSlot} placeholder="15:30 - 16:00" placeholderTextColor={colors.textMuted}
              style={[styles.mInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setShowRdvModal(false)} style={[styles.mBtn, { backgroundColor: colors.bg }]}>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!rdvTitle.trim()) return;
                  createAppointment({ title: rdvTitle.trim(), day: 'MER 26', timeSlot: rdvSlot, withName: chat.name, initials: chat.initials, chatId: chat.id });
                  setRdvTitle('');
                  setShowRdvModal(false);
                }}
                style={[styles.mBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Envoyer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  title: { fontSize: 16, fontWeight: '700' },
  callIcon: { padding: 8 },
  feed: { padding: 16, gap: 12 },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderWidth: 1 },
  reactionPill: { marginTop: -8, marginHorizontal: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, borderWidth: 1 },
  voiceBubble: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderWidth: 1 },
  rdvCard: { width: '88%', padding: 16, borderRadius: RADIUS.lg, borderWidth: 1.5 },
  rdvTop: { flexDirection: 'row', justifyContent: 'space-between' },
  joinBtn: { marginTop: 12, paddingVertical: 11, borderRadius: RADIUS.md, alignItems: 'center' },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1 },
  smallBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 20, gap: 12 },
  mInput: { borderWidth: 1, borderRadius: RADIUS.md, padding: 13, fontSize: 15 },
  mBtn: { flex: 1, paddingVertical: 13, borderRadius: RADIUS.md, alignItems: 'center' },
});
