import React, { useEffect, useState, useCallback } from 'react';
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
import Toast from 'react-native-toast-message';
import { Verandah } from '../../../constants/Colors';
import { supabase } from '../../../lib/supabase';

const STATUS_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  placed: { bg: '#FFF8E1', text: '#F59E0B', label: 'New Order' },
  accepted: { bg: '#E1F5EE', text: '#0F6E56', label: 'Accepted' },
  preparing: { bg: '#E0F2FE', text: '#0284C7', label: 'Preparing' },
  ready: { bg: '#E1F5EE', text: '#16A34A', label: 'Ready' },
  delivered: { bg: '#F0FDF4', text: '#15803D', label: 'Delivered' },
  cancelled: { bg: '#FEF2F2', text: '#A32D2D', label: 'Cancelled' },
};

export default function SellerOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    try {
      const [{ data: orderData }, { data: itemsData }] = await Promise.all([
        supabase
          .from('orders')
          .select('*, profiles!buyer_id(full_name, phone_number)')
          .eq('id', id)
          .single(),
        supabase.from('order_items').select('*').eq('order_id', id),
      ]);
      setOrder(orderData ?? null);
      setItems(itemsData ?? []);
    } catch (err) {
      console.error('Error loading seller order:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const updateStatus = async (newStatus: string) => {
    if (!id) return;
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      Toast.show({ type: 'success', text1: `Order marked as ${newStatus}` });
      await loadOrder();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: err?.message || 'Failed to update status' });
    } finally {
      setUpdating(false);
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
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Detail</Text>
          <View style={{ width: 30 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Order not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const badge = STATUS_BADGE[order.status] ?? {
    bg: Verandah.cream,
    text: Verandah.textInk,
    label: order.status,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.slice(-6).toUpperCase()}</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Badge */}
        <View style={[styles.statusBanner, { backgroundColor: badge.bg }]}>
          <Text style={[styles.statusText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>

        {/* Buyer Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer</Text>
          <Text style={styles.buyerName}>
            {order.profiles?.full_name || 'Customer'}
          </Text>
          {order.profiles?.phone_number ? (
            <Text style={styles.metaText}>{order.profiles.phone_number}</Text>
          ) : null}
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Items</Text>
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
          <Text style={styles.cardTitle}>Delivery Address</Text>
          <Text style={styles.metaText}>{order.delivery_address || 'Not provided'}</Text>
          {order.notes ? (
            <Text style={[styles.metaText, { marginTop: 6, fontStyle: 'italic' }]}>
              Note: {order.notes}
            </Text>
          ) : null}
        </View>

        {/* Status Actions */}
        {order.status === 'placed' && (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.acceptBtn]}
              onPress={() => updateStatus('accepted')}
              disabled={updating}
            >
              <Text style={styles.actionBtnText}>Accept Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.rejectBtn]}
              onPress={() => updateStatus('cancelled')}
              disabled={updating}
            >
              <Text style={styles.actionBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        {order.status === 'accepted' && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.primaryActionBtn]}
            onPress={() => updateStatus('preparing')}
            disabled={updating}
          >
            <Text style={styles.actionBtnText}>Start Preparing</Text>
          </TouchableOpacity>
        )}

        {order.status === 'preparing' && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.primaryActionBtn]}
            onPress={() => updateStatus('ready')}
            disabled={updating}
          >
            <Text style={styles.actionBtnText}>Mark Ready</Text>
          </TouchableOpacity>
        )}

        {order.status === 'ready' && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.acceptBtn]}
            onPress={() => updateStatus('delivered')}
            disabled={updating}
          >
            <Text style={styles.actionBtnText}>Mark Delivered</Text>
          </TouchableOpacity>
        )}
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
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  statusBanner: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statusText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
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
    marginBottom: 8,
  },
  buyerName: {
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
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  acceptBtn: {
    backgroundColor: Verandah.accent,
  },
  rejectBtn: {
    backgroundColor: Verandah.danger,
  },
  primaryActionBtn: {
    backgroundColor: Verandah.primary,
    marginTop: 8,
  },
  actionBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
