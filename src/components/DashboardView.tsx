import React from 'react';
import {
  Search,
  BarChart3,
  ImagePlus,
  Share2,
  Bookmark,
  ArrowUpRight,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { resolveProductImage } from '../constants/assets';
import {
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
} from '../constants/markets';
import type { MarketMode, ProductItem } from '../types';

export type ScreenId =
  | 'dashboard'
  | 'hunt'
  | 'detail'
  | 'calculator'
  | 'poster'
  | 'social'
  | 'integrations'
  | 'saved'
  | 'reports'
  | 'settings'
  | 'auth';

interface DashboardViewProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectProduct: (product: ProductItem, target: 'detail' | 'poster' | 'calculator') => void;
  activeMarket: MarketMode;
  onChangeMarket: (m: MarketMode) => void;
}

export function DashboardView({
  onNavigate,
  onSelectProduct,
  activeMarket,
  onChangeMarket,
}: DashboardViewProps) {
  const {
    products,
    savedProducts,
    posters,
    integrations,
    publishHistory,
    settings,
    exchangeRates,
  } = useWorkspace();

  const targetCurrency = settings.currency;
  const top5 = [...products]
    .sort((a, b) => b.winningScore - a.winningScore)
    .slice(0, 5);

  const highestDemand = [...products].sort((a, b) => b.demandScore - a.demandScore)[0];
  const lowestCompetition = [...products].sort((a, b) => a.competitionScore - b.competitionScore)[0];

  const socialCount = integrations.filter((i) => i.kind === 'social').length;

  const avgNetMargin = (() => {
    if (!top5.length) return 0;
    const sum = top5.reduce((acc, p) => {
      const costInCurrency = convertCurrency(p.supplierPrice, p.currency, targetCurrency, exchangeRates);
      const calc = calculateProfitBreakdown({
        originalCost: costInCurrency,
        profitMarginPct: settings.defaultProfitMargin,
        deliveryCharges: settings.freeDeliveryEnabled ? settings.defaultDeliveryFee : 0,
        adCost: settings.defaultAdCost,
        otherExpenses: settings.defaultOtherCost,
      });
      return acc + calc.markupProfitAmount;
    }, 0);
    return sum / top5.length;
  })();

  return (
    <div className="space-y-8">
      {/* Workspace Header & Market Toggle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            Global AI Product Hunter · {activeMarket === 'pakistan' ? 'Pakistan COD & Retail' : 'International Cross-Border'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
            Market Intelligence &amp; Winning Product Pipeline
          </h1>
        </div>

        <div className="inline-flex items-center p-1 bg-[#0D1627] border border-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => onChangeMarket('pakistan')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeMarket === 'pakistan'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Pakistan Market
          </button>
          <button
            type="button"
            onClick={() => onChangeMarket('global')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeMarket === 'global'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Global Market
          </button>
        </div>
      </div>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-slate-400">Researched Products</p>
          <p className="text-2xl font-bold text-white tabular-nums font-mono">{products.length}</p>
          <p className="text-xs text-emerald-400">
            {savedProducts.length} saved in shortlist
          </p>
        </div>
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-slate-400">Peak Demand Signal</p>
          <p className="text-2xl font-bold text-white tabular-nums font-mono">
            {highestDemand ? `${highestDemand.demandScore}/100` : '—'}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {highestDemand ? highestDemand.title : 'Run AI Hunt'}
          </p>
        </div>
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-slate-400">Lowest Competition</p>
          <p className="text-2xl font-bold text-white tabular-nums font-mono">
            {lowestCompetition ? `${lowestCompetition.competitionScore}/100` : '—'}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {lowestCompetition ? lowestCompetition.title : 'Run AI Hunt'}
          </p>
        </div>
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-slate-400">Avg. Markup ({settings.defaultProfitMargin}%)</p>
          <p className="text-2xl font-bold text-emerald-400 tabular-nums font-mono">
            {formatCurrency(avgNetMargin, targetCurrency)}
          </p>
          <p className="text-xs text-slate-400">
            {posters.length} posters · {socialCount} social links
          </p>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('hunt')}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Search className="w-4 h-4 shrink-0" />
          Start Product Hunting
        </button>
        <button
          type="button"
          onClick={() => {
            if (top5[0]) onSelectProduct(top5[0], 'detail');
            else onNavigate('hunt');
          }}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
          Analyze Market
        </button>
        <button
          type="button"
          onClick={() => {
            if (top5[0]) onSelectProduct(top5[0], 'poster');
            else onNavigate('poster');
          }}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <ImagePlus className="w-4 h-4 text-emerald-400 shrink-0" />
          Generate AI Poster
        </button>
        <button
          type="button"
          onClick={() => onNavigate('social')}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
          Connect Social Accounts
        </button>
        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className="col-span-2 sm:col-span-1 min-h-[48px] px-4 py-3 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Bookmark className="w-4 h-4 text-emerald-400 shrink-0" />
          View Saved Products
        </button>
      </div>

      {/* Top 5 Ranked Potential Winning Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-white">
              Top 5 Potential Winning Products
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Ranked by estimated demand velocity, competition gap, and profit margin potential.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hunt')}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 whitespace-nowrap"
          >
            All Results
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl divide-y divide-slate-800/80">
          {top5.map((product, index) => {
            const supplierInPref = convertCurrency(
              product.supplierPrice,
              product.currency,
              targetCurrency,
              exchangeRates
            );
            const calc = calculateProfitBreakdown({
              originalCost: supplierInPref,
              profitMarginPct: settings.defaultProfitMargin,
              deliveryCharges: 0,
              adCost: 0,
              otherExpenses: 0,
            });
            const imgSrc = resolveProductImage(product.imageKey, product.imageUrl);

            return (
              <div
                key={product.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#131F36]/40 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <span className="text-sm font-mono font-semibold text-slate-500 w-6 shrink-0 tabular-nums">
                    0{index + 1}
                  </span>
                  <img
                    src={imgSrc}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 sm:w-20 sm:h-15 rounded-xl object-cover bg-slate-900 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product, 'detail')}
                      className="text-left text-sm sm:text-base font-semibold text-white hover:text-emerald-400 transition-colors truncate block max-w-full"
                    >
                      {product.title}
                    </button>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.country}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.sources.slice(0, 3).join(' / ')}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 sm:gap-6">
                  <div className="flex items-center gap-5 text-xs">
                    <div>
                      <p className="text-slate-400">Supplier → Sell</p>
                      <p className="font-mono font-semibold text-white tabular-nums mt-0.5">
                        {formatCurrency(supplierInPref, targetCurrency)} →{' '}
                        <span className="text-emerald-400">
                          {formatCurrency(calc.sellingPrice, targetCurrency)}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Demand / Comp</p>
                      <p className="font-mono font-semibold text-slate-200 tabular-nums mt-0.5">
                        {product.demandScore} / {product.competitionScore}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Win Score</p>
                      <p className="font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
                        {product.winningScore}/100
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product, 'detail')}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#131F36] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                    >
                      AI Analysis
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product, 'poster')}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                    >
                      CREATE AI AD POSTER
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Global Overview + Recent Posters & Publishing Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Global Market Overview</h3>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Daily Reports
            </button>
          </div>
          <div className="divide-y divide-slate-800/80 text-sm">
            {[
              { region: 'Pakistan (PKR)', focus: 'COD Daily-Use & Kitchen Gadgets', momentum: 'High TikTok + Daraz velocity' },
              { region: 'United States (USD)', focus: 'Desk Tech & Ergonomic Wellness', momentum: 'Strong AOV · Higher Meta CPC' },
              { region: 'UAE & Saudi Arabia (AED/SAR)', focus: 'Beauty, Hydration & Home Decor', momentum: 'Low ad saturation · Fast urban delivery' },
              { region: 'United Kingdom & EU (GBP/EUR)', focus: 'Winter Comfort & Compact Living', momentum: 'Steady search growth (14d–30d)' },
            ].map((row) => (
              <div key={row.region} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-white">{row.region}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{row.focus}</p>
                </div>
                <span className="text-xs text-emerald-400 text-right">{row.momentum}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">
              Recent Ad Posters &amp; Publishing
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('social')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Social Queue
            </button>
          </div>

          {posters.length === 0 && publishHistory.length === 0 ? (
            <div className="py-8 text-center space-y-3 border-t border-slate-800/80">
              <p className="text-sm text-slate-400">
                No ad posters generated yet. Click CREATE AI AD POSTER on any product to build Urdu or English creatives.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (top5[0]) onSelectProduct(top5[0], 'poster');
                  else onNavigate('poster');
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                Create First Poster
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80 text-sm">
              {posters.slice(0, 3).map((poster) => (
                <div key={poster.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{poster.productTitle}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {poster.language.toUpperCase()} · {poster.format} · {poster.sellingPriceDisplay}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('saved')}
                    className="text-xs font-medium text-emerald-400 shrink-0"
                  >
                    Open
                  </button>
                </div>
              ))}
              {publishHistory.slice(0, 2).map((entry) => (
                <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{entry.productTitle}</p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {entry.platforms.join(', ')} · {entry.statusNote}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-amber-400 shrink-0">
                    {entry.status === 'published' ? 'Published' : 'Pending API'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
