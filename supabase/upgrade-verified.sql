-- Jalankan sekali di SQL Editor SEBELUM deploy fitur verified custom.
-- Query aplikasi memilih kolom verified; tanpa kolom ini data gagal dimuat.
-- Idempoten, aman dijalankan ulang.
-- Verified custom pemberian admin. Admin selalu tampil verified;
-- kolom ini untuk user lain yang dipilih admin.
alter table public.profiles add column if not exists verified boolean not null default false;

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
