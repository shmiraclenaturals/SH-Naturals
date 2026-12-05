import React from 'react';
import { SoapVariant } from '../data/soaps';
import { X, Scale, Trash2, ShieldCheck, ShoppingBag } from 'lucide-react';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';

interface CompareDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  comparedSoaps: SoapVariant[];
  onRemove: (id: number) => void;
  onClear: () => void;
  onSelectSoap: (soap: SoapVariant) => void;
  onAddToCart?: (soap: SoapVariant) => void;
  langMode?: 'ur' | 'en' | 'bi';
}

export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  isOpen,
  onClose,
  comparedSoaps,
  onRemove,
  onClear,
  onSelectSoap,
  onAddToCart,
  langMode = 'en',
}) => {
  if (!isOpen) return null;

  const isUrdu = langMode === 'ur';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0D06]/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#E6B894] p-6 sm:p-8 relative text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close comparison"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#FDE4C8] hover:bg-[#E6B894] text-[#231109] flex items-center justify-center transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E6B894] mb-6 pr-10">
          <div className="flex items-center gap-2">
            <Scale className="w-6 h-6 text-brand" />
            <h2 className="text-xl font-bold font-display text-[#231109]">
              {isUrdu ? 'صابنوں کا موازنہ (Soap Comparison)' : 'Soap Comparison (Side-by-Side)'}
            </h2>
          </div>
          {comparedSoaps.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="text-xs text-rose-700 hover:text-rose-900 flex items-center gap-1 font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'تمام موازنہ ختم کریں' : 'Clear All'}</span>
            </button>
          )}
        </div>

        {comparedSoaps.length === 0 ? (
          <div className="text-center py-12 text-[#5C3D2E]">
            {isUrdu
              ? 'موازنہ کرنے کے لیے کسی بھی صابن پر "موازنہ کریں" کا بٹن دبائیں۔ (زیادہ سے زیادہ 3 صابن)'
              : 'Click "Compare" on any soap card to compare up to 3 soaps side-by-side.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparedSoaps.map((soap) => (
              <div
                key={soap.id}
                className="bg-[#FDE4C8]/80 rounded-2xl p-4 border border-[#E6B894] flex flex-col justify-between space-y-4 relative"
              >
                <button
                  type="button"
                  onClick={() => onRemove(soap.id)}
                  className="absolute top-3 right-3 text-[#5C3D2E] hover:text-rose-700 p-1 cursor-pointer"
                  title="Remove from compare"
                  aria-label="Remove from compare"
                >
                  <X className="w-4 h-4" />
                </button>
                <div>
                  <div className="h-32 w-full bg-[#FFF9F2] rounded-xl border border-[#E6B894] mb-3 p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id)}
                      alt={soap.nameEnglish}
                      onError={(e) => handleProductImageError(e, soap.category, soap.slug || soap.id)}
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                    />
                  </div>
                  <h3 className="font-bold font-display text-center text-[#231109] text-base">
                    {isUrdu ? soap.nameUrdu : soap.nameEnglish}
                  </h3>
                  <p className="text-xs text-center text-[#5C3D2E] mb-3">
                    {isUrdu ? soap.nameEnglish : soap.nameUrdu}
                  </p>
                  <div className="bg-brand-soft p-3 rounded-xl border border-brand/25 space-y-1 mb-3">
                    <span className="text-[11px] font-bold text-[#231109] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'فائدہ:' : 'Benefit:'}</span>
                    </span>
                    <p className="text-xs font-semibold text-brand">
                      {isUrdu ? soap.shortBenefitUrdu : soap.shortBenefitEnglish}
                    </p>
                  </div>
                  <div className="text-xs text-[#5C3D2E] space-y-1">
                    <span className="font-bold block text-[#231109]">{isUrdu ? 'موزوں برائے:' : 'Recommended For:'}</span>
                    <p className="text-[11px] text-[#5C3D2E]">
                      {(isUrdu ? soap.skinTypesUrdu : soap.skinTypesEnglish).join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E6B894] flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-brand font-mono tabular-nums shrink-0">
                    Rs. {soap.pricePkr}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onAddToCart && soap.inStock !== false && (
                      <button
                        type="button"
                        onClick={() => onAddToCart(soap)}
                        className="text-xs font-bold bg-[#2A1208] hover:bg-[#9A3412] text-white px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1"
                        title={isUrdu ? 'کارٹ میں ڈالیں' : 'Add to Cart'}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
                        <span>{isUrdu ? 'کارٹ' : 'Add'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSoap(soap);
                        onClose();
                      }}
                      className="text-xs font-bold bg-brand bg-brand-hover text-white px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
                    >
                      {isUrdu ? 'تفصیل' : 'Details'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
