import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';
import { pickReelVideo, uploadMediaFile } from '../lib/media';

export const ReelsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { reels, toggleReelLike, toggleReelFollow, addReelComment, publishReel } = useKoneva();

  const [index, setIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newTag, setNewTag] = useState('#Koneva');
  const [pickedVideo, setPickedVideo] = useState<{ uri: string; fileName: string; durationSec: number } | null>(null);
  const [uploading, setUploading] = useState(false);

  const reel = reels[index] || reels[0];

  return (
    <View style={[styles.container, { backgroundColor: reel.bgColor }]}>
      <View style={styles.topBar}>
        <Text style={[TYPOGRAPHY.h2, { color: '#FFF' }]}>Réels</Text>
        <Pressable onPress={() => setShowPublish(true)} style={[styles.pubBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="add" size={18} color="#FFF" />
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Publier</Text>
        </Pressable>
      </View>

      <View style={styles.stage}>
        <View style={styles.emblemBox}>
          <Image source={require('../../assets/images/koneva-logo.png')} style={{ width: 62, height: 62 }} resizeMode="contain" />
        </View>
        <Text style={{ color: '#60A5FA', fontWeight: '700', fontSize: 14, marginTop: 12 }}>{reel.badge}</Text>
        <View style={styles.navRow}>
          <Pressable onPress={() => setIndex((i) => (i - 1 + reels.length) % reels.length)} style={styles.navPill}>
            <Text style={{ color: '#FFF', fontWeight: '600' }}>↑ Précédent</Text>
          </Pressable>
          <Pressable onPress={() => setIndex((i) => (i + 1) % reels.length)} style={styles.navPill}>
            <Text style={{ color: '#FFF', fontWeight: '600' }}>Suivant ↓</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.bottomArea}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>{reel.author}</Text>
            <Pressable
              onPress={() => toggleReelFollow(reel.id)}
              style={[styles.followBtn, { backgroundColor: reel.following ? 'rgba(255,255,255,0.2)' : colors.primary }]}
            >
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>{reel.following ? 'Suivi ✓' : 'Suivre'}</Text>
            </Pressable>
          </View>
          <Text style={{ color: '#F1F5F9', fontSize: 15, lineHeight: 21 }}>{reel.caption}</Text>
          <Text style={{ color: '#60A5FA', fontSize: 13, marginTop: 4, fontWeight: '600' }}>{reel.tag}</Text>
        </View>

        <View style={styles.sideCol}>
          <Pressable onPress={() => toggleReelLike(reel.id)} style={styles.sideBtn}>
            <Ionicons name={reel.liked ? 'heart' : 'heart-outline'} size={28} color={reel.liked ? colors.primary : '#FFF'} />
            <Text style={styles.sideTxt}>{reel.likes}</Text>
          </Pressable>
          <Pressable onPress={() => setShowComments(true)} style={styles.sideBtn}>
            <Ionicons name="chatbubble-outline" size={26} color="#FFF" />
            <Text style={styles.sideTxt}>{reel.comments.length}</Text>
          </Pressable>
        </View>
      </View>

      {/* Comments Modal */}
      <Modal visible={showComments} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: '#141824' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[TYPOGRAPHY.h3, { color: '#FFF' }]}>Commentaires ({reel.comments.length})</Text>
              <Pressable onPress={() => setShowComments(false)}><Ionicons name="close" size={24} color="#94A3B8" /></Pressable>
            </View>
            <ScrollView style={{ maxHeight: 220 }}>
              {reel.comments.map((cm) => (
                <View key={cm.id} style={{ paddingVertical: 8 }}>
                  <Text style={{ color: '#60A5FA', fontWeight: '700', fontSize: 13 }}>{cm.user}</Text>
                  <Text style={{ color: '#E2E8F0', fontSize: 14, marginTop: 2 }}>{cm.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput value={commentText} onChangeText={setCommentText} placeholder="Votre commentaire..." placeholderTextColor="#94A3B8"
                style={styles.mInput} />
              <Pressable
                onPress={() => {
                  if (!commentText.trim()) return;
                  addReelComment(reel.id, commentText.trim());
                  setCommentText('');
                }}
                style={[styles.sendBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="send" size={18} color="#FFF" />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Publish Reel Modal */}
      <Modal visible={showPublish} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: '#141824' }]}>
            <Text style={[TYPOGRAPHY.h3, { color: '#FFF' }]}>Publier un Réel</Text>
            <TextInput value={newCaption} onChangeText={setNewCaption} placeholder="Légende de votre vidéo..." placeholderTextColor="#94A3B8" style={styles.mInput} />
            <TextInput value={newTag} onChangeText={setNewTag} placeholder="#Koneva" placeholderTextColor="#94A3B8" style={styles.mInput} />
            <Pressable
              onPress={async () => {
                const v = await pickReelVideo();
                if (v) setPickedVideo(v);
              }}
              style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#0B0D14', borderWidth: 1, borderColor: colors.primary }}
            >
              <Text style={{ color: '#60A5FA', fontWeight: '600', fontSize: 14, textAlign: 'center' }}>
                {pickedVideo ? `🎬 ${pickedVideo.fileName} (${pickedVideo.durationSec}s)` : '🎬 Choisir une vidéo (max 60 s)'}
              </Text>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => { setPickedVideo(null); setShowPublish(false); }} style={[styles.mBtn, { backgroundColor: '#0B0D14' }]}>
                <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Annuler</Text>
              </Pressable>
              <Pressable
                disabled={uploading}
                onPress={async () => {
                  if (!newCaption.trim()) return;
                  setUploading(true);
                  let finalUrl: string | undefined;
                  if (pickedVideo) {
                    const up = await uploadMediaFile({ localUri: pickedVideo.uri, folder: 'reels', mimeType: 'video/mp4', extension: 'mp4' });
                    finalUrl = up.url;
                  }
                  publishReel(newCaption.trim(), newTag.trim(), finalUrl, pickedVideo?.durationSec || 15);
                  setUploading(false);
                  setPickedVideo(null);
                  setNewCaption('');
                  setIndex(0);
                  setShowPublish(false);
                }}
                style={[styles.mBtn, { backgroundColor: colors.primary, opacity: uploading ? 0.6 : 1 }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>{uploading ? 'Envoi...' : 'Publier'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pubBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full },
  stage: { alignItems: 'center', justifyContent: 'center' },
  emblemBox: { width: 96, height: 96, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  navPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: 'rgba(0,0,0,0.4)' },
  bottomArea: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingBottom: 6 },
  followBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full },
  sideCol: { alignItems: 'center', gap: 18 },
  sideBtn: { alignItems: 'center', gap: 4 },
  sideTxt: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end', padding: 16 },
  sheet: { borderRadius: RADIUS.xl, padding: 20, gap: 12 },
  mInput: { flex: 1, backgroundColor: '#0B0D14', borderRadius: RADIUS.md, padding: 12, color: '#FFF', fontSize: 15 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  mBtn: { flex: 1, paddingVertical: 13, borderRadius: RADIUS.md, alignItems: 'center' },
});
