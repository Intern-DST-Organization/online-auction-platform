import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { ShippingPageData } from './types';

type ProfileRow = {
  full_name: string | null;
  username: string | null;
  country: string | null;
  phone: string | null;
};

type ProvinceRow = {
  id: string;
  name: string;
};

type WardRow = {
  id: string;
  province_id: string;
  name: string;
};

export async function getShippingPageData(): Promise<ShippingPageData | null> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profileRow }, { data: provinceRows }, { data: wardRows }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('full_name, username, country, phone')
        .eq('id', user.id)
        .maybeSingle<ProfileRow>(),
      supabase
        .from('provinces')
        .select('id, name')
        .order('name', { ascending: true }),
      supabase
        .from('wards')
        .select('id, province_id, name')
        .order('name', { ascending: true }),
    ]);

  const meta = user.user_metadata as
    | { full_name?: string; name?: string; username?: string }
    | undefined;

  return {
    profile: {
      fullName:
        profileRow?.full_name ?? meta?.full_name ?? meta?.name ?? '',
      username:
        profileRow?.username ??
        meta?.username ??
        user.email?.split('@')[0] ??
        '',
      country: profileRow?.country ?? 'Việt Nam',
      email: user.email ?? '',
      phone: profileRow?.phone ?? '',
    },
    provinces: ((provinceRows ?? []) as ProvinceRow[]).map((p) => ({
      id: p.id,
      name: p.name,
    })),
    wards: ((wardRows ?? []) as WardRow[]).map((w) => ({
      id: w.id,
      provinceId: w.province_id,
      name: w.name,
    })),
  };
}