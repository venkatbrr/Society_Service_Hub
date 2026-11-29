import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';

export default function ProfileScreen() {
  const { profile, isSeller, user, signOut, setSellerMode } = useAuth();
  const router = useRouter();
  const [toggling, setToggling] = useState(false);

  const initials = (profile?.full_name || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleToggle = async (newIsSeller: boolean) => {
    if (newIsSeller === isSeller || toggling) return;
    setToggling(true);
    try {
      await setSellerMode(newIsSeller);
      Toast.show({
        type: 'success',
        text1: newIsSeller ? 'Switched to Seller mode' : 'Switched to Buyer mode',
      });
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to switch mode' });
    } finally {
      setToggling(false);
    }
  };

  const handleSignOut = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to sign out?')) {
        void signOut();
      }
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Profile</Text>

        {/* User Info Card */}
        <View style={styles.userCard}>
          <View style={styles.userRow}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.userMeta}>
              <Text style={styles.userName}>{profile?.full_name || 'Food Lover'}</Text>
              <Text style={styles.userSub}>
                {profile?.phone_number || user?.email || 'No contact info'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.editProfileBtn}
            onPress={() => router.push('/profile/edit')}
          >
            <Ionicons name="create-outline" size={16} color={Verandah.accent} />
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Seller / Buyer Toggle */}
        <View style={styles.toggleSection}>
          <Text style={styles.toggleLabel}>Active Mode</Text>
          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[styles.toggleOption, !isSeller && styles.toggleOptionActive]}
              onPress={() => handleToggle(false)}
              disabled={toggling}
            >
              <Text style={[styles.toggleText, !isSeller && styles.toggleTextActive]}>
                🛒 Buyer
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleOption, isSeller && styles.toggleOptionActive]}
              onPress={() => handleToggle(true)}
              disabled={toggling}
            >
              <Text style={[styles.toggleText, isSeller && styles.toggleTextActive]}>
                🏪 Seller
              </Text>
            </TouchableOpacity>
          </View>
          {toggling && (
            <ActivityIndicator size="small" color={Verandah.accent} style={{ marginTop: 8 }} />
          )}
        </View>

        {/* Shop Info Card (when Seller) */}
        {isSeller && (
          <TouchableOpacity
            style={styles.shopCard}
            onPress={() => router.push('/profile/edit')}
          >
            {profile?.shop_name ? (
              <View>
                <Text style={styles.shopName}>{profile.shop_name}</Text>
                <Text style={styles.shopDesc} numberOfLines={2}>
                  {profile.shop_description || 'Tap to add a short description for your kitchen.'}
                </Text>
              </View>
            ) : (
              <View style={styles.setupShopRow}>
                <Text style={styles.setupShopText}>Set up your shop details →</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {/* Menu Items */}
        <View style={styles.menuList}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => router.push('/orders')}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="receipt-outline" size={20} color={Verandah.textInk} />
              <Text style={styles.menuLabel}>My Orders</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Verandah.textSubtle} />
          </TouchableOpacity>

          {isSeller && (
            <>
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/seller/menu')}
              >
                <View style={styles.menuLeft}>
                  <Ionicons name="restaurant-outline" size={20} color={Verandah.textInk} />
                  <Text style={styles.menuLabel}>Manage Menu</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Verandah.textSubtle} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/seller/orders')}
              >
                <View style={styles.menuLeft}>
                  <Ionicons name="list-outline" size={20} color={Verandah.textInk} />
                  <Text style={styles.menuLabel}>Shop Orders</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Verandah.textSubtle} />
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => router.push('/legal')}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="document-text-outline" size={20} color={Verandah.textInk} />
              <Text style={styles.menuLabel}>Legal</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Verandah.textSubtle} />
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Verandah.surface,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 26,
    color: Verandah.textInk,
    marginTop: 12,
    marginBottom: 16,
  },
  userCard: {
    backgroundColor: Verandah.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Verandah.border,
    ...Verandah.shadowCard,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Verandah.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 20,
    color: '#FFFFFF',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 18,
    color: Verandah.textInk,
  },
  userSub: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 2,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Verandah.border,
  },
  editProfileText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.accent,
  },
  toggleSection: {
    alignItems: 'center',
    marginVertical: 24,
  },
  toggleLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: Verandah.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Verandah.cream,
    borderRadius: 28,
    padding: 4,
  },
  toggleOption: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  toggleOptionActive: {
    backgroundColor: Verandah.primary,
  },
  toggleText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.textSecondary,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  shopCard: {
    backgroundColor: Verandah.accentSoft,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(15, 110, 86, 0.15)',
  },
  shopName: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    color: Verandah.textInk,
  },
  shopDesc: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 4,
  },
  setupShopRow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  setupShopText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.accent,
  },
  menuList: {
    gap: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Verandah.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 15,
    color: Verandah.textInk,
  },
  signOutBtn: {
    marginTop: 28,
    borderWidth: 1,
    borderColor: Verandah.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  signOutText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.danger,
  },
});
