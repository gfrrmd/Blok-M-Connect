-- Jalankan sekali di SQL Editor untuk menghilangkan badge bawaan lama
-- "Anak M" dari database yang sudah terlanjur ter-seed schema lama.
update public.profiles set badge = '' where badge = 'Anak M';
alter table public.profiles alter column badge set default '';
alter table public.profiles alter column display_name set default '';
