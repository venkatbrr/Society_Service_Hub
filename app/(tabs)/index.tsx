import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  RefreshControl,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { getCart } from '../../lib/cart';
import FoodCard from '../../components/FoodCard';
import CategoryChips from '../../components/CategoryChips';
import MenuItemRow from '../../components/MenuItemRow';
import OrderCard from '../../components/OrderCard';
import EmptyState from '../../components/EmptyState';

const CATEGORIES = ['All', 'Meals', 'Snacks', 'Drinks', 'Desserts', 'Other'];

type FoodFeedItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_veg: boolean;
  is_available: boolean;
  seller_id: string;
  seller_name: string;
};

type SellerOrderItem = {
  id: string;
  status: string;
  total_amount: number;
  created_at: string;
  buyer_name: string;
  item_count: number;
};

export default function HomeScreen() {
  const { profile, isSeller } = useAuth();
  const router = useRouter();

  // Buyer state
  const [feedItems, setFeedItems] = useState<FoodFeedItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cartCount, setCartCount] = useState(0);

  // Seller state
  const [myItems, setMyItems] = useState<FoodFeedItem[]>([]);
  const [incomingOrders, setIncomingOrders] = useState<SellerOrderItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBuyerFeed = useCallback(async () => {
    try {
      const [{ data, error }, cart] = await Promise.all([
        supabase
          .from('food_items')
          .select('*, profiles!seller_id(full_name, shop_name)')
          .eq('is_available', true)
          .order('created_at', { ascending: false }),
        getCart(),
      ]);

      if (error) throw error;

      const mapped: FoodFeedItem[] = (data ?? []).map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        image_url: row.image_url,
        category: row.category ?? 'General',
        is_veg: Boolean(row.is_veg),
        is_available: Boolean(row.is_available),
        seller_id: row.seller_id,
        seller_name: row.profiles?.shop_name || row.profiles?.full_name || 'Local Kitchen',
      }));

      setFeedItems(mapped);
      const totalCartItems = cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
      setCartCount(totalCartItems);
    } catch (err: any) {
      console.error('Error loading food feed:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchSellerDashboard = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const [{ data: itemsData, error: itemsErr }, { data: ordersData, error: ordersErr }] =
        await Promise.all([
          supabase
            .from('food_items')
            .select('*')
            .eq('seller_id', profile.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('orders')
            .select('*, profiles!buyer_id(full_name), order_items(id)')
            .eq('seller_id', profile.id)
            .not('status', 'in', '("delivered","cancelled")')
            .order('created_at', { ascending: false })
            .limit(10),
        ]);

      if (itemsErr) throw itemsErr;
      if (ordersErr) throw ordersErr;

      setMyItems(
        (itemsData ?? []).map((row: any) => ({
          id: row.id,
          name: row.name,
          description: row.description,
          price: Number(row.price),
          image_url: row.image_url,
          category: row.category ?? 'General',
          is_veg: Boolean(row.is_veg),
          is_available: Boolean(row.is_available),
          seller_id: row.seller_id,
          seller_name: profile.shop_name || profile.full_name || 'My Shop',
        }))
      );

      setIncomingOrders(
        (ordersData ?? []).map((row: any) => ({
          id: row.id,
          status: row.status,
          total_amount: Number(row.total_amount),
          created_at: row.created_at,
          buyer_name: row.profiles?.full_name || 'Customer',
          item_count: Array.isArray(row.order_items) ? row.order_items.length : 0,
        }))
      );
    } catch (err: any) {
      console.error('Error loading seller dashboard:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id, profile?.shop_name, profile?.full_name]);

  useFocusEffect(
    useCallback(() => {
      if (isSeller) {
        fetchSellerDashboard();
      } else {
        fetchBuyerFeed();
      }
    }, [isSeller, fetchBuyerFeed, fetchSellerDashboard])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    if (isSeller) {
      fetchSellerDashboard();
    } else {
      fetchBuyerFeed();
    }
  }, [isSeller, fetchBuyerFeed, fetchSellerDashboard]);

  const handleToggleAvailability = async (item: FoodFeedItem) => {
    const nextVal = !item.is_available;
    setMyItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_available: nextVal } : i))
    );
    const { error } = await supabase
      .from('food_items')
      .update({ is_available: nextVal })
      .eq('id', item.id);

    if (error) {
      setMyItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_available: !nextVal } : i))
      );
      Toast.show({ type: 'error', text1: 'Failed to update availability' });
    }
  };

  // Filtered feed for buyer
  const filteredFeed = feedItems.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      item.seller_name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Verandah.accent} />
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================================
  // SELLER MODE
  // =========================================================================
  if (isSeller) {
    const activeCount = myItems.filter((i) => i.is_available).length;
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.sellerScroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.brandTitle}>My Shop</Text>
              <Text style={styles.shopSub}>
                {profile?.shop_name || profile?.full_name || 'Seller Dashboard'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => router.push('/seller/add-item')}
            >
              <Ionicons name="add" size={18} color={Verandah.primaryFg} />
              <Text style={styles.addBtnText}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{myItems.length}</Text>
              <Text style={styles.statLabel}>Total Items</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: Verandah.accent }]}>{activeCount}</Text>
              <Text style={styles.statLabel}>Available</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: Verandah.goldInk }]}>
                {incomingOrders.length}
              </Text>
              <Text style={styles.statLabel}>Active Orders</Text>
            </View>
          </View>

          {/* Incoming Orders */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Incoming Orders</Text>
            <TouchableOpacity onPress={() => router.push('/seller/orders')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {incomingOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardText}>No active orders right now.</Text>
            </View>
          ) : (
            incomingOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isSeller
                onPress={() => router.push(`/seller/order/${order.id}`)}
              />
            ))
          )}

          {/* My Menu */}
          <View style={[styles.sectionHeader, { marginTop: 24 }]}>
            <Text style={styles.sectionTitle}>My Menu</Text>
            <TouchableOpacity onPress={() => router.push('/seller/menu')}>
              <Text style={styles.seeAll}>Manage</Text>
            </TouchableOpacity>
          </View>

          {myItems.length === 0 ? (
            <EmptyState
              icon="🍳"
              title="Your menu is empty"
              subtitle="Tap 'Add Item' above to list your first dish."
            />
          ) : (
            myItems.map((item) => (
              <MenuItemRow
                key={item.id}
                item={item}
                onEdit={() => router.push(`/seller/edit-item/${item.id}`)}
                onToggleAvailability={() => handleToggleAvailability(item)}
              />
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // =========================================================================
  // BUYER MODE
  // =========================================================================
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.brandTitle}>Wooru</Text>
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => router.push('/cart')}
        >
          <Ionicons name="cart-outline" size={24} color={Verandah.textInk} />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={Verandah.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search food items or kitchens..."
          placeholderTextColor={Verandah.textSubtle}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={Verandah.textSubtle} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Chips */}
      <View style={styles.chipsWrap}>
        <CategoryChips
          categories={CATEGORIES}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </View>

      {/* Food Feed */}
      <FlatList
        data={filteredFeed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.feedList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <FoodCard
            item={item}
            onPress={() => router.push(`/food/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="🍽️"
            title="No food items found"
            subtitle={
              searchQuery || selectedCategory !== 'All'
                ? 'Try clearing your search or category filter.'
                : 'Check back soon for fresh homemade dishes!'
            }
          />
        }
      />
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  brandTitle: {
    fontFamily: 'InstrumentSerif-Regular',
    fontSize: 30,
    color: Verandah.textInk,
  },
  shopSub: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  cartButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Verandah.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Verandah.accent,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'PlusJakartaSans-Bold',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.card,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Verandah.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textInk,
    padding: 0,
  },
  chipsWrap: {
    marginVertical: 12,
  },
  feedList: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  sellerScroll: {
    paddingBottom: 32,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
  },
  addBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.primaryFg,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Verandah.card,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 22,
    color: Verandah.textInk,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 11,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 17,
    color: Verandah.textInk,
  },
  seeAll: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.accent,
  },
  emptyCard: {
    marginHorizontal: 20,
    backgroundColor: Verandah.card,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  emptyCardText: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
});
