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
      <div className="bg-white rounded-xl p-4 sm:p-6 border border-[#F0D6C4] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#231109]">
              تمام پروڈکٹس (Product Catalog · <span className="font-mono tabular-nums">{filteredProducts.length}/{unifiedProducts.length}</span>)
            </h2>
            <p className="text-xs text-[#5C3D2E] mt-0.5">
              کیٹیگری فلٹر کریں، اسٹاک تبدیل کریں، یا کارڈ پر براہِ راست قیمت اور تصویر اپڈیٹ کریں
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold text-[#231109] cursor-pointer focus:outline-none focus:border-[#EA580C]"
            >
              {adminFilterTabs.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label} ({tab.count})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search admin products"
                className="min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] w-48 sm:w-56 focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={onAddNewClick}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-[#F5E2D4] no-scrollbar">
          {adminFilterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDeptFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                deptFilter === tab.id
                  ? 'bg-[#2A1208] text-white border-[#2A1208]'
                  : 'bg-[#FFF9F5] text-[#5C3D2E] border-[#F0D6C4] hover:text-[#231109]'
              }`}
            >
              {tab.label} <span className="font-mono tabular-nums opacity-75">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Stock Segmented Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F5E2D4]">
          <div className="inline-flex rounded-xl p-1 bg-[#FFF9F5] border border-[#F0D6C4]">
            <button
              type="button"
              onClick={() => setStockFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                stockFilter === 'all' ? 'bg-[#2A1208] text-white' : 'text-[#5C3D2E] hover:text-[#231109]'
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
          <span className="text-xs text-[#5C3D2E]">
            فوری کنٹرول: کارڈ پر In Stock / Out of Stock یا تصویر اپلوڈ ایک کلک میں تبدیل کریں
          </span>
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-[#E6C4AE] p-12 text-center space-y-2">
          <Package className="w-10 h-10 text-[#C2410C]/40 mx-auto" />
          <h3 className="font-display text-sm font-bold text-[#231109]">کوئی پروڈکٹ نہیں ملا</h3>
          <p className="text-xs text-[#5C3D2E]">تلاش یا فلٹر تبدیل کر کے دوبارہ کوشش کریں۔</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProducts.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-[#F0D6C4] hover:border-[#E6C4AE] transition-colors flex flex-col overflow-hidden"
            >
              {/* Product Media */}
              <div className="relative h-36 sm:h-40 w-full bg-[#FFF9F5] border-b border-[#F0D6C4] p-2.5 flex items-center justify-center overflow-hidden">
                <img
                  src={getValidProductImageUrl(item.imageUrl, item.category, item.slug || item.originalId)}
                  alt={item.nameEnglish}
                  onError={(e) => handleProductImageError(e, item.category, item.slug || item.originalId)}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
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
                  <label className="absolute bottom-3 right-3 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#2A1208]/90 hover:bg-[#C2410C] text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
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
                    <div className="grid grid-cols-2 gap-1.5 bg-[#FFF9F5] p-1 rounded-xl border border-[#F0D6C4]">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.inStock === false) onToggleStockStatus(item);
                        }}
                        className={`min-h-[34px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          item.inStock !== false
                            ? 'bg-emerald-600 text-white'
                            : 'text-[#5C3D2E] hover:bg-white'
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
                            : 'text-[#5C3D2E] hover:bg-white'
                        }`}
                      >
                        Out of Stock
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">
                        English Name
                      </label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={item.nameEnglish}
                        onChange={(e) => onInlineProductUpdate(item, { nameEnglish: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-semibold text-[#231109] focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">
                        اردو نام (Urdu Name)
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        disabled={!canEdit}
                        value={item.nameUrdu}
                        onChange={(e) => onInlineProductUpdate(item, { nameUrdu: e.target.value })}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-bold text-[#231109] font-urdu focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">
                        Category
                      </label>
                      <select
                        disabled={!canEdit}
                        value={item.category}
                        onChange={(e) => {
                          onInlineProductUpdate(item, { category: e.target.value });
                          showToast('کیٹیگری اپڈیٹ ہو گئی');
                        }}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold text-[#231109] cursor-pointer focus:outline-none focus:border-[#EA580C]"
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
                  <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4]">
                    <div>
                      <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">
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
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#F0D6C4] bg-white font-mono font-bold tabular-nums text-xs text-[#231109] focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#C2410C] flex items-center justify-between mb-1">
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
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#EA580C]/40 bg-white font-mono font-bold tabular-nums text-xs text-[#231109] focus:outline-none focus:border-[#EA580C]"
                      />
                    </div>
                  </div>

                  {/* Benefits Summary */}
                  <div>
                    <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">
                      تفصیل / فوائد (Urdu)
                    </label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      disabled={!canEdit}
                      value={item.fullBenefitUrdu || item.shortBenefitUrdu}
                      onChange={(e) => onInlineProductUpdate(item, { benefitUrdu: e.target.value })}
                      className="w-full p-2.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-urdu text-[#231109] focus:outline-none focus:border-[#EA580C] resize-y"
                    />
                  </div>
                </div>

                {canEdit ? (
                  <div className="pt-3 border-t border-[#F5E2D4] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditItemFull(item)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#2A1208] hover:bg-[#3B190B] text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-orange-300" />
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
                            className="min-h-[40px] px-2 rounded-lg border border-[#F0D6C4] text-[#5C3D2E] text-xs cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete ${item.nameEnglish}`}
                          className="w-10 h-10 rounded-lg border border-[#F0D6C4] hover:border-rose-200 hover:bg-rose-50 text-[#5C3D2E] hover:text-rose-700 flex items-center justify-center cursor-pointer transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#F5E2D4] text-[11px] font-medium text-[#5C3D2E] text-center">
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
