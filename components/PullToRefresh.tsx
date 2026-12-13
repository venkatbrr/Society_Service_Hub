import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { Verandah } from '../constants/Colors';

interface PullToRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
}

const TRIGGER_THRESHOLD = 56;
const MAX_PULL = 88;

function isScrolledToTop(root: HTMLElement): boolean {
  if (typeof window !== 'undefined' && window.scrollY > 1) return false;
  const scrollables = root.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < scrollables.length; i++) {
    const el = scrollables[i];
    if (el.scrollHeight > el.clientHeight + 2 && el.scrollTop > 1) {
      return false;
    }
  }
  return root.scrollTop <= 1;
}

export default function PullToRefresh({
  refreshing,
  onRefresh,
  children,
}: PullToRefreshProps) {
  const containerRef = useRef<View>(null);
  const [pullY, setPullY] = useState(0);
  const pullYRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);
  const refreshingRef = useRef(refreshing);

  onRefreshRef.current = onRefresh;
  refreshingRef.current = refreshing;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = containerRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return;

    let startY: number | null = null;

    const handleTouchStart = (e: TouchEvent) => {
      if (refreshingRef.current || e.touches.length !== 1) {
        startY = null;
        return;
      }
      if (isScrolledToTop(node)) {
        startY = e.touches[0].clientY;
      } else {
        startY = null;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (startY === null || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - startY;
      if (dy <= 0) {
        if (pullYRef.current !== 0) {
          pullYRef.current = 0;
          setPullY(0);
        }
        return;
      }
      if (!isScrolledToTop(node)) {
        startY = null;
        pullYRef.current = 0;
        setPullY(0);
        return;
      }
      const damped = Math.min(dy * 0.45, MAX_PULL);
      pullYRef.current = damped;
      setPullY(damped);
    };

    const handleTouchEnd = () => {
      if (startY === null) return;
      startY = null;
      const pulled = pullYRef.current;
      pullYRef.current = 0;
      setPullY(0);
      if (pulled >= TRIGGER_THRESHOLD && !refreshingRef.current) {
        onRefreshRef.current();
      }
    };

    node.addEventListener('touchstart', handleTouchStart, { passive: true });
    node.addEventListener('touchmove', handleTouchMove, { passive: true });
    node.addEventListener('touchend', handleTouchEnd, { passive: true });
    node.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      node.removeEventListener('touchstart', handleTouchStart);
      node.removeEventListener('touchmove', handleTouchMove);
      node.removeEventListener('touchend', handleTouchEnd);
      node.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);

  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  const showBanner = refreshing || pullY > 12;

  return (
    <View ref={containerRef} style={styles.container}>
      {showBanner && (
        <View
          style={[
            styles.banner,
            { height: refreshing ? 40 : Math.max(28, pullY * 0.65) },
          ]}
        >
          {refreshing ? (
            <>
              <ActivityIndicator size="small" color={Verandah.accent} />
              <Text style={styles.bannerText}>Refreshing...</Text>
            </>
          ) : (
            <Text style={styles.bannerText}>
              {pullY >= TRIGGER_THRESHOLD ? 'Release to refresh' : 'Pull down to refresh'}
            </Text>
          )}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Verandah.surface,
    borderBottomWidth: 1,
    borderBottomColor: Verandah.border,
  },
  bannerText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: Verandah.textSecondary,
  },
});
