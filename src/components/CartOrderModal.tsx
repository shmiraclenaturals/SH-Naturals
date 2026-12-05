import React, { useState, useEffect, useRef } from 'react';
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
  Banknote,
  History,
  Clock,
} from 'lucide-react';
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';
import { placeOrderInFirestore } from '../utils/firebaseStore';
import { CustomerOrder, loadLocalGuestOrders } from '../utils/guestOrders';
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

interface SubmittedReceiptItem {
  productId: string;
  nameEnglish: string;
  nameUrdu: string;
  pricePkr: number;
  quantity: number;
  imageUrl: string;
}

interface SubmittedReceipt {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  customerAddress: string;
  customerEmail: string;
  specialInstructions: string;
  paymentMethod: 'COD' | 'WhatsApp';
  status: CustomerOrder['status'];
  totalAmountPkr: number;
  items: SubmittedReceiptItem[];
  createdAtMs: number;
}

const CUSTOMER_HISTORY_KEY = 'sh_customer_order_history_v1';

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

const loadCustomerHistory = (): SubmittedReceipt[] => {
  const byOrderNo = new Map<string, SubmittedReceipt>();

  try {
    const raw = localStorage.getItem(CUSTOMER_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          if (row && typeof row.orderNumber === 'string') {
            byOrderNo.set(row.orderNumber, row as SubmittedReceipt);
          }
        }
      }
    }
  } catch {
    // ignore malformed storage
  }

  for (const guest of loadLocalGuestOrders()) {
    if (!guest?.orderNumber || byOrderNo.has(guest.orderNumber)) continue;
    byOrderNo.set(guest.orderNumber, {
      orderId: guest.id,
      orderNumber: guest.orderNumber,
      customerName: guest.customerName,
      customerPhone: guest.customerPhone,
      customerCity: guest.customerCity || '',
      customerAddress: guest.customerAddress,
      customerEmail: guest.customerEmail || '',
      specialInstructions: guest.specialInstructions || '',
      paymentMethod: guest.paymentMethod === 'WhatsApp' ? 'WhatsApp' : 'COD',
      status: guest.status || 'pending',
      totalAmountPkr: Number(guest.totalAmountPkr) || 0,
      items: Array.isArray(guest.items) ? guest.items : [],
      createdAtMs: Number(guest.createdAtMs) || Date.now(),
    });
  }

  return Array.from(byOrderNo.values())
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 30);
};

const saveCustomerHistoryEntry = (entry: SubmittedReceipt): SubmittedReceipt[] => {
  const merged = [
    entry,
    ...loadCustomerHistory().filter((r) => r.orderNumber !== entry.orderNumber),
  ].slice(0, 30);
  try {
    localStorage.setItem(CUSTOMER_HISTORY_KEY, JSON.stringify(merged));
  } catch {
    // ignore quota limits
  }
  return merged;
};

