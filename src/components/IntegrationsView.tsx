import React, { useState } from 'react';
import { Globe, PackageCheck, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ProductItem } from '../types';

export function IntegrationsView({
  onSelectImportedProduct,
}: {
  onSelectImportedProduct: (product: ProductItem) => void;
}) {
  const {
    integrations,
    saveIntegration,
    removeIntegration,
    setProducts,
    settings,
    showToast,
  } = useWorkspace();

  const [tab, setTab] = useState<'website' | 'supplier'>('website');
  const [platform, setPlatform] = useState('shopify');
  const [label, setLabel] = useState('');
  const [urlOrHandle, setUrlOrHandle] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedItems, setImportedItems] = useState<
    Array<{ id: string; title: string; category: string; price: number; currency?: string; available: string; imageUrl?: string }>
  >([]);

  const filteredList = integrations.filter((i) => i.kind === tab);

  const handleAddIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlOrHandle.trim() || !label.trim()) {
      showToast('Enter both a store/supplier label and URL.');
      return;
    }

    await saveIntegration({
      kind: tab,
      platform,
      label: label.trim(),
      urlOrHandle: urlOrHandle.trim(),
      status: 'api_pending',
      autoCaption: false,
      scheduleEnabled: false,
    });
    setLabel('');
    setUrlOrHandle('');
  };

  const handleImportFromUrl = async (targetUrl: string, targetPlatform: string) => {
    setImporting(true);
    setImportError(null);
    try {
      const resp = await fetch('/api/integrations/import-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl, platform: targetPlatform }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Import failed.');

      const list = Array.isArray(data.imported) ? data.imported : [];
      setImportedItems(list);
      if (list.length > 0) {
        const mapped: ProductItem[] = list.map(
          (item: { id: string; title: string; category: string; price: number; currency?: string; available: string; imageUrl?: string }) => ({
            id: item.id,
            title: item.title,
            category: item.category,
            country: settings.defaultCountry,
            currency: item.currency || settings.currency,
            supplierPrice: item.price || 1000,
            marketSellingPrice: Math.round((item.price || 1000) * (1 + settings.defaultProfitMargin / 100)),
            demandScore: 72,
            competitionScore: 45,
            winningScore: 76,
            trendGrowth: 'Imported Storefront Item',
            sources: [targetPlatform],
            availability: item.available,
            imageKey: 'smart_bottle',
            imageUrl: item.imageUrl || undefined,
            overview: `Imported directly from ${targetUrl}. Verify supplier unit cost and courier fees in Profit Calculator.`,
            benefits: ['Direct storefront import', 'Ready for profit margin & poster setup'],
            demandBasis: 'Imported storefront catalog item; run AI Analysis for market demand signals.',
            dataOrigin: 'imported_store',
          })
        );
        setProducts((prev) => [...mapped, ...prev]);
        showToast(`Imported ${mapped.length} item(s) into research workspace`);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Store import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">
            Storefront &amp; Sourcing Connections
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Website &amp; Supplier Integrations
          </h1>
          <p className="text-xs text-slate-400">
            Connect Shopify, WooCommerce, or supplier URLs to retrieve public product titles, pricing, and availability safely. Private store API webhooks require server-side keys.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#0D1627] border border-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => {
              setTab('website');
              setPlatform('shopify');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'website' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Website Integration
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('supplier');
              setPlatform('aliexpress_supplier');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'supplier' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Supplier Integration
          </button>
        </div>
      </div>

      {/* Add Store / Supplier Form */}
      <form
        onSubmit={handleAddIntegration}
        className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          {tab === 'website' ? <Globe className="w-4 h-4 text-emerald-400" /> : <PackageCheck className="w-4 h-4 text-emerald-400" />}
          {tab === 'website' ? 'Add Store Website (Shopify / WooCommerce / Custom)' : 'Add Supplier Platform or Wholesale Store'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">Platform</span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            >
              {tab === 'website' ? (
                <>
                  <option value="shopify">Shopify Store</option>
                  <option value="woocommerce">WooCommerce Store</option>
                  <option value="custom_site">Custom Website URL</option>
                </>
              ) : (
                <>
                  <option value="aliexpress_supplier">AliExpress Supplier</option>
                  <option value="daraz_supplier">Daraz / Local Pakistan Wholesaler</option>
                  <option value="cj_dropshipping">CJ Dropshipping / Fulfillment</option>
                  <option value="custom_supplier">Custom Supplier Website</option>
                </>
              )}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-400">Display Name</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={tab === 'website' ? 'My Lahore Storefront' : 'Verified Electronics Supplier'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            />
          </label>

          <label className="space-y-1">
            <span className="text-slate-400">Public Store or Product URL</span>
            <input
              type="url"
              value={urlOrHandle}
              onChange={(e) => setUrlOrHandle(e.target.value)}
              placeholder="https://example-store.com"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-white"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Save {tab === 'website' ? 'Website' : 'Supplier'}
          </button>
          <button
            type="button"
            disabled={importing || !urlOrHandle.trim()}
            onClick={() => handleImportFromUrl(urlOrHandle.trim(), platform)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#131F36] hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-slate-100 text-xs font-medium"
          >
            {importing ? 'Retrieving Public Details...' : 'Test & Import Public Product Details'}
          </button>
        </div>
      </form>

      {importError ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
          {importError}
        </div>
      ) : null}

      {/* Imported Products Preview */}
      {importedItems.length > 0 ? (
        <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Retrieved Storefront Products</h3>
          <div className="divide-y divide-slate-800/80 text-xs">
            {importedItems.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">{item.title}</p>
                  <p className="text-slate-400">
                    {item.category} · {item.available} · Price: {item.price} {item.currency || ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSelectImportedProduct({
                      id: item.id,
                      title: item.title,
                      category: item.category,
                      country: settings.defaultCountry,
                      currency: item.currency || settings.currency,
                      supplierPrice: item.price || 1000,
                      marketSellingPrice: item.price || 1200,
                      demandScore: 72,
                      competitionScore: 45,
                      winningScore: 76,
                      trendGrowth: 'Imported Storefront Item',
                      sources: [platform],
                      availability: item.available,
                      imageKey: 'smart_bottle',
                      imageUrl: item.imageUrl || undefined,
                      overview: `Imported from ${platform} URL.`,
                      benefits: ['Retrieved product metadata'],
                      demandBasis: 'Imported store listing.',
                      dataOrigin: 'imported_store',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold shrink-0"
                >
                  Open in Poster Studio
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Saved Connections */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-white">
          Connected {tab === 'website' ? 'Websites' : 'Suppliers'}
        </h3>
        {filteredList.length === 0 ? (
          <p className="text-xs text-slate-400">
            No {tab === 'website' ? 'websites' : 'suppliers'} saved yet. Add one above to retrieve public product metadata or prepare API sync.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/80 text-xs">
            {filteredList.map((item) => (
              <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold text-white truncate">{item.label}</p>
                  <p className="text-slate-400 truncate">
                    {item.platform} · {item.urlOrHandle}
                  </p>
                  <p className="text-amber-400">
                    Private Merchant API: Integration Pending (Public URL import active)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => handleImportFromUrl(item.urlOrHandle, item.platform)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#131F36] hover:bg-slate-800 border border-slate-700 text-slate-200"
                  >
                    Sync Public Items
                  </button>
                  <button
                    type="button"
                    onClick={() => removeIntegration(item.id)}
                    aria-label="Remove connection"
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#131F36] hover:bg-red-500/20 text-slate-300 hover:text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
