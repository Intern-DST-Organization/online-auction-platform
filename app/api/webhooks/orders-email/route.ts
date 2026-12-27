import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendOrderEmailByEvent } from '@/features/orders/email';

interface SupabaseOrderWebhookPayload {
  type?: 'INSERT' | 'UPDATE' | 'DELETE';
  table?: string;
  record?: {
    id?: string;
    order_status?: string | null;
  } | null;
  old_record?: {
    id?: string;
    order_status?: string | null;
  } | null;
}

const PENDING_STATUSES = new Set(['pending_payment', 'pending', 'awaiting_payment']);
const PAID_STATUSES = new Set(['paid', 'completed']);

function isSecretValid(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const expectedSecret = process.env.ORDER_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'ORDER_WEBHOOK_SECRET chưa được cấu hình trên server.' },
      { status: 500 },
    );
  }

  const providedSecret = request.headers.get('x-webhook-secret');
  if (!isSecretValid(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let payload: SupabaseOrderWebhookPayload;
  try {
    payload = (await request.json()) as SupabaseOrderWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (payload.table && payload.table !== 'orders') {
    return NextResponse.json({ ok: true, skipped: true, reason: 'Ignored table' });
  }

  const orderId = payload.record?.id;
  const nextStatus = payload.record?.order_status ?? '';
  const prevStatus = payload.old_record?.order_status ?? '';

  if (!orderId) {
    return NextResponse.json({ error: 'Missing record.id' }, { status: 400 });
  }

  if (payload.type === 'INSERT' && PENDING_STATUSES.has(nextStatus)) {
    const result = await sendOrderEmailByEvent(orderId, 'pending_payment');
    return NextResponse.json(result, { status: result.success ? 200 : 202 });
  }

  if (
    payload.type === 'UPDATE' &&
    PAID_STATUSES.has(nextStatus) &&
    !PAID_STATUSES.has(prevStatus)
  ) {
    const result = await sendOrderEmailByEvent(orderId, 'paid');
    return NextResponse.json(result, { status: result.success ? 200 : 202 });
  }

  return NextResponse.json({
    ok: true,
    skipped: true,
    reason: `Không có sự kiện gửi email cho trạng thái ${payload.type}:${nextStatus}`,
  });
}
