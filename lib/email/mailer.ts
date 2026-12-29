import 'server-only';

import nodemailer from 'nodemailer';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
}

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  messageId?: string;
  reason?: string;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const from = process.env.SMTP_FROM?.trim() || (user ? `AuctionHub <${user}>` : '');

  return { host, port, user, pass, from };
}

/**
 * Gửi email qua Nodemailer SMTP (server-only).
 * Nếu chưa cấu hình SMTP_USER / SMTP_PASS thì trả về skipped thay vì làm lỗi luồng chính.
 */
export async function sendEmailWithAttachment(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const { host, port, user, pass, from } = getSmtpConfig();

  if (!user || !pass) {
    return {
      sent: false,
      skipped: true,
      reason: 'Chưa cấu hình SMTP_USER hoặc SMTP_PASS trong biến môi trường.',
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const info = await transporter.sendMail({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    attachments: input.attachments?.map((att) => ({
      filename: att.filename,
      content: att.content,
      contentType: att.contentType ?? 'application/pdf',
    })),
  });

  return {
    sent: true,
    messageId: info.messageId,
  };
}
