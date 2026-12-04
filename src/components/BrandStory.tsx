import React, { useState } from 'react';
import { Play, Pause, Volume2, Leaf, Video } from 'lucide-react';
import { MIRACLE_VOICEOVER_SCRIPT, MiracleProduct, VoiceoverScript } from '../data/shMiracleProducts';
import { LOCKED_SITE_IMAGES, getResponsiveSrcSet, getSmallStudioImageUrl } from '../utils/productImages';

interface BrandStoryProps {
  langMode: 'ur' | 'en' | 'bi';
  onAddToCart: (item: { id: string; nameUrdu: string; nameEnglish: string; pricePkr: number; emoji: string }) => void;
  openCart: () => void;
  miracleProducts?: MiracleProduct[];
  voiceoverScripts?: VoiceoverScript[];
}

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regExp);
  return match && match[1] ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export const BrandStory: React.FC<BrandStoryProps> = ({
  langMode,
  voiceoverScripts,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeScriptIndex, setActiveScriptIndex] = useState<number>(0);

  const scriptsList = voiceoverScripts && voiceoverScripts.length > 0 ? voiceoverScripts : MIRACLE_VOICEOVER_SCRIPT;
  const isUrdu = langMode === 'ur';

  const handleToggleAudio = () => {
    if ('speechSynthesis' in window) {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        const textToSpeak = scriptsList
          .map((s) => (isUrdu ? s.audioUrdu : s.audioEnglish))
          .join(' ');

        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = isUrdu ? 'ur-PK' : 'en-US';
        utterance.rate = 0.95;

        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);

        let currentPart = 0;
        const interval = setInterval(() => {
          currentPart = (currentPart + 1) % scriptsList.length;
          setActiveScriptIndex(currentPart);
          if (currentPart === 0) {
            clearInterval(interval);
          }
        }, 6000);
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <section id="miracle-story" className="below-fold-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">

      {/* 1. SH MIRACLE CRAFT STUDIO (Espresso & Warm Saffron Orange Glow) */}
      <div className="bg-[#2A1208] bg-obsidian-glow text-white rounded-2xl sm:rounded-3xl border border-[#9A3412]/70 p-5 sm:p-8 space-y-6 shadow-[0_20px_44px_-18px_rgba(42,18,8,0.48)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-6 border-b border-white/12">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-bold tracking-wide text-amber-300">
              {isUrdu ? 'آفیشل برانڈ ویڈیو اسٹوڈیو' : 'Official Brand Craft Studio'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {isUrdu
                ? 'SH Miracle برانڈ تعارف اور ویڈیو وائس اوور'
                : 'Why Every Formulation Carries the Name Miracle'}
            </h2>
            <p className="text-xs sm:text-sm text-orange-100/85 leading-relaxed max-w-xl">
              {isUrdu
                ? 'ہماری ہر پروڈکٹ خالص جڑی بوٹیوں اور کولڈ پروسیس طریقے سے تیار کی جاتی ہے۔ پارٹ 1، 2 اور 3 سنیں یا دیکھیں۔'
                : 'Discover how 18 native botanicals, cold-pressed oils, and steam-distilled hydrosols work together across every handcrafted batch.'}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                  isPlaying
                    ? 'bg-white text-[#2A1208]'
                    : 'bg-brand bg-brand-hover text-white border border-amber-300/35'
                }`}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? (isUrdu ? 'آواز روکیں' : 'Pause Narration') : (isUrdu ? 'وائس اوور سنیں' : 'Listen to Story Audio')}</span>
              </button>

              {isPlaying && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Volume2 className="w-4 h-4" />
                  <span>{isUrdu ? 'آواز چل رہی ہے...' : 'Audio playing'}</span>
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-amber-300/25 bg-[#1C0D06]">
              <img
                src={getSmallStudioImageUrl(LOCKED_SITE_IMAGES.brandCraftStudioUrl) || LOCKED_SITE_IMAGES.brandCraftStudioUrl}
                srcSet={getResponsiveSrcSet(LOCKED_SITE_IMAGES.brandCraftStudioUrl)}
                sizes="(max-width: 1023px) 92vw, 480px"
                alt="SH Miracle Naturals Cold-Process Apothecary Studio"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                width={800}
                height={447}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Part 1, 2, 3 Narrative & Video Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {scriptsList.map((script, idx) => {
            const isActive = activeScriptIndex === idx;
            const ytEmbed = script.videoUrl ? getYouTubeEmbedUrl(script.videoUrl) : null;

            return (
              <div
                key={script.part}
                role="button"
                tabIndex={0}
                onClick={() => setActiveScriptIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveScriptIndex(idx);
                  }
                }}
                className={`cursor-pointer rounded-2xl p-4 transition-colors border flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-[#9A3412]/70 border-amber-300/75'
                    : 'bg-white/5 border-white/15 hover:border-orange-300/45'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold text-amber-300">
                      {isUrdu ? `پارٹ 0${script.part} · ${script.badge}` : `Part 0${script.part} · ${script.badge}`}
                    </span>
                    <span className="font-mono text-[11px] text-orange-200/80 flex items-center gap-1">
                      {script.videoUrl && <Video className="w-3.5 h-3.5 text-orange-300" />}
                      <span>0{script.part}</span>
                    </span>
                  </div>

                  {script.videoUrl ? (
                    <div
                      className="mb-3 rounded-xl overflow-hidden bg-black border border-white/15 relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {ytEmbed ? (
                        <iframe
                          src={ytEmbed}
                          title={`SH Miracle Part ${script.part} Video`}
                          className="w-full h-44 border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          key={script.videoUrl}
                          src={script.videoUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-44 object-cover bg-black"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-orange-100/85 leading-relaxed mb-2">
                      {isUrdu ? script.visualUrdu : script.visualEnglish}
                    </p>
                  )}
                </div>

                <div className="text-xs sm:text-sm bg-[#1C0D06]/80 p-3.5 rounded-xl border border-orange-400/20">
                  <span className="text-orange-300 text-[11px] font-bold block mb-1">
                    {isUrdu ? script.speaker : 'Narration'}
                  </span>
                  <p className="text-orange-50 font-medium leading-relaxed">
                    "{isUrdu ? script.audioUrdu : script.audioEnglish}"
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. BOTANICAL INGREDIENTS MATRIX */}
      <div className="bg-[#FFF3E6] rounded-2xl sm:rounded-3xl border border-[#E6B894] p-5 sm:p-7 space-y-5 shadow-[0_4px_16px_-6px_rgba(194,65,12,0.12)]">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-[#E6B894]/70">
          <div>
            <p className="text-xs font-bold text-brand">
              100% Chemical & Sulfate Free
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#231109] flex items-center gap-2 mt-0.5">
              <Leaf className="w-5 h-5 text-brand" />
              <span>{isUrdu ? 'خالص قدرتی جڑی بوٹیاں اور اجزاء' : 'Pure Botanical Ingredients We Use'}</span>
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#5C3D2E]">
            Lab Tested · Cold-Pressed
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { nameUrdu: 'ایلو ویرا جیل', nameEn: 'Aloe Vera Gel', emoji: '🌿', descUrdu: 'گہری نمی اور خشکی سے نجات', descEn: 'Deep soothing moisture' },
            { nameUrdu: 'نیم اور ہلدی', nameEn: 'Neem & Turmeric', emoji: '🍃', descUrdu: 'کیل مہاسوں کا قدرتی علاج', descEn: 'Anti-acne purification' },
            { nameUrdu: 'کشیدہ عرق گلاب', nameEn: 'Rose Water', emoji: '🌹', descUrdu: 'مساموں کی تنگی اور تازگی', descEn: 'Pore refining & glow' },
            { nameUrdu: 'آرگینک کافی', nameEn: 'Organic Coffee', emoji: '☕', descUrdu: 'ڈیڈ سکن کا قدرتی خاتمہ', descEn: 'Natural exfoliation' },
            { nameUrdu: '18 نایاب بوٹیاں', nameEn: '18 Native Herbs', emoji: '🌱', descUrdu: 'بالوں کا گرنا بند اور لمبائی', descEn: 'Roots & hair growth' },
            { nameUrdu: 'خالص گلیسرین', nameEn: 'Pure Glycerin', emoji: '💧', descUrdu: 'پھٹی ایڑیوں کا فوری علاج', descEn: 'Moisture lock barrier' },
            { nameUrdu: 'ملتانی مٹی', nameEn: "Fuller's Earth", emoji: '🏺', descUrdu: 'چہرے کے اضافی تیل سے نجات', descEn: 'Oil & grime detox' },
          ].map((herb, index) => (
            <div
              key={index}
              className="p-3.5 rounded-xl bg-[#FDE4C8]/85 hover:bg-brand-soft border border-[#E6B894] hover:border-brand transition-colors text-center"
            >
              <div className="text-2xl mb-1.5" aria-hidden="true">{herb.emoji}</div>
              <h3 className="font-display font-bold text-xs text-[#231109]">
                {isUrdu ? herb.nameUrdu : herb.nameEn}
              </h3>
              <p className="text-[11px] text-[#5C3D2E] mt-1 line-clamp-2">
                {isUrdu ? herb.descUrdu : herb.descEn}
              </p>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};
