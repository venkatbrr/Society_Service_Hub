import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../../context/AuthContext';
import { Verandah } from '../../../constants/Colors';
import { supabase } from '../../../lib/supabase';
import {
  deleteLocalMenuItem,
  getLocalMenuItemById,
  saveLocalMenuItem,
} from '../../../lib/demoMenu';
import CategoryChips from '../../../components/CategoryChips';

const CATEGORIES = ['Meals', 'Snacks', 'Drinks', 'Desserts', 'Other'];

function splitIso(iso?: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: '', time: '' };
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
}

function combineDateTime(dateStr: string, timeStr: string): string | null {
  if (!dateStr.trim() || !timeStr.trim()) return null;
  const d = new Date(`${dateStr.trim()}T${timeStr.trim()}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export default function EditFoodItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Meals');
  const [isVeg, setIsVeg] = useState(true);
  const [orderLimit, setOrderLimit] = useState('');
  const [cutoffDate, setCutoffDate] = useState('');
  const [cutoffTime, setCutoffTime] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        if (id.startsWith('local-')) {
          const localItem = await getLocalMenuItemById(id);
          if (localItem) {
            setName(localItem.name ?? '');
            setDescription(localItem.description ?? '');
            setPrice(String(localItem.price ?? ''));
            setCategory(localItem.category ?? 'Meals');
            setIsVeg(Boolean(localItem.is_veg));
            setOrderLimit(localItem.order_limit ? String(localItem.order_limit) : '');
            const c = splitIso(localItem.cutoff_at);
            setCutoffDate(c.date);
            setCutoffTime(c.time);
            const del = splitIso(localItem.delivery_at);
            setDeliveryDate(del.date);
            setDeliveryTime(del.time);
            setImageUri(localItem.image_url ?? null);
          }
          setLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from('food_items')
          .select('*')
          .eq('id', id)
          .single();
        if (error) throw error;
        setName(data.name ?? '');
        setDescription(data.description ?? '');
        setPrice(String(data.price ?? ''));
        setCategory(data.category ?? 'Meals');
        setIsVeg(Boolean(data.is_veg));
        setOrderLimit(data.order_limit ? String(data.order_limit) : '');
        const c = splitIso(data.cutoff_at);
        setCutoffDate(c.date);
        setCutoffTime(c.time);
        const del = splitIso(data.delivery_at);
        setDeliveryDate(del.date);
        setDeliveryTime(del.time);
        setImageUri(data.image_url ?? null);
      } catch {
        Toast.show({ type: 'error', text1: 'Could not load item' });
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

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
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      return uri;
    }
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
    if (!id) return;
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
      let finalUrl = imageUri;
      if (imageUri && !imageUri.startsWith('http') && !id.startsWith('local-')) {
        finalUrl = await uploadImage(imageUri);
      }

      const parsedLimit = orderLimit.trim() ? parseInt(orderLimit.trim(), 10) : null;
      if (orderLimit.trim() && (isNaN(parsedLimit!) || parsedLimit! <= 0)) {
        Toast.show({ type: 'error', text1: 'Order limit must be a positive number' });
        setSaving(false);
        return;
      }
      const cutoffAt = combineDateTime(cutoffDate, cutoffTime);
      const deliveryAt = combineDateTime(deliveryDate, deliveryTime);

      if (id.startsWith('local-')) {
        const existing = await getLocalMenuItemById(id);
        await saveLocalMenuItem({
          id,
          seller_id: existing?.seller_id || profile?.id || 'local-seller',
          seller_name: existing?.seller_name || profile?.shop_name || profile?.full_name || 'My Kitchen',
          name: name.trim(),
          description: description.trim() || null,
          price: parsedPrice,
          category,
          is_veg: isVeg,
          is_available: existing?.is_available ?? true,
          order_limit: parsedLimit,
          cutoff_at: cutoffAt,
          delivery_at: deliveryAt,
          image_url: finalUrl,
          is_demo: true,
        });
        Toast.show({ type: 'success', text1: 'Changes saved!' });
        router.back();
        return;
      }

      const { error } = await supabase
        .from('food_items')
        .update({
          name: name.trim(),
          description: description.trim() || null,
          price: parsedPrice,
          category,
          is_veg: isVeg,
          order_limit: parsedLimit,
          cutoff_at: cutoffAt,
          delivery_at: deliveryAt,
          image_url: finalUrl,
        })
        .eq('id', id);

      if (error) throw error;
      Toast.show({ type: 'success', text1: 'Changes saved!' });
      router.back();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: err?.message || 'Failed to save changes' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Item', 'Are you sure you want to remove this item from your menu?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (id && id.startsWith('local-')) {
            await deleteLocalMenuItem(id);
            Toast.show({ type: 'success', text1: 'Item deleted' });
            router.back();
            return;
          }
          const { error } = await supabase.from('food_items').delete().eq('id', id);
          if (error) {
            Toast.show({ type: 'error', text1: 'Failed to delete item' });
          } else {
            Toast.show({ type: 'success', text1: 'Item deleted' });
            router.back();
          }
        },
      },
    ]);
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Verandah.textInk} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Food Item</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={32} color={Verandah.textSecondary} />
              <Text style={styles.imagePlaceholderText}>Change Food Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>Item Name *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Item name"
          placeholderTextColor={Verandah.textSubtle}
        />

        <Text style={styles.label}>Price (₹) *</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={setPrice}
          placeholder="Price"
          placeholderTextColor={Verandah.textSubtle}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          placeholder="Description"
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
          <Text style={styles.submitBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Delete Item</Text>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  deleteBtn: {
    borderWidth: 1,
    borderColor: Verandah.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  deleteBtnText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.danger,
  },
});
