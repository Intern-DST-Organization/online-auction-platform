import type { User } from '@supabase/supabase-js';

export type HeaderUserRole = 'user' | 'admin';

export interface HeaderUser {
  id: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  role: HeaderUserRole;
}

interface ProfileSummary {
  full_name: string | null;
  role: string;
  avatar_url?: string | null;
}

function getSafeHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getUserInitials(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return 'U';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }

  const first = parts[0].slice(0, 1);
  const last = parts[parts.length - 1].slice(0, 1);
  return `${first}${last}`.toUpperCase();
}

export function mapAuthUserToHeaderUser(
  user: User,
  profile?: ProfileSummary | null,
): HeaderUser {
  const metadata = user.user_metadata ?? {};
  const metaFullName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : typeof metadata.name === 'string' && metadata.name.trim()
        ? metadata.name.trim()
        : null;

  const profileFullName =
    profile?.full_name && profile.full_name.trim()
      ? profile.full_name.trim()
      : null;

  const email = user.email ?? '';
  const emailPrefix = email.includes('@') ? email.split('@')[0] : null;
  const displayName =
    profileFullName ?? metaFullName ?? emailPrefix ?? 'Thành viên';

  const avatarUrl =
    getSafeHttpUrl(profile?.avatar_url) ??
    getSafeHttpUrl(metadata.avatar_url) ??
    getSafeHttpUrl(metadata.picture);

  const role: HeaderUserRole = profile?.role === 'admin' ? 'admin' : 'user';

  return {
    id: user.id,
    displayName,
    email,
    avatarUrl,
    role,
  };
}