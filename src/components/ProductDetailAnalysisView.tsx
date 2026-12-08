import React, { useState } from 'react';
import { ArrowLeft, Sparkles, ExternalLink, Bookmark } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { resolveProductImage } from '../constants/assets';
import {
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
} from '../constants/markets';
import type { ProductAnalysis, ProductItem } from '../types';

interface ProductDetailAnalysisViewProps {
  product: ProductItem;
  onBack: () => void;
  onCreatePoster: (product: ProductItem) => void;
  onOpenCalculator: (product: ProductItem) => void;
}

export function ProductDetailAnalysisView({
  product,
  onBack,
  onCreatePoster,
  onOpenCalculator,
}: ProductDetailAnalysisViewProps) {
  const { settings, exchangeRates, savedProducts, toggleSaveProduct } = useWorkspace();
  const [analysis, setAnalysis] = useState<ProductAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSaved = savedProducts.some((s) => s.id === product.id);
  const targetCurrency = settings.currency;
  const costInTarget = convertCurrency(
    product.supplierPrice,
    product.currency,
    targetCurrency,
    exchangeRates
  );
  const marketSellInTarget = convertCurrency(
    product.marketSellingPrice,
    product.currency,
    targetCurrency,
    exchangeRates
  );
  const calc = calculateProfitBreakdown({
    originalCost: costInTarget,
    profitMarginPct: settings.defaultProfitMargin,
    deliveryCharges: settings.freeDeliveryEnabled ? settings.defaultDeliveryFee : 0,
    adCost: settings.defaultAdCost,
    otherExpenses: settings.defaultOtherCost,
  });

  const runDeepAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product, targetCountry: settings.defaultCountry }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Analysis failed.');
      setAnalysis(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run AI analysis.');
    } finally {
      setLoading(false);
    }
  };

  const activeTier = analysis?.recommendation ?? product.aiRecommendation ?? 'High Potential';
  const tierColor =
    activeTier === 'High Potential'
      ? 'text-emerald-400'
      : activeTier === 'Medium Potential'
        ? 'text-amber-400'
        : 'text-red-400';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0D1627] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2 hover:bg-[#131F36]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Results
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSaveProduct(product)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0D1627] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'text-emerald-400 fill-emerald-400' : ''}`} />
            {isSaved ? 'Saved' : 'Save Product'}
          </button>
          <button
            type="button"
            onClick={() => onOpenCalculator(product)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#131F36] border border-slate-700 text-xs font-medium text-slate-100"
          >
            Profit Calculator
          </button>
          <button
            type="button"
            onClick={() => onCreatePoster(product)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
          >
            CREATE AI AD POSTER
          </button>
        </div>
      </div>

      {/* Product Overview Hero */}
      <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5">
          <img
            src={resolveProductImage(product.imageKey, product.imageUrl)}
            alt={product.title}
            referrerPolicy="no-referrer"
            className="w-full h-64 lg:h-full object-cover rounded-xl bg-slate-900"
          />
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <p className="text-xs text-slate-400">
              {product.category} · {product.country} · {product.sources.join(' / ')}
            </p>
            <h1 className="text-2xl font-bold text-white">{product.title}</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {analysis?.overview || product.overview}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-800/80 pt-4 text-xs">
            <div>
              <p className="text-slate-400">Supplier Price</p>
              <p className="text-base font-mono font-semibold text-white tabular-nums mt-0.5">
                {formatCurrency(costInTarget, targetCurrency)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Market Selling</p>
              <p className="text-base font-mono font-semibold text-slate-200 tabular-nums mt-0.5">
                {formatCurrency(marketSellInTarget, targetCurrency)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Your Price (+{settings.defaultProfitMargin}%)</p>
              <p className="text-base font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                {formatCurrency(calc.sellingPrice, targetCurrency)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Winning Score</p>
              <p className="text-base font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
                {analysis?.winningScore ?? product.winningScore}/100
              </p>
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">AI Recommendation</p>
              <p className={`text-sm font-bold ${tierColor}`}>{activeTier}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {product.demandBasis}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={runDeepAnalysis}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Analyzing Market...' : analysis ? 'Refresh Deep AI Analysis' : 'Run Deep AI Analysis'}
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {/* Detailed AI Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Market Demand &amp; Competition</h2>
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <div>
              <p className="text-xs font-semibold text-emerald-400 mb-1">Market Demand ({product.demandScore}/100)</p>
              <p>
                {analysis?.marketDemand ||
                  `Estimated demand index stands at ${product.demandScore}/100 (${product.trendGrowth}). Run Deep AI Analysis for real-time search grounding across ${settings.defaultCountry}.`}
              </p>
            </div>
            <div className="border-t border-slate-800/80 pt-3">
              <p className="text-xs font-semibold text-slate-200 mb-1">Competition Analysis ({product.competitionScore}/100)</p>
              <p>
                {analysis?.competitionAnalysis ||
                  `Current competition saturation index is ${product.competitionScore}/100 across ${product.sources.join(', ')}.`}
              </p>
            </div>
            <div className="border-t border-slate-800/80 pt-3">
              <p className="text-xs font-semibold text-slate-200 mb-1">Advertising Potential</p>
              <p>
                {analysis?.advertisingPotential ||
                  'High short-video demonstration clarity. Effective with before/after hooks, Cash on Delivery trust lines, and localized Urdu/English captions.'}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">
            Recommendation Reasoning &amp; Potential Risks
          </h2>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-emerald-400 mb-2">
                Why {activeTier}
              </p>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                {(analysis?.recommendationReasons?.length
                  ? analysis.recommendationReasons
                  : [product.recommendationReason || 'Healthy margin buffer after estimated COD courier fees.']
                ).map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-800/80 pt-3">
              <p className="text-xs font-semibold text-amber-400 mb-2">Potential Risks to Watch</p>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                {(analysis?.potentialRisks?.length
                  ? analysis.potentialRisks
                  : [
                      'Verify supplier packaging durability to prevent COD return-to-origin (RTO) damage.',
                      'Confirm landed import shipping fees before scaling paid ad budgets.',
                    ]
                ).map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>

            {analysis?.recentTrendSignals?.length ? (
              <div className="border-t border-slate-800/80 pt-3">
                <p className="text-xs font-semibold text-slate-200 mb-2">Recent Trend Signals</p>
                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {analysis.recentTrendSignals.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Country-Wise Demand Matrix */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Country-Wise Demand &amp; Price Benchmark</h2>
          <span className="text-xs text-slate-400">Net Est. Profit in {targetCurrency}: {formatCurrency(calc.estimatedNetProfit, targetCurrency)}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3 font-medium">Country</th>
                <th className="py-2 px-3 font-medium text-right">Est. Retail Price</th>
                <th className="py-2 px-3 font-medium text-right">Demand Score</th>
                <th className="py-2 px-3 font-medium text-right">Competition</th>
                <th className="py-2 pl-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(analysis?.countryWiseDemand?.length
                ? analysis.countryWiseDemand
                : product.countryComparison || []
              ).map((c) => (
                <tr key={c.country}>
                  <td className="py-3 pr-3 font-medium text-white">{c.country}</td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-400 tabular-nums">
                    {formatCurrency(c.estimatedRetailPrice, c.currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-200 tabular-nums">
                    {c.demandScore}/100
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">
                    {c.competitionScore}/100
                  </td>
                  <td className="py-3 pl-3 text-slate-400">{c.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {analysis?.groundingSources?.length ? (
          <div className="border-t border-slate-800/80 pt-3 flex flex-wrap gap-3 text-xs text-slate-400">
            {analysis.groundingSources.map((src) => (
              <a
                key={src.uri}
                href={src.uri}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-emerald-400"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {src.title}
              </a>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
