export function getInitials(name: string, fallback = 'W'): string {
  const cleaned = name.trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  LANKA_QR: 'LankaQR',
  BANK_TRANSFER: 'Bank Transfer',
  ONLINE: 'Online',
  UPI: 'UPI',
  OTHER: 'Other',
};

export function formatPaymentMethod(method?: string | null): string {
  if (!method) return 'Cash';
  return PAYMENT_METHOD_LABELS[method] || method.replace(/_/g, ' ');
}
