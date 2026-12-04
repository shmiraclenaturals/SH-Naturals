import { STUDIO_VISUALS } from '../utils/studioVisuals';

export interface StoreCategoryItem {
  id: string;
  labelUrdu: string;
  labelEnglish: string;
  icon: string;
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number; // 1 to 5 stars
  comment?: string;
  createdAt: string;
  city?: string;
  skinType?: string;
  title?: string;
  helpfulCount?: number;
  verified?: boolean;
}

export interface SoapVariant {
  id: number;
  slug: string;
  nameUrdu: string;
  nameEnglish: string;
  shortBenefitUrdu: string;
  shortBenefitEnglish: string;
  fullBenefitUrdu: string;
  fullBenefitEnglish: string;
  emoji: string;
  badge: string;
  badgeUrdu: string;
  skinTypesUrdu: string[];
  skinTypesEnglish: string[];
  keyIngredientsUrdu: string[];
  keyIngredientsEnglish: string[];
  category: string;
  accentColor: string;
  bgGradient: string;
  popular?: boolean;
  featuredInPrompt?: boolean;
  pricePkr: number;
  regularPricePkr?: number;
  salePricePkr?: number;
  weightGrams: number;
  howToUseUrdu: string;
  howToUseEnglish: string;
  imageUrl?: string;
  originalImageUrl?: string;
  imageAltEn?: string;
  imageAltUr?: string;
  subcategory?: string;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  publishedStatus?: 'draft' | 'published';
  inStock?: boolean;
  rating?: number;
  reviewCount?: number;
  reviews?: ProductReview[];
}

