-- Jalankan sekali di SQL Editor bila web menampilkan "Data belum bisa
-- dimuat" padahal env Supabase sudah benar. Project Supabase baru tidak
-- otomatis mengekspos tabel public ke Data API; grant ini memperbaikinya.
-- Row Level Security tetap yang menentukan baris mana yang boleh
-- dibaca/ditulis tiap user.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
