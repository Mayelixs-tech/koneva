import React, { useState } from 'react';
import {
  Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';
import { StatusItem } from '../types/models';

interface MessagesScreenProps {
  onOpenChat: (chatId: string) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({ onOpenChat, onOpenSettings, onLogout }) => {
  const { colors, mode, toggleTheme } = useTheme();
  const { user, statuses, chats, markStatusViewed, addStatus, createChat, markChatRead } = useKoneva();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');
  const [viewingStatus, setViewingStatus] = useState<StatusItem | null>(null);
  const [showAddStatus, setShowAddStatus] = useState(false);
  const [newStatusText, setNewStatusText] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatName, setNewChatName] = useState('');
  const [newChatGroup, setNewChatGroup] = useState(false);

  const filtered = chats.filter((c) => {
    if (filter === 'unread' && c.unread === 0) return false;
    if (filter === 'groups' && !c.isGroup) return false;
    return c.name.toLowerCase().includes(query.toLowerCase());
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('../../assets/images/koneva-logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[TYPOGRAPHY.h2, { color: colors.text }]}>Koneva</Text>
        </View>
        <View style={styles.actions}>
          <Pressable onPress={() => setShowNewChat(true)} style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </Pressable>
          <Pressable onPress={toggleTheme} style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.primary} />
          </Pressable>
          <Pressable onPress={onOpenSettings} style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="settings-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher un message ou contact..."
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        {[
          { k: 'all', label: 'Tous' },
          { k: 'unread', label: 'Non lus' },
          { k: 'groups', label: 'Groupes' },
        ].map((f) => {
          const active = filter === f.k;
          return (
            <Pressable
              key={f.k}
              onPress={() => setFilter(f.k as 'all' | 'unread' | 'groups')}
              style={[
                styles.chip,
                { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border },
              ]}
            >
              <Text style={[styles.chipTxt, { color: active ? '#FFF' : colors.textMuted }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Statuses 24h */}
        <View style={styles.statusSection}>
          <View style={styles.statusHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Statuts</Text>
            <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>24h</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusRow}>
            <Pressable onPress={() => setShowAddStatus(true)} style={styles.statusItem}>
              <View style={[styles.addRing, { borderColor: colors.primary, backgroundColor: colors.card }]}>
                <Ionicons name="add" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.statusName, { color: colors.textMuted }]}>Ajouter</Text>
            </Pressable>
            {statuses.map((st) => (
              <Pressable
                key={st.id}
                onPress={() => {
                  markStatusViewed(st.id);
                  setViewingStatus(st);
                }}
                style={styles.statusItem}
              >
                <View style={[styles.statusRing, { borderColor: st.viewed ? colors.border : colors.primary }]}>
                  <View style={[styles.statusAvatar, { backgroundColor: colors.primarySoft }]}>
                    <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 15 }}>{st.initials}</Text>
                  </View>
                </View>
                <Text numberOfLines={1} style={[styles.statusName, { color: colors.text }]}>{st.name.split(' ')[0]}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Chat List */}
        <View style={{ paddingHorizontal: 14, gap: 6 }}>
          {filtered.map((chat) => {
            const last = chat.messages[chat.messages.length - 1];
            const preview =
              last?.type === 'voice'
                ? `🎤 Note vocale (${last.duration})`
                : last?.type === 'appointment'
                ? `📅 RDV · ${last.title}`
                : last?.type === 'photo'
                ? '🖼️ Photo partagée'
                : last?.text || '';

            return (
              <Pressable
                key={chat.id}
                onPress={() => {
                  markChatRead(chat.id);
                  onOpenChat(chat.id);
                }}
                style={[styles.chatRow, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.avatarWrap}>
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.avatarTxt}>{chat.initials}</Text>
                  </View>
                  {chat.online && <View style={[styles.onlineDot, { borderColor: colors.card, backgroundColor: colors.mint }]} />}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.chatTop}>
                    <Text numberOfLines={1} style={[styles.chatName, { color: colors.text }]}>{chat.name}</Text>
                    <Text style={{ fontSize: 12, color: chat.unread ? colors.primary : colors.textMuted, fontWeight: chat.unread ? '700' : '400' }}>
                      {chat.time}
                    </Text>
                  </View>
                  <View style={styles.chatBottom}>
                    <Text numberOfLines={1} style={[styles.preview, { color: colors.textMuted }]}>{preview}</Text>
                    {chat.unread > 0 && (
                      <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.unreadTxt}>{chat.unread}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Status Viewer Modal */}
      <Modal visible={Boolean(viewingStatus)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.statusCard, { backgroundColor: colors.primary }]}>
            <View style={styles.modalTop}>
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 16 }}>{viewingStatus?.name}</Text>
              <Pressable onPress={() => setViewingStatus(null)}>
                <Ionicons name="close" size={24} color="#FFF" />
              </Pressable>
            </View>
            <Text style={styles.statusBody}>{viewingStatus?.text}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>{viewingStatus?.time}</Text>
          </View>
        </View>
      </Modal>

      {/* Add Status Modal */}
      <Modal visible={showAddStatus} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>Publier un statut (24h)</Text>
            <TextInput
              value={newStatusText}
              onChangeText={setNewStatusText}
              placeholder={`Quoi de neuf, ${user?.name || 'Koneva'} ?`}
              placeholderTextColor={colors.textMuted}
              multiline
              style={[styles.modalInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]}
            />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setShowAddStatus(false)} style={[styles.mBtn, { backgroundColor: colors.bg }]}>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (newStatusText.trim()) addStatus(newStatusText.trim());
                  setNewStatusText('');
                  setShowAddStatus(false);
                }}
                style={[styles.mBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Publier</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* New Chat Modal */}
      <Modal visible={showNewChat} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>Nouvelle discussion</Text>
            <TextInput
              value={newChatName}
              onChangeText={setNewChatName}
              placeholder="Nom du contact ou du groupe..."
              placeholderTextColor={colors.textMuted}
              style={[styles.modalInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]}
            />
            <Pressable onPress={() => setNewChatGroup((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name={newChatGroup ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
              <Text style={{ color: colors.text, fontSize: 15 }}>Créer comme groupe</Text>
            </Pressable>
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setShowNewChat(false)} style={[styles.mBtn, { backgroundColor: colors.bg }]}>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!newChatName.trim()) return;
                  const id = createChat(newChatName.trim(), newChatGroup);
                  setNewChatName('');
                  setNewChatGroup(false);
                  setShowNewChat(false);
                  onOpenChat(id);
                }}
                style={[styles.mBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Démarrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 30, height: 30 },
  actions: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 18, paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.lg, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 15 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingVertical: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADIUS.full, borderWidth: 1 },
  chipTxt: { fontSize: 13, fontWeight: '600' },
  statusSection: { paddingBottom: 14 },
  statusHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  statusRow: { paddingHorizontal: 18, gap: 14 },
  statusItem: { alignItems: 'center', width: 64 },
  addRing: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  statusRing: { width: 60, height: 60, borderRadius: 30, borderWidth: 2.5, padding: 3 },
  statusAvatar: { flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  statusName: { fontSize: 12, marginTop: 6, fontWeight: '500' },
  chatRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: RADIUS.lg, borderWidth: 1 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatName: { fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  chatBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 },
  preview: { fontSize: 14, flex: 1, marginRight: 8 },
  unreadBadge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  unreadTxt: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  statusCard: { borderRadius: RADIUS.xl, padding: 24, minHeight: 300, justifyContent: 'space-between' },
  modalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBody: { color: '#FFF', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  sheet: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 20, gap: 14 },
  modalInput: { borderWidth: 1, borderRadius: RADIUS.md, padding: 14, fontSize: 15, minHeight: 50 },
  modalBtns: { flexDirection: 'row', gap: 10 },
  mBtn: { flex: 1, paddingVertical: 13, borderRadius: RADIUS.md, alignItems: 'center' },
});
