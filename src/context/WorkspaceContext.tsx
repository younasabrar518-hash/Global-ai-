import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from '../firebase';
import { BASELINE_CATALOG, resolveProductImage } from '../constants/assets';
import { FALLBACK_RATES_USD } from '../constants/markets';
import type {
  DailyReportItem,
  IntegrationRecord,
  PosterDraft,
  ProductItem,
  PublishHistoryEntry,
  UserSettings,
} from '../types';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  displayName: 'Seller Workspace',
  defaultMarket: 'pakistan',
  defaultCountry: 'Pakistan',
  currency: 'PKR',
  defaultProfitMargin: 20,
  preferredCategories: ['Mobile Gadgets', 'Kitchen Gadgets', 'Trending Daily Use Products'],
  preferredPlatforms: ['TikTok', 'Google Trends', 'Daraz', 'Facebook Ads Library'],
  defaultAdLanguage: 'urdu',
  whatsappNumber: '+92 300 0000000',
  codEnabled: true,
  freeDeliveryEnabled: true,
  defaultDeliveryFee: 200,
  defaultAdCost: 150,
  defaultOtherCost: 50,
  dailyReportEnabled: true,
  priceAlertEnabled: true,
};

interface WorkspaceContextValue {
  authReady: boolean;
  user: User | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  settings: UserSettings;
  saveSettings: (next: UserSettings) => Promise<void>;
  exchangeRates: Record<string, number>;
  fxMeta: { live: boolean; lastUpdated: string };
  products: ProductItem[];
  setProducts: React.Dispatch<React.SetStateAction<ProductItem[]>>;
  savedProducts: ProductItem[];
  toggleSaveProduct: (product: ProductItem) => Promise<void>;
  updateSavedProductNotes: (productId: string, notes: string, isShortlisted: boolean) => Promise<void>;
  posters: PosterDraft[];
  savePoster: (poster: PosterDraft) => Promise<string>;
  deletePoster: (posterId: string) => Promise<void>;
  reports: DailyReportItem[];
  saveReport: (report: DailyReportItem) => Promise<void>;
  integrations: IntegrationRecord[];
  saveIntegration: (item: Omit<IntegrationRecord, 'id'> & { id?: string }) => Promise<void>;
  removeIntegration: (id: string) => Promise<void>;
  publishHistory: PublishHistoryEntry[];
  addPublishHistory: (entry: Omit<PublishHistoryEntry, 'id'>) => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>(FALLBACK_RATES_USD);
  const [fxMeta, setFxMeta] = useState({ live: false, lastUpdated: 'Reference Rates' });
  const [products, setProducts] = useState<ProductItem[]>(BASELINE_CATALOG);
  const [savedProducts, setSavedProducts] = useState<ProductItem[]>([]);
  const [posters, setPosters] = useState<PosterDraft[]>([]);
  const [reports, setReports] = useState<DailyReportItem[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [publishHistory, setPublishHistory] = useState<PublishHistoryEntry[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  useEffect(() => {
    fetch('/api/exchange-rates')
      .then((r) => r.json())
      .then((data) => {
        if (data?.rates) {
          setExchangeRates(data.rates);
          setFxMeta({ live: Boolean(data.live), lastUpdated: String(data.lastUpdated || 'Live') });
        }
      })
      .catch(() => {
        // Fallback rates remain active
      });
  }, []);

  const loadUserWorkspace = useCallback(async (u: User) => {
    const uid = u.uid;

    // 1. Profile / Settings
    const userPath = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const d = snap.data();
        setSettings({
          displayName: String(d.displayName ?? u.displayName ?? 'Seller Workspace'),
          defaultMarket: d.defaultMarket === 'global' ? 'global' : 'pakistan',
          defaultCountry: String(d.defaultCountry ?? 'Pakistan'),
          currency: String(d.currency ?? 'PKR'),
          defaultProfitMargin: Number(d.defaultProfitMargin ?? 20),
          preferredCategories: Array.isArray(d.preferredCategories) ? d.preferredCategories : DEFAULT_USER_SETTINGS.preferredCategories,
          preferredPlatforms: Array.isArray(d.preferredPlatforms) ? d.preferredPlatforms : DEFAULT_USER_SETTINGS.preferredPlatforms,
          defaultAdLanguage: d.defaultAdLanguage === 'english' || d.defaultAdLanguage === 'roman_urdu' ? d.defaultAdLanguage : 'urdu',
          whatsappNumber: String(d.whatsappNumber ?? '+92 300 0000000'),
          codEnabled: Boolean(d.codEnabled ?? true),
          freeDeliveryEnabled: Boolean(d.freeDeliveryEnabled ?? true),
          defaultDeliveryFee: Number(d.defaultDeliveryFee ?? 200),
          defaultAdCost: Number(d.defaultAdCost ?? 150),
          defaultOtherCost: Number(d.defaultOtherCost ?? 50),
          dailyReportEnabled: Boolean(d.dailyReportEnabled ?? true),
          priceAlertEnabled: Boolean(d.priceAlertEnabled ?? true),
        });
      } else {
        const initial: UserSettings = {
          ...DEFAULT_USER_SETTINGS,
          displayName: (u.displayName || 'Seller Workspace').slice(0, 120),
        };
        await setDoc(doc(db, 'users', uid), {
          ...initial,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSettings(initial);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, userPath);
    }

    // 2. Saved Products
    try {
      const q = query(collection(db, 'savedProducts'), where('ownerId', '==', uid), limit(40));
      const snap = await getDocs(q);
      const list: ProductItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.productId),
          title: String(d.title),
          category: String(d.category),
          country: String(d.country),
          currency: String(d.currency),
          supplierPrice: Number(d.supplierPrice),
          marketSellingPrice: Number(d.marketSellingPrice),
          demandScore: Number(d.demandScore),
          competitionScore: Number(d.competitionScore),
          winningScore: Number(d.winningScore),
          trendGrowth: String(d.trendGrowth),
          sources: Array.isArray(d.sources) ? d.sources : [],
          availability: String(d.availability),
          imageKey: 'smart_bottle',
          imageUrl: String(d.imageUrl || ''),
          overview: String(d.notes || ''),
          benefits: [],
          demandBasis: 'Saved from Product Research workspace',
          dataOrigin: 'baseline_catalog',
          aiRecommendation: d.aiRecommendation,
        };
      });
      setSavedProducts(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'savedProducts');
    }

