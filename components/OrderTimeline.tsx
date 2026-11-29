import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';

type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

interface OrderTimelineProps {
  status: OrderStatus;
}

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready for Pickup' },
  { key: 'delivered', label: 'Delivered' },
];

const STATUS_ORDER: Record<string, number> = {
  placed: 0,
  accepted: 1,
  preparing: 2,
  ready: 3,
  delivered: 4,
};

export default function OrderTimeline({ status }: OrderTimelineProps) {
  const isCancelled = status === 'cancelled';
  const currentIndex = STATUS_ORDER[status] ?? -1;

  return (
    <View style={styles.container}>
      {STEPS.map((step, index) => {
        const isCompleted = !isCancelled && index < currentIndex;
        const isCurrent = !isCancelled && index === currentIndex;
        const isFuture = !isCancelled && index > currentIndex;
        const isLast = index === STEPS.length - 1;

        let dotStyle = styles.dotFuture;
        let dotContent: React.ReactNode = null;
        let labelStyle = styles.labelFuture;
        let lineColor = Verandah.border;

        if (isCancelled) {
          dotStyle = index === 0 ? styles.dotCancelled : styles.dotFuture;
          dotContent = index === 0 ? <Text style={styles.checkText}>✕</Text> : null;
          labelStyle = index === 0 ? styles.labelCancelled : styles.labelFuture;
        } else if (isCompleted) {
          dotStyle = styles.dotCompleted;
          dotContent = <Text style={styles.checkText}>✓</Text>;
          labelStyle = styles.labelCompleted;
          lineColor = Verandah.accent;
        } else if (isCurrent) {
          dotStyle = styles.dotCurrent;
          labelStyle = styles.labelCurrent;
        }

        return (
          <View key={step.key} style={styles.stepRow}>
            <View style={styles.dotColumn}>
              <View style={[styles.dot, dotStyle]}>{dotContent}</View>
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    { backgroundColor: isCompleted ? Verandah.accent : Verandah.border },
                  ]}
                />
              )}
            </View>
            <Text style={[styles.label, labelStyle]}>
              {isCancelled && index === 0 ? 'Cancelled' : step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const DOT_SIZE = 24;

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dotColumn: {
    alignItems: 'center',
    width: DOT_SIZE,
    marginRight: 14,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: Verandah.accent,
  },
  dotCurrent: {
    backgroundColor: Verandah.accent,
    borderWidth: 3,
    borderColor: Verandah.accentSoft,
  },
  dotFuture: {
    backgroundColor: Verandah.border,
  },
  dotCancelled: {
    backgroundColor: Verandah.danger,
  },
  checkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans-Bold',
  },
  line: {
    width: 2,
    height: 28,
  },
  label: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 14,
    marginTop: 3,
  },
  labelCompleted: {
    color: Verandah.accent,
  },
  labelCurrent: {
    color: Verandah.textInk,
    fontFamily: 'PlusJakartaSans-SemiBold',
  },
  labelFuture: {
    color: Verandah.textSubtle,
  },
  labelCancelled: {
    color: Verandah.danger,
    fontFamily: 'PlusJakartaSans-SemiBold',
  },
});
