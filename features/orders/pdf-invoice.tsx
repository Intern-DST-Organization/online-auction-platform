import 'server-only';

import path from 'node:path';
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';

let fontRegistered = false;

function ensureVietnameseFont() {
  if (fontRegistered) return;
  const fontsDir = path.join(process.cwd(), 'lib', 'fonts');
  Font.register({
    family: 'Roboto',
    fonts: [
      { src: path.join(fontsDir, 'Roboto-Regular.ttf'), fontWeight: 'normal' },
      { src: path.join(fontsDir, 'Roboto-Bold.ttf'), fontWeight: 'bold' },
    ],
  });
  fontRegistered = true;
}

export interface PdfInvoiceInput {
  invoiceNumber: string;
  orderCode: string;
  issuedAt: string;
  statusLabel: string;
  isPaid: boolean;
  sellerName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerAddress: string;
  productTitle: string;
  productCode: string;
  winningPrice: number;
  serviceFee: number;
  shippingFee: number;
  totalAmount: number;
  footerNote?: string;
}

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Roboto',
    fontSize: 10,
    padding: 36,
    color: '#1a1c1c',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#d7dfe7',
    paddingBottom: 14,
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#006591',
  },
  muted: {
    fontSize: 9,
    color: '#6e7881',
    marginTop: 2,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'right',
    color: '#1a1c1c',
  },
  badge: {
    marginTop: 4,
    fontSize: 9,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  twoCol: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 16,
  },
  colBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 6,
    padding: 10,
    backgroundColor: '#f8fafc',
  },
  sectionLabel: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#006591',
    marginBottom: 4,
  },
  boldLine: {
    fontWeight: 'bold',
    marginBottom: 2,
  },
  table: {
    borderWidth: 1,
    borderColor: '#d7dfe7',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 10,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#d7dfe7',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2f6',
  },
  colDesc: {
    flex: 3,
  },
  colAmount: {
    flex: 1,
    textAlign: 'right',
  },
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#f0f9ff',
  },
  totalText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#006591',
  },
  paymentBox: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: '#f0f9ff',
    borderRadius: 6,
    padding: 10,
    marginBottom: 16,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
    fontSize: 8.5,
    color: '#6e7881',
    lineHeight: 1.4,
  },
});

function OrderInvoicePdfDocument({ data }: { data: PdfInvoiceInput }) {
  return (
    <Document title={`Hóa đơn ${data.invoiceNumber}`}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>AuctionHub</Text>
            <Text style={styles.muted}>Công ty Cổ phần Đấu giá AuctionHub</Text>
            <Text style={styles.muted}>MST: 0109876543 • Hotline: 1900 1234</Text>
          </View>
          <View>
            <Text style={styles.docTitle}>HÓA ĐƠN ĐIỆN TỬ</Text>
            <Text style={styles.muted}>Số hóa đơn: {data.invoiceNumber}</Text>
            <Text style={styles.muted}>Mã đơn hàng: {data.orderCode}</Text>
            <Text style={styles.muted}>Ngày phát hành: {data.issuedAt}</Text>
            <Text
              style={[
                styles.badge,
                { color: data.isPaid ? '#15803d' : '#b45309' },
              ]}
            >
              Trạng thái: {data.statusLabel}
            </Text>
          </View>
        </View>

        {/* Buyer & Seller */}
        <View style={styles.twoCol}>
          <View style={styles.colBox}>
            <Text style={styles.sectionLabel}>BÊN BÁN / ĐƠN VỊ TỔ CHỨC</Text>
            <Text style={styles.boldLine}>{data.sellerName}</Text>
            <Text style={styles.muted}>Nền tảng đấu giá trực tuyến AuctionHub</Text>
          </View>
          <View style={styles.colBox}>
            <Text style={styles.sectionLabel}>BÊN MUA (NGƯỜI THẮNG ĐẤU GIÁ)</Text>
            <Text style={styles.boldLine}>{data.buyerName}</Text>
            {data.buyerEmail ? <Text style={styles.muted}>Email: {data.buyerEmail}</Text> : null}
            {data.buyerPhone ? <Text style={styles.muted}>SĐT: {data.buyerPhone}</Text> : null}
            {data.buyerAddress ? <Text style={styles.muted}>Địa chỉ: {data.buyerAddress}</Text> : null}
          </View>
        </View>

        {/* Itemized Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDesc}>Hạng mục</Text>
            <Text style={styles.colAmount}>Số tiền</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.colDesc}>
              {data.productTitle} ({data.productCode})
            </Text>
            <Text style={styles.colAmount}>{formatVnd(data.winningPrice)}</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.colDesc}>Phí dịch vụ sàn (10%)</Text>
            <Text style={styles.colAmount}>{formatVnd(data.serviceFee)}</Text>
          </View>
          {data.shippingFee > 0 ? (
            <View style={styles.tableRow}>
              <Text style={styles.colDesc}>Phí vận chuyển</Text>
              <Text style={styles.colAmount}>{formatVnd(data.shippingFee)}</Text>
            </View>
          ) : null}
          <View style={styles.totalRow}>
            <Text style={[styles.colDesc, styles.totalText]}>TỔNG THANH TOÁN</Text>
            <Text style={[styles.colAmount, styles.totalText]}>
              {formatVnd(data.totalAmount)}
            </Text>
          </View>
        </View>

        {/* Payment Instruction */}
        <View style={styles.paymentBox}>
          <Text style={styles.sectionLabel}>
            {data.isPaid ? 'XÁC NHẬN THANH TOÁN' : 'THÔNG TIN CHUYỂN KHOẢN THANH TOÁN'}
          </Text>
          {data.isPaid ? (
            <Text>
              Đơn hàng đã được thanh toán đầy đủ. Cảm ơn quý khách đã tham gia đấu giá tại AuctionHub.
            </Text>
          ) : (
            <>
              <Text>Ngân hàng: Techcombank - CN Sài Gòn • STK: 19038291828011</Text>
              <Text>Chủ tài khoản: CÔNG TY CP AUCTIONHUB</Text>
              <Text>
                Nội dung CK: {data.orderCode.replace('#', '').replace('-', '')}
              </Text>
            </>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            {data.footerNote ||
              'Hóa đơn điện tử được khởi tạo tự động từ hệ thống AuctionHub và có giá trị đối soát giao dịch.'}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Sinh file PDF hóa đơn điện tử dưới dạng Buffer (hỗ trợ tiếng Việt Unicode).
 */
export async function generateOrderInvoicePdfBuffer(
  data: PdfInvoiceInput,
): Promise<Buffer> {
  ensureVietnameseFont();
  const pdfBuffer = await renderToBuffer(<OrderInvoicePdfDocument data={data} />);
  return Buffer.from(pdfBuffer);
}
