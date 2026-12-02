import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppointmentItem, AuthUser, CallLogItem, ChatMessage, ChatThread, ReelItem, StatusItem, TaskItem,
} from '../types/models';
import { APPWRITE_CONFIG, appwriteClient, databases, ID, isAppwriteConfigured, Query } from '../lib/appwrite';
import { loadCache, saveCache } from '../lib/localCache';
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
    title: string; day: string; timeSlot: string; withName: string; initials: string; chatId?: string;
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
  { id: 's1', name: 'Sarah K.', initials: 'SK', time: 'Il y a 10 min', text: 'Koneva tourne maintenant avec Appwrite + cache local !', viewed: false },
  { id: 's2', name: 'Marc L.', initials: 'ML', time: 'Il y a 40 min', text: 'Réunion produit confirmée à 14h30 sur Koneva.', viewed: false },
];

const INITIAL_CHATS: ChatThread[] = [
  {
    id: 'c1',
    name: 'Sarah Kalala',
    initials: 'SK',
    isGroup: false,
    online: true,
    unread: 1,
    time: '09:38',
    messages: [
      { id: 'm1', from: 'them', type: 'text', text: 'Bienvenue sur Koneva ! Tes messages sont sauvegardés localement et prêts pour Appwrite Cloud.', time: '09:34', reaction: '🔥' },
      { id: 'm4', from: 'them', type: 'appointment', title: 'Point design & MVP Koneva', day: 'MER 26', timeSlot: '14:30 - 15:15', status: 'Confirmé', time: '09:38' },
    ],
  },
  {
    id: 'c2',
    name: 'Équipe Produit',
    initials: 'EP',
    isGroup: true,
    online: true,
    unread: 0,
    time: 'Hier',
    messages: [{ id: 'm41', from: 'them', type: 'text', text: 'Appwrite Cloud + cache local validés pour Koneva.', time: 'Hier', reaction: '👍' }],
  },
];

const INITIAL_APPOINTMENTS: AppointmentItem[] = [
  { id: 'a1', day: 'MER 26', timeSlot: '14:30 - 15:15', title: 'Point design & MVP Koneva', withName: 'Sarah Kalala', initials: 'SK', status: 'Confirmé' },
];

const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', day: 'MER 26', title: 'Créer le projet Appwrite Cloud', time: '12:00', done: false },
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
    bgColor: '#0A1020',
    badge: 'Création · 0:24',
    comments: [{ id: 'rc1', user: 'Sarah K.', text: 'Super fluide en Bleu Royal !' }],
  },
];

const INITIAL_CALLS: CallLogItem[] = [
  { id: 'cl1', name: 'Sarah Kalala', initials: 'SK', type: 'video', direction: 'incoming', time: "Aujourd'hui, 08:40", duration: '12:45' },
];