export const SOAP_VARIANTS: SoapVariant[] = [
  {
    id: 1,
    slug: 'coffee-rice',
    nameUrdu: 'کافی اور چاول صابن',
    nameEnglish: 'Coffee & Rice Brightening Soap',
    shortBenefitUrdu: 'چہرے کو نکھارتا ہے اور قدرتی ملائمت دیتا ہے۔',
    shortBenefitEnglish: 'Helps brighten and soften skin naturally.',
    fullBenefitUrdu: 'باریک پسی ہوئی آرگینک کافی اور چاول کے سفوف سے تیار کردہ، یہ صابن مردہ خلیات کو دور کرتا ہے، رنگت صاف کرتا ہے اور جلد کو قدرتی چمک دیتا ہے۔',
    fullBenefitEnglish: 'Enriched with finely ground coffee particles and rice extract, this soap gently exfoliates dead skin, evens out complexion, and leaves skin noticeably soft, glowing, and smooth.',
    emoji: '☕',
    badge: 'Skin Brightening',
    badgeUrdu: 'رنگ گورا اور نکھار',
    skinTypesUrdu: ['تمام اقسام کی جلد', 'بے رونق جلد', 'کھردری جلد'],
    skinTypesEnglish: ['All Skin Types', 'Dull Skin', 'Rough Texture'],
    keyIngredientsUrdu: ['آرگینک کافی پاؤڈر', 'چاول کا عرق', 'وٹامن ای', 'خالص ناریل کا تیل'],
    keyIngredientsEnglish: ['Organic Coffee Grounds', 'Rice Extract', 'Vitamin E', 'Coconut Oil'],
    category: 'brightening',
    accentColor: '#78350f',
    bgGradient: 'from-amber-900/10 via-amber-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'نیم گرم پانی سے چہرہ گیلا کریں، صابن سے جھاگ بنا کر 1 سے 2 منٹ مساج کریں اور صاف پانی سے دھو لیں۔',
    howToUseEnglish: 'Wet skin with lukewarm water. Work soap into a creamy lather, gently massage for 1-2 minutes, then rinse thoroughly.',
    imageUrl: STUDIO_VISUALS.soapBrighteningSaffronCoffee
  },
  {
    id: 2,
    slug: 'aloe-vera',
    nameUrdu: 'ایلو ویرا خوبصورتی صابن',
    nameEnglish: 'Aloe Vera Beauty Soap',
    shortBenefitUrdu: 'جلد کو گہری نمی دیتا ہے اور خشکی ختم کرتا ہے۔',
    shortBenefitEnglish: 'Provides soothing moisture and deep hydration.',
    fullBenefitUrdu: '100% قدرتی ایلو ویرا جیل سے تیار کردہ، یہ صابن سوزش اور جلن کو پرسکون کرتا ہے، پیاسی جلد کو گہری نمی بخشتا ہے اور جلد کی قدرتی تروتازگی بحال کرتا ہے۔',
    fullBenefitEnglish: 'Formulated with 100% natural Aloe Vera gel, this soap calms inflammation, quenches thirsty skin, restores moisture balance, and repairs environmental skin stress.',
    emoji: '🌿',
    badge: 'Hydrating & Soothing',
    badgeUrdu: 'گہری نمی اور سکون',
    skinTypesUrdu: ['خشک جلد', 'حساس جلد', 'دھوپ سے جھلسی جلد'],
    skinTypesEnglish: ['Dry Skin', 'Sensitive Skin', 'Sun-damaged Skin'],
    keyIngredientsUrdu: ['خالص ایلو ویرا جیل', 'سبزیوں کی گلیسرین', 'زیتون کا تیل', 'بابونہ عرق'],
    keyIngredientsEnglish: ['Pure Aloe Vera Gel', 'Vegetable Glycerin', 'Olive Oil', 'Chamomile Extract'],
    category: 'soothing',
    accentColor: '#15803d',
    bgGradient: 'from-emerald-900/10 via-emerald-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 230,
    weightGrams: 100,
    howToUseUrdu: 'صبح اور شام باقاعدگی سے استعمال کریں۔ چہرے اور جسم پر ہلکے ہاتھوں سے لگائیں۔',
    howToUseEnglish: 'Use daily morning and evening. Gently wash face and body to lock in essential skin hydration.',
    imageUrl: STUDIO_VISUALS.soapHerbalNeemAloe
  },
  {
    id: 3,
    slug: 'neem-turmeric',
    nameUrdu: 'نیم اور ہلدی اینٹی ایکنی صابن',
    nameEnglish: 'Neem & Turmeric Anti Acne Soap',
    shortBenefitUrdu: 'کیل مہاسے اور دانے ختم کرنے میں انتہائی مددگار ہے۔',
    shortBenefitEnglish: 'Helps purify acne-prone skin and prevent pimples.',
    fullBenefitUrdu: 'نیم کے جراثیم کش اور ہلدی کے اینٹی آکسیڈنٹ خواص چہرے کے کیل مہاسوں کے جراثیم کا خاتمہ کرتے ہیں، سرخی کم کرتے ہیں اور دانوں کے نشانات صاف کرتے ہیں۔',
    fullBenefitEnglish: 'Combines anti-bacterial Neem leaf extract with anti-inflammatory organic Turmeric to target acne bacteria, reduce redness, clear pimple blemishes, and heal breakouts.',
    emoji: '🍃',
    badge: 'Anti-Acne Herbal',
    badgeUrdu: 'کیل مہاسوں کا خاتمہ',
    skinTypesUrdu: ['کیل مہاسوں والی جلد', 'چکنی جلد', 'داغ دھبوں والی جلد'],
    skinTypesEnglish: ['Acne-Prone Skin', 'Oily Skin', 'Blemish-Prone Skin'],
    keyIngredientsUrdu: ['خالص نیم کا عرق', 'آرگینک ہلدی', 'ٹی ٹری آئل', 'کلونجی کا تیل'],
    keyIngredientsEnglish: ['Pure Neem Leaf Extract', 'Organic Turmeric', 'Tea Tree Extract', 'Black Seed Oil'],
    category: 'acne',
    accentColor: '#166534',
    bgGradient: 'from-green-900/10 via-green-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'جھاگ بنا کر دانوں والے حصوں پر 30 سیکنڈ لگا رہنے دیں تاکہ جڑی بوٹیوں کے اثرات جذب ہوں، پھر دھو لیں۔',
    howToUseEnglish: 'Apply foam gently on acne spots, let sit for 30 seconds to absorb herbal actives, then wash off.',
    imageUrl: STUDIO_VISUALS.soapHerbalNeemAloe
  },
  {
    id: 4,
    slug: 'rose',
    nameUrdu: 'گلاب بیوٹی صابن',
    nameEnglish: 'Rose Beauty Soap',
    shortBenefitUrdu: 'جلد میں فوری تازگی لاتا ہے اور قدرتی ملائمت بخشتا ہے۔',
    shortBenefitEnglish: 'Instantly refreshes and brings natural softness.',
    fullBenefitUrdu: 'خالص کشیدہ عرق گلاب اور بادام کے تیل سے تیار کردہ یہ صابن جلد کے کھلے مساموں کو سکیڑتا ہے، چہرے پر قدرتی گلابی چمک پیدا کرتا ہے اور خوشگوار خوشبو دیتا ہے۔',
    fullBenefitEnglish: 'Infused with distilled Damask Rose water and essential oils, this luxurious soap revives dull skin, tightens fine pores, and leaves a lingering floral fragrance.',
    emoji: '🌹',
    badge: 'Rose Refreshment',
    badgeUrdu: 'گلابی نکھار اور تازگی',
    skinTypesUrdu: ['تمام اقسام کی جلد', 'نارمل جلد', 'حساس جلد'],
    skinTypesEnglish: ['All Skin Types', 'Normal Skin', 'Sensitive Skin'],
    keyIngredientsUrdu: ['کشیدہ عرق گلاب', 'خشک گلاب کی پتیاں', 'بادام کا تیل', 'وٹامن ای'],
    keyIngredientsEnglish: ['Rose Water', 'Real Rose Petals', 'Almond Oil', 'Vitamin E'],
    category: 'soothing',
    accentColor: '#be123c',
    bgGradient: 'from-rose-900/10 via-rose-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 240,
    weightGrams: 100,
    howToUseUrdu: 'روزانہ نہاتے وقت یا چہرہ دھوتے وقت استعمال کریں۔ فوری تازگی اور نرمی محسوس کریں۔',
    howToUseEnglish: 'Ideal for daily wash. Experience immediate bloom freshness and silkiness.',
    imageUrl: STUDIO_VISUALS.miracleSkincareRosePearlSet
  },
  {
    id: 5,
    slug: 'goat-milk',
    nameUrdu: 'بکری کا دودھ صابن',
    nameEnglish: 'Goat Milk Beauty Soap',
    shortBenefitUrdu: 'خشک جلد کو گہری غذائیت دے کر ریشم جیسا نرم کرتا ہے۔',
    shortBenefitEnglish: 'Deeply nourishes and keeps dry skin silky soft.',
    fullBenefitUrdu: 'بکری کے خالص دودھ میں موجود قدرتی فیٹی ایسڈز اور لیکٹک ایسڈ جلد کی خشکی، خارش اور کھردرا پن دور کر کے چہرے کو بے مثال ملائمت اور نمی فراہم کرتے ہیں۔',
    fullBenefitEnglish: 'High in natural fatty acids and Lactic Acid (AHA), Goat Milk gently sloughs off dry flakes and provides intensely creamy hydration for dry and sensitive skin barriers.',
    emoji: '🥛',
    badge: 'Creamy Hydration',
    badgeUrdu: 'دودھیا ملائمت',
    skinTypesUrdu: ['بہت خشک جلد', 'چھلکوں والی جلد', 'حساس جلد'],
    skinTypesEnglish: ['Very Dry Skin', 'Flaky Skin', 'Sensitive Skin'],
    keyIngredientsUrdu: ['خالص بکری کا دودھ', 'شیا بٹر', 'ناریل کا تیل', 'نیاسینامائڈ (وٹامن بی 3)'],
    keyIngredientsEnglish: ['Fresh Goat Milk', 'Shea Butter', 'Coconut Oil', 'Niacinamide (Vitamin B3)'],
    category: 'moisture',
    accentColor: '#854d0e',
    bgGradient: 'from-amber-800/10 via-yellow-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 260,
    weightGrams: 100,
    howToUseUrdu: 'جھاگ سے چہرے اور ہاتھوں پر نرم مساج کریں۔ سردیوں اور سال بھر خشک جلد کے لیے بہترین ہے۔',
    howToUseEnglish: 'Massage rich milk foam over face and body. Perfect for dry winter or year-round hydration.',
    imageUrl: STUDIO_VISUALS.soapCreamyMilkHoney
  },
  {
    id: 6,
    slug: 'saffron',
    nameUrdu: 'زعفران گلو صابن',
    nameEnglish: 'Saffron Glow Soap',
    shortBenefitUrdu: 'چہرے پر سنہری نکھار اور قدرتی چمک پیدا کرتا ہے۔',
    shortBenefitEnglish: 'Unlocks radiant natural skin glow and golden shine.',
    fullBenefitUrdu: 'کشمیری اصلی زعفران کے ریشوں اور کمکمادی تیل سے آراستہ، یہ شاہی صابن چھائیوں، سیاہ دھبوں کو ہلکا کر کے رنگت میں بے پناہ خوبصورتی لاتا ہے۔',
    fullBenefitEnglish: 'Infused with authentic Kashmir Saffron threads, this luxury soap lightens hyperpigmentation, stimulates skin glow, and brightens dull complexions naturally.',
    emoji: '✨',
    badge: 'Golden Glow',
    badgeUrdu: 'شاہی زعفرانی نکھار',
    skinTypesUrdu: ['بے رونق جلد', 'چھائیوں والی جلد', 'تمام اقسام کی جلد'],
    skinTypesEnglish: ['Dull Skin', 'Hyperpigmented Skin', 'All Skin Types'],
    keyIngredientsUrdu: ['اصلی کشمیری زعفران', 'زعفران آئل', 'کمکمادی تیل', 'خالص شہد'],
    keyIngredientsEnglish: ['Kashmiri Saffron Threads', 'Saffron Oil', 'Kumkumadi Oil', 'Natural Honey'],
    category: 'brightening',
    accentColor: '#c2410c',
    bgGradient: 'from-orange-900/10 via-orange-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 280,
    weightGrams: 100,
    howToUseUrdu: 'صبح اور رات کو چہرہ دھوئیں۔ مسلسل استعمال سے جلد پر قدرتی سنہری چمک نمایاں ہوتی ہے۔',
    howToUseEnglish: 'Wash daily morning and night for enhanced skin glow and luminous clarity.',
    imageUrl: STUDIO_VISUALS.soapBrighteningSaffronCoffee
  },
  {
    id: 7,
    slug: 'honey-almond',
    nameUrdu: 'شہد اور بادام صابن',
    nameEnglish: 'Honey & Almond Moisturizing Soap',
    shortBenefitUrdu: 'جلد کو غذائیت فراہم کرتا ہے اور گہری نمی برقرار رکھتا ہے۔',
    shortBenefitEnglish: 'Provides essential nutrition and deep moisture.',
    fullBenefitUrdu: 'شہد کی اینٹی مائکروبیل طاقت اور میٹھے بادام کے تیل کی وٹامن سے بھرپور خصوصیات جلد کی لچک بحال کرتی ہیں اور ماحولیاتی خشکی سے تحفظ دیتی ہیں۔',
    fullBenefitEnglish: 'Blends sweet almond oil with pure raw honey to lock in essential moisture, rebuild skin lipid barriers, and shield skin against dryness.',
    emoji: '🍯',
    badge: 'Deep Moisture',
    badgeUrdu: 'غذائیت اور نرمی',
    skinTypesUrdu: ['خشک جلد', 'بے رونق جلد', 'نارمل جلد'],
    skinTypesEnglish: ['Dry Skin', 'Dehydrated Skin', 'Normal Skin'],
    keyIngredientsUrdu: ['خالص چھتے کا شہد', 'میٹھے بادام کا تیل', 'وٹامن ای', 'کوکو بٹر'],
    keyIngredientsEnglish: ['Pure Raw Honey', 'Sweet Almond Oil', 'Vitamin E', 'Cocoa Butter'],
    category: 'moisture',
    accentColor: '#d97706',
    bgGradient: 'from-amber-900/10 via-amber-700/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'جھاگ بنائیں اور چہرے اور گردن پر گول دائروں میں مساج کریں، پھر دھولیں۔',
    howToUseEnglish: 'Lather up during bath or shower for long-lasting smoothness and lipid protection.',
    imageUrl: STUDIO_VISUALS.soapCreamyMilkHoney
  },
  {
    id: 8,
    slug: 'charcoal',
    nameUrdu: 'چارکول ڈیٹاکس صابن',
    nameEnglish: 'Charcoal Detox Soap',
    shortBenefitUrdu: 'چہرے کے مساموں سے مٹی اور اضافی تیل جذب کرتا ہے۔',
    shortBenefitEnglish: 'Pulls out dirt, impurities, and excess oil.',
    fullBenefitUrdu: 'فعال بانس کے چارکول سے تیار کردہ، یہ صابن بلیک ہیڈز، وائٹ ہیڈز اور گہرے مساموں میں جمی آلودگی کو مقناطیس کی طرح کھینچ کر نکالتا ہے۔',
    fullBenefitEnglish: 'Formulated with ultra-fine Activated Charcoal to draw out deep pore toxins, absorb excess sebum, and prevent blackheads and whiteheads.',
    emoji: '🖤',
    badge: 'Deep Pore Detox',
    badgeUrdu: 'مساموں کی گہری صفائی',
    skinTypesUrdu: ['چکنی جلد', 'بند مسام', 'بلیک ہیڈز والی جلد'],
    skinTypesEnglish: ['Oily Skin', 'Congested Pores', 'Blackheads'],
    keyIngredientsUrdu: ['ایکٹیویٹڈ چارکول', 'ٹی ٹری آئل', 'نیم کا عرق', 'پودینہ تیل'],
    keyIngredientsEnglish: ['Activated Bamboo Charcoal', 'Tea Tree Essential Oil', 'Neem Extract', 'Peppermint Oil'],
    category: 'detox',
    accentColor: '#1f2937',
    bgGradient: 'from-stone-900/20 via-stone-800/10 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 240,
    weightGrams: 100,
    howToUseUrdu: 'ناک، ماتھے اور چکنے حصوں پر توجہ دیں، 1 منٹ بعد ٹھنڈے پانی سے دھو لیں تاکہ مسام بند ہو جائیں۔',
    howToUseEnglish: 'Focus on T-zone and oily areas. Lather thoroughly and rinse with cool water to tighten clean pores.',
    imageUrl: STUDIO_VISUALS.soapCharcoalClayDetox
  },
  {
    id: 9,
    slug: 'papaya',
    nameUrdu: 'پپیتا سکن برائٹننگ صابن',
    nameEnglish: 'Papaya Skin Brightening Soap',
    shortBenefitUrdu: 'جلد کی گہرائی سے صفائی کر کے نئی رونق لاتا ہے۔',
    shortBenefitEnglish: 'Cleanses skin deeply and restores freshness.',
    fullBenefitUrdu: 'پپیتے کے قدرتی پپین انزائم سے بھرپور، یہ صابن دھوپ سے جھلسی رنگت ٹھیک کرتا ہے، کالی رنگت ہلکی کرتا ہے اور چہرے کو تروتازہ بناتا ہے۔',
    fullBenefitEnglish: 'Enriched with natural Papain enzymes from organic Papaya, this brightens sun-tanned skin, smooths dark spots, and refreshes complexion.',
    emoji: '🥭',
    badge: 'Enzyme Brightening',
    badgeUrdu: 'انزائم برائٹننگ',
    skinTypesUrdu: ['دھوپ سے جھلسی جلد', 'ناہموار رنگت', 'سیاہ نشانات'],
    skinTypesEnglish: ['Sun Tanned Skin', 'Uneven Tone', 'Dark Marks'],
    keyIngredientsUrdu: ['قدرتی پپین انزائم', 'وٹامن سی', 'گلیسرین', 'الفا آربوٹین'],
    keyIngredientsEnglish: ['Natural Papain Enzyme', 'Vitamin C', 'Glycerin', 'Alpha Arbutin'],
    category: 'brightening',
    accentColor: '#ea580c',
    bgGradient: 'from-orange-900/10 via-amber-800/5 to-transparent',
    popular: true,
    featuredInPrompt: true,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'دن میں دو مرتبہ استعمال کریں تاکہ ٹیننگ ختم ہو اور اندرونی چمک سامنے آئے۔',
    howToUseEnglish: 'Use twice daily to dissolve tanned dead skin and reveal radiant fresh skin underneath.',
    imageUrl: STUDIO_VISUALS.soapBrighteningSaffronCoffee
  },
  {
    id: 10,
    slug: 'vitamin-c-orange',
    nameUrdu: 'وٹامن سی اور مالٹا صابن',
    nameEnglish: 'Vitamin C & Orange Soap',
    shortBenefitUrdu: 'سیاہ دھبے ختم کرتا ہے اور جلد کو چمکدار بناتا ہے۔',
    shortBenefitEnglish: 'Fades dark spots and boosts natural brightness.',
    fullBenefitUrdu: 'خالص وٹامن سی اور مالٹے کے چھلکے کے عرق سے لبریز، یہ صابن جلد کے داغ دھبوں کو ہلکا کرتا ہے اور تھکی ہوئی جلد میں توانائی بھر دیتا ہے۔',
    fullBenefitEnglish: 'Packed with pure Vitamin C and Orange Peel extracts, this energizing soap neutralizes damage, lightens sun spots, and infuses skin with fresh radiance.',
    emoji: '🍊',
    badge: 'Vitamin C Boost',
    badgeUrdu: 'وٹامن سی نکھار',
    skinTypesUrdu: ['سیاہ دھبوں والی جلد', 'بے رونق جلد', 'نارمل جلد'],
    skinTypesEnglish: ['Hyperpigmentation', 'Dark Spots', 'Tired Skin'],
    keyIngredientsUrdu: ['خالص وٹامن سی', 'مالٹے کے چھلکے کا پاؤڈر', 'سائٹرس تیل', 'وٹامن ای'],
    keyIngredientsEnglish: ['Pure Vitamin C', 'Orange Peel Powder', 'Citrus Essential Oils', 'Vitamin E'],
    category: 'brightening',
    accentColor: '#ea580c',
    bgGradient: 'from-orange-900/10 via-yellow-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'صبح کے وقت چہرہ دھونے کے لیے بہترین تاکہ سارا دن تروتازگی برقرار رہے۔',
    howToUseEnglish: 'Ideal morning wash to wake up skin cells and protect against urban oxidative stress.',
    imageUrl: STUDIO_VISUALS.promoOrganicSoaps
  },
  {
    id: 11,
    slug: 'kojic-acid',
    nameUrdu: 'کوجک ایسڈ برائٹننگ صابن',
    nameEnglish: 'Kojic Acid Brightening Soap',
    shortBenefitUrdu: 'ضدی چھائیوں اور پرانے داغوں کو ہلکا کرتا ہے۔',
    shortBenefitEnglish: 'Reduces hyperpigmentation and clears blemishes.',
    fullBenefitUrdu: 'کوجک ایسڈ کا خصوصی فارمولا میلانن کی زیادتی کو کنٹرول کرتا ہے، جس سے چہرے کی چھائیاں، جھائیاں اور دانوں کے بعد رہ جانے والے نشانات غائب ہوتے ہیں۔',
    fullBenefitEnglish: 'Dermatologist-recommended Kojic Acid active inhibits excess melanin synthesis to visibly reduce melasma, dark patches, and post-acne scars.',
    emoji: '✨',
    badge: 'Pigmentation Corrector',
    badgeUrdu: 'چھائیوں کا خاتمہ',
    skinTypesUrdu: ['چھائیوں والی جلد', 'ضدی داغ دھبے', 'ناہموار رنگت'],
    skinTypesEnglish: ['Melasma', 'Stubborn Scars', 'Uneven Skin Tone'],
    keyIngredientsUrdu: ['کوجک ایسڈ 2%', 'وٹامن سی', 'ملٹھی کا عرق', 'الفا آربوٹین'],
    keyIngredientsEnglish: ['Kojic Acid 2%', 'Vitamin C', 'Licorice Root Extract', 'Alpha Arbutin'],
    category: 'brightening',
    accentColor: '#d97706',
    bgGradient: 'from-amber-900/10 via-amber-800/5 to-transparent',
    popular: true,
    featuredInPrompt: false,
    pricePkr: 290,
    weightGrams: 100,
    howToUseUrdu: 'متاثرہ سیاہ حصوں پر جھاگ لگا کر 1 منٹ چھوڑیں اور پھر دھو لیں۔',
    howToUseEnglish: 'Leave lather on affected dark areas for 1 minute before rinsing thoroughly.',
    imageUrl: STUDIO_VISUALS.soapBrighteningSaffronCoffee
  },
  {
    id: 12,
    slug: 'rice-milk',
    nameUrdu: 'رائس ملک بیوٹی صابن',
    nameEnglish: 'Rice Milk Beauty Soap',
    shortBenefitUrdu: 'جلد کو ملائم اور مخملی احساس بخشتا ہے۔',
    shortBenefitEnglish: 'Leaves skin feeling smooth, refined, and velvety.',
    fullBenefitUrdu: 'چاول کے قدرتی دودھ کا عرق جلد میں لچک پیدا کرتا ہے، کھردرا پن دور کرتا ہے اور چہرے کو بچوں جیسی نرمی اور چمک عطا کرتا ہے۔',
    fullBenefitEnglish: 'Organic Thai Rice Milk extract restores skin elasticity, refines skin structure, and keeps skin feeling baby-soft without tightness.',
    emoji: '🌾',
    badge: 'Rice Milk Silk',
    badgeUrdu: 'مخملی ملائمت',
    skinTypesUrdu: ['حساس جلد', 'نارمل جلد', 'کھردری جلد'],
    skinTypesEnglish: ['Sensitive Skin', 'Normal Skin', 'Uneven Texture'],
    keyIngredientsUrdu: ['آرگینک چاول کا دودھ', 'رائس بران آئل', 'سبزیوں کی گلیسرین'],
    keyIngredientsEnglish: ['Organic Rice Milk Extract', 'Rice Bran Oil', 'Vegetable Glycerin'],
    category: 'moisture',
    accentColor: '#b45309',
    bgGradient: 'from-amber-800/10 via-stone-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 240,
    weightGrams: 100,
    howToUseUrdu: 'روزمرہ استعمال کریں، تمام عمر کے افراد کے لیے یکساں مفید ہے۔',
    howToUseEnglish: 'Gently lather for a smooth, satin finish suitable for all ages.',
    imageUrl: STUDIO_VISUALS.soapCreamyMilkHoney
  },
  {
    id: 13,
    slug: 'green-tea',
    nameUrdu: 'سبز چائے ڈیٹاکس صابن',
    nameEnglish: 'Green Tea Detox Soap',
    shortBenefitUrdu: 'اینٹی آکسیڈنٹس سے بھرپور، عمر کے اثرات کم کرتا ہے۔',
    shortBenefitEnglish: 'Packed with antioxidants for anti-aging protection.',
    fullBenefitUrdu: 'سبز چائے کے طاقتور اجزا جلد کے خلیوں کو ماحولیاتی آلودگی سے بچاتے ہیں، لٹکتی جلد میں تناؤ پیدا کرتے ہیں اور سرخی دور کرتے ہیں۔',
    fullBenefitEnglish: 'Rich in EGCG antioxidants, green tea protects skin cells from premature aging, tones sagging skin, and decreases environmental redness.',
    emoji: '🍵',
    badge: 'Anti-Aging',
    badgeUrdu: 'اینٹی ایجنگ پروٹیکشن',
    skinTypesUrdu: ['بڑھتی عمر کی جلد', 'کھلے مسام', 'حساس جلد'],
    skinTypesEnglish: ['Mature Skin', 'Enlarged Pores', 'Redness Prone'],
    keyIngredientsUrdu: ['آرگینک سبز چائے کے پتے', 'ماچا پاؤڈر', 'وٹامن سی', 'ایلو ویرا'],
    keyIngredientsEnglish: ['Organic Green Tea Leaf', 'Matcha Powder', 'Vitamin C', 'Aloe Vera'],
    category: 'soothing',
    accentColor: '#15803d',
    bgGradient: 'from-emerald-900/10 via-emerald-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 240,
    weightGrams: 100,
    howToUseUrdu: 'ہلکے ہاتھوں سے جھاگ لگائیں اور ٹھنڈے پانی سے دھوئیں۔',
    howToUseEnglish: 'Lather gently and rinse with cold water to tighten skin pores and enhance firmness.',
    imageUrl: STUDIO_VISUALS.soapHerbalNeemAloe
  },
  {
    id: 14,
    slug: 'cucumber-fresh',
    nameUrdu: 'کھیرا ٹھنڈک صابن',
    nameEnglish: 'Cucumber Fresh Soap',
    shortBenefitUrdu: 'فوری ٹھنڈک، نمی اور سکن ہائیڈریشن فراہم کرتا ہے۔',
    shortBenefitEnglish: 'Delivers immediate cooling hydration and freshness.',
    fullBenefitUrdu: 'تازہ کھیرے کا عرق چہرے کی سوجن کم کرتا ہے، گرمی کے دانوں اور جلن کو فوری ٹھنڈک بخشتا ہے اور جلد کو تروتازہ رکھتا ہے۔',
    fullBenefitEnglish: 'Cooling Cucumber fruit water reduces facial puffiness, hydrates skin cells, and combats summer heat skin irritation.',
    emoji: '🥒',
    badge: 'Cooling Freshness',
    badgeUrdu: 'ٹھنڈک اور تازگی',
    skinTypesUrdu: ['دھوپ سے متاثرہ جلد', 'سوجن والی جلد', 'خشک جلد'],
    skinTypesEnglish: ['Sun-exposed Skin', 'Puffy Skin', 'Dehydrated Skin'],
    keyIngredientsUrdu: ['تازہ کھیرے کا رس', 'پودینہ کا عرق', 'سبزیوں کی گلیسرین', 'ایلو ویرا'],
    keyIngredientsEnglish: ['Fresh Cucumber Juice', 'Peppermint Oil', 'Vegetable Glycerin', 'Aloe Gel'],
    category: 'soothing',
    accentColor: '#16a34a',
    bgGradient: 'from-green-900/10 via-emerald-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 230,
    weightGrams: 100,
    howToUseUrdu: 'گرمیوں کے موسم میں چہرے کو سکون اور تروتازگی دینے کے لیے دن میں دو بار استعمال کریں۔',
    howToUseEnglish: 'Must-have for summer wash routine to instant cool down tired facial skin.',
    imageUrl: STUDIO_VISUALS.soapHerbalNeemAloe
  },
  {
    id: 15,
    slug: 'sandalwood',
    nameUrdu: 'صندل بیوٹی صابن',
    nameEnglish: 'Sandalwood Beauty Soap',
    shortBenefitUrdu: 'قدیم روایتی ہربل نکھار اور سکون بخش خوشبو۔',
    shortBenefitEnglish: 'Classical aromatic herbal calming care.',
    fullBenefitUrdu: 'خالص سفید صندل کا تیل چہرے کے داغ دھبوں، خارش اور جلن کو دور کرتا ہے اور چہرے پر شاہی وقار اور ملائمت لاتا ہے۔',
    fullBenefitEnglish: 'Aromatic Pure Sandalwood oil calms irritation, even outs skin discoloration, and brings classic oriental skincare luxury.',
    emoji: '🪵',
    badge: 'Aromatic Sandalwood',
    badgeUrdu: 'خالص صندلی نکھار',
    skinTypesUrdu: ['داغ دھبے', 'چھائیاں', 'نارمل جلد'],
    skinTypesEnglish: ['Blemishes', 'Pigmentation', 'Normal Skin'],
    keyIngredientsUrdu: ['خالص صندل کی لکڑی کا تیل', 'چندن پاؤڈر', 'زعفران کا عرق', 'تل کا تیل'],
    keyIngredientsEnglish: ['Pure Sandalwood Oil', 'Chandan Powder', 'Saffron Extract', 'Sesame Oil'],
    category: 'soothing',
    accentColor: '#b45309',
    bgGradient: 'from-amber-900/10 via-amber-800/5 to-transparent',
    popular: true,
    featuredInPrompt: false,
    pricePkr: 270,
    weightGrams: 100,
    howToUseUrdu: 'چہرے پر ہلکے ہاتھوں مساج کریں اور صندل کی مدہوش کن قدرتی خوشبو محسوس کریں۔',
    howToUseEnglish: 'Massage gently over skin to release calming sandalwood aroma and skin evening actives.',
    imageUrl: STUDIO_VISUALS.promoOrganicSoaps
  },
  {
    id: 16,
    slug: 'multani-mitti',
    nameUrdu: 'ملتانی مٹی ہربل صابن',
    nameEnglish: 'Multani Mitti Herbal Soap',
    shortBenefitUrdu: 'اضافی تیل جذب کر کے کھلے مساموں کو سکیڑتا ہے۔',
    shortBenefitEnglish: 'Absorbs excess oil and tightens open pores.',
    fullBenefitUrdu: 'قدرتی ملتانی مٹی چہرے کی غیر ضروری چکنائی، گردوغبار اور چھپی آلودگی کو صاف کر کے میٹ اور صاف ستھرا لک دیتی ہے۔',
    fullBenefitEnglish: 'Pure Fuller\'s Earth clay soaks up excess sebum, refines coarse pores, and pulls out deep grime without drying your skin.',
    emoji: '🏺',
    badge: 'Fullers Earth Clay',
    badgeUrdu: 'چکنائی سے نجات',
    skinTypesUrdu: ['انتہائی چکنی جلد', 'کھلے مسام', 'کیل مہاسے'],
    skinTypesEnglish: ['Very Oily Skin', 'Large Pores', 'Acne Prone'],
    keyIngredientsUrdu: ['خالص ملتانی مٹی', 'عرق گلاب', 'نیم کا عرق', 'کافور'],
    keyIngredientsEnglish: ['Pure Fuller\'s Earth Clay', 'Rose Water', 'Neem Extract', 'Camphor Oil'],
    category: 'detox',
    accentColor: '#78350f',
    bgGradient: 'from-amber-950/15 via-stone-800/5 to-transparent',
    popular: true,
    featuredInPrompt: false,
    pricePkr: 240,
    weightGrams: 100,
    howToUseUrdu: 'جھاگ کو چہرے پر 1 منٹ لگا رہنے دیں تاکہ تیل اچھی طرح جذب ہو جائے، پھر دھو لیں۔',
    howToUseEnglish: 'Allow clay lather to rest on face for 60 seconds to absorb excess skin oils efficiently.',
    imageUrl: STUDIO_VISUALS.soapCharcoalClayDetox
  },
  {
    id: 17,
    slug: 'tea-tree',
    nameUrdu: 'ٹی ٹری اینٹی ایکنی صابن',
    nameEnglish: 'Tea Tree Anti Acne Soap',
    shortBenefitUrdu: 'سرخ دانوں اور پیپ والے کیل مہاسوں کا قدرتی علاج۔',
    shortBenefitEnglish: 'Targeted botanical acne prevention and defense.',
    fullBenefitUrdu: 'آسٹریلین ٹی ٹری آئل کے جراثیم کش اثرات دانوں کی جڑ پر وار کر کے انہیں جلد خشک کرتے ہیں اور مزید دانوں کو بننے سے روکتے ہیں۔',
    fullBenefitEnglish: 'High purity Australian Tea Tree essential oil fights acne-causing bacteria, dries up active blemishes, and clarifies facial tone.',
    emoji: '🌿',
    badge: 'Acne Clearing Guard',
    badgeUrdu: 'دانوں سے حفاظت',
    skinTypesUrdu: ['سرخ دانے', 'چکنی جلد', 'کیل مہاسے'],
    skinTypesEnglish: ['Active Acne', 'Oily Skin', 'Breakout Prone'],
    keyIngredientsUrdu: ['خالص ٹی ٹری آئل', 'نیم کا عرق', 'وٹامن ای', 'پودینہ تیل'],
    keyIngredientsEnglish: ['Australian Tea Tree Oil', 'Neem Extract', 'Vitamin E', 'Peppermint'],
    category: 'acne',
    accentColor: '#047857',
    bgGradient: 'from-emerald-950/15 via-emerald-800/5 to-transparent',
    popular: true,
    featuredInPrompt: false,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'رات کو سونے سے پہلے چہرہ دھوئیں تاکہ رات بھر مسام جراثیم سے پاک رہیں۔',
    howToUseEnglish: 'Wash face every evening before sleep to keep pores clear of acne bacteria all night.',
    imageUrl: STUDIO_VISUALS.soapHerbalNeemAloe
  },
  {
    id: 18,
    slug: 'lavender',
    nameUrdu: 'لیوینڈر ریلیکسنگ صابن',
    nameEnglish: 'Lavender Relaxing Soap',
    shortBenefitUrdu: 'جلد کی کھجلی و جلن دور کرتا ہے اور پرسکون بناتا ہے۔',
    shortBenefitEnglish: 'Aromatherapy lavender relaxation and softness.',
    fullBenefitUrdu: 'فرانسیسی لیوینڈر کے پھولوں کا تیل ذہنی تھکاوٹ دور کرنے کے ساتھ ساتھ جلد کی خارش، سرخی اور الرجی میں بے پناہ آرام دیتا ہے۔',
    fullBenefitEnglish: 'Soothing Lavender flower essential oil relaxes facial muscles, calms hives and skin itchiness, and soothes stress.',
    emoji: '🪻',
    badge: 'Aromatherapy Relax',
    badgeUrdu: 'پرسکون احساس',
    skinTypesUrdu: ['حساس جلد', 'تھکی ہوئی جلد', 'خشک جلد'],
    skinTypesEnglish: ['Sensitive Skin', 'Stress-fatigued Skin', 'Dry Skin'],
    keyIngredientsUrdu: ['فرانسیسی لیوینڈر آئل', 'بابونہ عرق', 'ناریل کا تیل', 'شیا بٹر'],
    keyIngredientsEnglish: ['French Lavender Essential Oil', 'Chamomile Extract', 'Coconut Oil', 'Shea Butter'],
    category: 'soothing',
    accentColor: '#7e22ce',
    bgGradient: 'from-purple-900/10 via-purple-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 250,
    weightGrams: 100,
    howToUseUrdu: 'شام یا رات کے وقت نہانے کے لیے بہترین تاکہ پرسکون نیند آئے۔',
    howToUseEnglish: 'Perfect for nighttime bath routine to calm senses and prepare for restful sleep.',
    imageUrl: STUDIO_VISUALS.brandCraftStudio
  },
  {
    id: 19,
    slug: 'oatmeal-milk',
    nameUrdu: 'جو اور دودھ صابن',
    nameEnglish: 'Oatmeal & Milk Soap',
    shortBenefitUrdu: 'حساس اور خشک جلد کے لیے نرم اور ملائم سکربر۔',
    shortBenefitEnglish: 'Gentle exfoliation for sensitive and dry skin.',
    fullBenefitUrdu: 'پسے ہوئے جو (اوٹ میل) اور گائے کے خالص دودھ کا امتزاج جلد کی خارش اور ایگزیما جیسے مسائل کو پرسکون کرتا ہے اور نرمی بخشتا ہے۔',
    fullBenefitEnglish: 'Finely ground oats offer gentle physical scrubbing while milk fats soothe itchy, eczema-prone, or winter-chapped skin.',
    emoji: '🥣',
    badge: 'Gentle Scrub & Care',
    badgeUrdu: 'نرم سکربر اور سکون',
    skinTypesUrdu: ['حساس جلد', 'خارش زدہ جلد', 'خشک جلد'],
    skinTypesEnglish: ['Sensitive Skin', 'Eczema-Prone', 'Winter Dryness'],
    keyIngredientsUrdu: ['باریک پسے جو (اوٹس)', 'خالص دودھ', 'شہد', 'زیتون کا تیل'],
    keyIngredientsEnglish: ['Colloidal Oatmeal', 'Pure Cow Milk', 'Natural Honey', 'Extra Virgin Olive Oil'],
    category: 'moisture',
    accentColor: '#b45309',
    bgGradient: 'from-amber-900/10 via-amber-700/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 260,
    weightGrams: 100,
    howToUseUrdu: 'جلد پر ہلکے ہاتھ سے ملیں، جو کے باریک زرات مردہ جلد کو چھیلے بغیر صاف کرتے ہیں۔',
    howToUseEnglish: 'Gently glide over skin. Natural oat particles buff away dry flakes safely.',
    imageUrl: STUDIO_VISUALS.soapCreamyMilkHoney
  },
  {
    id: 20,
    slug: 'lemon-brightening',
    nameUrdu: 'لیمن برائٹننگ صابن',
    nameEnglish: 'Lemon Brightening Soap',
    shortBenefitUrdu: 'اضافی تیل صاف کرتا ہے اور کہنیوں، گھٹنوں کا کالا پن دور کرتا ہے۔',
    shortBenefitEnglish: 'Natural antibacterial oil balance and glow.',
    fullBenefitUrdu: 'قدرتی لیموں کا عرق جلد کے کھلے مساموں کی گہری صفائی کرتا ہے، جھائیاں اور کہنیوں گھٹنوں کی سیاہی کو تیزی سے دور کرتا ہے۔',
    fullBenefitEnglish: 'Zesty Lemon Citrus oil deeply cleanses skin pores, cuts through grease, and lightens dark underarms, knees, and neck creases.',
    emoji: '🍋',
    badge: 'Citrus Spot Clearing',
    badgeUrdu: 'کالا پن دور اور نکھار',
    skinTypesUrdu: ['چکنی جلد', 'کالی کہنیاں اور گھٹنے', 'بے رونق جلد'],
    skinTypesEnglish: ['Oily Skin', 'Dark Elbows & Knees', 'Dull Skin'],
    keyIngredientsUrdu: ['خالص لیموں کا عرق', 'وٹامن سی', 'پودینہ تیل', 'گلیسرین'],
    keyIngredientsEnglish: ['Pure Lemon Extract', 'Vitamin C', 'Peppermint Essential Oil', 'Glycerin'],
    category: 'brightening',
    accentColor: '#ca8a04',
    bgGradient: 'from-yellow-900/10 via-amber-800/5 to-transparent',
    popular: false,
    featuredInPrompt: false,
    pricePkr: 230,
    weightGrams: 100,
    howToUseUrdu: 'چہرے کے علاوہ سیاہ گردن اور کہنیوں پر لگائیں اور 1 منٹ بعد دھو لیں۔',
    howToUseEnglish: 'Apply daily on face or dark body spots for clear, oil-free citrus freshness.',
    imageUrl: STUDIO_VISUALS.promoOrganicSoaps
  }
];

