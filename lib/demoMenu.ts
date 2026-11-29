import AsyncStorage from '@react-native-async-storage/async-storage';
import { FoodItemDisplay } from './demoFood';

const DEMO_MENU_KEY = 'wooru_demo_seller_menu';

export async function getLocalMenuItems(sellerId?: string): Promise<FoodItemDisplay[]> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_MENU_KEY);
    const all: FoodItemDisplay[] = raw ? JSON.parse(raw) : [];
    return sellerId ? all.filter((i) => i.seller_id === sellerId) : all;
  } catch {
    return [];
  }
}

export async function saveLocalMenuItem(item: FoodItemDisplay): Promise<void> {
  const all = await getLocalMenuItems();
  const idx = all.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    all[idx] = item;
  } else {
    all.unshift(item);
  }
  await AsyncStorage.setItem(DEMO_MENU_KEY, JSON.stringify(all));
}

export async function deleteLocalMenuItem(id: string): Promise<void> {
  const all = await getLocalMenuItems();
  const filtered = all.filter((i) => i.id !== id);
  await AsyncStorage.setItem(DEMO_MENU_KEY, JSON.stringify(filtered));
}

export async function getLocalMenuItemById(id: string): Promise<FoodItemDisplay | null> {
  const all = await getLocalMenuItems();
  return all.find((i) => i.id === id) ?? null;
}
