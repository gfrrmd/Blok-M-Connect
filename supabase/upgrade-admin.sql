-- Blok M Connect: upgrade admin, moderasi, Cloudinary, dan story 24 jam
-- Untuk yang SUDAH menjalankan schema.sql versi lama: paste seluruh file ini
-- di Supabase Dashboard > SQL Editor, lalu Run. Aman dijalankan ulang.
-- Pengguna baru tidak perlu file ini, karena isinya sudah termasuk di schema.sql.

create extension if not exists pgcrypto;

-- 1. Role admin dan status akun
alter table public.profiles add column if not exists role text not null default 'member'
  check (role in ('member', 'admin'));
alter table public.profiles add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));
alter table public.profiles add column if not exists avatar_public_id text;
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists favorite_spot_id uuid references public.spots (id) on delete set null;

-- 2. Status moderasi konten dan metadata Cloudinary
alter table public.posts add column if not exists status text not null default 'visible'
  check (status in ('visible', 'hidden', 'removed'));
alter table public.posts add column if not exists media_type text not null default 'image'
  check (media_type in ('image', 'video'));
alter table public.posts add column if not exists cloudinary_public_id text;
alter table public.comments add column if not exists status text not null default 'visible'
  check (status in ('visible', 'hidden', 'removed'));

-- Balasan komentar satu tingkat dan like komentar
alter table public.comments add column if not exists parent_id uuid
  references public.comments (id) on delete cascade;
create index if not exists comments_parent_idx on public.comments (parent_id, created_at);
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index if not exists comment_likes_comment_idx on public.comment_likes (comment_id);
alter table public.comment_likes enable row level security;

create or replace function public.validate_comment_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments parent
    where parent.id = new.parent_id
      and parent.post_id = new.post_id
      and parent.parent_id is null
      and parent.status = 'visible'
  ) then
    raise exception 'Parent komentar tidak valid';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_comment_parent_trigger on public.comments;
create trigger validate_comment_parent_trigger
  before insert or update of parent_id, post_id on public.comments
  for each row execute function public.validate_comment_parent();

-- 3. Fungsi bantu RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_active_user() to anon, authenticated;

-- 4. Laporan dari user
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'profile', 'story')),
  target_id text not null,
  target_label text not null default '',
  reason text not null check (reason in ('Spam', 'Konten tidak pantas', 'Pelecehan', 'Penipuan', 'Lainnya')),
  note text not null default '' check (char_length(note) <= 400),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Log aksi moderasi admin
