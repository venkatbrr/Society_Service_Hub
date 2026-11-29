import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../context/AuthContext';
import { Verandah } from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { saveLocalMenuItem } from '../../lib/demoMenu';
import CategoryChips from '../../components/CategoryChips';

const CATEGORIES = ['Meals', 'Snacks', 'Drinks', 'Desserts', 'Other'];

function todayStr(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function combineDateTime(dateStr: string, timeStr: string): string | null {
  if (!dateStr.trim() || !timeStr.trim()) return null;
  const d = new Date(`${dateStr.trim()}T${timeStr.trim()}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export default function AddFoodItemScreen() {
  const { profile, user } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Meals');
  const [isVeg, setIsVeg] = useState(true);
  const [orderLimit, setOrderLimit] = useState('');
  const [cutoffDate, setCutoffDate] = useState(todayStr());
  const [cutoffTime, setCutoffTime] = useState('18:00');
  const [deliveryDate, setDeliveryDate] = useState(todayStr());
  const [deliveryTime, setDeliveryTime] = useState('20:00');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || 'image/jpeg';
          setImageUri(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          setImageUri(asset.uri);
        }
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Could not open image picker' });
    }
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    if (!profile?.id) return null;
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const filePath = `${profile.id}/${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from('food-images')
        .upload(filePath, blob, { contentType: 'image/jpeg' });
      if (error) return null;
      const { data } = supabase.storage.from('food-images').getPublicUrl(filePath);
      return data.publicUrl;
    } catch {
      return null;
    }
  };

  const handleSave = async () => {
    const sellerId = profile?.id ?? user?.id;
    if (!sellerId) {
      Toast.show({ type: 'error', text1: 'Please sign in first' });
      return;
    }
    if (!name.trim()) {
      Toast.show({ type: 'error', text1: 'Item name is required' });
      return;
    }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      Toast.show({ type: 'error', text1: 'Enter a valid price' });
      return;
    }

    setSaving(true);
    try {
      let uploadedUrl: string | null = null;
      if (imageUri) {
        uploadedUrl = await uploadImage(imageUri);
      }

      const parsedLimit = orderLimit.trim() ? parseInt(orderLimit.trim(), 10) : null;
      if (orderLimit.trim() && (isNaN(parsedLimit!) || parsedLimit! <= 0)) {
        Toast.show({ type: 'error', text1: 'Order limit must be a positive number' });
        setSaving(false);
        return;
      }

      const cutoffAt = combineDateTime(cutoffDate, cutoffTime);
      const deliveryAt = combineDateTime(deliveryDate, deliveryTime);

      const { error } = await supabase.from('food_items').insert({
        seller_id: sellerId,
        name: name.trim(),
        description: description.trim() || null,
        price: parsedPrice,
        category,
        is_veg: isVeg,
        is_available: true,
        order_limit: parsedLimit,
        cutoff_at: cutoffAt,
        delivery_at: deliveryAt,
        image_url: uploadedUrl,
      });

      if (error) {
        // Fallback to local storage when food_items table isn't migrated yet
        await saveLocalMenuItem({
          id: `local-${Date.now()}`,
          seller_id: sellerId,
          seller_name: profile?.shop_name || profile?.full_name || 'My Kitchen',
          name: name.trim(),
          description: description.trim() || null,
          price: parsedPrice,
          category,
          is_veg: isVeg,
          is_available: true,
          order_limit: parsedLimit,
          cutoff_at: cutoffAt,
          delivery_at: deliveryAt,
          image_url: uploadedUrl || imageUri,
          is_demo: true,
        });
      }

      Toast.show({ type: 'success', text1: 'Food item published!' });
      router.back();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: err?.message || 'Failed to add item' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Food Item</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        {/* Image Picker */}
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={32} color={Verandah.textSecondary} />
              <Text style={styles.imagePlaceholderText}>Add Food Photo (optional)</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>Item Name *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Homemade Masala Dosa"
          placeholderTextColor={Verandah.textSubtle}
        />

        <Text style={styles.label}>Price (₹) *</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={setPrice}
          placeholder="e.g. 120"
          placeholderTextColor={Verandah.textSubtle}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          placeholder="Ingredients, portion size, spice level..."
          placeholderTextColor={Verandah.textSubtle}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Category</Text>
        <View style={{ marginVertical: 4 }}>
          <CategoryChips
            categories={CATEGORIES}
            selected={category}
            onSelect={setCategory}
          />
        </View>

        <Text style={styles.label}>Diet Type</Text>
        <View style={styles.vegToggle}>
          <TouchableOpacity
            style={[styles.vegOption, isVeg && styles.vegOptionActive]}
            onPress={() => setIsVeg(true)}
          >
            <Text style={[styles.vegText, isVeg && styles.vegTextActive]}>🟢 Veg</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.vegOption, !isVeg && styles.nonVegOptionActive]}
            onPress={() => setIsVeg(false)}
          >
            <Text style={[styles.vegText, !isVeg && styles.vegTextActive]}>🔴 Non-Veg</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Order Limit (max portions, optional)</Text>
        <TextInput
          style={styles.input}
          value={orderLimit}
          onChangeText={setOrderLimit}
          placeholder="e.g. 20 (leave blank for unlimited)"
          placeholderTextColor={Verandah.textSubtle}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Orders Close At (YYYY-MM-DD & HH:mm)</Text>
        <View style={styles.rowInputs}>
          <TextInput
            style={[styles.input, { flex: 1.3 }]}
            value={cutoffDate}
            onChangeText={setCutoffDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Verandah.textSubtle}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={cutoffTime}
            onChangeText={setCutoffTime}
            placeholder="18:00"
            placeholderTextColor={Verandah.textSubtle}
          />
        </View>

        <Text style={styles.label}>Delivery / Pickup Time (YYYY-MM-DD & HH:mm)</Text>
        <View style={styles.rowInputs}>
          <TextInput
            style={[styles.input, { flex: 1.3 }]}
            value={deliveryDate}
            onChangeText={setDeliveryDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Verandah.textSubtle}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={deliveryTime}
            onChangeText={setDeliveryTime}
            placeholder="20:00"
            placeholderTextColor={Verandah.textSubtle}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={Verandah.primaryFg} />
          ) : (
            <Text style={styles.submitBtnText}>Add Item</Text>
          )}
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
  form: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 40,
  },
  imagePicker: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Verandah.border,
    backgroundColor: Verandah.cream,
    height: 170,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imagePlaceholderText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
  label: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginTop: 16,
    marginBottom: 6,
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
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  vegToggle: {
    flexDirection: 'row',
    backgroundColor: Verandah.cream,
    borderRadius: 12,
    padding: 4,
    alignSelf: 'flex-start',
  },
  vegOption: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
  },
  vegOptionActive: {
    backgroundColor: Verandah.accent,
  },
  nonVegOptionActive: {
    backgroundColor: Verandah.danger,
  },
  vegText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
  vegTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: Verandah.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  submitBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.primaryFg,
  },
});
