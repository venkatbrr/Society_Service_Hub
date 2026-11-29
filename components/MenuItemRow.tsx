import React from 'react';
import { View, Text, Image, Switch, Pressable, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';
import VegBadge from './VegBadge';

interface MenuItem {
  id: string;
  name: string;
  price: number;
  is_veg: boolean;
  is_available: boolean;
  image_url: string | null;
}

interface MenuItemRowProps {
  item: MenuItem;
  onEdit: () => void;
  onToggleAvailability: () => void;
  onRepublish?: () => void;
}

export default function MenuItemRow({
  item,
  onEdit,
  onToggleAvailability,
  onRepublish,
}: MenuItemRowProps) {
  return (
    <View style={[styles.row, !item.is_available && styles.rowUnavailable]}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.thumbnail} resizeMode="cover" />
      ) : (
        <View style={[styles.thumbnail, styles.thumbPlaceholder]}>
          <Text style={styles.thumbEmoji}>🍽️</Text>
        </View>
      )}

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <VegBadge isVeg={item.is_veg} size={14} />
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <Text style={styles.price}>₹{item.price}</Text>
      </View>

      <Switch
        value={item.is_available}
        onValueChange={onToggleAvailability}
        trackColor={{ false: Verandah.border, true: Verandah.accentSoft }}
        thumbColor={item.is_available ? Verandah.accent : Verandah.textSubtle}
      />

      {onRepublish && (
        <Pressable
          style={[
            styles.republishButton,
            !item.is_available && styles.republishButtonDisabled,
          ]}
          onPress={onRepublish}
          disabled={!item.is_available}
        >
          <Text
            style={[
              styles.republishText,
              !item.is_available && styles.republishTextDisabled,
            ]}
          >
            ↻ Republish
          </Text>
        </Pressable>
      )}

      <Pressable style={styles.editButton} onPress={onEdit}>
        <Text style={styles.editIcon}>✏️</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Verandah.card,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  rowUnavailable: {
    opacity: 0.55,
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  thumbPlaceholder: {
    backgroundColor: Verandah.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 22,
  },
  info: {
    flex: 1,
    marginRight: 10,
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
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.accent,
  },
  editButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  republishButton: {
    backgroundColor: Verandah.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  republishButtonDisabled: {
    backgroundColor: Verandah.cream,
    opacity: 0.5,
  },
  republishText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    color: Verandah.accent,
  },
  republishTextDisabled: {
    color: Verandah.textSubtle,
  },
  editIcon: {
    fontSize: 18,
  },
});