const DB_ID = APPWRITE_CONFIG.databaseId;
const COL = APPWRITE_CONFIG.collections;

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
  const [cacheLoaded, setCacheLoaded] = useState(false);

  const [statuses, setStatuses] = useState<StatusItem[]>(INITIAL_STATUSES);
  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  const [appointments, setAppointments] = useState<AppointmentItem[]>(INITIAL_APPOINTMENTS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [reels, setReels] = useState<ReelItem[]>(INITIAL_REELS);
  const [calls, setCalls] = useState<CallLogItem[]>(INITIAL_CALLS);

  const isLiveBackend = Boolean(isAppwriteConfigured && user && user.id !== 'local-user');

  // 1. Instant Offline-First Hydration from Local Phone Cache (like WhatsApp)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [cSt, cCh, cAp, cTk, cRl, cCl] = await Promise.all([
        loadCache('statuses', INITIAL_STATUSES),
        loadCache('chats', INITIAL_CHATS),
        loadCache('appointments', INITIAL_APPOINTMENTS),
        loadCache('tasks', INITIAL_TASKS),
        loadCache('reels', INITIAL_REELS),
        loadCache('calls', INITIAL_CALLS),
      ]);
      if (!mounted) return;
      setStatuses(cSt);
      setChats(cCh);
      setAppointments(cAp);
      setTasks(cTk);
      setReels(cRl);
      setCalls(cCl);
      setCacheLoaded(true);
    })();
    return () => { mounted = false; };
  }, []);

  // 2. Persist every state change automatically to local phone storage
  useEffect(() => { if (cacheLoaded) void saveCache('statuses', statuses); }, [statuses, cacheLoaded]);
  useEffect(() => { if (cacheLoaded) void saveCache('chats', chats); }, [chats, cacheLoaded]);
  useEffect(() => { if (cacheLoaded) void saveCache('appointments', appointments); }, [appointments, cacheLoaded]);
  useEffect(() => { if (cacheLoaded) void saveCache('tasks', tasks); }, [tasks, cacheLoaded]);
  useEffect(() => { if (cacheLoaded) void saveCache('reels', reels); }, [reels, cacheLoaded]);
  useEffect(() => { if (cacheLoaded) void saveCache('calls', calls); }, [calls, cacheLoaded]);

  useEffect(() => {
    if (user && user.notifications) void registerForPushNotifications(user.id);
  }, [user?.id, user?.notifications]);

  // 3. Appwrite Cloud Sync + Realtime WebSocket Subscription
  useEffect(() => {
    if (!isLiveBackend || !user) return;
    let active = true;

    const syncFromCloud = async () => {
      setSyncing(true);
      try {
        const [stRes, apRes, tkRes, rlRes] = await Promise.allSettled([
          databases.listDocuments(DB_ID, COL.statuses, [Query.orderDesc('$createdAt'), Query.limit(25)]),
          databases.listDocuments(DB_ID, COL.appointments, [Query.orderDesc('$createdAt'), Query.limit(30)]),
          databases.listDocuments(DB_ID, COL.tasks, [Query.equal('userId', user.id), Query.orderDesc('$createdAt')]),
          databases.listDocuments(DB_ID, COL.reels, [Query.orderDesc('$createdAt'), Query.limit(20)]),
        ]);
        if (!active) return;

        if (stRes.status === 'fulfilled' && stRes.value.documents.length > 0) {
          setStatuses(
            stRes.value.documents.map((d) => ({
              id: d.$id,
              name: String(d.authorName || 'Contact'),
              initials: String(d.authorName || 'KN').slice(0, 2).toUpperCase(),
              time: formatHour(d.$createdAt),
              text: String(d.caption || ''),
              viewed: false,
            }))
          );
        }

        if (apRes.status === 'fulfilled' && apRes.value.documents.length > 0) {
          setAppointments(
            apRes.value.documents.map((d) => {
              const w = String(d.withName || 'Contact');
              return {
                id: d.$id,
                day: String(d.dayLabel || 'MER 26'),
                timeSlot: String(d.timeSlot || '15:00 - 15:45'),
                title: String(d.title || 'Rendez-vous'),
                withName: w,
                initials: w.slice(0, 2).toUpperCase(),
                status: d.status === 'En attente' ? 'En attente' : 'Confirmé',
              };
            })
          );
        }

        if (tkRes.status === 'fulfilled' && tkRes.value.documents.length > 0) {
          setTasks(
            tkRes.value.documents.map((d) => ({
              id: d.$id,
              day: String(d.dayLabel || 'MER 26'),
              title: String(d.title || ''),
              time: String(d.reminderTime || '12:00'),
              done: Boolean(d.done),
            }))
          );
        }

        if (rlRes.status === 'fulfilled' && rlRes.value.documents.length > 0) {
          setReels(
            rlRes.value.documents.map((d) => ({
              id: d.$id,
              author: String(d.authorHandle || '@koneva'),
              following: false,
              tag: String(d.tags || '#Koneva'),
              caption: String(d.caption || ''),
              likes: Number(d.likesCount || 0),
              liked: false,
              bgColor: '#0A1020',
              videoUrl: d.videoUrl ? String(d.videoUrl) : undefined,
              badge: 'Réel Koneva',
              comments: [],
            }))
          );
        }
      } finally {
        if (active) setSyncing(false);
      }
    };

    void syncFromCloud();

    // Appwrite Realtime subscription on messages & statuses
    const unsubscribe = appwriteClient.subscribe(
      [
        `databases.${DB_ID}.collections.${COL.messages}.documents`,
        `databases.${DB_ID}.collections.${COL.statuses}.documents`,
      ],
      (res) => {
        if (!res.events.some((e) => e.endsWith('.create'))) return;
        const doc = res.payload as Record<string, unknown>;
        if (!doc || doc.senderId === user.id) return;

        if (doc.chatId) {
          const incoming: ChatMessage = {
            id: String(doc.$id || Date.now()),
            from: 'them',
            type: (doc.type as ChatMessage['type']) || 'text',
            text: doc.content ? String(doc.content) : undefined,
            duration: doc.durationLabel ? String(doc.durationLabel) : undefined,
            audioUri: doc.mediaUrl ? String(doc.mediaUrl) : undefined,
            time: formatHour(String(doc.$createdAt || '')),
          };
          if (user.notifications) {
            void notifyIncomingMessage(String(doc.senderName || 'Koneva'), incoming.text || 'Nouveau média reçu');
          }
          setChats((prev) =>
            prev.map((c) =>
              c.id === String(doc.chatId)
                ? { ...c, unread: c.unread + 1, time: incoming.time, messages: [...c.messages, incoming] }
                : c
            )
          );
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isLiveBackend, user?.id]);

  // ---------- ACTIONS (Optimistic Local Cache + Appwrite Cloud) ----------
  const markStatusViewed = (id: string) =>
    setStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, viewed: true } : s)));

  const addStatus = (text: string) => {
    const name = user?.name || 'Moi';
    setStatuses((prev) => [
      { id: 's' + Date.now(), name, initials: name.slice(0, 2).toUpperCase(), time: "À l'instant", text, viewed: false },
      ...prev,
    ]);
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.statuses, ID.unique(), {
        userId: user.id,
        authorName: name,
        caption: text,
      }).catch(() => {});
    }
  };

  const createChat = (name: string, isGroup: boolean) => {
    const id = 'c' + Date.now();
    setChats((prev) => [
      {
        id,
        name,
        initials: name.slice(0, 2).toUpperCase(),
        isGroup,
        online: true,
        unread: 0,
        time: "À l'instant",
        messages: [{ id: 'm' + Date.now(), from: 'them', type: 'text', text: `Discussion démarrée avec ${name}.`, time: "À l'instant" }],
      },
      ...prev,
    ]);
    return id;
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
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.messages, ID.unique(), {
        chatId,
        senderId: user.id,
        senderName: user.name,
        type: 'text',
        content: text,
      }).catch(() => {});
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
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.messages, ID.unique(), {
        chatId,
        senderId: user.id,
        senderName: user.name,
        type: 'voice',
        durationLabel: duration,
        mediaUrl: audioUri || '',
      }).catch(() => {});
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
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.messages, ID.unique(), {
        chatId,
        senderId: user.id,
        senderName: user.name,
        type: 'photo',
        content: caption,
        mediaUrl: photoUri || '',
      }).catch(() => {});
    }
  };

  const cycleMessageReaction = (chatId: string, msgId: string) => {
    const emojis = ['❤️', '👍', '🔥', '😂', ''];
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, reaction: emojis[(emojis.indexOf(m.reaction || '') + 1) % emojis.length] } : m
              ),
            }
          : c
      )
    );
  };

  const createAppointment: KonevaStoreValue['createAppointment'] = ({ title, day, timeSlot, withName, initials, chatId }) => {
    setAppointments((prev) => [{ id: 'a' + Date.now(), day, timeSlot, title, withName, initials, status: 'Confirmé' }, ...prev]);
    if (chatId) {
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, time: "À l'instant", messages: [...c.messages, { id: 'ap' + Date.now(), from: 'me', type: 'appointment', title, day, timeSlot, status: 'Confirmé', time: "À l'instant" }] }
            : c
        )
      );
    }
    if (user?.notifications) void scheduleAppointmentReminder(title, day, timeSlot, 10);
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.appointments, ID.unique(), {
        creatorId: user.id,
        title,
        dayLabel: day,
        timeSlot,
        withName,
        status: 'Confirmé',
      }).catch(() => {});
    }
  };

  const confirmAppointment = (id: string) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'Confirmé' } : a)));
    if (isLiveBackend && !id.startsWith('a')) {
      void databases.updateDocument(DB_ID, COL.appointments, id, { status: 'Confirmé' }).catch(() => {});
    }
  };

  const addTask = (day: string, title: string, time: string) => {
    setTasks((prev) => [{ id: 't' + Date.now(), day, title, time, done: false }, ...prev]);
    if (user?.notifications) void scheduleAppointmentReminder(title, day, time, 10);
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.tasks, ID.unique(), {
        userId: user.id,
        dayLabel: day,
        title,
        reminderTime: time,
        done: false,
      }).catch(() => {});
    }
  };

  const toggleTask = (id: string) => {
    let nextDone = false;
    setTasks((prev) => prev.map((t) => {
      if (t.id !== id) return t;
      nextDone = !t.done;
      return { ...t, done: nextDone };
    }));
    if (isLiveBackend && !id.startsWith('t')) {
      void databases.updateDocument(DB_ID, COL.tasks, id, { done: nextDone }).catch(() => {});
    }
  };

  const toggleReelLike = (id: string) => {
    let nextLikes = 0;
    setReels((prev) => prev.map((r) => {
      if (r.id !== id) return r;
      nextLikes = r.likes + (r.liked ? -1 : 1);
      return { ...r, liked: !r.liked, likes: nextLikes };
    }));
    if (isLiveBackend && !id.startsWith('r')) {
      void databases.updateDocument(DB_ID, COL.reels, id, { likesCount: nextLikes }).catch(() => {});
    }
  };

  const toggleReelFollow = (id: string) =>
    setReels((prev) => prev.map((r) => (r.id === id ? { ...r, following: !r.following } : r)));

  const addReelComment = (reelId: string, text: string) => {
    const author = user?.name || 'Moi';
    setReels((prev) => prev.map((r) => (r.id === reelId ? { ...r, comments: [...r.comments, { id: 'rc' + Date.now(), user: author, text }] } : r)));
  };

  const publishReel = (caption: string, tag: string, videoUrl?: string, durationSec = 15) => {
    const handle = '@' + (user?.name || 'koneva').toLowerCase().replace(/[^a-z0-9]/g, '');
    const durLabel = `0:${String(Math.min(59, Math.max(1, durationSec))).padStart(2, '0')}`;
    setReels((prev) => [
      { id: 'r' + Date.now(), author: handle, following: true, tag: tag || '#Koneva', caption, likes: 1, liked: true, bgColor: '#0A1020', videoUrl, badge: `Nouveau · ${durLabel}`, comments: [] },
      ...prev,
    ]);
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.reels, ID.unique(), {
        authorId: user.id,
        authorHandle: handle,
        caption,
        tags: tag || '#Koneva',
        videoUrl: videoUrl || '',
        likesCount: 1,
      }).catch(() => {});
    }
  };

  const addCallLog = (log: Omit<CallLogItem, 'id'>) => {
    setCalls((prev) => [{ id: 'cl' + Date.now(), ...log }, ...prev]);
    if (isLiveBackend && user) {
      void databases.createDocument(DB_ID, COL.calls, ID.unique(), {
        callerId: user.id,
        calleeName: log.name,
        isVideo: log.type === 'video',
        direction: log.direction,
        durationLabel: log.duration,
      }).catch(() => {});
    }
  };

  return (
    <StoreContext.Provider
      value={{
        user, setUser, syncing, isLiveBackend,
        statuses, chats, appointments, tasks, reels, calls,
        markStatusViewed, addStatus, createChat, markChatRead,
        sendTextMessage, sendVoiceMessage, sendPhotoMessage, cycleMessageReaction,
        createAppointment, confirmAppointment, addTask, toggleTask,
        toggleReelLike, toggleReelFollow, addReelComment, publishReel, addCallLog,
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
