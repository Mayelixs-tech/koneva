-- ============================================================================
-- KONEVA — Schéma PostgreSQL complet pour Supabase (Auth, Chat, Agenda, Réels)
-- Exécuter ce script une seule fois dans Supabase > SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILS UTILISATEURS
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Utilisateur Koneva',
  handle text unique,
  avatar_url text,
  availability text not null default 'Disponible',
  expo_push_token text,
  last_seen_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, handle)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    lower(regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9]', '', 'g')) || '_' || substr(new.id::text, 1, 4)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CONVERSATIONS & MEMBRES
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid references public.conversations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text not null default 'member',
  last_read_at timestamptz default now(),
  primary key (conversation_id, user_id)
);

-- 3. RENDEZ-VOUS & TÂCHES (AGENDA)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  day_label text not null,
  time_slot text not null,
  participant_name text,
  status text not null default 'Confirmé' check (status in ('En attente', 'Confirmé', 'Annulé')),
  call_room_id text default gen_random_uuid()::text,
  created_at timestamptz default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  day_label text not null,
  title text not null,
  reminder_time text,
  done boolean not null default false,
  created_at timestamptz default now()
);

-- 4. MESSAGES & RÉACTIONS EMOJI
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  type text not null default 'text' check (type in ('text', 'voice', 'photo', 'appointment')),
  content text,
  media_url text,
  duration_label text,
  appointment_id uuid references public.appointments(id) on delete set null,
  created_at timestamptz default now()
);

create index if not exists idx_messages_conv_created on public.messages (conversation_id, created_at desc);

create table if not exists public.message_reactions (
  message_id uuid references public.messages(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz default now(),
  primary key (message_id, user_id)
);

-- 5. STATUTS ÉPHÉMÈRES 24H
create table if not exists public.statuses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  caption text not null,
  media_url text,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz default now()
);

create index if not exists idx_statuses_expires on public.statuses (expires_at);

-- 6. RÉELS & COMMENTAIRES (TEXTE OU VOCAL)
create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  video_url text,
  caption text not null,
  tags text default '#Koneva',
  likes_count integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.reel_comments (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  text_content text,
  voice_url text,
  created_at timestamptz default now()
);

-- 7. HISTORIQUE DES APPELS AUDIO / VIDÉO
create table if not exists public.call_logs (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid references public.profiles(id) on delete set null,
  callee_name text not null,
  room_id text not null,
  is_video boolean not null default true,
  direction text not null default 'outgoing' check (direction in ('incoming', 'outgoing', 'missed')),
  duration_label text not null default '00:00',
  started_at timestamptz default now()
);

-- 8. SÉCURITÉ ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.statuses enable row level security;
alter table public.appointments enable row level security;
alter table public.tasks enable row level security;
alter table public.reels enable row level security;
alter table public.reel_comments enable row level security;
alter table public.call_logs enable row level security;

-- Politiques de base pour démarrer proprement
create policy "Profils visibles par les utilisateurs connectés" on public.profiles
  for select using (auth.role() = 'authenticated');
create policy "Modifier son propre profil" on public.profiles
  for update using (auth.uid() = id);

create policy "Lire les messages de ses conversations" on public.messages
  for select using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = messages.conversation_id and cm.user_id = auth.uid()
    )
  );
create policy "Envoyer un message dans ses conversations" on public.messages
  for insert with check (auth.uid() = sender_id);

create policy "Voir les statuts actifs (24h)" on public.statuses
  for select using (expires_at > now());
create policy "Publier un statut" on public.statuses
  for insert with check (auth.uid() = user_id);

create policy "Gérer ses rendez-vous" on public.appointments
  for all using (auth.uid() = creator_id);

create policy "Gérer ses tâches" on public.tasks
  for all using (auth.uid() = user_id);

create policy "Voir tous les réels" on public.reels
  for select using (true);
create policy "Publier un réel" on public.reels
  for insert with check (auth.uid() = author_id);

create policy "Voir et publier des commentaires de réels" on public.reel_comments
  for all using (auth.role() = 'authenticated');

create policy "Gérer son historique d'appels" on public.call_logs
  for all using (auth.uid() = caller_id);

create policy "Créer et lire ses conversations" on public.conversations
  for all using (auth.role() = 'authenticated');

create policy "Gérer ses adhésions aux conversations" on public.conversation_members
  for all using (auth.uid() = user_id);

create policy "Gérer ses réactions emoji" on public.message_reactions
  for all using (auth.uid() = user_id);

create policy "Mettre à jour les likes des réels" on public.reels
  for update using (auth.role() = 'authenticated');

-- 9. ACTIVER REALTIME POUR LE CHAT INSTANTANÉ
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.statuses;
alter publication supabase_realtime add table public.appointments;

-- 10. BUCKET SUPABASE STORAGE (repli automatique si Cloudflare R2 n'est pas configuré)
insert into storage.buckets (id, name, public)
values ('koneva-media', 'koneva-media', true)
on conflict (id) do nothing;

create policy "Lecture publique des médias Koneva" on storage.objects
  for select using (bucket_id = 'koneva-media');

create policy "Upload média par les utilisateurs connectés" on storage.objects
  for insert with check (bucket_id = 'koneva-media' and auth.role() = 'authenticated');
