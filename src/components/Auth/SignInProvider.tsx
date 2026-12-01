'use client';

import React, {
  createContext, useContext, useMemo, useState, type ReactNode,
} from 'react';
import dynamic from 'next/dynamic';

export type SignInMode = 'signIn' | 'signUp';

interface SignInContextValue {
  /** Opens the sign-in dialog. */
  openSignIn: (mode?: SignInMode) => void;
  /** False until Firebase has reported whether someone is signed in. */
  authReady: boolean;
  /** Re-reads the current user, e.g. after changing the display name. */
  refreshUser: () => void;
}

const SignInContext = createContext<SignInContextValue>({
  openSignIn: () => {},
  authReady: false,
  refreshUser: () => {},
});

export const useSignIn = () => useContext(SignInContext);

// Loaded on first open: it pulls in Firebase Auth's sign-in code.
const SignInDialog = dynamic(() => import('./SignInDialog'), { ssr: false });

export function SignInProvider({
  authReady, refreshUser, children,
}: { authReady: boolean; refreshUser: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SignInMode>('signIn');
  const [mounted, setMounted] = useState(false);

  const value = useMemo<SignInContextValue>(() => ({
    openSignIn: (next = 'signIn') => {
      setMode(next);
      setMounted(true);
      setOpen(true);
    },
    authReady,
    refreshUser,
  }), [authReady, refreshUser]);

  return (
    <SignInContext.Provider value={value}>
      {children}
      {mounted && (
        <SignInDialog
          open={open}
          mode={mode}
          onModeChange={setMode}
          onOpenChange={setOpen}
          onSignedIn={refreshUser}
        />
      )}
    </SignInContext.Provider>
  );
}
