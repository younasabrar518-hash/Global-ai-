import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  ExternalLink,
  Globe,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  PRODUCT_CATEGORIES,
  RESEARCH_PLATFORMS,
  SUPPORTED_COUNTRIES,
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
  getCountryConfig,
} from '../constants/markets';
import { resolveProductImage } from '../constants/assets';
import type { HuntFilters, MarketMode, ProductItem, ResearchPeriod } from '../types';

interface ProductHuntViewProps {
  activeMarket: MarketMode;
  onChangeMarket: (m: MarketMode) => void;
  onSelectProduct: (product: ProductItem, target: 'detail' | 'poster' | 'calculator') => void;
}

export function ProductHuntView({
  activeMarket,
  onChangeMarket,
  onSelectProduct,
}: ProductHuntViewProps) {
  const {
    products,
    setProducts,
    savedProducts,
    toggleSaveProduct,
    settings,
    exchangeRates,
    showToast,
  } = useWorkspace();

  const [filters, setFilters] = useState<HuntFilters>({
    market: activeMarket,
    country: activeMarket === 'pakistan' ? 'Pakistan' : settings.defaultCountry || 'United States',
    period: '14d',
    category: 'All Categories',
    minPrice: '',
    maxPrice: '',
    demandLevel: 'all',
    competitionLevel: 'all',
    minMarginPct: settings.defaultProfitMargin,
    platform: 'All Platforms',
    query: '',
  });

  const [showFilters, setShowFilters] = useState(true);
  const [loadingHunt, setLoadingHunt] = useState(false);
  const [huntError, setHuntError] = useState<string | null>(null);
  const [compareProduct, setCompareProduct] = useState<ProductItem | null>(null);

  const selectedCountryConfig = getCountryConfig(filters.country);

  const handleMarketSwitch = (nextMarket: MarketMode) => {
    onChangeMarket(nextMarket);
    setFilters((prev) => ({
      ...prev,
      market: nextMarket,
      country: nextMarket === 'pakistan' ? 'Pakistan' : prev.country === 'Pakistan' ? 'United States' : prev.country,
    }));
  };

  const runLiveAiHunt = async () => {
    setLoadingHunt(true);
    setHuntError(null);
    try {
      const resp = await fetch('/api/ai/hunt-products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market: activeMarket,
          country: filters.country,
          currency: selectedCountryConfig.currency,
          period: filters.period,
          category: filters.category,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          demandLevel: filters.demandLevel,
          competitionLevel: filters.competitionLevel,
          minMarginPct: filters.minMarginPct,
          platform: filters.platform,
          query: filters.query,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI product research request failed.');
      }
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
        showToast(`Researched ${data.products.length} products for ${filters.country}`);
      } else {
        throw new Error('No matching products returned. Try broadening category or price filters.');
      }
    } catch (err) {
      setHuntError(err instanceof Error ? err.message : 'Research request failed.');
    } finally {
      setLoadingHunt(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (filters.category !== 'All Categories' && p.category !== filters.category) return false;
        if (filters.platform !== 'All Platforms' && !p.sources.includes(filters.platform)) return false;
        if (filters.demandLevel === 'high' && p.demandScore < 75) return false;
        if (filters.demandLevel === 'medium' && (p.demandScore < 50 || p.demandScore >= 75)) return false;
        if (filters.competitionLevel === 'low' && p.competitionScore > 45) return false;
        if (filters.competitionLevel === 'medium' && (p.competitionScore <= 45 || p.competitionScore > 70)) return false;
        if (filters.query.trim()) {
          const q = filters.query.toLowerCase();
          const match =
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.overview.toLowerCase().includes(q);
          if (!match) return false;
        }
        const costInTarget = convertCurrency(
          p.supplierPrice,
          p.currency,
          selectedCountryConfig.currency,
          exchangeRates
        );
        const sellInTarget = costInTarget * (1 + filters.minMarginPct / 100);
        if (filters.minPrice && sellInTarget < Number(filters.minPrice)) return false;
        if (filters.maxPrice && sellInTarget > Number(filters.maxPrice)) return false;
        return true;
      })
      .sort((a, b) => b.winningScore - a.winningScore);
  }, [products, filters, selectedCountryConfig.currency, exchangeRates]);

  return (
    <div className="space-y-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            AI Product Hunting Engine · Google Search Grounded
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Discover Trending &amp; Winning Products
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-[#0D1627] border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => handleMarketSwitch('pakistan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMarket === 'pakistan' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pakistan Market
            </button>
            <button
              type="button"
              onClick={() => handleMarketSwitch('global')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMarket === 'global' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Global Market
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0D1627] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2 hover:bg-[#131F36]"
          >
            <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>
      </div>

      {/* Research Filters Panel */}
      {showFilters ? (
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Target Country</span>
              <select
                value={filters.country}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setFilters((p) => ({ ...p, country: nextCountry }));
                  onChangeMarket(nextCountry === 'Pakistan' ? 'pakistan' : 'global');
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.currency})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Product Category</span>
              <select
                value={filters.category}
                onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Research Platform</span>
              <select
                value={filters.platform}
                onChange={(e) => setFilters((p) => ({ ...p, platform: e.target.value }))}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-emerald-500"
              >
                {RESEARCH_PLATFORMS.map((plat) => (
                  <option key={plat} value={plat}>
                    {plat}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Research Period</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#070D19] border border-slate-800 rounded-xl min-h-[42px]">
                {(['7d', '14d', '30d'] as ResearchPeriod[]).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, period }))}
                    className={`rounded-lg text-xs font-semibold transition-colors ${
                      filters.period === period
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {period === '7d' ? '7 Days' : period === '14d' ? '14 Days' : '30 Days'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Demand Level</span>
              <select
                value={filters.demandLevel}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    demandLevel: e.target.value as HuntFilters['demandLevel'],
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-xs"
              >
                <option value="all">All Demand</option>
                <option value="high">High (75+)</option>
                <option value="medium">Medium (50–74)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Competition Level</span>
              <select
                value={filters.competitionLevel}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    competitionLevel: e.target.value as HuntFilters['competitionLevel'],
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-xs"
              >
                <option value="all">All Competition</option>
                <option value="low">Low (≤ 45)</option>
                <option value="medium">Moderate (46–70)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Min Price ({selectedCountryConfig.currency})</span>
              <input
                type="number"
                value={filters.minPrice}
                onChange={(e) => setFilters((p) => ({ ...p, minPrice: e.target.value }))}
                placeholder="0"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-xs tabular-nums"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Max Price ({selectedCountryConfig.currency})</span>
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
                placeholder="Any"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-slate-100 text-xs tabular-nums"
              />
            </label>

            <label className="col-span-2 sm:col-span-1 space-y-1 text-xs">
              <span className="text-slate-400">Profit Margin %</span>
              <input
                type="number"
                min={0}
                max={300}
                value={filters.minMarginPct}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, minMarginPct: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-emerald-400 font-mono text-xs tabular-nums"
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.query}
                onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
                placeholder="Search niche or product keyword (e.g. winter heater, kitchen organizer, car gadget)..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="button"
              disabled={loadingHunt}
              onClick={runLiveAiHunt}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              {loadingHunt ? 'Researching Live Signals...' : `Run AI Hunt (${filters.country})`}
            </button>
          </div>
        </div>
      ) : null}

      {huntError ? (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
          {huntError}
        </div>
      ) : null}

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Showing <strong className="text-white tabular-nums">{filteredProducts.length}</strong> ranked opportunities in{' '}
          <strong className="text-emerald-400">{selectedCountryConfig.name} ({selectedCountryConfig.currency})</strong>
        </span>
        <span>
          Note: Demand scores reflect estimated market interest signals, not verified private store order counts.
        </span>
      </div>

      {/* Loading Skeletons */}
      {loadingHunt ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-4 animate-pulse">
              <div className="aspect-[4/3] rounded-xl bg-slate-800/70" />
              <div className="h-5 bg-slate-800/70 rounded w-3/4" />
              <div className="h-4 bg-slate-800/50 rounded w-1/2" />
              <div className="h-10 bg-slate-800/60 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-semibold text-white">No local matches for current filters</p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Click Run AI Hunt to search live web signals for {filters.category} in {filters.country}, or reset filters.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={runLiveAiHunt}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Run AI Hunt Now
            </button>
            <button
              type="button"
              onClick={() =>
                setFilters((p) => ({
                  ...p,
                  category: 'All Categories',
                  platform: 'All Platforms',
                  demandLevel: 'all',
                  competitionLevel: 'all',
                  minPrice: '',
                  maxPrice: '',
                  query: '',
                }))
              }
              className="px-4 py-2.5 rounded-xl bg-[#131F36] border border-slate-700 text-slate-200 text-xs font-medium"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProducts.map((product, index) => {
            const isSaved = savedProducts.some((s) => s.id === product.id);
            const supplierConv = convertCurrency(
              product.supplierPrice,
              product.currency,
              selectedCountryConfig.currency,
              exchangeRates
            );
            const marketSellConv = convertCurrency(
              product.marketSellingPrice,
              product.currency,
              selectedCountryConfig.currency,
              exchangeRates
            );
            const calc = calculateProfitBreakdown({
              originalCost: supplierConv,
              profitMarginPct: filters.minMarginPct,
              deliveryCharges: settings.freeDeliveryEnabled ? settings.defaultDeliveryFee : 0,
              adCost: settings.defaultAdCost,
              otherExpenses: settings.defaultOtherCost,
            });
            const imgSrc = resolveProductImage(product.imageKey, product.imageUrl);

            return (
              <article
                key={product.id}
                className="bg-[#0D1627] border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#070D19]/90 via-[#070D19]/40 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {index < 5 ? `Top #${index + 1} · ` : ''}Win Score {product.winningScore}/100
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSaveProduct(product)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save product'}
                        className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-[#070D19]/80 border border-slate-700 text-slate-100 flex items-center gap-1 hover:border-emerald-500 transition-colors"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        <span className="text-[11px]">{isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 truncate">
                        {product.category} · {product.sources.slice(0, 3).join(' / ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product, 'detail')}
                        className="text-left text-base font-semibold text-white hover:text-emerald-400 transition-colors leading-snug"
                      >
                        {product.title}
                      </button>
                    </div>

                    {/* Clean Pricing & Margin Grid (Hairline separated, no nested cards) */}
                    <div className="border-t border-slate-800/80 pt-3 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Supplier Cost</p>
                        <p className="font-mono font-semibold text-white tabular-nums mt-0.5">
                          {formatCurrency(supplierConv, selectedCountryConfig.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Market Avg. Price</p>
                        <p className="font-mono font-semibold text-slate-200 tabular-nums mt-0.5">
                          {formatCurrency(marketSellConv, selectedCountryConfig.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Your Price (+{filters.minMarginPct}%)</p>
                        <p className="font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                          {formatCurrency(calc.sellingPrice, selectedCountryConfig.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Gross Profit / Unit</p>
                        <p className="font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                          +{formatCurrency(calc.grossProfit, selectedCountryConfig.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-xs">
                      <span className="text-slate-300 tabular-nums">
                        Est. Demand <strong className="text-white font-mono">{product.demandScore}/100</strong>
                      </span>
                      <span className="text-slate-300 tabular-nums">
                        Competition <strong className="text-white font-mono">{product.competitionScore}/100</strong>
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 space-y-1">
                      <p className="text-emerald-400 font-medium">{product.trendGrowth}</p>
                      <p className="truncate">{product.availability}</p>
                    </div>

                    {product.groundingSources && product.groundingSources.length > 0 ? (
                      <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                        {product.groundingSources.slice(0, 2).map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 hover:text-emerald-400 truncate max-w-[180px]"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="p-4 pt-0 space-y-2">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product, 'poster')}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-wide transition-colors"
                  >
                    CREATE AI AD POSTER
                  </button>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product, 'detail')}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-[#131F36] hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors"
                    >
                      AI Analysis
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product, 'calculator')}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-[#131F36] hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors"
                    >
                      Profit Calc
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareProduct(product)}
                      className="min-h-[40px] px-2 py-2 rounded-xl bg-[#131F36] hover:bg-slate-800 text-slate-200 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      Compare
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cross-Country Product Comparison Sheet */}
      {compareProduct ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="w-full max-w-2xl bg-[#0D1627] border border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-emerald-400">Cross-Country Market Comparison</p>
                <h3 className="text-lg font-semibold text-white mt-0.5">{compareProduct.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareProduct(null)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#131F36] text-xs font-medium text-slate-200"
              >
                Close
              </button>
            </div>

            {compareProduct.countryComparison && compareProduct.countryComparison.length > 0 ? (
              <div className="overflow-x-auto border-t border-slate-800 pt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800">
                      <th className="py-2 pr-3 font-medium">Country</th>
                      <th className="py-2 px-3 font-medium text-right">Est. Retail</th>
                      <th className="py-2 px-3 font-medium text-right">Demand</th>
                      <th className="py-2 px-3 font-medium text-right">Comp.</th>
                      <th className="py-2 pl-3 font-medium">Market Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {compareProduct.countryComparison.map((row) => (
                      <tr key={row.country}>
                        <td className="py-3 pr-3 font-medium text-white">{row.country}</td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-400 tabular-nums">
                          {formatCurrency(row.estimatedRetailPrice, row.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-200 tabular-nums">
                          {row.demandScore}/100
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">
                          {row.competitionScore}/100
                        </td>
                        <td className="py-3 pl-3 text-slate-400">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Open AI Analysis on this product to generate a 5-country demand matrix.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
