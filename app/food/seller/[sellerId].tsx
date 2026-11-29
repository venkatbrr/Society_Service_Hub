import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Verandah } from '../../../constants/Colors';
import { supabase } from '../../../lib/supabase';
import FoodCard from '../../../components/FoodCard';
import EmptyState from '../../../components/EmptyState';

export default function SellerShopScreen() {
  const { sellerId } = useLocalSearchParams<{ sellerId: string }>();
  const router = useRouter();

  const [seller, setSeller] = useState<{
    id: string;
    full_name: string | null;
    shop_name: string | null;
    shop_description: string | null;
  } | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) return;
    (async () => {
      try {
        const [{ data: sellerData }, { data: itemsData }] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, full_name, shop_name, shop_description')
            .eq('id', sellerId)
            .single(),
          supabase
            .from('food_items')
            .select('*')
            .eq('seller_id', sellerId)
            .eq('is_available', true)
            .order('created_at', { ascending: false }),
        ]);

        setSeller(sellerData ?? null);
        const sName =
          sellerData?.shop_name || sellerData?.full_name || 'Local Kitchen';
        setItems(
          (itemsData ?? []).map((row: any) => ({
            ...row,
            price: Number(row.price),
            seller_name: sName,
          }))
        );
      } catch (err) {
        console.error('Error loading seller shop:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [sellerId]);

  const shopTitle = seller?.shop_name || seller?.full_name || 'Kitchen Menu';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {shopTitle}
        </Text>
        <View style={{ width: 30 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Verandah.accent} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.shopBanner}>
              <Text style={styles.shopName}>{shopTitle}</Text>
              {seller?.shop_description ? (
                <Text style={styles.shopDesc}>{seller.shop_description}</Text>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <FoodCard
              item={item}
              onPress={() => router.push(`/food/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="🍽️"
              title="No items available"
              subtitle="This kitchen has no active dishes right now."
            />
          }
        />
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
    flex: 1,
    textAlign: 'center',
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
    padding: 20,
    gap: 16,
  },
  shopBanner: {
    backgroundColor: Verandah.accentSoft,
    borderRadius: 14,
    padding: 18,
    marginBottom: 4,
  },
  shopName: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 22,
    color: Verandah.textInk,
  },
  shopDesc: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    color: Verandah.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
});
