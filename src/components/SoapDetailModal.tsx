import React, { useState } from 'react';
import { SoapVariant } from '../data/soaps';
import { 
  X, ShieldCheck, Plus, Minus, ShoppingBag, Leaf, 
  Droplets, HeartHandshake, ArrowRight, Check, Zap, Sparkles, Share2 
} from 'lucide-react';
import { shareProductNative } from '../utils/shareUtils';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';

interface SoapDetailModalProps {
  soap: SoapVariant | null;
  onClose: () => void;
  onAddToCart: (soap: SoapVariant, qty: number, openCheckout?: boolean) => void;
  isInCart: boolean;
  langMode?: 'ur' | 'en' | 'bi';
  onShare?: (soap: SoapVariant) => void;
}

export const SoapDetailModal: React.FC<SoapDetailModalProps> = ({
  soap,
  onClose,
  onAddToCart,
  isInCart,
  langMode = 'en',
  onShare,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);

  if (!soap) return null;

  const isUrdu = langMode === 'ur';
  const displayImage = getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id);

  const handleShare = async () => {
    if (onShare) {
      onShare(soap);
      return;
    }
    const res = await shareProductNative(soap);
    if (res === 'copied') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleOrderNow = () => {
    // Add to cart and immediately open customer details checkout modal
    onAddToCart(soap, quantity, true);
    onClose();
  };

  const handleAddToCartOnly = () => {
    // Add to cart and directly open customer details checkout modal as requested by user
    onAddToCart(soap, quantity, true);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C0D06]/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E6B894] relative text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Buttons (Share & Close) */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            aria-label={isUrdu ? 'شیئر کریں' : 'Share Product'}
            className={`w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition-all border cursor-pointer ${
              copied
                ? 'bg-brand text-white border-brand'
                : 'bg-[#FFF3E6]/95 hover:bg-brand text-[#231109] hover:text-white border-[#E6B894]'
            }`}
            title={copied ? (isUrdu ? 'لنک کاپی ہو گیا!' : 'Link copied!') : (isUrdu ? 'شیئر کریں (Share)' : 'Share Product')}
          >
            {copied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="w-10 h-10 rounded-full bg-[#FFF3E6]/95 hover:bg-[#FDE4C8] text-[#231109] shadow-lg flex items-center justify-center transition-all border border-[#E6B894] cursor-pointer"
            title="بند کریں (Close)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Header with Product Image and Identity */}
        <div className="relative bg-[#FFF9F2] border-b border-[#E6B894] overflow-hidden">
          {/* Badges on Top Left */}
          <div className="p-3 sm:p-4 pb-0 flex flex-wrap items-center gap-2 pr-24">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#240F07] text-amber-300 border border-amber-400/40 shadow-2xs">
              {isUrdu ? soap.badgeUrdu : soap.badge}
            </span>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#FDE4C8] text-[#5C3D2E] border border-[#E6B894]">
              {soap.category}
            </span>
            {soap.inStock !== false ? (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand text-white shadow-2xs flex items-center gap-1">
                <span>●</span>
                <span>{isUrdu ? 'اسٹاک موجود' : 'In Stock'}</span>
              </span>
            ) : (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-700 text-white shadow-2xs flex items-center gap-1">
                <span>●</span>
                <span>{isUrdu ? 'اسٹاک ختم' : 'Out of Stock'}</span>
              </span>
            )}
          </div>

          {/* Uncropped Main Visual Image */}
          <div className="relative h-52 sm:h-64 w-full p-3 sm:p-4 flex items-center justify-center overflow-hidden">
            <img
              src={displayImage}
              alt={soap.nameEnglish}
              onError={(e) => handleProductImageError(e, soap.category, soap.slug || soap.id)}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl"
            />
          </div>

          {/* Bottom Title Strip */}
          <div className="bg-[#240F07] bg-obsidian-glow px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold font-display text-[#FFF7ED] truncate">
                {isUrdu ? soap.nameUrdu : soap.nameEnglish}
              </h2>
              <p className="text-xs sm:text-sm text-amber-300 font-medium truncate">
                {isUrdu ? soap.nameEnglish : soap.nameUrdu}
              </p>
            </div>

            <div className="w-11 h-11 rounded-2xl bg-[#FFF3E6] text-2xl flex items-center justify-center shadow-sm border border-amber-300/40 shrink-0">
              {soap.emoji}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 space-y-5">

          {/* Main Benefit Highlight */}
          <div className="bg-[#FDE4C8]/80 rounded-2xl p-4 sm:p-5 border border-[#E6B894] space-y-2">
            <div className="flex items-center gap-2 text-[#231109] font-bold text-sm sm:text-base">
              <ShieldCheck className="w-5 h-5 text-brand shrink-0" />
              <span>{isUrdu ? 'خصوصی فوائد (Key Benefits):' : 'Key Skin & Body Benefits:'}</span>
            </div>

            <p className="text-base sm:text-lg font-bold text-[#9A3412] leading-relaxed font-display">
              {isUrdu ? soap.shortBenefitUrdu : soap.shortBenefitEnglish}
            </p>
            <p className="text-xs sm:text-sm text-[#5C3D2E] leading-relaxed pt-2 border-t border-[#E6B894]/70">
              {isUrdu ? soap.fullBenefitUrdu : soap.fullBenefitEnglish}
            </p>
          </div>

          {/* Skin Suitability & Key Ingredients Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Skin Suitability */}
            <div className="bg-[#FDE4C8]/75 rounded-2xl p-4 border border-[#E6B894] space-y-2">
              <h3 className="text-xs font-bold text-[#231109] flex items-center gap-1.5 font-urdu">
                <HeartHandshake className="w-4 h-4 text-brand" />
                <span>{isUrdu ? 'موزوں برائے (Skin & Hair Types):' : 'Recommended For:'}</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(isUrdu ? soap.skinTypesUrdu : soap.skinTypesEnglish).map((st, i) => (
                  <span
                    key={i}
                    className="text-xs bg-[#FFFDF8] text-[#231109] px-2.5 py-1 rounded-lg border border-[#E6B894] font-medium"
                  >
                    • {st}
                  </span>
                ))}
              </div>
            </div>

            {/* Ingredients */}
            <div className="bg-[#FDE4C8]/75 rounded-2xl p-4 border border-[#E6B894] space-y-2">
              <h3 className="text-xs font-bold text-[#231109] flex items-center gap-1.5 font-urdu">
                <Leaf className="w-4 h-4 text-brand" />
                <span>{isUrdu ? 'اہم اجزاء (Key Ingredients):' : 'Key Ingredients:'}</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(isUrdu ? soap.keyIngredientsUrdu : soap.keyIngredientsEnglish).map((ing, i) => (
                  <span
                    key={i}
                    className="text-xs bg-[#FFFDF8] text-[#5C3D2E] px-2.5 py-1 rounded-lg border border-[#E6B894] font-medium"
                  >
                    • {ing}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* How to use */}
          <div className="bg-[#FDE4C8]/75 rounded-2xl p-4 border border-[#E6B894] space-y-1.5">
            <h3 className="text-xs font-bold text-[#231109] flex items-center gap-1.5 font-urdu">
              <Droplets className="w-4 h-4 text-brand" />
              <span>{isUrdu ? 'طریقہ استعمال (How to Use):' : 'Directions for Use:'}</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#5C3D2E] leading-relaxed font-urdu">
              {isUrdu ? soap.howToUseUrdu : soap.howToUseEnglish}
            </p>
          </div>

          {/* Delivery & Assurance Notice */}
          <div className="bg-[#240F07] bg-obsidian-glow text-orange-50 p-3.5 rounded-2xl text-xs flex items-center justify-between gap-2 border border-[#4A2312]">
            <span className={`flex items-center gap-2 ${isUrdu ? 'font-urdu' : 'font-sans'}`}>
              <span className="text-base" aria-hidden="true">🚚</span>
              <span>
                <strong className="text-amber-300">{isUrdu ? 'کیش آن ڈیلیوری:' : 'Cash on Delivery:'}</strong>{' '}
                {isUrdu ? 'پورے پاکستان میں 2 سے 3 دن میں ہوم ڈیلیوری' : 'Nationwide doorstep delivery in 2-3 business days'}
              </span>
            </span>
            <span className="text-amber-300 font-mono text-[11px] font-bold shrink-0">100% Herbal</span>
          </div>

          {/* DIRECT PURCHASE ACTION & QUANTITY BOX */}
          <div className="pt-4 border-t border-[#E6B894] flex flex-col sm:flex-row items-center justify-between gap-4">

            {/* Price and Stepper */}
            <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-4">
              <div>
                <span className="text-[11px] text-[#5C3D2E] block font-urdu font-semibold">
                  {isUrdu ? 'کل قیمت:' : 'Total Price:'}
                </span>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-2xl font-bold font-sans text-brand">
                    Rs. {soap.pricePkr * quantity}
                  </span>
                  {soap.regularPricePkr && soap.regularPricePkr > soap.pricePkr && (
                    <span className="text-xs text-[#5C3D2E] line-through">
                      Rs. {soap.regularPricePkr * quantity}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-[#5C3D2E] block font-mono">
                  (Rs. {soap.pricePkr} × {quantity})
                </span>
              </div>

              {/* Quantity selector */}
              <div className="flex items-center bg-[#FDE4C8] rounded-xl p-1 border border-[#E6B894] shadow-2xs">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-1.5 rounded-lg hover:bg-[#FFFDF8] text-[#231109] transition-colors cursor-pointer"
                  title="کم کریں"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 font-bold font-sans text-sm text-[#231109] tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-1.5 rounded-lg hover:bg-[#FFFDF8] text-[#231109] transition-colors cursor-pointer"
                  title="بڑھائیں"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              {/* PRIMARY ORDER BUTTON: IMMEDIATELY OPENS CUSTOMER DETAILS CHECKOUT */}
              <button
                type="button"
                disabled={soap.inStock === false}
                onClick={handleOrderNow}
                className={`flex-1 sm:flex-initial px-6 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all border ${
                  soap.inStock === false
                    ? 'bg-[#FDE4C8] text-[#5C3D2E] border-[#E6B894] cursor-not-allowed'
                    : 'bg-brand bg-brand-hover text-white border-amber-300/35 cursor-pointer'
                }`}
              >
                {soap.inStock === false ? (
                  <>
                    <span className="text-rose-600 text-base font-black">●</span>
                    <span className={`${isUrdu ? 'font-urdu' : 'font-sans'} text-sm font-black text-[#5C3D2E]`}>
                      {isUrdu ? 'اسٹاک فی الحال ختم ہے' : 'Currently Out of Stock'}
                    </span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5 text-amber-200" />
                    <span className={`${isUrdu ? 'font-urdu' : 'font-sans'} text-sm`}>
                      {isUrdu ? 'ابھی آرڈر کریں اور ڈیٹیل دیں' : 'Order Now (Enter Details)'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-amber-200" />
                  </>
                )}
              </button>

              {/* Quick Share Button */}
              <button
                type="button"
                onClick={handleShare}
                aria-label={isUrdu ? 'پروڈکٹ شیئر کریں' : 'Share Product'}
                className={`p-3.5 rounded-2xl border text-sm font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                  copied
                    ? 'bg-brand border-brand text-white'
                    : 'bg-[#FDE4C8] hover:bg-brand-soft border-[#E6B894] text-[#231109]'
                }`}
                title={copied ? (isUrdu ? 'لنک کاپی ہو گیا!' : 'Link copied!') : (isUrdu ? 'پروڈکٹ شیئر کریں' : 'Share Product')}
              >
                {copied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5 text-[#231109]" />}
                <span className="hidden sm:inline text-xs font-semibold">
                  {copied ? (isUrdu ? 'کاپی ہو گیا' : 'Copied!') : (isUrdu ? 'شیئر' : 'Share')}
                </span>
              </button>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
