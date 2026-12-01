import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppointmentItem,
  AuthUser,
  CallLogItem,
  ChatMessage,
  ChatThread,
  ReelItem,
  StatusItem,
  TaskItem,
} from '../types/models';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { notifyIncomingMessage, registerForPushNotifications, scheduleAppointmentReminder } from '../lib/notifications';

interface KonevaStoreValue {
  user: AuthUser | null;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  syncing: boolean;
  isLiveBackend: boolean;
  statuses: StatusItem[];
  chats: ChatThread[];
  appointments: AppointmentItem[];
  tasks: TaskItem[];
  reels: ReelItem[];
  calls: CallLogItem[];
  markStatusViewed: (id: string) => void;
  addStatus: (text: string) => void;
  createChat: (name: string, isGroup: boolean) => string;
  markChatRead: (chatId: string) => void;
  sendTextMessage: (chatId: string, text: string) => void;
  sendVoiceMessage: (chatId: string, duration: string, audioUri?: string) => void;
  sendPhotoMessage: (chatId: string, caption: string, photoUri?: string) => void;
  cycleMessageReaction: (chatId: string, msgId: string) => void;
  createAppointment: (params: {
    title: string;
    day: string;
    timeSlot: string;
    withName: string;
    initials: string;
    chatId?: string;
  }) => void;
  confirmAppointment: (id: string) => void;
  addTask: (day: string, title: string, time: string) => void;
  toggleTask: (id: string) => void;
  toggleReelLike: (id: string) => void;
  toggleReelFollow: (id: string) => void;
  addReelComment: (reelId: string, text: string) => void;
  publishReel: (caption: string, tag: string, videoUrl?: string, durationSec?: number) => void;
  addCallLog: (log: Omit<CallLogItem, 'id'>) => void;
}

const INITIAL_STATUSES: StatusItem[] = [
  { id: 's1', name: 'Sarah K.', initials: 'SK', time: 'Il y a 10 min', text: 'Le design Azur Frais de Koneva est prêt pour la bêta !', viewed: false },
  { id: 's2', name: 'Marc L.', initials: 'ML', time: 'Il y a 40 min', text: 'Réunion produit confirmée à 14h30 sur Koneva.', viewed: false },
  { id: 's3', name: 'Amina B.', initials: 'AB', time: 'Il y a 2 h', text: 'Nouveau réel publié depuis Kinshasa !', viewed: false },
  { id: 's4', name: 'David N.', initials: 'DN', time: 'Il y a 4 h', text: 'Dispo pour un appel vocal rapide ce soir ?', viewed: true },
];

const INITIAL_CHATS: ChatThread[] = [
  {
    id: 'c1',
    name: 'Sarah Kalala',
    initials: 'SK',
    isGroup: false,
    online: true,
    unread: 2,
    time: '09:38',
    messages: [
      { id: 'm1', from: 'them', type: 'text', text: 'Salut ! Le splash Orbite Fluide rend super bien sur mobile.', time: '09:34', reaction: '🔥' },
      { id: 'm2', from: 'me', type: 'text', text: 'Oui, et la couleur Azur Frais est super propre !', time: '09:35' },
      { id: 'm3', from: 'them', type: 'voice', duration: '0:28', time: '09:36' },
      { id: 'm4', from: 'them', type: 'appointment', title: 'Point design & MVP Koneva', day: 'MER 26', timeSlot: '14:30 - 15:15', status: 'Confirmé', time: '09:38' },
    ],
  },
  {
    id: 'c2',
    name: 'Marc Lomba',
    initials: 'ML',
    isGroup: false,
    online: true,
    unread: 1,
    time: '08:52',
    messages: [{ id: 'm21', from: 'them', type: 'text', text: 'On teste l’appel vidéo tout à l’heure ?', time: '08:52' }],
  },
  {
    id: 'c3',
    name: 'Équipe Produit',
    initials: 'EP',
    isGroup: true,
    online: true,
    unread: 0,
    time: 'Hier',
    messages: [{ id: 'm41', from: 'them', type: 'text', text: 'Supabase + Cloudflare R2 validés pour la V1.', time: 'Hier', reaction: '👍' }],
  },
];

