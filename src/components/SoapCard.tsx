import React, { useState } from 'react';
import { SoapVariant } from '../data/soaps';
import { Check, ArrowUpRight, Scale, ShoppingBag, Star, Share2, Truck } from 'lucide-react';
import { shareProductNative } from '../utils/shareUtils';
import {
  getValidProductImageUrl,
  handleProductImageError,
  getResponsiveSrcSet,
  getSmallStudioImageUrl,
} from '../utils/productImages';

interface SoapCardProps {
  soap: SoapVariant;
  langMode: 'ur' | 'en' | 'bi';
  onSelect: (soap: SoapVariant) => void;
  onAddToCart: (soap: SoapVariant) => void;
  onOrderNow?: (soap: SoapVariant) => void;
  isInCart: boolean;
  cartQty?: number;
  onToggleCompare: (soap: SoapVariant) => void;
  isCompared: boolean;
  onShare?: (soap: SoapVariant) => void;
}

export const SoapCard: React.FC<SoapCardProps> = ({
  soap,
  langMode,
  onSelect,
  onAddToCart,
  onOrderNow,
  isInCart,
  cartQty = 0,
  onToggleCompare,
  isCompared,
  onShare,
}) => {
  const [copied, setCopied] = useState(false);
  const displayImage = getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id);
  const cardSmallImage = getSmallStudioImageUrl(displayImage) || displayImage;
  const cardSrcSet = getResponsiveSrcSet(displayImage);
  const ratingValue = typeof soap.rating === 'number' ? Math.min(5, Math.max(1, soap.rating)) : 4.9;
  const reviewCount = typeof soap.reviewCount === 'number' ? soap.reviewCount : (soap.reviews?.length || 12);
  const isUrdu = langMode === 'ur';
  const regularPrice = soap.regularPricePkr && soap.regularPricePkr > soap.pricePkr
    ? soap.regularPricePkr
    : Math.round(soap.pricePkr * 1.25);
  const discountPercent = regularPrice > soap.pricePkr
    ? Math.round(((regularPrice - soap.pricePkr) / regularPrice) * 100)
    : 0;
  const displayQty = cartQty > 0 ? cartQty : isInCart ? 1 : 0;

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onShare) {
      onShare(soap);
      return;
    }
    const res = await shareProductNative(soap);
    if (res === 'copied') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="product-card-opt bg-[#FFF3E6] rounded-2xl border border-[#E6B894] hover:border-brand transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(194,65,12,0.24)] flex flex-col justify-between overflow-hidden group">
      {/* Product Image Surface */}
      <div
        role="button"
        tabIndex={0}
        aria-label={isUrdu ? `${soap.nameUrdu} دیکھیں` : `View ${soap.nameEnglish}`}
        onClick={() => onSelect(soap)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(soap);
          }
        }}
        className="relative h-36 sm:h-44 w-full overflow-hidden bg-[#FFF9F2] p-2 sm:p-2.5 flex items-center justify-center cursor-pointer border-b border-[#E6B894]"
      >
        <img
          src={cardSmallImage}
          srcSet={cardSrcSet}
          sizes="(max-width: 639px) 46vw, (max-width: 1023px) 45vw, 280px"
          alt={
            isUrdu
              ? soap.imageAltUr || `${soap.nameUrdu} پروڈکٹ فوٹو`
              : soap.imageAltEn || `${soap.nameEnglish} organic product pack`
          }
          referrerPolicy="no-referrer"
          onError={(e) => handleProductImageError(e, soap.category, soap.slug || soap.id)}
          className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg group-hover:scale-[1.03] transition-transform duration-300"
          loading="lazy"
          decoding="async"
          width={360}
          height={269}
        />

        {/* Top-Left Status / Discount Marker */}
        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 pointer-events-none">
          {soap.inStock === false ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-rose-700 text-white px-2 py-0.5 rounded-md shadow-xs">
              {isUrdu ? 'اسٹاک ختم' : 'Out of Stock'}
            </span>
          ) : (
            discountPercent > 0 && (
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wide bg-[#2A1208]/92 text-orange-300 px-2 py-0.5 rounded-md border border-amber-300/35">
                -{discountPercent}%
              </span>
            )
          )}
        </div>

        {/* Top-Right Utility Actions (Compare & Share) */}
        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(soap);
            }}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shadow-xs border cursor-pointer ${
              isCompared
                ? 'bg-brand text-white border-brand'
                : 'bg-[#FFF3E6]/92 hover:bg-brand text-[#4E2C1B] hover:text-white border-[#E6B894] backdrop-blur-xs'
            }`}
            title={isUrdu ? 'موازنہ کریں' : 'Compare'}
            aria-label={isUrdu ? 'موازنہ کریں' : 'Compare'}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shadow-xs border cursor-pointer ${
              copied
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-[#FFF3E6]/92 hover:bg-[#2A1208] text-[#4E2C1B] hover:text-white border-[#E6B894] backdrop-blur-xs'
            }`}
            title={copied ? (isUrdu ? 'لنک کاپی ہو گیا!' : 'Link Copied!') : (isUrdu ? 'شیئر کریں' : 'Share Product')}
            aria-label={isUrdu ? 'شیئر کریں' : 'Share Product'}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Product Details Body */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div className="space-y-1.5">
          {/* Plain Metadata Line */}
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C3D2E] font-medium tabular-nums">
            <span className="font-mono text-[#5C3D2E]">{soap.weightGrams}g</span>
            <span className={soap.inStock !== false ? 'text-brand font-semibold' : 'text-rose-700 font-semibold'}>
              {soap.inStock !== false ? (isUrdu ? 'دستیاب' : 'In Stock') : (isUrdu ? 'اسٹاک ختم' : 'Sold Out')}
            </span>
          </div>

          {/* Product Title */}
          <h3 className="font-display text-[14px] sm:text-[16px] font-bold text-[#231109] group-hover:text-brand transition-colors leading-snug line-clamp-2 sm:line-clamp-1">
            <button
              type="button"
              onClick={() => onSelect(soap)}
              className="text-left w-full cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              {isUrdu ? soap.nameUrdu : soap.nameEnglish}
            </button>
          </h3>
          <p className="text-[11px] sm:text-xs text-[#5C3D2E] font-urdu truncate">
            {isUrdu ? soap.nameEnglish : soap.nameUrdu}
          </p>

          {/* Compact Rating Line */}
          <div className="flex items-center gap-1 pt-0.5 tabular-nums">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-bold text-[#231109]">{ratingValue.toFixed(1)}</span>
            <span className="text-[11px] text-[#5C3D2E]">· {reviewCount.toLocaleString()}+</span>
          </div>

          {/* Short Benefit Line */}
          <p className="hidden sm:line-clamp-2 text-xs text-[#5C3D2E] leading-relaxed pt-0.5">
            {isUrdu ? soap.shortBenefitUrdu : soap.shortBenefitEnglish}
          </p>
        </div>

        {/* Pricing + Action Bar */}
        <div className="pt-2.5 border-t border-[#E6B894]/70 space-y-2.5">
          <div className="flex items-baseline justify-between gap-1 tabular-nums">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-sans text-base sm:text-lg font-extrabold text-brand">
                Rs. {soap.pricePkr}
              </span>
              {regularPrice > soap.pricePkr && (
                <span className="text-[11px] sm:text-xs text-[#5C3D2E] line-through font-medium">
                  Rs. {regularPrice}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelect(soap)}
              className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C3D2E] hover:text-brand cursor-pointer"
              title={isUrdu ? 'مکمل تفصیل دیکھیں' : 'View Product Details'}
            >
              <span>{isUrdu ? 'تفصیل' : 'Details'}</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={soap.inStock === false}
              onClick={() => onAddToCart(soap)}
              className={`flex-1 min-h-[42px] px-2 sm:px-3 rounded-xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-colors ${
                soap.inStock === false
                  ? 'bg-[#FDE4C8] text-[#5C3D2E] border border-[#E6B894] cursor-not-allowed'
                  : displayQty > 0
                  ? 'bg-[#2A1208] hover:bg-[#9A3412] text-white cursor-pointer'
                  : 'bg-brand bg-brand-hover text-white cursor-pointer'
              }`}
            >
              {soap.inStock === false ? (
                <span>{isUrdu ? 'اسٹاک ختم' : 'Unavailable'}</span>
              ) : displayQty > 0 ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                  <span className="truncate">
                    {isUrdu ? `کارٹ (${displayQty}) +` : `In Cart (${displayQty}) +`}
                  </span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-orange-100" />
                  <span className="truncate">{isUrdu ? 'کارٹ میں ڈالیں' : 'Add to Cart'}</span>
                </>
              )}
            </button>

            {onOrderNow && soap.inStock !== false ? (
              <button
                type="button"
                onClick={() => onOrderNow(soap)}
                className="min-h-[42px] px-2.5 sm:px-3 rounded-xl bg-[#FDE4C8] hover:bg-[#2A1208] text-[#231109] hover:text-white border border-[#E6B894] flex items-center justify-center gap-1 font-bold text-[11px] transition-colors shrink-0 cursor-pointer"
                title={isUrdu ? 'کیش آن ڈیلیوری فوری آرڈر' : 'Instant Cash on Delivery Checkout'}
                aria-label={isUrdu ? 'کیش آن ڈیلیوری فوری آرڈر' : 'Buy Cash on Delivery'}
              >
                <Truck className="w-3.5 h-3.5 shrink-0 text-brand" />
                <span>COD</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(soap)}
                className="w-10 min-h-[42px] rounded-xl bg-[#FDE4C8] hover:bg-[#2A1208] text-[#231109] hover:text-white border border-[#E6B894] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                title={isUrdu ? 'مکمل تفصیل دیکھیں' : 'View Product Details'}
                aria-label={isUrdu ? 'مکمل تفصیل دیکھیں' : 'View Product Details'}
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
