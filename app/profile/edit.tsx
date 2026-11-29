import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';

export default function EditProfileScreen() {
  const { profile, user, isSeller, refreshProfile } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phone_number ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [shopName, setShopName] = useState(profile?.shop_name ?? '');
  const [shopDescription, setShopDescription] = useState(profile?.shop_description ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const userId = profile?.id ?? user?.id;
    if (!userId) {
      Toast.show({ type: 'error', text1: 'Please sign in again to edit your profile' });
      return;
    }
    if (!fullName.trim()) {
      Toast.show({ type: 'error', text1: 'Full name is required' });
      return;
    }

    setSaving(true);
    try {
      const updates: Record<string, any> = {
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim() || null,
        address: address.trim() || null,
      };
      if (isSeller) {
        updates.shop_name = shopName.trim() || null;
        updates.shop_description = shopDescription.trim() || null;
      }

      let { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);

      // If food-ordering columns aren't migrated yet, save base profile fields
      if (error) {
        const baseFallback = await supabase
          .from('profiles')
          .update({
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim() || null,
          })
          .eq('id', userId);
        if (baseFallback.error) throw baseFallback.error;
        Toast.show({
          type: 'info',
          text1: 'Name & phone saved',
          text2: 'Push DB migration to also save address & shop details.',
        });
      } else {
        Toast.show({ type: 'success', text1: 'Profile updated' });
      }
      await refreshProfile();
      router.back();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: err?.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color={Verandah.accent} />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Your full name"
          placeholderTextColor={Verandah.textSubtle}
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          placeholder="e.g. 9876543210"
          placeholderTextColor={Verandah.textSubtle}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Delivery / Pickup Address</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={address}
          onChangeText={setAddress}
          placeholder="Flat / House no, Building, Street..."
          placeholderTextColor={Verandah.textSubtle}
          multiline
          numberOfLines={3}
        />

        {isSeller && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Seller Shop Details</Text>

            <Text style={styles.label}>Shop / Kitchen Name</Text>
            <TextInput
              style={styles.input}
              value={shopName}
              onChangeText={setShopName}
              placeholder="e.g. Grandma's Kitchen"
              placeholderTextColor={Verandah.textSubtle}
            />

            <Text style={styles.label}>Shop Description</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={shopDescription}
              onChangeText={setShopDescription}
              placeholder="Tell buyers what you specialize in..."
              placeholderTextColor={Verandah.textSubtle}
              multiline
              numberOfLines={3}
            />
          </>
        )}

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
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
  saveText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.accent,
  },
  form: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    backgroundColor: Verandah.card,
    borderWidth: 1,
    borderColor: Verandah.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 15,
    color: Verandah.textInk,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  divider: {
    height: 1,
    backgroundColor: Verandah.border,
    marginVertical: 22,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    color: Verandah.textInk,
  },
  saveBtn: {
    backgroundColor: Verandah.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 28,
  },
  saveBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.primaryFg,
  },
});
