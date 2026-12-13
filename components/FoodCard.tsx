import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  order_limit?: number | null;
  cutoff_at?: string | null;
  delivery_at?: string | null;
}

function formatShortTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

interface FoodCardProps {
  item: FoodItem;
  onPress: () => void;
  onDelete?: () => void;
  style?: any;
}

export default function FoodCard({ item, onPress, onDelete, style }: FoodCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        style,
      ]}
      onPress={onPress}
    >
      <View style={styles.imageWrap}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderEmoji}>🍽️</Text>
          </View>
        )}
        <View style={styles.categoryPill}>
          <Text style={styles.categoryPillText}>{item.category}</Text>
        </View>
        <View style={styles.vegFloat}>
          <VegBadge isVeg={item.is_veg} size={16} />
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>

        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        {(item.order_limit || item.cutoff_at || item.delivery_at) && (
          <View style={styles.metaStrip}>
            {item.order_limit ? (
              <Text style={styles.metaChip}>Max {item.order_limit} portions</Text>
            ) : null}
            {item.cutoff_at ? (
              <Text style={styles.metaChip}>Closes {formatShortTime(item.cutoff_at)}</Text>
            ) : null}
            {item.delivery_at ? (
              <Text style={styles.metaChip}>Delivery {formatShortTime(item.delivery_at)}</Text>
            ) : null}
          </View>
        )}

        <View style={styles.footerRow}>
          <View style={styles.sellerRow}>
            <Ionicons name="storefront-outline" size={13} color={Verandah.textSecondary} />
            <Text style={styles.sellerName} numberOfLines={1}>
              {item.seller_name}
            </Text>
          </View>

          <View style={styles.footerActions}>
            {onDelete ? (
              <Pressable
                style={styles.deleteBtn}
                onPress={(e) => {
                  e.stopPropagation?.();
                  onDelete();
                }}
                hitSlop={8}
                accessibilityLabel={`Delete ${item.name}`}
              >
                <Ionicons name="trash-outline" size={16} color="#DC2626" />
              </Pressable>
            ) : null}
            <View style={styles.priceBadge}>
              <Text style={styles.price}>₹{item.price}</Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Verandah.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Verandah.border,
    ...Verandah.shadowCard,
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  imageWrap: {
    position: 'relative',
    width: '100%',
    height: 190,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 48,
  },
  categoryPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15, 55, 50, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  categoryPillText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  vegFloat: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 5,
    borderRadius: 8,
  },
  content: {
    padding: 16,
  },
  name: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 17,
    color: Verandah.textInk,
  },
  description: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
    lineHeight: 19,
    marginTop: 5,
  },
  metaStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metaChip: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: Verandah.goldInk,
    backgroundColor: Verandah.cautionSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Verandah.border,
    gap: 8,
  },
  sellerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sellerName: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: Verandah.textSecondary,
    flex: 1,
  },
  priceBadge: {
    backgroundColor: Verandah.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  price: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    color: Verandah.accent,
  },
});
