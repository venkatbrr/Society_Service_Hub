import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { getDemoOrderById } from '../../lib/demoOrders';
import OrderTimeline from '../../components/OrderTimeline';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        if (id.startsWith('demo-order-')) {
          const demo = await getDemoOrderById(id);
          if (demo) {
            setOrder({
              ...demo,
              profiles: { shop_name: demo.seller_name, full_name: demo.seller_name },
            });
            setItems(demo.items);
          }
          setLoading(false);
          return;
        }

        const [{ data: orderData }, { data: itemsData }] = await Promise.all([
          supabase
            .from('orders')
            .select('*, profiles!seller_id(full_name, shop_name, phone_number)')
            .eq('id', id)
            .single(),
          supabase
            .from('order_items')
            .select('*')
            .eq('order_id', id),
        ]);

        setOrder(orderData ?? null);
        setItems(itemsData ?? []);
      } catch (err) {
        console.error('Error loading order detail:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/orders');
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

  if (!order) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={{ width: 30 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Order not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const sellerName =
    order.profiles?.shop_name || order.profiles?.full_name || 'Local Kitchen';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.slice(-6).toUpperCase()}</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Status</Text>
          <OrderTimeline status={order.status} />
        </View>

        {/* Seller Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kitchen</Text>
          <Text style={styles.sellerName}>{sellerName}</Text>
          {order.profiles?.phone_number ? (
            <Text style={styles.metaText}>{order.profiles.phone_number}</Text>
          ) : null}
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Items</Text>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {item.quantity} × {item.item_name}
              </Text>
              <Text style={styles.itemPrice}>
                ₹{(Number(item.unit_price) * item.quantity).toFixed(0)}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total (COD)</Text>
            <Text style={styles.totalValue}>₹{Number(order.total_amount).toFixed(0)}</Text>
          </View>
        </View>

        {/* Delivery Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Details</Text>
          <Text style={styles.metaText}>{order.delivery_address || 'No address'}</Text>
          {order.notes ? (
            <Text style={[styles.metaText, { marginTop: 6, fontStyle: 'italic' }]}>
              Note: {order.notes}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Verandah.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Verandah.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 17,
    color: Verandah.textInk,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 15,
    color: Verandah.textSecondary,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Verandah.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    color: Verandah.textInk,
    marginBottom: 10,
  },
  sellerName: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.textInk,
  },
  metaText: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  itemName: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textInk,
    flex: 1,
  },
  itemPrice: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 14,
    color: Verandah.textInk,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: Verandah.border,
  },
  totalLabel: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    color: Verandah.textInk,
  },
  totalValue: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 17,
    color: Verandah.accent,
  },
});
