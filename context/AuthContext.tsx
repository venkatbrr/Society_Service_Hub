import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Row shape returned from the `profiles` table for a food-ordering user. */
export type UserProfile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone_number: string | null;
  is_seller: boolean;
  shop_name: string | null;
  shop_description: string | null;
  shop_image_url: string | null;
  address: string | null;
  created_at: string | null;
};

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  /** Convenience flag derived from `profile.is_seller`. */
  isSeller: boolean;
  isLoading: boolean;
  /** Re-fetch the profile row from the database. */
  refreshProfile: () => Promise<void>;
  /** Toggle seller/buyer mode (persists to DB when migrated, and updates local state). */
  setSellerMode: (nextIsSeller: boolean) => Promise<void>;
  /** Sign out, reset all state, and redirect to /login on web. */
  signOut: () => Promise<void>;
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  isSeller: false,
  isLoading: true,
  refreshProfile: async () => { },
  setSellerMode: async () => { },
  signOut: async () => { },
});

export const useAuth = () => useContext(AuthContext);

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Explicit column list for the `profiles` SELECT.
 *
 * Using `select('*')` may fail if column-level grants are in place, so we
 * enumerate every column the app needs.
 */
const PROFILE_COLUMNS =
  'id, full_name, avatar_url, phone_number, is_seller, shop_name, shop_description, shop_image_url, address, created_at';

const SELLER_MODE_KEY = 'wooru_seller_mode';