const INITIAL_APPOINTMENTS: AppointmentItem[] = [
  { id: 'a1', day: 'MER 26', timeSlot: '10:00 - 10:45', title: "Réunion d'équipe hebdomadaire", withName: 'Équipe Produit', initials: 'EP', status: 'Confirmé' },
  { id: 'a2', day: 'MER 26', timeSlot: '14:30 - 15:15', title: 'Point design & MVP Koneva', withName: 'Sarah Kalala', initials: 'SK', status: 'Confirmé' },
  { id: 'a3', day: 'JEU 27', timeSlot: '11:00 - 11:30', title: 'Démo prototype client', withName: 'Marc Lomba', initials: 'ML', status: 'En attente' },
];

const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', day: 'MER 26', title: 'Exécuter schema.sql sur Supabase', time: '12:00', done: false },
  { id: 't2', day: 'MER 26', title: 'Pousser koneva-app sur GitHub', time: '17:00', done: false },
  { id: 't3', day: 'JEU 27', title: 'Configurer le bucket Cloudflare R2', time: '09:30', done: false },
];

const INITIAL_REELS: ReelItem[] = [
  {
    id: 'r1',
    author: '@amina_creates',
    following: false,
    tag: '#Kinshasa #Koneva',
    caption: 'Tester la fluidité des réels et des réponses vocales sur Koneva.',
    likes: 1248,
    liked: false,
    bgColor: '#0D1B2A',
    badge: 'Création · 0:24',
    comments: [
      { id: 'rc1', user: 'Sarah K.', text: 'L’interface Azur Frais est super agréable !' },
      { id: 'rc2', user: 'Marc L.', text: 'J’adore la réponse vocale sur les réels.' },
    ],
  },
  {
    id: 'r2',
    author: '@dev_koneva',
    following: true,
    tag: '#BuildInPublic #Expo',
    caption: 'Passer d’un message à un appel vidéo planifié en 1 seul clic.',
    likes: 892,
    liked: true,
    bgColor: '#0E1726',
    badge: 'Tech · 0:41',
    comments: [{ id: 'rc3', user: 'David N.', text: 'Hâte de tester la bêta sur Android !' }],
  },
];

const INITIAL_CALLS: CallLogItem[] = [
  { id: 'cl1', name: 'Marc Lomba', initials: 'ML', type: 'video', direction: 'incoming', time: "Aujourd'hui, 08:40", duration: '12:45' },
  { id: 'cl2', name: 'Sarah Kalala', initials: 'SK', type: 'audio', direction: 'outgoing', time: 'Hier, 19:15', duration: '06:12' },
  { id: 'cl3', name: 'Amina B.', initials: 'AB', type: 'video', direction: 'missed', time: 'Hier, 15:02', duration: 'Manqué' },
];

