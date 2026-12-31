import 'server-only';

import { sendEmailWithAttachment } from '@/lib/email/mailer';
import { createAdminClient } from '@/lib/supabase/admin';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapAuthEmailLayout(params: {
  title: string;
  subtitle: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  showFallbackUrl?: boolean;
}): string {
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:24px 0 16px;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#006591;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;font-size:14px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>`
      : '';

  const fallbackBlock =
    params.showFallbackUrl && params.ctaUrl
      ? `<div style="margin-top:16px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#52606d;word-break:break-all;">
          Nếu nút bấm không hoạt động, vui lòng sao chép và dán đường dẫn sau vào trình duyệt:<br />
          <a href="${escapeHtml(params.ctaUrl)}" style="color:#006591;text-decoration:underline;">${escapeHtml(params.ctaUrl)}</a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1a1c1c;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #dbe4ee;overflow:hidden;">
    <tr>
      <td style="background:#006591;padding:22px 28px;color:#ffffff;">
        <div style="font-size:20px;font-weight:bold;letter-spacing:0.2px;">AuctionHub</div>
        <div style="font-size:15px;font-weight:bold;margin-top:6px;">${escapeHtml(params.title)}</div>
        <div style="font-size:12px;opacity:0.9;margin-top:2px;">${escapeHtml(params.subtitle)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#334155;">
        ${params.bodyHtml}
        ${ctaBlock}
        ${fallbackBlock}
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
        <div><strong>Bộ phận Bảo mật &amp; Hỗ trợ AuctionHub</strong></div>
        <div>Email: <a href="mailto:support@auctionhub.vn" style="color:#006591;text-decoration:none;">support@auctionhub.vn</a> &bull; Hotline: 1900 1234</div>
        <div style="margin-top:4px;">Đây là email tự động từ hệ thống, vui lòng không phản hồi trực tiếp email này.</div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function getActiveTemplateContent(code: string): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('notification_templates')
      .select('content')
      .eq('code', code)
      .eq('status', 'active')
      .maybeSingle();

    const row = data as unknown as { content?: string } | null;
    return row?.content?.trim() || null;
  } catch {
    return null;
  }
}

const OTP_EXPIRY_MINUTES = 5;

function formatOtpExpiryVi(): string {
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  return expiresAt.toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Gửi email xác thực tài khoản (kèm mã OTP và nút xác nhận) khi người dùng đăng ký mới.
 */
export async function sendRegisterVerificationEmail(params: {
  email: string;
  fullName?: string | null;
  verifyUrl: string;
  otpCode?: string | null;
}) {
  const displayName = params.fullName?.trim() || params.email;
  const expiryText = formatOtpExpiryVi();
  const customTpl = await getActiveTemplateContent('auth_register_otp');

  const otpBlock = params.otpCode
    ? `<div style="margin:0 0 16px;padding:14px 16px;background:#f0f9ff;border-left:4px solid #006591;border-radius:6px;text-align:center;">
        <div style="font-size:12px;color:#52606d;margin-bottom:4px;">Mã OTP xác thực đăng ký</div>
        <div style="font-size:24px;font-weight:bold;letter-spacing:4px;color:#006591;font-family:monospace;">${escapeHtml(params.otpCode)}</div>
        <div style="font-size:12px;color:#b45309;margin-top:6px;">Hiệu lực <strong>5 phút</strong> (hết hạn lúc ${escapeHtml(expiryText)} GMT+7)</div>
      </div>`
    : '';

  const defaultBody = `<p style="margin:0 0 12px;">Kính gửi <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 14px;">Cảm ơn Quý khách đã đăng ký tài khoản thành viên tại <strong>AuctionHub</strong>.</p>
    ${otpBlock}
    <p style="margin:0 0 8px;">Mã OTP và liên kết xác thực chỉ có hiệu lực 1 lần trong vòng <strong>5 phút</strong> (đến <strong>${escapeHtml(expiryText)} GMT+7</strong>). Vui lòng nhấn nút bên dưới để kích hoạt tài khoản:</p>
    <p style="margin:14px 0 0;font-size:13px;color:#64748b;">Nếu Quý khách không thực hiện đăng ký này, vui lòng bỏ qua email.</p>`;

  const bodyHtml = customTpl
    ? customTpl
        .split('{{ten_nguoi_dung}}')
        .join(escapeHtml(displayName))
        .split('{{otp_code}}')
        .join(escapeHtml(params.otpCode ?? ''))
        .split('{{het_han_otp}}')
        .join(escapeHtml(`5 phút (đến ${expiryText} GMT+7)`))
        .split('{{link_xac_thuc}}')
        .join(escapeHtml(params.verifyUrl))
    : defaultBody;

  const html = wrapAuthEmailLayout({
    title: 'Xác thực đăng ký tài khoản mới',
    subtitle: 'Chào mừng Quý khách đến với AuctionHub',
    bodyHtml,
    ctaLabel: 'Xác thực tài khoản ngay',
    ctaUrl: params.verifyUrl,
    showFallbackUrl: true,
  });

  return sendEmailWithAttachment({
    to: params.email,
    subject: '[AuctionHub] Mã OTP & Xác thực đăng ký tài khoản',
    html,
  });
}

/**
 * Gửi email chứa liên kết đặt lại mật khẩu (kèm mã OTP) qua Nodemailer SMTP.
 */
export async function sendPasswordRecoveryEmail(params: {
  email: string;
  resetUrl: string;
  otpCode?: string | null;
}) {
  const expiryText = formatOtpExpiryVi();
  const customTpl = await getActiveTemplateContent('auth_forgot_password');
  const otpRow = params.otpCode
    ? `<div style="margin-top:6px;"><strong>Mã OTP xác thực:</strong> <span style="font-family:monospace;font-size:16px;font-weight:bold;color:#006591;letter-spacing:2px;">${escapeHtml(params.otpCode)}</span></div>`
    : '';
  const defaultBody = `<p style="margin:0 0 12px;">Kính gửi Quý khách,</p>
    <p style="margin:0 0 14px;">Hệ thống <strong>AuctionHub</strong> vừa tiếp nhận yêu cầu khôi phục mật khẩu cho tài khoản liên kết với địa chỉ email:</p>
    <div style="margin:0 0 16px;padding:12px 16px;background:#f0f9ff;border-left:4px solid #006591;border-radius:6px;font-size:13px;color:#0f172a;">
      <div><strong>Tài khoản:</strong> ${escapeHtml(params.email)}</div>
      ${otpRow}
      <div style="margin-top:6px;"><strong>Thời hạn hiệu lực:</strong> Sử dụng 1 lần trong vòng <strong>5 phút</strong> (hết hạn lúc <strong>${escapeHtml(expiryText)} GMT+7</strong>)</div>
    </div>
    <p style="margin:0 0 8px;">Vui lòng nhấn nút bên dưới trước <strong>${escapeHtml(expiryText)}</strong> để tiến hành thiết lập mật khẩu mới:</p>
    <p style="margin:16px 0 0;font-size:13px;color:#64748b;"><em>Lưu ý bảo mật:</em> Tuyệt đối không chia sẻ liên kết hoặc mã OTP này cho bất kỳ ai. Nếu Quý khách không thực hiện yêu cầu này, vui lòng bỏ qua email — mật khẩu hiện tại của Quý khách vẫn được giữ nguyên an toàn.</p>`;

  const bodyHtml = customTpl
    ? customTpl
        .split('{{email}}')
        .join(escapeHtml(params.email))
        .split('{{otp_code}}')
        .join(escapeHtml(params.otpCode ?? ''))
        .split('{{het_han_otp}}')
        .join(escapeHtml(`5 phút (đến ${expiryText} GMT+7)`))
        .split('{{link_dat_lai_mat_khau}}')
        .join(escapeHtml(params.resetUrl))
    : defaultBody;

  const html = wrapAuthEmailLayout({
    title: 'Yêu cầu đặt lại mật khẩu tài khoản',
    subtitle: 'Xác thực khôi phục quyền truy cập an toàn',
    bodyHtml,
    ctaLabel: 'Đặt lại mật khẩu mới',
    ctaUrl: params.resetUrl,
    showFallbackUrl: true,
  });

  return sendEmailWithAttachment({
    to: params.email,
    subject: '[AuctionHub] Hướng dẫn đặt lại mật khẩu tài khoản',
    html,
  });
}

/**
 * Gửi email thông báo bảo mật sau khi người dùng đổi/đặt lại mật khẩu thành công.
 */
export async function sendPasswordChangedNoticeEmail(params: {
  email: string;
  fullName?: string | null;
}) {
  const changedAt = new Date().toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const displayName = params.fullName?.trim() || params.email;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

  const customTpl = await getActiveTemplateContent('auth_password_changed');
  const defaultBody = `<p style="margin:0 0 12px;">Kính gửi <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 14px;">Hệ thống <strong>AuctionHub</strong> xin thông báo mật khẩu đăng nhập tài khoản của Quý khách vừa được cập nhật thành công.</p>
    <div style="margin:0 0 16px;padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#0f172a;">
      <div><strong>Tài khoản:</strong> ${escapeHtml(params.email)}</div>
      <div style="margin-top:4px;"><strong>Thời gian thực hiện:</strong> ${escapeHtml(changedAt)} (GMT+7)</div>
      <div style="margin-top:4px;"><strong>Trạng thái:</strong> Đã cập nhật thành công</div>
    </div>
    <p style="margin:0 0 10px;">Nếu Quý khách là người thực hiện thay đổi này, Quý khách có thể yên tâm tiếp tục sử dụng dịch vụ và bỏ qua email này.</p>
    <div style="margin-top:14px;padding:12px 14px;background:#fef2f2;border-left:4px solid #dc2626;border-radius:6px;font-size:13px;color:#7f1d1d;">
      <strong>Cảnh báo bảo mật:</strong> Nếu Quý khách <strong>không</strong> thực hiện thao tác đổi mật khẩu này, vui lòng sử dụng chức năng <em>Quên mật khẩu</em> ngay lập tức hoặc liên hệ Hotline <strong>1900 1234</strong> để được hỗ trợ khóa bảo vệ tài khoản.
    </div>`;

  const bodyHtml = customTpl
    ? customTpl
        .split('{{ten_nguoi_dung}}')
        .join(escapeHtml(displayName))
        .split('{{thoi_gian}}')
        .join(escapeHtml(changedAt))
    : defaultBody;

  const html = wrapAuthEmailLayout({
    title: 'Thông báo thay đổi mật khẩu tài khoản',
    subtitle: 'Xác nhận hoạt động bảo mật trên AuctionHub',
    bodyHtml,
    ctaLabel: 'Đăng nhập tài khoản',
    ctaUrl: `${appUrl}/login`,
  });

  return sendEmailWithAttachment({
    to: params.email,
    subject: '[AuctionHub] Xác nhận thay đổi mật khẩu thành công',
    html,
  });
}
