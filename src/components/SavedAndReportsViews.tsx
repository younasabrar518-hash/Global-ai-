import React, { useState } from 'react';
import {
  Bookmark,
  Download,
  ExternalLink,
  FileText,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { resolveProductImage } from '../constants/assets';
import {
  PRODUCT_CATEGORIES,
  SUPPORTED_COUNTRIES,
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
} from '../constants/markets';
import { exportPosterToPng } from '../utils/posterCanvas';
import type { DailyReportItem, PosterDraft, ProductItem } from '../types';

export function SavedProductsView({
  onSelectProduct,
  onEditPoster,
  onPublishPoster,
}: {
  onSelectProduct: (product: ProductItem, target: 'detail' | 'poster') => void;
  onEditPoster: (poster: PosterDraft) => void;
  onPublishPoster: (poster: PosterDraft) => void;
}) {
  const {
    savedProducts,
    toggleSaveProduct,
    posters,
    deletePoster,
    settings,
    exchangeRates,
    showToast,
  } = useWorkspace();

  const [compareIds, setCompareIds] = useState<string[]>([]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-4)
    );
  };

  const comparedList = savedProducts.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-xs font-medium text-emerald-400">
          Shortlist, Multi-Product Comparison &amp; Creative Library
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Saved Products &amp; Ad Posters
        </h1>
      </div>

      {/* Saved Products Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Saved Winning Products ({savedProducts.length})
          </h2>
          {compareIds.length > 0 ? (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-slate-400 hover:text-white"
            >
              Clear Comparison ({compareIds.length})
            </button>
          ) : null}
        </div>

        {savedProducts.length === 0 ? (
          <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-8 text-center space-y-2">
            <Bookmark className="w-6 h-6 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-white">No saved products yet</p>
            <p className="text-xs text-slate-400">
              Click Save on any researched product card to build your personal winning product list and compare margins side-by-side.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {savedProducts.map((prod) => {
              const costInPref = convertCurrency(
                prod.supplierPrice,
                prod.currency,
                settings.currency,
                exchangeRates
              );
              const calc = calculateProfitBreakdown({
                originalCost: costInPref,
                profitMarginPct: settings.defaultProfitMargin,
                deliveryCharges: 0,
                adCost: 0,
                otherExpenses: 0,
              });
              const isCompared = compareIds.includes(prod.id);

              return (
                <div
                  key={prod.id}
                  className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={resolveProductImage(prod.imageKey, prod.imageUrl)}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-900"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs text-slate-400 truncate">
                        {prod.category} · {prod.country}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(prod, 'detail')}
                        className="text-left text-sm font-semibold text-white hover:text-emerald-400 truncate block w-full"
                      >
                        {prod.title}
                      </button>
                      <p className="text-xs font-mono text-emerald-400 tabular-nums">
                        Cost {formatCurrency(costInPref, settings.currency)} → Sell{' '}
                        {formatCurrency(calc.sellingPrice, settings.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-300 tabular-nums">
                      Win {prod.winningScore}/100 · Demand {prod.demandScore}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(prod.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                          isCompared
                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#131F36] border-slate-700 text-slate-300'
                        }`}
                      >
                        {isCompared ? 'Comparing' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(prod, 'poster')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Poster
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveProduct(prod)}
                        aria-label="Remove saved product"
                        className="p-1.5 rounded-lg bg-[#131F36] text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Side-by-Side Comparison Matrix */}
        {comparedList.length >= 2 ? (
          <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-white">
              Multi-Product Comparison ({comparedList.length} Selected)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800">
                    <th className="py-2 pr-4 font-medium">Product</th>
                    <th className="py-2 px-3 font-medium text-right">Supplier Cost</th>
                    <th className="py-2 px-3 font-medium text-right">Selling (+{settings.defaultProfitMargin}%)</th>
                    <th className="py-2 px-3 font-medium text-right">Est. Demand</th>
                    <th className="py-2 px-3 font-medium text-right">Competition</th>
                    <th className="py-2 pl-3 font-medium text-right">Win Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {comparedList.map((p) => {
                    const cost = convertCurrency(p.supplierPrice, p.currency, settings.currency, exchangeRates);
                    const sell = cost * (1 + settings.defaultProfitMargin / 100);
                    return (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-medium text-white">{p.title}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                          {formatCurrency(cost, settings.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-400">
                          {formatCurrency(sell, settings.currency)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                          {p.demandScore}/100
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                          {p.competitionScore}/100
                        </td>
                        <td className="py-3 pl-3 text-right font-mono font-bold tabular-nums text-emerald-400">
                          {p.winningScore}/100
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      {/* Saved AI Posters Gallery */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Saved AI Advertisement Posters ({posters.length})
        </h2>

        {posters.length === 0 ? (
          <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-6 text-xs text-slate-400">
            No saved posters yet. Create and save posters inside the AI Poster Studio.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {posters.map((poster) => (
              <div
                key={poster.id}
                className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={poster.imageUrl}
                    alt={poster.productTitle}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs text-emerald-400">
                      {poster.language.toUpperCase()} · {poster.format}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">{poster.headline}</p>
                    <p className="text-xs font-mono text-slate-300">{poster.sellingPriceDisplay}</p>
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onEditPoster(poster)}
                    className="px-3 py-1.5 rounded-lg bg-[#131F36] border border-slate-700 text-xs text-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const png = await exportPosterToPng(poster);
                      const a = document.createElement('a');
                      a.download = `${poster.productId}-poster.png`;
                      a.href = png;
                      a.click();
                      showToast('Poster PNG downloaded');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#131F36] border border-slate-700 text-xs text-slate-200 flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onPublishPoster(poster)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Publish
                  </button>
                  {poster.id ? (
                    <button
                      type="button"
                      onClick={() => deletePoster(poster.id!)}
                      className="ml-auto p-1.5 rounded-lg bg-[#131F36] text-slate-400 hover:text-red-400"
                      aria-label="Delete poster"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function DailyReportsView() {
  const { settings, reports, saveReport, showToast } = useWorkspace();
  const [country, setCountry] = useState(settings.defaultCountry || 'Pakistan');
  const [selectedCats, setSelectedCats] = useState<string[]>(
    settings.preferredCategories.slice(0, 4)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<DailyReportItem | null>(reports[0] ?? null);

  const toggleCat = (cat: string) => {
    if (cat === 'All Categories') return;
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat].slice(0, 6)
    );
  };

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/daily-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country,
          categories: selectedCats.length ? selectedCats : ['Mobile Gadgets', 'Kitchen Gadgets'],
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate daily report.');
      const report: DailyReportItem = data.report;
      setActiveReport(report);
      await saveReport(report);
      showToast(`Daily AI report generated for ${country}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const displayedReport = activeReport ?? reports[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            Daily Market Intelligence · Pakistan &amp; Global Opportunities
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Daily AI Research Reports
          </h1>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={generateReport}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 self-start"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? 'Generating Daily Report...' : "Generate Today's AI Report"}
        </button>
      </div>

      {/* Report Configuration */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="text-slate-400 font-medium">Preferred Research Country</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
            >
              {SUPPORTED_COUNTRIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <div className="sm:col-span-2 space-y-1.5">
            <span className="text-slate-400 font-medium block">
              Preferred Categories (select up to 6)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRODUCT_CATEGORIES.filter((c) => c !== 'All Categories').map((cat) => {
                const active = selectedCats.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCat(cat)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                      active
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-[#070D19] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
          {error}
        </div>
      ) : null}

      {/* Active Report Display */}
      {displayedReport ? (
        <article className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="space-y-1">
            <p className="text-xs text-emerald-400">
              {displayedReport.country} · {displayedReport.categories.join(', ')}
            </p>
            <h2 className="text-xl font-semibold text-white">Executive Market Brief</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{displayedReport.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-800/80 pt-5 text-sm">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                New Trending Products
              </h3>
              <ul className="space-y-1.5 text-slate-200 list-disc pl-4 text-xs leading-relaxed">
                {displayedReport.trendingItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                Rising Demand Signals
              </h3>
              <ul className="space-y-1.5 text-slate-200 list-disc pl-4 text-xs leading-relaxed">
                {displayedReport.risingDemandItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide">
                Low Competition Niches
              </h3>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4 text-xs leading-relaxed">
                {displayedReport.lowCompetitionItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide">
                Seasonal Opportunities
              </h3>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4 text-xs leading-relaxed">
                {displayedReport.seasonalOpportunities.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-800/80 pt-5 text-xs">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-white">Best Opportunities in Pakistan</h3>
              <p className="text-slate-300 leading-relaxed">{displayedReport.pakistanHighlights}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-white">Best Opportunities Internationally</h3>
              <p className="text-slate-300 leading-relaxed">{displayedReport.globalHighlights}</p>
            </div>
          </div>

          {displayedReport.groundingSources.length > 0 ? (
            <div className="border-t border-slate-800/80 pt-4 flex flex-wrap gap-3 text-xs text-slate-400">
              {displayedReport.groundingSources.map((src, i) => {
                const [title, uri] = src.split(' | ');
                if (!uri) return <span key={i}>{src}</span>;
                return (
                  <a
                    key={i}
                    href={uri}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-emerald-400"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {title}
                  </a>
                );
              })}
            </div>
          ) : null}
        </article>
      ) : (
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <FileText className="w-6 h-6 text-slate-500 mx-auto" />
          <p className="text-sm font-medium text-white">No Daily Reports Generated Yet</p>
          <p className="text-xs text-slate-400">
            Select your country and categories above, then click Generate Today&apos;s AI Report to compile grounded market insights.
          </p>
        </div>
      )}

      {/* Archived Reports List */}
      {reports.length > 1 ? (
        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Saved Previous Reports</h3>
          <div className="divide-y divide-slate-800/80 text-xs">
            {reports.map((rep, idx) => (
              <div key={rep.id || idx} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">
                    {rep.country} · {rep.categories.join(', ')}
                  </p>
                  <p className="text-slate-400 truncate">{rep.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className="text-emerald-400 font-medium shrink-0"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
