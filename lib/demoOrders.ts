import AsyncStorage from '@react-native-async-storage/async-storage';

const DEMO_ORDERS_KEY = 'wooru_demo_orders';

export type DemoOrderItem = {
  id: string;
  food_item_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
};

export type DemoOrder = {
  id: string;
  buyer_id: string;
  seller_id: string;
  seller_name: string;
  status: 'placed' | 'accepted' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  total_amount: number;
  delivery_address: string;
  notes: string | null;
  created_at: string;
  items: DemoOrderItem[];
};

export async function getDemoOrders(): Promise<DemoOrder[]> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_ORDERS_KEY);
    return raw ? (JSON.parse(raw) as DemoOrder[]) : [];
  } catch {
    return [];
  }
}

export async function saveDemoOrder(order: DemoOrder): Promise<void> {
  const existing = await getDemoOrders();
  existing.unshift(order);
  await AsyncStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(existing));
}

export async function getDemoOrderById(id: string): Promise<DemoOrder | null> {
  const all = await getDemoOrders();
  return all.find((o) => o.id === id) ?? null;
}
