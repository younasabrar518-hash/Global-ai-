export type MarketMode = 'pakistan' | 'global';

export type ResearchPeriod = '7d' | '14d' | '30d';

export type AdLanguage = 'urdu' | 'english' | 'roman_urdu';

export type PosterFormat = 'fb_post' | 'ig_post' | 'ig_story' | 'fb_story' | 'banner';

export type RecommendationTier = 'High Potential' | 'Medium Potential' | 'Low Potential';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface CountryComparisonItem {
  country: string;
  currency: string;
  estimatedRetailPrice: number;
  demandScore: number;
  competitionScore: number;
  notes: string;
}

export interface ProductItem {
  id: string;
  title: string;
  category: string;
  country: string;
  currency: string;
  supplierPrice: number;
  marketSellingPrice: number;
  demandScore: number;
  competitionScore: number;
  winningScore: number;
  trendGrowth: string;
  sources: string[];
  availability: string;
  imageKey: string;
  imageUrl?: string;
  overview: string;
  benefits: string[];
  demandBasis: string;
  dataOrigin: 'live_ai_search' | 'baseline_catalog' | 'imported_store';
  groundingSources?: GroundingSource[];
  countryComparison?: CountryComparisonItem[];
  aiRecommendation?: RecommendationTier;
  recommendationReason?: string;
}

export interface ProductAnalysis {
  productId: string;
  overview: string;
  marketDemand: string;
  competitionAnalysis: string;
  recentTrendSignals: string[];
  countryWiseDemand: CountryComparisonItem[];
  advertisingPotential: string;
  potentialRisks: string[];
  winningScore: number;
  recommendation: RecommendationTier;
  recommendationReasons: string[];
  groundingSources: GroundingSource[];
}

export interface PosterDraft {
  id?: string;
  productId: string;
  productTitle: string;
  language: AdLanguage;
  format: PosterFormat;
  templateId: string;
  headline: string;
  subheadline: string;
  benefits: string[];
  ctaText: string;
  sellingPriceDisplay: string;
  originalCostDisplay: string;
  currency: string;
  codEnabled: boolean;
  freeDeliveryEnabled: boolean;
  whatsappNumber: string;
  bgTheme: string;
  imageUrl: string;
  socialCaption?: string;
  hashtags?: string[];
}

export interface DailyReportItem {
  id?: string;
  country: string;
  categories: string[];
  summary: string;
  trendingItems: string[];
  risingDemandItems: string[];
  lowCompetitionItems: string[];
  seasonalOpportunities: string[];
  pakistanHighlights: string;
  globalHighlights: string;
  groundingSources: string[];
  createdAt?: string;
}

export interface UserSettings {
  displayName: string;
  defaultMarket: MarketMode;
  defaultCountry: string;
  currency: string;
  defaultProfitMargin: number;
  preferredCategories: string[];
  preferredPlatforms: string[];
  defaultAdLanguage: AdLanguage;
  whatsappNumber: string;
  codEnabled: boolean;
  freeDeliveryEnabled: boolean;
  defaultDeliveryFee: number;
  defaultAdCost: number;
  defaultOtherCost: number;
  dailyReportEnabled: boolean;
  priceAlertEnabled: boolean;
}

export interface IntegrationRecord {
  id: string;
  kind: 'website' | 'supplier' | 'social';
  platform: string;
  label: string;
  urlOrHandle: string;
  status: 'pending_oauth' | 'configured' | 'api_pending' | 'disconnected';
  autoCaption: boolean;
  scheduleEnabled: boolean;
}

export interface PublishHistoryEntry {
  id: string;
  posterId: string;
  productTitle: string;
  platforms: string[];
  caption: string;
  hashtags: string[];
  scheduledFor: string;
  status: 'approved_pending_api' | 'scheduled_pending_api' | 'published' | 'failed';
  statusNote: string;
  createdAt?: string;
}

export interface HuntFilters {
  market: MarketMode;
  country: string;
  period: ResearchPeriod;
  category: string;
  minPrice: string;
  maxPrice: string;
  demandLevel: 'all' | 'high' | 'medium';
  competitionLevel: 'all' | 'low' | 'medium';
  minMarginPct: number;
  platform: string;
  query: string;
}
