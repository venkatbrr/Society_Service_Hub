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
import OrderCard from '../../components/OrderCard';
import EmptyState from '../../components/EmptyState';
import PullToRefresh from '../../components/PullToRefresh';

type FilterTab = 'Active' | 'Completed' | 'All';

export default function SellerOrdersScreen() {
  const { profile } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState<FilterTab>('Active');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*, profiles!buyer_id(full_name), order_items(id)')
        .eq('seller_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setOrders(
        (data ?? []).map((row: any) => ({
          id: row.id,
          status: row.status,
          total_amount: Number(row.total_amount),
          created_at: row.created_at,
          buyer_name: row.profiles?.full_name || 'Customer',
          item_count: Array.isArray(row.order_items) ? row.order_items.length : 0,
        }))
      );
    } catch (err) {
      console.error('Error loading seller orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const filteredOrders = orders.filter((o) => {
    if (filter === 'Active') {
      return o.status !== 'delivered' && o.status !== 'cancelled';
    }
    if (filter === 'Completed') {
      return o.status === 'delivered';
    }
    return true;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shop Orders</Text>
        <View style={{ width: 30 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsRow}>
        {(['Active', 'Completed', 'All'] as FilterTab[]).map((tab) => {
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setFilter(tab)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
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
          data={filteredOrders}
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
              isSeller
              onPress={() => router.push(`/seller/order/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="📋"
              title={`No ${filter.toLowerCase()} orders`}
              subtitle="Orders from buyers will appear here."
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
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Verandah.cream,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Verandah.primary,
  },
  tabText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
  tabTextActive: {
    color: Verandah.primaryFg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
});
