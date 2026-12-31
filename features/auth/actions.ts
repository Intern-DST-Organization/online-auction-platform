'use server';

import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_CONTRIBUTION_POINTS } from '@/features/members/contribution-rules';
import type { ActionResult } from '@/types/common';
import {
  sendPasswordChangedNoticeEmail,
  sendPasswordRecoveryEmail,
  sendRegisterVerificationEmail,
} from './email';
import {
  adminLoginSchema,
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
  userLoginSchema,
  type AdminLoginInput,
  type ForgotPasswordInput,
  type RegisterInput,
  type ResetPasswordInput,
  type UserLoginInput,
} from './schemas';

export async function loginAdminAction(
  _prevState: ActionResult<{ redirectTo: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const rawInput = {
    identifier: String(formData.get('identifier') ?? ''),
    password: String(formData.get('password') ?? ''),
    rememberMe: formData.get('rememberMe') === 'on',
  };

  let validatedData: AdminLoginInput;
  try {
    validatedData = await adminLoginSchema.validate(rawInput, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin đăng nhập.',
        fieldErrors,
      };
    }
    return {
      success: false,
      error: 'Dữ liệu đăng nhập không hợp lệ.',
    };
  }

  const { identifier, password } = validatedData;
  const supabase = await createClient();

  // Hỗ trợ đăng nhập bằng Email hoặc Username (BR-AUTH-02)
  const email = identifier.includes('@') ? identifier : '';
  if (!email) {
    return {
      success: false,
      error:
        'Vui lòng nhập đúng định dạng email quản trị (hỗ trợ username sẽ kích hoạt khi đồng bộ cột username trong DB).',
    };
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (authError || !authData.user) {
    return {
      success: false,
      error: 'Tài khoản hoặc mật khẩu không đúng.',
    };
  }

  // Kiểm tra phân quyền admin & trạng thái khóa (BR-AUTH-07)
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_locked, locked_until')
    .eq('id', authData.user.id)
    .single<{ role: string; is_locked: boolean; locked_until: string | null }>();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Không thể xác minh thông tin tài khoản.',
    };
  }

  if (profile.role !== 'admin') {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Tài khoản không có quyền truy cập trang quản trị.',
    };
  }

  const isTemporarilyLocked =
    profile.locked_until !== null && new Date(profile.locked_until) > new Date();

  if (profile.is_locked || isTemporarilyLocked) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Tài khoản quản trị đang bị khóa. Vui lòng liên hệ bộ phận kỹ thuật.',
    };
  }

  return {
    success: true,
    data: { redirectTo: `${ADMIN_BASE_PATH}/members` },
  };
}

