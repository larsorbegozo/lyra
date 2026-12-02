-- The learner's own profile photo (design/DESIGN.md §14 Profile). One small square JPEG per account in a private bucket,
-- at `<account id>/avatar.jpg`; the avatar choice 'photo' in `profiles` says it is the one shown.

-- 'photo' joins the avatar choices. Still a format and not a list, so a later avatar needs no migration.
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles
  add constraint profiles_avatar_check check (avatar ~ '^(auto|photo|constellation-[0-9]{1,2})$');

-- Private: nobody can open a photo without a signed link, and only its owner can ask for one. The app keeps 256 by 256
-- pixels, a few kilobytes; the limit is generous and refuses anything that is not a JPEG.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 204800, array['image/jpeg'])
on conflict (id) do nothing;

-- A learner reads, adds, replaces and removes only their own photo, and only at that one name.
create policy "Read own avatar" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg');

create policy "Add own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg');

create policy "Replace own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg');

create policy "Remove own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg');
