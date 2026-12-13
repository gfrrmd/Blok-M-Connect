-- Blok M Connect: schema Supabase
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor.
-- Aman dijalankan ulang untuk tabel dan seed spot (memakai if not exists / on conflict).

create extension if not exists pgcrypto;

-- Profil publik, satu baris per user auth
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{3,24}$'),
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  badge text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  area text not null default '',
  description text not null default '',
  hours text not null default '',
  image_url text,
  image_alt text,
  tags text[] not null default '{}',
  maps_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  spot_id uuid references public.spots (id) on delete set null,
  category text not null check (category in ('Kuliner', 'Kopi', 'Thrift', 'Konser', 'Foto', 'Nongkrong')),
  caption text not null default '' check (char_length(caption) <= 500),
  image_url text,
  image_alt text not null default 'Foto postingan Blok M Connect',
  aspect_ratio double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);

alter table public.comments add column if not exists parent_id uuid
  references public.comments (id) on delete cascade;

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.saves (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid references public.profiles (id) on delete set null,
  spot_id uuid references public.spots (id) on delete set null,
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  image_url text,
  image_alt text,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('like', 'comment', 'follow', 'event')),
  post_id uuid references public.posts (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_spot_idx on public.posts (spot_id);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id, created_at);
create index if not exists comment_likes_comment_idx on public.comment_likes (comment_id);
create index if not exists likes_post_idx on public.likes (post_id);
create index if not exists follows_following_idx on public.follows (following_id);
create index if not exists events_starts_at_idx on public.events (starts_at);
create index if not exists notifications_user_idx on public.notifications (user_id, is_read, created_at desc);

-- Profil otomatis saat user baru signup (magic link atau Google)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := lower(regexp_replace(split_part(coalesce(new.email, 'anakm'), '@', 1), '[^a-z0-9._]', '', 'g'));
  if char_length(base_username) < 3 then
    base_username := 'anakm';
  end if;
  final_username := left(base_username, 18);
  while exists (select 1 from public.profiles where username = final_username) loop
    final_username := left(base_username, 14) || '_' || substr(md5(random()::text), 1, 5);
  end loop;
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', final_username),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Notifikasi otomatis untuk like, komentar, dan follow
create or replace function public.notify_post_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select author_id into owner_id from public.posts where id = new.post_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, post_id, body)
    values (owner_id, new.user_id, tg_argv[0], new.post_id, tg_argv[1]);
  end if;
  return new;
end;
$$;

drop trigger if exists notify_on_like on public.likes;
create trigger notify_on_like
  after insert on public.likes
  for each row execute function public.notify_post_owner('like', 'menyukai postinganmu');

drop trigger if exists notify_on_comment on public.comments;
create trigger notify_on_comment
  after insert on public.comments
  for each row execute function public.notify_post_owner('comment', 'mengomentari postinganmu');

-- Balasan komentar: pemilik komentar induk juga dapat notifikasi.
-- Tidak dobel bila pemilik postingan = pemilik komentar induk
-- (dia sudah dapat "mengomentari postinganmu"), dan tidak untuk diri sendiri.
create or replace function public.notify_comment_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent_owner_id uuid;
  post_owner_id uuid;
begin
  if new.parent_id is null then
    return new;
  end if;
  select user_id into parent_owner_id from public.comments where id = new.parent_id;
  select author_id into post_owner_id from public.posts where id = new.post_id;
  if parent_owner_id is not null
     and parent_owner_id <> new.user_id
     and parent_owner_id is distinct from post_owner_id then
    insert into public.notifications (user_id, actor_id, kind, post_id, body)
    values (parent_owner_id, new.user_id, 'comment', new.post_id, 'membalas komentarmu');
  end if;
  return new;
end;
$$;

drop trigger if exists notify_on_comment_reply on public.comments;
create trigger notify_on_comment_reply
  after insert on public.comments
  for each row execute function public.notify_comment_reply();

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, actor_id, kind, body)
  values (new.following_id, new.follower_id, 'follow', 'mulai mengikuti kamu');
  return new;
end;
$$;

drop trigger if exists notify_on_follow_trigger on public.follows;
create trigger notify_on_follow_trigger
  after insert on public.follows
  for each row execute function public.notify_on_follow();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.spots enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.notifications enable row level security;

