import type { ProductItem } from '../types';

export const STUDIO_ASSET_MAP: Record<string, string> = {
  smart_bottle: '/src/assets/images/product_smart_bottle_1796463476199.jpg',
  mini_blender: '/src/assets/images/product_mini_blender_1796463476073.jpg',
  mag_charger: '/src/assets/images/product_mag_charger_1796463476073.jpg',
  neck_massager: '/src/assets/images/product_neck_massager_1796463477379.jpg',
  galaxy_lamp: '/src/assets/images/product_galaxy_lamp_1796463476081.jpg',
  facial_cleanser: '/src/assets/images/product_facial_cleanser_1796463478534.jpg',
};

export function resolveProductImage(imageKey: string, explicitUrl?: string): string {
  if (explicitUrl && (explicitUrl.startsWith('/src/assets/') || explicitUrl.startsWith('https://'))) {
    return explicitUrl;
  }
  return STUDIO_ASSET_MAP[imageKey] ?? STUDIO_ASSET_MAP.smart_bottle;
}

export const BASELINE_CATALOG: ProductItem[] = [
  {
    id: 'prod-smart-led-bottle',
    title: 'Smart LED Temperature Insulated Bottle (500ml)',
    category: 'Trending Daily Use Products',
    country: 'Pakistan',
    currency: 'PKR',
    supplierPrice: 1000,
    marketSellingPrice: 1850,
    demandScore: 88,
    competitionScore: 44,
    winningScore: 86,
    trendGrowth: '+34% search velocity (14d)',
    sources: ['TikTok', 'Daraz', 'Google Trends', 'AliExpress'],
    availability: 'In Stock (Wholesale & Local)',
    imageKey: 'smart_bottle',
    overview:
      'Double-wall 304 stainless steel vacuum flask with touch-activated LED lid thermometer. Strong gifting and office/student utility across Lahore, Karachi, Islamabad, and Gulf markets.',
    benefits: [
      'Instant touch LED water temperature display',
      'Keeps beverages hot or cold up to 12 hours',
      'Food-grade 304 stainless steel leak-proof build',
      'Compact 500ml fit for car cup holders and gym bags',
    ],
    demandBasis:
      'Estimated demand index derived from category trend velocity and marketplace listing density; not verified merchant sales data.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'High Potential',
    recommendationReason:
      'Low landed cost in PKR allows healthy 20%+ margin even with COD courier fees, paired with high visual demo value on short video.',
    countryComparison: [
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 1850, demandScore: 88, competitionScore: 44, notes: 'High COD impulse buy for office & students' },
      { country: 'United Arab Emirates', currency: 'AED', estimatedRetailPrice: 49, demandScore: 82, competitionScore: 51, notes: 'Strong summer hydration gifting demand' },
      { country: 'United States', currency: 'USD', estimatedRetailPrice: 24.99, demandScore: 76, competitionScore: 68, notes: 'Higher ad CPC; bundle recommended' },
    ],
  },
  {
    id: 'prod-portable-usb-blender',
    title: 'Cordless USB-C Portable Smoothie Blender (400ml)',
    category: 'Kitchen Gadgets',
    country: 'Pakistan',
    currency: 'PKR',
    supplierPrice: 2150,
    marketSellingPrice: 3600,
    demandScore: 91,
    competitionScore: 52,
    winningScore: 84,
    trendGrowth: '+41% video engagement (7d)',
    sources: ['TikTok', 'Facebook Ads Library', 'Daraz', 'Amazon'],
    availability: 'Ready to Ship (Multiple Suppliers)',
    imageKey: 'mini_blender',
    overview:
      'Rechargeable 6-blade personal juicer cup with USB-C fast charging and self-cleaning cycle. Proven short-form video hook showing ice and fruit blending on the go.',
    benefits: [
      '6 stainless steel blades crush ice and frozen fruit',
      'USB-C rechargeable battery for 12+ blends per charge',
      'BPA-free shatterproof cup with leak-proof sports lid',
      'One-button self-cleaning in 30 seconds',
    ],
    demandBasis:
      'Estimated demand index from TikTok creative frequency and search interest signals; not verified unit order counts.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'High Potential',
    recommendationReason:
      'Clear 3-second visual hook ideal for Urdu/English video ads and strong perceived value for fitness and family kitchens.',
    countryComparison: [
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 3600, demandScore: 91, competitionScore: 52, notes: 'Top performer in Karachi & Lahore fitness segments' },
      { country: 'Saudi Arabia', currency: 'SAR', estimatedRetailPrice: 89, demandScore: 87, competitionScore: 48, notes: 'Strong year-round smoothie demand' },
      { country: 'United Kingdom', currency: 'GBP', estimatedRetailPrice: 27.99, demandScore: 84, competitionScore: 61, notes: 'High conversion with desk-routine UGC' },
    ],
  },
  {
    id: 'prod-3in1-mag-dock',
    title: 'Foldable 3-in-1 Magnetic Wireless Charging Stand',
    category: 'Mobile Gadgets',
    country: 'United States',
    currency: 'USD',
    supplierPrice: 13.5,
    marketSellingPrice: 38.99,
    demandScore: 86,
    competitionScore: 49,
    winningScore: 83,
    trendGrowth: '+28% search interest (30d)',
    sources: ['Amazon', 'TikTok', 'Google Trends', 'AliExpress'],
    availability: 'Global Air Express (5–9 days)',
    imageKey: 'mag_charger',
    overview:
      'Anodized foldable travel charger simultaneously powering phone, smartwatch, and wireless earbuds via single USB-C cable.',
    benefits: [
      'Charges phone, watch, and earbuds from one compact dock',
      'Folds flat to fit effortlessly inside travel pouches',
      '15W fast magnetic alignment with thermal protection',
      'Weighted aluminum hinge doubles as vertical desk stand',
    ],
    demandBasis:
      'Estimated demand index based on accessory trend momentum and ad library longevity; not verified order figures.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'High Potential',
    recommendationReason:
      'Strong AOV and low return rate when positioned as a clutter-free desk & travel upgrade.',
    countryComparison: [
      { country: 'United States', currency: 'USD', estimatedRetailPrice: 38.99, demandScore: 86, competitionScore: 49, notes: 'High repeat gifting & remote-worker appeal' },
      { country: 'United Kingdom', currency: 'GBP', estimatedRetailPrice: 31.99, demandScore: 83, competitionScore: 46, notes: 'Favorable margin after VAT' },
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 6900, demandScore: 74, competitionScore: 31, notes: 'Lower competition in premium smartphone segment' },
    ],
  },
  {
    id: 'prod-heated-neck-massager',
    title: 'Cordless Heated Smart Neck & Shoulder Massager',
    category: 'Fitness Products',
    country: 'United Kingdom',
    currency: 'GBP',
    supplierPrice: 14.2,
    marketSellingPrice: 39.99,
    demandScore: 84,
    competitionScore: 38,
    winningScore: 87,
    trendGrowth: '+37% seasonal lift (14d)',
    sources: ['Facebook Ads Library', 'YouTube', 'Amazon', 'Google Trends'],
    availability: 'UK/EU & China Warehouses',
    imageKey: 'neck_massager',
    overview:
      'Ergonomic U-shaped cordless neck pulse and constant-heat relaxation device designed for office professionals, drivers, and winter comfort.',
    benefits: [
      '42°C soothing constant heat eases stiff neck muscles',
      'Multiple pulse modes with adjustable intensity',
      'Lightweight cordless design for desk, car, or sofa use',
      'Quiet motor with 15-minute auto safety shutoff',
    ],
    demandBasis:
      'Estimated demand index synthesized from search trends and ad longevity; not verified sales counts.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'High Potential',
    recommendationReason:
      'Solves an urgent daily pain point (screen posture & winter stiffness) with low competition relative to demand.',
    countryComparison: [
      { country: 'United Kingdom', currency: 'GBP', estimatedRetailPrice: 39.99, demandScore: 84, competitionScore: 38, notes: 'Strong Q4–Q1 winter wellness demand' },
      { country: 'Germany', currency: 'EUR', estimatedRetailPrice: 44.9, demandScore: 81, competitionScore: 35, notes: 'High trust with clear safety specs' },
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 5400, demandScore: 79, competitionScore: 29, notes: 'Untapped niche for gift & parent care ads' },
    ],
  },
  {
    id: 'prod-crystal-nebula-lamp',
    title: 'Warm Walnut Crystal Ambient Night Lamp',
    category: 'Home Decor',
    country: 'United Arab Emirates',
    currency: 'AED',
    supplierPrice: 22,
    marketSellingPrice: 79,
    demandScore: 82,
    competitionScore: 33,
    winningScore: 85,
    trendGrowth: '+29% gifting searches (14d)',
    sources: ['TikTok', 'Google Trends', 'AliExpress', 'YouTube'],
    availability: 'In Stock (Low MOQ)',
    imageKey: 'galaxy_lamp',
    overview:
      '3D laser-etched K9 crystal sphere resting on a warm walnut USB LED base. High perceived luxury value for bedroom ambiance and couple/family gifts.',
    benefits: [
      'Optical K9 crystal sphere on genuine walnut-finish base',
      'Warm 3000K glare-free ambient glow for bedrooms',
      'USB-powered low-energy LED with inline switch',
      'Ready-to-gift aesthetic for birthdays and home decor',
    ],
    demandBasis:
      'Estimated demand index from decor video engagement and search interest; not actual verified sales.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'High Potential',
    recommendationReason:
      'Wide markup gap between landed cost and perceived gift value, with very low ad saturation.',
    countryComparison: [
      { country: 'United Arab Emirates', currency: 'AED', estimatedRetailPrice: 79, demandScore: 82, competitionScore: 33, notes: 'Strong boutique gifting conversion' },
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 2450, demandScore: 85, competitionScore: 36, notes: 'High click-through on room makeover reels' },
      { country: 'Canada', currency: 'CAD', estimatedRetailPrice: 34.99, demandScore: 78, competitionScore: 41, notes: 'Steady evergreen home decor niche' },
    ],
  },
  {
    id: 'prod-sonic-facial-brush',
    title: 'Waterproof Silicone Sonic Facial Cleansing Brush',
    category: 'Beauty and Personal Care',
    country: 'Saudi Arabia',
    currency: 'SAR',
    supplierPrice: 26,
    marketSellingPrice: 95,
    demandScore: 79,
    competitionScore: 47,
    winningScore: 78,
    trendGrowth: '+22% beauty searches (30d)',
    sources: ['TikTok', 'Facebook Ads Library', 'Amazon'],
    availability: 'In Stock (Private Label Ready)',
    imageKey: 'facial_cleanser',
    overview:
      'IPX7 waterproof medical-grade silicone facial brush with multi-speed sonic vibration for gentle daily pore cleansing.',
    benefits: [
      'Ultra-soft medical-grade silicone bristles gentle on skin',
      'IPX7 waterproof housing safe for daily shower routine',
      'Multi-speed sonic pulses remove daily oil and makeup',
      'Long-life rechargeable battery lasts weeks per charge',
    ],
    demandBasis:
      'Estimated demand index from beauty category trends; not verified sales counts.',
    dataOrigin: 'baseline_catalog',
    aiRecommendation: 'Medium Potential',
    recommendationReason:
      'Strong margin potential in Gulf and Pakistan skincare markets, though creative angles must emphasize hygiene and gentle care.',
    countryComparison: [
      { country: 'Saudi Arabia', currency: 'SAR', estimatedRetailPrice: 95, demandScore: 79, competitionScore: 47, notes: 'High skincare basket size' },
      { country: 'Pakistan', currency: 'PKR', estimatedRetailPrice: 2800, demandScore: 77, competitionScore: 42, notes: 'Performs best with Urdu tutorial demo' },
      { country: 'Turkey', currency: 'TRY', estimatedRetailPrice: 690, demandScore: 74, competitionScore: 45, notes: 'Consistent personal care demand' },
    ],
  },
];
