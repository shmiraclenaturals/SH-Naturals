import React, { useState } from 'react';
import { StoreCategoryItem } from '../data/soaps';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Plus,
  X,
  Sliders,
  Package,
  Truck,
  Tag,
  Link2,
  Settings,
  Percent,
  ArrowLeft,
  Trash2,
  Eye,
  Save,
} from 'lucide-react';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';

export interface WPProductFormValues {
  nameEnglish: string;
  nameUrdu: string;
  pricePkr: number;
  regularPricePkr?: number;
  salePricePkr?: number;
  category: string;
  benefitUrdu: string;
  benefitEnglish: string;
  imageUrl: string;
  sizeOrWeight: string;
  badge: string;
  tags: string;
  sku?: string;
  stockStatus?: 'instock' | 'outofstock';
}

interface WordPressProductEditorProps {
  mode: 'add' | 'edit';
  initialValues: WPProductFormValues;
  categories: StoreCategoryItem[];
  onSave: (values: WPProductFormValues) => void;
  onCancel?: () => void;
  onDelete?: () => void;
  onAddCategory?: (newCat: StoreCategoryItem) => void;
  onUploadImageFile: (file: File) => Promise<string>;
  onNavigateTab?: (tab: 'live-website' | 'all-products' | 'add-product' | 'categories' | 'brand-videos') => void;
  onCloseAdmin?: () => void;
}

