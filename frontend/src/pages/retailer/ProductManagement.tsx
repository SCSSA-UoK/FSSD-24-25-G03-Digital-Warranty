import React, { useEffect, useState } from 'react';
import { productApi } from '../../api';
import { Product, WarrantyUnit } from '../../types';
import {
  Package,
  Plus,
  Edit2,
  Ban,
  Search,
  CheckCircle2,
  Info,
  AlertTriangle,
  X,
  ArrowUpRight,
  ShieldCheck,
  Tag,
  Layers,
  Calendar,
  Copy,
  Check,
  FileText,
} from 'lucide-react';
import { TableSkeleton } from '../../components/Skeleton';
import { NavyBannerDecor } from '../../components/GeometricDecor';

const PRODUCT_CATEGORIES = [
  'Televisions',
  'Smartphones & Tablets',
  'Laptops & Computers',
  'Home Appliances',
  'Kitchen Appliances',
  'Audio & Headphones',
  'Cameras & Photography',
  'Gaming & Consoles',
  'Wearables & Smartwatches',
  'Networking & Storage',
  'Power Tools & Hardware',
  'Accessories',
] as const;

export const ProductManagement: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [copiedModel, setCopiedModel] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState<{
    type: 'ACTIVATE' | 'DEACTIVATE';
    product: Product;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const defaultFormData = {
    name: '',
    brand: '',
    model: '',
    category: '',
    description: '',
    price: 0,
    stockQuantity: 10,
    hasWarranty: true,
    warrantyDuration: 12,
    warrantyUnit: 'MONTHS' as WarrantyUnit,
    warrantyTerms: 'Standard manufacturer warranty covering parts and labor defects under normal use.',
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [initialFormData, setInitialFormData] = useState(defaultFormData);
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await productApi.getProducts();
      setProducts(res.content);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    const onRefresh = () => fetchProducts();
    window.addEventListener('warrantrack:refresh', onRefresh);
    return () => window.removeEventListener('warrantrack:refresh', onRefresh);
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(defaultFormData);
    setInitialFormData(defaultFormData);
    setIsCustomCategory(false);
    setFormError(null);
    setShowDiscardConfirm(false);
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    const trimmedCategory = p.category?.trim() || '';
    const isPresetCategory = (PRODUCT_CATEGORIES as readonly string[]).includes(trimmedCategory);
    const editData = {
      name: p.name || '',
      brand: p.brand || '',
      model: p.model || '',
      category: trimmedCategory,
      description: p.description || '',
      price: p.price || 0,
      stockQuantity: p.stockQuantity != null ? p.stockQuantity : 0,
      hasWarranty: p.hasWarranty !== undefined ? p.hasWarranty : true,
      warrantyDuration: p.warrantyDuration || 12,
      warrantyUnit: (p.warrantyUnit as WarrantyUnit) || 'MONTHS',
      warrantyTerms: p.warrantyTerms || 'Standard manufacturer warranty covering parts and labor defects under normal use.',
    };
    setFormData(editData);
    setInitialFormData(editData);
    setIsCustomCategory(trimmedCategory.length > 0 && !isPresetCategory);
    setFormError(null);
    setShowDiscardConfirm(false);
    setShowModal(true);
  };

  const hasUnsavedChanges = () => {
    return (
      formData.name.trim() !== initialFormData.name.trim() ||
      formData.brand.trim() !== initialFormData.brand.trim() ||
      formData.model.trim() !== initialFormData.model.trim() ||
      formData.category.trim() !== initialFormData.category.trim() ||
      formData.description.trim() !== initialFormData.description.trim() ||
      formData.price !== initialFormData.price ||
      formData.stockQuantity !== initialFormData.stockQuantity ||
      formData.hasWarranty !== initialFormData.hasWarranty ||
      formData.warrantyDuration !== initialFormData.warrantyDuration ||
      formData.warrantyUnit !== initialFormData.warrantyUnit ||
      formData.warrantyTerms.trim() !== initialFormData.warrantyTerms.trim()
    );
  };

  const handleCloseAttempt = () => {
    if (hasUnsavedChanges()) {
      setShowDiscardConfirm(true);
    } else {
      forceCloseModal();
    }
  };

  const forceCloseModal = () => {
    setShowDiscardConfirm(false);
    setShowModal(false);
    setEditingProduct(null);
  };

  // Lock body scroll when any modal is open
  useEffect(() => {
    if (showModal || statusConfirm || showDiscardConfirm || detailProduct) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showModal, statusConfirm, showDiscardConfirm, detailProduct]);

  // Handle Escape key to close modals safely
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (statusConfirm && !actionLoading) {
          setStatusConfirm(null);
        } else if (showDiscardConfirm) {
          setShowDiscardConfirm(false);
        } else if (showModal) {
          handleCloseAttempt();
        } else if (detailProduct) {
          setDetailProduct(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal, showDiscardConfirm, statusConfirm, detailProduct, actionLoading, formData, initialFormData]);

  const handleCopyModel = async (model: string) => {
    try {
      await navigator.clipboard.writeText(model);
      setCopiedModel(true);
      setTimeout(() => setCopiedModel(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  useEffect(() => {
    if (statusFeedback) {
      const timer = setTimeout(() => {
        setStatusFeedback(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [statusFeedback]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedCategory = formData.category.trim();
    if (!trimmedCategory) {
      setFormError('Please select or enter a product category.');
      return;
    }
    const payload = { ...formData, category: trimmedCategory };
    try {
      if (editingProduct) {
        await productApi.updateProduct(editingProduct.id, payload);
        setStatusFeedback({
          type: 'success',
          message: `Product "${payload.name}" was updated successfully.`,
        });
      } else {
        await productApi.createProduct(payload);
        setStatusFeedback({
          type: 'success',
          message: `Product "${payload.name}" was added to your catalog.`,
        });
      }
      setShowModal(false);
      setDetailProduct(null);
      fetchProducts();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Error saving product. Please check your inputs.');
    }
  };

  const promptDeactivate = (product: Product) => {
    setStatusConfirm({ type: 'DEACTIVATE', product });
  };

  const promptActivate = (product: Product) => {
    setStatusConfirm({ type: 'ACTIVATE', product });
  };

  const executeStatusChange = async () => {
    if (!statusConfirm) return;
    const { type, product } = statusConfirm;
    setActionLoading(true);
    try {
      if (type === 'ACTIVATE') {
        await productApi.activateProduct(product.id);
        setStatusFeedback({
          type: 'success',
          message: `Product "${product.name}" has been reactivated and is now active for sales.`,
        });
      } else {
        await productApi.deactivateProduct(product.id);
        setStatusFeedback({
          type: 'success',
          message: `Product "${product.name}" has been deactivated. Historical records remain intact.`,
        });
      }
      setStatusConfirm(null);
      setDetailProduct(null);
      await fetchProducts();
    } catch (err: any) {
      setStatusFeedback({
        type: 'error',
        message: err.response?.data?.message || `Failed to ${type.toLowerCase()} product. Please try again.`,
      });
      setStatusConfirm(null);
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) ||
      p.model.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            Product Catalog &amp; Warranty Policies
          </h1>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
            Configure your store's products, warranty periods, and legal terms
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] font-bold rounded-full transition flex items-center gap-2 text-xs shadow-xs self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Product
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#7E8AA4]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name, brand, model..."
          className="w-full pl-10 pr-4 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-full text-sm"
        />
      </div>

      {/* Status Feedback Notification */}
      {statusFeedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs font-medium animate-in fade-in duration-200 ${
            statusFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800/60'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{statusFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition text-slate-500 dark:text-slate-400 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Essential-Details Product Table */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} label="Loading product catalog" />
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#556585] dark:text-[#FFB020] flex items-center justify-center mx-auto border border-[#DFCFAE] dark:border-[#2C4375]">
              <Package className="w-6 h-6" />
            </div>
            <p className="font-display text-sm font-bold text-[#142344] dark:text-[#FAF3E3]">
              No products found
            </p>
            <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
              Click "Add New Product" to begin building your catalog.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <table className="w-full table-fixed text-left border-collapse text-[#36486B] dark:text-[#C4CEDF]">
              <thead className="bg-[#EFE2C8]/90 dark:bg-[#16274B] text-[11px] font-bold uppercase tracking-[0.08em] text-[#36486B] dark:text-[#C4CEDF] border-b border-[#E0CFAF] dark:border-[#243966] select-none">
                <tr>
                  <th scope="col" className="w-auto px-3 sm:px-4 xl:px-6 py-3.5">Product</th>
                  <th scope="col" className="hidden sm:table-cell sm:w-[22%] md:w-[17%] lg:w-[16%] px-3 sm:px-4 xl:px-5 py-3.5">Price</th>
                  <th scope="col" className="hidden md:table-cell md:w-[21%] lg:w-[18%] px-3 sm:px-4 xl:px-5 py-3.5">Inventory</th>
                  <th scope="col" className="hidden lg:table-cell lg:w-[14%] px-3 xl:px-5 py-3.5">Status</th>
                  <th scope="col" className="w-[84px] sm:w-[96px] xl:w-[108px] px-2 sm:px-3 xl:px-5 py-3.5 text-right">Actions</th>
                  <th scope="col" className="hidden sm:table-cell w-10 xl:w-12 pr-3 xl:pr-5 py-3.5" aria-label="Open product details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBC0] dark:divide-[#243966] text-xs">
                {filtered.map((p) => {
                  const isDetailOpen = detailProduct?.id === p.id;
                  return (
                    <tr
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setCopiedModel(false);
                        setDetailProduct(p);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setCopiedModel(false);
                          setDetailProduct(p);
                        }
                      }}
                      aria-label={`View full details for ${p.brand ? `${p.brand} ` : ''}${p.name}`}
                      className={`group cursor-pointer transition-colors focus:outline-none focus-visible:bg-[#F3E5C6] dark:focus-visible:bg-[#1B2D56] ${
                        isDetailOpen
                          ? 'bg-[#F3E5C6] dark:bg-[#1B2D56]'
                          : 'hover:bg-[#F3E5C6]/65 dark:hover:bg-[#16274B]/55'
                      }`}
                    >
                      {/* Product */}
                      <td className="px-3 sm:px-4 xl:px-6 py-3.5 sm:py-4 align-middle">
                        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] border border-[#DFCFAE] dark:border-[#2C4375] flex items-center justify-center text-[#142344] dark:text-[#FFB020] shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-bold text-sm text-[#142344] dark:text-[#FAF3E3] group-hover:text-[#142344] dark:group-hover:text-[#FFB020] transition-colors leading-snug truncate">
                              {p.brand ? `${p.brand} ` : ''}{p.name}
                            </div>
                            <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-0.5 truncate">
                              {p.category}
                            </div>
                            <div className="sm:hidden font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] tabular-nums mt-1">
                              Rs {(p.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <div className="lg:hidden flex flex-wrap items-center gap-1.5 mt-1.5">
                              <span className="md:hidden inline-flex items-center">
                                {(p.stockQuantity ?? 0) > 5 ? (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    {p.stockQuantity} in stock
                                  </span>
                                ) : (p.stockQuantity ?? 0) > 0 ? (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF4DA] dark:bg-amber-950/60 text-[#8F5800] dark:text-[#FFB020] border border-[#FAD37A] dark:border-amber-800/60">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                    {p.stockQuantity} left (Low)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100/90 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300/70 dark:border-rose-800/60">
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                    Out of stock
                                  </span>
                                )}
                              </span>
                              {p.active ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border border-[#D6C39E] dark:border-[#2C4375]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                  Deactivated
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Price */}
                      <td className="hidden sm:table-cell px-3 sm:px-4 xl:px-5 py-4 align-middle break-words">
                        <span className="font-display text-sm font-bold text-[#142344] dark:text-[#FAF3E3] tabular-nums">
                          Rs {(p.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* Inventory */}
                      <td className="hidden md:table-cell px-3 sm:px-4 xl:px-5 py-4 align-middle">
                        {(p.stockQuantity ?? 0) > 5 ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            <span>{p.stockQuantity} in stock</span>
                          </span>
                        ) : (p.stockQuantity ?? 0) > 0 ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF4DA] dark:bg-amber-950/60 text-[#8F5800] dark:text-[#FFB020] border border-[#FAD37A] dark:border-amber-800/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>{p.stockQuantity} left (Low)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100/90 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300/70 dark:border-rose-800/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                            <span>Out of stock</span>
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="hidden lg:table-cell px-3 xl:px-5 py-4 align-middle">
                        {p.active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border border-[#D6C39E] dark:border-[#2C4375]">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                            Deactivated
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td
                        className="px-2 sm:px-3 xl:px-5 py-4 align-middle text-right"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-[#EFE2C8] hover:bg-[#142344] text-[#142344] hover:text-[#FAF3E3] border border-[#D6C39E] dark:bg-[#1B2C52] dark:hover:bg-[#FFB020] dark:text-[#FAF3E3] dark:hover:text-[#0B152B] dark:border-[#2C4375] transition-all shadow-2xs active:scale-95 cursor-pointer"
                            title="Edit Product"
                            aria-label="Edit product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {p.active ? (
                            <button
                              type="button"
                              onClick={() => promptDeactivate(p)}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-[#EFE2C8] hover:bg-rose-600 text-[#142344] hover:text-white border border-[#D6C39E] hover:border-rose-600 dark:bg-[#1B2C52] dark:hover:bg-rose-600 dark:text-[#FAF3E3] dark:border-[#2C4375] transition-all shadow-2xs active:scale-95 cursor-pointer"
                              title="Deactivate Product"
                              aria-label="Deactivate product"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => promptActivate(p)}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-[#EFE2C8] hover:bg-emerald-600 text-[#142344] hover:text-white border border-[#D6C39E] hover:border-emerald-600 dark:bg-[#1B2C52] dark:hover:bg-emerald-600 dark:text-[#FAF3E3] dark:border-[#2C4375] transition-all shadow-2xs active:scale-95 cursor-pointer"
                              title="Reactivate Product"
                              aria-label="Reactivate product"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Trailing Row Open Indicator */}
                      <td className="hidden sm:table-cell w-10 xl:w-12 pr-3 xl:pr-5 py-4 align-middle text-right">
                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-all ${
                            isDetailOpen
                              ? 'bg-[#FFB020] text-[#142344]'
                              : 'text-[#7E8AA4] dark:text-[#6679A3] group-hover:bg-[#FFB020] group-hover:text-[#142344]'
                          }`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Centered Product Details Dialog */}
      {detailProduct && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#080F1E]/70 backdrop-blur-xs"
          onClick={() => setDetailProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailProduct.name} details`}
            className="relative w-full max-w-xl max-h-[88dvh] bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] shadow-[0_24px_60px_-20px_rgba(20,35,68,0.45)] border border-[#E0CFAF] dark:border-[#2A4172] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Deep Navy Branded Header */}
            <div className="relative bg-[#142344] dark:bg-[#091122] px-6 py-6 border-b border-[#243966] text-[#FAF3E3] shrink-0 overflow-hidden">
              <NavyBannerDecor />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#1D315C] ring-2 ring-[#FFB020]/55 flex items-center justify-center text-[#FFB020] shrink-0 shadow-lg">
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight leading-tight truncate">
                      {detailProduct.brand ? `${detailProduct.brand} ` : ''}{detailProduct.name}
                    </h2>
                    <div className="flex items-center gap-2 flex-wrap">
                      {detailProduct.active ? (
                        <span className="inline-flex items-center gap-1 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-bold">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border bg-white/15 text-[#D2DCEB] border-white/25 px-2.5 py-0.5 text-[11px] font-bold">
                          Deactivated
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyModel(detailProduct.model)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#C7D4EC] hover:text-[#FFB020] transition cursor-pointer bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15"
                        title="Copy model number"
                      >
                        <span>Model: {detailProduct.model}</span>
                        {copiedModel ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailProduct(null)}
                  className="p-2 rounded-full text-[#C7D4EC] hover:text-[#142344] hover:bg-[#FFB020] bg-white/10 border border-white/15 transition cursor-pointer shrink-0"
                  aria-label="Close product details"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {/* Specifications & Pricing */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Catalog Specifications</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">Unit price</div>
                    <div className="font-display text-base font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1 tabular-nums">
                      Rs {(detailProduct.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1">
                      <Layers className="w-3 h-3 text-[#D48A00] dark:text-[#FFB020]" /> Stock
                    </div>
                    <div className="font-display text-base font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1 tabular-nums">
                      {detailProduct.stockQuantity ?? 0} units
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1">
                      <Tag className="w-3 h-3 text-[#D48A00] dark:text-[#FFB020]" /> Category
                    </div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1.5 truncate">
                      {detailProduct.category || '—'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">Brand</div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1.5 truncate">
                      {detailProduct.brand || '—'}
                    </div>
                  </div>
                </div>
              </section>

              {/* Warranty Policy */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Warranty Policy</span>
                </h3>
                <div className="p-4 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966] space-y-3">
                  {detailProduct.hasWarranty !== false ? (
                    <>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {detailProduct.warrantyDuration} {detailProduct.warrantyUnit?.toLowerCase()} coverage
                        </span>
                        <span className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                          Digital QR certificate issued at POS
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#E0CFAF] dark:border-[#243966]">
                        <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5 mb-1">
                          <FileText className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                          <span>Terms &amp; conditions</span>
                        </div>
                        <p className="text-xs text-[#394A6D] dark:text-[#C4CEDF] leading-relaxed">
                          {detailProduct.warrantyTerms || 'No warranty terms specified.'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-[#394A6D] dark:text-[#C4CEDF] leading-relaxed">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border border-[#D6C39E] dark:border-[#2C4375] mr-2">
                        No Warranty
                      </span>
                      Bill and receipt only — no warranty card or QR verification passport is generated at checkout.
                    </div>
                  )}
                </div>
              </section>

              {/* Metadata */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Record Details</span>
                </h3>
                <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" /> Added on
                    </span>
                    <span className="font-semibold text-[#142344] dark:text-[#FAF3E3]">
                      {formatDate(detailProduct.createdAt)}
                    </span>
                  </div>
                  {detailProduct.updatedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4]">Last updated</span>
                      <span className="font-semibold text-[#142344] dark:text-[#FAF3E3]">
                        {formatDate(detailProduct.updatedAt)}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#E0CFAF] dark:border-[#243966]">
                    <span className="text-[#556585] dark:text-[#98A7C4]">Product ID</span>
                    <span className="font-mono text-[11px] text-[#394A6D] dark:text-[#B8C4DC] break-all text-right">
                      {detailProduct.id}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            {/* Sticky Footer */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E0CFAF] dark:border-[#243966] bg-[#EFE2C8]/85 dark:bg-[#16274B] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="px-4 py-2 border border-[#D6C39E] dark:border-[#2C4375] bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] rounded-full text-xs font-bold hover:bg-[#E7D5AE] dark:hover:bg-[#1B2C52] transition cursor-pointer"
              >
                Close
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailProduct;
                    setDetailProduct(null);
                    openEditModal(target);
                  }}
                  className="px-4 py-2 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Product</span>
                </button>
                {detailProduct.active ? (
                  <button
                    type="button"
                    onClick={() => promptDeactivate(detailProduct)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Deactivate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => promptActivate(detailProduct)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Reactivate</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCloseAttempt();
            }
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {editingProduct ? 'Edit Catalog Product' : 'Add New Product to Catalog'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {editingProduct ? 'Update product specifications and warranty' : 'Define new product inventory and warranty coverage'}
                  </p>
                </div>
              </div>

              {/* Close (×) Button */}
              <button
                type="button"
                onClick={handleCloseAttempt}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                aria-label="Close dialog"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body & Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
                {formError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{formError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ultra HD Smart TV 55 Inch"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Brand</label>
                    <input
                      type="text"
                      required
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      placeholder="e.g. Sony"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                      Model Number / SKU
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      placeholder="e.g. KD-55X80K"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Product line code shared by all stock units
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="product-category" className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Category</label>
                    <select
                      id="product-category"
                      name="category"
                      required
                      value={isCustomCategory ? 'OTHER' : formData.category}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'OTHER') {
                          setIsCustomCategory(true);
                          setFormData({ ...formData, category: '' });
                        } else {
                          setIsCustomCategory(false);
                          setFormData({ ...formData, category: val });
                        }
                      }}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="" disabled>Select category</option>
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value="OTHER">Other (Custom)</option>
                    </select>
                    {isCustomCategory && (
                      <input
                        type="text"
                        name="customCategory"
                        required
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="Enter custom category"
                        className="mt-2 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Unit Price (Rs)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                      Quantity (Stock)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={formData.stockQuantity}
                      onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value) || 0 })}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Total physical units in store
                    </span>
                  </div>
                </div>

                {/* Model vs Serial Number Explanation Box */}
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Model Number vs. Item Serial Number:</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed space-y-1">
                    <p>
                      &bull; <strong className="text-slate-900 dark:text-slate-100">Model Number:</strong> All <strong className="text-slate-900 dark:text-slate-100">{formData.stockQuantity || 1}</strong> items of this product share the <em>same manufacturer model</em> (e.g. <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formData.model || 'KD-55X80K'}</span>).
                    </p>
                    <p>
                      &bull; <strong className="text-slate-900 dark:text-slate-100">Serial Number (SN):</strong> Individual item serial numbers (e.g. <span className="font-mono">SN-001</span>, <span className="font-mono">SN-002</span>) are entered individually when each item is sold at the POS counter to create its digital warranty.
                    </p>
                  </div>
                </div>

                {/* Warranty Toggle */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 block">Warranty Protection</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">Enable if this product includes warranty support and claims</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.hasWarranty}
                        onChange={(e) => setFormData({ ...formData, hasWarranty: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  {formData.hasWarranty ? (
                    <>
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <div>
                          <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Warranty Duration</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={formData.warrantyDuration}
                            onChange={(e) => setFormData({ ...formData, warrantyDuration: parseInt(e.target.value) || 1 })}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Unit</label>
                          <select
                            value={formData.warrantyUnit}
                            onChange={(e) => setFormData({ ...formData, warrantyUnit: e.target.value as WarrantyUnit })}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="DAYS">Days</option>
                            <option value="MONTHS">Months</option>
                            <option value="YEARS">Years</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">Warranty Terms & Conditions</label>
                        <textarea
                          required
                          rows={3}
                          value={formData.warrantyTerms}
                          onChange={(e) => setFormData({ ...formData, warrantyTerms: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                          Preserved as a historical snapshot for each customer purchase at sale time.
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800/60 font-medium">
                      ⚠️ <strong>Non-Warranty Product:</strong> When sold via POS or registered, a bill/receipt will be generated with price & payment details, but no warranty card or QR code will be created.
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 shrink-0">
                <button
                  type="button"
                  onClick={handleCloseAttempt}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Unsaved Changes */}
      {showDiscardConfirm && (
        <div
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-60 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowDiscardConfirm(false);
            }
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Discard Unsaved Changes?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  You have entered data in the product form. If you close now, your changes will not be saved.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={forceCloseModal}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs"
              >
                Discard & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Product Activation / Deactivation */}
      {statusConfirm && (
        <div
          className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-60 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) {
              setStatusConfirm(null);
            }
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  statusConfirm.type === 'ACTIVATE'
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                }`}
              >
                {statusConfirm.type === 'ACTIVATE' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Ban className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {statusConfirm.type === 'ACTIVATE' ? 'Reactivate Product?' : 'Deactivate Product?'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {statusConfirm.type === 'ACTIVATE' ? (
                    <>
                      Are you sure you want to reactivate{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {statusConfirm.product.brand ? `${statusConfirm.product.brand} ` : ''}
                        {statusConfirm.product.name}
                      </strong>
                      ? It will become active and available for retail sales and warranty registrations.
                    </>
                  ) : (
                    <>
                      Are you sure you want to deactivate{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {statusConfirm.product.brand ? `${statusConfirm.product.brand} ` : ''}
                        {statusConfirm.product.name}
                      </strong>
                      ? Historical purchases and warranties will remain intact, but it will be hidden from new POS sales.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setStatusConfirm(null)}
                className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={executeStatusChange}
                className={`px-4 py-2 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-60 ${
                  statusConfirm.type === 'ACTIVATE'
                    ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
                    : 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
                }`}
              >
                {actionLoading && (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                {statusConfirm.type === 'ACTIVATE'
                  ? actionLoading
                    ? 'Reactivating...'
                    : 'Reactivate Product'
                  : actionLoading
                  ? 'Deactivating...'
                  : 'Deactivate Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

