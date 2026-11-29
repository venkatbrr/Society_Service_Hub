import AsyncStorage from '@react-native-async-storage/async-storage';

const CART_KEY = 'wooru_cart';

export type CartItem = {
  food_item_id: string;
  name: string;
  price: number;
  quantity: number;
  is_veg: boolean;
  image_url: string | null;
};

export type Cart = {
  seller_id: string;
  seller_name: string;
  items: CartItem[];
};

export async function getCart(): Promise<Cart | null> {
  const raw = await AsyncStorage.getItem(CART_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as Cart;
}

export async function saveCart(cart: Cart): Promise<void> {
  await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export async function clearCart(): Promise<void> {
  await AsyncStorage.removeItem(CART_KEY);
}

export async function addToCart(
  sellerId: string,
  sellerName: string,
  item: CartItem
): Promise<Cart> {
  const existing = await getCart();

  if (existing && existing.seller_id !== sellerId) {
    throw new Error('DIFFERENT_SELLER');
  }

  if (existing) {
    const idx = existing.items.findIndex(
      (i) => i.food_item_id === item.food_item_id
    );

    if (idx >= 0) {
      existing.items[idx].quantity += item.quantity;
    } else {
      existing.items.push({ ...item });
    }

    await saveCart(existing);
    return existing;
  }

  const cart: Cart = {
    seller_id: sellerId,
    seller_name: sellerName,
    items: [{ ...item }],
  };

  await saveCart(cart);
  return cart;
}

export async function updateCartItemQuantity(
  foodItemId: string,
  quantity: number
): Promise<Cart | null> {
  const cart = await getCart();
  if (!cart) return null;

  if (quantity <= 0) {
    cart.items = cart.items.filter((i) => i.food_item_id !== foodItemId);
  } else {
    const item = cart.items.find((i) => i.food_item_id === foodItemId);
    if (item) {
      item.quantity = quantity;
    }
  }

  if (cart.items.length === 0) {
    await clearCart();
    return null;
  }

  await saveCart(cart);
  return cart;
}

export async function removeFromCart(
  foodItemId: string
): Promise<Cart | null> {
  return updateCartItemQuantity(foodItemId, 0);
}

export function getCartTotal(cart: Cart): number {
  return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
