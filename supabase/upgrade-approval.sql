-- Jalankan sekali di SQL Editor SEBELUM fitur pengajuan event/circle dipakai.
-- Menambah status persetujuan + RLS-nya ke database live yang sudah ada.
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