export const MAIN_STORE_CATEGORIES = [
  { id: 'all', labelUrdu: 'تمام پروڈکٹس', labelEnglish: 'All Products', icon: '🛍️' },
  { id: 'soaps', labelUrdu: 'ہربل صابن', labelEnglish: 'Herbal Soaps', icon: '🧼' },
  { id: 'shampoos', labelUrdu: 'ہربل شیمپوز', labelEnglish: 'Shampoos', icon: '🧴' },
  { id: 'oils', labelUrdu: 'ہیئر آئل اور تیل', labelEnglish: 'Hair Oils', icon: '🌿' },
  { id: 'skincare', labelUrdu: 'سکن کیئر اور سپرے', labelEnglish: 'Skincare & Sprays', icon: '✨' },
];

export const SOAP_SUB_CATEGORIES = ['soaps', 'brightening', 'acne', 'moisture', 'detox', 'soothing'];

export function matchesProductCategory(
  product: { category: string; featuredInPrompt?: boolean },
  selectedCategory: string
): boolean {
  if (!selectedCategory || selectedCategory === 'all') return true;
  if (selectedCategory === 'prompt_featured') return Boolean(product.featuredInPrompt);

  // Direct exact category match always returns true
  if (product.category === selectedCategory) return true;

  // Department-level grouping for default sub-categories
  if (selectedCategory === 'soaps') {
    return SOAP_SUB_CATEGORIES.includes(product.category);
  }
  if (selectedCategory === 'hair') {
    return ['hair', 'shampoos', 'oils'].includes(product.category);
  }
  if (selectedCategory === 'skincare') {
    return ['skincare', 'spray'].includes(product.category);
  }

  return false;
}

