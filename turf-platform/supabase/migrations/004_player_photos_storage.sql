-- TURF PLATFORM - Supabase Storage Bucket & Policies for Player Photos
-- Bucket: player-photos (5 MB limit, JPG/JPEG/PNG/WEBP)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'player-photos',
  'player-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- Allow anyone (public/authenticated) to view player photos
DROP POLICY IF EXISTS "player_photos_public_read" ON storage.objects;
CREATE POLICY "player_photos_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'player-photos');

-- Players can upload ONLY into their own folder: <auth.uid()>/...
DROP POLICY IF EXISTS "player_photos_insert_own" ON storage.objects;
CREATE POLICY "player_photos_insert_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Players can update ONLY their own photos
DROP POLICY IF EXISTS "player_photos_update_own" ON storage.objects;
CREATE POLICY "player_photos_update_own" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Players can delete ONLY their own photos
DROP POLICY IF EXISTS "player_photos_delete_own" ON storage.objects;
CREATE POLICY "player_photos_delete_own" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'player-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

