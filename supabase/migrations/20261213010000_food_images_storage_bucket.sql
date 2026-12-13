-- Create public `food-images` storage bucket and RLS policies for dish photos.

INSERT INTO storage.buckets (id, name, public)
VALUES ('food-images', 'food-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read access for food-images" ON storage.objects;
CREATE POLICY "Public read access for food-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'food-images');

DROP POLICY IF EXISTS "Authenticated users can upload own food-images" ON storage.objects;
CREATE POLICY "Authenticated users can upload own food-images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'food-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own food-images" ON storage.objects;
CREATE POLICY "Users can update own food-images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'food-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own food-images" ON storage.objects;
CREATE POLICY "Users can delete own food-images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'food-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
