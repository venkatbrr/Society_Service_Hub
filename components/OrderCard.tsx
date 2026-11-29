import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';

interface Order {
  id: string;
  status: string;
  total_amount: number;
  created_at: string;
  seller_name?: string;
  buyer_name?: string;
  item_count: number;
}

interface OrderCardProps {
  order: Order;
  onPress: () => void;
  isSeller?: boolean;
}

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  placed: { bg: '#FFF8E1', text: '#F59E0B' },
  accepted: { bg: '#E1F5EE', text: '#0F6E56' },
  preparing: { bg: '#E0F2FE', text: '#0284C7' },
  ready: { bg: '#E1F5EE', text: '#16A34A' },
  delivered: { bg: '#F0FDF4', text: '#15803D' },
  cancelled: { bg: '#FEF2F2', text: '#A32D2D' },
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrderCard({ order, onPress, isSeller = false }: OrderCardProps) {
  const shortId = order.id.slice(-8).toUpperCase();
  const statusStyle = STATUS_COLORS[order.status] ?? { bg: Verandah.cream, text: Verandah.textSecondary };
  const displayName = isSeller ? order.buyer_name : order.seller_name;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.topRow}>
        <Text style={styles.orderId}>#{shortId}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Text>
        </View>
      </View>

      <Text style={styles.date}>{formatDate(order.created_at)}</Text>

      <View style={styles.bottomRow}>
        <View style={styles.infoGroup}>
          {displayName ? (
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
          ) : null}
          <Text style={styles.itemCount}>
            {order.item_count} item{order.item_count !== 1 ? 's' : ''}
          </Text>
        </View>
        <Text style={styles.total}>₹{order.total_amount}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Verandah.card,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: Verandah.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderId: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    color: Verandah.textInk,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
  },
  date: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 12,
    color: Verandah.textSubtle,
    marginBottom: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  infoGroup: {
    flex: 1,
    marginRight: 12,
  },
  name: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 14,
    color: Verandah.textInk,
    marginBottom: 2,
  },
  itemCount: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    color: Verandah.textSecondary,
  },
  total: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    color: Verandah.accent,
  },
});
