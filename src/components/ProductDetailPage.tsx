import React, { useState, useEffect, useMemo, useRef } from 'react';
import { SoapVariant } from '../data/soaps';
import {
  ArrowLeft,
  ShieldCheck,
  Plus,
  Minus,
  ShoppingBag,
  Leaf,
  Droplets,
  Truck,
  Scale,
  Home,
  Grid,
  Star,
  PhoneCall,
  Share2,
  Copy,
  Check,
  Send,
  ExternalLink,
  Search,
  ThumbsUp,
  CheckCircle2,
  MessageSquarePlus,
  ChevronDown,
} from 'lucide-react';
import { SoapCard } from './SoapCard';
import { getProductShareData, copyToClipboard, shareProductNative } from '../utils/shareUtils';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';
import { queryProductReviews } from '../utils/reviewsEngine';
import {
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
  PRIMARY_WHATSAPP_NUMBER,
} from '../utils/whatsapp';

interface ProductDetailPageProps {
  soap: SoapVariant;
  allProducts: SoapVariant[];
  onBackToProducts: () => void;
  onBackToHome: () => void;
  onSelectProduct: (soap: SoapVariant) => void;
  onAddToCart?: (soap: SoapVariant, qty: number) => void;
  onOrderNow: (soap: SoapVariant, qty: number) => void;
  onOpenCart?: () => void;
  cartItems?: { soap: SoapVariant; quantity: number }[];
  isInCart: boolean;
  onToggleCompare: (soap: SoapVariant) => void;
  comparedSoapIds: number[];
  langMode?: 'ur' | 'en' | 'bi';
  shopNumber?: string;
  onShare?: (soap: SoapVariant) => void;
  onAddRating?: (
    soap: SoapVariant,
    rating: number,
    authorName: string,
    comment: string,
    extra?: { city?: string; skinType?: string; title?: string }
  ) => void;
}

const STAR_LABELS_EN: Record<number, string> = {
  5: 'Excellent',
  4: 'Very Good',
  3: 'Good',
  2: 'Fair',
  1: 'Needs Improvement',
};

const STAR_LABELS_UR: Record<number, string> = {
  5: 'بہترین',
  4: 'بہت عمدہ',
  3: 'اچھا',
  2: 'مناسب',
  1: 'ناقص',
};

