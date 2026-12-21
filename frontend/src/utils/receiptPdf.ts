import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Bill, BillItem } from '../types';
import { formatPaymentMethod } from './format';
import { buildWhatsAppReceiptUrl } from './whatsapp';

interface GroupedPdfLine {
  productName: string;
  unitPrice: number;
  totalQuantity: number;
  totalLineAmount: number;
  hasWarranty: boolean;
  warrantyDuration?: number;
  warrantyUnit?: string;
  warrantyExpiryDate?: string;
  units: BillItem[];
}

function formatLkr(amount: number): string {
  return `Rs ${(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatWarrantyUnit(duration?: number, unit?: string): string {
  const n = duration || 0;
  if (!n || !unit) return '';
  const upper = unit.toUpperCase();
  if (upper === 'DAYS') return `${n} ${n === 1 ? 'Day' : 'Days'}`;
  if (upper === 'MONTHS') return `${n} ${n === 1 ? 'Month' : 'Months'}`;
  if (upper === 'YEARS') return `${n} ${n === 1 ? 'Year' : 'Years'}`;
  return `${n} ${unit.toLowerCase()}`;
}

function groupBillItems(items: BillItem[]): GroupedPdfLine[] {
  const grouped: GroupedPdfLine[] = [];
  const indexByKey = new Map<string, number>();

  for (const item of items) {
    const key = [
      item.productId || '',
      item.productName,
      item.unitPrice.toFixed(2),
      String(item.hasWarranty),
      String(item.warrantyDuration || ''),
      String(item.warrantyUnit || ''),
      String(item.warrantyExpiryDate || ''),
    ].join('|');

    const existingIdx = indexByKey.get(key);
    const qty = Math.max(1, item.quantity || 1);
    const lineTot = item.lineTotal ?? item.unitPrice * qty;

    if (existingIdx !== undefined) {
      const group = grouped[existingIdx];
      group.totalQuantity += qty;
      group.totalLineAmount = Math.round((group.totalLineAmount + lineTot) * 100) / 100;
      group.units.push(item);
    } else {
      indexByKey.set(key, grouped.length);
      grouped.push({
        productName: item.productName,
        unitPrice: item.unitPrice,
        totalQuantity: qty,
        totalLineAmount: Math.round(lineTot * 100) / 100,
        hasWarranty: item.hasWarranty,
        warrantyDuration: item.warrantyDuration,
        warrantyUnit: item.warrantyUnit,
        warrantyExpiryDate: item.warrantyExpiryDate,
        units: [item],
      });
    }
  }
  return grouped;
}

export async function generateReceiptPdfBlob(bill: Bill): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const ensureSpace = (neededMm: number, currentY: number): number => {
    if (currentY + neededMm > pageHeight - 18) {
      doc.addPage();
      return 18;
    }
    return currentY;
  };

  // Top Navy Header Band
  doc.setFillColor(20, 35, 68); // #142344
  doc.rect(0, 0, pageWidth, 35, 'F');

  // Amber Accent Stripe
  doc.setFillColor(255, 176, 32); // #FFB020
  doc.rect(0, 35, pageWidth, 2, 'F');

  // Eyebrow + Shop Name & Contact
  doc.setTextColor(255, 176, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('OFFICIAL TAX INVOICE & DIGITAL WARRANTY', margin, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(bill.retailerBusinessName || 'WarranTrack Retail Store', margin, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(196, 206, 223);
  if (bill.retailerAddress) {
    doc.text(bill.retailerAddress, margin, 23, { maxWidth: contentWidth - 58 });
  }
  const contactParts = [
    bill.retailerContactPhone ? `Tel: ${bill.retailerContactPhone}` : '',
    bill.retailerContactEmail ? `Email: ${bill.retailerContactEmail}` : '',
  ].filter(Boolean);
  if (contactParts.length > 0) {
    doc.text(contactParts.join('   |   '), margin, 29, { maxWidth: contentWidth - 58 });
  }

  // Invoice Number Badge on Right
  doc.setFillColor(255, 176, 32);
  doc.roundedRect(pageWidth - margin - 50, 9, 50, 17, 2.5, 2.5, 'F');
  doc.setTextColor(20, 35, 68);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('INVOICE NUMBER', pageWidth - margin - 25, 14.5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(bill.invoiceNumber || 'INVOICE', pageWidth - margin - 25, 21.5, { align: 'center' });

  let y = 44;

  // Billed To & Invoice Details Box
  doc.setFillColor(250, 243, 227);
  doc.setDrawColor(224, 207, 175);
  doc.roundedRect(margin, y, contentWidth, 25, 2.5, 2.5, 'FD');

  doc.setTextColor(77, 95, 130);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('BILLED TO', margin + 4, y + 6);

  doc.setTextColor(20, 35, 68);
  doc.setFontSize(10.5);
  doc.text(bill.customerName || 'Walk-in Customer', margin + 4, y + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(54, 72, 107);
  const custMeta = [bill.customerPhone, bill.customerEmail].filter(Boolean).join('  •  ');
  doc.text(custMeta || 'Walk-in Cash Sale', margin + 4, y + 19);

  const rightColX = pageWidth - margin - 4;
  doc.setTextColor(77, 95, 130);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('INVOICE DETAILS', rightColX, y + 6, { align: 'right' });

  const issuedDate = bill.createdAt
    ? new Date(bill.createdAt).toLocaleString('en-LK')
    : new Date().toLocaleString('en-LK');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 35, 68);
  doc.text(issuedDate, rightColX, y + 12.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 122, 85);
  const payText = `PAID  •  ${formatPaymentMethod(bill.paymentMethod)}${bill.paymentNotes ? ` (${bill.paymentNotes})` : ''}`;
  doc.text(payText, rightColX, y + 19, { align: 'right', maxWidth: 80 });

  y += 32;

  // Grouped Itemized Table
  const groupedLines = groupBillItems(bill.items);

  doc.setFillColor(20, 35, 68);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(250, 243, 227);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('#', margin + 4, y + 5.3, { align: 'center' });
  doc.text('ITEM & UNIT DETAILS', margin + 10, y + 5.3);
  doc.text('QTY', margin + 108, y + 5.3, { align: 'right' });
  doc.text('UNIT PRICE', margin + 142, y + 5.3, { align: 'right' });
  doc.text('AMOUNT', pageWidth - margin - 3, y + 5.3, { align: 'right' });
  y += 8;

  groupedLines.forEach((group, idx) => {
    const serials = group.units
      .map((u, uIdx) => ({ serial: u.serialNumber, unitNum: uIdx + 1 }))
      .filter((s) => s.serial && s.serial.trim().length > 0);

    const warrantyLine = group.hasWarranty
      ? `${formatWarrantyUnit(group.warrantyDuration, group.warrantyUnit)} Warranty${
          group.warrantyExpiryDate ? ` • Valid until ${group.warrantyExpiryDate}` : ''
        }`
      : 'Standard retail sale (no warranty)';

    const serialsLine =
      serials.length > 0
        ? serials
            .map((s) => (group.totalQuantity > 1 ? `#${s.unitNum} S/N: ${s.serial}` : `S/N: ${s.serial}`))
            .join('  |  ')
        : '';

    const wrappedSerials = serialsLine ? doc.splitTextToSize(serialsLine, 92) : [];
    const rowHeight = 11 + (wrappedSerials.length > 0 ? wrappedSerials.length * 3.8 + 1 : 0);
    y = ensureSpace(rowHeight + 4, y);

    if (idx % 2 === 1) {
      doc.setFillColor(248, 243, 233);
      doc.rect(margin, y, contentWidth, rowHeight, 'F');
    }

    doc.setDrawColor(232, 222, 202);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

    doc.setTextColor(77, 95, 130);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(String(idx + 1), margin + 4, y + 5.5, { align: 'center' });

    doc.setTextColor(20, 35, 68);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(group.productName || 'Product', margin + 10, y + 5.5, { maxWidth: 92 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(group.hasWarranty ? 5 : 107, group.hasWarranty ? 122 : 120, group.hasWarranty ? 85 : 148);
    doc.text(warrantyLine, margin + 10, y + 9.5, { maxWidth: 92 });

    if (wrappedSerials.length > 0) {
      doc.setFont('courier', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(54, 72, 107);
      doc.text(wrappedSerials, margin + 10, y + 13.5);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(20, 35, 68);
    doc.text(String(group.totalQuantity), margin + 108, y + 5.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(77, 95, 130);
    doc.text(formatLkr(group.unitPrice), margin + 142, y + 5.5, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 35, 68);
    doc.text(formatLkr(group.totalLineAmount), pageWidth - margin - 3, y + 5.5, { align: 'right' });

    y += rowHeight;
  });

  y += 6;
  y = ensureSpace(42, y);

  // Left: Warranty Policy; Right: Totals
  const policyY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(20, 35, 68);
  doc.text('WARRANTY & RETURN POLICY', margin, policyY + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(77, 95, 130);
  doc.text(
    'Warranty items are covered under manufacturer/retailer terms against manufacturing defects. Present this invoice or scan the QR certificate below when submitting a claim.',
    margin,
    policyY + 6.5,
    { maxWidth: 90 }
  );

  const totalsWidth = 76;
  const totalsX = pageWidth - margin - totalsWidth;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(77, 95, 130);
  doc.text('Subtotal', totalsX, y + 2);
  doc.setTextColor(20, 35, 68);
  doc.setFont('helvetica', 'bold');
  doc.text(formatLkr(bill.subtotal), pageWidth - margin, y + 2, { align: 'right' });
  y += 6;

  if ((bill.discountAmount || 0) > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(5, 122, 85);
    doc.text('Discount', totalsX, y + 1);
    doc.text(`- ${formatLkr(bill.discountAmount)}`, pageWidth - margin, y + 1, { align: 'right' });
    y += 5.5;
  }

  if ((bill.taxAmount || 0) > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(77, 95, 130);
    doc.text('Tax / VAT', totalsX, y + 1);
    doc.setTextColor(20, 35, 68);
    doc.text(`+ ${formatLkr(bill.taxAmount)}`, pageWidth - margin, y + 1, { align: 'right' });
    y += 5.5;
  }

  // Grand Total Highlight Band
  doc.setFillColor(20, 35, 68);
  doc.roundedRect(totalsX - 3, y, totalsWidth + 3, 10, 2, 2, 'F');
  doc.setTextColor(250, 243, 227);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('GRAND TOTAL', totalsX, y + 6.3);
  doc.setTextColor(255, 176, 32);
  doc.setFontSize(11);
  doc.text(formatLkr(bill.grandTotal), pageWidth - margin - 2, y + 6.5, { align: 'right' });
  y += 14;

  // Cash-only tender details
  if (bill.paymentMethod === 'CASH') {
    const received = bill.receivedAmount ?? bill.grandTotal;
    const change = bill.changeAmount ?? Math.max(0, received - bill.grandTotal);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(77, 95, 130);
    doc.text('Cash Received', totalsX, y);
    doc.setTextColor(20, 35, 68);
    doc.setFont('helvetica', 'bold');
    doc.text(formatLkr(received), pageWidth - margin, y, { align: 'right' });
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(77, 95, 130);
    doc.text('Change Returned', totalsX, y);
    doc.setTextColor(5, 122, 85);
    doc.setFont('helvetica', 'bold');
    doc.text(formatLkr(change), pageWidth - margin, y, { align: 'right' });
    y += 6;
  }

  y = Math.max(y, policyY + 24);

  // Scannable Digital Warranty QR Certificates
  const warrantyItems = bill.items.filter((i) => i.hasWarranty && i.qrToken);
  if (warrantyItems.length > 0) {
    y += 3;
    y = ensureSpace(38, y);

    doc.setDrawColor(224, 207, 175);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    doc.setTextColor(20, 35, 68);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`DIGITAL WARRANTY CERTIFICATES (${warrantyItems.length})`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(77, 95, 130);
    doc.text('Scan with any smartphone camera to verify authenticity online.', margin, y + 4.3);
    y += 8.5;

    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    for (const wItem of warrantyItems) {
      y = ensureSpace(28, y);
      const verifyUrl = `${origin}/verify/${wItem.qrToken}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 160,
        margin: 1,
        color: { dark: '#142344', light: '#FFFFFF' },
      });

      doc.setFillColor(250, 243, 227);
      doc.setDrawColor(224, 207, 175);
      doc.roundedRect(margin, y, contentWidth, 25, 2.5, 2.5, 'FD');

      doc.addImage(qrDataUrl, 'PNG', margin + 3, y + 2.5, 20, 20);

      const textX = margin + 27;
      doc.setTextColor(20, 35, 68);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(wItem.productName, textX, y + 7.5, { maxWidth: contentWidth - 32 });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(54, 72, 107);
      const snText = wItem.serialNumber ? `Serial No: ${wItem.serialNumber}` : 'Serial No: N/A';
      const expText = wItem.warrantyExpiryDate ? `Valid Until: ${wItem.warrantyExpiryDate}` : 'Warranty Active';
      doc.text(`${snText}   •   ${expText}`, textX, y + 13.3);

      doc.setTextColor(77, 95, 130);
      doc.setFontSize(7.2);
      doc.text(verifyUrl, textX, y + 19, { maxWidth: contentWidth - 32 });

      y += 28;
    }
  }

  // Signature Lines (Handover Acceptance)
  y += 6;
  y = ensureSpace(24, y);
  const sigWidth = 65;
  const leftSigX = margin + 10;
  const rightSigX = pageWidth - margin - sigWidth - 10;

  doc.setDrawColor(191, 169, 130);
  doc.line(leftSigX, y + 10, leftSigX + sigWidth, y + 10);
  doc.line(rightSigX, y + 10, rightSigX + sigWidth, y + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(54, 72, 107);
  doc.text('Customer Signature', leftSigX + sigWidth / 2, y + 14.5, { align: 'center' });
  doc.text('Authorized Signatory', rightSigX + sigWidth / 2, y + 14.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(107, 120, 148);
  doc.text('Goods received in good condition', leftSigX + sigWidth / 2, y + 18.2, { align: 'center' });
  doc.text(bill.retailerBusinessName || 'Retailer', rightSigX + sigWidth / 2, y + 18.2, { align: 'center' });

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 130, 150);
  doc.text(
    'Thank you for your business!  •  Verified by WarranTrack Digital Warranty & POS Platform',
    pageWidth / 2,
    pageHeight - 9,
    { align: 'center' }
  );

  return doc.output('blob');
}

export async function downloadReceiptPdf(bill: Bill): Promise<void> {
  const blob = await generateReceiptPdfBlob(bill);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${bill.invoiceNumber || 'WarranTrack-Receipt'}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Generates the official PDF receipt and shares it via WhatsApp:
 * - On mobile/tablet browsers supporting Web Share Level 2, attaches the PDF file directly.
 * - On desktop browsers, downloads the PDF and opens the customer's WhatsApp chat with receipt details.
 */
export async function shareReceiptPdfOnWhatsApp(bill: Bill): Promise<'shared' | 'downloaded_and_opened'> {
  const blob = await generateReceiptPdfBlob(bill);
  const filename = `${bill.invoiceNumber || 'WarranTrack-Receipt'}.pdf`;
  const file = new File([blob], filename, { type: 'application/pdf' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `Receipt ${bill.invoiceNumber}`,
        text: `Official Receipt & Digital Warranty from ${bill.retailerBusinessName || 'WarranTrack'} (${bill.invoiceNumber})`,
      });
      return 'shared';
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  window.open(buildWhatsAppReceiptUrl(bill), '_blank', 'noopener,noreferrer');
  return 'downloaded_and_opened';
}
