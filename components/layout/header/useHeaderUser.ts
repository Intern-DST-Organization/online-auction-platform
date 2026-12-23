'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { AUTH_STATE_CHANGED_EVENT } from '@/lib/auth-events';
import { mapAuthUserToHeaderUser, type HeaderUser } from './header-auth';

interface UseHeaderUserResult {
  user: HeaderUser | null;
  isLoading: boolean;
  signOut: () => Promise<{ error: string | null }>;
}

interface ProfileRow {
  full_name: string | null;
  role: string;
  avatar_url?: string | null;
}

export function useHeaderUser(
  initialUser: HeaderUser | null = null,
): UseHeaderUserResult {
  const [user, setUser] = useState<HeaderUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(initialUser === null);

  useEffect(() => {
    const supabase = createClient();
    let isMounted = true;

    async function hydrateUser(authUser: User | null) {
      if (!authUser) {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      // Cố gắng đọc tên/vai trò/ảnh đại diện từ bảng profiles; fallback sang metadata nếu DB chưa sync migration.
      let profile: ProfileRow | null = null;
      try {
        const { data } = await supabase
          .from('profiles')
          .select('full_name, role, avatar_url')
          .eq('id', authUser.id)
          .maybeSingle<ProfileRow>();
        profile = data;
      } catch {
        profile = null;
      }

      if (isMounted) {
        setUser(mapAuthUserToHeaderUser(authUser, profile));
        setIsLoading(false);
      }
    }

    function refreshUser() {
      void supabase.auth
        .getUser()
        .then(({ data }) => hydrateUser(data.user))
        .catch(() => {
          if (isMounted) {
            setIsLoading(false);
          }
        });
    }

    function handleAuthEvent(event: Event) {
      const detail = (event as CustomEvent<{ avatarUrl?: string }>).detail;
      if (detail?.avatarUrl && isMounted) {
        setUser((prev) =>
          prev ? { ...prev, avatarUrl: detail.avatarUrl! } : prev
        );
      }
      refreshUser();
    }

    refreshUser();
    window.addEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthEvent);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void hydrateUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, handleAuthEvent);
      subscription.unsubscribe();
    };
  }, []);

  async function signOut(): Promise<{ error: string | null }> {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: 'Đăng xuất thất bại. Vui lòng thử lại.' };
    }
    setUser(null);
    return { error: null };
  }

  return { user, isLoading, signOut };
}