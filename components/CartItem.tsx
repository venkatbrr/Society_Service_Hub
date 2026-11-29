import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';
import VegBadge from './VegBadge';
import QuantitySelector from './QuantitySelector';

interface CartItemData {
  food_item_id: string;
  name: string;
  price: number;
  quantity: number;
  is_veg: boolean;
  image_url: string | null;
}

interface CartItemProps {
  item: CartItemData;
  onUpdateQuantity: (qty: number) => void;
  onRemove: () => void;
}

export default function CartItem({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  const subtotal = item.price * item.quantity;

  return (
    <View style={styles.row}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.imageEmoji}>🍽️</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.nameRow}>
          <VegBadge isVeg={item.is_veg} size={14} />
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
        </View>

        <Text style={styles.price}>₹{item.price}</Text>

        <View style={styles.bottomRow}>
          <QuantitySelector
            quantity={item.quantity}
            onIncrement={() => onUpdateQuantity(item.quantity + 1)}
            onDecrement={() => onUpdateQuantity(item.quantity - 1)}
            min={1}
            max={99}
          />
          <Text style={styles.subtotal}>₹{subtotal}</Text>
        </View>
      </View>

      <Pressable style={styles.removeButton} onPress={onRemove}>
        <Text style={styles.removeText}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: Verandah.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  imagePlaceholder: {
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageEmoji: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  name: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 15,
    color: Verandah.textInk,
    flexShrink: 1,
  },
  price: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subtotal: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    color: Verandah.accent,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Verandah.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  removeText: {
    fontSize: 14,
    color: Verandah.danger,
    fontFamily: 'PlusJakartaSans-Bold',
  },
});