export const WordPressProductEditor: React.FC<WordPressProductEditorProps> = ({
  mode,
  initialValues,
  categories,
  onSave,
  onCancel,
  onDelete,
  onAddCategory,
  onUploadImageFile,
  onCloseAdmin,
}) => {
  const [values, setValues] = useState<WPProductFormValues>({
    ...initialValues,
    regularPricePkr: initialValues.regularPricePkr ?? initialValues.pricePkr ?? 250,
    salePricePkr: initialValues.salePricePkr,
  });
  const [showAddCatInline, setShowAddCatInline] = useState(false);
  const [inlineCatNameEn, setInlineCatNameEn] = useState('');
  const [inlineCatNameUr, setInlineCatNameUr] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [productDataTab, setProductDataTab] = useState<'general' | 'inventory' | 'shipping' | 'linked' | 'attributes' | 'advanced'>('general');
  const [sku, setSku] = useState(initialValues.sku || `SH-${Math.floor(1000 + Math.random() * 9000)}`);
  const [stockStatus, setStockStatus] = useState<'instock' | 'outofstock'>(initialValues.stockStatus || 'instock');
  const [manageStock, setManageStock] = useState(true);
  const [stockQty, setStockQty] = useState(45);
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [customFields, setCustomFields] = useState<{ id: string; name: string; value: string }[]>([
    { id: 'cf-1', name: 'Weight / Size (وزن / سائز)', value: initialValues.sizeOrWeight || '100g Bar' },
    { id: 'cf-2', name: 'Product Badge (پروڈکٹ بیج)', value: initialValues.badge || '100% Pure Herbal' },
  ]);
  const [newCfName, setNewCfName] = useState('');
  const [newCfValue, setNewCfValue] = useState('');
  const [isEditingSlug, setIsEditingSlug] = useState(false);
  const [customSlug, setCustomSlug] = useState(
    (initialValues.nameEnglish || 'new-product').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  );

  const identitySignature = `${mode}:${initialValues.sku || ''}:${initialValues.nameEnglish}`;
  const prevIdentityRef = React.useRef(identitySignature);
  React.useEffect(() => {
    if (prevIdentityRef.current !== identitySignature) {
      prevIdentityRef.current = identitySignature;
      setValues({
        ...initialValues,
        regularPricePkr: initialValues.regularPricePkr ?? initialValues.pricePkr ?? 250,
        salePricePkr: initialValues.salePricePkr,
      });
      setCustomSlug(
        (initialValues.nameEnglish || 'new-product').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      );
      setCustomFields([
        { id: 'cf-1', name: 'Weight / Size (وزن / سائز)', value: initialValues.sizeOrWeight || '100g Bar' },
        { id: 'cf-2', name: 'Product Badge (پروڈکٹ بیج)', value: initialValues.badge || '100% Pure Herbal' },
      ]);
      if (initialValues.sku) setSku(initialValues.sku);
      if (initialValues.stockStatus) setStockStatus(initialValues.stockStatus);
    }
  }, [identitySignature, initialValues]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await onUploadImageFile(file);
      setValues((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      // handled cleanly by fallback
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weightField = customFields.find((f) => f.id === 'cf-1');
    const badgeField = customFields.find((f) => f.id === 'cf-2');

    const regular = values.regularPricePkr !== undefined && values.regularPricePkr > 0
      ? Number(values.regularPricePkr)
      : Number(values.pricePkr || 250);

    const sale = values.salePricePkr !== undefined && values.salePricePkr > 0
      ? Number(values.salePricePkr)
      : undefined;

    const effectivePrice = sale && sale > 0 ? sale : regular;

    onSave({
      ...values,
      regularPricePkr: regular,
      salePricePkr: sale,
      pricePkr: effectivePrice,
      sku,
      stockStatus,
      sizeOrWeight: weightField ? weightField.value : values.sizeOrWeight,
      badge: badgeField ? badgeField.value : values.badge,
    });
  };

  const handleCreateInlineCategory = () => {
    if (!inlineCatNameEn.trim() && !inlineCatNameUr.trim()) return;
    const base = inlineCatNameEn.trim() || inlineCatNameUr.trim();
    const id =
      base
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || `cat_${Date.now()}`;
    const created: StoreCategoryItem = {
      id,
      labelEnglish: inlineCatNameEn.trim() || inlineCatNameUr.trim(),
      labelUrdu: inlineCatNameUr.trim() || inlineCatNameEn.trim(),
      icon: '•',
    };
    if (onAddCategory) {
      onAddCategory(created);
    }
    setValues((prev) => ({ ...prev, category: id }));
    setInlineCatNameEn('');
    setInlineCatNameUr('');
    setShowAddCatInline(false);
  };

  const regPrice = values.regularPricePkr !== undefined ? Number(values.regularPricePkr) : Number(values.pricePkr || 0);
  const salePrice = values.salePricePkr !== undefined && values.salePricePkr > 0 ? Number(values.salePricePkr) : undefined;
  const hasDiscount = salePrice !== undefined && salePrice > 0 && regPrice > salePrice;
  const discountAmount = hasDiscount ? regPrice - salePrice : 0;
  const discountPercent = hasDiscount && regPrice > 0 ? Math.round(((regPrice - salePrice) / regPrice) * 100) : 0;
  const isSaleInvalid = salePrice !== undefined && salePrice > 0 && salePrice >= regPrice;

  const dataTabs = [
    { id: 'general' as const, label: 'Pricing (قیمت)', icon: Sliders },
    { id: 'inventory' as const, label: 'Inventory & SKU', icon: Package },
    { id: 'shipping' as const, label: 'Shipping & Weight', icon: Truck },
    { id: 'attributes' as const, label: 'Herbal Attributes', icon: Tag },
    { id: 'linked' as const, label: 'Related Items', icon: Link2 },
    { id: 'advanced' as const, label: 'Advanced Notes', icon: Settings },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-16">
      {/* Top Action Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 hover:border-slate-300 bg-[#F8FAFC] text-slate-700 hover:text-[#0E1E25] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>تمام پروڈکٹس (All Products)</span>
            </button>
          )}
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#00AD9F] block">
              {mode === 'edit' ? 'Product Studio · Edit' : 'Product Studio · Create'}
            </span>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0E1E25]">
              {mode === 'edit' ? 'پروڈکٹ ایڈٹ کریں (Edit Product)' : 'نیا پروڈکٹ پبلش کریں (New Product)'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {onCloseAdmin && (
            <button
              type="button"
              onClick={onCloseAdmin}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Console</span>
            </button>
          )}
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 rounded-lg bg-[#00AD9F] hover:bg-[#059688] text-[#0E1E25] font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
          >
            <Save className="w-4 h-4" />
            <span>{mode === 'edit' ? 'اپڈیٹ محفوظ کریں (Update)' : 'پبلش کریں (Publish)'}</span>
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Editor (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Titles & Permalink */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Product Title (English)
                </label>
                <input
                  type="text"
                  required
                  value={values.nameEnglish}
                  onChange={(e) => {
                    setValues({ ...values, nameEnglish: e.target.value });
                    if (!isEditingSlug) {
                      setCustomSlug(
                        (e.target.value || 'new-product').toLowerCase().replace(/[^a-z0-9]+/g, '-')
                      );
                    }
                  }}
                  placeholder="e.g. Neem & Aloe Vera Acne Soap"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm font-semibold text-[#0E1E25] focus:outline-none focus:border-[#00AD9F]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  پروڈکٹ کا نام (Urdu)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={values.nameUrdu}
                  onChange={(e) => setValues({ ...values, nameUrdu: e.target.value })}
                  placeholder="مثلاً: نیم اور ایلوویرا صابن"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm font-bold text-[#0E1E25] font-urdu focus:outline-none focus:border-[#00AD9F]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">URL Slug:</span>
              <span className="font-mono text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                /product/
                {isEditingSlug ? (
                  <input
                    type="text"
                    value={customSlug}
                    onChange={(e) => setCustomSlug(e.target.value)}
                    className="ml-1 px-1.5 py-0.5 bg-white border border-[#00AD9F] rounded text-xs text-slate-900 focus:outline-none"
                  />
                ) : (
                  <strong className="text-[#0E1E25]">{customSlug}</strong>
                )}
              </span>
              <button
                type="button"
                onClick={() => setIsEditingSlug(!isEditingSlug)}
                className="px-2.5 py-1 text-xs font-semibold text-[#008C80] hover:text-[#0E1E25] border border-slate-200 rounded-lg bg-white cursor-pointer"
              >
                {isEditingSlug ? 'Apply Slug' : 'Edit Slug'}
              </button>
            </div>
          </div>

          {/* Card 2: Descriptions & Benefits */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0E1E25]">
                  پروڈکٹ کی تفصیل اور فوائد (Descriptions & Botanical Benefits)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  کسٹمرز کو پروڈکٹ پیج پر واضح اردو اور انگلش تفصیل نظر آئے گی
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {(values.benefitUrdu + ' ' + values.benefitEnglish).trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                اردو تفصیل اور فوائد (Urdu Description)
              </label>
              <textarea
                rows={5}
                dir="rtl"
                value={values.benefitUrdu}
                onChange={(e) => setValues({ ...values, benefitUrdu: e.target.value })}
                placeholder="یہاں پروڈکٹ کے تمام قدرتی فوائد، اجزاء اور طریقہ استعمال اردو میں لکھیں..."
                className="w-full min-h-[130px] p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-[#0E1E25] leading-relaxed font-urdu focus:outline-none focus:border-[#00AD9F] resize-y"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                English Description & Key Benefits
              </label>
              <textarea
                rows={4}
                value={values.benefitEnglish}
                onChange={(e) => setValues({ ...values, benefitEnglish: e.target.value })}
                placeholder="Describe natural ingredients, skin benefits, and usage instructions in English..."
                className="w-full min-h-[115px] p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-[#0E1E25] leading-relaxed focus:outline-none focus:border-[#00AD9F] resize-y"
              />
            </div>
          </div>

          {/* Card 3: Structured Product Data Tabs */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-[#F8FAFC]">
              <h2 className="font-display text-sm font-bold text-[#0E1E25]">
                Pricing, Inventory & Specifications
              </h2>
              <span className="text-[11px] font-mono text-slate-500">PKR Store Currency</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[260px]">
              <div className="md:col-span-4 bg-[#F8FAFC] border-b md:border-b-0 md:border-r border-slate-200 p-2 flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
                {dataTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = productDataTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProductDataTab(tab.id)}
                      className={`px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#0E1E25] text-white'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#00AD9F]' : 'text-slate-400'}`} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-8 p-5">
                {productDataTab === 'general' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                          Regular Price (₨ PKR)
                        </label>
                        <input
                          type="number"
                          required
                          value={values.regularPricePkr !== undefined ? values.regularPricePkr : values.pricePkr}
                          onChange={(e) => {
                            const reg = Number(e.target.value);
                            setValues((prev) => ({
                              ...prev,
                              regularPricePkr: reg,
                              pricePkr: prev.salePricePkr && prev.salePricePkr > 0 ? prev.salePricePkr : reg,
                            }));
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] font-mono font-bold tabular-nums text-sm text-[#0E1E25] focus:outline-none focus:border-[#00AD9F]"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                          Sale Price (₨ PKR — Optional)
                        </label>
                        <input
                          type="number"
                          value={values.salePricePkr !== undefined ? values.salePricePkr : ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? undefined : Number(raw);
                            setValues((prev) => ({
                              ...prev,
                              salePricePkr: val,
                              pricePkr: val && val > 0 ? val : (prev.regularPricePkr ?? prev.pricePkr),
                            }));
                          }}
                          placeholder="Leave blank if no discount"
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] font-mono font-bold tabular-nums text-sm text-[#008C80] focus:outline-none focus:border-[#00AD9F]"
                        />
                      </div>
                    </div>

                    {hasDiscount ? (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2.5">
                        <Percent className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Sale Active: <strong className="font-mono tabular-nums">{discountPercent}% OFF</strong> (Customer saves ₨{discountAmount.toLocaleString()})
                        </span>
                      </div>
                    ) : isSaleInvalid ? (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        Sale price (₨{salePrice}) should be strictly lower than Regular price (₨{regPrice}).
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        Active storefront checkout price: <strong className="font-mono tabular-nums text-[#0E1E25]">Rs. {regPrice.toLocaleString()}</strong>
                      </div>
                    )}
                  </div>
                )}

                {productDataTab === 'inventory' && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1.5">Product SKU</label>
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 font-mono text-sm"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={manageStock}
                        onChange={(e) => setManageStock(e.target.checked)}
                        className="w-4 h-4 accent-[#00AD9F]"
                      />
                      <span>Track unit stock quantity</span>
                    </label>

                    {manageStock && (
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1.5">Available Units</label>
                        <input
                          type="number"
                          value={stockQty}
                          onChange={(e) => setStockQty(Number(e.target.value))}
                          className="w-36 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold tabular-nums"
                        />
                      </div>
                    )}

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1.5">Stock Availability</label>
                      <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-[#F8FAFC]">
                        <button
                          type="button"
                          onClick={() => setStockStatus('instock')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            stockStatus === 'instock'
                              ? 'bg-[#0E1E25] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          In Stock (دستیاب)
                        </button>
                        <button
                          type="button"
                          onClick={() => setStockStatus('outofstock')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            stockStatus === 'outofstock'
                              ? 'bg-rose-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Out of Stock (ختم)
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {productDataTab === 'shipping' && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1.5">Pack Size / Weight</label>
                      <input
                        type="text"
                        value={values.sizeOrWeight}
                        onChange={(e) => setValues({ ...values, sizeOrWeight: e.target.value })}
                        placeholder="e.g. 100g Bar or 250ml"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1.5">Courier Class</label>
                      <select className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-medium">
                        <option>Pakistan Nationwide COD (TCS / Leopards / Trax)</option>
                        <option>Same-Day Express Karachi Dispatch</option>
                      </select>
                    </div>
                  </div>
                )}

                {productDataTab === 'attributes' && (
                  <div className="space-y-3 text-xs">
                    {customFields.map((cf, index) => (
                      <div key={cf.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                        <input
                          type="text"
                          value={cf.name}
                          onChange={(e) => {
                            const updated = [...customFields];
                            updated[index] = { ...updated[index], name: e.target.value };
                            setCustomFields(updated);
                          }}
                          className="sm:col-span-5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                        />
                        <input
                          type="text"
                          value={cf.value}
                          onChange={(e) => {
                            const updated = [...customFields];
                            updated[index] = { ...updated[index], value: e.target.value };
                            setCustomFields(updated);
                          }}
                          className="sm:col-span-6 px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setCustomFields(customFields.filter((f) => f.id !== cf.id))}
                          className="sm:col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer justify-self-end"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
                      <input
                        type="text"
                        value={newCfName}
                        onChange={(e) => setNewCfName(e.target.value)}
                        placeholder="Attribute label"
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <input
                        type="text"
                        value={newCfValue}
                        onChange={(e) => setNewCfValue(e.target.value)}
                        placeholder="Value"
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCfName.trim()) return;
                          setCustomFields([
                            ...customFields,
                            { id: `cf-${Date.now()}`, name: newCfName.trim(), value: newCfValue.trim() },
                          ]);
                          setNewCfName('');
                          setNewCfValue('');
                        }}
                        className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#0E1E25] text-white font-semibold text-xs cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {productDataTab === 'linked' && (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Recommended Pairing</label>
                      <input
                        type="text"
                        defaultValue="SH Miracle Herbal Hair Oil"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Storefront Badge Text</label>
                      <input
                        type="text"
                        value={values.badge}
                        onChange={(e) => setValues({ ...values, badge: e.target.value })}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                )}

                {productDataTab === 'advanced' && (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Tags (comma separated)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={values.tags}
                          onChange={(e) => setValues({ ...values, tags: e.target.value })}
                          className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                        />
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          placeholder="+ Tag"
                          className="w-28 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!tagInput.trim()) return;
                            setValues((prev) => ({
                              ...prev,
                              tags: prev.tags ? `${prev.tags}, ${tagInput.trim()}` : tagInput.trim(),
                            }));
                            setTagInput('');
                          }}
                          className="min-h-[42px] px-3 rounded-xl bg-slate-100 border border-slate-200 font-semibold cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Publish, Image & Category Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Product Featured Image */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0E1E25]">
                Product Image (تصویر)
              </h2>
              {values.imageUrl && (
                <span className="text-[11px] font-semibold text-[#008C80] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Ready
                </span>
              )}
            </div>

            {values.imageUrl ? (
              <div className="space-y-3">
                <div className="aspect-[4/3] bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center">
                  <img
                    src={getValidProductImageUrl(values.imageUrl, values.category)}
                    alt="Product preview"
                    onError={(e) => handleProductImageError(e, values.category)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="min-h-[40px] flex-1 px-3 py-2 rounded-lg bg-[#0E1E25] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-800">
                    <Camera className="w-3.5 h-3.5 text-[#00AD9F]" />
                    <span>Replace Image</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setValues({ ...values, imageUrl: '' })}
                    className="min-h-[40px] px-3 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="w-full h-44 border border-dashed border-slate-300 hover:border-[#00AD9F] bg-[#F8FAFC] rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors p-4 text-center">
                <ImageIcon className="w-8 h-8 text-slate-400" />
                <span className="text-xs font-semibold text-[#0E1E25]">
                  تصویر اپلوڈ کریں (Upload JPG / PNG)
                </span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}

            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                Direct Image URL
              </label>
              <input
                type="text"
                value={values.imageUrl}
                onChange={(e) => setValues({ ...values, imageUrl: e.target.value })}
                placeholder="https://... or /uploads/..."
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-mono"
              />
            </div>
          </div>

          {/* Categories Checklist */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0E1E25]">Category (کیٹیگری)</h2>
              <button
                type="button"
                onClick={() => setShowAddCatInline(!showAddCatInline)}
                className="text-xs font-semibold text-[#008C80] hover:text-[#0E1E25] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            {showAddCatInline && (
              <div className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-2">
                <input
                  type="text"
                  value={inlineCatNameEn}
                  onChange={(e) => setInlineCatNameEn(e.target.value)}
                  placeholder="English name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={inlineCatNameUr}
                  onChange={(e) => setInlineCatNameUr(e.target.value)}
                  placeholder="اردو نام"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-urdu"
                />
                <button
                  type="button"
                  onClick={handleCreateInlineCategory}
                  className="w-full py-2 rounded-lg bg-[#0E1E25] text-white text-xs font-semibold cursor-pointer"
                >
                  Create Category
                </button>
              </div>
            )}

            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-[#F8FAFC]">
              {categories.map((cat) => {
                const isChecked = values.category === cat.id;
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center gap-2.5 p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-[#0E1E25] text-white font-semibold'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="wp_product_cat"
                      checked={isChecked}
                      onChange={() => setValues({ ...values, category: cat.id })}
                      className="accent-[#00AD9F] cursor-pointer"
                    />
                    <span className="truncate">
                      {cat.labelUrdu} ({cat.labelEnglish})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Visibility & Delete Meta Box */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-semibold text-[#0E1E25]">
                <Eye className="w-4 h-4 text-[#00AD9F]" />
                <span>Storefront Status</span>
              </span>
              <button
                type="button"
                onClick={() => setStockStatus(stockStatus === 'instock' ? 'outofstock' : 'instock')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                  stockStatus === 'instock'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {stockStatus === 'instock' ? 'In Stock' : 'Out of Stock'}
              </button>
            </div>

            {onDelete && (
              <div className="pt-3 border-t border-slate-100">
                {!confirmTrash ? (
                  <button
                    type="button"
                    onClick={() => setConfirmTrash(true)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Product</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onDelete}
                      className="flex-1 min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTrash(false)}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};
