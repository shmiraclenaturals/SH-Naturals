import React, { useState, useRef, useEffect } from 'react';
import {
  Bot, Send, X, Sparkles, Languages, ExternalLink,
  MessageCircle, Zap, ShieldCheck, CheckCircle2, User, MapPin, Phone, ShoppingBag,
} from 'lucide-react';
import { SoapVariant } from '../data/soaps';
import { MiracleProduct } from '../data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import {
  PRIMARY_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';
import { getApiUrl } from '../utils/apiBase';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  time: string;
  extractedOrder?: {
    customerName?: string;
    name?: string;
    phone?: string;
    address?: string;
    items?: string[];
    totalPkr?: number;
    totalEstimatedPkr?: number;
  };
}

interface AiAgentWidgetProps {
  soaps: SoapVariant[];
  miracleProducts: MiracleProduct[];
  langMode?: 'ur' | 'en' | 'bi';
  shopNumber: string;
  shopEmail?: string;
  siteConfig?: SiteConfig;
  onUpdateShopNumber?: (num: string) => void;
  onAddToCart?: (item: any) => void;
  initialOpen?: boolean;
}

export const AiAgentWidget: React.FC<AiAgentWidgetProps> = ({
  soaps = [],
  miracleProducts = [],
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  shopEmail = 'sufinatural1@gmail.com',
  siteConfig = DEFAULT_SITE_CONFIG,
  onUpdateShopNumber,
  langMode = 'en',
  initialOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [activeTab, setActiveTab] = useState<'chat' | 'whatsapp' | 'setup'>('chat');
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showPromptBanner, setShowPromptBanner] = useState(!initialOpen);

  const isUrdu = langMode === 'ur';
  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const formattedPhone = whatsappLines[0].intl;
  const numbersSummary = whatsappLines.map((l) => l.display).join(' / ');

  // Customer order fields collected during conversation
  const [orderDetails, setOrderDetails] = useState({
    name: '',
    phone: '',
    address: '',
    items: '',
  });

  const initialGreeting = isUrdu
    ? 'السلام علیکم ورحمتہ اللہ وبرکاتہ! خوش آمدید۔ میں اس ویب سائٹ کا ماہر AI اسسٹنٹ ہوں۔\n\nآپ مجھ سے ہماری ویب سائٹ، تمام صابن، شیمپو، ہیئر آئل، قیمتوں، اجزاء، ڈیلیوری، ریٹرن پالیسی یا کسی بھی سروس کے بارے میں مکمل اور مستند معلومات پوچھ سکتے ہیں یا براہ راست واٹس ایپ آرڈر بک کروا سکتے ہیں!'
    : 'Hello and welcome! I am the expert AI assistant for this website.\n\nAsk me anything about our site, our handcrafted soaps & SH Miracle products, ingredients, pricing, skin recommendations, Cash on Delivery, or services—I am here to provide complete and accurate answers!';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'agent',
      text: initialGreeting,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isTyping]);

  // Quick Prompt Options
  const quickPrompts = isUrdu
    ? [
        'چہرے کے کیل مہاسوں اور دانوں کے لیے کون سا صابن بہتر ہے؟',
        'Coffee Rice soap & Aloe Vera price check',
        'AOA! Hair fall ke liye SH Miracle shampoo & oil mangwana hai',
        'خشک جلد کے لیے بکری کا دودھ صابن آرڈر کرنا ہے',
      ]
    : [
        'Which soap is best for acne and pimples?',
        'Price of Coffee & Rice and Goat Milk soap',
        'I want to order SH Miracle Shampoo & Hair Oil',
        'Best soap for dry and sensitive skin?',
      ];

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInputMessage('');
    setIsTyping(true);

    try {
      const catalogContext = [
        ...soaps.map((s) => ({
          nameEnglish: s.nameEnglish,
          nameUrdu: s.nameUrdu,
          category: s.category,
          pricePkr: s.pricePkr,
          inStock: s.inStock,
          rating: s.rating,
          benefit: s.fullBenefitEnglish || s.shortBenefitEnglish,
          ingredients: s.keyIngredientsEnglish,
          howToUse: s.howToUseEnglish,
        })),
        ...miracleProducts
          .filter((m) => !soaps.some((s) => s.slug === m.id))
          .map((m) => ({
            nameEnglish: m.nameEnglish,
            nameUrdu: m.nameUrdu,
            category: m.category,
            pricePkr: m.pricePkr,
            inStock: m.inStock,
            rating: m.rating,
            benefit: m.descriptionEnglish,
            ingredients: m.keyIngredientsEnglish,
            howToUse: 'Apply daily as directed.',
          })),
      ];

      // Call backend AI Agent proxy route (supports optional VITE_API_BASE_URL for split deployments)
      const response = await fetch(getApiUrl('/api/agent/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ sender: m.sender, text: m.text })),
          shopNumber,
          shopEmail,
          userLanguage: isUrdu ? 'ur' : 'en',
          catalogContext,
          siteContext: {
            storeName: siteConfig.storeName,
            deliveryTimeText: siteConfig.deliveryTimeText,
            returnPolicyText: siteConfig.returnPolicyText,
            aboutDescription: siteConfig.aboutDescriptionEn,
            footerAddress: siteConfig.footerAddress,
            faqs: siteConfig.faqs,
          },
        }),
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const rawText = await response.text();
      const trimmed = rawText.trim();
      const looksLikeHtml =
        contentType.includes('text/html') ||
        trimmed.startsWith('<!doctype') ||
        trimmed.startsWith('<html') ||
        trimmed.startsWith('<');

      let data: any = {};
      if (trimmed && !looksLikeHtml) {
        try {
          data = JSON.parse(trimmed);
        } catch {
          data = {};
        }
      }

      if (!response.ok || looksLikeHtml || !data?.reply) {
        // Match up to 2 relevant in-stock products from the customer's question without faking an AI response
        const qTokens = textToSend
          .toLowerCase()
          .split(/[^a-z0-9\u0600-\u06FF]+/)
          .filter((t) => t.length >= 3);
        const matchedItems = soaps
          .filter((s) => s.inStock !== false)
          .map((s) => {
            const hay = `${s.nameEnglish} ${s.nameUrdu} ${s.category} ${s.shortBenefitEnglish} ${s.fullBenefitEnglish}`.toLowerCase();
            const score = qTokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
            return { item: s, score };
          })
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 2)
          .map((x) => x.item);

        const suggestionsLine =
          matchedItems.length > 0
            ? isUrdu
              ? `\n\nمتعلقہ مصنوعات:\n${matchedItems
                  .map((m) => `• ${m.nameUrdu} (${m.nameEnglish}) — Rs. ${m.pricePkr}`)
                  .join('\n')}`
              : `\n\nPopular catalog matches for your question:\n${matchedItems
                  .map((m) => `• ${m.nameEnglish} (${m.nameUrdu}) — Rs. ${m.pricePkr}`)
                  .join('\n')}`
            : '';

        let errMessage = '';
        if (
          response.status === 404 ||
          looksLikeHtml ||
          response.status === 503 ||
          response.status === 403 ||
          response.status === 401 ||
          Boolean(data?.requiresBillingOrKey)
        ) {
          errMessage = isUrdu
            ? `لائیو AI چیٹ اس وقت عارضی طور پر دستیاب نہیں ہے۔ آپ اوپر موجود "فوری آرڈر" (Order Form) ٹیب کے ذریعے آرڈر بک کر سکتے ہیں یا واٹس ایپ (${numbersSummary}) پر براہ راست ہربل مشورہ اور کیش آن ڈیلیوری آرڈر حاصل کر سکتے ہیں۔${suggestionsLine}`
            : `Live AI assistant is temporarily offline right now. You can book directly using the Order Form tab above or message us on WhatsApp (${numbersSummary}) for immediate herbal skincare advice and Cash on Delivery orders.${suggestionsLine}`;
        } else if (response.status === 429) {
          errMessage = isUrdu
            ? `اس وقت مصروفیت کی وجہ سے AI جواب میں تاخیر ہو رہی ہے۔ براہ کرم چند سیکنڈ بعد دوبارہ کوشش کریں یا واٹس ایپ (${numbersSummary}) پر رابطہ کریں۔${suggestionsLine}`
            : `Our herbal assistant is currently busy. Please try again in a few moments or message us directly on WhatsApp (${numbersSummary}).${suggestionsLine}`;
        } else {
          errMessage =
            isUrdu
              ? `اس وقت AI جواب موصول نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں یا واٹس ایپ (${numbersSummary}) پر رابطہ کریں۔${suggestionsLine}`
              : `Unable to reach the assistant right now. Please try again shortly or reach us on WhatsApp (${numbersSummary}).${suggestionsLine}`;
        }

        const statusMsg: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'agent',
          text: errMessage,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, statusMsg]);
        return;
      }

      // Check if response contains extracted order JSON block
      let rawReply = data.reply || '';
      let extractedData: any = null;
      const jsonMatch = rawReply.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        try {
          extractedData = JSON.parse(jsonMatch[1]);
          rawReply = rawReply.replace(/```json\s*([\s\S]*?)\s*```/, '').trim();
          const extractedName = extractedData.customerName || extractedData.name;
          const extractedItems = Array.isArray(extractedData.items)
            ? extractedData.items.join(', ')
            : typeof extractedData.items === 'string'
            ? extractedData.items
            : '';
          setOrderDetails((prev) => ({
            name: extractedName ? String(extractedName) : prev.name,
            phone: extractedData.phone ? String(extractedData.phone) : prev.phone,
            address: extractedData.address ? String(extractedData.address) : prev.address,
            items: extractedItems || prev.items,
          }));
        } catch {
          // Ignore malformed JSON extraction block
        }
      }

      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: rawReply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        extractedOrder: extractedData,
      };
      setMessages((prev) => [...prev, agentMsg]);
    } catch {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: isUrdu
          ? `اس وقت AI اسسٹنٹ سے رابطہ نہیں ہو سکا۔ براہ کرم تھوڑی دیر بعد کوشش کریں یا واٹس ایپ (${numbersSummary}) پر رابطہ کریں۔`
          : `Unable to connect to the AI assistant right now. Please try again shortly or reach us on WhatsApp (${numbersSummary}).`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  // Build clean WhatsApp message link for any official store line
  const generateWhatsAppLink = (customText?: string, targetPhone?: string) => {
    let msg = customText;
    if (!msg) {
      msg = `*🌿 Sufi Natural & SH Miracle - WhatsApp Order*\n----------------------------------\n`;
      if (orderDetails.name) msg += `👤 Customer Name: ${orderDetails.name}\n`;
      if (orderDetails.phone) msg += `📱 Phone Number: ${orderDetails.phone}\n`;
      if (orderDetails.address) msg += `📍 Address & City: ${orderDetails.address}\n`;
      if (orderDetails.items) msg += `🛍️ Items Requested: ${orderDetails.items}\n`;
      msg += `----------------------------------\nPayment Method: Cash On Delivery`;
    }
    return buildWhatsAppUrl(targetPhone || whatsappLines[0].raw, msg);
  };

  return (
    <>
      {/* Floating Widget Trigger Button (Positioned cleanly above Mobile Bottom Dock) */}
      <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 flex flex-col items-end gap-2">

        {/* Welcome Proactive Tooltip */}
        {showPromptBanner && !isOpen && (
          <div className="bg-[#2A1208] bg-obsidian-glow text-white p-3.5 rounded-2xl shadow-xl border border-[#4A2312] text-xs max-w-[260px] flex items-start gap-2.5 relative">
            <Bot className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-orange-300">
                {isUrdu ? '24/7 AI کنسلٹنٹ دستیاب ہے!' : '24/7 Herbal Skin Consultant'}
              </p>
              <p className="text-[11px] text-orange-100/80 leading-snug mt-0.5">
                {isUrdu
                  ? 'جلد یا بالوں کے مسائل پوچھیں یا واٹس ایپ پر فوری آرڈر بک کروائیں'
                  : 'Ask skin or hair questions or prepare your WhatsApp order.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPromptBanner(false)}
              className="text-orange-200/70 hover:text-white p-1 cursor-pointer"
              aria-label="Dismiss tip"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main Floating Button */}
        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            setShowPromptBanner(false);
          }}
          className="relative group bg-[#2A1208] hover:bg-[#9A3412] text-white min-h-[48px] px-3.5 sm:px-4 py-3 rounded-2xl shadow-xl border border-amber-300/45 hover:border-amber-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          aria-label={isUrdu ? 'AI کنسلٹنٹ کھولیں' : 'Open Herbal AI Consultant'}
        >
          <Bot className="w-5 h-5 text-amber-300" />
          <span className="hidden sm:inline font-bold text-xs sm:text-sm">
            {isUrdu ? 'AI کنسلٹنٹ' : 'AI Consultant'}
          </span>
        </button>
      </div>

      {/* AI Agent Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center p-0 sm:p-4 bg-[#1C0D06]/70 backdrop-blur-xs">
          <div className="bg-[#FFF3E6] w-full sm:w-[460px] h-[86vh] sm:h-[640px] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E6B894] flex flex-col overflow-hidden">

            {/* Obsidian Modal Header */}
            <div className="bg-[#240F07] bg-obsidian-glow text-white p-4 border-b border-[#4A2312] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center">
                  <Bot className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm sm:text-base text-white">
                    {isUrdu ? 'SH Miracle کنسلٹنٹ' : 'SH Miracle Herbal Consultant'}
                  </h3>
                  <p className="text-[11px] text-orange-200/80">
                    {isUrdu ? '24/7 جلد و بالوں کا مشورہ اور واٹس ایپ آرڈر' : '24/7 Skin, Haircare & WhatsApp Assistant'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close consultant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-Header Tabs */}
            <div className="bg-[#FDE4C8] p-2 border-b border-[#E6B894] grid grid-cols-3 gap-1.5 shrink-0 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`min-h-[40px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-brand text-white shadow-2xs'
                    : 'text-[#5C3D2E] hover:bg-[#F0D6C4]/70'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'AI بات چیت' : 'AI Chat'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('whatsapp')}
                className={`min-h-[40px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'whatsapp'
                    ? 'bg-brand text-white shadow-2xs'
                    : 'text-[#5C3D2E] hover:bg-[#F0D6C4]/70'
                }`}
              >
                <MessageCircle className={`w-3.5 h-3.5 ${activeTab === 'whatsapp' ? 'text-white' : 'text-brand'}`} />
                <span>{isUrdu ? 'فوری آرڈر' : 'Order Form'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('setup')}
                className={`min-h-[40px] py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'setup'
                    ? 'bg-brand text-white shadow-2xs'
                    : 'text-[#5C3D2E] hover:bg-[#F0D6C4]/70'
                }`}
              >
                <Zap className={`w-3.5 h-3.5 ${activeTab === 'setup' ? 'text-white' : 'text-brand'}`} />
                <span>{isUrdu ? 'واٹس ایپ' : 'Contact'}</span>
              </button>
            </div>

            {/* TAB 1: AI Chat & Instant Support */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#FCEAD7]/60">
                <div className="flex-1 p-4 overflow-y-auto space-y-3">
                  <div className="bg-[#FDE4C8] border border-[#E6B894] rounded-xl p-2 text-center text-[11px] text-[#5C3D2E] flex items-center justify-center gap-1.5">
                    <Languages className="w-4 h-4 text-brand shrink-0" />
                    <span>
                      {isUrdu
                        ? 'آپ اردو، انگلش یا رومن اردو میں سوال پوچھ سکتے ہیں۔'
                        : 'Ask in English, Urdu, or Roman Urdu.'}
                    </span>
                  </div>

                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-brand text-white rounded-br-none shadow-xs'
                            : 'bg-[#FFF3E6] text-[#231109] rounded-bl-none border border-[#E6B894] shadow-2xs'
                        }`}
                      >
                        {msg.sender === 'agent' && (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-brand mb-1 pb-1 border-b border-[#E6B894]/60">
                            <Sparkles className="w-3 h-3 text-brand" />
                            <span>{isUrdu ? 'SH Miracle کنسلٹنٹ' : 'SH Miracle Consultant'}</span>
                          </div>
                        )}
                        <p className="whitespace-pre-line">{msg.text}</p>

                        {msg.extractedOrder && (msg.extractedOrder.customerName || msg.extractedOrder.name) && (
                          <div className="mt-3 bg-[#FDE4C8] p-2.5 rounded-xl border border-[#E6B894] text-xs text-[#231109] space-y-1">
                            <p className="font-bold flex items-center gap-1 text-brand">
                              <CheckCircle2 className="w-4 h-4 text-brand" />
                              <span>{isUrdu ? 'آرڈر تفصیلات تیار ہیں:' : 'Order Summary Ready:'}</span>
                            </p>
                            <p>Name: {msg.extractedOrder.customerName || msg.extractedOrder.name}</p>
                            {msg.extractedOrder.phone && <p>Phone: {msg.extractedOrder.phone}</p>}
                            {msg.extractedOrder.address && <p>Address: {msg.extractedOrder.address}</p>}
                            {Array.isArray(msg.extractedOrder.items) && msg.extractedOrder.items.length > 0 && (
                              <p>Items: {msg.extractedOrder.items.join(', ')}</p>
                            )}
                            {(msg.extractedOrder.totalEstimatedPkr || msg.extractedOrder.totalPkr) && (
                              <p className="font-bold text-brand">
                                Est. Total: Rs. {msg.extractedOrder.totalEstimatedPkr || msg.extractedOrder.totalPkr}
                              </p>
                            )}
                            <div className="mt-2 grid grid-cols-1 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveTab('whatsapp')}
                                className="w-full py-2 px-3 bg-[#240F07] hover:bg-[#4A1D0D] text-white text-center font-bold rounded-lg text-xs cursor-pointer"
                              >
                                {isUrdu ? 'آرڈر فارم میں دیکھیں / تبدیل کریں' : 'Open in Order Form'}
                              </button>
                              {whatsappLines.map((line) => (
                                <a
                                  key={line.id}
                                  href={generateWhatsAppLink(undefined, line.raw)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block w-full py-2 px-3 bg-brand bg-brand-hover text-white text-center font-extrabold rounded-lg text-xs"
                                >
                                  {isUrdu
                                    ? `واٹس ایپ پر بھیجیں (${line.display})`
                                    : `Confirm on WhatsApp (${line.display})`}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        <span className={`block text-[9px] text-right mt-1 font-mono ${msg.sender === 'user' ? 'text-orange-100' : 'text-[#6E4735]'}`}>
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="flex items-center gap-2 text-[#5C3D2E] text-xs bg-[#FFF3E6] p-3 rounded-2xl border border-[#E6B894] max-w-[160px]">
                      <Bot className="w-4 h-4 text-brand animate-spin" />
                      <span>{isUrdu ? 'جواب تیار ہو رہا ہے...' : 'Thinking...'}</span>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Quick Prompts */}
                <div className="p-2 bg-[#FDE4C8] border-t border-[#E6B894] overflow-x-auto flex gap-1.5 text-xs no-scrollbar shrink-0">
                  {quickPrompts.map((qp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(qp)}
                      className="whitespace-nowrap min-h-[34px] px-3 py-1 rounded-lg bg-[#FFF3E6] hover:border-brand text-[#231109] border border-[#E6B894] text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      {qp}
                    </button>
                  ))}
                </div>

                {/* Input Bar */}
                <div className="p-3 bg-[#FFF3E6] border-t border-[#E6B894] flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={isUrdu ? 'اپنا سوال لکھیں...' : 'Ask about soaps, skin, or ordering...'}
                    className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand text-xs sm:text-sm text-[#231109] placeholder:text-[#6E4735] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    disabled={!inputMessage.trim() || isTyping}
                    className="w-[44px] h-[44px] rounded-xl bg-brand bg-brand-hover text-white disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: WhatsApp Direct Order Form */}
            {activeTab === 'whatsapp' && (
              <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#FCEAD7]/60 text-xs sm:text-sm text-[#231109]">
                <div className="bg-[#240F07] bg-obsidian-glow text-white p-4 rounded-2xl border border-[#4A2312]">
                  <div className="flex items-center gap-2 text-base font-bold text-amber-300">
                    <MessageCircle className="w-5 h-5 text-orange-300" />
                    <span>{isUrdu ? 'براہ راست واٹس ایپ آرڈر فارم' : 'Direct WhatsApp Order'}</span>
                  </div>
                  <p className="text-xs text-orange-100/80 mt-1">
                    {isUrdu
                      ? `فارم پر کریں، آپ کا آرڈر براہ راست ہمارے واٹس ایپ نمبرز (${numbersSummary}) پر کھل جائے گا۔`
                      : `Fill your delivery details and send to WhatsApp (${numbersSummary}).`}
                  </p>
                </div>

                <div className="space-y-3 bg-[#FFF3E6] p-4 rounded-2xl border border-[#E6B894]">
                  <div>
                    <label className="block font-bold text-[#231109] mb-1 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'آپ کا نام:' : 'Full Name:'}</span>
                    </label>
                    <input
                      type="text"
                      value={orderDetails.name}
                      onChange={(e) => setOrderDetails({ ...orderDetails, name: e.target.value })}
                      placeholder="e.g. Ayesha Khan"
                      className="w-full min-h-[42px] p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#231109] mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'فون نمبر:' : 'Phone / WhatsApp Number:'}</span>
                    </label>
                    <input
                      type="text"
                      value={orderDetails.phone}
                      onChange={(e) => setOrderDetails({ ...orderDetails, phone: e.target.value })}
                      placeholder="03001234567"
                      className="w-full min-h-[42px] p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand text-xs font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#231109] mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'مکمل پتہ اور شہر:' : 'Delivery Address & City:'}</span>
                    </label>
                    <input
                      type="text"
                      value={orderDetails.address}
                      onChange={(e) => setOrderDetails({ ...orderDetails, address: e.target.value })}
                      placeholder="House #, Street, Area, City"
                      className="w-full min-h-[42px] p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#231109] mb-1 flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5 text-brand" />
                      <span>{isUrdu ? 'مطلوبہ پراڈکٹس اور تعداد:' : 'Selected Products & Quantities:'}</span>
                    </label>
                    <textarea
                      rows={3}
                      value={orderDetails.items}
                      onChange={(e) => setOrderDetails({ ...orderDetails, items: e.target.value })}
                      placeholder="e.g. 2x Coffee & Rice Soap, 1x SH Miracle Shampoo"
                      className="w-full p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {whatsappLines.map((line) => (
                    <a
                      key={line.id}
                      href={generateWhatsAppLink(undefined, line.raw)}
                      target="_blank"
                      rel="noreferrer"
                      className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-extrabold flex items-center justify-center gap-2 transition-colors text-xs sm:text-sm ${
                        line.id === 'primary'
                          ? 'bg-brand bg-brand-hover text-white'
                          : 'bg-[#FFF3E6] hover:bg-brand-soft text-[#231109] border border-[#E6B894]'
                      }`}
                    >
                      <MessageCircle className={`w-4 h-4 shrink-0 ${line.id === 'primary' ? 'text-orange-100' : 'text-brand'}`} />
                      <span className="tabular-nums">
                        {isUrdu
                          ? `واٹس ایپ پر بھیجیں: ${line.display}`
                          : `Send via WhatsApp: ${line.display}`}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: WhatsApp Contact Info */}
            {activeTab === 'setup' && (
              <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#FCEAD7]/60 text-xs sm:text-sm text-[#231109]">
                <div className="bg-[#240F07] bg-obsidian-glow text-white p-4 rounded-2xl border border-[#4A2312]">
                  <h4 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-orange-300" />
                    <span>{isUrdu ? 'دکان کے آفیشل واٹس ایپ نمبرز' : 'Official Store WhatsApp Helplines'}</span>
                  </h4>
                  <p className="text-xs text-orange-100/80 mt-1">
                    {isUrdu
                      ? 'تمام کسٹمرز کے آرڈرز اور استفسارات ان آفیشل نمبرز پر موصول ہوتے ہیں۔'
                      : 'Both official customer care lines are active 24/7 for orders and inquiries.'}
                  </p>
                </div>

                <div className="bg-[#FFF3E6] p-4 rounded-2xl border border-[#E6B894] space-y-3">
                  <p className="font-bold text-[#231109] text-xs">
                    {isUrdu ? 'براہ راست رابطہ کریں:' : 'Direct Click-to-Chat Helplines:'}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {whatsappLines.map((line) => (
                      <a
                        key={line.id}
                        href={buildWhatsAppUrl(line.raw)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FDE4C8]/80 hover:bg-brand-soft border border-[#E6B894] hover:border-brand transition-colors"
                      >
                        <div>
                          <span className="block text-[11px] font-semibold text-[#5C3D2E]">
                            {isUrdu ? line.labelUr : line.labelEn}
                          </span>
                          <span className="font-mono font-bold text-sm text-[#231109] tabular-nums">
                            {line.display}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                          <MessageCircle className="w-4 h-4 text-brand" />
                          <span className="font-mono">+{line.intl}</span>
                        </span>
                      </a>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#E6B894]/70 space-y-1.5">
                    <label className="block text-xs font-bold text-[#231109]">
                      {isUrdu ? 'بنیادی واٹس ایپ نمبر تبدیل کریں:' : 'Primary Business Number:'}
                    </label>
                    <input
                      type="text"
                      value={shopNumber}
                      onChange={(e) => onUpdateShopNumber && onUpdateShopNumber(e.target.value)}
                      placeholder={PRIMARY_WHATSAPP_NUMBER}
                      className="w-full min-h-[42px] p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:border-brand font-mono text-sm outline-none"
                    />
                    <p className="text-[11px] text-[#5C3D2E]">
                      Primary format: <strong className="font-mono text-brand">+{formattedPhone}</strong>
                    </p>
                  </div>
                </div>

                <div className="bg-[#FFF3E6] p-4 rounded-2xl border border-[#E6B894] space-y-2.5">
                  <p className="font-bold text-[#231109] text-xs">
                    {isUrdu ? 'ہمارے آفیشل سوشل میڈیا اکاؤنٹس:' : 'Official Social Media Accounts:'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {getSocialProfiles(siteConfig).map((profile) => (
                      <a
                        key={profile.id}
                        href={profile.href}
                        target="_blank"
                        rel="noreferrer"
                        className={`min-h-[40px] px-2 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${profile.btnClass}`}
                      >
                        <SocialPlatformIcon platform={profile.id} className="w-3.5 h-3.5 shrink-0" />
                        <span>{isUrdu ? profile.labelUr : profile.labelEn}</span>
                      </a>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FFF3E6] p-4 rounded-2xl border border-[#E6B894] space-y-2">
                  <h5 className="font-bold text-[#231109] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand" />
                    <span>{isUrdu ? 'اسسٹنٹ کی خصوصیات:' : 'Consultant Features:'}</span>
                  </h5>
                  <ul className="space-y-1.5 text-xs text-[#5C3D2E] list-disc list-inside">
                    <li>Replies in English, Urdu, and Roman Urdu</li>
                    <li>Tailored soap and hair care routines for your skin type</li>
                    <li>Instant WhatsApp order preparation</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
