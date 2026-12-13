import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import EmptyState from '../../components/EmptyState';
import MenuItemRow from '../../components/MenuItemRow';
import PullToRefresh from '../../components/PullToRefresh';
import RepublishModal from '../../components/RepublishModal';
import { Verandah } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { getLocalMenuItems, saveLocalMenuItem } from '../../lib/demoMenu';
import { supabase } from '../../lib/supabase';
import { shareMenuToWhatsApp } from '../../lib/whatsappShare';

export default function SellerMenuScreen() {
  const { profile, user } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [republishTarget, setRepublishTarget] = useState<any | null>(null);

  const fetchMenu = useCallback(async () => {
    const sellerId = profile?.id ?? user?.id;
    if (!sellerId) {
      setLoading(false);
      return;
    }
    try {
      const [{ data }, localItems] = await Promise.all([
        supabase
          .from('food_items')
          .select('*')
          .eq('seller_id', sellerId)
          .order('created_at', { ascending: false }),
        getLocalMenuItems(sellerId),
      ]);

      const dbItems = (data ?? []).map((row: any) => ({
        ...row,
        price: Number(row.price),
      }));
      setItems([...localItems, ...dbItems]);
    } catch (err) {
      console.error('Error loading menu:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchMenu();
    }, [fetchMenu])
  );

  const handleToggle = async (item: any) => {
    const nextVal = !item.is_available;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_available: nextVal } : i))
    );
    if (String(item.id).startsWith('local-')) {
      await saveLocalMenuItem({ ...item, is_available: nextVal });
      return;
    }
    const { error } = await supabase
      .from('food_items')
      .update({ is_available: nextVal })
      .eq('id', item.id);

    if (error) {
      setItems((prev) =>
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

    const updated = { ...item, is_available: true, cutoff_at: cutoffAt, delivery_at: deliveryAt };
    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));

    if (String(item.id).startsWith('local-')) {
      await saveLocalMenuItem(updated);
    } else {
      await supabase
        .from('food_items')
        .update({ is_available: true, cutoff_at: cutoffAt, delivery_at: deliveryAt })
        .eq('id', item.id);
    }
    Toast.show({
      type: 'success',
      text1: 'Republished!',
      text2: 'Closing and delivery times updated.',
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Menu</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={styles.waIconBtn}
            onPress={() =>
              shareMenuToWhatsApp({
                shopName: profile?.shop_name || profile?.full_name || 'My Kitchen',
                sellerId: profile?.id || 'local',
                items,
              })
            }
          >
            <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerAddBtn}
            onPress={() => router.push('/seller/add-item')}
          >
            <Ionicons name="add" size={18} color={Verandah.primaryFg} />
            <Text style={styles.headerAddText}>Add</Text>
          </TouchableOpacity>
        </View>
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
            fetchMenu();
          }}
        >
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchMenu();
                }}
              />
            }
            renderItem={({ item }) => (
              <MenuItemRow
                item={item}
                onEdit={() => router.push(`/seller/edit-item/${item.id}`)}
                onToggleAvailability={() => handleToggle(item)}
                onRepublish={() => setRepublishTarget(item)}
              />
            )}
            ListEmptyComponent={
              <EmptyState
                icon="🍽️"
                title="No items yet"
                subtitle="Add your first food item to start taking orders!"
              />
            }
          />
        </PullToRefresh>
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/seller/add-item')}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      <RepublishModal
        visible={!!republishTarget}
        itemName={republishTarget?.name ?? ''}
        onClose={() => setRepublishTarget(null)}
        onConfirm={handleRepublishConfirm}
      />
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
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 2,
  },
  waIconBtn: {
    backgroundColor: '#25D366',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAddText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.primaryFg,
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
    paddingVertical: 12,
    paddingBottom: 90,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Verandah.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Verandah.shadowRaised,
  },
});
