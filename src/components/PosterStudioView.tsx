import React, { useEffect, useState } from 'react';
import {
  Download,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { resolveProductImage } from '../constants/assets';
import {
  calculateProfitBreakdown,
  convertCurrency,
  formatCurrency,
} from '../constants/markets';
import {
  POSTER_BG_THEMES,
  exportPosterToPng,
  getPosterDimensions,
} from '../utils/posterCanvas';
import type { AdLanguage, PosterDraft, PosterFormat, ProductItem } from '../types';

interface PosterStudioViewProps {
  selectedProduct: ProductItem | null;
  initialCustomPrice?: { price: number; currency: string } | null;
  initialDraft?: PosterDraft | null;
  onPublishPoster: (poster: PosterDraft) => void;
}

function buildDefaultDraft(
  product: ProductItem,
  sellingPriceDisplay: string,
  originalCostDisplay: string,
  currency: string,
  language: AdLanguage,
  codEnabled: boolean,
  freeDeliveryEnabled: boolean,
  whatsappNumber: string
): PosterDraft {
  const imageUrl = resolveProductImage(product.imageKey, product.imageUrl);
  if (language === 'urdu') {
    return {
      productId: product.id,
      productTitle: product.title,
      language,
      format: 'fb_post',
      templateId: 'modern_split',
      headline: `${product.title} — خاص آفر`,
      subheadline: 'روزمرہ زندگی کو آسان بنائیں، آج ہی آرڈر بک کریں',
      benefits: product.benefits.slice(0, 3).length
        ? product.benefits.slice(0, 3)
        : ['اعلیٰ معیار اور پائیدار ڈیزائن', 'تیز اور محفوظ ڈیلیوری', 'مکمل اطمینان کی ضمانت'],
      ctaText: 'ابھی آرڈر کریں',
      sellingPriceDisplay,
      originalCostDisplay,
      currency,
      codEnabled,
      freeDeliveryEnabled,
      whatsappNumber,
      bgTheme: 'midnight_emerald',
      imageUrl,
      socialCaption: `${product.title} اب دستیاب ہے صرف ${sellingPriceDisplay} میں! آرڈر کے لیے واٹس ایپ کریں: ${whatsappNumber}`,
      hashtags: ['#PakistanShopping', '#OnlineDeals', '#CashOnDelivery', '#TrendingNow'],
    };
  }
  if (language === 'roman_urdu') {
    return {
      productId: product.id,
      productTitle: product.title,
      language,
      format: 'fb_post',
      templateId: 'modern_split',
      headline: `${product.title} — Special Offer`,
      subheadline: 'Behtareen quality aur aasan istemal — aaj hi order karein!',
      benefits: product.benefits.slice(0, 3).length
        ? product.benefits.slice(0, 3)
        : ['Original aur durable quality', 'Tez tareen home delivery', 'Easy daily use'],
      ctaText: 'Abhi Order Karein',
      sellingPriceDisplay,
      originalCostDisplay,
      currency,
      codEnabled,
      freeDeliveryEnabled,
      whatsappNumber,
      bgTheme: 'midnight_emerald',
      imageUrl,
      socialCaption: `${product.title} sirf ${sellingPriceDisplay} mein hasil karein! WhatsApp: ${whatsappNumber}`,
      hashtags: ['#PakistanDeals', '#ShopOnline', '#CashOnDelivery'],
    };
  }
  return {
    productId: product.id,
    productTitle: product.title,
    language,
    format: 'fb_post',
    templateId: 'modern_split',
    headline: product.title,
    subheadline: 'Upgraded daily utility — limited stock available now.',
    benefits: product.benefits.slice(0, 3).length
      ? product.benefits.slice(0, 3)
      : ['Verified durable build quality', 'Fast nationwide dispatch', 'Practical everyday design'],
    ctaText: 'Order Now',
    sellingPriceDisplay,
    originalCostDisplay,
    currency,
    codEnabled,
    freeDeliveryEnabled,
    whatsappNumber,
    bgTheme: 'midnight_emerald',
    imageUrl,
    socialCaption: `Upgrade your routine with ${product.title} — now ${sellingPriceDisplay}. Message us on WhatsApp ${whatsappNumber} to order.`,
    hashtags: ['#TrendingProduct', '#ShopNow', '#EcommerceDeals'],
  };
}

export function PosterStudioView({
  selectedProduct,
  initialCustomPrice,
  initialDraft,
  onPublishPoster,
}: PosterStudioViewProps) {
  const { products, settings, exchangeRates, savePoster, showToast } = useWorkspace();
  const activeProduct = selectedProduct ?? products[0];

  const [draft, setDraft] = useState<PosterDraft>(() => {
    if (initialDraft) return initialDraft;
    const costInPref = convertCurrency(
      activeProduct.supplierPrice,
      activeProduct.currency,
      initialCustomPrice?.currency || settings.currency,
      exchangeRates
    );
    const calc = calculateProfitBreakdown({
      originalCost: costInPref,
      profitMarginPct: settings.defaultProfitMargin,
      deliveryCharges: 0,
      adCost: 0,
      otherExpenses: 0,
    });
    const finalSell = initialCustomPrice ? initialCustomPrice.price : calc.sellingPrice;
    const cur = initialCustomPrice?.currency || settings.currency;
    return buildDefaultDraft(
      activeProduct,
      formatCurrency(finalSell, cur),
      formatCurrency(costInPref, cur),
      cur,
      settings.defaultAdLanguage,
      settings.codEnabled,
      settings.freeDeliveryEnabled,
      settings.whatsappNumber
    );
  });

  const [generating, setGenerating] = useState(false);
  const [variation, setVariation] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDraft) {
      setDraft(initialDraft);
      return;
    }
    if (!selectedProduct) return;
    const cur = initialCustomPrice?.currency || settings.currency;
    const costInPref = convertCurrency(
      selectedProduct.supplierPrice,
      selectedProduct.currency,
      cur,
      exchangeRates
    );
    const calc = calculateProfitBreakdown({
      originalCost: costInPref,
      profitMarginPct: settings.defaultProfitMargin,
      deliveryCharges: 0,
      adCost: 0,
      otherExpenses: 0,
    });
    const finalSell = initialCustomPrice ? initialCustomPrice.price : calc.sellingPrice;
    setDraft(
      buildDefaultDraft(
        selectedProduct,
        formatCurrency(finalSell, cur),
        formatCurrency(costInPref, cur),
        cur,
        settings.defaultAdLanguage,
        settings.codEnabled,
        settings.freeDeliveryEnabled,
        settings.whatsappNumber
      )
    );
  }, [selectedProduct, initialCustomPrice, initialDraft, settings, exchangeRates]);

  const generateAiCopy = async (nextLanguage?: AdLanguage, nextVariation?: number) => {
    const prod = products.find((p) => p.id === draft.productId) ?? activeProduct;
    const lang = nextLanguage ?? draft.language;
    const varSeed = nextVariation ?? variation;
    setGenerating(true);
    setError(null);

    try {
      const resp = await fetch('/api/ai/generate-poster-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: prod,
          language: lang,
          sellingPriceDisplay: draft.sellingPriceDisplay,
          codEnabled: draft.codEnabled,
          freeDeliveryEnabled: draft.freeDeliveryEnabled,
          variation: varSeed,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate AI ad copy.');

      setDraft((prev) => ({
        ...prev,
        language: lang,
        headline: data.headline || prev.headline,
        subheadline: data.subheadline || prev.subheadline,
        benefits: Array.isArray(data.benefits) && data.benefits.length ? data.benefits : prev.benefits,
        ctaText: data.ctaText || prev.ctaText,
        socialCaption: data.socialCaption || prev.socialCaption,
        hashtags: Array.isArray(data.hashtags) ? data.hashtags : prev.hashtags,
      }));
      showToast(`Generated ${lang.replace('_', ' ')} AI ad creative`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI copy generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPng = async () => {
    setExporting(true);
    try {
      const dataUrl = await exportPosterToPng(draft);
      const link = document.createElement('a');
      link.download = `${draft.productId}-${draft.format}-${draft.language}.png`;
      link.href = dataUrl;
      link.click();
      showToast('Poster PNG downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to export PNG.');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveAndPublish = async () => {
    const id = await savePoster(draft);
    onPublishPoster({ ...draft, id });
  };

  const theme = POSTER_BG_THEMES[draft.bgTheme] ?? POSTER_BG_THEMES.midnight_emerald;
  const dims = getPosterDimensions(draft.format);
  const isRtl = draft.language === 'urdu';
  const isStory = draft.format === 'ig_story' || draft.format === 'fb_story';
  const isBanner = draft.format === 'banner';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            AI Advertisement Studio · Authentic Product Photo + Calculated Pricing
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            AI Ad Poster Generator
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={generating}
            onClick={() => {
              const nextVar = variation + 1;
              setVariation(nextVar);
              generateAiCopy(draft.language, nextVar);
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Generating AI Copy...' : 'Regenerate AI Copy'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPng}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-700 text-slate-100 text-xs font-medium flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            {exporting ? 'Exporting...' : 'Download PNG'}
          </button>
          <button
            type="button"
            onClick={() => savePoster(draft)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-700 text-slate-100 text-xs font-medium flex items-center gap-2"
          >
            <Save className="w-4 h-4 text-emerald-400" />
            Save Poster
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Studio Controls */}
        <section className="lg:col-span-5 bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-4">
          <label className="block space-y-1.5 text-xs">
            <span className="text-slate-400 font-medium">Select Product</span>
            <select
              value={draft.productId}
              onChange={(e) => {
                const found = products.find((p) => p.id === e.target.value);
                if (!found) return;
                const costInCur = convertCurrency(found.supplierPrice, found.currency, settings.currency, exchangeRates);
                const calc = calculateProfitBreakdown({
                  originalCost: costInCur,
                  profitMarginPct: settings.defaultProfitMargin,
                  deliveryCharges: 0,
                  adCost: 0,
                  otherExpenses: 0,
                });
                setDraft(
                  buildDefaultDraft(
                    found,
                    formatCurrency(calc.sellingPrice, settings.currency),
                    formatCurrency(costInCur, settings.currency),
                    settings.currency,
                    draft.language,
                    draft.codEnabled,
                    draft.freeDeliveryEnabled,
                    draft.whatsappNumber
                  )
                );
              }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>

          {/* Language Selector */}
          <div className="space-y-1.5 text-xs">
            <span className="text-slate-400 font-medium">Poster Language</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#070D19] border border-slate-800 rounded-xl">
              {(
                [
                  { id: 'urdu', label: 'Urdu (اردو)' },
                  { id: 'english', label: 'English' },
                  { id: 'roman_urdu', label: 'Roman Urdu' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => generateAiCopy(lang.id, variation)}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                    draft.language === lang.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Format Selector */}
          <div className="space-y-1.5 text-xs">
            <span className="text-slate-400 font-medium">Poster Format</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'fb_post', label: 'FB Post 1:1' },
                  { id: 'ig_post', label: 'IG Post 1:1' },
                  { id: 'ig_story', label: 'IG Story 9:16' },
                  { id: 'fb_story', label: 'FB Story 9:16' },
                  { id: 'banner', label: 'Promo Banner' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, format: fmt.id as PosterFormat }))}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                    draft.format === fmt.id
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-[#070D19] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Template & Background */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="text-slate-400 font-medium">Background Theme</span>
              <select
                value={draft.bgTheme}
                onChange={(e) => setDraft((p) => ({ ...p, bgTheme: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
              >
                {Object.entries(POSTER_BG_THEMES).map(([id, t]) => (
                  <option key={id} value={id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-slate-400 font-medium">Template Layout</span>
              <select
                value={draft.templateId}
                onChange={(e) => setDraft((p) => ({ ...p, templateId: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
              >
                <option value="modern_split">Modern Editorial</option>
                <option value="bold_offer">High-Contrast Price Card</option>
                <option value="minimal_studio">Minimalist Studio</option>
              </select>
            </label>
          </div>

          {/* Editable Text & Selling Price */}
          <div className="border-t border-slate-800/80 pt-4 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="text-slate-400">Promotional Headline</span>
              <input
                type="text"
                dir={isRtl ? 'rtl' : 'ltr'}
                value={draft.headline}
                onChange={(e) => setDraft((p) => ({ ...p, headline: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-slate-400">Subheadline</span>
              <input
                type="text"
                dir={isRtl ? 'rtl' : 'ltr'}
                value={draft.subheadline}
                onChange={(e) => setDraft((p) => ({ ...p, subheadline: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400">Final Selling Price</span>
                <input
                  type="text"
                  value={draft.sellingPriceDisplay}
                  onChange={(e) => setDraft((p) => ({ ...p, sellingPriceDisplay: e.target.value }))}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 font-mono font-semibold text-emerald-400"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-400">Order CTA Button</span>
                <input
                  type="text"
                  dir={isRtl ? 'rtl' : 'ltr'}
                  value={draft.ctaText}
                  onChange={(e) => setDraft((p) => ({ ...p, ctaText: e.target.value }))}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-400">Product Benefits (one per line)</span>
              <textarea
                rows={3}
                dir={isRtl ? 'rtl' : 'ltr'}
                value={draft.benefits.join('\n')}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    benefits: e.target.value.split('\n').slice(0, 4),
                  }))
                }
                className="w-full p-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.codEnabled}
                  onChange={(e) => setDraft((p) => ({ ...p, codEnabled: e.target.checked }))}
                  className="accent-emerald-500 w-4 h-4"
                />
                Cash on Delivery
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.freeDeliveryEnabled}
                  onChange={(e) => setDraft((p) => ({ ...p, freeDeliveryEnabled: e.target.checked }))}
                  className="accent-emerald-500 w-4 h-4"
                />
                Free Delivery
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-400">WhatsApp Order Number</span>
              <input
                type="text"
                value={draft.whatsappNumber}
                onChange={(e) => setDraft((p) => ({ ...p, whatsappNumber: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 font-mono text-xs text-white"
              />
            </label>
          </div>
        </section>

        {/* Right: Live Poster Canvas Preview */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col items-center space-y-5">
            <div className="w-full flex items-center justify-between text-xs text-slate-400">
              <span>
                Live Preview · {dims.label} ({dims.width} × {dims.height}px)
              </span>
              <span className="font-mono text-emerald-400">Supplier Cost: {draft.originalCostDisplay}</span>
            </div>

            {/* Responsive Poster Frame */}
            <div
              style={{
                background: `linear-gradient(145deg, ${theme.start}, ${theme.end})`,
                aspectRatio: isStory ? '9 / 16' : isBanner ? '1200 / 628' : '1 / 1',
              }}
              className={`w-full ${
                isStory ? 'max-w-[340px]' : isBanner ? 'max-w-[640px]' : 'max-w-[500px]'
              } rounded-2xl border border-white/10 p-5 sm:p-6 flex flex-col justify-between overflow-hidden shadow-2xl`}
            >
              {/* Top Headline */}
              <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-1.5">
                <p
                  style={{ color: theme.accent }}
                  dir="ltr"
                  className="text-[10px] font-semibold tracking-wider uppercase"
                >
                  Global AI Product Hunter · Limited Offer
                </p>
                <h2
                  style={{ color: theme.text }}
                  className={`font-bold leading-snug ${
                    isRtl ? 'font-urdu text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                  }`}
                >
                  {draft.headline}
                </h2>
                <p
                  style={{ color: theme.muted }}
                  className={isRtl ? 'font-urdu text-xs sm:text-sm' : 'text-xs sm:text-sm'}
                >
                  {draft.subheadline}
                </p>
              </div>

              {/* Middle Content: Original Product Image + Benefits & Selling Price */}
              <div
                className={`my-3 grid gap-4 items-center ${
                  isStory ? 'grid-cols-1' : 'grid-cols-12'
                }`}
              >
                <div className={isStory ? 'w-full' : 'col-span-6'}>
                  <img
                    src={draft.imageUrl}
                    alt={draft.productTitle}
                    referrerPolicy="no-referrer"
                    className={`w-full object-cover rounded-xl border border-white/10 ${
                      isStory ? 'h-48' : isBanner ? 'h-32' : 'h-44 sm:h-52'
                    }`}
                  />
                </div>

                <div
                  dir={isRtl ? 'rtl' : 'ltr'}
                  className={`${isStory ? 'w-full' : 'col-span-6'} space-y-3`}
                >
                  <ul className="space-y-1.5">
                    {draft.benefits.filter(Boolean).slice(0, 3).map((b, idx) => (
                      <li
                        key={idx}
                        style={{ color: theme.text }}
                        className={isRtl ? 'font-urdu text-xs' : 'text-xs leading-snug'}
                      >
                        ✓ {b}
                      </li>
                    ))}
                  </ul>

                  <div
                    style={{ backgroundColor: theme.accent }}
                    className="rounded-xl p-3 text-center text-[#04130E]"
                  >
                    <p className="font-mono font-bold text-lg sm:text-xl tabular-nums">
                      {draft.sellingPriceDisplay}
                    </p>
                    <p className={`text-xs font-bold mt-0.5 ${isRtl ? 'font-urdu' : ''}`}>
                      {draft.ctaText}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Strip: COD / Free Delivery / WhatsApp */}
              <div className="rounded-xl bg-white/10 px-3 py-2 text-center text-[11px] font-medium text-white flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                {draft.codEnabled ? <span>Cash on Delivery</span> : null}
                {draft.freeDeliveryEnabled ? <span>Free Delivery</span> : null}
                {draft.whatsappNumber ? (
                  <span className="font-mono">WhatsApp: {draft.whatsappNumber}</span>
                ) : null}
              </div>
            </div>

            {/* Publish CTA Bar */}
            <div className="w-full flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleSaveAndPublish}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                PUBLISH TO CONNECTED ACCOUNTS
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextVar = variation + 1;
                  setVariation(nextVar);
                  generateAiCopy(draft.language, nextVar);
                }}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-[#131F36] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4 text-emerald-400" />
                New Version
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