const STATUS_BADGE_MAP: Record<CustomerOrder['status'], { en: string; ur: string; cls: string }> = {
  pending: {
    en: 'Pending Confirmation',
    ur: 'تصدیق کے انتظار میں',
    cls: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  confirmed: {
    en: 'Confirmed',
    ur: 'تصدیق شدہ',
    cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  dispatched: {
    en: 'Dispatched (COD)',
    ur: 'پارسل روانہ',
    cls: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  delivered: {
    en: 'Delivered',
    ur: 'موصول ہو گیا',
    cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  cancelled: {
    en: 'Cancelled',
    ur: 'منسوخ',
    cls: 'bg-rose-100 text-rose-900 border-rose-300',
  },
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
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'WhatsApp'>('COD');
  const [activeTab, setActiveTab] = useState<'checkout' | 'history'>('checkout');

  const [validationError, setValidationError] = useState('');
  const [copied, setCopied] = useState(false);
  const [orderSent, setOrderSent] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<SubmittedReceipt | null>(null);
  const [orderHistory, setOrderHistory] = useState<SubmittedReceipt[]>(() => loadCustomerHistory());
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lastAutoFilledUidRef = useRef<string | null>(null);

  // Auto-fill customer name from Google account at most once per signed-in user
  useEffect(() => {
    const uid = currentUser?.uid || null;
    if (!uid) {
      lastAutoFilledUidRef.current = null;
      return;
    }
    if (lastAutoFilledUidRef.current !== uid) {
      lastAutoFilledUidRef.current = uid;
      if (currentUser?.displayName && !customerName.trim()) {
        setCustomerName(currentUser.displayName);
      }
    }
  }, [currentUser?.uid, currentUser?.displayName, customerName]);

  // Reset transient checkout state cleanly when modal opens or closes
  useEffect(() => {
    if (!isOpen) {
      setOrderSent(false);
      setSubmittedReceipt(null);
      setValidationError('');
      setCopied(false);
      setActiveTab('checkout');
    } else {
      setOrderHistory(loadCustomerHistory());
      if (cartItems.length > 0 && orderSent) {
        setOrderSent(false);
        setSubmittedReceipt(null);
      }
    }
  }, [isOpen]);

  // Persist customer delivery info for returning visits
  useEffect(() => {
    safeSetCust('sh_cust_name', customerName);
  }, [customerName]);

  useEffect(() => {
    safeSetCust('sh_cust_phone', customerPhone);
  }, [customerPhone]);

  useEffect(() => {
    safeSetCust('sh_cust_city', customerCity);
  }, [customerCity]);

  useEffect(() => {
    safeSetCust('sh_cust_address', customerAddress);
  }, [customerAddress]);

  if (!isOpen) return null;

  const isUrdu = langMode === 'ur';
  const totalAmount = cartItems.reduce((sum, item) => sum + item.soap.pricePkr * item.quantity, 0);
  const totalUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const primaryLine = whatsappLines[0];

  const formatReceiptMessage = (source: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    customerCity: string;
    customerAddress: string;
    customerEmail: string;
    specialInstructions: string;
    paymentMethod: 'COD' | 'WhatsApp';
    totalAmountPkr: number;
    items: Array<{ nameEnglish: string; nameUrdu: string; pricePkr: number; quantity: number }>;
  }) => {
    const payLabelUrdu =
      source.paymentMethod === 'WhatsApp'
        ? 'کیش آن ڈیلیوری (واٹس ایپ کنفرمیشن)'
        : 'کیش آن ڈیلیوری (Cash On Delivery)';
    const payLabelEn =
      source.paymentMethod === 'WhatsApp'
        ? 'Cash On Delivery (WhatsApp Confirmation)'
        : 'Cash On Delivery (COD All Across Pakistan)';

    if (isUrdu) {
      let msg = `*🌿 صوفی نیچرل آرگینک سوپس اور SH Miracle - نیا آرڈر*\n`;
      msg += `*آرڈر نمبر:* #${source.orderNumber}\n`;
      msg += `----------------------------------\n`;
      msg += `📋 *کسٹمر کی معلومات:*\n`;
      msg += `👤 *پورا نام:* ${source.customerName || 'نام درج نہیں'}\n`;
      msg += `📱 *موبائل / واٹس ایپ:* ${source.customerPhone || 'فون درج نہیں'}\n`;
      if (source.customerEmail) msg += `📧 *گوگل ای میل:* ${source.customerEmail}\n`;
      if (source.customerCity) msg += `🏙️ *شہر:* ${source.customerCity}\n`;
      if (source.customerAddress) msg += `📍 *مکمل پتہ:* ${source.customerAddress}\n`;
      if (source.specialInstructions) msg += `📝 *نوٹ:* ${source.specialInstructions}\n`;
      msg += `----------------------------------\n`;
      msg += `🛍️ *آرڈر کردہ پروڈکٹس:*\n`;
      source.items.forEach((item, index) => {
        msg += `${index + 1}. ${item.nameUrdu} (${item.nameEnglish})\n    تعداد: ${item.quantity} | قیمت: Rs. ${item.pricePkr} x ${item.quantity} = Rs. ${item.pricePkr * item.quantity}\n`;
      });
      msg += `----------------------------------\n`;
      msg += `💰 *کل رقم (Total Bill): Rs. ${source.totalAmountPkr}*\n`;
      msg += `🚚 *طریقہ ادائیگی: ${payLabelUrdu}*\n`;
      msg += `----------------------------------\n`;
      msg += `براہ کرم میرے آرڈر کی تصدیق فرما کر جلد روانہ فرمائیں۔ شکریہ!`;
      return msg;
    }

    let msg = `*🌿 Sufi Natural Organic Soaps & SH Miracle - New Order*\n`;
    msg += `*Order Reference:* #${source.orderNumber}\n`;
    msg += `----------------------------------\n`;
    msg += `📋 *Customer Details:*\n`;
    msg += `👤 *Customer Name:* ${source.customerName || 'Not specified'}\n`;
    msg += `📱 *Phone / WhatsApp:* ${source.customerPhone || 'Not specified'}\n`;
    if (source.customerEmail) msg += `📧 *Google Email:* ${source.customerEmail}\n`;
    if (source.customerCity) msg += `🏙️ *City:* ${source.customerCity}\n`;
    if (source.customerAddress) msg += `📍 *Complete Address:* ${source.customerAddress}\n`;
    if (source.specialInstructions) msg += `📝 *Note:* ${source.specialInstructions}\n`;
    msg += `----------------------------------\n`;
    msg += `🛍️ *Ordered Products:*\n`;
    source.items.forEach((item, index) => {
      msg += `${index + 1}. ${item.nameEnglish} (${item.nameUrdu})\n    Qty: ${item.quantity} | Price: Rs. ${item.pricePkr} x ${item.quantity} = Rs. ${item.pricePkr * item.quantity}\n`;
    });
    msg += `----------------------------------\n`;
    msg += `💰 *Total Payable on Delivery: Rs. ${source.totalAmountPkr}*\n`;
    msg += `🚚 *Payment Method: ${payLabelEn}*\n`;
    msg += `----------------------------------\n`;
    msg += `Please confirm and dispatch my order. Thank you!`;
    return msg;
  };

  const getActiveMessagePayload = (receiptOverride?: SubmittedReceipt) => {
    if (receiptOverride) {
      return formatReceiptMessage(receiptOverride);
    }
    if (orderSent && submittedReceipt) {
      return formatReceiptMessage(submittedReceipt);
    }
    return formatReceiptMessage({
      orderNumber: 'DRAFT',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerCity: customerCity.trim(),
      customerAddress: customerAddress.trim(),
      customerEmail: currentUser?.email || '',
      specialInstructions: specialInstructions.trim(),
      paymentMethod,
      totalAmountPkr: totalAmount,
      items: cartItems.map(({ soap, quantity }) => ({
        nameEnglish: soap.nameEnglish,
        nameUrdu: soap.nameUrdu,
        pricePkr: soap.pricePkr,
        quantity,
      })),
    });
  };

  const openExternalWhatsApp = (targetPhone: string, messageText: string) => {
    const waUrl = buildWhatsAppUrl(targetPhone || primaryLine.raw, messageText);
    try {
      const link = document.createElement('a');
      link.href = waUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // ignore iframe link suppression; direct clickable anchor links remain available
    }
  };

  const handleCopySummary = async (receiptOverride?: SubmittedReceipt) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(getActiveMessagePayload(receiptOverride));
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
      if (user?.uid) {
        lastAutoFilledUidRef.current = user.uid;
      }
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

  const submitCustomerOrder = async (methodOverride?: 'COD' | 'WhatsApp') => {
    const chosenMethod = methodOverride || paymentMethod;

    if (cartItems.length === 0) {
      setValidationError(
        isUrdu
          ? 'آپ کی ٹوکری خالی ہے۔ آرڈر کرنے کے لیے پروڈکٹس شامل کریں۔'
          : 'Your cart is empty. Please add at least one product.'
      );
      return;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      setValidationError(
        isUrdu
          ? 'براہ کرم اپنا پورا نام درج فرمائیں'
          : 'Please enter your full name.'
      );
      return;
    }

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setValidationError(
        isUrdu
          ? 'براہ کرم درست 10 سے 15 ہندسوں کا موبائل یا واٹس ایپ نمبر درج فرمائیں (مثال: 03001234567)'
          : 'Please enter a valid 10–15 digit mobile or WhatsApp number (e.g. 03001234567).'
      );
      return;
    }

    if (!customerCity.trim() || customerCity.trim().length < 2) {
      setValidationError(
        isUrdu
          ? 'براہ کرم کیش آن ڈیلیوری کے لیے اپنے شہر کا نام درج فرمائیں'
          : 'Please enter your City / Town for Cash on Delivery dispatch.'
      );
      return;
    }

    if (!customerAddress.trim() || customerAddress.trim().length < 5) {
      setValidationError(
        isUrdu
          ? 'براہ کرم مکمل پتہ (مکان نمبر، گلی، محلہ) درج فرمائیں تاکہ پارسل باآسانی پہنچ سکے'
          : 'Please enter your complete delivery address (house, street, area) for parcel delivery.'
      );
      return;
    }

    setValidationError('');
    setIsSubmitting(true);
    const oNum = `SH-${Math.floor(100000 + Math.random() * 900000)}`;

    const snapshotItems: SubmittedReceiptItem[] = cartItems.map(({ soap, quantity }) => ({
      productId: String(soap.slug || soap.id),
      nameEnglish: soap.nameEnglish,
      nameUrdu: soap.nameUrdu,
      pricePkr: soap.pricePkr,
      quantity,
      imageUrl: getValidProductImageUrl(soap.imageUrl, soap.category, soap.slug || soap.id),
    }));

    const fullAddress = `${customerAddress.trim()}, ${customerCity.trim()}`;

    try {
      const orderId = await placeOrderInFirestore({
        orderNumber: oNum,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCity: customerCity.trim(),
        customerAddress: fullAddress,
        specialInstructions: specialInstructions.trim(),
        paymentMethod: chosenMethod,
        totalAmountPkr: totalAmount,
        items: snapshotItems,
      });

      const receipt: SubmittedReceipt = {
        orderId,
        orderNumber: oNum,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCity: customerCity.trim(),
        customerAddress: fullAddress,
        customerEmail: currentUser?.email || '',
        specialInstructions: specialInstructions.trim(),
        paymentMethod: chosenMethod,
        status: 'pending',
        totalAmountPkr: totalAmount,
        items: snapshotItems,
        createdAtMs: Date.now(),
      };

      const nextHistory = saveCustomerHistoryEntry(receipt);
      setOrderHistory(nextHistory);
      setSubmittedReceipt(receipt);
      setOrderSent(true);

      // Build WhatsApp message from snapshot BEFORE clearing cart
      if (chosenMethod === 'WhatsApp') {
        openExternalWhatsApp(primaryLine.raw, formatReceiptMessage(receipt));
      }

      // Immediately clear cart so closing modal via top X never leaves ordered items behind
      onClearCart();
      setSpecialInstructions('');

      import('canvas-confetti')
        .then((mod) => {
          const runConfetti = mod.default;
          runConfetti({
            particleCount: 95,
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

  const handleCloseModal = () => {
    setOrderSent(false);
    setSubmittedReceipt(null);
    setValidationError('');
    setCopied(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-[#1C0D06]/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={handleCloseModal}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-2xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-[#E6B894] p-5 sm:p-7 relative text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#FDE4C8] hover:bg-[#E6B894] text-[#231109] flex items-center justify-center transition-all border border-[#E6B894] cursor-pointer"
          title="بند کریں (Close)"
          aria-label="Close checkout"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pb-4 border-b border-[#E6B894] mb-5 pr-12 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center shadow-sm shrink-0">
                <ShoppingBag className="w-6 h-6 text-orange-100" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold font-display text-[#231109]">
                    {isUrdu ? 'کارٹ اور کیش آن ڈیلیوری چیک آؤٹ' : 'Cart & Cash on Delivery Checkout'}
                  </h2>
                </div>
                <p className="text-xs text-[#5C3D2E] font-urdu mt-0.5">
                  {isUrdu
                    ? 'پارسل وصول کرتے وقت ادائیگی کریں (پاکستان بھر میں 2–3 دن میں ڈیلیوری)'
                    : 'Pay cash when your parcel arrives — nationwide COD delivery in 2–3 business days.'}
                </p>
              </div>
            </div>

            {activeTab === 'checkout' && cartItems.length > 0 && !orderSent && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs text-rose-700 hover:text-rose-900 flex items-center gap-1 font-bold font-urdu cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'خالی کریں' : 'Clear Cart'}</span>
              </button>
            )}
          </div>

          {/* Segmented Checkout / Order History Switcher */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('checkout')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                activeTab === 'checkout'
                  ? 'bg-[#240F07] text-white border-[#240F07]'
                  : 'bg-[#FFFDF8] text-[#5C3D2E] border-[#E6B894] hover:text-[#231109]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isUrdu ? `چیک آؤٹ (${totalUnits})` : `Checkout (${totalUnits})`}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#240F07] text-white border-[#240F07]'
                  : 'bg-[#FFFDF8] text-[#5C3D2E] border-[#E6B894] hover:text-[#231109]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>
                {isUrdu
                  ? `آرڈر ہسٹری (${orderHistory.length})`
                  : `Recent Orders (${orderHistory.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* RECENT ORDERS HISTORY VIEW */}
        {activeTab === 'history' ? (
          <div className="space-y-3">
            {orderHistory.length === 0 ? (
              <div className="text-center py-10 bg-[#FDE4C8]/60 rounded-2xl border border-[#E6B894] px-4 space-y-2.5">
                <Clock className="w-10 h-10 text-brand/70 mx-auto" />
                <p className="text-sm font-bold text-[#231109] font-urdu">
                  {isUrdu ? 'ابھی تک کوئی آرڈر ہسٹری موجود نہیں ہے' : 'No Recent COD Orders Yet'}
                </p>
                <p className="text-xs text-[#5C3D2E] font-urdu">
                  {isUrdu
                    ? 'جب آپ اپنا پہلا کیش آن ڈیلیوری آرڈر بک کریں گے تو اس کی رسید اور اسٹیٹس یہاں نظر آئے گا۔'
                    : 'Your placed Cash on Delivery and WhatsApp orders will appear here for quick reference.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('checkout')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-brand bg-brand-hover text-white text-xs font-bold cursor-pointer"
                >
                  {isUrdu ? 'کارٹ پر واپس جائیں' : 'Back to Cart'}
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {orderHistory.map((ord) => {
                  const st = STATUS_BADGE_MAP[ord.status] || STATUS_BADGE_MAP.pending;
                  return (
                    <div
                      key={ord.orderNumber}
                      className="bg-[#FFFDF8] border border-[#E6B894] rounded-2xl p-4 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6B894]/70 pb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-brand bg-brand-soft px-2.5 py-1 rounded-lg">
                            #{ord.orderNumber}
                          </span>
                          <span className="text-[11px] font-bold text-[#5C3D2E] bg-[#FDE4C8] px-2 py-0.5 rounded-md">
                            {ord.paymentMethod === 'WhatsApp' ? 'COD + WhatsApp' : 'Cash on Delivery'}
                          </span>
                        </div>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${st.cls}`}>
                          {isUrdu ? st.ur : st.en}
                        </span>
                      </div>

                      <div className="text-xs text-[#5C3D2E] space-y-0.5">
                        <p className="font-bold text-[#231109]">
                          {ord.customerName} · <span className="font-mono">{ord.customerPhone}</span>
                        </p>
                        <p className="truncate">{ord.customerAddress}</p>
                      </div>

                      <div className="text-xs text-[#231109] bg-[#FDE4C8]/60 rounded-xl p-2.5 space-y-1">
                        {ord.items.map((it, idx) => (
                          <div key={`${ord.orderNumber}-${idx}`} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              {it.quantity}× {isUrdu ? it.nameUrdu : it.nameEnglish}
                            </span>
                            <span className="font-mono font-bold shrink-0 tabular-nums">
                              Rs. {(it.pricePkr * it.quantity).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-sm font-extrabold font-mono text-brand tabular-nums">
                          {isUrdu ? 'کل بل:' : 'Total:'} Rs. {ord.totalAmountPkr.toLocaleString()}
                        </span>

                        <button
                          type="button"
                          onClick={() => openExternalWhatsApp(primaryLine.raw, formatReceiptMessage(ord))}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-brand bg-brand-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{isUrdu ? 'واٹس ایپ پر بھیجیں' : 'Share Receipt on WhatsApp'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : orderSent && submittedReceipt ? (
          /* SUCCESS ORDER CONFIRMATION SCREEN */
          <div className="py-4 space-y-5 animate-in zoom-in duration-200">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-brand-soft text-brand rounded-2xl flex items-center justify-center mx-auto border border-[#E6B894] shadow-inner">
                <CheckCircle2 className="w-9 h-9 text-brand" />
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                <span className="text-xs font-mono font-extrabold text-brand bg-brand-soft px-3 py-1 rounded-lg border border-[#E6B894] tabular-nums">
                  {isUrdu
                    ? `آرڈر نمبر: #${submittedReceipt.orderNumber}`
                    : `Order #${submittedReceipt.orderNumber}`}
                </span>
                <span className="text-xs font-bold text-white bg-[#240F07] px-3 py-1 rounded-lg">
                  {submittedReceipt.paymentMethod === 'WhatsApp'
                    ? 'COD + WhatsApp Confirmation'
                    : 'Cash on Delivery (COD)'}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold font-display text-[#231109] pt-1 font-urdu">
                {isUrdu
                  ? 'مبارک ہو! آپ کا آرڈر کامیابی سے بک ہو گیا ہے'
                  : 'Order Confirmed! Thank You for Choosing SH Miracle'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C3D2E] max-w-md mx-auto font-urdu">
                {isUrdu
                  ? `جناب ${submittedReceipt.customerName} صاحب! آپ کا آرڈر ہمارے ڈیش بورڈ میں محفوظ ہو گیا ہے۔ پارسل کیش آن ڈیلیوری پر 2 سے 3 کاروباری دن میں روانہ کر دیا جائے گا۔`
                  : `Dear ${submittedReceipt.customerName}, your Cash on Delivery order is confirmed. Expect delivery within 2–3 business days across Pakistan.`}
              </p>
            </div>

            {/* Receipt Snapshot Card */}
            <div className="bg-[#FFFDF8] border border-[#E6B894] rounded-2xl p-4 space-y-3 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C3D2E] border-b border-[#E6B894]/70 pb-2">
                <span>
                  <strong className="text-[#231109]">{submittedReceipt.customerName}</strong> ·{' '}
                  <span className="font-mono">{submittedReceipt.customerPhone}</span>
                </span>
                <span className="font-mono font-bold text-brand">
                  Rs. {submittedReceipt.totalAmountPkr.toLocaleString()} COD
                </span>
              </div>
              <p className="text-xs text-[#5C3D2E]">
                <MapPin className="w-3.5 h-3.5 text-brand inline mr-1" />
                {submittedReceipt.customerAddress}
              </p>
              <div className="bg-[#FDE4C8]/65 rounded-xl p-2.5 space-y-1 text-xs">
                {submittedReceipt.items.map((it, idx) => (
                  <div key={`${submittedReceipt.orderNumber}-${idx}`} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-[#231109]">
                      {it.quantity}× {isUrdu ? it.nameUrdu : it.nameEnglish}
                    </span>
                    <span className="font-mono font-bold text-[#231109] tabular-nums shrink-0">
                      Rs. {(it.pricePkr * it.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {whatsappLines.map((line) => (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => openExternalWhatsApp(line.raw, getActiveMessagePayload(submittedReceipt))}
                  className={`w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors ${
                    line.id === 'primary'
                      ? 'bg-brand bg-brand-hover text-white'
                      : 'bg-[#FDE4C8] hover:bg-brand-soft text-[#231109] border border-[#E6B894]'
                  }`}
                >
                  <MessageCircle
                    className={`w-4 h-4 shrink-0 ${line.id === 'primary' ? 'text-orange-100' : 'text-brand'}`}
                  />
                  <span className="tabular-nums">
                    {isUrdu ? `واٹس ایپ رسید: ${line.display}` : `WhatsApp: ${line.display}`}
                  </span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => handleCopySummary(submittedReceipt)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFFDF8] hover:bg-[#FDE4C8] border border-[#E6B894] text-[#231109] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-brand" /> : <Copy className="w-4 h-4 text-brand" />}
                <span>{copied ? (isUrdu ? 'کاپی ہو گیا!' : 'Copied Receipt') : isUrdu ? 'رسید کاپی کریں' : 'Copy Receipt'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFFDF8] hover:bg-[#FDE4C8] border border-[#E6B894] text-[#231109] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <History className="w-4 h-4 text-brand" />
                <span>{isUrdu ? 'آرڈر ہسٹری' : 'View Order History'}</span>
              </button>

              <button
                type="button"
                onClick={handleCloseModal}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#240F07] hover:bg-[#9A3412] text-white font-bold text-xs cursor-pointer"
              >
                {isUrdu ? 'مزید شاپنگ کریں' : 'Continue Shopping'}
              </button>
            </div>
          </div>
        ) : cartItems.length === 0 ? (
          /* EMPTY CART SCREEN */
          <div className="text-center py-10 text-[#5C3D2E] space-y-3.5">
            <ShoppingBag className="w-12 h-12 text-[#C2410C]/70 mx-auto" />
            <p className="font-urdu text-sm font-medium text-[#231109]">
              {isUrdu
                ? 'آپ کی ٹوکری خالی ہے۔ کسی بھی پروڈکٹ پر کلک کر کے آرڈر شروع کریں۔'
                : 'Your cart is currently empty. Add herbal soaps to checkout with Cash on Delivery.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleCloseModal}
                className="min-h-[44px] px-5 py-2.5 bg-brand bg-brand-hover text-white font-bold rounded-xl text-xs font-urdu cursor-pointer"
              >
                {isUrdu ? 'مصنوعات دیکھیں' : 'Browse Products'}
              </button>
              {orderHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="min-h-[44px] px-4 py-2.5 bg-[#FFFDF8] hover:bg-[#FDE4C8] border border-[#E6B894] text-[#231109] font-bold rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-4 h-4 text-brand" />
                  <span>
                    {isUrdu
                      ? `پچھلے آرڈرز (${orderHistory.length})`
                      : `Recent Orders (${orderHistory.length})`}
                  </span>
                </button>
              )}
            </div>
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
                        {isUrdu ? 'بغیر سائن ان آرڈر کھلا ہے' : 'Guest COD Enabled'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C3D2E] mt-0.5 leading-snug">
                      {isUrdu
                        ? 'سائن ان کے بغیر بھی نیچے فارم بھر کر کیش آن ڈیلیوری آرڈر کر سکتے ہیں، یا تیزی سے تفصیلات بھرنے کے لیے گوگل سے سائن ان کریں۔'
                        : 'No login required — place your Cash on Delivery order directly below, or sign in with Google.'}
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
              <div className="bg-brand-soft border border-[#E6B894] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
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

            {/* ORDERED ITEMS LIST */}
            <div className="space-y-2">
              <div
                className={`flex items-center justify-between text-xs font-bold text-[#231109] ${
                  isUrdu ? 'font-urdu' : 'font-sans'
                }`}
              >
                <span>
                  {isUrdu
                    ? `کارٹ میں موجود پروڈکٹس (${cartItems.length} آئٹمز · ${totalUnits} عدد):`
                    : `Your Cart (${cartItems.length} items · ${totalUnits} units):`}
                </span>
                <span className="text-[11px] text-[#5C3D2E] font-mono">
                  {isUrdu ? 'تعداد کم یا زیادہ کریں' : 'Adjust Quantity'}
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
                            Rs. {(soap.pricePkr * quantity).toLocaleString()}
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

            {/* CUSTOMER DETAILS FORM */}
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
                      ? 'ہوم ڈیلیوری کی معلومات (Customer Delivery Details):'
                      : 'Delivery Information:'}
                  </span>
                </h3>
                <span
                  className={`text-[11px] text-brand font-bold ${
                    isUrdu ? 'font-urdu' : 'font-sans'
                  }`}
                >
                  {isUrdu ? 'کیش آن ڈیلیوری کے لیے ضروری' : 'Required for COD'}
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
                    {isUrdu ? 'شہر کا نام: *' : 'City / Town: *'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder={isUrdu ? 'لاہور، کراچی، اسلام آباد' : 'e.g. Lahore, Karachi, Islamabad'}
                      value={customerCity}
                      onChange={(e) => {
                        setCustomerCity(e.target.value);
                        if (validationError) setValidationError('');
                      }}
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

            {/* PAYMENT METHOD SELECTOR */}
            <div className="space-y-2">
              <span className={`text-xs font-bold text-[#231109] block ${isUrdu ? 'font-urdu' : 'font-sans'}`}>
                {isUrdu ? 'طریقہ ادائیگی منتخب کریں:' : 'Select Payment Method:'}
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    paymentMethod === 'COD'
                      ? 'bg-[#FFFDF8] border-brand ring-2 ring-brand/25 shadow-xs'
                      : 'bg-[#FDE4C8]/60 border-[#E6B894] hover:bg-[#FDE4C8]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      paymentMethod === 'COD'
                        ? 'bg-brand text-white'
                        : 'bg-[#FFFDF8] text-brand border border-[#E6B894]'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-[#231109]">
                        {isUrdu ? 'کیش آن ڈیلیوری (COD)' : 'Cash on Delivery (COD)'}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-soft text-brand">
                        {isUrdu ? 'آسان ترین' : 'Recommended'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C3D2E] mt-0.5 leading-snug">
                      {isUrdu
                        ? 'پارسل گھر پہنچنے پر رقم نقد ادا کریں (بغیر پیشگی ادائیگی)'
                        : 'Pay cash at your doorstep when parcel arrives.'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('WhatsApp')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    paymentMethod === 'WhatsApp'
                      ? 'bg-[#FFFDF8] border-brand ring-2 ring-brand/25 shadow-xs'
                      : 'bg-[#FDE4C8]/60 border-[#E6B894] hover:bg-[#FDE4C8]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      paymentMethod === 'WhatsApp'
                        ? 'bg-brand text-white'
                        : 'bg-[#FFFDF8] text-brand border border-[#E6B894]'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-extrabold text-[#231109] block">
                      {isUrdu ? 'واٹس ایپ + کیش آن ڈیلیوری' : 'WhatsApp Direct + COD'}
                    </span>
                    <p className="text-[11px] text-[#5C3D2E] mt-0.5 leading-snug">
                      {isUrdu
                        ? 'آرڈر محفوظ کریں اور فوراً واٹس ایپ پر تصدیق بھیجیں'
                        : 'Save COD order & open WhatsApp confirmation directly.'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* OBSIDIAN ITEMIZED COD BILL SUMMARY */}
            <div className="bg-[#2A1208] bg-obsidian-glow text-white p-4 rounded-2xl border border-[#4A2312] space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-orange-100/85">
                <span>{isUrdu ? `آئٹمز کی قیمت (${totalUnits} عدد):` : `Items Subtotal (${totalUnits} units):`}</span>
                <span className="font-mono font-bold tabular-nums">Rs. {totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-orange-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isUrdu ? 'ڈیلیوری وقت (پاکستان بھر میں):' : 'Delivery Dispatch:'}</span>
                </span>
                <span className="font-medium text-amber-200">
                  {isUrdu ? '2–3 کاروباری دن (COD)' : '2–3 Working Days (COD)'}
                </span>
              </div>
              <div className="border-t border-white/15 pt-2.5 flex items-center justify-between gap-3">
                <div>
                  <span
                    className={`text-xs text-amber-300 block font-bold ${
                      isUrdu ? 'font-urdu' : 'font-sans'
                    }`}
                  >
                    {isUrdu ? 'پارسل وصول کرتے وقت کل ادائیگی:' : 'Total Payable on Delivery (COD):'}
                  </span>
                  <span className="text-[11px] text-orange-100/75">
                    {paymentMethod === 'WhatsApp'
                      ? isUrdu
                        ? 'واٹس ایپ تصدیق کے ساتھ کیش آن ڈیلیوری'
                        : 'Confirmed on WhatsApp · Cash on Delivery'
                      : isUrdu
                      ? 'بغیر کسی پیشگی فیس کے نقد ادائیگی'
                      : 'Zero advance payment · Pay courier in cash'}
                  </span>
                </div>
                <span className="text-2xl font-extrabold font-mono tabular-nums text-white shrink-0">
                  Rs. {totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* PRIMARY SMART SUBMIT ACTION */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitCustomerOrder(paymentMethod)}
                className="w-full min-h-[50px] py-3 px-5 rounded-2xl bg-brand bg-brand-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 cursor-pointer"
              >
                {paymentMethod === 'WhatsApp' ? (
                  <Send className="w-4 h-4 text-orange-100" />
                ) : (
                  <Banknote className="w-4 h-4 text-orange-100" />
                )}
                <span className={isUrdu ? 'font-urdu' : 'font-sans'}>
                  {isSubmitting
                    ? isUrdu
                      ? 'آرڈر محفوظ ہو رہا ہے...'
                      : 'Placing Order...'
                    : paymentMethod === 'WhatsApp'
                    ? isUrdu
                      ? `آرڈر بک کر کے واٹس ایپ پر بھیجیں · Rs. ${totalAmount.toLocaleString()}`
                      : `Place Order & Confirm on WhatsApp · Rs. ${totalAmount.toLocaleString()}`
                    : isUrdu
                    ? `کیش آن ڈیلیوری آرڈر بک کریں · Rs. ${totalAmount.toLocaleString()}`
                    : `Place Cash on Delivery Order · Rs. ${totalAmount.toLocaleString()}`}
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C3D2E] px-1 pt-0.5">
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

                <div className="flex items-center gap-3">
                  {paymentMethod === 'COD' && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => submitCustomerOrder('WhatsApp')}
                      className="text-[#231109] hover:text-brand font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'یا واٹس ایپ آرڈر' : 'Confirm via WhatsApp'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopySummary()}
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
                          : 'Copied!'
                        : isUrdu
                        ? 'آرڈر تفصیل کاپی کریں'
                        : 'Copy Order Text'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