create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  target_type text not null,
  target_id text not null,
  target_label text not null default '',
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- 6. Story 24 jam. Media di Cloudinary, database hanya menyimpan URL dan public_id.
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  media_url text not null,
  cloudinary_public_id text,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  caption text not null default '' check (char_length(caption) <= 120),
  spot_id uuid references public.spots (id) on delete set null,
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create table if not exists public.story_views (
  story_id uuid not null references public.stories (id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

create table if not exists public.story_likes (
  story_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists moderation_actions_created_idx on public.moderation_actions (created_at desc);
create index if not exists stories_expires_idx on public.stories (expires_at);
create index if not exists stories_user_idx on public.stories (user_id, created_at desc);
create index if not exists posts_status_idx on public.posts (status, created_at desc);
create index if not exists profiles_role_idx on public.profiles (role);

-- 7. Trigger pelindung: user biasa tidak bisa menaikkan role atau mengubah status akun
create or replace function public.protect_profile_role_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() kosong berarti SQL Editor atau service role, itu jalur pemilik untuk menjadikan admin pertama.
  if auth.uid() is not null and (new.role is distinct from old.role or new.status is distinct from old.status) then
    if not public.is_admin() then
      raise exception 'Hanya admin yang bisa mengubah role atau status akun.';
    end if;
    if old.id = auth.uid() and new.role is distinct from old.role then
      raise exception 'Admin tidak bisa mengubah role dirinya sendiri.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role_status_trigger on public.profiles;
create trigger protect_profile_role_status_trigger
  before update on public.profiles
  for each row execute function public.protect_profile_role_status();

-- Trigger pelindung: status moderasi konten hanya diubah admin
create or replace function public.protect_content_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.status is distinct from old.status and not public.is_admin() then
    raise exception 'Hanya admin yang bisa mengubah status moderasi konten.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_post_status_trigger on public.posts;
create trigger protect_post_status_trigger
  before update on public.posts
  for each row execute function public.protect_content_status();

drop trigger if exists protect_comment_status_trigger on public.comments;
create trigger protect_comment_status_trigger
  before update on public.comments
  for each row execute function public.protect_content_status();

drop trigger if exists protect_story_status_trigger on public.stories;
create trigger protect_story_status_trigger
  before update on public.stories
  for each row execute function public.protect_content_status();

-- 8. Row Level Security
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.story_likes enable row level security;

-- Profil: publik membaca, pemilik mengedit miliknya, admin mengedit semua
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "admins update profiles" on public.profiles;
create policy "admins update profiles" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- Postingan: publik hanya melihat yang visible, pemilik dan admin melihat sisanya
drop policy if exists "posts readable by everyone" on public.posts;
create policy "posts readable by everyone" on public.posts
  for select using (status = 'visible' or auth.uid() = author_id or public.is_admin());
drop policy if exists "users create own posts" on public.posts;
create policy "users create own posts" on public.posts
  for insert with check (auth.uid() = author_id and public.is_active_user() and status = 'visible');
drop policy if exists "users update own posts" on public.posts;
create policy "users update own posts" on public.posts
  for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "admins update posts" on public.posts;
create policy "admins update posts" on public.posts
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "users delete own posts" on public.posts;
create policy "users delete own posts" on public.posts
  for delete using (auth.uid() = author_id);
drop policy if exists "admins delete posts" on public.posts;
create policy "admins delete posts" on public.posts
  for delete using (public.is_admin());

-- Komentar: sama seperti postingan, user suspended tidak bisa berkomentar
drop policy if exists "comments readable by everyone" on public.comments;
create policy "comments readable by everyone" on public.comments
  for select using (status = 'visible' or auth.uid() = user_id or public.is_admin());
drop policy if exists "users comment as self" on public.comments;
create policy "users comment as self" on public.comments
  for insert with check (auth.uid() = user_id and public.is_active_user() and status = 'visible');
drop policy if exists "users update own comments" on public.comments;
create policy "users update own comments" on public.comments
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "admins update comments" on public.comments;
create policy "admins update comments" on public.comments
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "users delete own comments" on public.comments;
create policy "users delete own comments" on public.comments
  for delete using (auth.uid() = user_id);
drop policy if exists "admins delete comments" on public.comments;
create policy "admins delete comments" on public.comments
  for delete using (public.is_admin());
drop policy if exists "comment likes readable by everyone" on public.comment_likes;
create policy "comment likes readable by everyone" on public.comment_likes
  for select using (true);
drop policy if exists "users like comments as self" on public.comment_likes;
create policy "users like comments as self" on public.comment_likes
  for insert with check (auth.uid() = user_id and public.is_active_user());
drop policy if exists "users unlike own comment likes" on public.comment_likes;
create policy "users unlike own comment likes" on public.comment_likes
  for delete using (auth.uid() = user_id);

-- Like hanya untuk user aktif
drop policy if exists "users like as self" on public.likes;
create policy "users like as self" on public.likes
  for insert with check (auth.uid() = user_id and public.is_active_user());

-- Spot, event, circle: publik membaca, hanya admin yang mengubah isi komunitas
drop policy if exists "admins insert spots" on public.spots;
create policy "admins insert spots" on public.spots for insert with check (public.is_admin());
drop policy if exists "admins update spots" on public.spots;
create policy "admins update spots" on public.spots for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete spots" on public.spots;
create policy "admins delete spots" on public.spots for delete using (public.is_admin());

drop policy if exists "users create events" on public.events;
drop policy if exists "organizers update events" on public.events;
drop policy if exists "organizers delete events" on public.events;
drop policy if exists "admins insert events" on public.events;
create policy "admins insert events" on public.events for insert with check (public.is_admin());
drop policy if exists "admins update events" on public.events;
create policy "admins update events" on public.events for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete events" on public.events;
create policy "admins delete events" on public.events for delete using (public.is_admin());

drop policy if exists "admins insert circles" on public.circles;
create policy "admins insert circles" on public.circles for insert with check (public.is_admin());
drop policy if exists "admins update circles" on public.circles;
create policy "admins update circles" on public.circles for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete circles" on public.circles;
create policy "admins delete circles" on public.circles for delete using (public.is_admin());

-- Laporan: user login membuat laporan miliknya, hanya admin membaca dan menindaklanjuti
drop policy if exists "users create own reports" on public.reports;
create policy "users create own reports" on public.reports
  for insert with check (auth.uid() = reporter_id);
drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports" on public.reports
  for select using (public.is_admin());
drop policy if exists "admins update reports" on public.reports;
create policy "admins update reports" on public.reports
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete reports" on public.reports;
create policy "admins delete reports" on public.reports
  for delete using (public.is_admin());

-- Log moderasi: hanya admin
drop policy if exists "admins read moderation actions" on public.moderation_actions;
create policy "admins read moderation actions" on public.moderation_actions
  for select using (public.is_admin());
drop policy if exists "admins insert moderation actions" on public.moderation_actions;
create policy "admins insert moderation actions" on public.moderation_actions
  for insert with check (public.is_admin() and auth.uid() = admin_id);

-- Story: publik hanya melihat yang visible dan belum kedaluwarsa
drop policy if exists "stories readable while active" on public.stories;
create policy "stories readable while active" on public.stories
  for select using (
    (status = 'visible' and expires_at > now())
    or auth.uid() = user_id
    or public.is_admin()
  );
drop policy if exists "users create own stories" on public.stories;
create policy "users create own stories" on public.stories
  for insert with check (auth.uid() = user_id and public.is_active_user() and status = 'visible');
drop policy if exists "users update own stories" on public.stories;
create policy "users update own stories" on public.stories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "admins update stories" on public.stories;
create policy "admins update stories" on public.stories
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "users delete own stories" on public.stories;
create policy "users delete own stories" on public.stories
  for delete using (auth.uid() = user_id);
drop policy if exists "admins delete stories" on public.stories;
create policy "admins delete stories" on public.stories
  for delete using (public.is_admin());

drop policy if exists "users read own story views" on public.story_views;
create policy "users read own story views" on public.story_views
  for select using (auth.uid() = viewer_id or public.is_admin());
drop policy if exists "users record own story views" on public.story_views;
create policy "users record own story views" on public.story_views
  for insert with check (auth.uid() = viewer_id);
drop policy if exists "users update own story views" on public.story_views;
create policy "users update own story views" on public.story_views
  for update using (auth.uid() = viewer_id) with check (auth.uid() = viewer_id);

drop policy if exists "story likes readable by everyone" on public.story_likes;
create policy "story likes readable by everyone" on public.story_likes
  for select using (true);
drop policy if exists "users like stories as self" on public.story_likes;
create policy "users like stories as self" on public.story_likes
  for insert with check (auth.uid() = user_id and public.is_active_user());
drop policy if exists "users unlike own stories" on public.story_likes;
create policy "users unlike own stories" on public.story_likes
  for delete using (auth.uid() = user_id);

-- Admin boleh menghapus media lama di bucket Supabase bila masih ada
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects
  for delete using (bucket_id in ('avatars', 'post-media') and public.is_admin());

-- Selesai. Jadikan dirimu admin dengan satu perintah ini (ganti username-nya):
-- update public.profiles set role = 'admin' where username = 'username_kamu';

-- Seed tambahan: Blok M Plaza sebagai spot resmi.
insert into public.spots (slug, name, area, description, hours, image_url, image_alt, tags, maps_url) values
  ('blok-m-plaza', 'Blok M Plaza', 'Jl. Bulungan', 'Mal klasik di jantung Blok M, seberang terminal. Titik janjian yang gampang, sekalian kuliner dan belanja kebutuhan harian.', 'Ikuti jam operasional mal', 'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7b5?w=1080&q=80&auto=format&fit=crop', 'Interior pusat perbelanjaan dengan etalase toko', array['Belanja','Kuliner','Titik temu'], 'https://www.google.com/maps/search/?api=1&query=Blok+M+Plaza+Jakarta')
on conflict (slug) do update set
  name = excluded.name, area = excluded.area, description = excluded.description,
  hours = excluded.hours, image_url = excluded.image_url, image_alt = excluded.image_alt,
  tags = excluded.tags, maps_url = excluded.maps_url;

-- Rasio crop postingan (1:1, 3:4, 4:3, 16:9)
alter table public.posts add column if not exists aspect_ratio double precision;

-- Musik iTunes (preview) untuk postingan dan story
alter table public.posts add column if not exists music_track_id bigint;
alter table public.posts add column if not exists music_title text;
alter table public.posts add column if not exists music_artist text;
alter table public.posts add column if not exists music_album text;
alter table public.posts add column if not exists music_artwork_url text;
alter table public.posts add column if not exists music_preview_url text;
alter table public.posts add column if not exists music_duration_ms integer;
alter table public.posts add column if not exists music_explicit boolean not null default false;
alter table public.stories add column if not exists music_track_id bigint;
alter table public.stories add column if not exists music_title text;
alter table public.stories add column if not exists music_artist text;
alter table public.stories add column if not exists music_album text;
alter table public.stories add column if not exists music_artwork_url text;
alter table public.stories add column if not exists music_preview_url text;
alter table public.stories add column if not exists music_duration_ms integer;
alter table public.stories add column if not exists music_explicit boolean not null default false;

-- Video: durasi tervalidasi di browser dan framing hasil geser/zoom.
alter table public.posts add column if not exists video_duration_seconds double precision check (video_duration_seconds is null or (video_duration_seconds > 0 and video_duration_seconds <= 60.25));
alter table public.posts add column if not exists video_focus_x double precision check (video_focus_x is null or (video_focus_x >= 0 and video_focus_x <= 100));
alter table public.posts add column if not exists video_focus_y double precision check (video_focus_y is null or (video_focus_y >= 0 and video_focus_y <= 100));
alter table public.posts add column if not exists video_zoom double precision check (video_zoom is null or (video_zoom >= 1 and video_zoom <= 3));
alter table public.stories add column if not exists video_duration_seconds double precision check (video_duration_seconds is null or (video_duration_seconds > 0 and video_duration_seconds <= 15.25));
alter table public.stories add column if not exists video_focus_x double precision check (video_focus_x is null or (video_focus_x >= 0 and video_focus_x <= 100));
alter table public.stories add column if not exists video_focus_y double precision check (video_focus_y is null or (video_focus_y >= 0 and video_focus_y <= 100));
alter table public.stories add column if not exists video_zoom double precision check (video_zoom is null or (video_zoom >= 1 and video_zoom <= 3));

-- Caption postingan dan story opsional: boleh kosong atau satu karakter.
alter table public.posts drop constraint if exists posts_caption_check;
alter table public.posts drop constraint if exists posts_caption_length_check;
alter table public.posts alter column caption set default '';
alter table public.posts add constraint posts_caption_length_check check (char_length(caption) <= 500);
alter table public.stories drop constraint if exists stories_caption_check;
alter table public.stories drop constraint if exists stories_caption_length_check;
alter table public.stories alter column caption set default '';
alter table public.stories add constraint stories_caption_length_check check (char_length(caption) <= 120);

-- Trimmer video: file sumber boleh lebih panjang, segmen terpilih dibatasi.
alter table public.posts add column if not exists video_trim_start_seconds double precision check (video_trim_start_seconds is null or video_trim_start_seconds >= 0);
alter table public.posts add column if not exists video_trim_end_seconds double precision check (video_trim_end_seconds is null or video_trim_end_seconds > 0);
alter table public.stories add column if not exists video_trim_start_seconds double precision check (video_trim_start_seconds is null or video_trim_start_seconds >= 0);
alter table public.stories add column if not exists video_trim_end_seconds double precision check (video_trim_end_seconds is null or video_trim_end_seconds > 0);
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_video_trim_segment_check') then
    alter table public.posts add constraint posts_video_trim_segment_check check (
      (video_trim_start_seconds is null and video_trim_end_seconds is null)
      or (video_trim_start_seconds is not null and video_trim_end_seconds is not null
        and video_trim_end_seconds > video_trim_start_seconds
        and video_trim_end_seconds - video_trim_start_seconds <= 60.25)
    );
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stories_video_trim_segment_check') then
    alter table public.stories add constraint stories_video_trim_segment_check check (
      (video_trim_start_seconds is null and video_trim_end_seconds is null)
      or (video_trim_start_seconds is not null and video_trim_end_seconds is not null
        and video_trim_end_seconds > video_trim_start_seconds
        and video_trim_end_seconds - video_trim_start_seconds <= 15.25)
    );
  end if;
end $$;
