'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import DOMPurify from 'dompurify';
import { Button, Input, Segmented, Select, Switch, Tag } from 'antd';
import { toast } from 'react-toastify';
import { upsertTemplateAction } from '../actions';
import type { NotificationTemplateItem, TemplateStatus } from '../types';
import { RichHtmlEditor, type RichHtmlEditorHandle } from './RichHtmlEditor';

interface TemplateEditorClientProps {
  template: NotificationTemplateItem;
}

const PDF_VARIABLES = [
  '{{so_hoa_don}}',
  '{{ngay_phat_hanh}}',
  '{{ten_nguoi_mua}}',
  '{{ten_nguoi_ban}}',
  '{{ma_phien}}',
  '{{tong_thanh_toan}}',
  '{{ma_xac_thuc_qr}}',
];

const EMAIL_VARIABLES = [
  '{{ten_nguoi_mua}}',
  '{{ten_san_pham}}',
  '{{ma_don_hang}}',
  '{{gia_trung_dau_gia}}',
  '{{tien_coc_da_dong}}',
  '{{so_tien_con_lai}}',
  '{{han_thanh_toan}}',
  '{{link_thanh_toan}}',
];

const SAMPLE_DATA: Record<string, string> = {
  '{{so_hoa_don}}': 'HD-AH-2026-0089',
  '{{ngay_phat_hanh}}': '27/12/2026',
  '{{ten_nguoi_mua}}': 'Nguyễn Văn A',
  '{{ten_nguoi_ban}}': 'Công ty Cổ phần Đấu giá AuctionHub',
  '{{ma_phien}}': '#AUC-2026-0148',
  '{{tong_thanh_toan}}': '12.300.000 ₫',
  '{{ma_xac_thuc_qr}}': 'QR-AH-884392',
  '{{ten_san_pham}}': 'Đồng hồ Cổ Vintage',
  '{{ma_don_hang}}': '#ORD-2026-0148',
  '{{gia_trung_dau_gia}}': '15.000.000 ₫',
  '{{tien_coc_da_dong}}': '3.000.000 ₫',
  '{{so_tien_con_lai}}': '12.000.000 ₫',
  '{{han_thanh_toan}}': '18:00 ngày 27/12/2026',
  '{{link_thanh_toan}}': 'https://auctionhub.vn/orders',
};

function renderWithSample(text: string, useSample: boolean): string {
  if (!useSample) return text;
  let result = text;
  for (const [key, val] of Object.entries(SAMPLE_DATA)) {
    result = result.split(key).join(val);
  }
  return result;
}

function toSafePreviewHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const html = /<[a-z][\s\S]*>/i.test(trimmed)
    ? raw
    : trimmed
        .split(/\n{2,}/)
        .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
        .join('');
  return DOMPurify.sanitize(html);
}