export const CATEGORIES = [
  { id: 'all', labelUrdu: 'تمام پروڈکٹس', labelEnglish: 'All Products', icon: '🛍️' },
  { id: 'soaps', labelUrdu: 'ہربل صابن', labelEnglish: 'Herbal Soaps', icon: '🧼' },
  { id: 'shampoos', labelUrdu: 'ہربل شیمپوز', labelEnglish: 'Shampoos', icon: '🧴' },
  { id: 'oils', labelUrdu: 'ہیئر آئل اور تیل', labelEnglish: 'Hair Oils', icon: '🌿' },
  { id: 'skincare', labelUrdu: 'سکن کیئر اور سپرے', labelEnglish: 'Skincare & Sprays', icon: '✨' },
  { id: 'prompt_featured', labelUrdu: 'خاص ہربل (Top 9)', labelEnglish: 'Top 9 Featured', icon: '⭐' },
  { id: 'brightening', labelUrdu: 'رنگ گورا اور نکھار', labelEnglish: 'Brightening & Glow', icon: '✨' },
  { id: 'acne', labelUrdu: 'کیل مہاسے اور دانے', labelEnglish: 'Anti-Acne & Purifying', icon: '🍃' },
  { id: 'moisture', labelUrdu: 'خشکی اور گہری نمی', labelEnglish: 'Hydration & Moisture', icon: '💧' },
  { id: 'detox', labelUrdu: 'گہری صفائی اور تیل کنٹرول', labelEnglish: 'Deep Detox', icon: '🌑' },
  { id: 'soothing', labelUrdu: 'سکون اور ٹھنڈک', labelEnglish: 'Soothing & Cooling', icon: '🌸' }
];

