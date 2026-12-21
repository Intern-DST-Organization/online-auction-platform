import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';
  const safeNext = next.startsWith('/') ? next : '/';

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_oauth_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }

  // Kiểm tra trạng thái khóa tài khoản (BR-AUTH-04)
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_locked, locked_until')
    .eq('id', data.user.id)
    .single<{ is_locked: boolean; locked_until: string | null }>();

  const isTemporarilyLocked =
    profile?.locked_until !== null &&
    profile?.locked_until !== undefined &&
    new Date(profile.locked_until) > new Date();

  if (profile?.is_locked || isTemporarilyLocked) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=account_locked`);
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