function readInitialSellerMode(): boolean | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const val = window.localStorage.getItem(SELLER_MODE_KEY);
      if (val === 'true') return true;
      if (val === 'false') return false;
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sellerOverride, setSellerOverride] = useState<boolean | null>(readInitialSellerMode);
  const [isLoading, setIsLoading] = useState(true);

  // Keep a ref to the latest session so the AppState listener (which captures
  // only once) always sees the current value.
  const sessionRef = React.useRef<Session | null>(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  /**
   * Bumped on sign-out so that any in-flight profile read that resolves
   * afterwards does not write stale data back into state.
   */
  const authGenerationRef = React.useRef(0);

  // -----------------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------------

  /** Reset every piece of auth-related state to its initial value. */
  const resetAuthState = () => {
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  /**
   * Load (or self-heal) the profile row for the given user.
   *
   * Self-healing: if the user has a valid Supabase session but no `profiles`
   * row (e.g. first social login, or row accidentally deleted), we INSERT a
   * skeleton row so the rest of the app never sees a null profile for an
   * authenticated user.
   */
  const loadProfile = async (
    userId: string | null | undefined,
    currentSession?: Session | null,
  ) => {
    const generation = authGenerationRef.current;
    const isStale = () => authGenerationRef.current !== generation;

    if (!userId) {
      setProfile(null);
      return;
    }

    // ---- Fetch existing profile ----
    let { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      // Fallback to base columns if food-ordering migration hasn't been pushed yet
      const fallback = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, phone_number, created_at')
        .eq('id', userId)
        .maybeSingle();
      if (fallback.error) {
        console.error('Error loading profile:', error);
        return;
      }
      data = fallback.data
        ? ({
          ...(fallback.data as any),
          is_seller: false,
          shop_name: null,
          shop_description: null,
          shop_image_url: null,
          address: null,
        } as any)
        : null;
      error = null;
    }

    let profileData = data as UserProfile | null;

    // ---- Self-healing: create a profile row for brand-new users ----
    if (!profileData) {
      const effectiveSession = currentSession ?? session;
      if (effectiveSession?.user) {
        console.warn(
          'Profile row missing for authenticated user. Attempting self-healing creation…',
        );

        const email = effectiveSession.user.email || '';
        const nameFallback = email ? email.split('@')[0] : 'User';
        const fullName =
          effectiveSession.user.user_metadata?.full_name ||
          effectiveSession.user.user_metadata?.name ||
          nameFallback;
        const avatarUrl =
          effectiveSession.user.user_metadata?.avatar_url ||
          effectiveSession.user.user_metadata?.picture ||
          null;

        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            full_name: fullName,
            avatar_url: avatarUrl,
          })
          .select(PROFILE_COLUMNS)
          .maybeSingle();

        if (insertError) {
          console.error('Failed to self-heal profile:', insertError);
          return;
        }

        profileData = newProfile as UserProfile | null;
      }
    }

    // If we still have no profile (edge case), bail out.
    if (!profileData) return;

    // Guard against stale writes after a concurrent sign-out.
    if (isStale()) return;

    setProfile(profileData);
    setIsLoading(false);
  };

  // -----------------------------------------------------------------------
  // Session bootstrap
  // -----------------------------------------------------------------------

  const fetchSession = async () => {
    try {
      const {
        data: { session: currentSession },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.warn('Session error — signing out:', error.message);
        resetAuthState();
        return;
      }

      if (!currentSession?.user?.id) {
        resetAuthState();
        return;
      }

      setSession(currentSession);
      setUser(currentSession.user);

      await loadProfile(currentSession.user.id, currentSession);
    } catch (err) {
      console.error('Error fetching session:', err);
      resetAuthState();
    } finally {
      setIsLoading(false);
    }
  };

  // -----------------------------------------------------------------------
  // Effects
  // -----------------------------------------------------------------------

  useEffect(() => {
    if (Platform.OS !== 'web') {
      AsyncStorage.getItem(SELLER_MODE_KEY)
        .then((val) => {
          if (val === 'true') setSellerOverride(true);
          else if (val === 'false') setSellerOverride(false);
        })
        .catch(() => { });
    }
    fetchSession();

    // Safety fallback: never let isLoading stick forever on a slow / offline
    // start. 6 seconds is generous enough for even high-latency connections.
    const safetyTimer = setTimeout(() => setIsLoading(false), 6000);

    // --- Mobile: refresh tokens when the app comes back to foreground ---
    let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;
    if (Platform.OS !== 'web') {
      appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
        if (nextAppState === 'active') {
          supabase.auth.startAutoRefresh();
          const uid = sessionRef.current?.user?.id;
          if (uid) void loadProfile(uid, sessionRef.current);
        } else {
          supabase.auth.stopAutoRefresh();
        }
      });
    }

    // --- Auth state change listener ---
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === 'SIGNED_OUT' || (!currentSession && event !== 'INITIAL_SESSION')) {
        authGenerationRef.current += 1;
        setSellerOverride(null);
        void AsyncStorage.removeItem(SELLER_MODE_KEY);
        resetAuthState();
        setIsLoading(false);
        return;
      }

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      // A token refresh changes only the JWT; no need to re-fetch the profile.
      if (event === 'TOKEN_REFRESHED') return;

      if (currentSession?.user?.id) {
        loadProfile(currentSession.user.id, currentSession).catch((err) => {
          console.warn('Profile hydration warning:', err);
        });
      } else {
        resetAuthState();
        setIsLoading(false);
      }
    });

    return () => {
      clearTimeout(safetyTimer);
      appStateSubscription?.remove();
      subscription.unsubscribe();
    };
  }, []);

  // -----------------------------------------------------------------------
  // Public actions
  // -----------------------------------------------------------------------

  /** Re-fetch the current user's profile from the database. */
  const refreshProfile = async () => {
    const uid = session?.user?.id ?? user?.id;
    if (!uid) return;
    await loadProfile(uid, session);
  };

  /** Toggle seller/buyer mode (updates local state immediately, persists locally & to DB). */
  const setSellerMode = async (nextIsSeller: boolean) => {
    setSellerOverride(nextIsSeller);
    setProfile((prev) => (prev ? { ...prev, is_seller: nextIsSeller } : prev));
    try {
      await AsyncStorage.setItem(SELLER_MODE_KEY, String(nextIsSeller));
    } catch {
      // ignore storage errors
    }
    const uid = profile?.id ?? session?.user?.id ?? user?.id;
    if (!uid) return;
    const { error } = await supabase
      .from('profiles')
      .update({ is_seller: nextIsSeller })
      .eq('id', uid);
    if (!error) {
      await loadProfile(uid, session);
    }
  };

  /** Sign out: clear server session, reset state, redirect on web. */
  const signOut = async () => {
    authGenerationRef.current += 1;
    setSellerOverride(null);
    try {
      await AsyncStorage.removeItem(SELLER_MODE_KEY);
    } catch {
      // ignore storage errors
    }

    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Server sign-out failed; clearing locally:', err);
    }

    resetAuthState();

    // On web, navigate to the landing page.
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = '/landing.html';
    }
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        isSeller: sellerOverride ?? profile?.is_seller ?? false,
        isLoading,
        refreshProfile,
        setSellerMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
