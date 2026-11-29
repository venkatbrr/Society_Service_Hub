import React from 'react';
import { View, StyleSheet } from 'react-native';

interface VegBadgeProps {
  isVeg: boolean;
  size?: number;
}

export default function VegBadge({ isVeg, size = 16 }: VegBadgeProps) {
  const color = isVeg ? '#22C55E' : '#EF4444';
  const dotSize = size * 0.45;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.2,
          borderColor: color,
        },
      ]}
    >
      <View
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: dotSize / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
