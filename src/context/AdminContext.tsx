import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, ADMIN_EMAIL } from '../firebase';

interface AdminContextType {
  isAdmin: boolean;
  isCloudAuthorized: boolean;
  authReady: boolean;
  authUser: User | null;
  setIsAdmin: (val: boolean) => void;
  pinDialog: boolean;
  setPinDialog: (val: boolean) => void;
  showPinPrompt: () => void;
  signInAdminGoogle: () => Promise<{ ok: boolean; error?: string }>;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vk_admin') === 'true';
    } catch {
      return false;
    }
  });
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [pinDialog, setPinDialog] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const isCloudAuthorized = Boolean(
    authUser &&
      authUser.emailVerified &&
      authUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const isAdmin = pinUnlocked;

  const setIsAdmin = (val: boolean) => {
    setPinUnlocked(val);
    try {
      localStorage.setItem('vk_admin', val ? 'true' : 'false');
    } catch {
      // Ignore storage restrictions
    }
  };

  const signInAdminGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user?.email?.toLowerCase() || '';
      if (email !== ADMIN_EMAIL.toLowerCase() || !result.user.emailVerified) {
        await signOut(auth);
        return {
          ok: false,
          error: `Please sign in with authorized admin email (${ADMIN_EMAIL}).`,
        };
      }
      return { ok: true };
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'vkdoor.in';
        return {
          ok: false,
          error: `Domain "${host}" is not authorized in Firebase Auth yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`,
        };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          error: 'Browser blocked the Google sign-in popup. Please allow popups and try again.',
        };
      }
      return {
        ok: false,
        error: err?.message || 'Google sign-in failed. Please try again.',
      };
    }
  };

  const showPinPrompt = () => {
    setPinDialog(true);
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        isCloudAuthorized,
        authReady,
        authUser,
        setIsAdmin,
        pinDialog,
        setPinDialog,
        showPinPrompt,
        signInAdminGoogle,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
}