export async function loginUserAction(
  _prevState: ActionResult<{ redirectTo: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const rawInput = {
    identifier: String(formData.get('identifier') ?? ''),
    password: String(formData.get('password') ?? ''),
    rememberMe: formData.get('rememberMe') === 'on',
  };

  let validatedData: UserLoginInput;
  try {
    validatedData = await userLoginSchema.validate(rawInput, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin đăng nhập.',
        fieldErrors,
      };
    }
    return {
      success: false,
      error: 'Dữ liệu đăng nhập không hợp lệ.',
    };
  }

  const { identifier, password } = validatedData;
  const supabase = await createClient();

  const email = identifier.includes('@') ? identifier : '';
  if (!email) {
    return {
      success: false,
      error:
        'Vui lòng nhập đúng định dạng email (đăng nhập bằng tên đăng nhập sẽ kích hoạt khi đồng bộ cột username trong DB).',
    };
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (authError || !authData.user) {
    return {
      success: false,
      error: 'Email hoặc mật khẩu không đúng.',
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, is_locked, locked_until, lock_reason')
    .eq('id', authData.user.id)
    .single<{
      role: string;
      is_locked: boolean;
      locked_until: string | null;
      lock_reason: string | null;
    }>();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: 'Không thể xác minh thông tin tài khoản.',
    };
  }

  const isTemporarilyLocked =
    profile.locked_until !== null && new Date(profile.locked_until) > new Date();

  if (profile.is_locked || isTemporarilyLocked) {
    await supabase.auth.signOut();
    const reasonText = profile.lock_reason ? ` Lý do: ${profile.lock_reason}.` : '';
    return {
      success: false,
      error: `Tài khoản của bạn đang bị khóa.${reasonText}`,
    };
  }

  return {
    success: true,
    data: {
      redirectTo: profile.role === 'admin' ? '/ctrl-7x9k2m/transactions' : '/',
    },
  };
}

export async function registerUserAction(
  payload: RegisterInput,
): Promise<ActionResult<{ redirectTo: string; requiresOtp?: boolean; email?: string }>> {
  let validatedData: RegisterInput;
  try {
    validatedData = await registerSchema.validate(payload, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin đăng ký.',
        fieldErrors,
      };
    }
    return {
      success: false,
      error: 'Dữ liệu đăng ký không hợp lệ.',
    };
  }

  const supabase = await createClient();
  const admin = createAdminClient();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const hasSmtp = Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());

  let registeredUserId: string | null = null;

  if (hasSmtp) {
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'signup',
      email: validatedData.email,
      password: validatedData.password,
      options: {
        data: {
          full_name: validatedData.fullName,
          username: validatedData.username,
        },
        redirectTo: `${appUrl}/auth/callback?next=/login`,
      },
    });

    if (linkError || !linkData?.user) {
      const msg = linkError?.message ?? '';
      return {
        success: false,
        error: /already|exists|registered/i.test(msg)
          ? 'Email này đã được sử dụng (hoặc đã liên kết với Google). Vui lòng đăng nhập bằng Google hoặc dùng Quên mật khẩu.'
          : msg || 'Đăng ký tài khoản thất bại. Vui lòng thử lại.',
      };
    }

    registeredUserId = linkData.user.id;
    const verifyUrl = linkData.properties?.hashed_token
      ? `${appUrl}/auth/callback?next=/login&token_hash=${encodeURIComponent(linkData.properties.hashed_token)}&type=signup`
      : linkData.properties?.action_link || `${appUrl}/login`;

    await sendRegisterVerificationEmail({
      email: validatedData.email,
      fullName: validatedData.fullName,
      verifyUrl,
      otpCode: linkData.properties?.email_otp ?? null,
    }).catch((mailErr) => {
      console.error('[auth] sendRegisterVerificationEmail error:', mailErr);
    });
  } else {
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
      options: {
        data: {
          full_name: validatedData.fullName,
          username: validatedData.username,
        },
      },
    });

    if (signUpError || !authData.user) {
      return {
        success: false,
        error:
          signUpError?.message || 'Đăng ký tài khoản thất bại. Vui lòng thử lại.',
      };
    }

    // Supabase trả về identities rỗng khi email đã tồn tại (kể cả tài khoản Google OAuth)
    if (authData.user.identities && authData.user.identities.length === 0) {
      return {
        success: false,
        error:
          'Email này đã được sử dụng (hoặc đã liên kết với Google). Vui lòng đăng nhập bằng Google hoặc dùng Quên mật khẩu.',
      };
    }

    registeredUserId = authData.user.id;
  }

  const memberCode = `MB-${Math.floor(1000 + Math.random() * 9000)}`;

  // Cập nhật thông tin hồ sơ & cấp điểm cống hiến mặc định (10 điểm - WELCOME_BONUS)
  await admin
    .from('profiles')
    .update({
      full_name: validatedData.fullName,
      username: validatedData.username,
      email: validatedData.email.toLowerCase(),
      member_code: memberCode,
      phone: validatedData.phone,
      national_id: validatedData.nationalId,
      date_of_birth: validatedData.dateOfBirth,
      address: validatedData.address,
      rank: 'bronze',
      contribution_points: DEFAULT_CONTRIBUTION_POINTS,
      updated_at: new Date().toISOString(),
    })
    .eq('id', registeredUserId);

  // Ghi log cộng điểm khởi tạo cho thành viên mới
  await admin.from('contribution_point_logs').insert({
    user_id: registeredUserId,
    rule_code: 'WELCOME_BONUS',
    points_delta: DEFAULT_CONTRIBUTION_POINTS,
    reason: 'Đăng ký thành viên mới',
    created_by: null,
  });

  return {
    success: true,
    data: {
      redirectTo: '/login',
      requiresOtp: hasSmtp,
      email: validatedData.email,
    },
  };
}

