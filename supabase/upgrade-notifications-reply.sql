-- Jalankan sekali di SQL Editor Supabase: notifikasi balasan komentar.
-- Pemilik komentar induk dapat notifikasi "membalas komentarmu" saat
-- komentarnya dibalas. Tidak dobel bila pemilik postingan = pemilik
-- komentar induk, dan tidak untuk balasan ke komentar sendiri.
-- Aman dijalankan ulang (idempoten). Aplikasi tetap jalan sebelum SQL
-- ini dijalankan; notifikasi follow/like/komentar lama tetap tampil.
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
