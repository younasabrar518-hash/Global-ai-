import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { PosterDraft } from '../types';

interface PlatformCapability {
  name: string;
  oauthConfigured: boolean;
  supportsImagePoster: boolean;
  supportsScheduling: boolean;
  requirement: string;
}

interface SocialAccountsViewProps {
  pendingPublishPoster: PosterDraft | null;
  onClearPendingPoster: () => void;
}

const SOCIAL_PLATFORMS = [
  { id: 'facebook_pages', name: 'Facebook Pages', handlePlaceholder: 'fb.com/yourstorepage' },
  { id: 'instagram_business', name: 'Instagram Business', handlePlaceholder: '@yourstore.pk' },
  { id: 'tiktok', name: 'TikTok', handlePlaceholder: '@yourstore_tiktok' },
  { id: 'youtube', name: 'YouTube', handlePlaceholder: 'youtube.com/@yourchannel' },
];

export function SocialAccountsView({
  pendingPublishPoster,
  onClearPendingPoster,
}: SocialAccountsViewProps) {
  const {
    integrations,
    saveIntegration,
    removeIntegration,
    posters,
    publishHistory,
    addPublishHistory,
    showToast,
  } = useWorkspace();

  const [capabilities, setCapabilities] = useState<Record<string, PlatformCapability>>({});
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['facebook_pages', 'instagram_business']);
  const [handleInputs, setHandleInputs] = useState<Record<string, string>>({});
  const [activePoster, setActivePoster] = useState<PosterDraft | null>(pendingPublishPoster ?? posters[0] ?? null);
  const [caption, setCaption] = useState<string>(
    pendingPublishPoster?.socialCaption ||
      `${pendingPublishPoster?.productTitle || 'Featured Product'} — Order today!`
  );
  const [hashtagsText, setHashtagsText] = useState<string>(
    (pendingPublishPoster?.hashtags || ['#TrendingNow', '#CashOnDelivery', '#OnlineShopping']).join(' ')
  );
  const [scheduledFor, setScheduledFor] = useState<string>('');
  const [approved, setApproved] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/social/status')
      .then((r) => r.json())
      .then((data) => {
        if (data?.platforms) setCapabilities(data.platforms);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (pendingPublishPoster) {
      setActivePoster(pendingPublishPoster);
      setCaption(
        pendingPublishPoster.socialCaption ||
          `${pendingPublishPoster.headline} — ${pendingPublishPoster.sellingPriceDisplay}`
      );
      setHashtagsText(
        (pendingPublishPoster.hashtags || ['#TrendingProduct', '#ShopNow', '#COD']).join(' ')
      );
      setApproved(false);
      setPublishResult(null);
    }
  }, [pendingPublishPoster]);

  const socialIntegrations = integrations.filter((i) => i.kind === 'social');

  const handleConnectOAuthRequest = async (platformId: string, platformName: string) => {
    const cap = capabilities[platformId];
    const handle = (handleInputs[platformId] || '').trim() || `${platformName} Business Account`;
    await saveIntegration({
      id: `social-${platformId}`,
      kind: 'social',
      platform: platformId,
      label: platformName,
      urlOrHandle: handle,
      status: cap?.oauthConfigured ? 'configured' : 'pending_oauth',
      autoCaption: true,
      scheduleEnabled: Boolean(cap?.supportsScheduling),
    });
    showToast(
      cap?.oauthConfigured
        ? `${platformName} authorized`
        : `${platformName} added. Official OAuth App credentials are pending on server.`
    );
  };

  const toggleTargetPlatform = (platformId: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((id) => id !== platformId) : [...prev, platformId]
    );
  };

  const handlePublish = async () => {
    if (!activePoster) {
      showToast('Select or create an AI Ad Poster first.');
      return;
    }
    if (!approved) {
      showToast('Please check the manual approval box before publishing.');
      return;
    }
    if (selectedPlatforms.length === 0) {
      showToast('Select at least one target account.');
      return;
    }

    setPublishing(true);
    setPublishResult(null);
    try {
      const resp = await fetch('/api/social/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          posterId: activePoster.id || 'draft',
          productTitle: activePoster.productTitle,
          platforms: selectedPlatforms,
          caption,
          hashtags: hashtagsText.split(/\s+/).filter(Boolean),
          scheduledFor,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Publish request failed.');

      await addPublishHistory({
        posterId: activePoster.id || 'draft',
        productTitle: activePoster.productTitle,
        platforms: selectedPlatforms,
        caption,
        hashtags: hashtagsText.split(/\s+/).filter(Boolean).slice(0, 12),
        scheduledFor: scheduledFor || 'Immediate',
        status: data.status || 'approved_pending_api',
        statusNote: data.statusNote || 'Approved for official OAuth API delivery.',
      });

      setPublishResult(data.statusNote);
      onClearPendingPoster();
      showToast('Publishing request processed');
    } catch (err) {
      setPublishResult(err instanceof Error ? err.message : 'Publishing error.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium text-emerald-400">
          Official OAuth Authorization · Zero Password Collection
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Social Media Accounts &amp; Publishing
        </h1>
        <p className="text-xs text-slate-400">
          Connect Facebook Pages, Instagram Business, TikTok, and YouTube via official platform APIs. Accounts without server OAuth App keys clearly display pending integration status.
        </p>
      </div>

      {/* Social Platform Connection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SOCIAL_PLATFORMS.map((plat) => {
          const cap = capabilities[plat.id];
          const existing = socialIntegrations.find((i) => i.platform === plat.id);
          return (
            <div
              key={plat.id}
              className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">{plat.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {cap?.requirement || 'Official OAuth authorization required.'}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    existing?.status === 'configured'
                      ? 'text-emerald-400'
                      : existing
                        ? 'text-amber-400'
                        : 'text-slate-400'
                  }`}
                >
                  {existing
                    ? existing.status === 'configured'
                      ? 'Connected'
                      : 'OAuth Pending'
                    : 'Not Connected'}
                </span>
              </div>

              <div className="text-xs text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                <span>
                  Poster Publishing:{' '}
                  <strong className="text-slate-200">
                    {cap?.supportsImagePoster === false ? 'Video Only (No Static Posters)' : 'Supported'}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Scheduling:{' '}
                  <strong className="text-slate-200">
                    {cap?.supportsScheduling ? 'Supported' : 'Direct Post Only'}
                  </strong>
                </span>
              </div>

              {existing ? (
                <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-200 truncate">
                    {existing.urlOrHandle}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeIntegration(existing.id)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#131F36] hover:bg-red-500/20 text-xs text-slate-300 hover:text-red-300 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Disconnect
                  </button>
                </div>
              ) : (
                <div className="border-t border-slate-800/80 pt-3 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={handleInputs[plat.id] || ''}
                    onChange={(e) =>
                      setHandleInputs((prev) => ({ ...prev, [plat.id]: e.target.value }))
                    }
                    placeholder={plat.handlePlaceholder}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleConnectOAuthRequest(plat.id, plat.name)}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Authorize OAuth
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* PUBLISH TO CONNECTED ACCOUNTS Approval Workflow */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">
              PUBLISH TO CONNECTED ACCOUNTS
            </h2>
            <p className="text-xs text-slate-400">
              Review your AI poster, target accounts, caption, and hashtags before giving final approval.
            </p>
          </div>
          {posters.length > 0 ? (
            <select
              value={activePoster?.id || ''}
              onChange={(e) => {
                const found = posters.find((p) => p.id === e.target.value);
                if (found) {
                  setActivePoster(found);
                  setCaption(found.socialCaption || `${found.headline} — ${found.sellingPriceDisplay}`);
                }
              }}
              className="min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-white"
            >
              {posters.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.productTitle} ({p.language})
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {activePoster ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-slate-800/80 pt-5">
            <div className="lg:col-span-4 space-y-3">
              <img
                src={activePoster.imageUrl}
                alt={activePoster.productTitle}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover rounded-xl border border-slate-800"
              />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-white">{activePoster.headline}</p>
                <p className="font-mono text-emerald-400">{activePoster.sellingPriceDisplay}</p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4 text-xs">
              <div className="space-y-2">
                <span className="text-slate-400 font-medium block">Select Target Accounts</span>
                <div className="flex flex-wrap gap-2">
                  {SOCIAL_PLATFORMS.map((plat) => {
                    const selected = selectedPlatforms.includes(plat.id);
                    const cap = capabilities[plat.id];
                    return (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => toggleTargetPlatform(plat.id)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#070D19] border-slate-800 text-slate-400'
                        }`}
                      >
                        {plat.name}
                        {cap?.supportsImagePoster === false ? ' (Video Only)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-slate-400 font-medium">Post Caption</span>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#070D19] border border-slate-800 text-sm text-white"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-400 font-medium">Relevant Hashtags</span>
                  <input
                    type="text"
                    value={hashtagsText}
                    onChange={(e) => setHashtagsText(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-emerald-300"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-medium">Schedule Post (Optional)</span>
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#070D19] border border-slate-800 text-xs text-white"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={approved}
                  onChange={(e) => setApproved(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4 mt-0.5"
                />
                <span>
                  I approve this advertisement poster, selling price ({activePoster.sellingPriceDisplay}), and caption for publishing via official platform APIs.
                </span>
              </label>

              {publishResult ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{publishResult}</span>
                </div>
              ) : null}

              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="min-h-[46px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {publishing ? 'Processing Approval...' : 'Approve & Publish to Connected Accounts'}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400 border-t border-slate-800/80 pt-4">
            Generate or save an AI Ad Poster in the Poster Studio first, then return here to approve and publish it.
          </p>
        )}
      </section>

      {/* Publishing History */}
      <section className="bg-[#0D1627] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-white">Publishing History &amp; Queue</h3>
        {publishHistory.length === 0 ? (
          <p className="text-xs text-slate-400">No publishing approvals logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-800/80 text-xs">
            {publishHistory.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-semibold text-white">{item.productTitle}</p>
                  <p className="text-slate-400">
                    {item.platforms.join(', ')} · {item.scheduledFor}
                  </p>
                  <p className="text-slate-400">{item.statusNote}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-400 shrink-0">
                  {item.status === 'published' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  {item.status === 'published' ? 'Published' : 'Approved · API Pending'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
