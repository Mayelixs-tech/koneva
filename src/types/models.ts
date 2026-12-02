export type TabKey = 'messages' | 'agenda' | 'reels' | 'calls';

export interface AuthUser {
  id: string;
  name: string;
  contact: string;
  availability: 'Disponible' | 'En réunion' | 'Occupé';
  notifications: boolean;
}

export interface StatusItem {
  id: string;
  name: string;
  initials: string;
  time: string;
  text: string;
  viewed: boolean;
}

export interface ChatMessage {
  id: string;
  from: 'me' | 'them';
  type: 'text' | 'voice' | 'photo' | 'appointment';
  text?: string;
  duration?: string;
  audioUri?: string;
  photoUri?: string;
  caption?: string;
  title?: string;
  day?: string;
  timeSlot?: string;
  status?: 'Confirmé' | 'En attente';
  reaction?: string;
  time: string;
}

export interface ChatThread {
  id: string;
  name: string;
  initials: string;
  isGroup: boolean;
  online: boolean;
  unread: number;
  time: string;
  messages: ChatMessage[];
}

export interface AppointmentItem {
  id: string;
  day: string;
  timeSlot: string;
  title: string;
  withName: string;
  initials: string;
  status: 'Confirmé' | 'En attente';
}

export interface TaskItem {
  id: string;
  day: string;
  title: string;
  time: string;
  done: boolean;
}

export interface ReelComment {
  id: string;
  user: string;
  text: string;
}

export interface ReelItem {
  id: string;
  author: string;
  following: boolean;
  tag: string;
  caption: string;
  likes: number;
  liked: boolean;
  bgColor: string;
  videoUrl?: string;
  badge: string;
  comments: ReelComment[];
}

export interface CallLogItem {
  id: string;
  name: string;
  initials: string;
  type: 'audio' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  time: string;
  duration: string;
}

export interface ActiveCallSession {
  contactName: string;
  initials: string;
  isVideo: boolean;
  returnTo: 'main' | 'chat';
}