-- Baca publik untuk konten komunitas
drop policy if exists "profiles readable by everyone" on public.profiles;
create policy "profiles readable by everyone" on public.profiles for select using (true);
drop policy if exists "spots readable by everyone" on public.spots;
create policy "spots readable by everyone" on public.spots for select using (true);
drop policy if exists "posts readable by everyone" on public.posts;
create policy "posts readable by everyone" on public.posts for select using (true);
drop policy if exists "likes readable by everyone" on public.likes;
create policy "likes readable by everyone" on public.likes for select using (true);
drop policy if exists "comments readable by everyone" on public.comments;
create policy "comments readable by everyone" on public.comments for select using (true);
drop policy if exists "comment likes readable by everyone" on public.comment_likes;
create policy "comment likes readable by everyone" on public.comment_likes for select using (true);
drop policy if exists "follows readable by everyone" on public.follows;
create policy "follows readable by everyone" on public.follows for select using (true);
drop policy if exists "events readable by everyone" on public.events;
create policy "events readable by everyone" on public.events for select using (true);
drop policy if exists "rsvps readable by everyone" on public.event_rsvps;
create policy "rsvps readable by everyone" on public.event_rsvps for select using (true);

-- User hanya mengubah miliknya sendiri
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "users create own posts" on public.posts;
create policy "users create own posts" on public.posts for insert with check (auth.uid() = author_id);
drop policy if exists "users update own posts" on public.posts;
create policy "users update own posts" on public.posts for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "users delete own posts" on public.posts;
create policy "users delete own posts" on public.posts for delete using (auth.uid() = author_id);

drop policy if exists "users like as self" on public.likes;
create policy "users like as self" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "users unlike own" on public.likes;
create policy "users unlike own" on public.likes for delete using (auth.uid() = user_id);

drop policy if exists "users comment as self" on public.comments;
create policy "users comment as self" on public.comments for insert with check (auth.uid() = user_id);
drop policy if exists "users delete own comments" on public.comments;
create policy "users delete own comments" on public.comments for delete using (auth.uid() = user_id);
drop policy if exists "users like comments as self" on public.comment_likes;
create policy "users like comments as self" on public.comment_likes for insert with check (auth.uid() = user_id);
drop policy if exists "users unlike own comment likes" on public.comment_likes;
create policy "users unlike own comment likes" on public.comment_likes for delete using (auth.uid() = user_id);

drop policy if exists "users read own saves" on public.saves;
create policy "users read own saves" on public.saves for select using (auth.uid() = user_id);
drop policy if exists "users save as self" on public.saves;
create policy "users save as self" on public.saves for insert with check (auth.uid() = user_id);
drop policy if exists "users unsave own" on public.saves;
create policy "users unsave own" on public.saves for delete using (auth.uid() = user_id);

drop policy if exists "users follow as self" on public.follows;
create policy "users follow as self" on public.follows for insert with check (auth.uid() = follower_id);
drop policy if exists "users unfollow own" on public.follows;
create policy "users unfollow own" on public.follows for delete using (auth.uid() = follower_id);

drop policy if exists "users create events" on public.events;
create policy "users create events" on public.events for insert with check (auth.uid() = organizer_id);
drop policy if exists "organizers update events" on public.events;
create policy "organizers update events" on public.events for update using (auth.uid() = organizer_id) with check (auth.uid() = organizer_id);
drop policy if exists "organizers delete events" on public.events;
create policy "organizers delete events" on public.events for delete using (auth.uid() = organizer_id);

drop policy if exists "users rsvp as self" on public.event_rsvps;
create policy "users rsvp as self" on public.event_rsvps for insert with check (auth.uid() = user_id);
drop policy if exists "users cancel own rsvp" on public.event_rsvps;
create policy "users cancel own rsvp" on public.event_rsvps for delete using (auth.uid() = user_id);

drop policy if exists "users read own notifications" on public.notifications;
create policy "users read own notifications" on public.notifications for select using (auth.uid() = user_id);
drop policy if exists "users update own notifications" on public.notifications;
create policy "users update own notifications" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage bucket untuk avatar dan foto postingan (publik dibaca, user menulis di foldernya sendiri)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('post-media', 'post-media', true)
on conflict (id) do update set public = true;

