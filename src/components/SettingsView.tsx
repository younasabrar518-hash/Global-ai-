import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  PRODUCT_CATEGORIES,
  RESEARCH_PLATFORMS,
  SUPPORTED_COUNTRIES,
} from '../constants/markets';
import type { AdLanguage, MarketMode, UserSettings } from '../types';

export function SettingsView() {
  const { settings, saveSettings, user, signInWithGoogle } = useWorkspace();
  const [form, setForm] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);

  const toggleArrayItem = (field: 'preferredCategories' | 'preferredPlatforms', val: string, max: number) => {
    setForm((prev) => {
      const list = prev[field];
      const next = list.includes(val)
        ? list.filter((item) => item !== val)
        : [...list, val].slice(0, max);
      return { ...prev, [field]: next };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  const uniqueCurrencies = Array.from(new Set(SUPPORTED_COUNTRIES.map((c) => c.currency)));

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            Workspace Defaults &amp; Automation Preferences
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Settings &amp; Personalization
          </h1>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 self-start"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {!user ? (
        <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <p className="text-slate-300">
            Sign in with Google to persist these preferences across sessions and devices.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold shrink-0"
          >
            Sign in with Google
          </button>
        </div>
      ) : null}

      {/* Market & Pricing Defaults */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Market, Country &amp; Profit Defaults</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="text-slate-400">Default Market</span>
            <select
              value={form.defaultMarket}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultMarket: e.target.value as MarketMode }))
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            >
              <option value="pakistan">Pakistan Market</option>
              <option value="global">Global Market</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Default Country</span>
            <select
              value={form.defaultCountry}
              onChange={(e) => setForm((p) => ({ ...p, defaultCountry: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            >
              {SUPPORTED_COUNTRIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Preferred Currency</span>
            <select
              value={form.currency}
              onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            >
              {uniqueCurrencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Default Profit Margin (%)</span>
            <input
              type="number"
              min={0}
              max={500}
              value={form.defaultProfitMargin}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultProfitMargin: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 font-mono text-emerald-400"
            />
          </label>
        </div>
      </section>

      {/* Poster & Delivery Defaults */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Advertisement Language, WhatsApp &amp; Delivery Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="text-slate-400">Default Ad Poster Language</span>
            <select
              value={form.defaultAdLanguage}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultAdLanguage: e.target.value as AdLanguage }))
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            >
              <option value="urdu">Urdu (اردو)</option>
              <option value="english">English</option>
              <option value="roman_urdu">Roman Urdu</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">WhatsApp Ordering Number</span>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 font-mono text-white"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Default Delivery Fee ({form.currency})</span>
            <input
              type="number"
              min={0}
              value={form.defaultDeliveryFee}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultDeliveryFee: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 font-mono text-white"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs text-slate-200">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.codEnabled}
              onChange={(e) => setForm((p) => ({ ...p, codEnabled: e.target.checked }))}
              className="accent-emerald-500 w-4 h-4"
            />
            Enable Cash on Delivery on Posters
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.freeDeliveryEnabled}
              onChange={(e) => setForm((p) => ({ ...p, freeDeliveryEnabled: e.target.checked }))}
              className="accent-emerald-500 w-4 h-4"
            />
            Enable Free Delivery Highlight
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.dailyReportEnabled}
              onChange={(e) => setForm((p) => ({ ...p, dailyReportEnabled: e.target.checked }))}
              className="accent-emerald-500 w-4 h-4"
            />
            Daily AI Report Digest
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.priceAlertEnabled}
              onChange={(e) => setForm((p) => ({ ...p, priceAlertEnabled: e.target.checked }))}
              className="accent-emerald-500 w-4 h-4"
            />
            Supplier Price Change Alerts
          </label>
        </div>
      </section>

      {/* Preferred Categories & Platforms */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 text-xs">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Preferred Product Categories</h3>
          <div className="flex flex-wrap gap-2">
            {PRODUCT_CATEGORIES.filter((c) => c !== 'All Categories').map((cat) => {
              const active = form.preferredCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleArrayItem('preferredCategories', cat, 12)}
                  className={`px-3 py-1.5 rounded-lg border transition-colors ${
                    active
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-[#070D19] border-slate-800 text-slate-400'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-800/80 pt-4">
          <h3 className="text-sm font-semibold text-white">Preferred Research Platforms</h3>
          <div className="flex flex-wrap gap-2">
            {RESEARCH_PLATFORMS.filter((p) => p !== 'All Platforms').map((plat) => {
              const active = form.preferredPlatforms.includes(plat);
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => toggleArrayItem('preferredPlatforms', plat, 8)}
                  className={`px-3 py-1.5 rounded-lg border transition-colors ${
                    active
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-[#070D19] border-slate-800 text-slate-400'
                  }`}
                >
                  {plat}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </form>
  );
}
