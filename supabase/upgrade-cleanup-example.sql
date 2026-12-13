-- Jalankan sekali di SQL Editor untuk menghapus circle dan event contoh
-- (is_example = true) dari database yang sudah terlanjur ter-seed schema
-- lama. Event contoh dihapus duluan karena bisa menunjuk ke circle contoh.
-- Spot asli Blok M tidak disentuh.
delete from public.events where is_example = true;
delete from public.circles where is_example = true;
