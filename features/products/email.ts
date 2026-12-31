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

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}

/**
 * Gửi email thông báo cho người bán khi Admin phê duyệt hoặc từ chối sản phẩm.
 */
export async function sendProductReviewEmail(params: {
  productId: string;
  decision: 'approved' | 'rejected';
  rejectReason?: string | null;
}) {
  const admin = createAdminClient();

  const { data: productData, error: prodErr } = await admin
    .from('products')
    .select('id, title, seller_id, starting_price, start_time, end_time')
    .eq('id', params.productId)
    .maybeSingle();

  const product = productData as unknown as {
    id: string;
    title: string;
    seller_id: string;
    starting_price: number;
    start_time: string | null;
    end_time: string | null;
  } | null;

  if (prodErr || !product) {
    return { success: false, reason: 'Không tìm thấy sản phẩm.' };
  }

  const [{ data: sellerProfile }, { data: sellerAuth }, { data: tplData }] =
    await Promise.all([
      admin
        .from('profiles')
        .select('full_name')
        .eq('id', product.seller_id)
        .maybeSingle(),
      admin.auth.admin.getUserById(product.seller_id),
      admin
        .from('notification_templates')
        .select('content')
        .eq(
          'code',
          params.decision === 'approved' ? 'product_approved' : 'product_rejected',
        )
        .eq('status', 'active')
        .maybeSingle(),
    ]);

  const sellerEmail = sellerAuth?.user?.email;
  if (!sellerEmail) {
    return { success: false, reason: 'Không tìm thấy email người bán.' };
  }

  const sellerName =
    (sellerProfile as { full_name?: string | null } | null)?.full_name?.trim() ||
    sellerEmail;
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  ).replace(/\/$/, '');
  const productUrl = `${appUrl}/auctions/${product.id}`;
  const sellUrl = `${appUrl}/sell`;
  const isApproved = params.decision === 'approved';
  const reasonText = params.rejectReason?.trim() || 'Chưa đạt tiêu chuẩn kiểm duyệt.';

  const customTpl = (tplData as { content?: string } | null)?.content?.trim();

  const defaultBody = isApproved
    ? `<p style="margin:0 0 12px;">Kính gửi <strong>${escapeHtml(sellerName)}</strong>,</p>
       <p style="margin:0 0 14px;">Chúc mừng! Yêu cầu đăng bán sản phẩm đấu giá của Quý khách đã được Quản trị viên <strong>phê duyệt</strong>.</p>
       <div style="margin:0 0 16px;padding:12px 16px;background:#f0fdf4;border-left:4px solid #16a34a;border-radius:6px;font-size:13px;color:#0f172a;">
         <div><strong>Sản phẩm:</strong> ${escapeHtml(product.title)}</div>
         <div style="margin-top:4px;"><strong>Giá khởi điểm:</strong> ${escapeHtml(formatVnd(Number(product.starting_price ?? 0)))}</div>
         <div style="margin-top:4px;"><strong>Trạng thái:</strong> Đã duyệt &amp; sẵn sàng đấu giá</div>
       </div>
       <p style="margin:0;">Quý khách có thể theo dõi phiên đấu giá trực tiếp tại đường dẫn bên dưới.</p>`
    : `<p style="margin:0 0 12px;">Kính gửi <strong>${escapeHtml(sellerName)}</strong>,</p>
       <p style="margin:0 0 14px;">Rất tiếc, yêu cầu đăng bán sản phẩm <strong>${escapeHtml(product.title)}</strong> chưa được phê duyệt trong lần kiểm duyệt này.</p>
       <div style="margin:0 0 16px;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;border-radius:6px;font-size:13px;color:#7f1d1d;">
         <div><strong>Lý do từ chối:</strong> ${escapeHtml(reasonText)}</div>
       </div>
       <p style="margin:0;">Quý khách vui lòng kiểm tra lại thông tin/hình ảnh sản phẩm và gửi lại yêu cầu đăng bán mới.</p>`;

  const bodyHtml = customTpl
    ? customTpl
        .split('{{ten_nguoi_ban}}')
        .join(escapeHtml(sellerName))
        .split('{{ten_san_pham}}')
        .join(escapeHtml(product.title))
        .split('{{ly_do_tu_choi}}')
        .join(escapeHtml(reasonText))
    : defaultBody;

  const ctaUrl = isApproved ? productUrl : sellUrl;
  const ctaLabel = isApproved ? 'Xem phiên đấu giá' : 'Đăng lại sản phẩm';
  const title = isApproved
    ? 'Sản phẩm đấu giá đã được phê duyệt'
    : 'Thông báo từ chối duyệt sản phẩm';

  const html = `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1a1c1c;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #dbe4ee;overflow:hidden;">
    <tr>
      <td style="background:#006591;padding:22px 28px;color:#ffffff;">
        <div style="font-size:20px;font-weight:bold;">AuctionHub</div>
        <div style="font-size:15px;font-weight:bold;margin-top:6px;">${escapeHtml(title)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#334155;">
        ${bodyHtml}
        <div style="margin-top:24px;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#006591;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;font-size:14px;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Email tự động từ hệ thống kiểm duyệt AuctionHub • Hotline: 1900 1234
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmailWithAttachment({
    to: sellerEmail,
    subject: isApproved
      ? `[AuctionHub] Sản phẩm "${product.title}" đã được duyệt`
      : `[AuctionHub] Sản phẩm "${product.title}" chưa được phê duyệt`,
    html,
  });
}
