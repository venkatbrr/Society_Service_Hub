-- Migration: Food Ordering Redesign
-- Created at: 2026-11-29T19:00:00

-- =============================================================================
-- 1. Add columns to existing profiles table
-- =============================================================================
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_seller boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS shop_name text,
  ADD COLUMN IF NOT EXISTS shop_description text,
  ADD COLUMN IF NOT EXISTS shop_image_url text,
  ADD COLUMN IF NOT EXISTS address text;

-- 20260918000000 revoked table-level SELECT on profiles and granted per-column.
-- Grant SELECT on the newly added columns so authenticated users can read them.
GRANT SELECT (is_seller, shop_name, shop_description, shop_image_url, address)
  ON public.profiles TO authenticated, anon;

-- =============================================================================
-- 2. Create ENUM type for order status
-- =============================================================================
CREATE TYPE order_status AS ENUM ('placed', 'accepted', 'preparing', 'ready', 'delivered', 'cancelled');

-- =============================================================================
-- 3. Create food_items table
-- =============================================================================
CREATE TABLE food_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  image_url text,
  category text DEFAULT 'General',
  is_veg boolean DEFAULT true,
  is_available boolean DEFAULT true,
  order_limit integer CHECK (order_limit IS NULL OR order_limit > 0),
  cutoff_at timestamptz,
  delivery_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- =============================================================================
-- 4. Create orders table
-- =============================================================================
CREATE TABLE orders (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  seller_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status order_status DEFAULT 'placed' NOT NULL,
  total_amount numeric(10,2) NOT NULL CHECK (total_amount >= 0),
  delivery_address text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- =============================================================================
-- 5. Create order_items table
-- =============================================================================
CREATE TABLE order_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  food_item_id uuid REFERENCES food_items(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0)
);

-- =============================================================================
-- 6. Enable RLS and create policies
-- =============================================================================

-- ---- food_items ----
ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view available food items"
  ON food_items FOR SELECT
  USING (is_available = true OR seller_id = auth.uid());

CREATE POLICY "Sellers can insert own items"
  ON food_items FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update own items"
  ON food_items FOR UPDATE
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete own items"
  ON food_items FOR DELETE
  USING (auth.uid() = seller_id);

-- ---- orders ----
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers can view own orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can view orders for them"
  ON orders FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Authenticated users can place orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Sellers can update order status"
  ON orders FOR UPDATE
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

-- ---- order_items ----
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view order items for their orders"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
        AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

CREATE POLICY "Buyers can insert order items"
  ON order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
        AND orders.buyer_id = auth.uid()
    )
  );

-- =============================================================================
-- 7. Create indexes on foreign keys and commonly filtered columns
-- =============================================================================
CREATE INDEX idx_food_items_seller_id ON food_items (seller_id);
CREATE INDEX idx_food_items_category ON food_items (category);
CREATE INDEX idx_food_items_is_available ON food_items (is_available);
CREATE INDEX idx_food_items_is_veg ON food_items (is_veg);

CREATE INDEX idx_orders_buyer_id ON orders (buyer_id);
CREATE INDEX idx_orders_seller_id ON orders (seller_id);
CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_created_at ON orders (created_at);

CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_food_item_id ON order_items (food_item_id);

-- =============================================================================
-- 8. Trigger for auto-updating updated_at
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_food_items_updated_at
  BEFORE UPDATE ON food_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
