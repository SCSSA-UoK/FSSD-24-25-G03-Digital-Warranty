import React, { useEffect, useState, useRef, useMemo } from 'react';
import { productApi, billingApi } from '../../api';
import { Product, Bill, WarrantyUnit, PaymentMethod, CreateBillRequest } from '../../types';
import { CardGridSkeleton } from '../../components/Skeleton';
import { Modal } from '../../components/Modal';
import {
  CreditCard,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldOff,
  Receipt,
  ShoppingBag,
  History,
  X,
  Banknote,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Percent,
  MessageCircle,
  Download,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CustomerLookupInput } from '../../components/CustomerLookupInput';
import { InvoiceReceipt } from '../../components/InvoiceReceipt';
import { validateSriLankaPhone, formatSriLankaPhone } from '../../utils/phoneValidation';
import { extractErrorMessage } from '../../utils/error';

interface CartLineItem {
  id: string;
  productId?: string;
  productName: string;
  brand?: string;
  category?: string;
  serialNumbers: string[];
  quantity: number;
  unitPrice: number;
  hasWarranty: boolean;
  warrantyDuration: number;
  warrantyUnit: WarrantyUnit;
  warrantyTerms: string;
}

function formatLkr(amount: number): string {
  return `Rs ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatWarrantyBadge(duration?: number, unit?: WarrantyUnit): string {
  const n = duration || 0;
  if (!n || !unit) return 'Warranty';
  switch (unit) {
    case 'DAYS':
      return `${n} ${n === 1 ? 'day' : 'days'}`;
    case 'MONTHS':
      return `${n} ${n === 1 ? 'mo' : 'mos'}`;
    case 'YEARS':
      return `${n} ${n === 1 ? 'yr' : 'yrs'}`;
    default:
      return `${n}`;
  }
}

function getLkrTenderPresets(total: number): number[] {
  if (total <= 0) return [];
  const candidates = [
    Math.ceil(total / 100) * 100,
    Math.ceil(total / 500) * 500,
    Math.ceil(total / 1000) * 1000,
    Math.ceil(total / 5000) * 5000,
    Math.ceil(total / 10000) * 10000,
  ];
  const unique: number[] = [];
  for (const val of candidates) {
    if (val > total && !unique.includes(val)) {
      unique.push(val);
    }
    if (unique.length >= 4) break;
  }
  return unique;
}

export const PosBilling: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'WARRANTY' | 'NON_WARRANTY'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Customer details
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCollapsed, setCustomerCollapsed] = useState(false);

  // Cart & pricing
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState<string>('');
  const [taxAmount, setTaxAmount] = useState<string>('');
  const [showAdjustments, setShowAdjustments] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [receivedAmount, setReceivedAmount] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Custom Item Modal
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customItem, setCustomItem] = useState({ name: '', price: '' });

  // Submission & Receipt
  const [submitting, setSubmitting] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<'download' | 'whatsapp' | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createdBill, setCreatedBill] = useState<Bill | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const serialInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    fetchActiveProducts();
  }, []);

  // Keyboard shortcut: press "/" outside an input to jump to catalog search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !showCustomModal && !createdBill) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
      if (e.key === 'Escape' && createdBill) {
        setCreatedBill(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCustomModal, createdBill]);

  const fetchActiveProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await productApi.getProducts(true);
      setProducts(res.content);
    } catch (err) {
      console.error('Failed to load products for POS', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => {
      if (item.productId) {
        map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
      }
    });
    return map;
  }, [cart]);

  const addToCart = (product: Product) => {
    const availableStock = product.stockQuantity ?? 0;
    if (availableStock <= 0) {
      setError(`Cannot add "${product.name}": Product is currently out of stock (0 available).`);
      return;
    }

    const existingIndex = cart.findIndex((item) => item.productId === product.id);
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty + 1 > availableStock) {
        setError(`Cannot add more "${product.name}": Only ${availableStock} unit(s) available in inventory.`);
        return;
      }
      const updated = [...cart];
      const existing = updated[existingIndex];
      updated[existingIndex] = {
        ...existing,
        quantity: existing.quantity + 1,
        serialNumbers: [...existing.serialNumbers, ''],
      };
      setCart(updated);
    } else {
      const isWarranty = product.hasWarranty !== false;
      const newLine: CartLineItem = {
        id: 'cart_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        productId: product.id,
        productName: `${product.brand} ${product.name}`,
        brand: product.brand,
        category: product.category,
        serialNumbers: [''],
        quantity: 1,
        unitPrice: product.price || 0,
        hasWarranty: isWarranty,
        warrantyDuration: product.warrantyDuration || 12,
        warrantyUnit: product.warrantyUnit || 'MONTHS',
        warrantyTerms: product.warrantyTerms || 'Standard manufacturer warranty',
      };
      setCart([...cart, newLine]);
    }
    setError(null);
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItem.name.trim()) return;

    const parsedPrice = Math.max(0, parseFloat(customItem.price) || 0);
    const newLine: CartLineItem = {
      id: 'custom_' + Date.now(),
      productName: customItem.name.trim(),
      brand: 'Custom Item',
      category: 'General',
      serialNumbers: [''],
      quantity: 1,
      unitPrice: parsedPrice,
      hasWarranty: false,
      warrantyDuration: 0,
      warrantyUnit: 'MONTHS',
      warrantyTerms: '',
    };
    setCart([...cart, newLine]);
    setShowCustomModal(false);
    setCustomItem({ name: '', price: '' });
  };

  const updateQuantity = (id: string, delta: number) => {
    const item = cart.find((i) => i.id === id);
    if (!item) return;

    if (delta > 0 && item.productId) {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        const availableStock = product.stockQuantity ?? 0;
        if (item.quantity + delta > availableStock) {
          setError(`Cannot increase quantity for "${item.productName}": Max available stock is ${availableStock} unit(s).`);
          return;
        }
      }
    }

    setCart((prev) =>
      prev
        .map((it) => {
          if (it.id === id) {
            const newQty = it.quantity + delta;
            if (newQty <= 0) return null;
            const nextSerials = [...it.serialNumbers];
            while (nextSerials.length < newQty) {
              nextSerials.push('');
            }
            return {
              ...it,
              quantity: newQty,
              serialNumbers: nextSerials.slice(0, newQty),
            };
          }
          return it;
        })
        .filter((it): it is CartLineItem => it !== null)
    );
    setError(null);
  };

  const updateUnitPrice = (id: string, price: number) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unitPrice: Math.max(0, price) } : item))
    );
  };

  const updateSerialNumberAt = (id: string, unitIndex: number, serial: string) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextSerials = [...item.serialNumbers];
        while (nextSerials.length < item.quantity) {
          nextSerials.push('');
        }
        nextSerials[unitIndex] = serial;
        return { ...item, serialNumbers: nextSerials };
      })
    );
    setError(null);
  };

  const toggleWarranty = (id: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.productId ? { ...item, hasWarranty: !item.hasWarranty } : item
      )
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountAmount('');
    setTaxAmount('');
    setShowAdjustments(false);
    setReceivedAmount('');
    setPaymentMethod('CASH');
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setCustomerCollapsed(false);
    setPaymentNotes('');
    setError(null);
    setFormResetKey((prev) => prev + 1);
  };

  // Calculations
  const discountAmountNum = Math.max(0, parseFloat(discountAmount) || 0);
  const taxAmountNum = Math.max(0, parseFloat(taxAmount) || 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const grandTotal = Math.max(0, subtotal - discountAmountNum + taxAmountNum);
  const totalUnitCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const isCashPayment = paymentMethod === 'CASH';
  const receivedAmountNum = Math.max(0, parseFloat(receivedAmount) || 0);
  const hasReceivedInput = isCashPayment && receivedAmount.trim() !== '';
  const effectiveReceived = isCashPayment && hasReceivedInput ? receivedAmountNum : grandTotal;
  const changeBalance = isCashPayment ? Math.round((effectiveReceived - grandTotal) * 100) / 100 : 0;
  const isCashShort = isCashPayment && hasReceivedInput && changeBalance < 0;

  const tenderPresets = useMemo(() => getLkrTenderPresets(grandTotal), [grandTotal]);

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method !== 'CASH') {
      setReceivedAmount('');
    }
  };

  const amountInputClassName =
    'w-28 px-2.5 py-1 border border-[#D6C39E] dark:border-[#2A4172] rounded-lg text-right font-bold tabular-nums bg-white dark:bg-[#0C162B] text-[#142344] dark:text-[#FAF3E3] focus:outline-none focus:ring-2 focus:ring-[#FFB020] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

  const blockNegativeNumberKeys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (['-', '+', 'e', 'E'].includes(e.key)) {
      e.preventDefault();
    }
  };

  const handleNonNegativeAmountChange =
    (setter: React.Dispatch<React.SetStateAction<string>>) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (val === '') {
        if (!e.target.validity?.badInput) {
          setter('');
        }
        return;
      }
      if (val.includes('-')) return;
      const num = parseFloat(val);
      if (!Number.isNaN(num) && num < 0) return;
      setter(val);
    };

  const hasStockViolations = cart.some((item) => {
    if (!item.productId) return false;
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) return false;
    const available = prod.stockQuantity ?? 0;
    return available <= 0 || item.quantity > available;
  });

  // Track duplicate serial numbers across cart (case-insensitive)
  const serialOccurrences = new Map<string, number>();
  cart.forEach((item) => {
    item.serialNumbers.slice(0, item.quantity).forEach((sn) => {
      const normalized = sn.trim().toLowerCase();
      if (normalized) {
        serialOccurrences.set(normalized, (serialOccurrences.get(normalized) || 0) + 1);
      }
    });
  });

  const duplicateSerialsInCart = new Set<string>(
    Array.from(serialOccurrences.entries())
      .filter(([, count]) => count > 1)
      .map(([sn]) => sn)
  );

  const hasDuplicateSerials = duplicateSerialsInCart.size > 0;

  const hasIncompleteSerials = cart.some((item) => {
    const slots = item.serialNumbers.slice(0, item.quantity);
    const filledCount = slots.filter((s) => s.trim().length > 0).length;
    if (item.hasWarranty) {
      return filledCount !== item.quantity;
    }
    return filledCount > 0 && filledCount !== item.quantity;
  });

  // Ordered list of all serial input keys so Enter jumps to the next unit's S/N field
  const allSerialKeys = useMemo(() => {
    const keys: string[] = [];
    cart.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        keys.push(`${item.id}:${i}`);
      }
    });
    return keys;
  }, [cart]);

  const handleSerialKeyDown = (key: string, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const idx = allSerialKeys.indexOf(key);
      if (idx > -1 && idx + 1 < allSerialKeys.length) {
        serialInputRefs.current[allSerialKeys[idx + 1]]?.focus();
      }
    }
  };

  const handleGenerateBill = async () => {
    if (cart.length === 0) {
      setError('Please add at least one item to the cart.');
      return;
    }

    if (isCashShort) {
      setError(`Cash received (${formatLkr(receivedAmountNum)}) is less than Grand Total (${formatLkr(grandTotal)}).`);
      return;
    }

    const hasWarrantyItems = cart.some((item) => item.hasWarranty);
    if (hasWarrantyItems && customerEmail && !customerEmail.includes('@')) {
      setError('Please enter a valid customer email for warranty registration.');
      return;
    }

    const phoneErr = validateSriLankaPhone(customerPhone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    for (const item of cart) {
      if (item.productId) {
        const prod = products.find((p) => p.id === item.productId);
        if (prod) {
          const available = prod.stockQuantity ?? 0;
          if (available <= 0) {
            setError(`Sale blocked: "${item.productName}" is out of stock (0 available). Please remove it from the cart.`);
            return;
          }
          if (item.quantity > available) {
            setError(`Sale blocked: Quantity for "${item.productName}" (${item.quantity}) exceeds available stock (${available}).`);
            return;
          }
        }
      }
    }

    const seenSerials = new Set<string>();
    for (const item of cart) {
      const trimmedSerials = item.serialNumbers.slice(0, item.quantity).map((s) => s.trim());
      const filledSerials = trimmedSerials.filter((s) => s.length > 0);

      if (item.hasWarranty && filledSerials.length !== item.quantity) {
        setError(
          `Please manually enter all ${item.quantity} serial number(s) for "${item.productName}" (${filledSerials.length} of ${item.quantity} entered).`
        );
        return;
      }

      if (!item.hasWarranty && filledSerials.length > 0 && filledSerials.length !== item.quantity) {
        setError(
          `Serial number count for "${item.productName}" (${filledSerials.length}) must match quantity (${item.quantity}), or leave all blank.`
        );
        return;
      }

      for (const sn of filledSerials) {
        const key = sn.toLowerCase();
        if (seenSerials.has(key)) {
          setError(`Duplicate serial number "${sn}" found in cart. Every physical unit must have a unique serial number.`);
          return;
        }
        seenSerials.add(key);
      }
    }

    setError(null);
    setSubmitting(true);

    const payload: CreateBillRequest = {
      customerName: customerName.trim() || 'Walk-in Customer',
      customerEmail: customerEmail.trim() || undefined,
      customerPhone: customerPhone.trim() ? formatSriLankaPhone(customerPhone) : undefined,
      discountAmount: discountAmountNum,
      taxAmount: taxAmountNum,
      receivedAmount: isCashPayment ? effectiveReceived : grandTotal,
      changeAmount: isCashPayment ? Math.max(0, changeBalance) : 0,
      paymentMethod,
      paymentNotes: paymentNotes.trim() || undefined,
      items: cart.map((item) => {
        const cleanedSerials = item.serialNumbers.slice(0, item.quantity).map((s) => s.trim());
        const hasAnySerial = cleanedSerials.some((s) => s.length > 0);
        return {
          productId: item.productId,
          productName: item.productName,
          brand: item.brand,
          category: item.category,
          serialNumber: item.quantity === 1 && cleanedSerials[0] ? cleanedSerials[0] : undefined,
          serialNumbers: hasAnySerial ? cleanedSerials : undefined,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          hasWarranty: item.hasWarranty,
          warrantyDuration: item.hasWarranty ? item.warrantyDuration : undefined,
          warrantyUnit: item.hasWarranty ? item.warrantyUnit : undefined,
          warrantyTerms: item.hasWarranty ? item.warrantyTerms : undefined,
        };
      }),
    };

    try {
      const bill = await billingApi.create(payload);
      setCreatedBill(bill);
      clearCart();
      setSearch('');
      setFilterType('ALL');
      setSelectedCategory('ALL');
      fetchActiveProducts();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'Failed to generate bill. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!createdBill) return;
    setPdfBusy('download');
    setPdfNotice(null);
    try {
      const { downloadReceiptPdf } = await import('../../utils/receiptPdf');
      await downloadReceiptPdf(createdBill);
    } finally {
      setPdfBusy(null);
    }
  };

  const handleSharePdfWhatsApp = async () => {
    if (!createdBill) return;
    setPdfBusy('whatsapp');
    setPdfNotice(null);
    try {
      const { shareReceiptPdfOnWhatsApp } = await import('../../utils/receiptPdf');
      const mode = await shareReceiptPdfOnWhatsApp(createdBill);
      if (mode === 'downloaded_and_opened') {
        setPdfNotice('PDF receipt downloaded — drag & drop it into the opened WhatsApp chat.');
      }
    } finally {
      setPdfBusy(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterType === 'WARRANTY' && p.hasWarranty === false) return false;
      if (filterType === 'NON_WARRANTY' && p.hasWarranty !== false) return false;
      if (selectedCategory !== 'ALL' && p.category?.trim() !== selectedCategory) return false;
      return true;
    });
  }, [products, search, filterType, selectedCategory]);

  const hasCustomerInfo = Boolean(customerName.trim() || customerEmail.trim() || customerPhone.trim());

  return (
    <div className="space-y-4">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF3E3] dark:bg-[#101D38] px-4 py-3.5 rounded-2xl border border-[#E0CFAF] dark:border-[#243966] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#142344] dark:bg-[#FFB020] text-[#FFB020] dark:text-[#142344] rounded-xl shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
                POS Billing Terminal
              </h1>
              <span className="hidden sm:inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF]">
                {products.length} items
              </span>
            </div>
            <p className="text-xs text-[#4D5F82] dark:text-[#98A7C4]">
              Instant point-of-sale billing with automatic QR warranty issuance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/retailer/bills"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#EFE2C8] dark:bg-[#1B2C52] hover:bg-[#E5D3B0] dark:hover:bg-[#243966] text-[#142344] dark:text-[#FAF3E3] border border-[#D6C39E] dark:border-[#2E467A] text-xs font-bold rounded-xl transition"
          >
            <History className="w-4 h-4" />
            Bills &amp; Invoice History
          </Link>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="p-1 text-rose-500 hover:text-rose-700 dark:hover:text-rose-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Product Catalog */}
        <div className="lg:col-span-7 xl:col-span-7 2xl:col-span-8">
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-4 rounded-2xl border border-[#E0CFAF] dark:border-[#243966] shadow-xs space-y-3.5">
            {/* Search + Warranty Filter + Custom Item */}
            <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4D5F82] dark:text-[#98A7C4]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search catalog products... (Press /)"
                  aria-label="Search catalog products"
                  className="w-full pl-9 pr-8 py-2 border border-[#D6C39E] dark:border-[#2A4172] rounded-xl text-xs sm:text-sm bg-white dark:bg-[#0C162B] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6B7894] focus:outline-none focus:ring-2 focus:ring-[#FFB020]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7894] hover:text-[#142344] dark:hover:text-[#FAF3E3] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-0.5 bg-[#EFE2C8] dark:bg-[#0C162B] p-1 rounded-xl border border-[#E0CFAF] dark:border-[#243966] text-xs">
                  {(
                    [
                      { key: 'ALL', label: 'All' },
                      { key: 'WARRANTY', label: 'Warranty' },
                      { key: 'NON_WARRANTY', label: 'No Warranty' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilterType(tab.key)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap ${
                        filterType === tab.key
                          ? 'bg-[#142344] text-[#FAF3E3] dark:bg-[#FFB020] dark:text-[#142344] shadow-2xs'
                          : 'text-[#4D5F82] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FAF3E3]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowCustomModal(true)}
                  className="px-3 py-2 bg-[#142344] hover:bg-[#1E3360] dark:bg-[#1B2C52] dark:hover:bg-[#243966] text-[#FAF3E3] border border-[#142344] dark:border-[#2E467A] rounded-xl text-xs font-bold flex items-center gap-1 transition shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#FFB020]" />
                  Custom Item
                </button>
              </div>
            </div>

            {/* Category Quick Filter Pills */}
            {categories.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition shrink-0 cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-[#142344] text-[#FAF3E3] border-[#142344] dark:bg-[#FFB020] dark:text-[#142344] dark:border-[#FFB020]'
                      : 'bg-[#F3E5C6]/70 dark:bg-[#0C162B] text-[#4D5F82] dark:text-[#98A7C4] border-[#E0CFAF] dark:border-[#243966] hover:border-[#142344] dark:hover:border-[#FFB020]'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#142344] text-[#FAF3E3] border-[#142344] dark:bg-[#FFB020] dark:text-[#142344] dark:border-[#FFB020]'
                        : 'bg-[#F3E5C6]/70 dark:bg-[#0C162B] text-[#4D5F82] dark:text-[#98A7C4] border-[#E0CFAF] dark:border-[#243966] hover:border-[#142344] dark:hover:border-[#FFB020]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Product Grid (always 2 cols on sm/lg/xl, 3 on 2xl — no 1-col collapse on laptops) */}
            {loadingProducts ? (
              <CardGridSkeleton count={6} variant="pos" label="Loading catalog products" />
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 px-6 text-center rounded-xl border border-dashed border-[#D6C39E] dark:border-[#243966] bg-[#F3E5C6]/40 dark:bg-[#0C162B]/60">
                <p className="text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] mb-1">
                  No matching products
                </p>
                <p className="text-xs text-[#4D5F82] dark:text-[#98A7C4]">
                  Try clearing your filters or click &ldquo;+ Custom Item&rdquo; for a one-off sale.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 max-h-[600px] 2xl:max-h-[680px] overflow-y-auto pr-1">
                {filteredProducts.map((p) => {
                  const hasW = p.hasWarranty !== false;
                  const stock = p.stockQuantity ?? 0;
                  const isOutOfStock = stock <= 0;
                  const isLowStock = stock > 0 && stock <= 5;
                  const qtyInCart = cartQtyByProductId.get(p.id) || 0;

                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        if (isOutOfStock) {
                          setError(`Cannot add "${p.name}": Product is currently out of stock (0 available).`);
                        } else {
                          addToCart(p);
                        }
                      }}
                      className={`relative p-3.5 rounded-xl border transition-all flex flex-col justify-between group ${
                        isOutOfStock
                          ? 'bg-[#EFE2C8]/60 dark:bg-[#0C162B]/40 border-[#E0CFAF] dark:border-[#1E3057] opacity-60 cursor-not-allowed'
                          : qtyInCart > 0
                          ? 'bg-white dark:bg-[#142344] border-[#FFB020] ring-1 ring-[#FFB020]/60 shadow-xs cursor-pointer'
                          : 'bg-white/85 dark:bg-[#0C162B] hover:bg-white dark:hover:bg-[#142344] border-[#E0CFAF] dark:border-[#243966] hover:border-[#142344] dark:hover:border-[#FFB020] hover:shadow-xs cursor-pointer'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-bold text-[#4D5F82] dark:text-[#98A7C4] uppercase tracking-wider truncate">
                            {p.brand}
                          </span>
                          {hasW ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 shrink-0">
                              <ShieldCheck className="w-3 h-3" />
                              {formatWarrantyBadge(p.warrantyDuration, p.warrantyUnit)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#4D5F82] dark:text-[#98A7C4] shrink-0">
                              <ShieldOff className="w-3 h-3" />
                              No Warranty
                            </span>
                          )}
                        </div>

                        <h4
                          className={`text-sm font-bold leading-snug line-clamp-1 ${
                            isOutOfStock
                              ? 'text-[#6B7894]'
                              : 'text-[#142344] dark:text-[#FAF3E3] group-hover:text-[#0B152B] dark:group-hover:text-[#FFB020]'
                          }`}
                        >
                          {p.name}
                        </h4>
                        <p className="text-xs text-[#4D5F82] dark:text-[#98A7C4] line-clamp-1 mt-0.5">
                          {p.model} &bull; {p.category}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#EFE2C8] dark:border-[#1F3460] flex items-end justify-between gap-2">
                        <div>
                          <span
                            className={`text-sm font-extrabold tabular-nums block ${
                              isOutOfStock
                                ? 'text-[#6B7894] line-through'
                                : 'text-[#142344] dark:text-[#FAF3E3]'
                            }`}
                          >
                            {formatLkr(p.price || 0)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isOutOfStock
                                ? 'text-rose-600 dark:text-rose-400'
                                : isLowStock
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isOutOfStock ? 'Out of stock' : isLowStock ? `Low stock: ${stock}` : `${stock} in stock`}
                          </span>
                        </div>

                        {!isOutOfStock && (
                          qtyInCart > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#FFB020] text-[#142344] shadow-2xs">
                              {qtyInCart} in cart
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] group-hover:bg-[#FFB020] group-hover:text-[#142344] transition-colors">
                              <Plus className="w-3.5 h-3.5" />
                              Add
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Checkout Register */}
        <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-4 lg:sticky lg:top-20">
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#243966] shadow-xs overflow-hidden flex flex-col">
            {/* Customer Section (collapsible once info is entered) */}
            <div className="p-4 border-b border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/45 dark:bg-[#0C162B]/60">
              {customerCollapsed && hasCustomerInfo ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 rounded-lg bg-[#142344] dark:bg-[#FFB020] text-[#FFB020] dark:text-[#142344] shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] truncate">
                        {customerName.trim() || 'Walk-in Customer'}
                      </p>
                      <p className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4] truncate">
                        {[customerEmail.trim(), customerPhone.trim()].filter(Boolean).join(' • ') || 'No contact info'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomerCollapsed(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#142344] dark:text-[#FAF3E3] bg-[#EFE2C8] dark:bg-[#1B2C52] hover:bg-[#E5D3B0] dark:hover:bg-[#243966] shrink-0 cursor-pointer"
                  >
                    Edit
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {hasCustomerInfo && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCustomerCollapsed(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4D5F82] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FAF3E3] cursor-pointer"
                      >
                        Collapse customer
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <CustomerLookupInput
                    key={formResetKey}
                    customerName={customerName}
                    customerEmail={customerEmail}
                    customerPhone={customerPhone}
                    onCustomerNameChange={setCustomerName}
                    onCustomerEmailChange={setCustomerEmail}
                    onCustomerPhoneChange={setCustomerPhone}
                  />
                </div>
              )}
            </div>

            {/* Cart Body */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                    Current Sale
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] tabular-nums">
                    {totalUnitCount} {totalUnitCount === 1 ? 'unit' : 'units'}
                  </span>
                </div>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="py-8 px-4 text-center border-2 border-dashed border-[#D6C39E] dark:border-[#243966] rounded-xl bg-[#F3E5C6]/35 dark:bg-[#0C162B]/40">
                  <ShoppingBag className="w-7 h-7 mx-auto text-[#8C7A5B] dark:text-[#4D5F82] mb-1.5" />
                  <p className="text-xs font-semibold text-[#142344] dark:text-[#FAF3E3]">Cart is empty</p>
                  <p className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4] mt-0.5">
                    Click any product on the left or add a custom item.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[340px] 2xl:max-h-[420px] overflow-y-auto pr-1">
                  {cart.map((item) => {
                    const linkedProduct = item.productId ? products.find((p) => p.id === item.productId) : null;
                    const availableStock = linkedProduct ? (linkedProduct.stockQuantity ?? 0) : null;
                    const isExceedingStock = availableStock !== null && item.quantity > availableStock;
                    const isZeroStock = availableStock !== null && availableStock <= 0;
                    const filledSerials = item.serialNumbers
                      .slice(0, item.quantity)
                      .filter((s) => s.trim().length > 0).length;
                    const serialsComplete = filledSerials === item.quantity;

                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl space-y-2.5 border ${
                          isZeroStock || isExceedingStock
                            ? 'bg-rose-50/70 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800/70'
                            : 'bg-white dark:bg-[#0C162B] border-[#E0CFAF] dark:border-[#243966]'
                        }`}
                      >
                        {/* Line Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="text-xs sm:text-sm font-bold text-[#142344] dark:text-[#FAF3E3] truncate">
                              {item.productName}
                            </h5>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {item.productId ? (
                                <button
                                  type="button"
                                  onClick={() => toggleWarranty(item.id)}
                                  title="Toggle warranty for this line item"
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition cursor-pointer ${
                                    item.hasWarranty
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100'
                                      : 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#4D5F82] dark:text-[#98A7C4] border-[#D6C39E] dark:border-[#2A4172]'
                                  }`}
                                >
                                  {item.hasWarranty ? (
                                    <>
                                      <ShieldCheck className="w-3 h-3" />
                                      Warranty ({formatWarrantyBadge(item.warrantyDuration, item.warrantyUnit)})
                                    </>
                                  ) : (
                                    <>
                                      <ShieldOff className="w-3 h-3" />
                                      No Warranty
                                    </>
                                  )}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#4D5F82] dark:text-[#98A7C4]">
                                  Custom Item
                                </span>
                              )}

                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                  serialsComplete
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                    : item.hasWarranty
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                    : 'text-[#4D5F82] dark:text-[#98A7C4]'
                                }`}
                              >
                                S/N {filledSerials}/{item.quantity} {item.hasWarranty ? 'Req' : 'Opt'}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.productName}`}
                            className="p-1 rounded-lg text-[#6B7894] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Stock Warning */}
                        {(isZeroStock || isExceedingStock) && (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100/70 dark:bg-rose-950/60 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isZeroStock
                                ? 'Out of stock (0 available) — remove from cart'
                                : `Quantity (${item.quantity}) exceeds available stock (${availableStock})`}
                            </span>
                          </div>
                        )}

                        {/* Qty, Editable Unit Price (wide enough for LKR), Line Total */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE2C8] dark:border-[#1F3460] text-xs">
                          <div className="inline-flex items-center border border-[#D6C39E] dark:border-[#2A4172] bg-[#FAF3E3] dark:bg-[#101D38] rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 font-bold tabular-nums text-[#142344] dark:text-[#FAF3E3]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4]">Rs</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              aria-label={`Unit price for ${item.productName}`}
                              value={item.unitPrice}
                              onKeyDown={blockNegativeNumberKeys}
                              onChange={(e) => updateUnitPrice(item.id, parseFloat(e.target.value) || 0)}
                              className="w-20 sm:w-24 px-2 py-1 border border-[#D6C39E] dark:border-[#2A4172] rounded-lg text-right text-xs font-semibold tabular-nums bg-white dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] focus:outline-none focus:ring-1 focus:ring-[#FFB020] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>

                          <span className="font-extrabold tabular-nums text-[#142344] dark:text-[#FAF3E3] text-right ml-auto">
                            {formatLkr(item.unitPrice * item.quantity)}
                          </span>
                        </div>

                        {/* Per-Unit Serial Number Inputs (Enter jumps to next unit) */}
                        <div className="space-y-1.5 pt-2 border-t border-[#EFE2C8] dark:border-[#1F3460]">
                          {Array.from({ length: item.quantity }).map((_, unitIdx) => {
                            const val = item.serialNumbers[unitIdx] || '';
                            const trimmed = val.trim();
                            const isDup = trimmed.length > 0 && duplicateSerialsInCart.has(trimmed.toLowerCase());
                            const isMissingRequired = item.hasWarranty && trimmed.length === 0;
                            const inputKey = `${item.id}:${unitIdx}`;

                            return (
                              <div key={`${item.id}-unit-${unitIdx}`} className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-[#4D5F82] dark:text-[#98A7C4] uppercase shrink-0 w-12 tabular-nums">
                                  Unit #{unitIdx + 1}
                                </span>
                                <input
                                  ref={(el) => {
                                    serialInputRefs.current[inputKey] = el;
                                  }}
                                  type="text"
                                  required={item.hasWarranty}
                                  placeholder={
                                    item.hasWarranty
                                      ? `Scan or enter S/N #${unitIdx + 1} *`
                                      : `Optional S/N #${unitIdx + 1}`
                                  }
                                  value={val}
                                  onChange={(e) => updateSerialNumberAt(item.id, unitIdx, e.target.value)}
                                  onKeyDown={(e) => handleSerialKeyDown(inputKey, e)}
                                  className={`flex-1 min-w-0 w-full px-2.5 py-1 border rounded-lg text-[11px] bg-[#FAF3E3]/50 dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6B7894] font-mono focus:outline-none focus:ring-1 ${
                                    isDup
                                      ? 'border-rose-500 focus:ring-rose-500'
                                      : isMissingRequired
                                      ? 'border-amber-400 dark:border-amber-600 focus:ring-[#FFB020]'
                                      : 'border-[#D6C39E] dark:border-[#2A4172] focus:ring-[#FFB020]'
                                  }`}
                                  title={`Physical Serial Number / IMEI for Unit #${unitIdx + 1}`}
                                />
                                {isDup && (
                                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                                    Dup
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pinned Totals, Payment & Complete Sale Footer */}
            <div className="p-4 border-t border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/55 dark:bg-[#0C162B]/80 space-y-3.5">
              {/* Totals Box */}
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[#4D5F82] dark:text-[#98A7C4]">
                  <span>Subtotal</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAdjustments((prev) => !prev)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#142344] dark:text-[#FFB020] hover:underline cursor-pointer"
                    >
                      <Percent className="w-3 h-3" />
                      {showAdjustments || discountAmountNum > 0 || taxAmountNum > 0
                        ? 'Hide Discount/Tax'
                        : '+ Discount / Tax'}
                    </button>
                    <span className="font-bold tabular-nums text-[#142344] dark:text-[#FAF3E3]">
                      {formatLkr(subtotal)}
                    </span>
                  </div>
                </div>

                {(showAdjustments || discountAmountNum > 0 || taxAmountNum > 0) && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#4D5F82] dark:text-[#98A7C4]">
                      <span>Discount (Rs)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={discountAmount}
                        onKeyDown={blockNegativeNumberKeys}
                        onChange={handleNonNegativeAmountChange(setDiscountAmount)}
                        className={`${amountInputClassName} w-full`}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#4D5F82] dark:text-[#98A7C4]">
                      <span>Tax / VAT (Rs)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={taxAmount}
                        onKeyDown={blockNegativeNumberKeys}
                        onChange={handleNonNegativeAmountChange(setTaxAmount)}
                        className={`${amountInputClassName} w-full`}
                      />
                    </label>
                  </div>
                )}

                <div className="flex items-baseline justify-between pt-2 border-t border-[#D6C39E] dark:border-[#243966]">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                    Grand Total
                  </span>
                  <span className="font-display text-lg font-black tabular-nums text-[#142344] dark:text-[#FFB020]">
                    {formatLkr(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 text-[11px]">
                  {(
                    [
                      { value: 'CASH', label: 'Cash' },
                      { value: 'CARD', label: 'Card' },
                      { value: 'LANKA_QR', label: 'LankaQR' },
                      { value: 'BANK_TRANSFER', label: 'Bank' },
                      { value: 'OTHER', label: 'Other' },
                    ] as { value: PaymentMethod; label: string }[]
                  ).map((method) => (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => handlePaymentMethodChange(method.value)}
                      className={`py-1.5 px-1 rounded-lg font-bold border transition cursor-pointer truncate ${
                        paymentMethod === method.value
                          ? 'bg-[#142344] text-[#FAF3E3] border-[#142344] dark:bg-[#FFB020] dark:text-[#142344] dark:border-[#FFB020] shadow-2xs'
                          : 'bg-white dark:bg-[#101D38] text-[#4D5F82] dark:text-[#98A7C4] border-[#D6C39E] dark:border-[#243966] hover:border-[#142344] dark:hover:border-[#FFB020]'
                      }`}
                    >
                      {method.label}
                    </button>
                  ))}
                </div>

                {/* Cash Tender (LKR-friendly presets) */}
                {isCashPayment && (
                  <div className="p-3 bg-white dark:bg-[#101D38] rounded-xl border border-[#E0CFAF] dark:border-[#243966] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-1.5">
                        <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Cash Received
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceivedAmount(grandTotal > 0 ? grandTotal.toFixed(2) : '')}
                          title="Fill exact amount"
                          className="text-[11px] px-2 py-1 rounded-lg font-bold bg-[#EFE2C8] hover:bg-[#E5D3B0] dark:bg-[#1B2C52] dark:hover:bg-[#243966] text-[#142344] dark:text-[#FAF3E3] transition cursor-pointer"
                        >
                          Exact
                        </button>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={grandTotal > 0 ? grandTotal.toFixed(2) : '0.00'}
                          aria-label="Cash received amount"
                          value={receivedAmount}
                          onKeyDown={blockNegativeNumberKeys}
                          onChange={handleNonNegativeAmountChange(setReceivedAmount)}
                          className={amountInputClassName}
                        />
                      </div>
                    </div>

                    {tenderPresets.length > 0 && (
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        {tenderPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setReceivedAmount(preset.toFixed(2))}
                            className={`text-[11px] px-2 py-0.5 rounded-md border tabular-nums transition font-semibold cursor-pointer ${
                              receivedAmountNum === preset
                                ? 'bg-[#142344] text-[#FAF3E3] border-[#142344] dark:bg-[#FFB020] dark:text-[#142344] dark:border-[#FFB020]'
                                : 'bg-[#FAF3E3] dark:bg-[#0C162B] text-[#36486B] dark:text-[#C4CEDF] border-[#E0CFAF] dark:border-[#243966] hover:border-[#142344] dark:hover:border-[#FFB020]'
                            }`}
                          >
                            Rs {preset.toLocaleString('en-LK')}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-1.5 border-t border-[#EFE2C8] dark:border-[#1F3460] font-bold">
                      <span className="text-[#4D5F82] dark:text-[#98A7C4]">
                        {isCashShort ? 'Short By:' : 'Change Due:'}
                      </span>
                      <span
                        className={`text-xs sm:text-sm px-2 py-0.5 rounded-md font-extrabold tabular-nums ${
                          !hasReceivedInput || changeBalance === 0
                            ? 'text-[#142344] dark:text-[#FAF3E3] bg-[#EFE2C8]/70 dark:bg-[#1B2C52]'
                            : changeBalance > 0
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60'
                            : 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60'
                        }`}
                      >
                        {formatLkr(hasReceivedInput ? Math.abs(changeBalance) : 0)}
                      </span>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  placeholder="Payment notes / Txn ID (optional)"
                  aria-label="Payment notes or transaction ID"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border border-[#D6C39E] dark:border-[#243966] bg-white dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6B7894] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#FFB020]"
                />
              </div>

              {/* Validation Alerts */}
              {hasStockViolations && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Adjust out-of-stock or over-limit cart items to proceed.</span>
                </div>
              )}

              {hasDuplicateSerials && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Duplicate serial numbers detected in cart.</span>
                </div>
              )}

              {!hasDuplicateSerials && cart.length > 0 && hasIncompleteSerials && (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Enter all required unit serial numbers before completing the sale.</span>
                </div>
              )}

              {isCashShort && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Cash received is less than the grand total.</span>
                </div>
              )}

              {/* Primary Checkout CTA */}
              <button
                type="button"
                onClick={handleGenerateBill}
                disabled={
                  submitting ||
                  cart.length === 0 ||
                  hasStockViolations ||
                  hasDuplicateSerials ||
                  hasIncompleteSerials ||
                  isCashShort
                }
                className="w-full py-3 bg-[#FFB020] hover:bg-[#EDA012] disabled:opacity-45 disabled:cursor-not-allowed text-[#142344] font-extrabold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                {submitting ? 'Generating Bill...' : `Complete Sale & Print (${formatLkr(grandTotal)})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Item Modal (Accessible) */}
      <Modal
        isOpen={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        title="Add Custom Line Item"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddCustomItem} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="custom-item-name"
              className="block font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5"
            >
              Item Description / Name
            </label>
            <input
              id="custom-item-name"
              type="text"
              required
              placeholder="e.g. HDMI 2.1 Cable 2m / Screen Protector"
              value={customItem.name}
              onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })}
              className="w-full px-3 py-2 border border-[#D6C39E] dark:border-[#2A4172] bg-white dark:bg-[#0C162B] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6B7894] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FFB020]"
            />
          </div>

          <div>
            <label
              htmlFor="custom-item-price"
              className="block font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5"
            >
              Unit Price (Rs)
            </label>
            <input
              id="custom-item-price"
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="0.00"
              value={customItem.price}
              onKeyDown={blockNegativeNumberKeys}
              onChange={(e) => setCustomItem({ ...customItem, price: e.target.value })}
              className="w-full px-3 py-2 border border-[#D6C39E] dark:border-[#2A4172] bg-white dark:bg-[#0C162B] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6B7894] rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFB020]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCustomModal(false)}
              className="px-4 py-2 border border-[#D6C39E] dark:border-[#2A4172] rounded-xl text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold rounded-xl cursor-pointer"
            >
              Add to Cart
            </button>
          </div>
        </form>
      </Modal>

      {/* Official Printable Bill / Receipt Modal */}
      {createdBill && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sale Completed Receipt"
          className="receipt-print-modal fixed inset-0 bg-[#080F1E]/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6 z-50 overflow-y-auto"
        >
          <div className="receipt-print-modal-card bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl w-full max-w-md sm:max-w-lg md:max-w-xl lg:max-w-2xl p-4 sm:p-6 shadow-2xl border border-[#E0CFAF] dark:border-[#243966] flex flex-col max-h-[90dvh] my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E0CFAF] dark:border-[#243966] no-print shrink-0">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Sale Completed &amp; Bill Issued!</span>
              </div>
              <button
                type="button"
                onClick={() => setCreatedBill(null)}
                className="p-1.5 rounded-lg text-[#4D5F82] dark:text-[#98A7C4] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="receipt-print-scroll flex-1 overflow-y-auto pr-1 py-2">
              <InvoiceReceipt
                bill={createdBill}
                receiptId="printable-pos-receipt"
                receiptRef={receiptRef}
              />
            </div>

            {pdfNotice && (
              <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-medium no-print">
                {pdfNotice}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E0CFAF] dark:border-[#243966] no-print shrink-0 flex-wrap">
              <button
                type="button"
                disabled={pdfBusy !== null}
                onClick={handleDownloadPdf}
                className="px-3.5 py-2 bg-[#142344] hover:bg-[#1E3360] dark:bg-[#1B2C52] dark:hover:bg-[#243966] disabled:opacity-50 text-[#FAF3E3] font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                {pdfBusy === 'download' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Download PDF
              </button>
              <button
                type="button"
                disabled={pdfBusy !== null}
                onClick={handleSharePdfWhatsApp}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                {pdfBusy === 'whatsapp' ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                Send PDF on WhatsApp
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