export const SKIN_CONCERNS = [
  { id: 'acne', labelUrdu: 'کیل مہاسے اور دانے', ids: [3, 17, 8, 16] },
  { id: 'brightening', labelUrdu: 'رنگ نکھارنا اور گلو', ids: [1, 6, 9, 10, 11, 20] },
  { id: 'dryness', labelUrdu: 'خشک جلد اور خارش', ids: [2, 5, 7, 12, 19] },
  { id: 'oil_control', labelUrdu: 'اضافی تیل اور مسام', ids: [8, 16, 3, 20] },
  { id: 'sensitive', labelUrdu: 'حساس اور الرجی والی جلد', ids: [2, 13, 18, 19, 12] }
];

export const ADMIN_CATEGORY_OPTIONS: StoreCategoryItem[] = [
  { id: 'brightening', labelEnglish: 'Skin Brightening & Glow', labelUrdu: 'رنگ گورا اور نکھار (وائٹننگ)', icon: '✨' },
  { id: 'acne', labelEnglish: 'Anti-Acne & Neem Care', labelUrdu: 'کیل مہاسے اور نیم کیئر', icon: '🍃' },
  { id: 'moisture', labelEnglish: 'Deep Moisture & Winter Care', labelUrdu: 'خشکی اور گہری نمی', icon: '💧' },
  { id: 'detox', labelEnglish: 'Charcoal & Pore Detox', labelUrdu: 'گہری صفائی اور تیل کنٹرول', icon: '🌑' },
  { id: 'soothing', labelEnglish: 'Refreshing & Floral Soothing', labelUrdu: 'سکون اور ٹھنڈک', icon: '🌸' },
  { id: 'soaps', labelEnglish: 'Herbal Soaps Department', labelUrdu: 'ہربل صابن (Soaps)', icon: '🧼' },
  { id: 'shampoos', labelEnglish: 'Miracle Shampoos', labelUrdu: 'ہربل شیمپوز (Shampoos)', icon: '🧴' },
  { id: 'oils', labelEnglish: 'Herbal Hair Oils', labelUrdu: 'ہیئر آئل اور تیل (Hair Oils)', icon: '🌿' },
  { id: 'hair', labelEnglish: 'Hair Care Range', labelUrdu: 'ہیئر کیئر رینج', icon: '💆‍♀️' },
  { id: 'skincare', labelEnglish: 'Skincare & Creams', labelUrdu: 'سکن کیئر اور کریم', icon: '✨' },
  { id: 'spray', labelEnglish: 'Rose Water & Facial Sprays', labelUrdu: 'عرق گلاب سپرے', icon: '🌹' },
];

