'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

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
  loading: boolean;
}

const UserContext = createContext<UserContextType>({
  currentUser: null,
  users: [],
  setCurrentUser: () => {},
  loading: true,
});

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [currentUser, setCurrentUserState] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/users')
      .then((r) => r.json())
      .then((data: UserInfo[]) => {
        setUsers(data);
        // Check localStorage for saved user
        const savedId = localStorage.getItem('lightwork_user_id');
        const saved = data.find((u) => u.id === savedId);
        // Default to Founder's Associate (Priya)
        const defaultUser = saved || data.find((u) => u.role === 'associate') || data[0];
        if (defaultUser) {
          setCurrentUserState(defaultUser);
          localStorage.setItem('lightwork_user_id', defaultUser.id);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const setCurrentUser = (user: UserInfo) => {
    setCurrentUserState(user);
    localStorage.setItem('lightwork_user_id', user.id);
  };

  return (
    <UserContext.Provider value={{ currentUser, users, setCurrentUser, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