export async function forgotPasswordAction(
  payload: ForgotPasswordInput,
): Promise<ActionResult<{ message: string }>> {
  let validatedData: ForgotPasswordInput;
  try {
    validatedData = await forgotPasswordSchema.validate(payload, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin khôi phục mật khẩu.',
        fieldErrors,
      };
    }
    return {
      success: false,
      error: 'Dữ liệu khôi phục mật khẩu không hợp lệ.',
    };
  }

  const supabase = await createClient();
  const admin = createAdminClient();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const redirectTo = `${appUrl}/auth/callback?next=/reset-password`;

  // BR-AUTH-06: Sinh recovery link qua Supabase Admin & gửi bằng Nodemailer (fallback về Supabase mailer nếu chưa cấu hình SMTP)
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: validatedData.email,
    options: { redirectTo },
  });

  if (linkError) {
    // Không tiết lộ email có tồn tại hay không; chỉ báo lỗi nếu lỗi hệ thống khác ngoài user_not_found
    if (linkError.code === 'user_not_found' || /not found/i.test(linkError.message)) {
      return {
        success: true,
        data: {
          message:
            'Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục mật khẩu đã được gửi tới hộp thư của bạn.',
        },
      };
    }

    const { error: fallbackError } = await supabase.auth.resetPasswordForEmail(
      validatedData.email,
      { redirectTo },
    );
    if (fallbackError) {
      return {
        success: false,
        error: 'Không thể gửi email khôi phục mật khẩu. Vui lòng thử lại sau.',
      };
    }
  } else if (linkData?.properties?.hashed_token || linkData?.properties?.action_link) {
    const recoveryUrl = linkData.properties.hashed_token
      ? `${appUrl}/auth/callback?next=/reset-password&token_hash=${encodeURIComponent(linkData.properties.hashed_token)}&type=recovery`
      : linkData.properties.action_link;

    try {
      const mailResult = await sendPasswordRecoveryEmail({
        email: validatedData.email,
        resetUrl: recoveryUrl,
        otpCode: linkData.properties?.email_otp ?? null,
      });
      if (mailResult.skipped) {
        await supabase.auth.resetPasswordForEmail(validatedData.email, { redirectTo });
      }
    } catch (mailErr) {
      console.error('[auth] sendPasswordRecoveryEmail error:', mailErr);
      return {
        success: false,
        error: 'Không thể gửi email khôi phục mật khẩu. Vui lòng thử lại sau.',
      };
    }
  }

  return {
    success: true,
    data: {
      message:
        'Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục mật khẩu đã được gửi tới hộp thư của bạn.',
    },
  };
}

export async function resetPasswordAction(
  payload: ResetPasswordInput,
): Promise<ActionResult<{ redirectTo: string }>> {
  let validated: ResetPasswordInput;
  try {
    validated = await resetPasswordSchema.validate(payload, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại mật khẩu mới.',
        fieldErrors,
      };
    }
    return { success: false, error: 'Dữ liệu đặt lại mật khẩu không hợp lệ.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error:
        'Phiên khôi phục mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng gửi lại yêu cầu.',
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: validated.password,
  });

  if (error) {
    return {
      success: false,
      error: error.message || 'Không thể cập nhật mật khẩu. Vui lòng thử lại.',
    };
  }

  if (user.email) {
    await sendPasswordChangedNoticeEmail({ email: user.email }).catch((mailErr) => {
      console.error('[auth] sendPasswordChangedNoticeEmail error:', mailErr);
    });
  }

  return {
    success: true,
    data: { redirectTo: '/login' },
  };
}

export async function verifyEmailOtpAction(payload: {
  email: string;
  token: string;
  type: 'signup' | 'recovery';
}): Promise<ActionResult<{ redirectTo: string }>> {
  const email = payload.email?.trim() ?? '';
  const token = payload.token?.trim() ?? '';

  if (!email) {
    return { success: false, error: 'Thiếu địa chỉ email xác thực.' };
  }
  if (!/^\d{6,8}$/.test(token)) {
    return { success: false, error: 'Vui lòng nhập đầy đủ mã OTP (6–8 chữ số).' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: payload.type,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: 'Mã OTP không chính xác hoặc đã hết hạn (5 phút). Vui lòng thử lại.',
    };
  }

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
    return {
      success: false,
      error: 'Tài khoản của bạn đang bị khóa.',
    };
  }

  return {
    success: true,
    data: {
      redirectTo: payload.type === 'recovery' ? '/reset-password' : '/',
    },
  };
}