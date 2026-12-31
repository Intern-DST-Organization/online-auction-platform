import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmailWithAttachment } from '@/lib/email/mailer';
import { generateOrderInvoicePdfBuffer } from './pdf-invoice';

export type OrderEmailEventType = 'pending_payment' | 'paid';

export interface OrderEmailDispatchResult {
  success: boolean;
  skipped?: boolean;
  reason?: string;
  orderId: string;
  eventType: OrderEmailEventType;
}

interface RawOrderEmailRow {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  winning_price: number;
  service_fee: number | null;
  total_amount: number | null;
  order_status: string | null;
  payment_deadline: string | null;
  shipping_address?: string | null;
  shipping_phone?: string | null;
  created_at: string;
  products: { id: string; title: string } | { id: string; title: string }[] | null;
  buyer:
    | { full_name: string | null; phone: string | null; address: string | null }
    | { full_name: string | null; phone: string | null; address: string | null }[]
    | null;
  seller: { full_name: string | null } | { full_name: string | null }[] | null;
}

interface RawTemplateRow {
  code: string;
  name: string;
  content: string;
  status: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}

function formatDateVi(iso: string | null): string {
  if (!iso) return 'Theo quy định đơn hàng';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function applyTemplateVariables(
  templateHtml: string,
  variables: Record<string, string>,
): string {
  let output = templateHtml;
  for (const [token, value] of Object.entries(variables)) {
    output = output.split(token).join(escapeHtml(value));
  }
  return output;
}

function wrapEmailLayout(params: {
  title: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#1a1c1c;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
    <tr>
      <td style="background:#006591;padding:20px 24px;color:#ffffff;">
        <div style="font-size:20px;font-weight:bold;">AuctionHub</div>
        <div style="font-size:13px;opacity:0.9;margin-top:4px;">${escapeHtml(params.title)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#3e4850;">
        ${params.bodyHtml}
        <div style="margin-top:24px;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;font-size:14px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#6e7881;">
        Email được gửi tự động từ hệ thống AuctionHub. File hóa đơn PDF được đính kèm theo email này.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Tự động tổng hợp dữ liệu đơn hàng, sinh PDF hóa đơn và gửi email cho người mua
 * theo 2 sự kiện: 'pending_payment' (mới thắng) và 'paid' (đã thanh toán/hoàn tất).
 */
export async function sendOrderEmailByEvent(
  orderId: string,
  eventType: OrderEmailEventType,
): Promise<OrderEmailDispatchResult> {
  const admin = createAdminClient();

  const { data: orderData, error: orderError } = await admin
    .from('orders')
    .select(
      `
      id,
      product_id,
      buyer_id,
      seller_id,
      winning_price,
      service_fee,
      total_amount,
      order_status,
      payment_deadline,
      shipping_address,
      shipping_phone,
      created_at,
      products ( id, title ),
      buyer:profiles!orders_buyer_id_fkey ( full_name, phone, address ),
      seller:profiles!orders_seller_id_fkey ( full_name )
      `,
    )
    .eq('id', orderId)
    .maybeSingle();

  const order = orderData as unknown as RawOrderEmailRow | null;

  if (orderError || !order) {
    return {
      success: false,
      reason: orderError?.message ?? 'Không tìm thấy đơn hàng.',
      orderId,
      eventType,
    };
  }

  // Kiểm tra idempotency (tránh gửi trùng nếu cột tracking đã tồn tại)
  const sentColumn =
    eventType === 'pending_payment'
      ? 'confirmation_email_sent_at'
      : 'invoice_email_sent_at';

  const { data: trackingRow } = await admin
    .from('orders')
    .select(sentColumn)
    .eq('id', orderId)
    .maybeSingle();

  if (
    trackingRow &&
    typeof trackingRow === 'object' &&
    sentColumn in trackingRow &&
    (trackingRow as Record<string, unknown>)[sentColumn]
  ) {
    return {
      success: true,
      skipped: true,
      reason: `Email cho sự kiện ${eventType} đã được gửi trước đó.`,
      orderId,
      eventType,
    };
  }

  const { data: buyerAuth, error: authErr } = await admin.auth.admin.getUserById(
    order.buyer_id,
  );
  const buyerEmail = buyerAuth?.user?.email ?? '';
  if (authErr || !buyerEmail) {
    return {
      success: false,
      reason: 'Không tìm thấy email của người mua.',
      orderId,
      eventType,
    };
  }

  const productData = Array.isArray(order.products) ? order.products[0] : order.products;
  const buyerProfile = Array.isArray(order.buyer) ? order.buyer[0] : order.buyer;
  const sellerProfile = Array.isArray(order.seller) ? order.seller[0] : order.seller;

  const winningPrice = Number(order.winning_price ?? 0);
  const serviceFee =
    order.service_fee !== null && order.service_fee !== undefined
      ? Number(order.service_fee)
      : Math.round(winningPrice * 0.1);
  const totalAmount =
    order.total_amount !== null && order.total_amount !== undefined
      ? Number(order.total_amount)
      : winningPrice + serviceFee;
  const shippingFee = Math.max(0, totalAmount - winningPrice - serviceFee);

  const shortId = order.id.slice(0, 6).toUpperCase();
  const orderCode = `#ORD-${shortId}`;
  const invoiceNumber = `HD-AH-${new Date().getFullYear()}-${shortId}`;
  const productTitle = productData?.title ?? 'Sản phẩm đấu giá';
  const productCode = `#AU-${order.product_id.slice(0, 6).toUpperCase()}`;
  const buyerName = buyerProfile?.full_name ?? buyerEmail;
  const sellerName = sellerProfile?.full_name ?? 'Người bán AuctionHub';
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const orderUrl = `${appUrl}/orders/${order.id}`;

  // Đọc template HTML đang active từ DB (fallback nếu chưa seed hoặc tạm tắt)
  const preferredCode =
    eventType === 'pending_payment' ? 'auction_won_payment' : 'payment_success_invoice';

  const { data: templatesData } = await admin
    .from('notification_templates')
    .select('code, name, content, status')
    .in('code', [preferredCode, 'invoice_order_pdf'])
    .eq('status', 'active');

  const templates = (templatesData ?? []) as unknown as RawTemplateRow[];
  const emailTemplate = templates.find((t) => t.code === preferredCode);
  const pdfTemplate = templates.find((t) => t.code === 'invoice_order_pdf');

  const variables: Record<string, string> = {
    '{{ten_nguoi_mua}}': buyerName,
    '{{ten_nguoi_ban}}': sellerName,
    '{{ten_san_pham}}': productTitle,
    '{{ma_don_hang}}': orderCode,
    '{{so_hoa_don}}': invoiceNumber,
    '{{ngay_phat_hanh}}': formatDateVi(new Date().toISOString()),
    '{{gia_trung_dau_gia}}': formatVnd(winningPrice),
    '{{tien_coc_da_dong}}': '0 ₫',
    '{{so_tien_con_lai}}': formatVnd(totalAmount),
    '{{tong_thanh_toan}}': formatVnd(totalAmount),
    '{{han_thanh_toan}}': formatDateVi(order.payment_deadline),
    '{{link_thanh_toan}}': orderUrl,
  };

  const defaultBodyHtml =
    eventType === 'pending_payment'
      ? `<p>Xin chào <strong>{{ten_nguoi_mua}}</strong>,</p>
         <p>Chúc mừng bạn đã thắng đấu giá sản phẩm <strong>{{ten_san_pham}}</strong> (Mã đơn: <strong>{{ma_don_hang}}</strong>).</p>
         <p>Tổng số tiền cần thanh toán: <strong>{{tong_thanh_toan}}</strong>. Hạn thanh toán: <strong>{{han_thanh_toan}}</strong>.</p>
         <p>Vui lòng xem phiếu xác nhận đính kèm hoặc bấm nút bên dưới để hoàn tất thanh toán.</p>`
      : `<p>Xin chào <strong>{{ten_nguoi_mua}}</strong>,</p>
         <p>Thanh toán cho đơn hàng <strong>{{ma_don_hang}}</strong> (<strong>{{ten_san_pham}}</strong>) với số tiền <strong>{{tong_thanh_toan}}</strong> đã được ghi nhận thành công.</p>
         <p>Hóa đơn điện tử PDF (số <strong>{{so_hoa_don}}</strong>) được đính kèm trong email này.</p>`;

  const rawBody = emailTemplate?.content?.trim()
    ? /<[a-z][\s\S]*>/i.test(emailTemplate.content)
      ? emailTemplate.content
      : `<p>${emailTemplate.content.replace(/\n/g, '<br />')}</p>`
    : defaultBodyHtml;

  const renderedBodyHtml = applyTemplateVariables(rawBody, variables);
  const subject =
    eventType === 'pending_payment'
      ? `[AuctionHub] Xác nhận thắng đấu giá ${orderCode} - ${productTitle}`
      : `[AuctionHub] Hóa đơn điện tử ${invoiceNumber} (${orderCode})`;

  const html = wrapEmailLayout({
    title:
      eventType === 'pending_payment'
        ? 'Xác nhận thắng đấu giá & Hướng dẫn thanh toán'
        : 'Hóa đơn điện tử giao dịch thành công',
    bodyHtml: renderedBodyHtml,
    ctaLabel: eventType === 'pending_payment' ? 'Thanh toán ngay' : 'Xem hóa đơn trực tuyến',
    ctaUrl: orderUrl,
  });

  const footerNote = pdfTemplate?.content
    ? stripHtmlTags(applyTemplateVariables(pdfTemplate.content, variables))
    : undefined;

  const pdfBuffer = await generateOrderInvoicePdfBuffer({
    invoiceNumber,
    orderCode,
    issuedAt: formatDateVi(new Date().toISOString()),
    statusLabel: eventType === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán',
    isPaid: eventType === 'paid',
    sellerName,
    buyerName,
    buyerEmail,
    buyerPhone: order.shipping_phone?.trim() || buyerProfile?.phone || '',
    buyerAddress: order.shipping_address?.trim() || buyerProfile?.address || '',
    productTitle,
    productCode,
    winningPrice,
    serviceFee,
    shippingFee,
    totalAmount,
    footerNote,
  });

  try {
    const mailResult = await sendEmailWithAttachment({
      to: buyerEmail,
      subject,
      html,
      attachments: [
        {
          filename: `hoa-don-${shortId}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    if (mailResult.skipped) {
      return {
        success: false,
        skipped: true,
        reason: mailResult.reason,
        orderId,
        eventType,
      };
    }

    await admin
      .from('orders')
      .update({
        [sentColumn]: new Date().toISOString(),
        email_last_error: null,
      } as never)
      .eq('id', orderId);

    return {
      success: true,
      orderId,
      eventType,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi gửi email không xác định.';
    await admin
      .from('orders')
      .update({ email_last_error: message } as never)
      .eq('id', orderId);

    return {
      success: false,
      reason: message,
      orderId,
      eventType,
    };
  }
}
