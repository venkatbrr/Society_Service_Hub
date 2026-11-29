import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';
import VegBadge from './VegBadge';

interface FoodItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_veg: boolean;
  seller_name: string;
  seller_id: string;
}

interface FoodCardProps {
  item: FoodItem;
  onPress: () => void;
}

export default function FoodCard({ item, onPress }: FoodCardProps) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderEmoji}>🍽️</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <VegBadge isVeg={item.is_veg} size={14} />
          <Text style={styles.category}>{item.category}</Text>
        </View>

        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>

        <Text style={styles.price}>₹{item.price}</Text>

        <Text style={styles.seller} numberOfLines={1}>
          {item.seller_name}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Verandah.card,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 180,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  placeholder: {
    width: '100%',
    height: 180,
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  placeholderEmoji: {
    fontSize: 48,
  },
  content: {
    padding: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  category: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 12,
    color: Verandah.textSubtle,
  },
  name: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.textInk,
    marginBottom: 4,
  },
  price: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    color: Verandah.accent,
    marginBottom: 4,
  },
  seller: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
});
