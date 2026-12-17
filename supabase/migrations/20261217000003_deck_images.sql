-- Pictures on the cards of a learner's own decks (docs/ARCHITECTURE.md, Mis mazos). A card names the picture it shows; the
-- file is at `<account id>/<picture id>.jpg` in a private bucket. A picture never changes: another one is a new file.

alter table public.deck_cards add column image_id uuid;
grant insert (image_id), update (image_id) on public.deck_cards to authenticated;

-- Private, JPEG only, at most 1 MB. The app keeps pictures at 640 pixels on the long side, well under it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deck-images', 'deck-images', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy "Read own deck images" on storage.objects
  for select to authenticated
  using (bucket_id = 'deck-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Adding one needs Premium, with the same 30 days of grace as the cards for a phone that was offline.
create policy "Add own deck images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deck-images'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
    and exists (
      select 1 from public.premium
      where user_id = (select auth.uid()) and premium_until > now() - interval '30 days'
    )
  );

-- Removing is never gated. There is deliberately no update policy.
create policy "Remove own deck images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'deck-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
