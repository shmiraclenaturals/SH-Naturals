import React, { useState } from 'react';
import { SoapVariant } from '../data/soaps';
import {
  X, Check, Copy, Share2, Send, ExternalLink, Sparkles,
} from 'lucide-react';
import { getProductShareData, copyToClipboard, shareProductNative } from '../utils/shareUtils';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';

interface ProductShareModalProps {
  soap: SoapVariant | null;
  isOpen: boolean;
  onClose: () => void;
  langMode?: 'ur' | 'en' | 'bi';
}

export const ProductShareModal: React.FC<ProductShareModalProps> = ({
  soap,
  isOpen,
  onClose,
  langMode = 'en',
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!isOpen || !soap) return null;

  const isUrdu = langMode === 'ur';
  const shareData = getProductShareData(soap, isUrdu);
  const displayImage = getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id);
  const regularPrice = soap.regularPricePkr && soap.regularPricePkr > soap.pricePkr
    ? soap.regularPricePkr
    : Math.round(soap.pricePkr * 1.25);
  const discountPercent = regularPrice > soap.pricePkr
    ? Math.round(((regularPrice - soap.pricePkr) / regularPrice) * 100)
    : 0;

  const handleCopyLink = async () => {
    const success = await copyToClipboard(shareData.url);
    if (success) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCopyFullText = async () => {
    const success = await copyToClipboard(shareData.text);
    if (success) {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    const res = await shareProductNative(soap);
    if (res === 'copied') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const hasNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C0D06]/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-md w-full shadow-2xl border border-[#E6B894] overflow-hidden relative animate-in zoom-in-95 duration-200 text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Obsidian Header */}
        <div className="px-5 py-4 bg-[#240F07] bg-obsidian-glow text-white flex items-center justify-between border-b border-[#4A2312]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center">
              <Share2 className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base leading-tight">
                {isUrdu ? 'پروڈکٹ شیئر کریں' : 'Share Product'}
              </h2>
              <p className="text-[11px] text-orange-200/80">
                {isUrdu ? 'دوستوں اور فیملی کے ساتھ شیئر کریں' : 'Share with friends & family'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="بند کریں"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Product Card Snippet */}
        <div className="p-4 bg-[#FDE4C8]/80 border-b border-[#E6B894] flex items-center gap-3">
          <div className="w-16 h-16 rounded-xl border border-[#E6B894] shrink-0 bg-[#FFFDF8] p-1 flex items-center justify-center overflow-hidden">
            <img
              src={displayImage}
              alt={soap.nameEnglish}
              onError={(e) => handleProductImageError(e, soap.category, soap.slug || soap.id)}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="text-brand">{soap.badge}</span>
              {discountPercent > 0 && (
                <span className="font-mono text-amber-300 bg-[#2A1208] px-1.5 py-0.5 rounded">
                  -{discountPercent}% OFF
                </span>
              )}
            </div>
            <h3 className="font-display font-bold text-xs sm:text-sm text-[#231109] truncate mt-1">
              {isUrdu ? soap.nameUrdu : soap.nameEnglish}
            </h3>
            <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
              <span className="text-sm font-black text-brand">
                Rs. {soap.pricePkr}
              </span>
              {regularPrice > soap.pricePkr && (
                <span className="text-xs text-[#5C3D2E] line-through">
                  Rs. {regularPrice}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Share Channels */}
        <div className="p-5 space-y-4">
          <div className="text-xs font-bold text-[#5C3D2E] uppercase tracking-wider">
            {isUrdu ? 'شیئر کے طریقے' : 'Choose Share Option'}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* WhatsApp Share Button */}
            <a
              href={shareData.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex items-center justify-center gap-2 p-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs shadow-xs transition-all"
            >
              <Send className="w-4 h-4" />
              <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
            </a>

            {/* Facebook Share Button */}
            <a
              href={shareData.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex items-center justify-center gap-2 p-3 rounded-xl bg-[#1877F2] hover:bg-[#1565cc] text-white font-bold text-xs shadow-xs transition-all"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{isUrdu ? 'فیس بک' : 'Facebook'}</span>
            </a>

            {/* X / Twitter Share */}
            <a
              href={shareData.twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex items-center justify-center gap-2 p-3 rounded-xl bg-[#2A1208] hover:bg-[#9A3412] text-white font-bold text-xs shadow-xs transition-all"
            >
              <Share2 className="w-4 h-4 text-amber-300" />
              <span>{isUrdu ? 'ٹویٹر / X' : 'X (Twitter)'}</span>
            </a>

            {/* Native Mobile Share / Copy Details */}
            {hasNativeShare ? (
              <button
                type="button"
                onClick={handleNativeShare}
                className="min-h-[44px] flex items-center justify-center gap-2 p-3 rounded-xl bg-brand bg-brand-hover text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-orange-100" />
                <span>{isUrdu ? 'مزید ایپس' : 'More Apps'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCopyFullText}
                className={`min-h-[44px] flex items-center justify-center gap-2 p-3 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer border ${
                  copiedSummary
                    ? 'bg-brand text-white border-brand'
                    : 'bg-[#FDE4C8]/80 hover:bg-[#FDE4C8] text-[#231109] border-[#E6B894]'
                }`}
              >
                {copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedSummary ? (isUrdu ? 'کاپی ہو گیا' : 'Details Copied!') : (isUrdu ? 'تفصیل کاپی کریں' : 'Copy Details')}</span>
              </button>
            )}
          </div>

          {/* Copy Direct Link Input Box */}
          <div className="pt-2">
            <label className="text-[11px] font-bold text-[#5C3D2E] block mb-1.5">
              {isUrdu ? 'پروڈکٹ کا ڈائریکٹ لنک' : 'Direct Product Link'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareData.url}
                className="flex-1 min-h-[40px] bg-[#FFFDF8] border border-[#E6B894] rounded-xl px-3 py-2 text-xs text-[#5C3D2E] font-mono truncate focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-xs ${
                  copiedLink
                    ? 'bg-[#240F07] text-amber-300'
                    : 'bg-brand bg-brand-hover text-white'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'کاپی ہو گیا' : 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'کاپی کریں' : 'Copy Link'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Footer info note */}
        <div className="px-5 py-3 bg-[#FDE4C8] border-t border-[#E6B894] text-[11px] text-[#5C3D2E] text-center font-medium">
          {isUrdu
            ? '🇵🇰 پورے پاکستان میں کیش آن ڈیلیوری کی سہولت دستیاب ہے۔'
            : '🇵🇰 Cash on Delivery available anywhere across Pakistan.'}
        </div>
      </div>
    </div>
  );
};
