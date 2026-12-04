import React, { useState } from 'react';
import { SOAP_VARIANTS, SoapVariant } from '../data/soaps';
import { X, Sparkles, CheckCircle, ArrowRight, RotateCcw } from 'lucide-react';

interface SkinQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSoap: (soap: SoapVariant) => void;
  langMode?: 'ur' | 'en' | 'bi';
}

export const SkinQuizModal: React.FC<SkinQuizModalProps> = ({
  isOpen,
  onClose,
  onSelectSoap,
  langMode = 'en',
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSkinType, setSelectedSkinType] = useState<string>('');
  const [selectedGoal, setSelectedGoal] = useState<string>('');

  if (!isOpen) return null;

  const isUrdu = langMode === 'ur';

  const handleReset = () => {
    setStep(1);
    setSelectedSkinType('');
    setSelectedGoal('');
  };

  // Filter recommendations based on quiz selections
  const getRecommendations = (): SoapVariant[] => {
    return SOAP_VARIANTS.filter((soap) => {
      let matchesSkin = true;
      let matchesGoal = true;

      if (selectedSkinType) {
        if (selectedSkinType === 'acne') matchesSkin = soap.category === 'acne' || soap.slug === 'charcoal' || soap.slug === 'multani-mitti';
        if (selectedSkinType === 'dry') matchesSkin = soap.category === 'moisture' || soap.slug === 'aloe-vera' || soap.slug === 'goat-milk';
        if (selectedSkinType === 'oily') matchesSkin = soap.category === 'detox' || soap.category === 'acne' || soap.slug === 'lemon-brightening';
        if (selectedSkinType === 'sensitive') matchesSkin = soap.category === 'soothing' || soap.slug === 'oatmeal-milk' || soap.slug === 'rice-milk';
      }

      if (selectedGoal) {
        if (selectedGoal === 'brightening') matchesGoal = soap.category === 'brightening';
        if (selectedGoal === 'acne') matchesGoal = soap.category === 'acne';
        if (selectedGoal === 'moisture') matchesGoal = soap.category === 'moisture';
        if (selectedGoal === 'detox') matchesGoal = soap.category === 'detox';
        if (selectedGoal === 'soothing') matchesGoal = soap.category === 'soothing';
      }

      return matchesSkin && matchesGoal;
    }).slice(0, 3);
  };

  const results = step === 3 ? getRecommendations() : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C0D06]/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#FFF3E6] rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#E6B894] relative text-[#231109]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quiz"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#FDE4C8] hover:bg-[#E6B894] text-[#231109] flex items-center justify-center transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#E6B894]">
          <div className="w-12 h-12 rounded-2xl bg-[#FDE4C8] border border-[#E6B894] flex items-center justify-center text-brand">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-[#231109]">
              {isUrdu ? 'سکن کوئز - جلد کی قسم کے مطابق صابن' : 'Herbal Skin Quiz - Find Your Ideal Soap'}
            </h2>
            <p className="text-xs text-[#5C3D2E]">
              {isUrdu
                ? '2 آسان سوالات کے جواب دیں اور اپنے لیے بہترین ہربل صابن پائیں'
                : 'Answer 2 simple questions to find the perfect botanical bar for your skin'}
            </p>
          </div>
        </div>

        {/* Step 1: Skin Type */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#231109]">
              {isUrdu ? '1. آپ کی جلد کی قسم کیسی ہے؟ (Skin Type)' : '1. What is your primary skin type?'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { id: 'dry', titleUrdu: 'خشک جلد (Dry Skin)', titleEn: 'Dry Skin', descUrdu: 'کھردرا پن اور کھچاؤ', descEn: 'Tightness, rough or flaky patches' },
                { id: 'oily', titleUrdu: 'چکنی جلد (Oily Skin)', titleEn: 'Oily Skin', descUrdu: 'چکنائی اور چمک', descEn: 'Excess shine, enlarged pores' },
                { id: 'acne', titleUrdu: 'کیل مہاسے (Acne-Prone)', titleEn: 'Acne-Prone', descUrdu: 'دانے اور نشانات', descEn: 'Breakouts, redness, blemishes' },
                { id: 'sensitive', titleUrdu: 'حساس جلد (Sensitive)', titleEn: 'Sensitive Skin', descUrdu: 'جلدی الرجی اور سرخی', descEn: 'Easily irritated, reactive' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSkinType(item.id);
                    setStep(2);
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition-all hover:border-brand hover:bg-brand-soft cursor-pointer ${
                    selectedSkinType === item.id
                      ? 'border-brand bg-brand-soft text-[#231109] font-bold'
                      : 'border-[#E6B894] bg-[#FDE4C8]/80 text-[#231109]'
                  }`}
                >
                  <div className="text-sm font-bold">{isUrdu ? item.titleUrdu : item.titleEn}</div>
                  <div className="text-xs text-[#5C3D2E] mt-0.5">{isUrdu ? item.descUrdu : item.descEn}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Goal */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#231109]">
                {isUrdu ? '2. آپ کا بنیادی مقصد کیا ہے؟' : '2. What is your main skincare goal?'}
              </h3>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                {isUrdu ? 'پچھلا سوال' : 'Previous Step'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { id: 'brightening', titleUrdu: 'رنگ گورا اور نکھار (Glow)', titleEn: 'Radiance & Natural Glow' },
                { id: 'acne', titleUrdu: 'دانوں اور نشانات کا خاتمہ', titleEn: 'Acne & Pimple Defense' },
                { id: 'moisture', titleUrdu: 'خشکی ختم اور گہری نرمی', titleEn: 'Deep Hydration & Softness' },
                { id: 'detox', titleUrdu: 'مساموں کی گہری صفائی', titleEn: 'Deep Pore Detox & Oil Control' },
                { id: 'soothing', titleUrdu: 'سکون اور ٹھنڈک', titleEn: 'Calming Relief & Freshness' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedGoal(item.id);
                    setStep(3);
                  }}
                  className="p-3.5 rounded-2xl border border-[#E6B894] bg-[#FDE4C8]/80 hover:border-brand hover:bg-brand-soft text-left transition-all cursor-pointer"
                >
                  <div className="text-sm font-bold text-[#231109]">{isUrdu ? item.titleUrdu : item.titleEn}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Results */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E6B894]">
              <h3 className="text-base font-bold text-brand flex items-center gap-1.5">
                <CheckCircle className="w-5 h-5 text-brand" />
                <span>{isUrdu ? 'آپ کی جلد کے لیے بہترین تجویز کردہ صابن:' : 'Recommended Soaps For Your Skin:'}</span>
              </h3>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#5C3D2E] hover:text-brand flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'دوبارہ ٹیسٹ کریں' : 'Retake Quiz'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {results.length > 0 ? (
                results.map((soap) => (
                  <div
                    key={soap.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelectSoap(soap);
                      onClose();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSoap(soap);
                        onClose();
                      }
                    }}
                    className="p-4 rounded-2xl border border-[#E6B894] bg-[#FDE4C8]/80 hover:bg-brand-soft hover:border-brand cursor-pointer transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl p-2 bg-[#FFF3E6] rounded-xl shadow-2xs border border-[#E6B894]">
                        {soap.emoji}
                      </span>
                      <div>
                        <h4 className="font-bold font-display text-[#231109] text-sm group-hover:text-brand">
                          {isUrdu ? soap.nameUrdu : soap.nameEnglish}
                        </h4>
                        <p className="text-xs text-[#5C3D2E] font-medium">
                          {isUrdu ? soap.shortBenefitUrdu : soap.shortBenefitEnglish}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-brand shrink-0" />
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-[#5C3D2E] text-sm">
                  {isUrdu ? 'کوئی صابن نہیں ملا' : 'No exact match found. Please try another selection.'}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
