'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface UserInfo {
  id: string;
  name: string;
  role: string;
  email: string;
  departmentId: string | null;
  department?: { name: string; slug: string } | null;
}

interface UserContextType {
  currentUser: UserInfo | null;
  users: UserInfo[];
  setCurrentUser: (user: UserInfo) => void;
  switchUser: (userId: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loading: boolean;
}

const UserContext = createContext<UserContextType>({
  currentUser: null,
  users: [],
  setCurrentUser: () => {},
  switchUser: async () => false,
  logout: async () => {},
  loading: true,
});

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [currentUser, setCurrentUserState] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Check session on mount
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => {
        if (!r.ok) throw new Error('Not authenticated');
        return r.json();
      })
      .then((user: UserInfo) => {
        setCurrentUserState(user);
        setLoading(false);
      })
      .catch(() => {
        setCurrentUserState(null);
        setLoading(false);
        if (pathname !== '/login') {
          router.push('/login');
        }
      });
  }, [pathname, router]);

  // Fetch all users for user list (only when logged in)
  useEffect(() => {
    if (currentUser) {
      fetch('/api/users')
        .then((r) => r.json())
        .then((data: UserInfo[]) => setUsers(data))
        .catch(() => {});
    }
  }, [currentUser]);

  const setCurrentUser = (user: UserInfo) => {
    setCurrentUserState(user);
  };

  const switchUser = useCallback(async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) return false;
      const user = await res.json();
      setCurrentUserState(user);
      router.refresh();
      return true;
    } catch {
      return false;
    }
  }, [router]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUserState(null);
    router.push('/login');
  }, [router]);

  return (
    <UserContext.Provider value={{ currentUser, users, setCurrentUser, switchUser, logout, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
