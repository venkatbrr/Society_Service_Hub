import { Linking, Platform } from 'react-native';
import { siteUrl } from './siteUrl';
import { FoodItemDisplay } from './demoFood';

function fmtTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export async function openWhatsAppText(message: string): Promise<void> {
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  await Linking.openURL(url);
}

export async function shareMenuToWhatsApp(params: {
  shopName: string;
  sellerId: string;
  items: FoodItemDisplay[];
}): Promise<void> {
  const active = params.items.filter((i) => i.is_available);
  const list = active.length > 0 ? active : params.items;

  const lines = list.slice(0, 8).map((item) => {
    const dot = item.is_veg ? '🟢' : '🔴';
    const limit = item.order_limit ? ` (Max ${item.order_limit})` : '';
    return `${dot} *${item.name}* — ₹${item.price}${limit}`;
  });

  const firstWithTime = list.find((i) => i.cutoff_at || i.delivery_at);
  const closeStr = fmtTime(firstWithTime?.cutoff_at);
  const delivStr = fmtTime(firstWithTime?.delivery_at);

  const timingLine = [
    closeStr ? `⏰ Orders close: ${closeStr}` : null,
    delivStr ? `🛵 Delivery/Pickup: ${delivStr}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const link = siteUrl(`/food/seller/${params.sellerId}`);

  const message = [
    `🍽️ *Today's Menu from ${params.shopName}*`,
    '',
    lines.length > 0 ? lines.join('\n') : 'Fresh homemade dishes available now!',
    timingLine ? `\n${timingLine}` : '',
    `\n👉 Order here (Cash on Delivery):\n${link}`,
  ]
    .filter(Boolean)
    .join('\n');

  await openWhatsAppText(message);
}

export async function shareDishToWhatsApp(item: {
  id: string;
  name: string;
  price: number;
  is_veg: boolean;
  seller_name: string;
  cutoff_at?: string | null;
  delivery_at?: string | null;
}): Promise<void> {
  const dot = item.is_veg ? '🟢' : '🔴';
  const closeStr = fmtTime(item.cutoff_at);
  const delivStr = fmtTime(item.delivery_at);
  const link = siteUrl(`/food/${item.id}`);

  const timingLine = [
    closeStr ? `⏰ Closes: ${closeStr}` : null,
    delivStr ? `🛵 Delivery: ${delivStr}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const message = [
    `${dot} *${item.name}* — ₹${item.price}`,
    `Prepared fresh by *${item.seller_name}*`,
    timingLine || null,
    `👉 Order on Wooru: ${link}`,
  ]
    .filter(Boolean)
    .join('\n');

  await openWhatsAppText(message);
}