function formatHour(iso?: string): string {
  if (!iso) return "À l'instant";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "À l'instant";
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const StoreContext = createContext<KonevaStoreValue | null>(null);

export const KonevaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [statuses, setStatuses] = useState<StatusItem[]>(INITIAL_STATUSES);
  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  const [appointments, setAppointments] = useState<AppointmentItem[]>(INITIAL_APPOINTMENTS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [reels, setReels] = useState<ReelItem[]>(INITIAL_REELS);
  const [calls, setCalls] = useState<CallLogItem[]>(INITIAL_CALLS);

  const isLiveBackend = Boolean(isSupabaseConfigured && supabase && user && user.id !== 'local-user');

  // Enregistrement du token Expo Push dès la connexion
  useEffect(() => {
    if (user && user.notifications) {
      void registerForPushNotifications(user.id);
    }
  }, [user?.id, user?.notifications]);

  // ---------- SUPABASE INITIAL SYNC & REALTIME SUBSCRIPTIONS ----------
  useEffect(() => {
    if (!isLiveBackend || !supabase || !user) return;
    let active = true;

    const hydrate = async () => {
      setSyncing(true);
      try {
        const [stRes, apRes, tkRes, rlRes, clRes, cvRes] = await Promise.all([
          supabase.from('statuses').select('id, caption, created_at, profiles(full_name)').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }),
          supabase.from('appointments').select('*').order('created_at', { ascending: false }),
          supabase.from('tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('reels').select('*, profiles(handle), reel_comments(id, text_content, profiles(full_name))').order('created_at', { ascending: false }),
          supabase.from('call_logs').select('*').eq('caller_id', user.id).order('started_at', { ascending: false }),
          supabase.from('conversations').select('id, title, is_group, created_at, messages(id, sender_id, type, content, duration_label, media_url, created_at)').order('created_at', { ascending: false }),
        ]);

        if (!active) return;

        if (stRes.data && stRes.data.length > 0) {
          setStatuses(
            stRes.data.map((row: Record<string, unknown>) => {
              const prof = row.profiles as { full_name?: string } | null;
              const name = prof?.full_name || 'Contact Koneva';
              return {
                id: String(row.id),
                name,
                initials: name.slice(0, 2).toUpperCase(),
                time: formatHour(String(row.created_at)),
                text: String(row.caption || ''),
                viewed: false,
              };
            })
          );
        }

        if (apRes.data && apRes.data.length > 0) {
          setAppointments(
            apRes.data.map((row: Record<string, unknown>) => {
              const withName = String(row.participant_name || 'Contact Koneva');
              return {
                id: String(row.id),
                day: String(row.day_label || 'MER 26'),
                timeSlot: String(row.time_slot || '15:00 - 15:45'),
                title: String(row.title || 'Rendez-vous'),
                withName,
                initials: withName.slice(0, 2).toUpperCase(),
                status: row.status === 'En attente' ? 'En attente' : 'Confirmé',
              };
            })
          );
        }

        if (tkRes.data && tkRes.data.length > 0) {
          setTasks(
            tkRes.data.map((row: Record<string, unknown>) => ({
              id: String(row.id),
              day: String(row.day_label || 'MER 26'),
              title: String(row.title || ''),
              time: String(row.reminder_time || '12:00'),
              done: Boolean(row.done),
            }))
          );
        }

        if (rlRes.data && rlRes.data.length > 0) {
          setReels(
            rlRes.data.map((row: Record<string, unknown>) => {
              const prof = row.profiles as { handle?: string } | null;
              const cmts = (row.reel_comments as Array<Record<string, unknown>>) || [];
              return {
                id: String(row.id),
                author: prof?.handle ? `@${prof.handle}` : '@koneva_user',
                following: false,
                tag: String(row.tags || '#Koneva'),
                caption: String(row.caption || ''),
                likes: Number(row.likes_count || 0),
                liked: false,
                bgColor: '#0D1B2A',
                badge: 'Réel Koneva',
                comments: cmts.map((c) => {
                  const cp = c.profiles as { full_name?: string } | null;
                  return { id: String(c.id), user: cp?.full_name || 'Membre', text: String(c.text_content || '') };
                }),
              };
            })
          );
        }

        if (clRes.data && clRes.data.length > 0) {
          setCalls(
            clRes.data.map((row: Record<string, unknown>) => {
              const name = String(row.callee_name || 'Contact');
              return {
                id: String(row.id),
                name,
                initials: name.slice(0, 2).toUpperCase(),
                type: row.is_video ? 'video' : 'audio',
                direction: (row.direction as 'incoming' | 'outgoing' | 'missed') || 'outgoing',
                time: formatHour(String(row.started_at)),
                duration: String(row.duration_label || '00:00'),
              };
            })
          );
        }

        if (cvRes.data && cvRes.data.length > 0) {
          setChats(
            cvRes.data.map((row: Record<string, unknown>) => {
              const name = String(row.title || 'Discussion');
              const rawMsgs = (row.messages as Array<Record<string, unknown>>) || [];
              const mappedMsgs: ChatMessage[] = rawMsgs
                .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
                .map((m) => ({
                  id: String(m.id),
                  from: m.sender_id === user.id ? 'me' : 'them',
                  type: (m.type as ChatMessage['type']) || 'text',
                  text: m.content ? String(m.content) : undefined,
                  duration: m.duration_label ? String(m.duration_label) : undefined,
                  audioUri: m.media_url ? String(m.media_url) : undefined,
                  time: formatHour(String(m.created_at)),
                }));
              return {
                id: String(row.id),
                name,
                initials: name.slice(0, 2).toUpperCase(),
                isGroup: Boolean(row.is_group),
                online: true,
                unread: 0,
                time: mappedMsgs.length ? mappedMsgs[mappedMsgs.length - 1].time : formatHour(String(row.created_at)),
                messages: mappedMsgs.length
                  ? mappedMsgs
                  : [{ id: 'init-' + row.id, from: 'them', type: 'text', text: 'Discussion prête sur Koneva.', time: formatHour(String(row.created_at)) }],
              };
            })
          );
        }
      } finally {
        if (active) setSyncing(false);
      }
    };

    hydrate();

    // Realtime listener for incoming messages, statuses & appointments
    const channel = supabase
      .channel('koneva-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new as Record<string, unknown>;
        if (!m || m.sender_id === user.id) return;
        const incoming: ChatMessage = {
          id: String(m.id),
          from: 'them',
          type: (m.type as ChatMessage['type']) || 'text',
          text: m.content ? String(m.content) : undefined,
          duration: m.duration_label ? String(m.duration_label) : undefined,
          audioUri: m.media_url ? String(m.media_url) : undefined,
          time: formatHour(String(m.created_at)),
        };
        if (user.notifications) {
          void notifyIncomingMessage('Nouveau message Koneva', incoming.text || 'Note vocale ou média reçu');
        }
        setChats((prev) =>
          prev.map((c) =>
            c.id === String(m.conversation_id)
              ? { ...c, unread: c.unread + 1, time: incoming.time, messages: [...c.messages, incoming] }
              : c
          )
        );
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'statuses' }, (payload) => {
        const s = payload.new as Record<string, unknown>;
        if (!s || s.user_id === user.id) return;
        setStatuses((prev) => [
          { id: String(s.id), name: 'Contact', initials: 'KN', time: "À l'instant", text: String(s.caption || ''), viewed: false },
          ...prev,
        ]);
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [isLiveBackend, user?.id]);

  // ---------- ACTIONS (Optimistic UI + Supabase Persistence) ----------
  const markStatusViewed = (id: string) =>
    setStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, viewed: true } : s)));

  const addStatus = (text: string) => {
    const name = user?.name || 'Moi';
    const localId = 's' + Date.now();
    setStatuses((prev) => [
      { id: localId, name, initials: name.slice(0, 2).toUpperCase(), time: "À l'instant", text, viewed: false },
      ...prev,
    ]);
    if (isLiveBackend && supabase && user) {
      void supabase.from('statuses').insert({ user_id: user.id, caption: text });
    }
  };

  const createChat = (name: string, isGroup: boolean) => {
    const localId = 'c' + Date.now();
    const thread: ChatThread = {
      id: localId,
      name,
      initials: name.slice(0, 2).toUpperCase(),
      isGroup,
      online: true,
      unread: 0,
      time: "À l'instant",
      messages: [{ id: 'm' + Date.now(), from: 'them', type: 'text', text: `Discussion démarrée avec ${name}.`, time: "À l'instant" }],
    };
    setChats((prev) => [thread, ...prev]);

    if (isLiveBackend && supabase && user) {
      void (async () => {
        const { data } = await supabase
          .from('conversations')
          .insert({ title: name, is_group: isGroup, created_by: user.id })
          .select('id')
          .single();
        if (data?.id) {
          await supabase.from('conversation_members').insert({ conversation_id: data.id, user_id: user.id, role: 'admin' });
          if (user.notifications) {
          void notifyIncomingMessage('Nouveau message Koneva', incoming.text || 'Note vocale ou média reçu');
        }
        setChats((prev) => prev.map((c) => (c.id === localId ? { ...c, id: String(data.id) } : c)));
        }
      })();
    }
    return localId;
  };

  const markChatRead = (chatId: string) =>
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c)));

  const sendTextMessage = (chatId: string, text: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? { ...c, time: "À l'instant", messages: [...c.messages, { id: 'm' + Date.now(), from: 'me', type: 'text', text, time: "À l'instant" }] }
          : c
      )
    );
    if (isLiveBackend && supabase && user && !chatId.startsWith('c')) {
      void supabase.from('messages').insert({ conversation_id: chatId, sender_id: user.id, type: 'text', content: text });
    }
  };

  const sendVoiceMessage = (chatId: string, duration: string, audioUri?: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? { ...c, time: "À l'instant", messages: [...c.messages, { id: 'v' + Date.now(), from: 'me', type: 'voice', duration, audioUri, time: "À l'instant" }] }
          : c
      )
    );
    if (isLiveBackend && supabase && user && !chatId.startsWith('c')) {
      void supabase.from('messages').insert({
        conversation_id: chatId,
        sender_id: user.id,
        type: 'voice',
        duration_label: duration,
        media_url: audioUri || null,
      });
    }
  };

  const sendPhotoMessage = (chatId: string, caption: string, photoUri?: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? { ...c, time: "À l'instant", messages: [...c.messages, { id: 'p' + Date.now(), from: 'me', type: 'photo', caption, photoUri, time: "À l'instant" }] }
          : c
      )
    );
    if (isLiveBackend && supabase && user && !chatId.startsWith('c')) {
      void supabase.from('messages').insert({ conversation_id: chatId, sender_id: user.id, type: 'photo', content: caption, media_url: photoUri || null });
    }
  };

  const cycleMessageReaction = (chatId: string, msgId: string) => {
    const emojis = ['❤️', '👍', '🔥', '😂', ''];
    let chosen = '';
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== msgId) return m;
                chosen = emojis[(emojis.indexOf(m.reaction || '') + 1) % emojis.length];
                return { ...m, reaction: chosen };
              }),
            }
          : c
      )
    );
    if (isLiveBackend && supabase && user && !msgId.startsWith('m')) {
      if (chosen) {
        void supabase.from('message_reactions').upsert({ message_id: msgId, user_id: user.id, emoji: chosen });
      } else {
        void supabase.from('message_reactions').delete().eq('message_id', msgId).eq('user_id', user.id);
      }
    }
  };

  const createAppointment: KonevaStoreValue['createAppointment'] = ({ title, day, timeSlot, withName, initials, chatId }) => {
    const localId = 'a' + Date.now();
    setAppointments((prev) => [
      { id: localId, day, timeSlot, title, withName, initials, status: 'Confirmé' },
      ...prev,
    ]);
    if (chatId) {
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? {
                ...c,
                time: "À l'instant",
                messages: [
                  ...c.messages,
                  { id: 'ap' + Date.now(), from: 'me', type: 'appointment', title, day, timeSlot, status: 'Confirmé', time: "À l'instant" },
                ],
              }
            : c
        )
      );
    }
    if (user?.notifications) {
      void scheduleAppointmentReminder(title, day, timeSlot, 10);
    }
    if (isLiveBackend && supabase && user) {
      void (async () => {
        const { data } = await supabase
          .from('appointments')
          .insert({ creator_id: user.id, title, day_label: day, time_slot: timeSlot, participant_name: withName, status: 'Confirmé' })
          .select('id')
          .single();
        if (data?.id && chatId && !chatId.startsWith('c')) {
          await supabase.from('messages').insert({
            conversation_id: chatId,
            sender_id: user.id,
            type: 'appointment',
            content: `${title} (${day} · ${timeSlot})`,
            appointment_id: data.id,
          });
        }
      })();
    }
  };

  const confirmAppointment = (id: string) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'Confirmé' } : a)));
    if (isLiveBackend && supabase && !id.startsWith('a')) {
      void supabase.from('appointments').update({ status: 'Confirmé' }).eq('id', id);
    }
  };

  const addTask = (day: string, title: string, time: string) => {
    setTasks((prev) => [{ id: 't' + Date.now(), day, title, time, done: false }, ...prev]);
    if (user?.notifications) {
      void scheduleAppointmentReminder(title, day, time, 10);
    }
    if (isLiveBackend && supabase && user) {
      void supabase.from('tasks').insert({ user_id: user.id, day_label: day, title, reminder_time: time, done: false });
    }
  };

  const toggleTask = (id: string) => {
    let nextDone = false;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        nextDone = !t.done;
        return { ...t, done: nextDone };
      })
    );
    if (isLiveBackend && supabase && !id.startsWith('t')) {
      void supabase.from('tasks').update({ done: nextDone }).eq('id', id);
    }
  };

  const toggleReelLike = (id: string) => {
    let nextLikes = 0;
    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        nextLikes = r.likes + (r.liked ? -1 : 1);
        return { ...r, liked: !r.liked, likes: nextLikes };
      })
    );
    if (isLiveBackend && supabase && !id.startsWith('r')) {
      void supabase.from('reels').update({ likes_count: nextLikes }).eq('id', id);
    }
  };

  const toggleReelFollow = (id: string) =>
    setReels((prev) => prev.map((r) => (r.id === id ? { ...r, following: !r.following } : r)));

  const addReelComment = (reelId: string, text: string) => {
    const author = user?.name || 'Moi';
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId ? { ...r, comments: [...r.comments, { id: 'rc' + Date.now(), user: author, text }] } : r
      )
    );
    if (isLiveBackend && supabase && user && !reelId.startsWith('r')) {
      void supabase.from('reel_comments').insert({ reel_id: reelId, user_id: user.id, text_content: text });
    }
  };

  const publishReel = (caption: string, tag: string, videoUrl?: string, durationSec = 15) => {
    const handle = '@' + (user?.name || 'koneva').toLowerCase().replace(/[^a-z0-9]/g, '');
    const durLabel = `0:${String(Math.min(59, Math.max(1, durationSec))).padStart(2, '0')}`;
    setReels((prev) => [
      { id: 'r' + Date.now(), author: handle, following: true, tag: tag || '#Koneva', caption, likes: 1, liked: true, bgColor: '#0F2236', videoUrl, badge: `Nouveau · ${durLabel}`, comments: [] },
      ...prev,
    ]);
    if (isLiveBackend && supabase && user) {
      void supabase.from('reels').insert({ author_id: user.id, caption, tags: tag || '#Koneva', video_url: videoUrl || null, likes_count: 1 });
    }
  };

  const addCallLog = (log: Omit<CallLogItem, 'id'>) => {
    setCalls((prev) => [{ id: 'cl' + Date.now(), ...log }, ...prev]);
    if (isLiveBackend && supabase && user) {
      void supabase.from('call_logs').insert({
        caller_id: user.id,
        callee_name: log.name,
        room_id: 'room-' + Date.now(),
        is_video: log.type === 'video',
        direction: log.direction,
        duration_label: log.duration,
      });
    }
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        setUser,
        syncing,
        isLiveBackend,
        statuses,
        chats,
        appointments,
        tasks,
        reels,
        calls,
        markStatusViewed,
        addStatus,
        createChat,
        markChatRead,
        sendTextMessage,
        sendVoiceMessage,
        sendPhotoMessage,
        cycleMessageReaction,
        createAppointment,
        confirmAppointment,
        addTask,
        toggleTask,
        toggleReelLike,
        toggleReelFollow,
        addReelComment,
        publishReel,
        addCallLog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useKoneva(): KonevaStoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useKoneva doit être utilisé dans KonevaProvider');
  return ctx;
}
