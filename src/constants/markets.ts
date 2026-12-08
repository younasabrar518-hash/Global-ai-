export interface CountryConfig {
  name: string;
  code: string;
  currency: string;
  symbol: string;
  marketGroup: 'pakistan' | 'global';
}

export const SUPPORTED_COUNTRIES: CountryConfig[] = [
  { name: 'Pakistan', code: 'PK', currency: 'PKR', symbol: 'PKR ', marketGroup: 'pakistan' },
  { name: 'United States', code: 'US', currency: 'USD', symbol: '$', marketGroup: 'global' },
  { name: 'United Kingdom', code: 'UK', currency: 'GBP', symbol: '£', marketGroup: 'global' },
  { name: 'United Arab Emirates', code: 'UAE', currency: 'AED', symbol: 'AED ', marketGroup: 'global' },
  { name: 'Saudi Arabia', code: 'KSA', currency: 'SAR', symbol: 'SAR ', marketGroup: 'global' },
  { name: 'Canada', code: 'CA', currency: 'CAD', symbol: 'CA$', marketGroup: 'global' },
  { name: 'Australia', code: 'AU', currency: 'AUD', symbol: 'A$', marketGroup: 'global' },
  { name: 'Germany', code: 'DE', currency: 'EUR', symbol: '€', marketGroup: 'global' },
  { name: 'France', code: 'FR', currency: 'EUR', symbol: '€', marketGroup: 'global' },
  { name: 'Turkey', code: 'TR', currency: 'TRY', symbol: '₺', marketGroup: 'global' },
  { name: 'India', code: 'IN', currency: 'INR', symbol: '₹', marketGroup: 'global' },
  { name: 'China', code: 'CN', currency: 'CNY', symbol: '¥', marketGroup: 'global' },
  { name: 'Other countries', code: 'INTL', currency: 'USD', symbol: '$', marketGroup: 'global' },
];

export const PRODUCT_CATEGORIES: string[] = [
  'All Categories',
  'Mobile Gadgets',
  'Kitchen Gadgets',
  'Home Decor',
  'Winter Products',
  'Fashion',
  'Beauty and Personal Care',
  'Fitness Products',
  'Electronics',
  'Trending Daily Use Products',
  'Home Improvement',
  'Kids Products',
  'Other Trending Products',
];

export const RESEARCH_PLATFORMS: string[] = [
  'All Platforms',
  'TikTok',
  'Facebook Ads Library',
  'Google Trends',
  'YouTube',
  'Daraz',
  'Amazon',
  'AliExpress',
  'Other supported marketplaces',
];

export const FALLBACK_RATES_USD: Record<string, number> = {
  USD: 1,
  PKR: 278.5,
  GBP: 0.79,
  AED: 3.6725,
  SAR: 3.75,
  CAD: 1.4,
  AUD: 1.54,
  EUR: 0.94,
  TRY: 34.6,
  INR: 84.5,
  CNY: 7.24,
};

export function getCountryConfig(countryName: string): CountryConfig {
  return (
    SUPPORTED_COUNTRIES.find((c) => c.name === countryName) ??
    SUPPORTED_COUNTRIES[0]
  );
}

export function formatCurrency(amount: number, currency: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const zeroDecimal = currency === 'PKR' || currency === 'INR';
  const formatted = safeAmount.toLocaleString('en-US', {
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  });
  const symbols: Record<string, string> = {
    USD: '$',
    GBP: '£',
    EUR: '€',
    CAD: 'CA$',
    AUD: 'A$',
    TRY: '₺',
    INR: '₹',
    CNY: '¥',
    PKR: 'PKR ',
    AED: 'AED ',
    SAR: 'SAR ',
  };
  const prefix = symbols[currency] ?? `${currency} `;
  return `${prefix}${formatted}`;
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  ratesUsd: Record<string, number>
): number {
  if (fromCurrency === toCurrency) return amount;
  const fromRate = ratesUsd[fromCurrency] ?? FALLBACK_RATES_USD[fromCurrency] ?? 1;
  const toRate = ratesUsd[toCurrency] ?? FALLBACK_RATES_USD[toCurrency] ?? 1;
  const usdValue = amount / fromRate;
  return usdValue * toRate;
}

export interface ProfitCalculationResult {
  originalCost: number;
  profitMarginPct: number;
  markupProfitAmount: number;
  sellingPrice: number;
  grossProfit: number;
  deliveryCharges: number;
  adCost: number;
  otherExpenses: number;
  totalExpenses: number;
  estimatedNetProfit: number;
  netMarginOnRevenuePct: number;
}

export function calculateProfitBreakdown(params: {
  originalCost: number;
  profitMarginPct: number;
  deliveryCharges: number;
  adCost: number;
  otherExpenses: number;
}): ProfitCalculationResult {
  const originalCost = Math.max(0, Number(params.originalCost) || 0);
  const profitMarginPct = Math.max(0, Number(params.profitMarginPct) || 0);
  const deliveryCharges = Math.max(0, Number(params.deliveryCharges) || 0);
  const adCost = Math.max(0, Number(params.adCost) || 0);
  const otherExpenses = Math.max(0, Number(params.otherExpenses) || 0);

  // Selling Price = Original Product Cost + Margin % Profit
  const markupProfitAmount = originalCost * (profitMarginPct / 100);
  const sellingPrice = originalCost + markupProfitAmount;
  const grossProfit = sellingPrice - originalCost;
  const totalExpenses = deliveryCharges + adCost + otherExpenses;
  const estimatedNetProfit = grossProfit - totalExpenses;
  const netMarginOnRevenuePct =
    sellingPrice > 0 ? (estimatedNetProfit / sellingPrice) * 100 : 0;

  return {
    originalCost,
    profitMarginPct,
    markupProfitAmount,
    sellingPrice,
    grossProfit,
    deliveryCharges,
    adCost,
    otherExpenses,
    totalExpenses,
    estimatedNetProfit,
    netMarginOnRevenuePct,
  };
}
