-- Allow buyers (authenticated and anon) to read public seller profile fields
-- (full_name, shop_name, shop_description, shop_image_url, avatar_url) for
-- sellers who have available items in food_items.

DROP POLICY IF EXISTS profiles_select_public_hosts ON public.profiles;
CREATE POLICY profiles_select_public_hosts
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.food_items f
      WHERE f.seller_id = profiles.id AND f.is_available = true
    )
    OR EXISTS (
      SELECT 1 FROM public.mcn_preorder_drops d
      WHERE d.created_by = profiles.id
    )
    OR EXISTS (
      SELECT 1 FROM public.mcn_listings l
      WHERE l.owner_id = profiles.id
    )
    OR EXISTS (
      SELECT 1 FROM public.mcn_carpools c
      WHERE c.created_by = profiles.id
    )
  );

NOTIFY pgrst, 'reload schema';
