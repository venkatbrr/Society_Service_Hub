import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Verandah } from '../constants/Colors';

interface QuantitySelectorProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
}

export default function QuantitySelector({
  quantity,
  onIncrement,
  onDecrement,
  min = 0,
  max = 99,
}: QuantitySelectorProps) {
  const isMinDisabled = quantity <= min;
  const isMaxDisabled = quantity >= max;

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, isMinDisabled && styles.buttonDisabled]}
        onPress={onDecrement}
        disabled={isMinDisabled}
      >
        <Text style={[styles.buttonText, isMinDisabled && styles.buttonTextDisabled]}>−</Text>
      </Pressable>

      <Text style={styles.quantity}>{quantity}</Text>

      <Pressable
        style={[styles.button, isMaxDisabled && styles.buttonDisabled]}
        onPress={onIncrement}
        disabled={isMaxDisabled}
      >
        <Text style={[styles.buttonText, isMaxDisabled && styles.buttonTextDisabled]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  button: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Verandah.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.35,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'PlusJakartaSans-Bold',
    lineHeight: 20,
  },
  buttonTextDisabled: {
    color: '#FFFFFF',
  },
  quantity: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 16,
    color: Verandah.textInk,
    minWidth: 24,
    textAlign: 'center',
  },
});
