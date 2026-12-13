import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { getCart } from '../../lib/cart';
import { DEMO_FOOD_ITEMS, FoodItemDisplay } from '../../lib/demoFood';
import { getLocalMenuItems, saveLocalMenuItem, deleteLocalMenuItem } from '../../lib/demoMenu';
import { confirmAction } from '../../lib/confirm';
import { shareMenuToWhatsApp } from '../../lib/whatsappShare';
import FoodCard from '../../components/FoodCard';
import CategoryChips from '../../components/CategoryChips';
import MenuItemRow from '../../components/MenuItemRow';
import OrderCard from '../../components/OrderCard';
import EmptyState from '../../components/EmptyState';
import RepublishModal from '../../components/RepublishModal';
import PullToRefresh from '../../components/PullToRefresh';

const CATEGORIES = ['All', 'Meals', 'Snacks', 'Drinks', 'Desserts', 'Other'];

type SellerOrderItem = {
  id: string;
  status: string;
  total_amount: number;
  created_at: string;
  buyer_name: string;
  item_count: number;
};

export default function HomeScreen() {
  const { profile, user, isSeller } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const numColumns = width >= 960 ? 3 : width >= 620 ? 2 : 1;

  // Buyer state
  const [feedItems, setFeedItems] = useState<FoodItemDisplay[]>([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  // Seller state
  const [myItems, setMyItems] = useState<FoodItemDisplay[]>([]);
  const [incomingOrders, setIncomingOrders] = useState<SellerOrderItem[]>([]);
  const [republishTarget, setRepublishTarget] = useState<FoodItemDisplay | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBuyerFeed = useCallback(async () => {
    try {
      const [{ data, error }, cart, localItems] = await Promise.all([
        supabase
          .from('food_items')
          .select('*, profiles!seller_id(full_name, shop_name)')
          .eq('is_available', true)
          .order('created_at', { ascending: false }),
        getCart(),
        getLocalMenuItems(),
      ]);

      const totalCartItems = cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
      setCartCount(totalCartItems);

      const availableLocal = localItems.filter((i) => i.is_available);

      if (error || !data || data.length === 0) {
        setFeedItems([...availableLocal, ...DEMO_FOOD_ITEMS]);
        setUsingDemoData(true);
        return;
      }

      const mapped: FoodItemDisplay[] = data.map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        image_url: row.image_url,
        category: row.category ?? 'General',
        is_veg: Boolean(row.is_veg),
        is_available: Boolean(row.is_available),
        order_limit: row.order_limit ?? null,
        cutoff_at: row.cutoff_at ?? null,
        delivery_at: row.delivery_at ?? null,
        seller_id: row.seller_id,
        seller_name: row.profiles?.shop_name || row.profiles?.full_name || 'Local Kitchen',
      }));

      setFeedItems([...availableLocal, ...mapped]);
      setUsingDemoData(false);
    } catch {
      const localItems = await getLocalMenuItems();
      setFeedItems([...localItems.filter((i) => i.is_available), ...DEMO_FOOD_ITEMS]);
      setUsingDemoData(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchSellerDashboard = useCallback(async () => {
    const sellerId = profile?.id ?? user?.id;
    if (!sellerId) {
      setLoading(false);
      return;
    }
    try {
      const [{ data: itemsData }, { data: ordersData }, localItems] = await Promise.all([
        supabase
          .from('food_items')
          .select('*')
          .eq('seller_id', sellerId)
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, profiles!buyer_id(full_name), order_items(id)')
          .eq('seller_id', sellerId)
          .not('status', 'in', '("delivered","cancelled")')
          .order('created_at', { ascending: false })
          .limit(10),
        getLocalMenuItems(sellerId),
      ]);

      const dbItems: FoodItemDisplay[] = (itemsData ?? []).map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        image_url: row.image_url,
        category: row.category ?? 'General',
        is_veg: Boolean(row.is_veg),
        is_available: Boolean(row.is_available),
        order_limit: row.order_limit ?? null,
        cutoff_at: row.cutoff_at ?? null,
        delivery_at: row.delivery_at ?? null,
        seller_id: row.seller_id,
        seller_name: profile?.shop_name || profile?.full_name || 'My Shop',
      }));

      setMyItems([...localItems, ...dbItems]);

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
  }, [profile?.id, user?.id, profile?.shop_name, profile?.full_name]);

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

  const handleToggleAvailability = async (item: FoodItemDisplay) => {
    const nextVal = !item.is_available;
    setMyItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_available: nextVal } : i))
    );
    if (item.id.startsWith('local-')) {
      await saveLocalMenuItem({ ...item, is_available: nextVal });
      return;
    }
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

  const handleRepublishConfirm = async (
    cutoffAt: string | null,
    deliveryAt: string | null
  ) => {
    if (!republishTarget) return;
    const item = republishTarget;
    setRepublishTarget(null);

    const updated: FoodItemDisplay = {
      ...item,
      is_available: true,
      cutoff_at: cutoffAt,
      delivery_at: deliveryAt,
    };

    setMyItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));

    if (item.id.startsWith('local-')) {
      await saveLocalMenuItem(updated);
    } else {
      await supabase
        .from('food_items')
        .update({
          is_available: true,
          cutoff_at: cutoffAt,
          delivery_at: deliveryAt,
        })
        .eq('id', item.id);
    }

    Toast.show({
      type: 'success',
      text1: 'Republished!',
      text2: 'Closing and delivery times updated.',
    });
  };

  const filteredFeed = feedItems.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      item.seller_name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesVeg = !vegOnly || item.is_veg;
    return matchesSearch && matchesCategory && matchesVeg;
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

  const handleDeleteBuyerItem = (item: FoodItemDisplay) => {
    confirmAction({
      title: 'Delete Item',
      message: `Remove "${item.name}" from your menu?`,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        if (item.id.startsWith('local-')) {
          await deleteLocalMenuItem(item.id);
          setFeedItems((prev) => prev.filter((i) => i.id !== item.id));
          Toast.show({ type: 'success', text1: 'Item deleted' });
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
        setFeedItems((prev) => prev.filter((i) => i.id !== item.id));
        Toast.show({ type: 'success', text1: 'Item deleted' });
      },
    });
  };

  // =========================================================================
  // SELLER MODE
  // =========================================================================
  if (isSeller) {
    const activeCount = myItems.filter((i) => i.is_available).length;
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <PullToRefresh refreshing={refreshing} onRefresh={onRefresh}>
          <ScrollView
            contentContainerStyle={styles.scrollOuter}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
          <View style={styles.innerContainer}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.brandTitle}>My Shop</Text>
                <Text style={styles.shopSub}>
                  {profile?.shop_name || profile?.full_name || 'Seller Dashboard'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={styles.waBtn}
                  onPress={() =>
                    shareMenuToWhatsApp({
                      shopName: profile?.shop_name || profile?.full_name || 'My Kitchen',
                      sellerId: profile?.id || 'local',
                      items: myItems,
                    })
                  }
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                  <Text style={styles.waBtnText}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => router.push('/seller/add-item')}
                >
                  <Ionicons name="add" size={18} color={Verandah.primaryFg} />
                  <Text style={styles.addBtnText}>Add Item</Text>
                </TouchableOpacity>
              </View>
            </View>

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
              <View style={{ gap: 10 }}>
                {incomingOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    isSeller
                    onPress={() => router.push(`/seller/order/${order.id}`)}
                  />
                ))}
              </View>
            )}

            <View style={[styles.sectionHeader, { marginTop: 28 }]}>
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
                  onRepublish={() => setRepublishTarget(item)}
                />
              ))
            )}
          </View>
        </ScrollView>
        </PullToRefresh>
        <RepublishModal
          visible={!!republishTarget}
          itemName={republishTarget?.name ?? ''}
          onClose={() => setRepublishTarget(null)}
          onConfirm={handleRepublishConfirm}
        />
      </SafeAreaView>
    );
  }

  // =========================================================================
  // BUYER MODE
  // =========================================================================
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Sticky Top Navbar */}
      <View style={styles.topBar}>
        <View style={styles.topBarInner}>
          <View style={styles.brandGroup}>
            <Image
              source={require('../../assets/images/icon.png')}
              style={styles.brandIcon}
              resizeMode="cover"
            />
            <View>
              <Text style={styles.brandTitle}>wooru</Text>
              <Text style={styles.brandTagline}>Neighbourhood Kitchens</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <TouchableOpacity
              style={styles.ordersPill}
              onPress={() => router.push('/orders')}
            >
              <Ionicons name="receipt-outline" size={16} color={Verandah.textInk} />
              <Text style={styles.ordersPillText}>Orders</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cartButton}
              onPress={() => router.push('/cart')}
            >
              <Ionicons name="cart-outline" size={21} color={Verandah.textInk} />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <PullToRefresh refreshing={refreshing} onRefresh={onRefresh}>
        <ScrollView
          contentContainerStyle={styles.scrollOuter}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
        <View style={styles.innerContainer}>
          {/* Editorial Hero Banner */}
          <View style={styles.heroCard}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>FRESHLY COOKED • CASH ON DELIVERY</Text>
            </View>
            <Text style={styles.heroHeadline}>
              Homemade meals from trusted kitchens near you.
            </Text>
            <Text style={styles.heroSub}>
              Order directly from verified home chefs in your neighbourhood. Zero middlemen, cooked to order.
            </Text>

            {/* Search Bar inside Hero */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={18} color={Verandah.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search dishes or kitchens (e.g. Dosa, Biryani)..."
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
          </View>

          {/* Filter Bar */}
          <View style={styles.filterBar}>
            <View style={{ flex: 1 }}>
              <CategoryChips
                categories={CATEGORIES}
                selected={selectedCategory}
                onSelect={setSelectedCategory}
              />
            </View>

            <TouchableOpacity
              style={[styles.vegFilterBtn, vegOnly && styles.vegFilterBtnActive]}
              onPress={() => setVegOnly((v) => !v)}
            >
              <View style={[styles.vegDot, { backgroundColor: '#22C55E' }]} />
              <Text style={[styles.vegFilterText, vegOnly && styles.vegFilterTextActive]}>
                Pure Veg
              </Text>
            </TouchableOpacity>
          </View>

          {/* Section Title */}
          <View style={styles.feedHeader}>
            <Text style={styles.sectionTitle}>
              {selectedCategory === 'All' ? "Today's Kitchen Menu" : selectedCategory}
            </Text>
            <Text style={styles.countText}>
              {filteredFeed.length} {filteredFeed.length === 1 ? 'dish' : 'dishes'}
              {usingDemoData ? ' • Showcase' : ''}
            </Text>
          </View>

          {/* Responsive Food Grid */}
          {filteredFeed.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="No matching dishes"
              subtitle="Try clearing your search or category filter."
            />
          ) : (
            <View style={styles.grid}>
              {filteredFeed.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.gridItem,
                    numColumns === 3
                      ? { width: '31.8%' }
                      : numColumns === 2
                      ? { width: '48.5%' }
                      : { width: '100%' },
                  ]}
                >
                  <FoodCard
                    item={item}
                    onPress={() => router.push(`/food/${item.id}`)}
                    onDelete={
                      (profile?.id ?? user?.id) &&
                      (item.seller_id === (profile?.id ?? user?.id) || item.id.startsWith('local-'))
                        ? () => handleDeleteBuyerItem(item)
                        : undefined
                    }
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
      </PullToRefresh>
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
  topBar: {
    backgroundColor: Verandah.card,
    borderBottomWidth: 1,
    borderBottomColor: Verandah.border,
  },
  topBarInner: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
  },
  brandTitle: {
    fontFamily: 'InstrumentSerif-Regular',
    fontSize: 27,
    letterSpacing: -0.5,
    color: Verandah.textInk,
    lineHeight: 28,
  },
  brandTagline: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: Verandah.textSecondary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ordersPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Verandah.cream,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  ordersPillText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.textInk,
  },
  cartButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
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
  scrollOuter: {
    paddingBottom: 40,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  heroCard: {
    backgroundColor: Verandah.primary,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    ...Verandah.shadowRaised,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(221, 169, 74, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(221, 169, 74, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 12,
  },
  heroBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    color: Verandah.gold,
    letterSpacing: 0.8,
  },
  heroHeadline: {
    fontFamily: 'InstrumentSerif-Regular',
    fontSize: 32,
    lineHeight: 36,
    color: '#FAF8F4',
    maxWidth: 560,
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(240, 237, 227, 0.78)',
    marginTop: 8,
    marginBottom: 18,
    maxWidth: 560,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
    maxWidth: 580,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textInk,
    padding: 0,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  vegFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Verandah.card,
    borderWidth: 1,
    borderColor: Verandah.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  vegFilterBtnActive: {
    backgroundColor: '#E1F5EE',
    borderColor: Verandah.accent,
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  vegFilterText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    color: Verandah.textSecondary,
  },
  vegFilterTextActive: {
    color: Verandah.accent,
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 19,
    color: Verandah.textInk,
  },
  countText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  gridItem: {
    minWidth: 260,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  shopSub: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
  },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#25D366',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 5,
  },
  waBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  addBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.primaryFg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: Verandah.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 24,
    color: Verandah.textInk,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 12,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  seeAll: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.accent,
  },
  emptyCard: {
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
