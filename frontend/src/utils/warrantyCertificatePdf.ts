import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Warranty } from '../types';

function formatWarrantyDuration(duration?: number, unit?: string): string {
  const n = duration || 0;
  if (!n || !unit) return 'Standard Coverage';
  const upper = unit.toUpperCase();
  if (upper === 'DAYS') return `${n} ${n === 1 ? 'Day' : 'Days'}`;
  if (upper === 'MONTHS') return `${n} ${n === 1 ? 'Month' : 'Months'}`;
  if (upper === 'YEARS') return `${n} ${n === 1 ? 'Year' : 'Years'}`;
  return `${n} ${unit.toLowerCase()}`;
}

export async function generateWarrantyCertificatePdfBlob(
  warranty: Warranty,
  holderName?: string
): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const isExpired = !warranty.eligibleForClaim || warranty.status === 'EXPIRED';

  // Outer Subtle Certificate Frame
  doc.setDrawColor(224, 207, 175); // #E0CFAF
  doc.setLineWidth(0.6);
  doc.roundedRect(10, 10, pageWidth - 20, pageHeight - 20, 4, 4, 'S');

  // Executive Navy Letterhead Band
  doc.setFillColor(20, 35, 68); // #142344
  doc.rect(10, 10, pageWidth - 20, 40, 'F');

  // Amber Accent Bar
  doc.setFillColor(255, 176, 32); // #FFB020
  doc.rect(10, 50, pageWidth - 20, 2.2, 'F');

  // Eyebrow + Title
  doc.setTextColor(255, 176, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('WARRANTRACK DIGITAL WARRANTY PLATFORM', margin, 21);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('DIGITAL WARRANTY CERTIFICATE', margin, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(196, 206, 223);
  doc.text('Official tamper-evident digital proof of warranty coverage', margin, 37.5);

  // Status Seal Badge (Top Right)
  if (isExpired) {
    doc.setFillColor(225, 29, 72); // rose-600
    doc.setTextColor(255, 255, 255);
  } else {
    doc.setFillColor(255, 176, 32); // #FFB020
    doc.setTextColor(20, 35, 68);
  }
  doc.roundedRect(pageWidth - margin - 42, 20, 42, 13, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(isExpired ? 'EXPIRED' : 'ACTIVE COVERAGE', pageWidth - margin - 21, 28, { align: 'center' });

  let y = 62;

  // Registered Product Showcase Card
  doc.setFillColor(250, 243, 227); // #FAF3E3
  doc.setDrawColor(224, 207, 175);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, 'FD');

  doc.setTextColor(77, 95, 130);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('REGISTERED PRODUCT', pageWidth / 2, y + 7.5, { align: 'center' });

  doc.setTextColor(20, 35, 68);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(warranty.productName || 'Registered Product', pageWidth / 2, y + 16, {
    align: 'center',
    maxWidth: contentWidth - 16,
  });

  const brandModel = [warranty.productBrand, warranty.productModel ? `(${warranty.productModel})` : '']
    .filter(Boolean)
    .join(' ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(54, 72, 107);
  if (brandModel) {
    doc.text(brandModel, pageWidth / 2, y + 22.5, { align: 'center' });
  }

  if (warranty.serialNumber) {
    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(20, 35, 68);
    doc.text(`Serial Number: ${warranty.serialNumber}`, pageWidth / 2, y + 29.5, { align: 'center' });
  }

  y += 42;

  // 2x2 Coverage Metadata Grid
  const colGap = 6;
  const colW = (contentWidth - colGap) / 2;
  const boxH = 22;

  const drawMetaCard = (x: number, topY: number, label: string, value: string, highlight = false) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(224, 207, 175);
    doc.roundedRect(x, topY, colW, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(77, 95, 130);
    doc.text(label, x + 4.5, topY + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    if (highlight) {
      if (isExpired) {
        doc.setTextColor(190, 18, 60);
      } else {
        doc.setTextColor(5, 122, 85);
      }
    } else {
      doc.setTextColor(20, 35, 68);
    }
    doc.text(value || '—', x + 4.5, topY + 15.5, { maxWidth: colW - 9 });
  };

  drawMetaCard(margin, y, 'AUTHORIZED RETAILER', warranty.retailerBusinessName || 'Authorized Retailer');
  drawMetaCard(
    margin + colW + colGap,
    y,
    'INVOICE REFERENCE',
    warranty.invoiceNumber || 'Registered Purchase'
  );
  y += boxH + 5;

  drawMetaCard(
    margin,
    y,
    'COVERAGE PERIOD (INCLUSIVE)',
    `${warranty.startDate}  to  ${warranty.expiryDate}`,
    true
  );
  drawMetaCard(
    margin + colW + colGap,
    y,
    'WARRANTY DURATION',
    formatWarrantyDuration(warranty.warrantyDurationSnapshot, warranty.warrantyUnitSnapshot)
  );
  y += boxH + 6;

  if (holderName && holderName.trim()) {
    doc.setFillColor(250, 243, 227);
    doc.setDrawColor(224, 207, 175);
    doc.roundedRect(margin, y, contentWidth, 13, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(77, 95, 130);
    doc.text('REGISTERED WARRANTY HOLDER:', margin + 4.5, y + 8);
    doc.setFontSize(9.5);
    doc.setTextColor(20, 35, 68);
    doc.text(holderName.trim(), margin + 62, y + 8);
    y += 18;
  }

  // Coverage Policy Terms Box
  const termsText =
    warranty.termsSnapshot && warranty.termsSnapshot.trim()
      ? warranty.termsSnapshot.trim()
      : 'Standard manufacturer and retailer warranty terms apply against manufacturing defects during the active coverage period.';
  const wrappedTerms = doc.splitTextToSize(termsText, contentWidth - 10);
  const termsHeight = Math.max(24, wrappedTerms.length * 4.5 + 14);

  doc.setFillColor(248, 244, 236);
  doc.setDrawColor(224, 207, 175);
  doc.roundedRect(margin, y, contentWidth, termsHeight, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(20, 35, 68);
  doc.text('COVERAGE POLICY TERMS', margin + 5, y + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(54, 72, 107);
  doc.text(wrappedTerms, margin + 5, y + 13.5);

  y += termsHeight + 10;

  // QR Verification Footer Card
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const verifyUrl = `${origin}/verify/${warranty.qrToken}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 220,
    margin: 1,
    color: { dark: '#142344', light: '#FFFFFF' },
  });

  const qrCardY = Math.max(y, pageHeight - 66);
  doc.setFillColor(20, 35, 68);
  doc.roundedRect(margin, qrCardY, contentWidth, 38, 3, 3, 'F');

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(pageWidth - margin - 34, qrCardY + 4, 30, 30, 2, 2, 'F');
  doc.addImage(qrDataUrl, 'PNG', pageWidth - margin - 32.5, qrCardY + 5.5, 27, 27);

  doc.setTextColor(255, 176, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('OFFICIALLY VERIFIED DIGITAL RECORD', margin + 6, qrCardY + 10.5);

  doc.setTextColor(250, 243, 227);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'Scan the QR code with any smartphone camera to confirm live warranty status.',
    margin + 6,
    qrCardY + 16.5,
    { maxWidth: contentWidth - 46 }
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(196, 206, 223);
  doc.text(`Verification ID: ${warranty.qrToken}`, margin + 6, qrCardY + 25.5, {
    maxWidth: contentWidth - 46,
  });
  doc.text(verifyUrl, margin + 6, qrCardY + 31.5, { maxWidth: contentWidth - 46 });

  // Bottom Legal Line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 130, 150);
  doc.text(
    'Issued via WarranTrack Digital Warranty Platform  •  Keep this certificate for warranty servicing & claims.',
    pageWidth / 2,
    pageHeight - 15,
    { align: 'center' }
  );

  return doc.output('blob');
}

export async function downloadWarrantyCertificatePdf(
  warranty: Warranty,
  holderName?: string
): Promise<void> {
  const blob = await generateWarrantyCertificatePdfBlob(warranty, holderName);
  const safeName = (warranty.serialNumber || warranty.invoiceNumber || warranty.id)
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `WarranTrack-Warranty-${safeName}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