    // 3. Ad Posters
    try {
      const q = query(collection(db, 'adPosters'), where('ownerId', '==', uid), limit(30));
      const snap = await getDocs(q);
      const list: PosterDraft[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          productId: String(d.productId),
          productTitle: String(d.productTitle),
          language: d.language,
          format: d.format,
          templateId: String(d.templateId),
          headline: String(d.headline),
          subheadline: String(d.subheadline),
          benefits: Array.isArray(d.benefits) ? d.benefits : [],
          ctaText: String(d.ctaText),
          sellingPriceDisplay: String(d.sellingPriceDisplay),
          originalCostDisplay: String(d.originalCostDisplay),
          currency: String(d.currency),
          codEnabled: Boolean(d.codEnabled),
          freeDeliveryEnabled: Boolean(d.freeDeliveryEnabled),
          whatsappNumber: String(d.whatsappNumber),
          bgTheme: String(d.bgTheme),
          imageUrl: String(d.imageUrl),
        };
      });
      setPosters(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'adPosters');
    }

    // 4. Daily Reports
    try {
      const q = query(collection(db, 'dailyReports'), where('ownerId', '==', uid), limit(15));
      const snap = await getDocs(q);
      const list: DailyReportItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          country: String(d.country),
          categories: Array.isArray(d.categories) ? d.categories : [],
          summary: String(d.summary),
          trendingItems: Array.isArray(d.trendingItems) ? d.trendingItems : [],
          risingDemandItems: Array.isArray(d.risingDemandItems) ? d.risingDemandItems : [],
          lowCompetitionItems: Array.isArray(d.lowCompetitionItems) ? d.lowCompetitionItems : [],
          seasonalOpportunities: Array.isArray(d.seasonalOpportunities) ? d.seasonalOpportunities : [],
          pakistanHighlights: String(d.pakistanHighlights),
          globalHighlights: String(d.globalHighlights),
          groundingSources: Array.isArray(d.groundingSources) ? d.groundingSources : [],
        };
      });
      setReports(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dailyReports');
    }

    // 5. Integrations
    try {
      const q = query(collection(db, 'integrations'), where('ownerId', '==', uid), limit(30));
      const snap = await getDocs(q);
      const list: IntegrationRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          kind: d.kind,
          platform: String(d.platform),
          label: String(d.label),
          urlOrHandle: String(d.urlOrHandle),
          status: d.status,
          autoCaption: Boolean(d.autoCaption),
          scheduleEnabled: Boolean(d.scheduleEnabled),
        };
      });
      setIntegrations(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'integrations');
    }

    // 6. Publish History
    try {
      const q = query(collection(db, 'publishHistory'), where('ownerId', '==', uid), limit(30));
      const snap = await getDocs(q);
      const list: PublishHistoryEntry[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          posterId: String(d.posterId),
          productTitle: String(d.productTitle),
          platforms: Array.isArray(d.platforms) ? d.platforms : [],
          caption: String(d.caption),
          hashtags: Array.isArray(d.hashtags) ? d.hashtags : [],
          scheduledFor: String(d.scheduledFor),
          status: d.status,
          statusNote: String(d.statusNote),
        };
      });
      setPublishHistory(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'publishHistory');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        loadUserWorkspace(u).catch((err) => {
          console.error(err);
        });
      } else {
        setSavedProducts([]);
        setPosters([]);
        setReports([]);
        setIntegrations([]);
        setPublishHistory([]);
      }
    });
    return unsub;
  }, [loadUserWorkspace]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to Global AI Product Hunter');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
      showToast(msg);
    }
  };

  const logout = async () => {
    await signOut(auth);
    showToast('Signed out');
  };

  const saveSettings = async (next: UserSettings) => {
    setSettings(next);
    if (!user) {
      showToast('Preferences applied for this session. Sign in to sync across devices.');
      return;
    }
    const uid = user.uid;
    const payload = {
      displayName: next.displayName.slice(0, 120),
      defaultMarket: next.defaultMarket,
      defaultCountry: next.defaultCountry.slice(0, 64),
      currency: next.currency.slice(0, 8),
      defaultProfitMargin: Number(next.defaultProfitMargin),
      preferredCategories: next.preferredCategories.slice(0, 12),
      preferredPlatforms: next.preferredPlatforms.slice(0, 8),
      defaultAdLanguage: next.defaultAdLanguage,
      whatsappNumber: next.whatsappNumber.slice(0, 32),
      codEnabled: Boolean(next.codEnabled),
      freeDeliveryEnabled: Boolean(next.freeDeliveryEnabled),
      defaultDeliveryFee: Number(next.defaultDeliveryFee),
      defaultAdCost: Number(next.defaultAdCost),
      defaultOtherCost: Number(next.defaultOtherCost),
      dailyReportEnabled: Boolean(next.dailyReportEnabled),
      priceAlertEnabled: Boolean(next.priceAlertEnabled),
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(doc(db, 'users', uid), payload);
      showToast('Settings saved to cloud workspace');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const toggleSaveProduct = async (product: ProductItem) => {
    const exists = savedProducts.some((p) => p.id === product.id);
    if (!user) {
      if (exists) {
        setSavedProducts((prev) => prev.filter((p) => p.id !== product.id));
        showToast('Removed from local shortlist');
      } else {
        setSavedProducts((prev) => [product, ...prev]);
        showToast('Saved locally. Sign in with Google to sync permanently.');
      }
      return;
    }

    const docId = sanitizeFirestoreId(`${user.uid}_${product.id}`);
    const docPath = `savedProducts/${docId}`;

    if (exists) {
      try {
        await deleteDoc(doc(db, 'savedProducts', docId));
        setSavedProducts((prev) => prev.filter((p) => p.id !== product.id));
        showToast('Removed from Saved Products');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
      return;
    }

    const payload = {
      ownerId: user.uid,
      productId: sanitizeFirestoreId(product.id),
      title: product.title.slice(0, 180),
      category: product.category.slice(0, 80),
      country: product.country.slice(0, 64),
      currency: product.currency.slice(0, 8),
      supplierPrice: Number(product.supplierPrice),
      marketSellingPrice: Number(product.marketSellingPrice),
      demandScore: Number(product.demandScore),
      competitionScore: Number(product.competitionScore),
      winningScore: Number(product.winningScore),
      trendGrowth: product.trendGrowth.slice(0, 64),
      sources: product.sources.slice(0, 10),
      availability: product.availability.slice(0, 80),
      imageUrl: resolveProductImage(product.imageKey, product.imageUrl).slice(0, 512),
      isShortlisted: true,
      notes: (product.overview || '').slice(0, 600),
      aiRecommendation: product.aiRecommendation || 'High Potential',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'savedProducts', docId), payload);
      setSavedProducts((prev) => [product, ...prev]);
      showToast('Product saved to cloud shortlist');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }
  };

  const updateSavedProductNotes = async (productId: string, notes: string, isShortlisted: boolean) => {
    setSavedProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, overview: notes } : p))
    );
    if (!user) return;
    const docId = sanitizeFirestoreId(`${user.uid}_${productId}`);
    try {
      await updateDoc(doc(db, 'savedProducts', docId), {
        notes: notes.slice(0, 600),
        isShortlisted,
        updatedAt: serverTimestamp(),
      });
      showToast('Product notes updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `savedProducts/${docId}`);
    }
  };

  const savePoster = async (poster: PosterDraft): Promise<string> => {
    const id = sanitizeFirestoreId(poster.id || `poster-${Date.now()}`);
    const savedItem: PosterDraft = { ...poster, id };

    if (!user) {
      setPosters((prev) => [savedItem, ...prev.filter((p) => p.id !== id)]);
      showToast('Poster saved in session. Sign in to store permanently.');
      return id;
    }

    const payload = {
      ownerId: user.uid,
      productId: sanitizeFirestoreId(poster.productId),
      productTitle: poster.productTitle.slice(0, 180),
      language: poster.language,
      format: poster.format,
      templateId: poster.templateId.slice(0, 48),
      headline: poster.headline.slice(0, 200),
      subheadline: poster.subheadline.slice(0, 260),
      benefits: poster.benefits.slice(0, 6),
      ctaText: poster.ctaText.slice(0, 120),
      sellingPriceDisplay: poster.sellingPriceDisplay.slice(0, 48),
      originalCostDisplay: poster.originalCostDisplay.slice(0, 48),
      currency: poster.currency.slice(0, 8),
      codEnabled: Boolean(poster.codEnabled),
      freeDeliveryEnabled: Boolean(poster.freeDeliveryEnabled),
      whatsappNumber: poster.whatsappNumber.slice(0, 32),
      bgTheme: poster.bgTheme.slice(0, 48),
      imageUrl: poster.imageUrl.slice(0, 512),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'adPosters', id), payload);
      setPosters((prev) => [savedItem, ...prev.filter((p) => p.id !== id)]);
      showToast('Ad poster saved to workspace');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `adPosters/${id}`);
    }
  };

  const deletePoster = async (posterId: string) => {
    setPosters((prev) => prev.filter((p) => p.id !== posterId));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'adPosters', posterId));
      showToast('Poster deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `adPosters/${posterId}`);
    }
  };

  const saveReport = async (report: DailyReportItem) => {
    const id = sanitizeFirestoreId(report.id || `report-${Date.now()}`);
    const full: DailyReportItem = { ...report, id };
    if (!user) {
      setReports((prev) => [full, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'dailyReports', id), {
        ownerId: user.uid,
        country: report.country.slice(0, 64),
        categories: report.categories.slice(0, 12),
        summary: report.summary.slice(0, 1500),
        trendingItems: report.trendingItems.slice(0, 10),
        risingDemandItems: report.risingDemandItems.slice(0, 10),
        lowCompetitionItems: report.lowCompetitionItems.slice(0, 10),
        seasonalOpportunities: report.seasonalOpportunities.slice(0, 8),
        pakistanHighlights: report.pakistanHighlights.slice(0, 1000),
        globalHighlights: report.globalHighlights.slice(0, 1000),
        groundingSources: report.groundingSources.slice(0, 15),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReports((prev) => [full, ...prev]);
      showToast('Daily report archived');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `dailyReports/${id}`);
    }
  };

  const saveIntegration = async (item: Omit<IntegrationRecord, 'id'> & { id?: string }) => {
    const id = sanitizeFirestoreId(item.id || `${item.kind}-${item.platform}-${Date.now()}`);
    const record: IntegrationRecord = { ...item, id };
    if (!user) {
      setIntegrations((prev) => [record, ...prev.filter((i) => i.id !== id)]);
      showToast('Integration saved for this session');
      return;
    }

    try {
      const existingDoc = integrations.find((i) => i.id === id);
      if (existingDoc) {
        await updateDoc(doc(db, 'integrations', id), {
          label: item.label.slice(0, 120),
          urlOrHandle: item.urlOrHandle.slice(0, 300),
          status: item.status,
          autoCaption: Boolean(item.autoCaption),
          scheduleEnabled: Boolean(item.scheduleEnabled),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'integrations', id), {
          ownerId: user.uid,
          kind: item.kind,
          platform: item.platform.slice(0, 64),
          label: item.label.slice(0, 120),
          urlOrHandle: item.urlOrHandle.slice(0, 300),
          status: item.status,
          autoCaption: Boolean(item.autoCaption),
          scheduleEnabled: Boolean(item.scheduleEnabled),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setIntegrations((prev) => [record, ...prev.filter((i) => i.id !== id)]);
      showToast('Integration saved');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `integrations/${id}`);
    }
  };

  const removeIntegration = async (id: string) => {
    setIntegrations((prev) => prev.filter((i) => i.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'integrations', id));
      showToast('Integration disconnected');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `integrations/${id}`);
    }
  };

  const addPublishHistory = async (entry: Omit<PublishHistoryEntry, 'id'>) => {
    const id = sanitizeFirestoreId(`pub-${Date.now()}`);
    const full: PublishHistoryEntry = { ...entry, id };
    if (!user) {
      setPublishHistory((prev) => [full, ...prev]);
      return;
    }

    try {
      await setDoc(doc(db, 'publishHistory', id), {
        ownerId: user.uid,
        posterId: sanitizeFirestoreId(entry.posterId),
        productTitle: entry.productTitle.slice(0, 180),
        platforms: entry.platforms.slice(0, 6),
        caption: entry.caption.slice(0, 1500),
        hashtags: entry.hashtags.slice(0, 15),
        scheduledFor: entry.scheduledFor.slice(0, 64),
        status: entry.status,
        statusNote: entry.statusNote.slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPublishHistory((prev) => [full, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `publishHistory/${id}`);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        authReady,
        user,
        authError,
        signInWithGoogle,
        logout,
        settings,
        saveSettings,
        exchangeRates,
        fxMeta,
        products,
        setProducts,
        savedProducts,
        toggleSaveProduct,
        updateSavedProductNotes,
        posters,
        savePoster,
        deletePoster,
        reports,
        saveReport,
        integrations,
        saveIntegration,
        removeIntegration,
        publishHistory,
        addPublishHistory,
        toast,
        showToast,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