drop policy if exists "avatar images readable by everyone" on storage.objects;
create policy "avatar images readable by everyone" on storage.objects
  for select using (bucket_id = 'avatars');
drop policy if exists "post media readable by everyone" on storage.objects;
create policy "post media readable by everyone" on storage.objects
  for select using (bucket_id = 'post-media');
drop policy if exists "users upload own avatar" on storage.objects;
create policy "users upload own avatar" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "users upload own post media" on storage.objects;
create policy "users upload own post media" on storage.objects
  for insert with check (bucket_id = 'post-media' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "users update own media" on storage.objects;
create policy "users update own media" on storage.objects
  for update using (bucket_id in ('avatars', 'post-media') and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "users delete own media" on storage.objects;
create policy "users delete own media" on storage.objects
  for delete using (bucket_id in ('avatars', 'post-media') and auth.uid()::text = (storage.foldername(name))[1]);

-- Seed spot asli Blok M
insert into public.spots (slug, name, area, description, hours, image_url, image_alt, tags, maps_url) values
  ('m-bloc-space', 'M Bloc Space', 'Jl. Panglima Polim No. 37, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Ruang kreatif di bekas kompleks Peruri: konser dan pertunjukan musik, pameran, toko produk lokal, kafe, dan museum mini Peruri dalam satu kawasan.', 'Senin–Kamis 07.00–23.00, Jumat–Minggu 07.00–24.00', '/spots/m-bloc-space.jpg', 'Pintu masuk M Bloc Space dengan papan nama m bloc merah di atapnya', array['Konser','Pameran','Toko lokal'], 'https://www.google.com/maps/search/?api=1&query=M+Bloc+Space+Jakarta'),
  ('taman-literasi', 'Taman Literasi Martha Christina Tiahahu', 'Jl. Sisingamangaraja, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Taman kota di samping Stasiun MRT Blok M BCA dengan perpustakaan dan ruang baca. Enak buat baca, nugas, atau janjian sebelum jalan keliling Blok M.', 'Taman buka 24 jam; perpustakaan setiap hari 08.00–21.00', '/spots/taman-literasi.jpg', 'Kolam refleksi Taman Literasi Martha Christina Tiahahu pada malam hari, Stasiun MRT Blok M BCA di latar belakang', array['Baca','Kerja santai','MRT'], 'https://www.google.com/maps/search/?api=1&query=Taman+Literasi+Martha+Christina+Tiahahu'),
  ('pasaraya-blok-m', 'Pasaraya Blok M', 'Jl. Iskandarsyah II No. 2, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Pusat belanja legendaris Blok M yang hidup lagi lewat kuliner viral, bazar, dan acara komunitas di gedungnya.', 'Setiap hari 10.00–22.00', '/spots/pasaraya-blok-m.jpg', 'Gedung Pasaraya Blok M dilihat dari arah terminal, pintu masuk Mal Blok M di depannya', array['Kuliner','Belanja','Event'], 'https://www.google.com/maps/search/?api=1&query=Pasaraya+Blok+M'),
  ('melawai-little-tokyo', 'Melawai / Little Tokyo', 'Kawasan Jl. Melawai VI, VII, IX, dan Melawai Raya, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Kawasan restoran Jepang, izakaya, bar kecil, dan supermarket Jepang di gang-gang Melawai. Paling terasa hidupnya sore sampai malam.', 'Restoran umumnya 11.30–22.00; izakaya dan bar buka sore sampai tengah malam', '/spots/melawai-little-tokyo.jpg', 'Lampion bertuliskan Little Tokyo di atas jalan kawasan Melawai pada malam hari', array['Kuliner malam','Restoran Jepang','Jalan kaki'], 'https://www.google.com/maps/search/?api=1&query=Little+Tokyo+Melawai+Jakarta'),
  ('blok-m-square', 'Blok M Square', 'Jl. Melawai V, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Pusat perbelanjaan di depan Terminal Blok M, terkenal dengan lapak buku bekas dan barang hobi di basement, plus fashion, kuliner, dan bioskop.', 'Setiap hari 10.00–22.00', '/spots/blok-m-square.jpg', 'Lapak buku bekas di basement Blok M Square', array['Buku bekas','Kaset','Hobi'], 'https://www.google.com/maps/search/?api=1&query=Blok+M+Square'),
  ('blok-m-plaza', 'Blok M Plaza', 'Jl. Bulungan No. 76, Kramat Pela, Kebayoran Baru, Jakarta Selatan 12130', 'Mal klasik di jantung Blok M yang terhubung ke Stasiun MRT Blok M BCA. Titik janjian yang gampang, sekalian belanja dan kulineran.', 'Setiap hari 10.00–22.00', '/spots/blok-m-plaza.jpg', 'Atrium Blok M Plaza dengan ramp melingkar antarlantai', array['Belanja','Kuliner','Titik temu'], 'https://www.google.com/maps/search/?api=1&query=Blok+M+Plaza+Jakarta'),
  ('terminal-blok-m', 'Terminal Blok M', 'Jl. Sultan Hasanuddin, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Terminal bus tipe B dan terminus TransJakarta Koridor 1, juga melayani bus kota, Mikrotrans, Transjabodetabek, dan bus bandara. Titik temu paling gampang disebut di Blok M.', 'TransJakarta Koridor 1 beroperasi 24 jam; rute lain mengikuti jadwal masing-masing', '/spots/terminal-blok-m.jpg', 'Bus TransJakarta di Jalur 5 Terminal Blok M dengan menara pengawas terminal', array['Transit','Titik temu','TransJakarta'], 'https://www.google.com/maps/search/?api=1&query=Terminal+Blok+M'),
  ('blok-m-hub', 'Blok M Hub', 'Jl. Sultan Hasanuddin Dalam, Melawai, Kebayoran Baru, Jakarta Selatan 12160', 'Bekas Mal Blok M di basement Terminal Blok M yang direvitalisasi jadi pusat kuliner dan UMKM, menghubungkan terminal dengan arah Stasiun MRT Blok M BCA. Ratusan kios makanan viral ada di sini.', 'Setiap hari 10.00–22.00, jam tenant bisa berbeda', '/spots/blok-m-hub.jpg', 'Interior Blok M Hub di basement Terminal Blok M dengan mural warna-warni di langit-langit', array['Kuliner viral','UMKM','Transit'], 'https://www.google.com/maps/search/?api=1&query=Blok+M+Hub+Jakarta')
on conflict (slug) do update set
  name = excluded.name, area = excluded.area, description = excluded.description,
  hours = excluded.hours, image_url = excluded.image_url, image_alt = excluded.image_alt,
  tags = excluded.tags, maps_url = excluded.maps_url;

-- Circles: komunitas per minat, jembatan kenalan tanpa chat/DM
alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles add column if not exists favorite_spot_id uuid references public.spots (id) on delete set null;
alter table public.events add column if not exists circle_id uuid;

create table if not exists public.circles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  interest text not null,
  description text not null default '',
  category text not null check (category in ('Kuliner', 'Kopi', 'Thrift', 'Konser', 'Foto', 'Nongkrong')),
  spot_id uuid references public.spots (id) on delete set null,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.circle_members (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

create table if not exists public.post_mentions (
  post_id uuid not null references public.posts (id) on delete cascade,
  mentioned_user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (post_id, mentioned_user_id)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_circle_id_fkey') then
    alter table public.events add constraint events_circle_id_fkey
      foreign key (circle_id) references public.circles (id) on delete set null;
  end if;
end $$;

create index if not exists circle_members_user_idx on public.circle_members (user_id);
create index if not exists post_mentions_user_idx on public.post_mentions (mentioned_user_id);

alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.post_mentions enable row level security;

drop policy if exists "circles readable by everyone" on public.circles;
create policy "circles readable by everyone" on public.circles for select using (true);
drop policy if exists "circle members readable by everyone" on public.circle_members;
create policy "circle members readable by everyone" on public.circle_members for select using (true);
drop policy if exists "users join circles as self" on public.circle_members;
create policy "users join circles as self" on public.circle_members for insert with check (auth.uid() = user_id);
drop policy if exists "users leave own circles" on public.circle_members;
create policy "users leave own circles" on public.circle_members for delete using (auth.uid() = user_id);
drop policy if exists "mentions readable by everyone" on public.post_mentions;
create policy "mentions readable by everyone" on public.post_mentions for select using (true);
drop policy if exists "authors tag people on own posts" on public.post_mentions;
create policy "authors tag people on own posts" on public.post_mentions for insert
  with check (exists (select 1 from public.posts where id = post_id and author_id = auth.uid()));
drop policy if exists "authors remove tags on own posts" on public.post_mentions;
create policy "authors remove tags on own posts" on public.post_mentions for delete
  using (exists (select 1 from public.posts where id = post_id and author_id = auth.uid()));

-- ============================================================
-- Admin, moderasi, Cloudinary, story 24 jam (termasuk untuk setup baru)
-- ============================================================

-- 1. Role admin dan status akun
alter table public.profiles add column if not exists role text not null default 'member'
  check (role in ('member', 'admin'));
alter table public.profiles add column if not exists verified boolean not null default false;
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

-- Izin akses tabel untuk Data API (anon + authenticated).
-- Project Supabase baru tidak otomatis mengekspos tabel public, jadi grant
-- ini wajib. Row Level Security di atas tetap yang menentukan baris mana
-- yang boleh dibaca/ditulis tiap user.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;

-- Persetujuan admin untuk event & circle buatan user.
-- User biasa mengajukan (status 'pending'), admin menyetujui ('approved')
-- atau menolak ('rejected'). Yang tampil publik hanya 'approved';
-- pengaju dan admin tetap bisa melihat pengajuannya sendiri.
alter table public.events add column if not exists status text not null default 'approved'
  check (status in ('pending', 'approved', 'rejected'));
alter table public.circles add column if not exists status text not null default 'approved'
  check (status in ('pending', 'approved', 'rejected'));
alter table public.circles add column if not exists created_by uuid
  references public.profiles (id) on delete set null;

-- Baca: publik hanya approved; pemilik dan admin melihat semua status.
drop policy if exists "events readable by everyone" on public.events;
create policy "events readable by everyone" on public.events for select
  using (status = 'approved' or organizer_id = auth.uid() or public.is_admin());
drop policy if exists "circles readable by everyone" on public.circles;
create policy "circles readable by everyone" on public.circles for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());

-- Buat: user login hanya boleh mengajukan pending atas namanya sendiri;
-- admin boleh langsung approved (policy admin yang sudah ada tetap berlaku).
drop policy if exists "users create events" on public.events;
create policy "users create events" on public.events for insert
  with check (auth.uid() = organizer_id and status = 'pending' and public.is_active_user());
drop policy if exists "users create circles" on public.circles;
create policy "users create circles" on public.circles for insert
  with check (auth.uid() = created_by and status = 'pending' and public.is_active_user());

-- Edit isi oleh pemilik (status dijaga trigger di bawah).
drop policy if exists "organizers update events" on public.events;
create policy "organizers update events" on public.events for update
  using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
drop policy if exists "creators update circles" on public.circles;
create policy "creators update circles" on public.circles for update
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "organizers delete events" on public.events;
create policy "organizers delete events" on public.events for delete
  using (organizer_id = auth.uid());
drop policy if exists "creators delete circles" on public.circles;
create policy "creators delete circles" on public.circles for delete
  using (created_by = auth.uid());

-- Pemilik tidak bisa mengubah status sendiri; hanya admin (atau akses
-- langsung database/service role tanpa sesi user) yang boleh.
create or replace function public.guard_approval_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Hanya admin yang bisa mengubah status persetujuan.';
  end if;
  return new;
end;
$$;

drop trigger if exists events_guard_approval on public.events;
create trigger events_guard_approval
  before update on public.events
  for each row execute function public.guard_approval_status();
drop trigger if exists circles_guard_approval on public.circles;
create trigger circles_guard_approval
  before update on public.circles
  for each row execute function public.guard_approval_status();

-- Izin Data API tetap cukup untuk kolom/tabel baru.
grant select, insert, update, delete on public.events, public.circles to anon, authenticated;

-- User tidak bisa memberi verified (atau role admin) ke dirinya sendiri:
-- policy update profil sendiri mengizinkan kolom apa pun, jadi perubahan
-- verified/role hanya boleh oleh admin (atau akses langsung database/
-- service role tanpa sesi user, mis. SQL Editor).
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.verified is distinct from old.verified
      or new.role is distinct from old.role)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Hanya admin yang bisa mengubah verified dan role.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;
create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();
