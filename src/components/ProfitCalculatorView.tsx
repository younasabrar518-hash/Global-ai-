import React, { useEffect, useState } from 'react';
import { Calculator, RefreshCw } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  SUPPORTED_COUNTRIES,
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
} from '../constants/markets';
import type { ProductItem } from '../types';

interface ProfitCalculatorViewProps {
  selectedProduct: ProductItem | null;
  onCreatePosterWithPrice: (product: ProductItem, customSellingPrice: number, currency: string) => void;
}

export function ProfitCalculatorView({
  selectedProduct,
  onCreatePosterWithPrice,
}: ProfitCalculatorViewProps) {
  const { products, settings, exchangeRates, fxMeta } = useWorkspace();

  const [productId, setProductId] = useState<string>(selectedProduct?.id ?? products[0]?.id ?? '');
  const activeProduct = products.find((p) => p.id === productId) ?? selectedProduct ?? products[0] ?? null;

  const [currency, setCurrency] = useState<string>(settings.currency || 'PKR');
  const [originalCost, setOriginalCost] = useState<number>(1000);
  const [profitMarginPct, setProfitMarginPct] = useState<number>(settings.defaultProfitMargin || 20);
  const [deliveryCharges, setDeliveryCharges] = useState<number>(
    settings.freeDeliveryEnabled ? settings.defaultDeliveryFee : 0
  );
  const [adCost, setAdCost] = useState<number>(settings.defaultAdCost);
  const [otherExpenses, setOtherExpenses] = useState<number>(settings.defaultOtherCost);

  useEffect(() => {
    if (selectedProduct) {
      setProductId(selectedProduct.id);
      const converted = convertCurrency(
        selectedProduct.supplierPrice,
        selectedProduct.currency,
        currency,
        exchangeRates
      );
      setOriginalCost(Math.round(converted * 100) / 100);
    }
  }, [selectedProduct, currency, exchangeRates]);

  const handleSelectProduct = (nextId: string) => {
    setProductId(nextId);
    const found = products.find((p) => p.id === nextId);
    if (found) {
      const converted = convertCurrency(found.supplierPrice, found.currency, currency, exchangeRates);
      setOriginalCost(Math.round(converted * 100) / 100);
    }
  };

  const handleCurrencyChange = (nextCurrency: string) => {
    const convertedCost = convertCurrency(originalCost, currency, nextCurrency, exchangeRates);
    const convertedDel = convertCurrency(deliveryCharges, currency, nextCurrency, exchangeRates);
    const convertedAd = convertCurrency(adCost, currency, nextCurrency, exchangeRates);
    const convertedOther = convertCurrency(otherExpenses, currency, nextCurrency, exchangeRates);
    setCurrency(nextCurrency);
    setOriginalCost(Math.round(convertedCost * 100) / 100);
    setDeliveryCharges(Math.round(convertedDel * 100) / 100);
    setAdCost(Math.round(convertedAd * 100) / 100);
    setOtherExpenses(Math.round(convertedOther * 100) / 100);
  };

  const resetToExample = () => {
    setCurrency('PKR');
    setOriginalCost(1000);
    setProfitMarginPct(20);
    setDeliveryCharges(0);
    setAdCost(0);
    setOtherExpenses(0);
  };

  const breakdown = calculateProfitBreakdown({
    originalCost,
    profitMarginPct,
    deliveryCharges,
    adCost,
    otherExpenses,
  });

  const uniqueCurrencies = Array.from(new Set(SUPPORTED_COUNTRIES.map((c) => c.currency)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            Pricing &amp; Unit Economics · {fxMeta.live ? 'Live FX Rates' : 'Reference FX Rates'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Advanced Profit Calculator
          </h1>
          <p className="text-xs text-slate-400">
            Formula: Final Selling Price = Original Product Cost + Profit % (Default 20%). Gross Profit and Estimated Net Profit are separated cleanly.
          </p>
        </div>

        <button
          type="button"
          onClick={resetToExample}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0D1627] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2 self-start hover:bg-[#131F36]"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          Load PKR 1,000 + 20% Example
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Controls */}
        <section className="lg:col-span-7 bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Load From Product Catalog</span>
              <select
                value={productId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Currency</span>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
              >
                {uniqueCurrencies.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Original Product Cost ({currency})</span>
              <input
                type="number"
                min={0}
                step="any"
                value={originalCost}
                onChange={(e) => setOriginalCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D19] border border-slate-800 text-base font-mono font-semibold text-white tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">My Profit Percentage (%)</span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">{profitMarginPct}%</span>
              </div>
              <input
                type="number"
                min={0}
                max={500}
                step="1"
                value={profitMarginPct}
                onChange={(e) => setProfitMarginPct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D19] border border-slate-800 text-base font-mono font-semibold text-emerald-400 tabular-nums focus:outline-none focus:border-emerald-500"
              />
              <input
                type="range"
                min={5}
                max={150}
                value={Math.min(150, profitMarginPct)}
                onChange={(e) => setProfitMarginPct(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-800/80 pt-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Delivery Charges ({currency})</span>
              <input
                type="number"
                min={0}
                step="any"
                value={deliveryCharges}
                onChange={(e) => setDeliveryCharges(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm font-mono text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Advertising Cost / Order ({currency})</span>
              <input
                type="number"
                min={0}
                step="any"
                value={adCost}
                onChange={(e) => setAdCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm font-mono text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-400 font-medium">Packaging / Other ({currency})</span>
              <input
                type="number"
                min={0}
                step="any"
                value={otherExpenses}
                onChange={(e) => setOtherExpenses(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm font-mono text-white tabular-nums"
              />
            </label>
          </div>
        </section>

        {/* Live Output Summary */}
        <section className="lg:col-span-5 bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calculator className="w-4 h-4 text-emerald-400" />
                Unit Economics Breakdown
              </div>
              <span className="text-xs font-mono text-slate-400">{currency}</span>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Original Product Cost</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {formatCurrency(breakdown.originalCost, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">My Profit ({breakdown.profitMarginPct}%)</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  +{formatCurrency(breakdown.markupProfitAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-3">
                <span className="font-semibold text-white">Final Selling Price</span>
                <span className="text-xl font-mono font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(breakdown.sellingPrice, currency)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-800/80 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Gross Profit (Selling − Product Cost)</span>
                <span className="font-mono font-semibold text-slate-200 tabular-nums">
                  {formatCurrency(breakdown.grossProfit, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Less: Delivery Charges</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  −{formatCurrency(breakdown.deliveryCharges, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Less: Advertising Cost</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  −{formatCurrency(breakdown.adCost, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Less: Other Expenses</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  −{formatCurrency(breakdown.otherExpenses, currency)}
                </span>
              </div>

              <div className="flex justify-between items-baseline border-t border-slate-800 pt-3">
                <div>
                  <span className="text-sm font-semibold text-white">Estimated Net Profit</span>
                  <p className="text-[11px] text-slate-400">After delivery, ads &amp; packaging</p>
                </div>
                <span
                  className={`text-lg font-mono font-bold tabular-nums ${
                    breakdown.estimatedNetProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatCurrency(breakdown.estimatedNetProfit, currency)}
                </span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>Net Margin on Selling Price</span>
                <span className="font-mono font-semibold text-slate-200 tabular-nums">
                  {breakdown.netMarginOnRevenuePct.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {activeProduct ? (
            <button
              type="button"
              onClick={() => onCreatePosterWithPrice(activeProduct, breakdown.sellingPrice, currency)}
              className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-wide transition-colors"
            >
              USE {formatCurrency(breakdown.sellingPrice, currency)} IN AI AD POSTER
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}
