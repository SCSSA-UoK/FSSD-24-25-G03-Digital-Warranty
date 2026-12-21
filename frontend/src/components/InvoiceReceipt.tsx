import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Bill, BillItem } from '../types';
import { ShieldCheck, CheckCircle2, Receipt, User, Calendar, Banknote, QrCode } from 'lucide-react';
import { formatPaymentMethod } from '../utils/format';

interface InvoiceReceiptProps {
  bill: Bill;
  receiptId: string;
  receiptRef?: React.RefObject<HTMLDivElement>;
}

interface GroupedInvoiceLine {
  key: string;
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

/**
 * Commercial-grade printable & on-screen Tax Invoice and Digital Warranty Passport.
 * Matches the downloadable WhatsApp PDF layout 1-to-1.
 */
export const InvoiceReceipt: React.FC<InvoiceReceiptProps> = ({ bill, receiptId, receiptRef }) => {
  const groupedLines: GroupedInvoiceLine[] = [];
  const groupIndexByKey = new Map<string, number>();

  for (const item of bill.items) {
    const key = [
      item.productId || '',
      item.productName,
      item.unitPrice.toFixed(2),
      String(item.hasWarranty),
      String(item.warrantyDuration || ''),
      String(item.warrantyUnit || ''),
      String(item.warrantyExpiryDate || ''),
    ].join('|');

    const existingIdx = groupIndexByKey.get(key);
    const qty = Math.max(1, item.quantity || 1);
    const lineTot = item.lineTotal ?? item.unitPrice * qty;

    if (existingIdx !== undefined) {
      const group = groupedLines[existingIdx];
      group.totalQuantity += qty;
      group.totalLineAmount = Math.round((group.totalLineAmount + lineTot) * 100) / 100;
      group.units.push(item);
    } else {
      groupIndexByKey.set(key, groupedLines.length);
      groupedLines.push({
        key,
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

  const isCash = bill.paymentMethod === 'CASH';
  const receivedAmount =
    bill.receivedAmount !== undefined && bill.receivedAmount !== null
      ? bill.receivedAmount
      : bill.grandTotal;
  const changeAmount =
    bill.changeAmount !== undefined && bill.changeAmount !== null
      ? bill.changeAmount
      : Math.max(0, Math.round((receivedAmount - bill.grandTotal) * 100) / 100);
  const balanceDue = Math.max(0, Math.round((bill.grandTotal - receivedAmount) * 100) / 100);
  const isOverpaidOrExact = receivedAmount >= bill.grandTotal;

  const warrantyUnits = bill.items.filter((i) => i.hasWarranty && i.qrToken);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div
      ref={receiptRef}
      id={receiptId}
      className="receipt-container bg-white dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966] rounded-2xl shadow-sm text-[#142344] dark:text-[#FAF3E3] font-sans text-xs sm:text-sm overflow-hidden transition-colors print:rounded-none print:border-none print:shadow-none print:bg-white print:text-black"
    >
      {/* Executive Navy Letterhead */}
      <div className="bg-[#142344] text-[#FAF3E3] px-5 sm:px-7 py-5 border-b-4 border-[#FFB020] print:bg-[#142344] print:text-white">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FFB020]">
              <Receipt className="w-3.5 h-3.5" />
              <span>Official Tax Invoice &amp; Digital Warranty</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white">
              {bill.retailerBusinessName || 'WarranTrack Retail Store'}
            </h1>
            {bill.retailerAddress && (
              <p className="text-xs text-[#C4CEDF] leading-snug max-w-md">{bill.retailerAddress}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] text-[#C4CEDF] pt-0.5">
              {bill.retailerContactPhone && <span>Tel: {bill.retailerContactPhone}</span>}
              {bill.retailerContactEmail && <span className="break-all">Email: {bill.retailerContactEmail}</span>}
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="inline-block px-3.5 py-2 rounded-xl bg-[#FFB020] text-[#142344] shadow-xs">
              <div className="text-[9px] font-extrabold uppercase tracking-[0.14em] opacity-80">
                Invoice Number
              </div>
              <div className="font-mono text-sm sm:text-base font-black tracking-tight">
                {bill.invoiceNumber}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Invoice Body */}
      <div className="p-3.5 sm:p-7 space-y-5">
        {/* Billed To & Payment Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#FAF3E3]/75 dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] text-xs">
          <div className="space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
              <User className="w-3 h-3 text-[#FFB020]" />
              Billed To
            </div>
            <div className="text-sm font-extrabold text-[#142344] dark:text-[#FAF3E3]">
              {bill.customerName || 'Walk-in Customer'}
            </div>
            {bill.customerPhone && (
              <div className="text-[#36486B] dark:text-[#C4CEDF] font-mono text-[11px]">
                {bill.customerPhone}
              </div>
            )}
            {bill.customerEmail && (
              <div className="text-[#4D5F82] dark:text-[#98A7C4] text-[11px] break-all">
                {bill.customerEmail}
              </div>
            )}
          </div>

          <div className="space-y-1.5 sm:text-right">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4D5F82] dark:text-[#98A7C4] flex items-center sm:justify-end gap-1.5">
              <Calendar className="w-3 h-3 text-[#FFB020]" />
              Invoice Details
            </div>
            <div className="text-xs font-semibold text-[#142344] dark:text-[#FAF3E3]">
              {new Date(bill.createdAt).toLocaleDateString('en-LK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}{' '}
              &bull;{' '}
              {new Date(bill.createdAt).toLocaleTimeString('en-LK', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <div className="flex items-center sm:justify-end gap-1.5 flex-wrap pt-0.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                <CheckCircle2 className="w-3 h-3" />
                PAID &bull; {formatPaymentMethod(bill.paymentMethod)}
              </span>
            </div>
            {bill.paymentNotes && (
              <div className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4] font-mono break-all">
                Ref: {bill.paymentNotes}
              </div>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="border border-[#E0CFAF] dark:border-[#243966] rounded-xl overflow-x-auto">
          <div className="min-w-[360px]">
          <div className="grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-2.5 bg-[#142344] text-[#FAF3E3] font-bold text-[10px] sm:text-[11px] uppercase tracking-wider">
            <span className="col-span-1 text-center">#</span>
            <span className="col-span-6 sm:col-span-5">Item &amp; Unit Details</span>
            <span className="col-span-2 sm:col-span-1 text-center">Qty</span>
            <span className="hidden sm:block sm:col-span-2 text-right">Unit Price</span>
            <span className="col-span-3 text-right">Amount</span>
          </div>

          <div className="divide-y divide-[#EFE2C8] dark:divide-[#1F3460]">
            {groupedLines.map((group, rowIdx) => {
              const serials = group.units
                .map((u, idx) => ({ serial: u.serialNumber, unitNum: idx + 1 }))
                .filter((entry) => entry.serial && entry.serial.trim().length > 0);

              return (
                <div
                  key={group.key}
                  className={`grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-3 items-start text-xs sm:text-sm ${
                    rowIdx % 2 === 1 ? 'bg-[#FAF3E3]/40 dark:bg-[#101D38]/50' : 'bg-white dark:bg-[#0D182E]'
                  }`}
                >
                  <div className="col-span-1 text-center font-mono text-[11px] font-bold text-[#4D5F82] dark:text-[#98A7C4] pt-0.5">
                    {rowIdx + 1}
                  </div>

                  <div className="col-span-6 sm:col-span-5 pr-1 min-w-0">
                    <div className="font-bold text-[#142344] dark:text-[#FAF3E3] break-words leading-snug">
                      {group.productName}
                    </div>
                    <div className="sm:hidden text-[11px] text-[#4D5F82] dark:text-[#98A7C4] mt-0.5 tabular-nums">
                      {formatLkr(group.unitPrice)} each
                    </div>

                    {group.hasWarranty ? (
                      <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold mt-1 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60 max-w-full">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span className="break-words">
                          {formatWarrantyUnit(group.warrantyDuration, group.warrantyUnit)} Warranty
                          {group.warrantyExpiryDate ? ` • Until ${group.warrantyExpiryDate}` : ''}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[10px] sm:text-[11px] text-[#6B7894] mt-0.5">
                        Standard retail sale (no warranty)
                      </div>
                    )}

                    {serials.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {serials.map((s) => (
                          <span
                            key={`${group.key}-${s.unitNum}`}
                            className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#EFE2C8]/75 dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] border border-[#D6C39E] dark:border-[#2A4172] break-all"
                          >
                            {group.totalQuantity > 1 ? `#${s.unitNum} ` : ''}S/N: {s.serial}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="col-span-2 sm:col-span-1 text-center font-bold text-[#142344] dark:text-[#FAF3E3] tabular-nums">
                    {group.totalQuantity}
                  </div>
                  <div className="hidden sm:block sm:col-span-2 text-right font-medium text-[#4D5F82] dark:text-[#98A7C4] tabular-nums">
                    {formatLkr(group.unitPrice)}
                  </div>
                  <div className="col-span-3 text-right font-extrabold text-[#142344] dark:text-[#FAF3E3] text-xs sm:text-sm tabular-nums">
                    {formatLkr(group.totalLineAmount)}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </div>

        {/* Financial Summary & Terms */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-5 pt-1">
          <div className="w-full sm:max-w-xs space-y-1.5 text-[11px] text-[#4D5F82] dark:text-[#98A7C4]">
            <p className="font-extrabold uppercase tracking-wider text-[10px] text-[#142344] dark:text-[#FAF3E3]">
              Warranty &amp; Return Policy
            </p>
            <p className="leading-relaxed">
              Warranty items are covered under manufacturer/retailer terms against manufacturing defects.
              Present this invoice or scan the QR certificate below when submitting a claim.
            </p>
          </div>

          <div className="w-full sm:max-w-xs md:max-w-sm rounded-xl border border-[#E0CFAF] dark:border-[#243966] bg-[#FAF3E3]/70 dark:bg-[#101D38] overflow-hidden text-xs sm:text-sm">
            <div className="p-3.5 space-y-1.5">
              <div className="flex justify-between text-[#4D5F82] dark:text-[#98A7C4]">
                <span>Subtotal</span>
                <span className="font-bold tabular-nums text-[#142344] dark:text-[#FAF3E3]">
                  {formatLkr(bill.subtotal)}
                </span>
              </div>

              {bill.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Discount</span>
                  <span className="tabular-nums">- {formatLkr(bill.discountAmount)}</span>
                </div>
              )}

              {bill.taxAmount > 0 && (
                <div className="flex justify-between text-[#4D5F82] dark:text-[#98A7C4]">
                  <span>Tax / VAT</span>
                  <span className="tabular-nums font-semibold">+ {formatLkr(bill.taxAmount)}</span>
                </div>
              )}
            </div>

            <div className="px-3.5 py-2.5 bg-[#142344] text-[#FAF3E3] flex justify-between items-center">
              <span className="text-xs font-extrabold uppercase tracking-wider">Grand Total</span>
              <span className="font-display text-base sm:text-lg font-black tabular-nums text-[#FFB020]">
                {formatLkr(bill.grandTotal)}
              </span>
            </div>

            {isCash && (
              <div className="px-3.5 py-2.5 space-y-1 border-t border-[#E0CFAF] dark:border-[#243966] text-xs">
                <div className="flex justify-between items-center text-[#36486B] dark:text-[#C4CEDF]">
                  <span className="font-semibold flex items-center gap-1">
                    <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Cash Received
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#142344] dark:text-[#FAF3E3]">
                    {formatLkr(receivedAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center font-bold">
                  <span className="text-[#4D5F82] dark:text-[#98A7C4]">
                    {isOverpaidOrExact ? 'Change Returned' : 'Balance Due'}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      isOverpaidOrExact
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {formatLkr(isOverpaidOrExact ? changeAmount : balanceDue)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Real Scannable Digital Warranty QR Certificates */}
        {warrantyUnits.length > 0 && (
          <div className="pt-4 border-t border-[#E0CFAF] dark:border-[#243966] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                <QrCode className="w-4 h-4 text-[#FFB020]" />
                Digital Warranty Certificates ({warrantyUnits.length})
              </div>
              <span className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4]">
                Scan with any smartphone camera to verify authenticity
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {warrantyUnits.map((wItem, idx) => {
                const verifyUrl = `${origin}/verify/${wItem.qrToken}`;
                return (
                  <div
                    key={`${wItem.qrToken}-${idx}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#FAF3E3]/70 dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966]"
                  >
                    <div className="p-1.5 bg-white rounded-lg border border-[#E0CFAF] shrink-0">
                      <QRCodeSVG value={verifyUrl} size={64} fgColor="#142344" bgColor="#FFFFFF" level="M" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] truncate">
                        {wItem.productName}
                      </div>
                      {wItem.serialNumber && (
                        <div className="font-mono text-[10px] font-bold text-[#36486B] dark:text-[#C4CEDF] truncate">
                          S/N: {wItem.serialNumber}
                        </div>
                      )}
                      {wItem.warrantyExpiryDate && (
                        <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                          Valid Until: {wItem.warrantyExpiryDate}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Handover Signature & Verification Footer */}
        <div className="pt-5 border-t border-[#E0CFAF] dark:border-[#243966] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 sm:gap-6 pt-3 text-[10px] sm:text-[11px] text-[#4D5F82] dark:text-[#98A7C4]">
            <div className="text-center">
              <div className="border-t border-dashed border-[#BFA982] dark:border-[#2E467A] pt-1.5 font-semibold">
                Customer Signature
              </div>
              <div className="text-[10px] opacity-80">Goods received in good condition</div>
            </div>
            <div className="text-center">
              <div className="border-t border-dashed border-[#BFA982] dark:border-[#2E467A] pt-1.5 font-semibold">
                Authorized Signatory
              </div>
              <div className="text-[10px] opacity-80">{bill.retailerBusinessName || 'Retailer'}</div>
            </div>
          </div>

          <div className="text-center text-[10px] sm:text-[11px] text-[#4D5F82] dark:text-[#98A7C4] pt-2 border-t border-[#EFE2C8] dark:border-[#1F3460]">
            <span className="font-bold text-[#142344] dark:text-[#FAF3E3]">Thank you for your business!</span>
            {' '}&bull; Verified by WarranTrack Digital Warranty &amp; POS Platform
          </div>
        </div>
      </div>
    </div>
  );
};
