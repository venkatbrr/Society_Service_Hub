import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { addToCart, clearCart } from '../../lib/cart';
import { DEMO_FOOD_ITEMS } from '../../lib/demoFood';
import { getLocalMenuItemById, deleteLocalMenuItem } from '../../lib/demoMenu';
import { shareDishToWhatsApp } from '../../lib/whatsappShare';
import { confirmAction } from '../../lib/confirm';
import { useAuth } from '../../context/AuthContext';
import VegBadge from '../../components/VegBadge';
import QuantitySelector from '../../components/QuantitySelector';

type FoodDetail = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_veg: boolean;
  is_available: boolean;
  order_limit?: number | null;
  cutoff_at?: string | null;
  delivery_at?: string | null;
  seller_id: string;
  seller: {
    id: string;
    full_name: string | null;
    shop_name: string | null;
    avatar_url: string | null;
  } | null;
};

export default function FoodDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile, user } = useAuth();
  const currentUserId = profile?.id ?? user?.id;

  const [item, setItem] = useState<FoodDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!id) return;
    const demoItem = DEMO_FOOD_ITEMS.find((d) => d.id === id);
    if (demoItem) {
      setItem({
        id: demoItem.id,
        name: demoItem.name,
        description: demoItem.description,
        price: demoItem.price,
        image_url: demoItem.image_url,
        category: demoItem.category,
        is_veg: demoItem.is_veg,
        is_available: demoItem.is_available,
        seller_id: demoItem.seller_id,
        seller: {
          id: demoItem.seller_id,
          full_name: demoItem.seller_name,
          shop_name: demoItem.seller_name,
          avatar_url: null,
        },
      });
      setLoading(false);
      return;
    }

    (async () => {
      try {
        if (id.startsWith('local-')) {
          const localItem = await getLocalMenuItemById(id);
          if (localItem) {
            setItem({
              id: localItem.id,
              name: localItem.name,
              description: localItem.description,
              price: localItem.price,
              image_url: localItem.image_url,
              category: localItem.category,
              is_veg: localItem.is_veg,
              is_available: localItem.is_available,
              order_limit: localItem.order_limit ?? null,
              cutoff_at: localItem.cutoff_at ?? null,
              delivery_at: localItem.delivery_at ?? null,
              seller_id: localItem.seller_id,
              seller: {
                id: localItem.seller_id,
                full_name: localItem.seller_name,
                shop_name: localItem.seller_name,
                avatar_url: null,
              },
            });
            setLoading(false);
            return;
          }
        }

        const { data, error } = await supabase
          .from('food_items')
          .select('*, profiles!seller_id(id, full_name, shop_name, avatar_url)')
          .eq('id', id)
          .single();

        if (error) throw error;
        setItem({
          id: data.id,
          name: data.name,
          description: data.description,
          price: Number(data.price),
          image_url: data.image_url,
          category: data.category ?? 'General',
          is_veg: Boolean(data.is_veg),
          is_available: Boolean(data.is_available),
          order_limit: data.order_limit ?? null,
          cutoff_at: data.cutoff_at ?? null,
          delivery_at: data.delivery_at ?? null,
          seller_id: data.seller_id,
          seller: (data as any).profiles ?? null,
        });
      } catch (err: any) {
        Toast.show({ type: 'error', text1: 'Could not load food item' });
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const sellerName =
    item?.seller?.shop_name || item?.seller?.full_name || 'Local Kitchen';

  const doAddToCart = async (replaceExisting = false) => {
    if (!item) return;
    setAdding(true);
    try {
      if (replaceExisting) {
        await clearCart();
      }
      await addToCart(item.seller_id, sellerName, {
        food_item_id: item.id,
        name: item.name,
        price: item.price,
        quantity,
        is_veg: item.is_veg,
        image_url: item.image_url,
      });
      Toast.show({
        type: 'success',
        text1: 'Added to cart',
        text2: `${quantity} × ${item.name}`,
      });
      router.back();
    } catch (err: any) {
      if (err?.message === 'DIFFERENT_SELLER') {
        Alert.alert(
          'Replace cart?',
          'Your cart has items from another seller. Clear it and add this item?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Clear & Add', style: 'destructive', onPress: () => doAddToCart(true) },
          ]
        );
      } else {
        Toast.show({ type: 'error', text1: 'Failed to add to cart' });
      }
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Verandah.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <TouchableOpacity style={styles.backFloat} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <View style={styles.center}>
          <Text style={styles.notFound}>Item not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.imageWrap}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.placeholderEmoji}>🍽️</Text>
            </View>
          )}
          <TouchableOpacity style={styles.backFloat} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shareFloat}
            onPress={() =>
              shareDishToWhatsApp({
                id: item.id,
                name: item.name,
                price: item.price,
                is_veg: item.is_veg,
                seller_name: sellerName,
                cutoff_at: item.cutoff_at,
                delivery_at: item.delivery_at,
              })
            }
          >
            <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
          </TouchableOpacity>
          {currentUserId && (item.seller_id === currentUserId || item.id.startsWith('local-')) && (
            <TouchableOpacity
              style={[styles.shareFloat, { right: 62, backgroundColor: '#FEE2E2' }]}
              onPress={() =>
                confirmAction({
                  title: 'Delete Item',
                  message: `Remove "${item.name}"?`,
                  confirmLabel: 'Delete',
                  onConfirm: async () => {
                    if (item.id.startsWith('local-')) {
                      await deleteLocalMenuItem(item.id);
                      Toast.show({ type: 'success', text1: 'Item deleted' });
                      router.back();
                      return;
                    }
                    const { error } = await supabase
                      .from('food_items')
                      .delete()
                      .eq('id', item.id);
                    if (error) {
                      Toast.show({ type: 'error', text1: 'Could not delete item', text2: error.message });
                      return;
                    }
                    Toast.show({ type: 'success', text1: 'Item deleted' });
                    router.back();
                  },
                })
              }
            >
              <Ionicons name="trash-outline" size={20} color="#DC2626" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.badgeRow}>
            <VegBadge isVeg={item.is_veg} size={16} />
            <View style={styles.categoryChip}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>

          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.price}>₹{item.price}</Text>

          {item.description ? (
            <Text style={styles.description}>{item.description}</Text>
          ) : null}

          {(item.order_limit || item.cutoff_at || item.delivery_at) && (
            <View style={styles.scheduleCard}>
              {item.order_limit ? (
                <Text style={styles.scheduleText}>
                  🍽️ Max {item.order_limit} portions available
                </Text>
              ) : null}
              {item.cutoff_at ? (
                <Text style={styles.scheduleText}>
                  ⏰ Orders close: {new Date(item.cutoff_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                </Text>
              ) : null}
              {item.delivery_at ? (
                <Text style={styles.scheduleText}>
                  🛵 Delivery / Pickup: {new Date(item.delivery_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                </Text>
              ) : null}
            </View>
          )}

          {/* Seller Card */}
          <TouchableOpacity
            style={styles.sellerCard}
            onPress={() => router.push(`/food/seller/${item.seller_id}`)}
          >
            <View style={styles.sellerAvatar}>
              <Text style={styles.sellerInitial}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.sellerMeta}>
              <Text style={styles.sellerLabel}>Prepared by</Text>
              <Text style={styles.sellerName}>{sellerName}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Verandah.textSubtle} />
          </TouchableOpacity>

          {/* Quantity */}
          <View style={styles.qtyRow}>
            <Text style={styles.qtyLabel}>Quantity</Text>
            <QuantitySelector
              quantity={quantity}
              min={1}
              onIncrement={() => setQuantity((q) => q + 1)}
              onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
            />
          </View>
        </View>
      </ScrollView>

      {/* Bottom Add to Cart Bar */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.addBtn, (!item.is_available || adding) && { opacity: 0.6 }]}
          onPress={() => doAddToCart(false)}
          disabled={!item.is_available || adding}
        >
          <Text style={styles.addBtnText}>
            {!item.is_available
              ? 'Currently Unavailable'
              : adding
              ? 'Adding...'
              : `Add to Cart • ₹${(item.price * quantity).toFixed(0)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Verandah.surface,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 16,
    color: Verandah.textSecondary,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 260,
  },
  imagePlaceholder: {
    width: '100%',
    height: 260,
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 64,
  },
  backFloat: {
    position: 'absolute',
    top: 14,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Verandah.shadowCard,
  },
  shareFloat: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Verandah.shadowCard,
  },
  body: {
    padding: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  categoryChip: {
    backgroundColor: Verandah.cream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: Verandah.textSecondary,
  },
  name: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 24,
    color: Verandah.textInk,
  },
  price: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 26,
    color: Verandah.accent,
    marginTop: 6,
  },
  description: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textSecondary,
    lineHeight: 22,
    marginTop: 12,
  },
  scheduleCard: {
    backgroundColor: Verandah.cautionSoft,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    gap: 6,
  },
  scheduleText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.goldInk,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.card,
    borderRadius: 14,
    padding: 14,
    marginTop: 22,
    borderWidth: 1,
    borderColor: Verandah.border,
    gap: 12,
  },
  sellerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Verandah.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerInitial: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    color: Verandah.accent,
  },
  sellerMeta: {
    flex: 1,
  },
  sellerLabel: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 11,
    color: Verandah.textSubtle,
  },
  sellerName: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.textInk,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: Verandah.border,
  },
  qtyLabel: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.textInk,
  },
  footer: {
    padding: 16,
    backgroundColor: Verandah.card,
    borderTopWidth: 1,
    borderTopColor: Verandah.border,
  },
  addBtn: {
    backgroundColor: Verandah.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.primaryFg,
  },
});
