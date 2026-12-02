import React, { useState } from 'react';
import {
  Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, TYPOGRAPHY, useTheme } from '../theme/theme';
import { useKoneva } from '../context/KonevaStore';

type SubPage =
  | null
  | 'qr'
  | 'account'
  | 'privacy'
  | 'devices'
  | 'chats'
  | 'folders'
  | 'agenda_cfg'
  | 'reels_cfg'
  | 'notifications'
  | 'storage'
  | 'power'
  | 'parental'
  | 'language'
  | 'updates';

interface SettingsScreenProps {
  onBack: () => void;
  onLogout: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack, onLogout }) => {
  const { colors, mode, toggleTheme } = useTheme();
  const { user, setUser } = useKoneva();

  const [sub, setSub] = useState<SubPage>(null);
  const [search, setSearch] = useState('');

  // Complete local settings state (ready to persist in AsyncStorage / Supabase profiles)
  const [bio, setBio] = useState('Indisponible, laisser un message');
  const [handle, setHandle] = useState('@patrick_koneva');
  const [twoFactor, setTwoFactor] = useState(true);
  const [appLock, setAppLock] = useState(false);
  const [readReceipts, setReadReceipts] = useState(true);
  const [cameraEffects, setCameraEffects] = useState(true);
  const [enterToSend, setEnterToSend] = useState(false);
  const [transcribeVoice, setTranscribeVoice] = useState(true);
  const [keepArchived, setKeepArchived] = useState(true);
  const [notifPrivate, setNotifPrivate] = useState(true);
  const [notifGroups, setNotifGroups] = useState(true);
  const [notifAgenda, setNotifAgenda] = useState(true);
  const [notifStatuses, setNotifStatuses] = useState(true);
  const [notifReactions, setNotifReactions] = useState(true);
  const [autoDownloadMobile, setAutoDownloadMobile] = useState(false);
  const [streamReels, setStreamReels] = useState(true);
  const [lessDataCalls, setLessDataCalls] = useState(true);
  const [powerSaving, setPowerSaving] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [filter18, setFilter18] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [silenceUnknown, setSilenceUnknown] = useState(true);
  const [protectIp, setProtectIp] = useState(true);
  const [raiseToListen, setRaiseToListen] = useState(true);
  const [proxyEnabled, setProxyEnabled] = useState(false);
  const [agendaDnd, setAgendaDnd] = useState(true);
  const [agendaSync, setAgendaSync] = useState(true);
  const [reelsVoiceReplies, setReelsVoiceReplies] = useState(true);
  const [reelsAutoCaptions, setReelsAutoCaptions] = useState(true);
  const [keepAlive, setKeepAlive] = useState(true);
  const [language, setLanguage] = useState('Français');
  const [cacheMb, setCacheMb] = useState(29.7);
  const [folders, setFolders] = useState(['Tous les chats', 'Personnel', 'Non lus', 'Groupes']);
  const [newFolder, setNewFolder] = useState('');
  const [editName, setEditName] = useState(user?.name || 'Utilisateur Koneva');

  const menuGroups: { title: string; items: { id: SubPage; icon: keyof typeof Ionicons.glyphMap; color: string; title: string; subtitle: string }[] }[] = [
    {
      title: 'Compte & Sécurité',
      items: [
        { id: 'account', icon: 'person-outline', color: '#2355BE', title: 'Compte & Profil', subtitle: 'Nom, bio, @identifiant, téléphone' },
        { id: 'privacy', icon: 'shield-checkmark-outline', color: '#10B981', title: 'Confidentialité & sécurité', subtitle: '2FA, verrouillage, confirmations de lecture' },
        { id: 'devices', icon: 'laptop-outline', color: '#0284C7', title: 'Appareils connectés', subtitle: 'Gérer les sessions actives (PC / Web)' },
      ],
    },
    {
      title: 'Messagerie, Agenda & Réels',
      items: [
        { id: 'chats', icon: 'chatbubbles-outline', color: '#F59E0B', title: 'Discussions & Apparence', subtitle: 'Thème clair/sombre, vocaux, archivage' },
        { id: 'folders', icon: 'folder-outline', color: '#2563EB', title: 'Dossiers de discussions', subtitle: `${folders.length} dossiers actifs` },
        { id: 'agenda_cfg', icon: 'calendar-outline', color: '#0891B2', title: 'Agenda & Planifications', subtitle: 'Durée RDV, synchro, Ne pas déranger' },
        { id: 'reels_cfg', icon: 'film-outline', color: '#DB2777', title: 'Réels & Créateur', subtitle: 'Upload HD, réponses vocales, sous-titres' },
        { id: 'notifications', icon: 'notifications-outline', color: '#EF4444', title: 'Notifications & Sons', subtitle: 'Messages, groupes, appels & Agenda' },
      ],
    },
    {
      title: 'Données, Confort & Famille',
      items: [
        { id: 'storage', icon: 'pie-chart-outline', color: '#4F46E5', title: 'Stockage et données', subtitle: `${cacheMb.toFixed(1)} Mo · Appels & Réels` },
        { id: 'power', icon: 'battery-charging-outline', color: '#EA580C', title: 'Énergie & Accessibilité', subtitle: 'Économie de batterie et contraste' },
        { id: 'parental', icon: 'shield-outline', color: '#0D9488', title: 'Contrôle parental', subtitle: 'Paramètres familiaux et filtre 18+' },
        { id: 'language', icon: 'globe-outline', color: '#7C3AED', title: 'Langue de l’application', subtitle: language },
        { id: 'updates', icon: 'phone-portrait-outline', color: '#475569', title: 'Mises à jour & Aide', subtitle: 'Koneva v1.0.0 · Assistance' },
      ],
    },
  ];

  const renderSwitch = (label: string, desc: string, val: boolean, onChange: (v: boolean) => void) => (
    <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{label}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{desc}</Text>
      </View>
      <Switch value={val} onValueChange={onChange} trackColor={{ false: '#64748B', true: colors.primary }} thumbColor="#FFFFFF" />
    </View>
  );

  if (!sub) {
    const q = search.toLowerCase();
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View style={[styles.topBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.topLeft}>
            <Pressable onPress={onBack} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={26} color={colors.text} />
            </Pressable>
            <Text style={[TYPOGRAPHY.h2, { color: colors.text }]}>Paramètres</Text>
          </View>
          <Pressable onPress={() => setSub('qr')} style={[styles.qrIconBtn, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Profile Hero */}
          <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.bioPill, { backgroundColor: colors.bg, color: colors.textMuted }]}>🌙 {bio}</Text>
            <View style={[styles.bigAvatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.bigAvatarTxt}>{(user?.name || 'KN').slice(0, 2).toUpperCase()}</Text>
            </View>
            <Text style={[TYPOGRAPHY.h2, { color: colors.text, marginTop: 10 }]}>{user?.name || 'Utilisateur Koneva'}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 14, marginTop: 2 }}>{user?.contact} · {handle}</Text>
          </View>

          {/* Search */}
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher un paramètre..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, color: colors.text, fontSize: 15 }}
            />
          </View>

          {/* Groups */}
          {menuGroups.map((g) => {
            const items = g.items.filter((i) => !q || i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q));
            if (!items.length) return null;
            return (
              <View key={g.title} style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.groupTitle, { color: colors.primary }]}>{g.title}</Text>
                {items.map((it) => (
                  <Pressable key={it.id} onPress={() => setSub(it.id)} style={[styles.menuRow, { borderTopColor: colors.border }]}>
                    <View style={[styles.menuIcon, { backgroundColor: it.color }]}>
                      <Ionicons name={it.icon} size={20} color="#FFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{it.title}</Text>
                      <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{it.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            );
          })}

          <Pressable onPress={onLogout} style={styles.logoutBtn}>
            <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 15 }}>Se déconnecter</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={[styles.topBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.topLeft}>
          <Pressable onPress={() => setSub(null)} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>
          <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>Retour aux paramètres</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {sub === 'qr' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center', gap: 12 }]}>
            <Ionicons name="qr-code" size={140} color={colors.text} />
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>koneva.app/{handle.replace('@', '')}</Text>
            <Text style={{ color: colors.textMuted, textAlign: 'center', fontSize: 13 }}>
              Partagez ce code QR pour que vos contacts vous ajoutent sur Koneva.
            </Text>
          </View>
        )}

        {sub === 'account' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, gap: 12 }]}>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>Nom complet</Text>
            <TextInput value={editName} onChangeText={setEditName} style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>Bio / Infos</Text>
            <TextInput value={bio} onChangeText={setBio} style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>Nom d’utilisateur</Text>
            <TextInput value={handle} onChangeText={setHandle} style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <Pressable
              onPress={() => {
                if (user) setUser({ ...user, name: editName.trim() || user.name });
                setSub(null);
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Enregistrer</Text>
            </Pressable>
          </View>
        )}

        {sub === 'privacy' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Double authentification (2FA)', 'Sécurité renforcée à la connexion', twoFactor, setTwoFactor)}
            {renderSwitch('Verrouillage de l’application', 'Demander un code ou biométrie', appLock, setAppLock)}
            {renderSwitch('Confirmations de lecture', 'Envoyer et recevoir les coches de lecture', readReceipts, setReadReceipts)}
            {renderSwitch('Effets de caméra', 'Autoriser les filtres en appel vidéo', cameraEffects, setCameraEffects)}
            {renderSwitch('Mode silencieux (inconnus)', 'Filtrer les appels de numéros inconnus', silenceUnknown, setSilenceUnknown)}
            {renderSwitch('Protéger l’adresse IP en appel', 'Relayer les appels via serveur Koneva', protectIp, setProtectIp)}
          </View>
        )}

        {sub === 'devices' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, gap: 10 }]}>
            <Text style={[TYPOGRAPHY.h3, { color: colors.text }]}>Sessions actives</Text>
            <Text style={{ color: colors.text, fontSize: 15 }}>• Téléphone actuel · En ligne</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>Vos messages sont chiffrés sur tous vos appareils.</Text>
          </View>
        )}

        {sub === 'chats' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable onPress={toggleTheme} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginBottom: 12 }]}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Basculer en {mode === 'dark' ? 'Mode clair' : 'Mode sombre'}</Text>
            </Pressable>
            {renderSwitch('Entrée pour envoyer', 'La touche Entrée envoie le message', enterToSend, setEnterToSend)}
            {renderSwitch('Transcrire les notes vocales', 'Afficher le texte des vocaux reçus', transcribeVoice, setTranscribeVoice)}
            {renderSwitch('Maintenir les archives', 'Les chats archivés restent archivés', keepArchived, setKeepArchived)}
            {renderSwitch('Lever pour écouter', 'Basculer le vocal sur l’écouteur près de l’oreille', raiseToListen, setRaiseToListen)}
          </View>
        )}

        {sub === 'folders' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, gap: 10 }]}>
            {folders.map((f) => (
              <Text key={f} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>📁 {f}</Text>
            ))}
            <TextInput value={newFolder} onChangeText={setNewFolder} placeholder="Nouveau dossier..." placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]} />
            <Pressable
              onPress={() => {
                if (newFolder.trim()) { setFolders((p) => [...p, newFolder.trim()]); setNewFolder(''); }
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Créer le dossier</Text>
            </Pressable>
          </View>
        )}

        {sub === 'notifications' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Messages privés', 'Alertes de discussions 1-à-1', notifPrivate, setNotifPrivate)}
            {renderSwitch('Groupes', 'Alertes des groupes', notifGroups, setNotifGroups)}
            {renderSwitch('Rappels Agenda & Tâches', 'Alerte avant chaque rendez-vous', notifAgenda, setNotifAgenda)}
            {renderSwitch('Statuts & Réels', 'Activité sur vos statuts et vidéos', notifStatuses, setNotifStatuses)}
            {renderSwitch('Réactions', 'Quand un contact réagit à un message', notifReactions, setNotifReactions)}
            {renderSwitch('Service Keep-Alive', 'Fiabilité maximale des notifications Android', keepAlive, setKeepAlive)}
          </View>
        )}

        {sub === 'storage' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable onPress={() => setCacheMb(0)} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginBottom: 12 }]}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Vider le cache ({cacheMb.toFixed(1)} Mo)</Text>
            </Pressable>
            {renderSwitch('Téléch. auto en 4G/5G', 'Télécharger photos/vidéos en données mobiles', autoDownloadMobile, setAutoDownloadMobile)}
            {renderSwitch('Streaming des Réels', 'Lire les vidéos immédiatement', streamReels, setStreamReels)}
            {renderSwitch('Moins de données en appel', 'Optimiser la bande passante des appels', lessDataCalls, setLessDataCalls)}
            {renderSwitch('Serveur Proxy', 'proxy.koneva.app:443', proxyEnabled, setProxyEnabled)}
          </View>
        )}

        {sub === 'power' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Économie d’énergie', 'Réduire les animations sous 20 %', powerSaving, setPowerSaving)}
            {renderSwitch('Contraste élevé', 'Améliorer la visibilité en mode clair', highContrast, setHighContrast)}
          </View>
        )}

        {sub === 'parental' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Filtre contenus sensibles (18+)', 'Masquer les contenus réservés sur les Réels', filter18, setFilter18)}
          </View>
        )}

        {sub === 'agenda_cfg' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Ne pas déranger en réunion', 'Couper les alertes pendant un RDV confirmé', agendaDnd, setAgendaDnd)}
            {renderSwitch('Synchro Google / Apple Calendar', 'Synchroniser vos rendez-vous externes', agendaSync, setAgendaSync)}
          </View>
        )}

        {sub === 'reels_cfg' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Réponses vocales sur mes Réels', 'Permettre aux abonnés de répondre en audio', reelsVoiceReplies, setReelsVoiceReplies)}
            {renderSwitch('Sous-titres automatiques', 'Générer les sous-titres sur les vidéos courtes', reelsAutoCaptions, setReelsAutoCaptions)}
          </View>
        )}

        {sub === 'language' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, gap: 10 }]}>
            {['Français', 'Lingala', 'Kiswahili', 'Kikongo', 'Tshiluba', 'English', 'Español', 'Português', 'العربية'].map((l) => (
              <Pressable key={l} onPress={() => setLanguage(l)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{l}</Text>
                {language === l && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
              </Pressable>
            ))}
          </View>
        )}

        {sub === 'updates' && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {renderSwitch('Mises à jour automatiques', 'Maintenir Koneva à jour automatiquement', autoUpdate, setAutoUpdate)}
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 12 }}>Version installée : Koneva v1.0.0</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1 },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backBtn: { padding: 4 },
  qrIconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  profileCard: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 18, alignItems: 'center' },
  bioPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full, fontSize: 12, fontWeight: '600', overflow: 'hidden', marginBottom: 10 },
  bigAvatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  bigAvatarTxt: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADIUS.lg, borderWidth: 1 },
  groupCard: { borderRadius: RADIUS.xl, borderWidth: 1, overflow: 'hidden' },
  groupTitle: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, borderTopWidth: 1 },
  menuIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionCard: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1 },
  input: { borderWidth: 1, borderRadius: RADIUS.md, padding: 12, fontSize: 15 },
  primaryBtn: { paddingVertical: 13, borderRadius: RADIUS.md, alignItems: 'center' },
  logoutBtn: { paddingVertical: 14, borderRadius: RADIUS.lg, backgroundColor: 'rgba(239, 68, 68, 0.12)', alignItems: 'center' },
});
