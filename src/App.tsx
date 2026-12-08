import React, { useState } from 'react';
import {
  Bookmark,
  Calculator,
  FileText,
  Globe2,
  Home,
  ImagePlus,
  Link2,
  Menu,
  Search,
  Settings,
  Share2,
  UserCircle2,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AuthScreen, SplashOverlay } from './components/SplashAndAuth';
import { DashboardView, type ScreenId } from './components/DashboardView';
import { ProductHuntView } from './components/ProductHuntView';
import { ProductDetailAnalysisView } from './components/ProductDetailAnalysisView';
import { ProfitCalculatorView } from './components/ProfitCalculatorView';
import { PosterStudioView } from './components/PosterStudioView';
import { SocialAccountsView } from './components/SocialAccountsView';
import { IntegrationsView } from './components/IntegrationsView';
import { DailyReportsView, SavedProductsView } from './components/SavedAndReportsViews';
import { SettingsView } from './components/SettingsView';
import type { MarketMode, PosterDraft, ProductItem } from './types';

function WorkspaceShell() {
  const { user, settings, products, toast } = useWorkspace();

  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [activeMarket, setActiveMarket] = useState<MarketMode>(settings.defaultMarket || 'pakistan');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(products[0] ?? null);
  const [customPosterPrice, setCustomPosterPrice] = useState<{ price: number; currency: string } | null>(null);
  const [editingPosterDraft, setEditingPosterDraft] = useState<PosterDraft | null>(null);
  const [pendingPublishPoster, setPendingPublishPoster] = useState<PosterDraft | null>(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  if (showSplash) {
    return <SplashOverlay onContinue={() => setShowSplash(false)} />;
  }

  const handleSelectProduct = (
    product: ProductItem,
    target: 'detail' | 'poster' | 'calculator'
  ) => {
    setSelectedProduct(product);
    if (target === 'poster') {
      setCustomPosterPrice(null);
      setEditingPosterDraft(null);
    }
    setScreen(target);
  };

  const navItems: Array<{ id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'hunt', label: 'Product Hunt', icon: Search },
    { id: 'poster', label: 'AI Poster Studio', icon: ImagePlus },
    { id: 'calculator', label: 'Profit Calculator', icon: Calculator },
    { id: 'saved', label: 'Saved & Compare', icon: Bookmark },
    { id: 'reports', label: 'Daily Reports', icon: FileText },
    { id: 'social', label: 'Social Accounts', icon: Share2 },
    { id: 'integrations', label: 'Stores & Suppliers', icon: Link2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const mobileTabs: Array<{ id: ScreenId | 'more'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'hunt', label: 'Hunt', icon: Search },
    { id: 'poster', label: 'Studio', icon: ImagePlus },
    { id: 'saved', label: 'Saved', icon: Bookmark },
    { id: 'more', label: 'More', icon: Menu },
  ];

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A1222] border-r border-slate-800/90 p-5 justify-between">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setScreen('dashboard')}
            className="flex items-center gap-3 text-left w-full"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate font-display">
                Global AI Hunter
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {activeMarket === 'pakistan' ? 'Pakistan Market' : 'Global Market'}
              </p>
            </div>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id || (item.id === 'hunt' && screen === 'detail');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600/15 text-emerald-400 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-[#131F36]/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setScreen('auth')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0D1627] hover:bg-[#131F36] border border-slate-800 flex items-center gap-2.5 text-left transition-colors"
          >
            <UserCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user ? user.displayName || 'Workspace User' : 'Sign In / Sync'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {user ? user.email : 'Connect Google Account'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 h-[52px] bg-[#070D19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setScreen('dashboard')}
            className="text-sm sm:text-base font-bold text-white whitespace-nowrap shrink-0 font-display"
          >
            Global AI Product Hunter
          </button>

          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
            <button
              type="button"
              onClick={() => setScreen('hunt')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Research
            </button>
            <button
              type="button"
              onClick={() => setScreen('calculator')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Calculator
            </button>
            <button
              type="button"
              onClick={() => setScreen('poster')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Ad Studio
            </button>
            <button
              type="button"
              onClick={() => setScreen('reports')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Daily Reports
            </button>
          </div>

          <button
            type="button"
            onClick={() => setScreen('auth')}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {user ? 'Account' : 'Sign In'}
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {screen === 'dashboard' ? (
            <DashboardView
              onNavigate={setScreen}
              onSelectProduct={handleSelectProduct}
              activeMarket={activeMarket}
              onChangeMarket={setActiveMarket}
            />
          ) : null}

          {screen === 'hunt' ? (
            <ProductHuntView
              activeMarket={activeMarket}
              onChangeMarket={setActiveMarket}
              onSelectProduct={handleSelectProduct}
            />
          ) : null}

          {screen === 'detail' && selectedProduct ? (
            <ProductDetailAnalysisView
              product={selectedProduct}
              onBack={() => setScreen('hunt')}
              onCreatePoster={(p) => handleSelectProduct(p, 'poster')}
              onOpenCalculator={(p) => handleSelectProduct(p, 'calculator')}
            />
          ) : null}

          {screen === 'calculator' ? (
            <ProfitCalculatorView
              selectedProduct={selectedProduct}
              onCreatePosterWithPrice={(prod, price, currency) => {
                setSelectedProduct(prod);
                setCustomPosterPrice({ price, currency });
                setEditingPosterDraft(null);
                setScreen('poster');
              }}
            />
          ) : null}

          {screen === 'poster' ? (
            <PosterStudioView
              selectedProduct={selectedProduct}
              initialCustomPrice={customPosterPrice}
              initialDraft={editingPosterDraft}
              onPublishPoster={(poster) => {
                setPendingPublishPoster(poster);
                setScreen('social');
              }}
            />
          ) : null}

          {screen === 'social' ? (
            <SocialAccountsView
              pendingPublishPoster={pendingPublishPoster}
              onClearPendingPoster={() => setPendingPublishPoster(null)}
            />
          ) : null}

          {screen === 'integrations' ? (
            <IntegrationsView
              onSelectImportedProduct={(p) => handleSelectProduct(p, 'poster')}
            />
          ) : null}

          {screen === 'saved' ? (
            <SavedProductsView
              onSelectProduct={handleSelectProduct}
              onEditPoster={(draft) => {
                setEditingPosterDraft(draft);
                setScreen('poster');
              }}
              onPublishPoster={(draft) => {
                setPendingPublishPoster(draft);
                setScreen('social');
              }}
            />
          ) : null}

          {screen === 'reports' ? <DailyReportsView /> : null}

          {screen === 'settings' ? <SettingsView /> : null}

          {screen === 'auth' ? (
            <AuthScreen onBack={() => setScreen('dashboard')} />
          ) : null}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#0A1222]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 items-center">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.id !== 'more' &&
            (screen === tab.id || (tab.id === 'hunt' && screen === 'detail'));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'more') {
                  setMobileMoreOpen(true);
                } else {
                  setMobileMoreOpen(false);
                  setScreen(tab.id);
                }
              }}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {mobileMoreOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end">
          <div className="w-full bg-[#0D1627] border-t border-slate-800 rounded-t-3xl p-5 space-y-4">
            <div className="w-10 h-1.5 bg-slate-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">All Tools &amp; Integrations</h2>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#131F36] text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'calculator', label: 'Profit Calculator', icon: Calculator },
                  { id: 'reports', label: 'Daily Reports', icon: FileText },
                  { id: 'social', label: 'Social Accounts', icon: Share2 },
                  { id: 'integrations', label: 'Stores & Suppliers', icon: Link2 },
                  { id: 'settings', label: 'Settings', icon: Settings },
                  { id: 'auth', label: user ? 'Account' : 'Google Sign In', icon: UserCircle2 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScreen(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className="min-h-[48px] px-3.5 py-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2.5 text-left"
                  >
                    <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Non-intrusive Toast Notification */}
      {toast ? (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-[#131F36] border border-emerald-500/40 text-slate-100 text-xs font-medium px-4 py-3 rounded-xl shadow-xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
