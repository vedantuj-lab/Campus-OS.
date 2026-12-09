import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { apiClient, setAuthToken } from '../lib/api.ts';
import {
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import type { AuthUser, UserRole } from '../types/campus.ts';

interface AuthContextValue {
  user: AuthUser | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<AuthUser>;
  registerWithEmail: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    departmentId?: string;
    adminPasscode?: string;
  }) => Promise<AuthUser>;
  loginWithGoogle: (requestedRole?: UserRole) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && !user) {
        try {
          const idToken = await fbUser.getIdToken();
          const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
            '/auth/firebase-exchange',
            { idToken }
          );
          setAuthToken(data.token);
          setUser(data.user);
        } catch {
          // User may sign in explicitly via email/password or Google button
        }
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const syncFirebaseUserProfile = useCallback(async (fbUser: FirebaseUser, appUser: AuthUser) => {
    if (!fbUser.emailVerified) return;
    const path = `users/${fbUser.uid}`;
    try {
      const ref = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: fbUser.uid,
          name: appUser.name,
          email: appUser.email,
          role: appUser.email === 'vedantuj@gmail.com' ? 'admin' : 'student',
          departmentId: appUser.departmentId || 'dept_cse',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      // Do not block sign-in if rule restricts self-escalation; surface structured error in console
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data } = await apiClient.post<{ token: string; user: AuthUser }>('/auth/login', {
        email,
        password,
      });
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const registerWithEmail = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      departmentId?: string;
      adminPasscode?: string;
    }) => {
      setLoading(true);
      try {
        const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
          '/auth/register',
          payload
        );
        setAuthToken(data.token);
        setUser(data.user);
        return data.user;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(
    async (requestedRole?: UserRole) => {
      setLoading(true);
      try {
        const cred = await signInWithPopup(auth, googleAuthProvider);
        const idToken = await cred.user.getIdToken();
        const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
          '/auth/firebase-exchange',
          { idToken, requestedRole }
        );
        setAuthToken(data.token);
        setUser(data.user);
        setFirebaseUser(cred.user);
        await syncFirebaseUserProfile(cred.user, data.user);
        return data.user;
      } finally {
        setLoading(false);
      }
    },
    [syncFirebaseUserProfile]
  );

  const logout = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    try {
      await signOut(auth);
    } catch {
      // Ignore if not signed into Firebase
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        authReady,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
