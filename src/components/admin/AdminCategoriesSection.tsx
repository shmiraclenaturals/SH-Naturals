import React, { useState } from 'react';
import { StoreCategoryItem, matchesProductCategory } from '../../data/soaps';
import { UnifiedProductItem, ADMIN_CATEGORY_OPTIONS } from '../AdminPanelModal';
import { Layers, Plus, Trash2, ArrowRight } from 'lucide-react';

interface AdminCategoriesSectionProps {
  allCategoryOptions: StoreCategoryItem[];
  unifiedProducts: UnifiedProductItem[];
  onAddCategory?: (newCat: StoreCategoryItem) => void;
  onDeleteCategory?: (catId: string) => void;
  onSelectCategoryFilter: (catId: string) => void;
  showToast: (msg: string) => void;
}

export const AdminCategoriesSection: React.FC<AdminCategoriesSectionProps> = ({
  allCategoryOptions,
  unifiedProducts,
  onAddCategory,
  onDeleteCategory,
  onSelectCategoryFilter,
  showToast,
}) => {
  const [newCatNameEn, setNewCatNameEn] = useState('');
  const [newCatNameUr, setNewCatNameUr] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🌿');

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatNameEn.trim() && !newCatNameUr.trim()) return;
    const baseName = newCatNameEn.trim() || newCatNameUr.trim();
    const id =
      baseName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || `cat_${Date.now()}`;

    const newCat: StoreCategoryItem = {
      id,
      labelEnglish: newCatNameEn.trim() || newCatNameUr.trim(),
      labelUrdu: newCatNameUr.trim() || newCatNameEn.trim(),
      icon: newCatIcon.trim() || '🌿',
    };

    if (onAddCategory) {
      onAddCategory(newCat);
    }
    setNewCatNameEn('');
    setNewCatNameUr('');
    showToast(`نئی کیٹیگری بن گئی: "${newCat.labelUrdu}"!`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleCreateCategory}
        className="lg:col-span-5 bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-4"
      >
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-display text-base font-bold text-[#0E1E25]">
            نئی کیٹیگری بنائیں (Add Category)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">نیا ڈیپارٹمنٹ بنا کر پروڈکٹس منظم کریں</p>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1.5">
            Category Name (English)
          </label>
          <input
            type="text"
            required
            value={newCatNameEn}
            onChange={(e) => setNewCatNameEn(e.target.value)}
            placeholder="e.g. Winter Hydration"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold focus:outline-none focus:border-[#00AD9F]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1.5">
            کیٹیگری کا نام (Urdu)
          </label>
          <input
            type="text"
            dir="rtl"
            value={newCatNameUr}
            onChange={(e) => setNewCatNameUr(e.target.value)}
            placeholder="مثلاً: ونٹر کیئر"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-urdu focus:outline-none focus:border-[#00AD9F]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1.5">Icon Symbol</label>
          <input
            type="text"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
            className="w-24 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-center text-base"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#00AD9F] hover:bg-[#059688] text-[#0E1E25] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category (کیٹیگری شامل کریں)</span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0E1E25] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#00AD9F]" />
              <span>موجودہ کیٹیگریز ({allCategoryOptions.length})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              کسی بھی کیٹیگری پر کلک کر کے اس کے تمام پروڈکٹس دیکھیں
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {allCategoryOptions.map((cat) => {
            const isCustom = !ADMIN_CATEGORY_OPTIONS.some((d) => d.id === cat.id);
            const count = unifiedProducts.filter((p) => matchesProductCategory(p, cat.id)).length;
            return (
              <div
                key={cat.id}
                onClick={() => onSelectCategoryFilter(cat.id)}
                className="p-3.5 rounded-xl bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#00AD9F] flex items-center justify-between gap-2 cursor-pointer transition-colors group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0E1E25] font-urdu truncate">
                    {cat.labelUrdu}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {cat.labelEnglish} · <span className="font-mono font-bold text-[#008C80] tabular-nums">{count}</span> items
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-500 group-hover:text-[#008C80] flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  {isCustom && onDeleteCategory && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCategory(cat.id);
                      }}
                      className="w-8 h-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
