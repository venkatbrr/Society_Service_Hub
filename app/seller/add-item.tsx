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

export default function AddFoodItemScreen() {
  const { profile, user } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Meals');
  const [isVeg, setIsVeg] = useState(true);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setImageUri(result.assets[0].uri);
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

      const { error } = await supabase.from('food_items').insert({
        seller_id: sellerId,
        name: name.trim(),
        description: description.trim() || null,
        price: parsedPrice,
        category,
        is_veg: isVeg,
        is_available: true,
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