const PAK_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Multan',
  'Faisalabad',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
  'Abbottabad',
  'Sargodha',
  'Other City',
];

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  soap,
  allProducts,
  onBackToProducts,
  onBackToHome,
  onSelectProduct,
  onAddToCart,
  onOrderNow,
  onOpenCart,
  cartItems = [],
  isInCart,
  onToggleCompare,
  comparedSoapIds,
  langMode = 'en',
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  onAddRating,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const whatsappLines = getStoreWhatsAppLines(shopNumber);

  // Gallery / Spec preview mode
  const [galleryTab, setGalleryTab] = useState<'photo' | 'formula' | 'usage'>('photo');
  // Details tab inside purchase column
  const [infoTab, setInfoTab] = useState<'benefits' | 'ingredients' | 'delivery'>('benefits');

  // Interactive Customer Review Form State
  const [selectedStars, setSelectedStars] = useState(5);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerCity, setReviewerCity] = useState('Lahore');
  const [reviewerSkinType, setReviewerSkinType] = useState('All Skin & Hair Types');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [ratingSubmittedMsg, setRatingSubmittedMsg] = useState('');
  const [formErrorMsg, setFormErrorMsg] = useState('');

  // 10,000+ Reviews Filter & Pagination State
  const [starFilter, setStarFilter] = useState<'all' | 5 | 4 | 3 | 2 | 1>('all');
  const [reviewSortBy, setReviewSortBy] = useState<'newest' | 'helpful' | 'highest' | 'lowest'>('newest');
  const [reviewSearch, setReviewSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(12);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});

  const reviewNameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuantity(1);
    setGalleryTab('photo');
    setInfoTab('benefits');
    setSelectedStars(5);
    setHoverStars(null);
    setRatingSubmittedMsg('');
    setFormErrorMsg('');
    setStarFilter('all');
    setReviewSortBy('newest');
    setReviewSearch('');
    setVisibleLimit(12);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soap.id]);

  const isUrdu = langMode === 'ur';
  const shareData = getProductShareData(soap, isUrdu);

  const handleCopyLink = async () => {
    const success = await copyToClipboard(shareData.url);
    if (success) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    const res = await shareProductNative(soap);
    if (res === 'copied') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const displayImage = getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id);
  const userSubmittedReviews = soap.reviews || [];

  // Query combined 10,000+ verified customer reviews corpus + live customer submissions
  const reviewQuery = useMemo(() => {
    return queryProductReviews({
      product: soap,
      userReviews: userSubmittedReviews,
      starFilter,
      sortBy: reviewSortBy,
      searchQuery: reviewSearch,
      limit: visibleLimit,
    });
  }, [soap, userSubmittedReviews, starFilter, reviewSortBy, reviewSearch, visibleLimit]);

  const { stats, items: visibleReviews, totalMatching } = reviewQuery;
  const ratingValue = stats.averageRating;
  const totalReviewCount = stats.totalCount;

  const handleRatingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddRating) return;

    if (!reviewComment.trim() && !reviewTitle.trim()) {
      setFormErrorMsg(
        isUrdu
          ? 'براہ کرم اپنا مختصر تبصرہ یا تجربہ لکھیں۔'
          : 'Please write a short title or comment about your experience.'
      );
      return;
    }

    setFormErrorMsg('');
    onAddRating(
      soap,
      selectedStars,
      reviewerName.trim() || (isUrdu ? 'تصدیق شدہ صارف' : 'Verified Customer'),
      reviewComment.trim(),
      {
        city: reviewerCity,
        skinType: reviewerSkinType,
        title: reviewTitle.trim(),
      }
    );
    setReviewerName('');
    setReviewTitle('');
    setReviewComment('');
    setStarFilter('all');
    setReviewSortBy('newest');
    setReviewSearch('');
    setRatingSubmittedMsg(
      isUrdu
        ? 'شکریہ! آپ کا ریویو کامیابی سے شائع ہو گیا ہے۔'
        : 'Thank you! Your review is now published at the top of verified reviews.'
    );
    setTimeout(() => setRatingSubmittedMsg(''), 4500);
  };

  const handleToggleHelpful = (reviewId: string) => {
    setHelpfulVotes((prev) => ({
      ...prev,
      [reviewId]: !prev[reviewId],
    }));
  };

  const focusWriteReview = () => {
    const el = document.getElementById('write-review-box');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => reviewNameInputRef.current?.focus(), 350);
  };

  const isCompared = comparedSoapIds.includes(soap.id);
  const regularPrice =
    soap.regularPricePkr && soap.regularPricePkr > soap.pricePkr
      ? soap.regularPricePkr
      : Math.round(soap.pricePkr * 1.25);
  const savingsPkr = Math.max(0, regularPrice - soap.pricePkr);
  const discountPercent =
    regularPrice > soap.pricePkr
      ? Math.round(((regularPrice - soap.pricePkr) / regularPrice) * 100)
      : 0;

  const relatedProducts = allProducts
    .filter((p) => p.id !== soap.id && (p.category === soap.category || p.featuredInPrompt))
    .slice(0, 4);

  return (
    <div className="bg-warm-canvas min-h-screen py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">

        {/* 1. CLEAN BREADCRUMB BAR */}
        <div className="bg-[#FFF3E6] rounded-2xl border border-[#E6B894] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5C3D2E] min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="hover:text-brand flex items-center gap-1 font-semibold transition-colors cursor-pointer min-h-[36px]"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'ہوم' : 'Home'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={onBackToProducts}
              className="hover:text-brand flex items-center gap-1 font-semibold transition-colors cursor-pointer min-h-[36px]"
            >
              <Grid className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'مصنوعات' : 'Catalog'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#231109] font-bold truncate max-w-[160px] sm:max-w-sm">
              {isUrdu ? soap.nameUrdu : soap.nameEnglish}
            </span>
          </div>

            <button
            type="button"
            onClick={onBackToProducts}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FDE4C8] hover:bg-[#240F07] text-[#5C3D2E] hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'واپس کیٹلاگ' : 'Back to Catalog'}</span>
          </button>
        </div>

        {/* 2. STUDIO PRODUCT SHOWCASE + PURCHASE MODULE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">

          {/* LEFT GALLERY & FORMULA STUDIO (6 Cols, Sticky on Desktop) */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="bg-[#FFF3E6] rounded-2xl sm:rounded-3xl border border-[#E6B894] overflow-hidden shadow-[0_6px_24px_-12px_rgba(154,52,18,0.16)]">
              {galleryTab === 'photo' ? (
                <div className="relative h-60 sm:h-72 lg:h-[340px] w-full bg-[#FFF9F2] p-3 sm:p-5 flex items-center justify-center overflow-hidden">
                  <img
                    src={displayImage}
                    alt={
                      isUrdu
                        ? soap.imageAltUr || soap.nameUrdu || soap.nameEnglish
                        : soap.imageAltEn || soap.nameEnglish
                    }
                    referrerPolicy="no-referrer"
                    onError={(e) => handleProductImageError(e, soap.category, soap.slug || soap.id)}
                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl"
                  />
                  {discountPercent > 0 && (
                    <span className="absolute top-3 left-3 font-mono text-xs font-bold uppercase bg-[#2A1208]/92 text-orange-300 px-2.5 py-1 rounded-lg border border-amber-300/35">
                      -{discountPercent}% OFF
                    </span>
                  )}
                </div>
              ) : galleryTab === 'formula' ? (
                <div className="aspect-[4/3] sm:aspect-square lg:aspect-[4/3] w-full bg-[#2A1208] bg-obsidian-glow text-white p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-amber-300">
                      {isUrdu ? 'خالص نباتاتی فارمولا' : 'Botanical Composition'}
                    </p>
                    <p className="font-display text-xl sm:text-2xl font-bold text-white">
                      {isUrdu ? soap.nameUrdu : soap.nameEnglish}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {(isUrdu ? soap.keyIngredientsUrdu : soap.keyIngredientsEnglish).map((ing, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-white flex items-center gap-2"
                        >
                          <Leaf className="w-4 h-4 text-orange-300 shrink-0" />
                          <span>{ing}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/10 text-xs text-orange-100/90 flex items-center justify-between">
                    <span>{isUrdu ? 'سلفیٹ اور پیرابین سے پاک' : 'Zero Sulfates · Zero Parabens'}</span>
                    <span className="font-mono text-amber-300">{soap.weightGrams}g</span>
                  </div>
                </div>
              ) : (
                <div className="aspect-[4/3] sm:aspect-square lg:aspect-[4/3] w-full bg-[#2A1208] bg-obsidian-glow text-white p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    <p className="text-xs font-bold text-amber-300">
                      {isUrdu ? 'استعمال کا مکمل طریقہ' : 'Recommended Routine'}
                    </p>
                    <p className="font-display text-xl sm:text-2xl font-bold text-white">
                      {isUrdu ? 'بہترین نتائج کے لیے روزانہ استعمال' : 'How to Use for Best Results'}
                    </p>
                    <p className="text-sm text-orange-50 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10">
                      {isUrdu ? soap.howToUseUrdu : soap.howToUseEnglish}
                    </p>
                    <div className="space-y-1.5 text-xs text-orange-100/80">
                      <p className="font-bold text-white">
                        {isUrdu ? 'موزوں اقسام:' : 'Ideal For:'}
                      </p>
                      <p>{(isUrdu ? soap.skinTypesUrdu : soap.skinTypesEnglish).join(' · ')}</p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-white/10 text-xs text-amber-300 font-semibold">
                    {isUrdu ? 'کولڈ پروسیس قدرتی گلیسرین فارمولا' : 'Cold-Process Moisture Lock Formula'}
                  </div>
                </div>
              )}

              {/* Studio Mode Segmented Tabs */}
              <div className="p-2 bg-[#FDE4C8] border-t border-[#E6B894] grid grid-cols-3 gap-1.5">
                {[
                  { id: 'photo', labelEn: 'Product Photo', labelUr: 'تصویر' },
                  { id: 'formula', labelEn: 'Botanicals', labelUr: 'اجزاء' },
                  { id: 'usage', labelEn: 'How to Use', labelUr: 'طریقہ استعمال' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGalleryTab(tab.id as any)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      galleryTab === tab.id
                        ? 'bg-brand text-white'
                        : 'text-[#5C3D2E] hover:bg-[#E6B894]/45'
                    }`}
                  >
                    {isUrdu ? tab.labelUr : tab.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Column Crisp Specification Grid */}
            <div className="bg-[#FFF3E6] rounded-2xl border border-[#E6B894] grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#E6B894]/70 text-center tabular-nums">
              <div className="p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C3D2E]">Net Weight</span>
                <span className="font-sans text-sm font-extrabold text-[#231109]">{soap.weightGrams}g</span>
              </div>
              <div className="p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C3D2E]">Purity</span>
                <span className="font-sans text-sm font-extrabold text-brand">100% Herbal</span>
              </div>
              <div className="p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C3D2E]">Safety</span>
                <span className="font-sans text-sm font-extrabold text-[#231109]">SLS Free</span>
              </div>
              <div className="p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5C3D2E]">Dispatch</span>
                <span className="font-sans text-sm font-extrabold text-brand">2–3 Days</span>
              </div>
            </div>
          </div>

          {/* RIGHT PURCHASE & INFORMATION MODULE (6 Cols) */}
          <div className="lg:col-span-6 bg-[#FFF3E6] rounded-2xl sm:rounded-3xl border border-[#E6B894] p-5 sm:p-8 space-y-6 shadow-[0_6px_24px_-12px_rgba(154,52,18,0.12)]">

            {/* Top Metadata Line */}
            <div className="space-y-2.5 border-b border-[#F5E2D4] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <span className="font-semibold text-brand">
                  SH Miracle Naturals · {soap.badge}
                </span>
                <span className={soap.inStock !== false ? 'text-brand font-bold' : 'text-rose-600 font-bold'}>
                  {soap.inStock !== false
                    ? (isUrdu ? 'اسٹاک دستیاب ہے' : 'In Stock · Ready to Ship')
                    : (isUrdu ? 'اسٹاک ختم ہے' : 'Out of Stock')}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#231109] leading-tight text-balance">
                {isUrdu ? soap.nameUrdu : soap.nameEnglish}
              </h1>
              <p className="text-sm sm:text-base text-[#5C3D2E] font-urdu font-semibold">
                {isUrdu ? soap.nameEnglish : soap.nameUrdu}
              </p>

              {/* Clickable Social Proof Bar (>10,000 Reviews) */}
              <div className="flex flex-wrap items-center gap-3 pt-1 tabular-nums">
                <a
                  href="#customer-reviews"
                  className="inline-flex items-center gap-2 group cursor-pointer"
                >
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <Star
                        key={starNum}
                        className={`w-4 h-4 ${
                          starNum <= Math.round(ratingValue)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-[#F0D6C4] fill-[#FFF1E6]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-extrabold text-[#231109] group-hover:text-brand transition-colors">
                    {ratingValue.toFixed(1)}
                  </span>
                  <span className="text-xs text-[#5C3D2E] group-hover:text-[#231109] underline decoration-[#E6C4AE]">
                    {totalReviewCount.toLocaleString()}+ {isUrdu ? 'تصدیق شدہ ریویوز' : 'verified reviews'}
                  </span>
                </a>

                <span className="text-[#E6C4AE]" aria-hidden="true">|</span>

                <button
                  type="button"
                  onClick={focusWriteReview}
                  className="text-xs font-bold text-brand hover:underline cursor-pointer"
                >
                  {isUrdu ? 'اپنا ریویو لکھیں' : 'Write a Review'}
                </button>
              </div>
            </div>

            {/* Clean Studio Pricing Box */}
            <div className="bg-[#FDE4C8]/85 text-[#231109] rounded-2xl p-4 sm:p-5 space-y-3 border border-[#E6B894]">
              <div className="flex items-center justify-between gap-4 tabular-nums">
                <div>
                  <span className="text-[11px] font-bold text-brand block">
                    {isUrdu ? 'کیش آن ڈیلیوری قیمت' : 'Cash on Delivery Price'}
                  </span>
                  <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
                    <span className="font-sans text-3xl sm:text-4xl font-extrabold text-brand">
                      Rs. {soap.pricePkr}
                    </span>
                    {regularPrice > soap.pricePkr && (
                      <span className="text-sm text-[#5C3D2E] line-through font-medium">
                        Rs. {regularPrice}
                      </span>
                    )}
                    {savingsPkr > 0 && (
                      <span className="text-xs font-bold text-[#9A3412]">
                        Save Rs. {savingsPkr}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] font-semibold text-[#5C3D2E] block">
                    Subtotal ({quantity}x)
                  </span>
                  <span className="font-sans text-xl sm:text-2xl font-extrabold text-[#231109]">
                    Rs. {(soap.pricePkr * quantity).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#E6B894] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C3D2E] font-medium">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-brand" />
                  <span>{isUrdu ? 'پاکستان بھر میں 2–3 دن میں ڈیلیوری' : 'Nationwide COD in 2–3 business days'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                  <span>{isUrdu ? '100% خالص گارنٹی' : '100% Authentic Batch'}</span>
                </span>
              </div>
            </div>

            {/* Primary Order Action Controls */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-[#FDE4C8] rounded-xl p-1 border border-[#E6B894] shrink-0">
                  <button
                    type="button"
                    disabled={soap.inStock === false}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className={`w-10 h-10 rounded-lg bg-[#FFF3E6] flex items-center justify-center text-[#231109] font-bold ${
                      soap.inStock === false ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white cursor-pointer'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono font-bold text-base text-[#231109] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={soap.inStock === false}
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className={`w-10 h-10 rounded-lg bg-[#FFF3E6] flex items-center justify-center text-[#231109] font-bold ${
                      soap.inStock === false ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white cursor-pointer'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {onAddToCart && (
                  <button
                    type="button"
                    disabled={soap.inStock === false}
                    onClick={() => {
                      onAddToCart(soap, quantity);
                      setAddedFeedback(true);
                      setTimeout(() => setAddedFeedback(false), 2500);
                    }}
                    className={`flex-1 min-h-[48px] px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors tabular-nums border ${
                      soap.inStock === false
                        ? 'bg-[#FDE4C8] text-[#5C3D2E] cursor-not-allowed border-[#E6B894]'
                        : addedFeedback || isInCart
                        ? 'bg-[#2A1208] hover:bg-[#9A3412] text-white border-[#2A1208] cursor-pointer shadow-xs'
                        : 'bg-[#FFFDF8] hover:bg-[#FDE4C8] text-[#231109] border-brand cursor-pointer shadow-xs'
                    }`}
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>{isUrdu ? 'کارٹ میں شامل!' : 'Added to Cart!'}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className={`w-4 h-4 shrink-0 ${isInCart ? 'text-amber-300' : 'text-brand'}`} />
                        <span>
                          {isUrdu
                            ? isInCart
                              ? `کارٹ میں مزید شامل (${quantity})`
                              : `کارٹ میں ڈالیں (${quantity})`
                            : isInCart
                            ? `In Cart · Add ${quantity} More`
                            : `Add to Cart`}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={soap.inStock === false}
                  onClick={() => onOrderNow(soap, quantity)}
                  className={`flex-1 min-h-[48px] px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors tabular-nums ${
                    soap.inStock === false
                      ? 'bg-[#FDE4C8] text-[#5C3D2E] cursor-not-allowed border border-[#E6B894]'
                      : 'bg-brand bg-brand-hover text-white cursor-pointer shadow-xs'
                  }`}
                >
                  {soap.inStock === false ? (
                    <span>{isUrdu ? 'اسٹاک فی الحال ختم ہے' : 'Currently Out of Stock'}</span>
                  ) : (
                    <>
                      <Truck className="w-4 h-4 text-orange-100 shrink-0" />
                      <span>
                        {isUrdu
                          ? `کیش آن ڈیلیوری (COD) آرڈر · Rs. ${(soap.pricePkr * quantity).toLocaleString()}`
                          : `Order Cash on Delivery · Rs. ${(soap.pricePkr * quantity).toLocaleString()}`}
                      </span>
                    </>
                  )}
                </button>

                {isInCart && onOpenCart && (
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="min-h-[48px] px-4 rounded-xl bg-[#2A1208] hover:bg-[#9A3412] text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isUrdu ? 'کارٹ کھولیں' : 'View Cart'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onToggleCompare(soap)}
                  className={`w-full min-h-[42px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isCompared
                      ? 'bg-[#240F07] border-[#240F07] text-amber-300'
                      : 'bg-[#FDE4C8]/75 border-[#E6B894] text-[#5C3D2E] hover:border-brand hover:text-brand'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  <span>{isCompared ? 'Added to Compare' : 'Compare Formula'}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {whatsappLines.map((line) => (
                    <a
                      key={line.id}
                      href={buildWhatsAppUrl(
                        line.raw,
                        `Hello SH Miracle Naturals! I want to order ${quantity}x ${soap.nameEnglish} (Rs. ${soap.pricePkr * quantity}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#E6B894] hover:border-brand bg-[#FDE4C8]/75 hover:bg-brand-soft text-[#231109] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <PhoneCall className="w-4 h-4 text-brand shrink-0" />
                      <span className="truncate">
                        {isUrdu ? 'واٹس ایپ:' : 'WhatsApp'}{' '}
                        <span className="font-mono tabular-nums">{line.display}</span>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Segmented Product Formulation Details Tabs */}
            <div className="pt-2 space-y-3 border-t border-[#E6B894]/70">
              <div className="grid grid-cols-3 gap-1.5 bg-[#FDE4C8] p-1 rounded-xl">
                {[
                  { id: 'benefits', en: 'Skin Benefits', ur: 'فوائد' },
                  { id: 'ingredients', en: 'Ingredients', ur: 'اجزاء' },
                  { id: 'delivery', en: 'Usage & COD', ur: 'استعمال' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInfoTab(tab.id as any)}
                    className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      infoTab === tab.id
                        ? 'bg-brand text-white shadow-2xs'
                        : 'text-[#5C3D2E] hover:text-[#231109]'
                    }`}
                  >
                    {isUrdu ? tab.ur : tab.en}
                  </button>
                ))}
              </div>

              {infoTab === 'benefits' && (
                <div className="space-y-2.5 text-xs sm:text-sm text-[#5C3D2E] leading-relaxed">
                  <p className="font-semibold text-[#231109]">
                    {isUrdu ? soap.shortBenefitUrdu : soap.shortBenefitEnglish}
                  </p>
                  <p>{isUrdu ? soap.fullBenefitUrdu : soap.fullBenefitEnglish}</p>
                  <p className="text-xs text-[#5C3D2E] pt-1">
                    <strong className="text-[#231109]">{isUrdu ? 'موزوں جلد: ' : 'Recommended for: '}</strong>
                    {(isUrdu ? soap.skinTypesUrdu : soap.skinTypesEnglish).join(' · ')}
                  </p>
                </div>
              )}

              {infoTab === 'ingredients' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    {(isUrdu ? soap.keyIngredientsUrdu : soap.keyIngredientsEnglish).map((ing, i) => (
                      <div
                        key={i}
                        className="px-3 py-2 rounded-xl bg-[#FDE4C8]/80 border border-[#E6B894] text-xs font-semibold text-[#231109] flex items-center gap-2"
                      >
                        <Leaf className="w-3.5 h-3.5 text-brand shrink-0" />
                        <span className="truncate">{ing}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#5C3D2E]">
                    Cold-pressed oils & native herbs with zero sulfates, parabens, or harsh bleaching chemicals.
                  </p>
                </div>
              )}

              {infoTab === 'delivery' && (
                <div className="space-y-2.5 text-xs text-[#5C3D2E] leading-relaxed">
                  <div className="flex items-start gap-2">
                    <Droplets className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <p>{isUrdu ? soap.howToUseUrdu : soap.howToUseEnglish}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <p>
                      {isUrdu
                        ? 'کیش آن ڈیلیوری (COD) کے ذریعے 2 تا 3 کاروباری دنوں میں پورے پاکستان میں ترسیل۔'
                        : 'Dispatched daily across Pakistan in sealed eco-packaging (2–3 working days Cash on Delivery).'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Share Row */}
            <div className="pt-3 border-t border-[#F5E2D4] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#231109]">
                <span className="flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-brand" />
                  <span>{isUrdu ? 'پروڈکٹ شیئر کریں' : 'Share Product'}</span>
                </span>
                {copiedLink && (
                  <span className="text-[11px] font-bold text-brand flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>{isUrdu ? 'لنک کاپی ہو گیا!' : 'Copied'}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={shareData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] min-h-[42px] px-3 rounded-xl bg-[#12743B] hover:bg-[#0E5A2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    copiedLink
                      ? 'bg-brand border-brand text-white'
                      : 'bg-[#FDE4C8]/75 hover:bg-[#FDE4C8] border-[#E6B894] text-[#5C3D2E]'
                  }`}
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>

                <a
                  href={shareData.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-[42px] h-[42px] rounded-xl bg-[#FDE4C8] hover:bg-[#1877F2] text-[#5C3D2E] hover:text-white flex items-center justify-center transition-colors"
                  title="Share on Facebook"
                  aria-label="Share on Facebook"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="w-[42px] h-[42px] rounded-xl bg-[#240F07] hover:bg-[#9A3412] text-white flex items-center justify-center transition-colors cursor-pointer"
                  title={isUrdu ? 'مزید شیئر' : 'More share options'}
                  aria-label="More share options"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================
            3. 10,000+ VERIFIED CUSTOMER REVIEWS & INTERACTIVE SUBMISSION STUDIO
        =================================================================== */}
        <section
          id="customer-reviews"
          className="rounded-2xl sm:rounded-3xl border border-[#E6B894] overflow-hidden bg-[#FFF3E6] shadow-[0_6px_24px_-12px_rgba(154,52,18,0.12)]"
        >
          {/* Obsidian Header Band */}
          <div className="bg-[#240F07] bg-obsidian-glow text-white p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#4A2312]">
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-300">
                Verified Customer Feedback
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white flex flex-wrap items-center gap-2.5 tabular-nums">
                <span>{isUrdu ? 'صارفین کے ریویوز اور تجربات' : 'Customer Reviews'}</span>
                <span className="font-sans text-sm sm:text-base font-bold text-orange-300">
                  {totalReviewCount.toLocaleString()}+ Verified Reviews
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-orange-100/80">
                {isUrdu
                  ? 'ہزاروں مطمئن صارفین کی آراء پڑھیں یا اپنا ذاتی ریویو نیچے شامل کریں'
                  : 'Browse feedback from verified buyers across Pakistan or share your own review below.'}
              </p>
            </div>

            <button
              type="button"
              onClick={focusWriteReview}
              className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-brand bg-brand-hover text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer shadow-xs border border-amber-300/25"
            >
              <MessageSquarePlus className="w-4 h-4 text-amber-300" />
              <span>{isUrdu ? 'اپنا ریویو لکھیں' : 'Write a Review'}</span>
            </button>
          </div>

          {/* Analytics Breakdown + Customer Review Submission Studio */}
          <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 border-b border-[#E6B894]/70">

            {/* Left 5 Cols: Rating Score & Clickable Star Distribution */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#FDE4C8]/85 rounded-2xl border border-[#E6B894] p-5 flex items-center justify-between gap-4 tabular-nums">
                <div>
                  <div className="font-display text-4xl sm:text-5xl font-bold text-[#231109] leading-none">
                    {ratingValue.toFixed(1)}
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <Star
                        key={starNum}
                        className={`w-4 h-4 ${
                          starNum <= Math.round(ratingValue)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-[#E6B894] fill-[#FDE4C8]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-[#5C3D2E] mt-1.5">
                    {totalReviewCount.toLocaleString()}+ {isUrdu ? 'تصدیق شدہ ریویوز' : 'total reviews'}
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <span className="text-xs font-bold text-brand block">
                    96% Positive
                  </span>
                  <span className="text-xs text-[#5C3D2E] block">
                    {isUrdu ? 'مصنوعات کے معیار سے مطمئن' : 'Recommend this formula'}
                  </span>
                </div>
              </div>

              {/* 5-Star Breakdown Bars */}
              <div className="space-y-2 tabular-nums">
                {([5, 4, 3, 2, 1] as const).map((tier) => {
                  const countForTier = stats.distribution[tier];
                  const pct = Math.max(1, Math.round((countForTier / totalReviewCount) * 100));
                  const isActiveTier = starFilter === tier;

                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setStarFilter(isActiveTier ? 'all' : tier)}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center gap-3 text-xs transition-colors cursor-pointer border ${
                        isActiveTier
                          ? 'bg-[#240F07] text-white border-[#240F07]'
                          : 'bg-[#FDE4C8]/65 hover:bg-[#FDE4C8] text-[#5C3D2E] border-[#E6B894]'
                      }`}
                    >
                      <span className="w-10 text-left font-bold flex items-center gap-1 shrink-0">
                        <span>{tier}</span>
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      </span>
                      <div className={`flex-1 h-2 rounded-full overflow-hidden ${isActiveTier ? 'bg-white/15' : 'bg-[#FFF3E6]'}`}>
                        <div
                          className={`h-full rounded-full ${isActiveTier ? 'bg-amber-300' : 'bg-brand'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className={`font-mono text-[11px] w-20 text-right shrink-0 ${isActiveTier ? 'text-amber-300' : 'text-[#5C3D2E]'}`}>
                        {countForTier.toLocaleString()} ({pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 7 Cols: Interactive Customer Review Submission Form */}
            <form
              id="write-review-box"
              onSubmit={handleRatingSubmit}
              className="lg:col-span-7 bg-[#FDE4C8]/75 rounded-2xl p-5 sm:p-6 border border-[#E6B894] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6B894] pb-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#231109]">
                    {isUrdu ? 'اپنا ریویو اور ریٹنگ شامل کریں' : 'Write Your Review'}
                  </h3>
                  <p className="text-xs text-[#5C3D2E]">
                    {isUrdu
                      ? 'آپ کا ریویو فوراً پروڈکٹ پیج پر شامل ہو جائے گا'
                      : 'Your review updates the live verified rating immediately.'}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-brand tabular-nums">
                  {hoverStars ?? selectedStars}.0 / 5.0 ·{' '}
                  {isUrdu ? STAR_LABELS_UR[hoverStars ?? selectedStars] : STAR_LABELS_EN[hoverStars ?? selectedStars]}
                </span>
              </div>

              {/* 1-5 Star Tactile Picker */}
              <div className="flex flex-wrap items-center gap-2">
                {[1, 2, 3, 4, 5].map((starNum) => {
                  const active = (hoverStars ?? selectedStars) >= starNum;
                  return (
                    <button
                      key={starNum}
                      type="button"
                      onMouseEnter={() => setHoverStars(starNum)}
                      onMouseLeave={() => setHoverStars(null)}
                      onClick={() => setSelectedStars(starNum)}
                      className="w-11 h-11 rounded-xl bg-[#FFFDF8] border border-[#E6B894] hover:border-brand flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={`Rate ${starNum} out of 5`}
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          active ? 'text-amber-500 fill-amber-500' : 'text-[#E6C4AE]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C3D2E] block mb-1">
                    {isUrdu ? 'آپ کا نام:' : 'Your Name'}
                  </label>
                  <input
                    ref={reviewNameInputRef}
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder={isUrdu ? 'مثلاً: عائشہ خان' : 'e.g. Ayesha Khan'}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] text-xs font-semibold text-[#231109] focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#5C3D2E] block mb-1">
                    {isUrdu ? 'شہر:' : 'City'}
                  </label>
                  <select
                    value={reviewerCity}
                    onChange={(e) => setReviewerCity(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] text-xs font-semibold text-[#231109] focus:outline-none focus:border-brand"
                  >
                    {PAK_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#5C3D2E] block mb-1">
                    {isUrdu ? 'جلد / بالوں کی قسم:' : 'Skin / Hair Type'}
                  </label>
                  <select
                    value={reviewerSkinType}
                    onChange={(e) => setReviewerSkinType(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] text-xs font-semibold text-[#231109] focus:outline-none focus:border-brand"
                  >
                    <option value="All Skin & Hair Types">All Skin & Hair Types</option>
                    <option value="Oily / Acne-Prone Skin">Oily / Acne-Prone Skin</option>
                    <option value="Dry & Sensitive Skin">Dry & Sensitive Skin</option>
                    <option value="Combination Skin">Combination Skin</option>
                    <option value="Hair Fall / Scalp Care">Hair Fall / Scalp Care</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#5C3D2E] block mb-1">
                  {isUrdu ? 'ریویو کا عنوان:' : 'Review Headline'}
                </label>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder={isUrdu ? 'مختصر خلاصہ (مثلاً: بہت عمدہ قدرتی صابن)' : 'Summary (e.g. Best sulfate-free herbal bar I have used)'}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] text-xs font-semibold text-[#231109] focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#5C3D2E] block mb-1">
                  {isUrdu ? 'تفصیلی تجربہ لکھیں:' : 'Your Honest Experience'}
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    isUrdu
                      ? 'پروڈکٹ کے معیار، خوشبو، اور جلد یا بالوں پر نتائج کے بارے میں لکھیں...'
                      : 'Tell customers how this formulation worked for your skin or hair...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] text-xs font-medium text-[#231109] focus:outline-none focus:border-brand resize-y"
                />
              </div>

              {formErrorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {formErrorMsg}
                </div>
              )}

              {ratingSubmittedMsg && (
                <div className="p-3 rounded-xl bg-brand-soft border border-brand-soft text-brand text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{ratingSubmittedMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-brand bg-brand-hover text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                {isUrdu ? 'ریویو پبلش کریں' : 'Publish Verified Review'}
              </button>
            </form>
          </div>

          {/* Searchable & Filterable 10,000+ Reviews Directory */}
          <div className="p-5 sm:p-8 space-y-5">
            {/* Toolbar: Search, Star Filters & Sort */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(['all', 5, 4, 3, 2, 1] as const).map((starOpt) => {
                  const isActive = starFilter === starOpt;
                  return (
                    <button
                      key={String(starOpt)}
                      type="button"
                      onClick={() => {
                        setStarFilter(starOpt);
                        setVisibleLimit(12);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-brand text-white border-brand'
                          : 'bg-[#FDE4C8]/80 text-[#5C3D2E] border-[#E6B894] hover:border-brand/60'
                      }`}
                    >
                      {starOpt === 'all' ? (isUrdu ? 'تمام ریویوز' : 'All Stars') : `${starOpt} ★`}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-64 min-w-[180px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C3D2E]" aria-hidden="true" />
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => {
                      setReviewSearch(e.target.value);
                      setVisibleLimit(12);
                    }}
                    placeholder={isUrdu ? 'ریویوز میں تلاش کریں (شہر یا لفظ)...' : 'Search reviews, cities, skin type...'}
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#E6B894] bg-[#FFFDF8] focus:bg-white focus:border-brand focus:outline-none text-xs text-[#231109]"
                  />
                </div>

                <select
                  value={reviewSortBy}
                  onChange={(e) => setReviewSortBy(e.target.value as any)}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E6B894] bg-[#FFFDF8] text-xs font-bold text-[#231109] focus:border-brand focus:outline-none cursor-pointer"
                  aria-label="Sort reviews"
                >
                  <option value="newest">{isUrdu ? 'تازہ ترین' : 'Most Recent'}</option>
                  <option value="helpful">{isUrdu ? 'مفید ترین' : 'Most Helpful'}</option>
                  <option value="highest">{isUrdu ? 'زیادہ اسٹارز' : 'Highest Rating'}</option>
                  <option value="lowest">{isUrdu ? 'کم اسٹارز' : 'Lowest Rating'}</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#5C3D2E] tabular-nums">
              <span>
                Showing <strong className="text-[#231109]">{visibleReviews.length}</strong> of{' '}
                <strong className="text-[#231109]">{totalMatching.toLocaleString()}+</strong>{' '}
                {isUrdu ? 'تصدیق شدہ ریویوز' : 'verified reviews'}
              </span>
              {(starFilter !== 'all' || reviewSearch.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setStarFilter('all');
                    setReviewSearch('');
                    setVisibleLimit(12);
                  }}
                  className="font-bold text-brand hover:underline cursor-pointer"
                >
                  {isUrdu ? 'فلٹر صاف کریں' : 'Clear filters'}
                </button>
              )}
            </div>

            {/* Reviews Grid */}
            {visibleReviews.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#FDE4C8]/75 border border-[#E6B894] text-center space-y-2">
                <p className="text-sm font-bold text-[#231109]">
                  {isUrdu ? 'اس تلاش سے کوئی ریویو نہیں ملا' : 'No reviews match that filter'}
                </p>
                <p className="text-xs text-[#5C3D2E]">
                  {isUrdu ? 'دوسرا لفظ یا تمام اسٹارز منتخب کریں۔' : 'Try clearing the search query or selecting All Stars.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleReviews.map((rev) => {
                  const initials = rev.authorName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const voted = Boolean(helpfulVotes[rev.id]);
                  const helpfulTotal = (rev.helpfulCount ?? 0) + (voted ? 1 : 0);
                  const isLiveSubmitted = rev.id.startsWith('rev-');

                  return (
                    <article
                      key={rev.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-3 ${
                        isLiveSubmitted
                          ? 'bg-brand-soft border-brand'
                          : 'bg-[#FDE4C8]/65 hover:bg-[#FDE4C8] border-[#E6B894]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-[#240F07] text-amber-300 border border-amber-300/30 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                              {initials || 'CU'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs sm:text-sm font-extrabold text-[#231109] truncate">
                                  {rev.authorName}
                                </span>
                                {rev.verified !== false && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-brand shrink-0" />
                                )}
                              </div>
                              <div className="text-[11px] text-[#5C3D2E] truncate">
                                {rev.city ? `${rev.city} · ` : ''}
                                {isLiveSubmitted ? (isUrdu ? 'تازہ شامل کردہ' : 'Just Submitted') : (isUrdu ? 'تصدیق شدہ خریدار' : 'Verified Buyer')}
                              </div>
                            </div>
                          </div>

                          <span className="font-mono text-[10px] text-[#5C3D2E] shrink-0 tabular-nums">
                            {rev.createdAt}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((starNum) => (
                              <Star
                                key={starNum}
                                className={`w-3.5 h-3.5 ${
                                  starNum <= rev.rating
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-[#E6B894] fill-[#FFF3E6]'
                                }`}
                              />
                            ))}
                            <span className="ml-1 font-mono text-[11px] font-bold text-[#231109] tabular-nums">
                              {rev.rating}.0
                            </span>
                          </div>
                          {rev.title && (
                            <h3 className="font-display text-sm font-bold text-[#231109] leading-snug">
                              {rev.title}
                            </h3>
                          )}
                        </div>

                        {rev.comment && (
                          <p className="text-xs text-[#5C3D2E] leading-relaxed">{rev.comment}</p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-[#E6B894]/70 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#5C3D2E] truncate">
                          {rev.skinType || (isUrdu ? 'تمام اقسام' : 'All Skin & Hair Types')}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleHelpful(rev.id)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                            voted
                              ? 'bg-brand text-white border-brand'
                              : 'bg-[#FFF3E6] hover:border-brand text-[#5C3D2E] border-[#E6B894]'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>{isUrdu ? 'مفید' : 'Helpful'} ({helpfulTotal})</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Incremental Load More Reviews Control */}
            {visibleReviews.length < totalMatching && (
              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 12)}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl border border-[#E6B894] bg-[#FDE4C8] hover:border-brand hover:bg-brand-soft text-[#231109] font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer tabular-nums"
                >
                  <span>
                    {isUrdu
                      ? `مزید ریویوز دیکھیں (${(totalMatching - visibleReviews.length).toLocaleString()} باقی)`
                      : `Load More Reviews (${(totalMatching - visibleReviews.length).toLocaleString()} more)`}
                  </span>
                  <ChevronDown className="w-4 h-4 text-brand" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 4. RELATED BOTANICAL FORMULATIONS */}
        {relatedProducts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E6B894]">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#231109]">
                {isUrdu ? 'ملتی جلتی مصنوعات' : 'Related Botanical Products'}
              </h2>
              <button
                type="button"
                onClick={onBackToProducts}
                className="text-xs font-bold text-brand hover:underline cursor-pointer"
              >
                {isUrdu ? 'تمام دیکھیں →' : 'View Full Catalog →'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((relSoap) => {
                const matchedCart = cartItems.find((i) => i.soap.id === relSoap.id);
                return (
                  <SoapCard
                    key={relSoap.id}
                    soap={relSoap}
                    langMode={langMode || 'en'}
                    onSelect={(s) => onSelectProduct(s)}
                    onAddToCart={(s) => (onAddToCart ? onAddToCart(s, 1) : onOrderNow(s, 1))}
                    onOrderNow={(s) => onOrderNow(s, 1)}
                    isInCart={Boolean(matchedCart)}
                    cartQty={matchedCart?.quantity || 0}
                    onToggleCompare={onToggleCompare}
                    isCompared={comparedSoapIds.includes(relSoap.id)}
                  />
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
