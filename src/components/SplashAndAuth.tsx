import React from 'react';
import { Globe2, ArrowRight, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

export function SplashOverlay({ onContinue }: { onContinue: () => void }) {
  const { signInWithGoogle, user } = useWorkspace();

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-[#0D1627] border border-slate-800 rounded-3xl p-8 sm:p-10 space-y-8">
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Globe2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              Global E-Commerce Intelligence
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Global AI Product Hunter
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              Discover Trends. Find Winning Products. Grow Globally.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800/80 pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="font-semibold text-white">Pakistan &amp; Global</p>
            <p className="text-xs text-slate-400 mt-1">12+ countries with live FX &amp; demand comparison</p>
          </div>
          <div>
            <p className="font-semibold text-white">Net Profit Engine</p>
            <p className="text-xs text-slate-400 mt-1">20% default markup, COD, ad spend &amp; delivery math</p>
          </div>
          <div>
            <p className="font-semibold text-white">Urdu &amp; English Ads</p>
            <p className="text-xs text-slate-400 mt-1">Exportable 1:1, 9:16 &amp; banner posters</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {!user ? (
            <button
              type="button"
              onClick={async () => {
                await signInWithGoogle();
                onContinue();
              }}
              className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              Sign in with Google
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onContinue}
            className={`min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              user
                ? 'flex-1 bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-[#131F36] hover:bg-slate-800 text-slate-200 border border-slate-700'
            }`}
          >
            {user ? 'Open Workspace' : 'Explore Workspace'}
          </button>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Official Firebase Google authentication and server-protected AI routes. Social publishing requires official platform OAuth authorization.
          </span>
        </div>
      </div>
    </div>
  );
}

export function AuthScreen({ onBack }: { onBack: () => void }) {
  const { user, signInWithGoogle, logout, authError } = useWorkspace();

  return (
    <div className="max-w-lg mx-auto py-8">
      <div className="bg-[#0D1627] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">
            {user ? 'Connected Workspace Account' : 'Sign In & Cloud Sync'}
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {user
              ? 'Your saved winning products, Urdu/English ad posters, daily reports, and profit defaults are synced to Cloud Firestore.'
              : 'Sign in with your Google account via Firebase Authentication to save winning products, ad posters, daily research reports, and store settings.'}
          </p>
        </div>

        {authError ? (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {authError}
          </div>
        ) : null}

        {user ? (
          <div className="space-y-4 border-t border-slate-800 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user.displayName || 'Workspace Owner'}
                </p>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
              <span className="text-xs font-medium text-emerald-400 shrink-0">
                Verified
              </span>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                Continue to Dashboard
              </button>
              <button
                type="button"
                onClick={logout}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#131F36] hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={onBack}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#131F36] hover:bg-slate-800 text-slate-300 text-sm font-medium transition-colors"
            >
              Continue Exploring Without Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