export function TemplateEditorClient({ template }: TemplateEditorClientProps) {
  const isPdf = template.templateType === 'invoice_pdf';
  const [name, setName] = useState(template.name);
  const [triggerEvent, setTriggerEvent] = useState(template.triggerEvent);
  const [content, setContent] = useState(template.content);
  const [status, setStatus] = useState<TemplateStatus>(template.status);

  // Tùy chọn riêng cho Hóa đơn PDF
  const [showLogo, setShowLogo] = useState(true);
  const [showBuyerTax, setShowBuyerTax] = useState(true);
  const [showDeposit, setShowDeposit] = useState(true);
  const [showQr, setShowQr] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
  const [invoicePrefix, setInvoicePrefix] = useState('HD-AH-');
  const [paperSize, setPaperSize] = useState('A4');

  // Tùy chọn riêng cho Email
  const [subject, setSubject] = useState(
    `[AuctionHub] ${template.name} ({{ma_don_hang}})`,
  );
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewMode, setPreviewMode] = useState<'sample' | 'vars'>('sample');
  const [isPending, startTransition] = useTransition();
  const editorRef = useRef<RichHtmlEditorHandle | null>(null);

  const variablesList = isPdf ? PDF_VARIABLES : EMAIL_VARIABLES;
  const useSample = previewMode === 'sample';

  const previewSubject = useMemo(
    () => renderWithSample(subject, useSample),
    [subject, useSample],
  );

  const previewHtml = useMemo(
    () => toSafePreviewHtml(renderWithSample(content, useSample)),
    [content, useSample],
  );

  const handleInsertVar = (token: string) => {
    if (editorRef.current) {
      editorRef.current.insertToken(token);
      return;
    }
    setContent((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${token}`);
  };

  const handleSave = (targetStatus: TemplateStatus) => {
    startTransition(async () => {
      const res = await upsertTemplateAction({
        id: template.id,
        code: template.code,
        name,
        templateType: template.templateType,
        triggerEvent,
        variablesCount: (content.match(/\{\{[^}]+\}\}/g) ?? []).length,
        content,
        status: targetStatus,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      setStatus(targetStatus);
      toast.success(
        targetStatus === 'active'
          ? 'Đã xuất bản thay đổi thành công!'
          : 'Đã lưu bản nháp thành công!',
      );
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#bec8d2]/70 bg-white p-4 sm:flex-row sm:items-center print:hidden">
        <div>
          <Link
            href="/ctrl-7x9k2m/templates"
            className="text-xs font-medium text-[#006591] hover:underline"
          >
            ← Quay lại danh sách mẫu
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#1a1c1c]">{name}</h1>
            <Tag className="font-mono">{template.code}</Tag>
            <Tag
              color={
                status === 'active' ? 'green' : status === 'draft' ? 'gold' : 'default'
              }
            >
              {status === 'active'
                ? 'Đang áp dụng'
                : status === 'draft'
                  ? 'Bản nháp'
                  : 'Tạm tắt'}
            </Tag>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPdf && (
            <Button onClick={() => window.print()}>Xuất thử PDF</Button>
          )}
          <Button loading={isPending} onClick={() => handleSave('draft')}>
            Lưu nháp
          </Button>
          <Button
            type="primary"
            loading={isPending}
            onClick={() => handleSave('active')}
            className="!bg-[#0ea5e9] !font-semibold hover:!bg-[#006591]"
          >
            Xuất bản thay đổi
          </Button>
        </div>
      </div>

      {/* 2-Column Split: Left Config/Editor, Right Live Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái */}
        <div className="space-y-4 lg:col-span-5 print:hidden">
          {isPdf ? (
            <>
              <div className="space-y-3 rounded-2xl border border-[#bec8d2]/70 bg-white p-5">
                <h2 className="text-sm font-bold text-[#1a1c1c]">
                  Thành phần hiển thị trên hóa đơn
                </h2>
                {[
                  {
                    label: 'Hiển thị logo & thông tin sàn',
                    checked: showLogo,
                    onChange: setShowLogo,
                  },
                  {
                    label: 'Hiển thị thông tin thuế / MST người mua',
                    checked: showBuyerTax,
                    onChange: setShowBuyerTax,
                  },
                  {
                    label: 'Hiển thị khấu trừ tiền đặt cọc',
                    checked: showDeposit,
                    onChange: setShowDeposit,
                  },
                  {
                    label: 'Hiển thị mã QR xác thực hóa đơn',
                    checked: showQr,
                    onChange: setShowQr,
                  },
                  {
                    label: 'Hiển thị chân trang & ghi chú pháp lý',
                    checked: showFooter,
                    onChange: setShowFooter,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between py-1 text-sm text-[#3e4850]"
                  >
                    <span>{item.label}</span>
                    <Switch checked={item.checked} onChange={item.onChange} />
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-[#bec8d2]/70 bg-white p-5">
                <h2 className="text-sm font-bold text-[#1a1c1c]">
                  Thông số định dạng &amp; Ghi chú
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-[#6e7881]">
                      Tiền tố mã hóa đơn
                    </label>
                    <Input
                      value={invoicePrefix}
                      onChange={(e) => setInvoicePrefix(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#6e7881]">
                      Khổ giấy
                    </label>
                    <Select
                      value={paperSize}
                      onChange={setPaperSize}
                      className="w-full"
                      options={[
                        { label: 'A4 (210 × 297 mm)', value: 'A4' },
                        { label: 'A5 (148 × 210 mm)', value: 'A5' },
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#6e7881]">
                    Ghi chú cuối hóa đơn / Nội dung mẫu (HTML)
                  </label>
                  <RichHtmlEditor
                    ref={editorRef}
                    value={content}
                    onChange={setContent}
                    minHeight={130}
                    placeholder="Nhập ghi chú chân trang hóa đơn..."
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4 rounded-2xl border border-[#bec8d2]/70 bg-white p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3e4850]">
                    Tên mẫu
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3e4850]">
                    Sự kiện kích hoạt
                  </label>
                  <Input
                    value={triggerEvent}
                    onChange={(e) => setTriggerEvent(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3e4850]">
                  Tiêu đề Email (Subject)
                </label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3e4850]">
                  Nội dung mẫu (HTML)
                </label>
                <RichHtmlEditor
                  ref={editorRef}
                  value={content}
                  onChange={setContent}
                  minHeight={240}
                  placeholder="Soạn thảo nội dung email..."
                />
              </div>
            </div>
          )}

          {/* Biến động hỗ trợ */}
          <div className="rounded-2xl border border-[#bec8d2]/70 bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#1a1c1c]">
                Biến động hỗ trợ (bấm để chèn):
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {variablesList.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => handleInsertVar(token)}
                  className="rounded-md border border-[#bec8d2] bg-[#f3f3f4] px-2.5 py-1 font-mono text-xs text-[#006591] hover:border-[#006591] hover:bg-[#c9e6ff]/50"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cột phải: Live Preview */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bec8d2]/70 bg-white px-4 py-2.5 print:hidden">
            {isPdf ? (
              <span className="text-xs font-medium text-[#3e4850]">
                Khổ {paperSize} dọc
              </span>
            ) : (
              <Segmented
                size="small"
                value={previewDevice}
                onChange={(val) => setPreviewDevice(val as 'desktop' | 'mobile')}
                options={[
                  { label: 'Máy tính', value: 'desktop' },
                  { label: 'Di động', value: 'mobile' },
                ]}
              />
            )}

            <Segmented
              size="small"
              value={previewMode}
              onChange={(val) => setPreviewMode(val as 'sample' | 'vars')}
              options={[
                { label: 'Dữ liệu mẫu thực tế', value: 'sample' },
                { label: 'Hiện mã biến', value: 'vars' },
              ]}
            />
          </div>

          {isPdf ? (
            <div className="rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start justify-between border-b border-[#e2e8f0] pb-4">
                {showLogo ? (
                  <div>
                    <p className="text-lg font-bold text-[#006591]">AuctionHub</p>
                    <p className="text-xs text-[#6e7881]">
                      Công ty Cổ phần Đấu giá AuctionHub
                    </p>
                  </div>
                ) : (
                  <div />
                )}
                <div className="text-right">
                  <p className="text-lg font-bold text-[#1a1c1c]">
                    HÓA ĐƠN ĐIỆN TỬ
                  </p>
                  <p className="text-xs text-[#6e7881] tabular-nums">
                    Số hóa đơn: {invoicePrefix}2026-0089
                  </p>
                  <p className="text-xs text-[#6e7881] tabular-nums">
                    Ngày phát hành:{' '}
                    {useSample ? '27/12/2026' : '{{ngay_phat_hanh}}'}
                  </p>
                </div>
              </div>

              <div className="my-5 grid grid-cols-2 gap-4 text-xs text-[#3e4850]">
                <div>
                  <p className="font-bold text-[#1a1c1c]">BÊN BÁN</p>
                  <p>
                    {useSample
                      ? 'Công ty Cổ phần Đấu giá AuctionHub'
                      : '{{ten_nguoi_ban}}'}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#1a1c1c]">BÊN MUA</p>
                  <p>{useSample ? 'Nguyễn Văn A' : '{{ten_nguoi_mua}}'}</p>
                  {showBuyerTax && <p>MST cá nhân: 8012345678</p>}
                </div>
              </div>

              <div className="rounded-lg border border-[#e2e8f0] p-3 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>Đồng hồ Cổ Vintage ({useSample ? '#AUC-2026-0148' : '{{ma_phien}}'})</span>
                  <span className="tabular-nums">15.000.000 ₫</span>
                </div>
                {showDeposit && (
                  <div className="mt-1 flex justify-between text-[#ba1a1a]">
                    <span>Trừ tiền cọc đã nộp:</span>
                    <span className="tabular-nums">-3.000.000 ₫</span>
                  </div>
                )}
                <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-bold text-[#006591]">
                  <span>Tổng thanh toán:</span>
                  <span className="tabular-nums">
                    {useSample ? '12.300.000 ₫' : '{{tong_thanh_toan}}'}
                  </span>
                </div>
              </div>

              {showQr && (
                <div className="mt-4 rounded-lg bg-[#f3f3f4] p-3 text-xs text-[#3e4850]">
                  Mã QR xác thực:{' '}
                  <span className="font-mono font-semibold">
                    {useSample ? 'QR-AH-884392' : '{{ma_xac_thuc_qr}}'}
                  </span>
                </div>
              )}

              {showFooter && (
                <div
                  className="mt-4 border-t border-[#e2e8f0] pt-3 text-xs text-[#6e7881] [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_a]:text-[#006591] [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}
            </div>
          ) : (
            <div
              className={`mx-auto rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm transition-all ${
                previewDevice === 'mobile' ? 'max-w-sm' : 'w-full'
              }`}
            >
              <div className="mb-4 space-y-1 border-b border-[#e2e8f0] pb-3 text-xs text-[#6e7881]">
                <p>
                  <span className="font-medium text-[#1a1c1c]">Từ:</span>{' '}
                  AuctionHub &lt;no-reply@auctionhub.vn&gt;
                </p>
                <p>
                  <span className="font-medium text-[#1a1c1c]">Đến:</span>{' '}
                  {useSample ? 'Nguyễn Văn A (mẫu)' : '{{ten_nguoi_mua}}'}
                </p>
                <p>
                  <span className="font-medium text-[#1a1c1c]">Tiêu đề:</span>{' '}
                  <span className="font-semibold text-[#1a1c1c]">
                    {previewSubject}
                  </span>
                </p>
              </div>

              <div className="space-y-4 text-sm text-[#1a1c1c]">
                <p className="text-base font-bold text-[#006591]">AuctionHub</p>
                <div
                  className="leading-relaxed text-[#3e4850] [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_a]:text-[#006591] [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
                <div className="pt-2">
                  <span className="inline-block rounded-lg bg-[#0ea5e9] px-4 py-2 text-xs font-semibold text-white">
                    Thanh toán ngay
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
