import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { SoapVariant } from '../data/soaps';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Send,
  Copy,
  Check,
  MapPin,
  Phone,
  User,
  MessageCircle,
  Building2,
  ShieldCheck,
  Truck,
  AlertCircle,
  CheckCircle2,
  LogIn,
} from 'lucide-react';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';
import { placeOrderInFirestore } from '../utils/firebaseStore';
import {
  PRIMARY_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
} from '../utils/whatsapp';

export interface CartItem {
  soap: SoapVariant;
  quantity: number;
}

interface CartOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (soapId: number, qty: number) => void;
  onRemoveItem: (soapId: number) => void;
  onClearCart: () => void;
  shopNumber?: string;
  langMode?: 'ur' | 'en' | 'bi';
  currentUser: FirebaseUser | null;
  onGoogleSignIn: () => Promise<FirebaseUser | null>;
}

const safeGetCust = (key: string): string => {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const safeSetCust = (key: string, val: string): void => {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage limits
  }
};

export const CartOrderModal: React.FC<CartOrderModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  langMode = 'en',
  currentUser,
  onGoogleSignIn,
}) => {
  const [customerName, setCustomerName] = useState(() => safeGetCust('sh_cust_name'));
  const [customerPhone, setCustomerPhone] = useState(() => safeGetCust('sh_cust_phone'));
  const [customerCity, setCustomerCity] = useState(() => safeGetCust('sh_cust_city'));
  const [customerAddress, setCustomerAddress] = useState(() => safeGetCust('sh_cust_address'));
  const [specialInstructions, setSpecialInstructions] = useState('');

  const [validationError, setValidationError] = useState('');
  const [copied, setCopied] = useState(false);
  const [orderSent, setOrderSent] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-fill customer name from Google account when signed in
  useEffect(() => {
    if (currentUser?.displayName && !customerName.trim()) {
      setCustomerName(currentUser.displayName);
    }
  }, [currentUser, customerName]);

  // Persist customer info for returning visits
  useEffect(() => {
    if (customerName) safeSetCust('sh_cust_name', customerName);
  }, [customerName]);

  useEffect(() => {
    if (customerPhone) safeSetCust('sh_cust_phone', customerPhone);
  }, [customerPhone]);

  useEffect(() => {
    if (customerCity) safeSetCust('sh_cust_city', customerCity);
  }, [customerCity]);

  useEffect(() => {
    if (customerAddress) safeSetCust('sh_cust_address', customerAddress);
  }, [customerAddress]);

  if (!isOpen) return null;

  const isUrdu = langMode === 'ur';
  const totalAmount = cartItems.reduce((sum, item) => sum + item.soap.pricePkr * item.quantity, 0);

  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const primaryLine = whatsappLines[0];

  const generateMessageText = (forcedOrderNo?: string) => {
    const oNum = forcedOrderNo || orderNumber || `SH-${Math.floor(100000 + Math.random() * 900000)}`;

    if (isUrdu) {
      let msg = `*🌿 صوفی نیچرل آرگینک سوپس اور SH Miracle - نیا آرڈر*\n`;
      msg += `*آرڈر نمبر:* #${oNum}\n`;
      msg += `----------------------------------\n`;
      msg += `📋 *کسٹمر کی معلومات (Customer Details):*\n`;
      msg += `👤 *پورا نام:* ${customerName.trim() || 'نام درج نہیں'}\n`;
      msg += `📱 *موبائل / واٹس ایپ:* ${customerPhone.trim() || 'فون درج نہیں'}\n`;
      if (currentUser?.email) msg += `📧 *گوگل ای میل:* ${currentUser.email}\n`;
      if (customerCity) msg += `🏙️ *شہر:* ${customerCity.trim()}\n`;
      if (customerAddress) msg += `📍 *مکمل پتہ:* ${customerAddress.trim()}\n`;
      if (specialInstructions) msg += `📝 *نوٹ:* ${specialInstructions.trim()}\n`;
      msg += `----------------------------------\n`;
      msg += `🛍️ *آرڈر کردہ پروڈکٹس:*\n`;
      cartItems.forEach((item, index) => {
        msg += `${index + 1}. ${item.soap.nameUrdu} (${item.soap.nameEnglish})\n    تعداد: ${item.quantity} | قیمت: Rs. ${item.soap.pricePkr} x ${item.quantity} = Rs. ${item.soap.pricePkr * item.quantity}\n`;
      });
      msg += `----------------------------------\n`;
      msg += `💰 *کل رقم (Total Bill): Rs. ${totalAmount}*\n`;
      msg += `🚚 *طریقہ ادائیگی: کیش آن ڈیلیوری (Cash On Delivery)*\n`;
      msg += `----------------------------------\n`;
      msg += `براہ کرم میرے آرڈر کی تصدیق فرما کر جلد روانہ فرمائیں۔ شکریہ!`;
      return msg;
    }

    let msg = `*🌿 Sufi Natural Organic Soaps & SH Miracle - New Order*\n`;
    msg += `*Order Reference:* #${oNum}\n`;
    msg += `----------------------------------\n`;
    msg += `📋 *Customer Details:*\n`;
    msg += `👤 *Customer Name:* ${customerName.trim() || 'Not specified'}\n`;
    msg += `📱 *Phone / WhatsApp:* ${customerPhone.trim() || 'Not specified'}\n`;
    if (currentUser?.email) msg += `📧 *Google Email:* ${currentUser.email}\n`;
    if (customerCity) msg += `🏙️ *City:* ${customerCity.trim()}\n`;
    if (customerAddress) msg += `📍 *Complete Address:* ${customerAddress.trim()}\n`;
    if (specialInstructions) msg += `📝 *Note:* ${specialInstructions.trim()}\n`;
    msg += `----------------------------------\n`;
    msg += `🛍️ *Ordered Products:*\n`;
    cartItems.forEach((item, index) => {
      msg += `${index + 1}. ${item.soap.nameEnglish} (${item.soap.nameUrdu})\n    Qty: ${item.quantity} | Price: Rs. ${item.soap.pricePkr} x ${item.quantity} = Rs. ${item.soap.pricePkr * item.quantity}\n`;
    });
    msg += `----------------------------------\n`;
    msg += `💰 *Total Amount: Rs. ${totalAmount}*\n`;
    msg += `🚚 *Payment: Cash On Delivery (COD All Across Pakistan)*\n`;
    msg += `----------------------------------\n`;
    msg += `Please confirm and dispatch my order. Thank you!`;
    return msg;
  };

  const handleCopySummary = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(generateMessageText());
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleCustomerGoogleLogin = async () => {
    setValidationError('');
    setIsSigningIn(true);
    try {
      const user = await onGoogleSignIn();
      if (user?.displayName && !customerName.trim()) {
        setCustomerName(user.displayName);
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setValidationError(
          isUrdu
            ? 'گوگل لاگ ان مکمل نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔'
            : 'Google Sign-In could not be completed. Please try again.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const submitCustomerOrder = async (method: 'COD' | 'WhatsApp') => {
    if (!customerName.trim()) {
      setValidationError(
        isUrdu
          ? 'براہ کرم اپنا پورا نام درج فرمائیں (Please enter your name)'
          : 'Please enter your full name.'
      );
      return;
    }
    if (!customerPhone.trim() || customerPhone.trim().length < 7) {
      setValidationError(
        isUrdu
          ? 'براہ کرم اپنا درست موبائل یا واٹس ایپ نمبر درج فرمائیں'
          : 'Please enter a valid mobile or WhatsApp number.'
      );
      return;
    }
    if (!customerAddress.trim() || customerAddress.trim().length < 3) {
      setValidationError(
        isUrdu
          ? 'براہ کرم اپنا مکمل پتہ اور شہر درج فرمائیں تاکہ پارسل پہنچ سکے'
          : 'Please enter your complete delivery address so we can deliver your parcel.'
      );
      return;
    }

    setValidationError('');
    setIsSubmitting(true);
    const oNum = `SH-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      await placeOrderInFirestore({
        orderNumber: oNum,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCity: customerCity.trim(),
        customerAddress: customerCity.trim()
          ? `${customerAddress.trim()}, ${customerCity.trim()}`
          : customerAddress.trim(),
        specialInstructions: specialInstructions.trim(),
        paymentMethod: method,
        totalAmountPkr: totalAmount,
        items: cartItems.map(({ soap, quantity }) => ({
          productId: String(soap.slug || soap.id),
          nameEnglish: soap.nameEnglish,
          nameUrdu: soap.nameUrdu,
          pricePkr: soap.pricePkr,
          quantity,
          imageUrl: getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id),
        })),
      });

      setOrderNumber(oNum);
      setOrderSent(true);

      if (method === 'WhatsApp') {
        const waUrl = buildWhatsAppUrl(primaryLine.raw, generateMessageText(oNum));
        try {
          const link = document.createElement('a');
          link.href = waUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch {
          // ignore popup block inside iframe; user can also click direct WhatsApp button on receipt
        }
      }

      import('canvas-confetti')
        .then((mod) => {
          const runConfetti = mod.default;
          runConfetti({
            particleCount: 100,
            spread: 75,
            origin: { y: 0.55 },
          });
        })
        .catch(() => {});
    } catch (err: any) {
      setValidationError(
        isUrdu
          ? 'آرڈر محفوظ کرنے میں مسئلہ آیا۔ براہ کرم اپنا انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں یا واٹس ایپ پر آرڈر بھیجیں۔'
          : `Could not submit order: ${err?.message || 'Please check your connection and try again.'}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openReceiptWhatsApp = (targetPhone?: string) => {
    const waUrl = buildWhatsAppUrl(targetPhone || primaryLine.raw, generateMessageText());
    try {
      const link = document.createElement('a');
      link.href = waUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-[#1C0D06]/70 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-2xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-[#E6B894] p-5 sm:p-7 relative text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#FDE4C8] hover:bg-[#E6B894] text-[#231109] flex items-center justify-center transition-all border border-[#E6B894] cursor-pointer"
          title="بند کریں (Close)"
          aria-label="Close checkout"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E6B894] mb-5 pr-12">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center shadow-sm shrink-0">
              <ShoppingBag className="w-6 h-6 text-orange-100" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold font-display text-[#231109]">
                  {isUrdu ? 'کسٹمر ڈیٹیلز اور آرڈر کنفرمیشن' : 'Customer Details & Order Checkout'}
                </h2>
                <span className="text-[11px] font-bold text-brand font-sans">
                  · COD Available
                </span>
              </div>
              <p className="text-xs text-[#5C3D2E] font-urdu mt-0.5">
                {isUrdu
                  ? 'اپنی ڈیلیوری تفصیلات درج کریں اور بغیر سائن ان کے براہ راست آرڈر بک کریں (گوگل سائن ان اختیاری ہے)'
                  : 'Enter your delivery details & book directly via COD or WhatsApp — Google Sign-In is optional.'}
              </p>
            </div>
          </div>
          {cartItems.length > 0 && !orderSent && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs text-rose-700 hover:text-rose-900 flex items-center gap-1 font-medium font-urdu cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'خالی کریں' : 'Clear'}</span>
            </button>
          )}
        </div>

        {orderSent ? (
          /* SUCCESS ORDER CONFIRMATION SCREEN */
          <div className="text-center py-8 space-y-4 animate-in zoom-in duration-200">
            <div className="w-20 h-20 bg-brand-soft text-brand rounded-3xl flex items-center justify-center mx-auto text-4xl shadow-inner border border-brand-soft">
              <CheckCircle2 className="w-10 h-10 text-brand" />
            </div>

            <div className="space-y-1">
              <span className="inline-block text-xs font-mono font-bold text-brand bg-brand-soft px-3 py-1 rounded-lg border border-brand-soft tabular-nums">
                {isUrdu ? `آرڈر نمبر: #${orderNumber}` : `Order #${orderNumber}`}
              </span>
              <h3 className="text-2xl font-bold font-display text-[#231109] pt-2 font-urdu">
                {isUrdu
                  ? 'مبارک ہو! آپ کا آرڈر کامیابی سے موصول ہو گیا ہے'
                  : 'Thank You! Your Order Has Been Placed'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C3D2E] max-w-md mx-auto font-urdu">
                {isUrdu
                  ? `جناب ${customerName} صاحب! آپ کا آرڈر ہمارے ڈیش بورڈ میں محفوظ ہو گیا ہے۔ ہماری ٹیم پارسل کیش آن ڈیلیوری پر 2 سے 3 دن میں روانہ کر دے گی۔`
                  : `Dear ${customerName}! Your order has been saved to our store system. We will dispatch your parcel via Cash On Delivery within 2-3 business days.`}
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 max-w-lg mx-auto">
              {whatsappLines.map((line) => (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => openReceiptWhatsApp(line.raw)}
                  className={`w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors ${
                    line.id === 'primary'
                      ? 'bg-brand bg-brand-hover text-white'
                      : 'bg-[#FDE4C8] hover:bg-brand-soft text-[#231109] border border-[#E6B894]'
                  }`}
                >
                  <MessageCircle className={`w-4 h-4 shrink-0 ${line.id === 'primary' ? 'text-orange-100' : 'text-brand'}`} />
                  <span className="tabular-nums">
                    {isUrdu
                      ? `واٹس ایپ رسید: ${line.display}`
                      : `WhatsApp: ${line.display}`}
                  </span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setOrderSent(false);
                  onClearCart();
                  onClose();
                }}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#240F07] hover:bg-[#9A3412] text-white font-bold text-xs cursor-pointer"
              >
                {isUrdu ? 'مزید شاپنگ کریں' : 'Continue Shopping'}
              </button>
            </div>
          </div>
        ) : cartItems.length === 0 ? (
          /* EMPTY CART SCREEN */
          <div className="text-center py-12 text-[#5C3D2E] space-y-3">
            <ShoppingBag className="w-12 h-12 text-[#C2410C]/60 mx-auto" />
            <p className="font-urdu">
              {isUrdu
                ? 'آپ کی ٹوکری خالی ہے۔ کسی بھی پروڈکٹ پر کلک کر کے آرڈر شروع کریں۔'
                : 'Your cart is currently empty.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 bg-brand bg-brand-hover text-white font-bold rounded-xl text-xs font-urdu cursor-pointer"
            >
              {isUrdu ? 'مصنوعات دیکھیں (Browse Products)' : 'Browse Products'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* VALIDATION ALERT */}
            {validationError && (
              <div className="bg-rose-50 border border-rose-300 text-rose-800 p-3 rounded-2xl text-xs font-bold flex items-center gap-2 font-urdu">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{validationError}</span>
              </div>
            )}

            {/* OPTIONAL GOOGLE SIGN-IN BANNER (NEVER REQUIRED FOR ORDERING) */}
            {!currentUser || !currentUser.emailVerified ? (
              <div className="bg-[#FDE4C8]/80 border border-[#E6B894] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#240F07] text-amber-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-bold text-[#231109]">
                        {isUrdu
                          ? 'گوگل اکاؤنٹ سے سائن ان (اختیاری)'
                          : 'Sign in with Google (Optional)'}
                      </h3>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFF3E6] border border-[#E6B894] text-brand">
                        {isUrdu ? 'بغیر سائن ان آرڈر کھلا ہے' : 'Guest Checkout Enabled'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C3D2E] mt-0.5 leading-snug">
                      {isUrdu
                        ? 'سائن ان کے بغیر بھی نیچے فارم بھر کر آرڈر کر سکتے ہیں، یا تیزی سے تفصیلات بھرنے کے لیے گوگل سے سائن ان کریں۔'
                        : 'No login required — place your order directly below, or sign in with Google to save your details.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={handleCustomerGoogleLogin}
                  className="shrink-0 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FFFDF8] hover:bg-[#FFF3E6] border border-[#E6B894] text-[#231109] font-bold text-xs shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4 text-brand" />
                  <span>
                    {isSigningIn
                      ? isUrdu
                        ? 'سائن ان ہو رہا ہے...'
                        : 'Signing in...'
                      : isUrdu
                      ? 'گوگل سے سائن ان'
                      : 'Sign in with Google'}
                  </span>
                </button>
              </div>
            ) : (
              /* VERIFIED GOOGLE ACCOUNT BADGE */
              <div className="bg-brand-soft border border-brand-soft rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'Customer'}
                      className="w-8 h-8 rounded-full border border-brand/30 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#231109] truncate">
                      {currentUser.displayName || 'Google Customer'}
                    </p>
                    <p className="text-[11px] text-brand truncate font-mono">
                      ✓ {currentUser.email}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-brand text-white shrink-0">
                  {isUrdu ? 'تصدیق شدہ' : 'Verified'}
                </span>
              </div>
            )}

            {/* CUSTOMER DETAILS FORM (Always unlocked for Guest & Signed-in Customers) */}
            <div className="bg-[#FDE4C8]/75 p-4 sm:p-5 rounded-3xl border border-[#E6B894] space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#E6B894] pb-2">
                <h3
                  className={`text-xs sm:text-sm font-bold text-[#231109] flex items-center gap-1.5 ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  <User className="w-4 h-4 text-brand" />
                  <span>
                    {isUrdu
                      ? 'کسٹمر کی معلومات برائے ہوم ڈیلیوری:'
                      : 'Customer Delivery Information:'}
                  </span>
                </h3>
                <span
                  className={`text-[11px] text-brand font-bold ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  {isUrdu ? 'ضروری معلومات' : 'Required for COD'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    className={`text-[11px] font-bold text-[#5C3D2E] block ${
                      isUrdu ? 'font-urdu' : 'font-sans'
                    }`}
                  >
                    {isUrdu ? 'آپ کا پورا نام: *' : 'Full Name: *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder={isUrdu ? 'مثال: علی احمد' : 'e.g. Ali Ahmed'}
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand font-medium text-[#231109]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    className={`text-[11px] font-bold text-[#5C3D2E] block ${
                      isUrdu ? 'font-urdu' : 'font-sans'
                    }`}
                  >
                    {isUrdu ? 'موبائل یا واٹس ایپ نمبر: *' : 'Mobile / WhatsApp Number: *'}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      placeholder="03001234567"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand font-mono font-bold text-[#231109]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    className={`text-[11px] font-bold text-[#5C3D2E] block ${
                      isUrdu ? 'font-urdu' : 'font-sans'
                    }`}
                  >
                    {isUrdu ? 'شہر کا نام:' : 'City / Town: *'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder={isUrdu ? 'لاہور، کراچی، اسلام آباد' : 'e.g. Lahore, Karachi, Islamabad'}
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      className={`w-full min-h-[42px] pl-9 pr-3 py-2 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand font-medium text-[#231109] ${
                        isUrdu ? 'font-urdu' : 'font-sans'
                      }`}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    className={`text-[11px] font-bold text-[#5C3D2E] block ${
                      isUrdu ? 'font-urdu' : 'font-sans'
                    }`}
                  >
                    {isUrdu ? 'مکمل گھر یا دکان کا پتہ: *' : 'Complete Delivery Address: *'}
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder={
                        isUrdu ? 'مکان نمبر، گلی، محلہ' : 'House / Flat no, Street, Sector / Colony'
                      }
                      value={customerAddress}
                      onChange={(e) => {
                        setCustomerAddress(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand font-medium text-[#231109]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <input
                  type="text"
                  placeholder={
                    isUrdu
                      ? 'کوئی خاص ہدایت یا وقت؟ (اختیاری)'
                      : 'Any delivery instructions? (Optional)'
                  }
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className={`w-full min-h-[40px] px-3 py-1.5 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand text-[#5C3D2E] ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                />
              </div>
            </div>

            {/* ORDERED ITEMS LIST */}
            <div className="space-y-2">
              <div
                className={`flex items-center justify-between text-xs font-bold text-[#231109] ${
                  isUrdu ? 'font-urdu' : 'font-sans'
                }`}
              >
                <span>
                  {isUrdu
                    ? `منتخب کردہ مصنوعات (${cartItems.length} آئٹمز):`
                    : `Ordered Products (${cartItems.length} items):`}
                </span>
                <span className="text-[11px] text-[#5C3D2E] font-mono">
                  {isUrdu ? 'تعداد کم یا زیادہ کریں' : 'Adjust Quantity'}
                </span>
              </div>

              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {cartItems.map(({ soap, quantity }) => (
                  <div
                    key={soap.id}
                    className="bg-[#FDE4C8]/80 rounded-2xl p-2.5 border border-[#E6B894] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#FFFDF8] border border-[#E6B894] flex items-center justify-center shrink-0 overflow-hidden p-1 text-xl">
                        <img
                          src={getValidProductImageUrl(
                            soap.imageUrl,
                            soap.category,
                            soap.slug || soap.id
                          )}
                          alt=""
                          aria-hidden="true"
                          onError={(e) =>
                            handleProductImageError(e, soap.category, soap.slug || soap.id)
                          }
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-md"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-xs sm:text-sm text-[#231109] truncate">
                          {isUrdu ? soap.nameUrdu : soap.nameEnglish}
                        </h3>
                        <span className="text-xs text-[#5C3D2E] font-sans tabular-nums">
                          Rs. {soap.pricePkr} × {quantity} ={' '}
                          <strong className="text-brand">
                            Rs. {soap.pricePkr * quantity}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center bg-[#FFF3E6] rounded-xl border border-[#E6B894] p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(soap.id, quantity - 1)}
                          className="p-1.5 hover:bg-[#FDE4C8] text-[#231109] rounded-lg cursor-pointer"
                          aria-label="Decrease quantity"
                          title="Decrease"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 font-bold text-xs font-mono tabular-nums text-[#231109]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(soap.id, quantity + 1)}
                          className="p-1.5 hover:bg-[#FDE4C8] text-[#231109] rounded-lg cursor-pointer"
                          aria-label="Increase quantity"
                          title="Increase"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(soap.id)}
                        className="p-1.5 text-[#5C3D2E] hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                        aria-label="Remove item"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* OBSIDIAN TOTAL BILL & COD BADGE */}
            <div className="bg-[#2A1208] bg-obsidian-glow text-white p-4 rounded-2xl border border-[#4A2312] flex items-center justify-between gap-3 shadow-sm">
              <div>
                <span
                  className={`text-xs text-amber-300 block ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  {isUrdu ? 'کل بل کی رقم (Cash On Delivery):' : 'Total Payable Bill (COD):'}
                </span>
                <span className="text-2xl font-bold font-mono tabular-nums text-white">
                  Rs. {totalAmount.toLocaleString()}
                </span>
              </div>

              <div className="text-right">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-300 ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isUrdu ? 'کیش آن ڈیلیوری (COD)' : 'Cash On Delivery (COD)'}</span>
                </span>
                <span
                  className={`block text-[10px] text-orange-100/80 mt-0.5 ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  {isUrdu ? 'پارسل موصول ہونے پر رقم ادا کریں' : 'Pay cash upon parcel delivery'}
                </span>
              </div>
            </div>

            {/* FINAL ORDER ACTION BUTTONS */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => submitCustomerOrder('WhatsApp')}
                  className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-brand bg-brand-hover text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-orange-100" />
                  <span className={isUrdu ? 'font-urdu' : 'font-sans'}>
                    {isSubmitting
                      ? isUrdu
                        ? 'آرڈر محفوظ ہو رہا ہے...'
                        : 'Submitting...'
                      : isUrdu
                      ? 'واٹس ایپ پر آرڈر بھیجیں'
                      : 'Confirm Order on WhatsApp'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => submitCustomerOrder('COD')}
                  className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#2A1208] hover:bg-[#9A3412] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-amber-300" />
                  <span className={isUrdu ? 'font-urdu' : 'font-sans'}>
                    {isSubmitting
                      ? isUrdu
                        ? 'بک ہو رہا ہے...'
                        : 'Booking...'
                      : isUrdu
                      ? 'کیش آن ڈیلیوری بک کریں'
                      : 'Book Cash on Delivery Order'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C3D2E] px-1 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>{isUrdu ? 'آفیشل ہیلپ لائن:' : 'WhatsApp Helplines:'}</span>
                  {whatsappLines.map((line, index) => (
                    <React.Fragment key={line.id}>
                      {index > 0 && <span className="text-[#E6C4AE]">•</span>}
                      <a
                        href={buildWhatsAppUrl(line.raw)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-bold text-brand hover:underline tabular-nums"
                      >
                        {line.display}
                      </a>
                    </React.Fragment>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className={`text-brand hover:underline font-bold inline-flex items-center gap-1 cursor-pointer ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-brand" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copied
                      ? isUrdu
                        ? 'آرڈر کاپی ہو گیا!'
                        : 'Order Copied!'
                      : isUrdu
                      ? 'آرڈر تفصیل کاپی کریں'
                      : 'Copy Order Text'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
