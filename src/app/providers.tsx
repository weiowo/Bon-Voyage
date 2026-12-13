'use client';

import {
  createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ThemeProvider } from 'next-themes';
import { I18nProvider } from '@/lib/i18n';
import UserContext, { type UserContextValue } from '@/components/UserContextComponent';
import { SignInProvider } from '@/components/Auth/SignInProvider';
import { Toaster } from '@/components/ui/sonner';
import ServiceWorker from '@/components/Pwa/ServiceWorker';

export type LatLng = { lat: number; lng: number };

const DEFAULT_LAT_LNG: LatLng = { lat: 25.03746, lng: 121.564558 };

const CurrentLatLngContext = createContext<LatLng>(DEFAULT_LAT_LNG);

export function useCurrentLatLng() {
  return useContext(CurrentLatLngContext);
}

export default function Providers({ children }: { children: ReactNode }) {
  const [currentLatLng, setCurrentLatLng] = useState<LatLng>(DEFAULT_LAT_LNG);
  const [user, setUser] = useState<UserContextValue>({});
  const [authReady, setAuthReady] = useState(false);

  // A fresh object so consumers re-render after e.g. updateProfile().
  const refreshUser = useCallback(() => {
    import('@/utils/firebase-init').then(({ auth }) => {
      setUser(auth.currentUser ? { ...auth.currentUser } : {});
    });
  }, []);

  useEffect(() => {
    // Firebase is initialised in the browser only, never during server prerendering.
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    import('@/utils/firebase-init').then(({ auth }) => {
      if (cancelled) return;
      unsubscribe = onAuthStateChanged(auth, (userData) => {
        setUser(userData ?? {});
        setAuthReady(true);
      });
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setCurrentLatLng({ lat: position.coords.latitude, lng: position.coords.longitude });
      });
    }
  }, []);

  return (
    // Dark by default, whatever the device prefers. A new storage key resets the
    // earlier "follow the system" choice; people can still switch to light.
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      storageKey="bv-theme"
      disableTransitionOnChange
    >
      <I18nProvider>
        <UserContext.Provider value={user}>
          <SignInProvider authReady={authReady} refreshUser={refreshUser}>
            <CurrentLatLngContext.Provider value={currentLatLng}>
              {children}
            </CurrentLatLngContext.Provider>
          </SignInProvider>
        </UserContext.Provider>
        <Toaster />
        <ServiceWorker />
      </I18nProvider>
    </ThemeProvider>
  );
}
