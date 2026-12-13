import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { getDemoOrders } from '../../lib/demoOrders';
import OrderCard from '../../components/OrderCard';
import EmptyState from '../../components/EmptyState';
import PullToRefresh from '../../components/PullToRefresh';

export default function OrdersListScreen() {
  const { profile, user } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    const buyerId = profile?.id ?? user?.id;
    if (!buyerId) {
      setLoading(false);
      return;
    }
    try {
      const [demoOrders, dbRes] = await Promise.all([
        getDemoOrders(),
        supabase
          .from('orders')
          .select('*, profiles!seller_id(full_name, shop_name), order_items(id)')
          .eq('buyer_id', buyerId)
          .order('created_at', { ascending: false }),
      ]);

      const dbMapped = (dbRes.data ?? []).map((row: any) => ({
        id: row.id,
        status: row.status,
        total_amount: Number(row.total_amount),
        created_at: row.created_at,
        seller_name: row.profiles?.shop_name || row.profiles?.full_name || 'Local Kitchen',
        item_count: Array.isArray(row.order_items) ? row.order_items.length : 0,
      }));

      const demoMapped = demoOrders.map((o) => ({
        id: o.id,
        status: o.status,
        total_amount: o.total_amount,
        created_at: o.created_at,
        seller_name: o.seller_name,
        item_count: o.items.length,
      }));

      setOrders([...demoMapped, ...dbMapped]);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id, user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 30 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Verandah.accent} />
        </View>
      ) : (
        <PullToRefresh
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchOrders();
          }}
        >
          <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchOrders();
              }}
            />
          }
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onPress={() => router.push(`/orders/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="📦"
              title="No orders yet"
              subtitle="Your food orders will appear here."
            />
          }
        />
        </PullToRefresh>
      )}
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
  list: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 20,
    gap: 12,
  },
});
