import { Bill } from '../types';
import { formatPaymentMethod } from './format';
import { CUSTOMER_TRANSLATIONS, CustomerLang, getStoredCustomerLang } from './customerI18n';

function toWhatsAppSriLankaNumber(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) {
    return digits;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `94${digits}`;
  }
  return '';
}

export function buildWhatsAppReceiptUrl(bill: Bill, lang?: CustomerLang): string {
  const activeLang = lang ?? getStoredCustomerLang();
  const t = CUSTOMER_TRANSLATIONS[activeLang].whatsapp;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const lines: string[] = [
    `*${bill.retailerBusinessName || 'WarranTrack'} — ${t.digitalReceipt}*`,
    `${t.invoice}: *${bill.invoiceNumber}*`,
    `${t.customer}: ${bill.customerName || t.walkIn}`,
    '',
    `*${t.items}:*`,
  ];

  bill.items.forEach((item, idx) => {
    const priceStr = `Rs ${(item.lineTotal || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
    lines.push(`${idx + 1}. ${item.productName} x${item.quantity} — ${priceStr}`);
    if (item.serialNumber) {
      lines.push(`   S/N: ${item.serialNumber}`);
    }
    if (item.hasWarranty && item.qrToken) {
      const exp = item.warrantyExpiryDate ? ` (${t.validUntil} ${item.warrantyExpiryDate})` : '';
      lines.push(`   ${t.warranty}${exp}: ${origin}/verify/${item.qrToken}`);
    }
  });

  lines.push('');
  lines.push(
    `*${t.grandTotal}:* Rs ${(bill.grandTotal || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  );
  lines.push(`*${t.payment}:* ${formatPaymentMethod(bill.paymentMethod)}`);
  lines.push('');
  lines.push(t.thankYou);

  const phone = toWhatsAppSriLankaNumber(bill.customerPhone);
  const encoded = encodeURIComponent(lines.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
