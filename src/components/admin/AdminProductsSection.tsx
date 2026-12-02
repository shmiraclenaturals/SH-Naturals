import React, { useState } from 'react';
import { StoreCategoryItem } from '../../data/soaps';
import { UnifiedProductItem } from '../AdminPanelModal';
import { Camera, Edit3, Plus, Search, Trash2, Package } from 'lucide-react';
import { getValidProductImageUrl, handleProductImageError } from '../../utils/productImages';

interface AdminProductsSectionProps {
  unifiedProducts: UnifiedProductItem[];
  filteredProducts: UnifiedProductItem[];
  inStockCount: number;
  outOfStockCount: number;
  allCategoryOptions: StoreCategoryItem[];
  adminFilterTabs: { id: string; label: string; count: number }[];
  deptFilter: string;
  setDeptFilter: (val: string) => void;
  stockFilter: 'all' | 'instock' | 'outofstock';
  setStockFilter: (val: 'all' | 'instock' | 'outofstock') => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  canEdit: boolean;
  onAddNewClick: () => void;
  onEditItemFull: (item: UnifiedProductItem) => void;
  onDirectCardImageUpload: (item: UnifiedProductItem, e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleStockStatus: (item: UnifiedProductItem) => void;
  onInlineProductUpdate: (
    item: UnifiedProductItem,
    patch: {
      nameEnglish?: string;
      nameUrdu?: string;
      pricePkr?: number;
      regularPricePkr?: number;
      salePricePkr?: number;
      category?: string;
      benefitEnglish?: string;
      benefitUrdu?: string;
      inStock?: boolean;
    }
  ) => void;
  onDeleteProduct?: (item: UnifiedProductItem) => void;
  showToast: (msg: string) => void;
}

export const AdminProductsSection: React.FC<AdminProductsSectionProps> = ({
  unifiedProducts,
  filteredProducts,
  inStockCount,
  outOfStockCount,
  allCategoryOptions,
  adminFilterTabs,
  deptFilter,
  setDeptFilter,
  stockFilter,
  setStockFilter,
  searchQuery,
  setSearchQuery,
  canEdit,
  onAddNewClick,
  onEditItemFull,
  onDirectCardImageUpload,
  onToggleStockStatus,
  onInlineProductUpdate,
  onDeleteProduct,
  showToast,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | number | null>(null);

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0E1E25]">
              تمام پروڈکٹس (Product Catalog · <span className="font-mono tabular-nums">{filteredProducts.length}/{unifiedProducts.length}</span>)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              کیٹیگری فلٹر کریں، اسٹاک تبدیل کریں، یا کارڈ پر براہِ راست قیمت اور تصویر اپڈیٹ کریں
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#0E1E25] cursor-pointer focus:outline-none focus:border-[#00AD9F]"
            >
              {adminFilterTabs.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label} ({tab.count})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs w-48 sm:w-56 focus:outline-none focus:border-[#00AD9F]"
              />
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={onAddNewClick}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#00AD9F] hover:bg-[#059688] text-[#0E1E25] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-100 no-scrollbar">
          {adminFilterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDeptFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                deptFilter === tab.id
                  ? 'bg-[#0E1E25] text-white border-[#0E1E25]'
                  : 'bg-[#F8FAFC] text-slate-600 border-slate-200 hover:text-[#0E1E25]'
              }`}
            >
              {tab.label} <span className="font-mono tabular-nums opacity-75">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Stock Segmented Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex rounded-xl p-1 bg-[#F8FAFC] border border-slate-200">
            <button
              type="button"
              onClick={() => setStockFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                stockFilter === 'all' ? 'bg-[#0E1E25] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({unifiedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('instock')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                stockFilter === 'instock' ? 'bg-emerald-600 text-white' : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              In Stock ({inStockCount})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('outofstock')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                stockFilter === 'outofstock' ? 'bg-rose-600 text-white' : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              Out of Stock ({outOfStockCount})
            </button>
          </div>
          <span className="text-xs text-slate-500">
            فوری کنٹرول: کارڈ پر In Stock / Out of Stock یا تصویر اپلوڈ ایک کلک میں تبدیل کریں
          </span>
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-display text-sm font-bold text-slate-700">کوئی پروڈکٹ نہیں ملا</h3>
          <p className="text-xs text-slate-500">تلاش یا فلٹر تبدیل کر کے دوبارہ کوشش کریں۔</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProducts.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-colors flex flex-col overflow-hidden"
            >
              {/* Product Media */}
              <div className="relative aspect-[16/10] bg-[#F8FAFC] border-b border-slate-200 overflow-hidden">
                <img
                  src={getValidProductImageUrl(item.imageUrl, item.category, item.slug || item.originalId)}
                  alt={item.nameEnglish}
                  onError={(e) => handleProductImageError(e, item.category, item.slug || item.originalId)}
                  className="w-full h-full object-cover"
                />

                <div className="absolute top-3 left-3">
                  <span
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                      item.inStock !== false
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {item.inStock !== false ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                {canEdit && (
                  <label className="absolute bottom-3 right-3 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0E1E25]/90 hover:bg-[#00AD9F] text-white hover:text-[#0E1E25] font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <Camera className="w-3.5 h-3.5" />
                    <span>تصویر بدلیں</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => onDirectCardImageUpload(item, e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Editable Card Fields */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-3">
                  {/* 1-Click Stock Segmented Control */}
                  {canEdit && (
                    <div className="grid grid-cols-2 gap-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.inStock === false) onToggleStockStatus(item);
                        }}
                        className={`min-h-[34px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          item.inStock !== false
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        In Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.inStock !== false) onToggleStockStatus(item);
                        }}
                        className={`min-h-[34px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          item.inStock === false
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        Out of Stock
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                        English Name
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={item.nameEnglish}
                        onChange={(e) => onInlineProductUpdate(item, { nameEnglish: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs font-semibold text-[#0E1E25] focus:outline-none focus:border-[#00AD9F]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                        اردو نام (Urdu Name)
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        disabled={!canEdit}
                        value={item.nameUrdu}
                        onChange={(e) => onInlineProductUpdate(item, { nameUrdu: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs font-bold text-[#0E1E25] font-urdu focus:outline-none focus:border-[#00AD9F]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Category
                      </label>
                      <select
                        disabled={!canEdit}
                        value={item.category}
                        onChange={(e) => {
                          onInlineProductUpdate(item, { category: e.target.value });
                          showToast('کیٹیگری اپڈیٹ ہو گئی');
                        }}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#0E1E25] cursor-pointer focus:outline-none focus:border-[#00AD9F]"
                      >
                        {allCategoryOptions.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.labelUrdu} ({cat.labelEnglish})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Dual Pricing Row */}
                  <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Regular (₨)
                      </label>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={item.regularPricePkr !== undefined ? item.regularPricePkr : Math.round(item.pricePkr * 1.25)}
                        onChange={(e) => {
                          const reg = Number(e.target.value);
                          onInlineProductUpdate(item, {
                            regularPricePkr: reg,
                            pricePkr: item.salePricePkr && item.salePricePkr > 0 ? item.salePricePkr : reg,
                          });
                        }}
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono font-bold tabular-nums text-xs text-slate-800 focus:outline-none focus:border-[#00AD9F]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#008C80] flex items-center justify-between mb-1">
                        <span>Sale (₨)</span>
                        {item.salePricePkr && item.regularPricePkr && item.regularPricePkr > item.salePricePkr && (
                          <span className="font-mono text-[10px] text-emerald-700 font-bold">
                            -{Math.round(((item.regularPricePkr - item.salePricePkr) / item.regularPricePkr) * 100)}%
                          </span>
                        )}
                      </label>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={item.salePricePkr !== undefined ? item.salePricePkr : item.pricePkr}
                        onChange={(e) => {
                          const sale = Number(e.target.value);
                          onInlineProductUpdate(item, {
                            salePricePkr: sale,
                            pricePkr: sale > 0 ? sale : (item.regularPricePkr ?? item.pricePkr),
                          });
                        }}
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#00AD9F]/50 bg-white font-mono font-bold tabular-nums text-xs text-[#0E1E25] focus:outline-none focus:border-[#00AD9F]"
                      />
                    </div>
                  </div>

                  {/* Benefits Summary */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                      تفصیل / فوائد (Urdu)
                    </label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      disabled={!canEdit}
                      value={item.fullBenefitUrdu || item.shortBenefitUrdu}
                      onChange={(e) => onInlineProductUpdate(item, { benefitUrdu: e.target.value })}
                      className="w-full p-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-xs font-urdu text-slate-800 focus:outline-none focus:border-[#00AD9F] resize-y"
                    />
                  </div>
                </div>

                {canEdit ? (
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditItemFull(item)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#0E1E25] hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#00AD9F]" />
                      <span>Full Editor</span>
                    </button>

                    {onDeleteProduct && (
                      confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProduct(item);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-2.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-2 rounded-lg border border-slate-200 text-slate-600 text-xs cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="w-10 h-10 rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 text-[11px] font-medium text-slate-400 text-center">
                    Read-Only Viewer Mode
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
