import React, { useEffect } from 'react';
import { Platform, StatusBar } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { Verandah } from '../constants/Colors';

// Keep splash screen visible while loading resources
SplashScreen.preventAutoHideAsync();

const NATIVE_FONTS = {
  'Instrument Serif': require('../assets/fonts/InstrumentSerif-Regular.ttf'),
  'InstrumentSerif-Regular': require('../assets/fonts/InstrumentSerif-Regular.ttf'),
  'InstrumentSerif-Italic': require('../assets/fonts/InstrumentSerif-Italic.ttf'),
  'Plus Jakarta Sans': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
  'PlusJakartaSans-Regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
  'PlusJakartaSans-Medium': require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
  'PlusJakartaSans-SemiBold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
  'PlusJakartaSans-Bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
  'PlusJakartaSans-ExtraBold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
};

// Load web fonts at module level
if (Platform.OS === 'web') {
  const { ensureWebFonts } = require('../lib/webFonts');
  ensureWebFonts();
}

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const publicRoutes = ['login', 'login-phone', 'forgot-password', 'legal'];
    const currentSegment = String(segments[0] ?? '');
    const isPublic = publicRoutes.includes(currentSegment);

    if (!session && !isPublic) {
      router.replace('/login');
    } else if (session && (currentSegment === 'login' || currentSegment === 'login-phone')) {
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments, router]);

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={Verandah.surface} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Verandah.surface },
        }}
      />
      <Toast />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = Font.useFonts(NATIVE_FONTS);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
