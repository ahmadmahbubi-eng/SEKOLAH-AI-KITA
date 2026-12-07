import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  DemoAppPreviewVisual,
  extractDisplayDomain,
} from '../landing/DemoAppGallerySection';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_DEMO_APPS } from '../../lib/defaults';
import { PORTFOLIO_GALLERY_CATEGORIES } from '../../lib/institutionalDefaults';
import {
  deleteDemoApp,
  isSafeHttpUrl,
  requestSmartDemoPreview,
  saveDemoApp,
  seedDefaultDemoApps,
  uploadAdminAsset,
  uploadDataUrlAsPublicAsset,
} from '../../lib/sakitaService';
import type { DemoAppItem, DemoScreenshotSource } from '../../types';

interface AdminDemoAppsProps {
  demoApps: DemoAppItem[];
}

function slugifyId(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

interface SmartModalDraft {
  isNew: boolean;
  id: string;
  orderNumber: number;
  demoUrl: string;
  name: string;
  subtitle: string;
  category: string;
  description: string;
  features: string[];
  icon: string;
  screenshotUrl: string;
  pendingScreenshotDataUrl: string;
  domain: string;
  pageTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  faviconUrl: string;
  videoPreviewUrl: string;
  screenshotSource?: DemoScreenshotSource;
  previewUpdatedAt: string;
  isVisible: boolean;
  previewFetched: boolean;
  previewMessage: string;
  previewTone: 'idle' | 'success' | 'warning';
}

export function AdminDemoApps({ demoApps }: AdminDemoAppsProps) {
  const { toast } = useToast();
  const isUsingFallbackCatalog = demoApps.length === 0;

  // Check if any of the 4 official apps still need initial sync into Firestore
  const needsOfficialSync = useMemo(() => {
    if (demoApps.length === 0) return true;
    return DEFAULT_DEMO_APPS.some((official) => {
      const match = demoApps.find((d) => d.id === official.id);
      return !match || !isSafeHttpUrl(match.demoUrl);
    });
  }, [demoApps]);

  const displayList = useMemo(() => {
    const source = demoApps.length > 0 ? demoApps : DEFAULT_DEMO_APPS;
    // Show published apps first, then any hidden/draft apps in order
    return [...source].sort((a, b) => {
      const aLive = a.isVisible && a.status === 'demo_tersedia' && isSafeHttpUrl(a.demoUrl) ? 0 : 1;
      const bLive = b.isVisible && b.status === 'demo_tersedia' && isSafeHttpUrl(b.demoUrl) ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return a.orderNumber - b.orderNumber || a.name.localeCompare(b.name);
    });
  }, [demoApps]);

  const [draft, setDraft] = useState<SmartModalDraft | null>(null);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploadingShot, setUploadingShot] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const published = displayList.filter(
      (app) => app.isVisible && app.status === 'demo_tersedia' && isSafeHttpUrl(app.demoUrl),
    ).length;
    const hidden = displayList.length - published;
    return {
      total: displayList.length,
      published,
      hidden,
    };
  }, [displayList]);

  const handleSyncOfficialApps = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const count = await seedDefaultDemoApps();
      toast(
        'success',
        count > 0
          ? `${count} aplikasi resmi berhasil disinkronkan`
          : 'Semua aplikasi resmi sudah sinkron',
        `${DEFAULT_DEMO_APPS.length} aplikasi demo resmi SAKITA siap dikelola real-time.`,
      );
    } catch (err) {
      toast(
        'error',
        'Gagal menyinkronkan aplikasi awal',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSeeding(false);
    }
  };

  const openCreateModal = () => {
    const maxOrder = displayList.reduce((max, item) => Math.max(max, item.orderNumber), 0);
    setShowOptionalFields(false);
    setDraft({
      isNew: true,
      id: '',
      orderNumber: maxOrder + 1,
      demoUrl: '',
      name: '',
      subtitle: '',
      category: 'Aplikasi Digital',
      description: '',
      features: [],
      icon: 'LayoutDashboard',
      screenshotUrl: '',
      pendingScreenshotDataUrl: '',
      domain: '',
      pageTitle: '',
      metaDescription: '',
      ogTitle: '',
      ogDescription: '',
      ogImageUrl: '',
      faviconUrl: '',
      videoPreviewUrl: '',
      screenshotSource: undefined,
      previewUpdatedAt: '',
      isVisible: true,
      previewFetched: false,
      previewMessage: '',
      previewTone: 'idle',
    });
  };

  const openEditModal = (app: DemoAppItem) => {
    setShowOptionalFields(true);
    setDraft({
      isNew: false,
      id: app.id,
      orderNumber: app.orderNumber,
      demoUrl: app.demoUrl || '',
      name: app.name,
      subtitle: app.subtitle || '',
      category: app.category || 'Aplikasi',
      description: app.description || '',
      features: app.features || [],
      icon: app.icon || 'LayoutDashboard',
      screenshotUrl: app.screenshotUrl || '',
      pendingScreenshotDataUrl: '',
      domain: app.domain || extractDisplayDomain(app.demoUrl),
      pageTitle: app.pageTitle || '',
      metaDescription: app.metaDescription || '',
      ogTitle: app.ogTitle || '',
      ogDescription: app.ogDescription || '',
      ogImageUrl: app.ogImageUrl || '',
      faviconUrl: app.faviconUrl || '',
      videoPreviewUrl: app.videoPreviewUrl || '',
      screenshotSource: app.screenshotSource,
      previewUpdatedAt: app.previewUpdatedAt || '',
      isVisible: app.isVisible,
      previewFetched: Boolean(app.screenshotUrl || app.ogImageUrl || app.demoUrl),
      previewMessage: '',
      previewTone: 'idle',
    });
  };

  const handleFetchSmartPreview = async () => {
    if (!draft || fetchingPreview) return;
    const urlInput = draft.demoUrl.trim();
    if (!urlInput) {
      toast('error', 'Masukkan Link Aplikasi Demo terlebih dahulu');
      return;
    }

    setFetchingPreview(true);
    try {
      const preview = await requestSmartDemoPreview(urlInput);
      const nextName = draft.isNew || !draft.name.trim() ? preview.name : draft.name;
      const nextDescription =
        draft.isNew || !draft.description.trim()
          ? preview.description || preview.subtitle
          : draft.description;

      setDraft((prev) =>
        prev
          ? {
              ...prev,
              demoUrl: preview.finalUrl,
              domain: preview.domain,
              name: nextName,
              id: prev.isNew ? slugifyId(nextName || preview.domain) : prev.id,
              subtitle: prev.isNew || !prev.subtitle ? preview.subtitle : prev.subtitle,
              description: nextDescription,
              pageTitle: preview.pageTitle,
              metaDescription: preview.metaDescription,
              ogTitle: preview.ogTitle,
              ogDescription: preview.ogDescription,
              ogImageUrl: preview.ogImageUrl || preview.twitterImageUrl,
              faviconUrl: preview.faviconUrl,
              pendingScreenshotDataUrl: preview.screenshotDataUrl || '',
              screenshotSource: preview.screenshotSource,
              previewUpdatedAt: preview.fetchedAt,
              previewFetched: true,
              previewMessage: preview.screenshotMessage,
              previewTone: preview.screenshotStatus === 'captured' ? 'success' : 'warning',
            }
          : prev,
      );

      if (preview.screenshotStatus === 'captured') {
        toast(
          'success',
          'Preview otomatis berhasil diambil',
          `Metadata & screenshot ${preview.name} siap dipublikasikan.`,
        );
      } else {
        toast('info', 'Metadata berhasil diambil', preview.screenshotMessage);
      }
    } catch (err) {
      toast(
        'error',
        'Gagal mengambil preview otomatis',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setFetchingPreview(false);
    }
  };

  const handleUploadManualScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !draft) return;

    setUploadingShot(true);
    try {
      const assetRef = await uploadAdminAsset(file);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              screenshotUrl: assetRef,
              pendingScreenshotDataUrl: '',
              screenshotSource: 'manual',
              previewFetched: true,
              previewMessage: 'Screenshot manual berhasil diunggah.',
              previewTone: 'success',
            }
          : prev,
      );
      toast('success', 'Screenshot manual berhasil diunggah');
    } catch (err) {
      toast(
        'error',
        'Gagal mengunggah screenshot',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setUploadingShot(false);
    }
  };

  const handlePublishDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || saving || fetchingPreview) return;

    let workingDraft = draft;
    const rawUrl = workingDraft.demoUrl.trim();
    if (!isSafeHttpUrl(rawUrl)) {
      toast(
        'error',
        'URL aplikasi tidak valid',
        'Masukkan link aplikasi lengkap berawalan https:// (contoh: https://nama-aplikasi.vercel.app/).',
      );
      return;
    }

    setSaving(true);
    try {
      // If admin pasted a URL and pressed Publikasikan directly without clicking Ambil Preview first,
      // automatically attempt preview extraction so the 3-step experience stays effortless.
      if (workingDraft.isNew && !workingDraft.previewFetched && !workingDraft.name.trim()) {
        try {
          const preview = await requestSmartDemoPreview(rawUrl);
          workingDraft = {
            ...workingDraft,
            demoUrl: preview.finalUrl,
            domain: preview.domain,
            name: preview.name,
            id: slugifyId(preview.name || preview.domain),
            subtitle: preview.subtitle,
            description: preview.description || preview.subtitle,
            pageTitle: preview.pageTitle,
            metaDescription: preview.metaDescription,
            ogTitle: preview.ogTitle,
            ogDescription: preview.ogDescription,
            ogImageUrl: preview.ogImageUrl || preview.twitterImageUrl,
            faviconUrl: preview.faviconUrl,
            pendingScreenshotDataUrl: preview.screenshotDataUrl || '',
            screenshotSource: preview.screenshotSource,
            previewUpdatedAt: preview.fetchedAt,
            previewFetched: true,
          };
        } catch {
          // Proceed with domain-derived name if auto-preview fails
        }
      }

      const derivedDomain = workingDraft.domain || extractDisplayDomain(workingDraft.demoUrl);
      const finalName =
        workingDraft.name.trim() ||
        derivedDomain
          .replace(/\.(vercel\.app|netlify\.app|my\.id|com|id)$/i, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

      let cleanId = workingDraft.isNew
        ? slugifyId(workingDraft.id || finalName || derivedDomain)
        : workingDraft.id.trim();

      // Prevent accidental ID collision when creating a brand new app with a duplicate name
      if (workingDraft.isNew && displayList.some((existing) => existing.id === cleanId)) {
        cleanId = `${cleanId.slice(0, 70)}-${Date.now().toString(36).slice(-4)}`;
      }

      if (isUsingFallbackCatalog) {
        await seedDefaultDemoApps();
      }

      // Persist auto-captured screenshot ONCE into Firestore public_assets so visitors never trigger external capture
      let finalScreenshotUrl = workingDraft.screenshotUrl.trim();
      if (workingDraft.pendingScreenshotDataUrl) {
        finalScreenshotUrl = await uploadDataUrlAsPublicAsset(
          workingDraft.pendingScreenshotDataUrl,
          `${cleanId}-preview.jpg`,
        );
      }

      await saveDemoApp(
        {
          id: cleanId,
          orderNumber: Math.max(
            1,
            Math.min(1000, Math.round(Number(workingDraft.orderNumber) || 1)),
          ),
          name: finalName,
          subtitle: workingDraft.subtitle.trim(),
          category: workingDraft.category.trim() || 'Aplikasi Digital',
          description: workingDraft.description.trim(),
          features: workingDraft.features,
          icon: workingDraft.icon || 'LayoutDashboard',
          status: 'demo_tersedia',
          demoUrl: workingDraft.demoUrl.trim(),
          screenshotUrl: finalScreenshotUrl,
          isVisible: workingDraft.isVisible,
          domain: derivedDomain,
          pageTitle: workingDraft.pageTitle,
          metaDescription: workingDraft.metaDescription,
          ogTitle: workingDraft.ogTitle,
          ogDescription: workingDraft.ogDescription,
          ogImageUrl: workingDraft.ogImageUrl,
          faviconUrl: workingDraft.faviconUrl,
          videoPreviewUrl: workingDraft.videoPreviewUrl.trim(),
          screenshotSource: workingDraft.screenshotSource,
          previewUpdatedAt: workingDraft.previewUpdatedAt || new Date().toISOString(),
        },
        workingDraft.isNew,
      );

      toast(
        'success',
        workingDraft.isNew
          ? 'Aplikasi berhasil dipublikasikan'
          : 'Perubahan aplikasi tersimpan',
        `"${finalName}" langsung sinkron di Galeri Aplikasi SAKITA.`,
      );
      setDraft(null);
    } catch (err) {
      toast(
        'error',
        'Gagal menyimpan aplikasi',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshRowPreview = async (app: DemoAppItem) => {
    if (refreshingId || busyId) return;
    if (!isSafeHttpUrl(app.demoUrl)) {
      toast('error', 'Aplikasi ini belum memiliki URL demo yang valid');
      return;
    }

    setRefreshingId(app.id);
    try {
      if (isUsingFallbackCatalog) {
        await seedDefaultDemoApps();
      }
      const preview = await requestSmartDemoPreview(app.demoUrl);
      let nextScreenshotUrl = app.screenshotUrl;
      if (preview.screenshotDataUrl) {
        nextScreenshotUrl = await uploadDataUrlAsPublicAsset(
          preview.screenshotDataUrl,
          `${app.id}-preview.jpg`,
        );
      }

      await saveDemoApp(
        {
          ...app,
          demoUrl: preview.finalUrl,
          domain: preview.domain,
          pageTitle: preview.pageTitle || app.pageTitle,
          metaDescription: preview.metaDescription || app.metaDescription,
          ogTitle: preview.ogTitle || app.ogTitle,
          ogDescription: preview.ogDescription || app.ogDescription,
          ogImageUrl: preview.ogImageUrl || preview.twitterImageUrl || app.ogImageUrl,
          faviconUrl: preview.faviconUrl || app.faviconUrl,
          description: app.description?.trim() ? app.description : preview.description,
          screenshotUrl: nextScreenshotUrl,
          screenshotSource: preview.screenshotDataUrl
            ? preview.screenshotSource
            : app.screenshotSource || preview.screenshotSource,
          previewUpdatedAt: preview.fetchedAt,
          status: 'demo_tersedia',
        },
        false,
      );

      toast(
        preview.screenshotStatus === 'captured' ? 'success' : 'info',
        `Preview "${app.name}" diperbarui`,
        preview.screenshotMessage,
      );
    } catch (err) {
      toast(
        'error',
        `Gagal memperbarui preview "${app.name}"`,
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setRefreshingId(null);
    }
  };

  const handleTogglePublish = async (app: DemoAppItem) => {
    if (busyId) return;
    const currentlyPublished =
      app.isVisible && app.status === 'demo_tersedia' && isSafeHttpUrl(app.demoUrl);

    if (!currentlyPublished && !isSafeHttpUrl(app.demoUrl)) {
      toast(
        'error',
        'Tidak dapat mempublikasikan tanpa URL demo',
        'Tambahkan Link Aplikasi Demo melalui tombol Edit terlebih dahulu.',
      );
      return;
    }

    setBusyId(app.id);
    try {
      if (isUsingFallbackCatalog) {
        await seedDefaultDemoApps();
      }
      await saveDemoApp(
        {
          ...app,
          isVisible: !currentlyPublished,
          status: !currentlyPublished ? 'demo_tersedia' : app.status,
        },
        false,
      );
      toast(
        'success',
        !currentlyPublished
          ? `"${app.name}" kini dipublikasikan`
          : `"${app.name}" disembunyikan dari halaman utama`,
      );
    } catch (err) {
      toast(
        'error',
        'Gagal mengubah status publikasi',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (busyId || targetIdx < 0 || targetIdx >= displayList.length) return;
    const current = displayList[index];
    const neighbor = displayList[targetIdx];
    setBusyId(current.id);
    try {
      if (isUsingFallbackCatalog) {
        await seedDefaultDemoApps();
      }
      const nextCurrentOrder =
        neighbor.orderNumber === current.orderNumber
          ? Math.max(1, current.orderNumber + direction)
          : neighbor.orderNumber;
      const nextNeighborOrder = current.orderNumber;
      await Promise.all([
        saveDemoApp({ ...current, orderNumber: nextCurrentOrder }, false),
        saveDemoApp({ ...neighbor, orderNumber: nextNeighborOrder }, false),
      ]);
      toast('success', 'Urutan tampilan aplikasi diperbarui');
    } catch (err) {
      toast(
        'error',
        'Gagal mengubah urutan',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (app: DemoAppItem) => {
    if (busyId) return;
    setBusyId(app.id);
    try {
      if (isUsingFallbackCatalog) {
        await seedDefaultDemoApps();
      }
      await deleteDemoApp(app);
      setConfirmDeleteId(null);
      toast('success', 'Aplikasi dihapus', `"${app.name}" dihapus dari Galeri Aplikasi SAKITA.`);
    } catch (err) {
      toast(
        'error',
        'Gagal menghapus aplikasi',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 border border-cyan-200">
            <Sparkles className="h-3 w-3" />
            <span>SAKITA Smart Auto Preview Gallery</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            Manajemen Galeri Aplikasi
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Cukup tempel link aplikasi demo, ambil preview &amp; screenshot otomatis, lalu
            publikasikan — langsung tampil pada halaman utama tanpa edit kode atau redeploy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {needsOfficialSync && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSyncOfficialApps}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
              <span>Sinkronkan {DEFAULT_DEMO_APPS.length} Aplikasi Resmi</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Aplikasi</span>
          </button>
        </div>
      </div>

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Aplikasi di Database</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tersimpan &amp; tersinkron di Firestore</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <p className="text-xs font-medium text-emerald-800">Dipublikasikan di Website</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.published}
          </p>
          <p className="mt-1 text-xs text-emerald-800/80">
            Hanya aplikasi aktif ber-URL demo yang tampil ke publik
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Disembunyikan / Nonaktif</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-600 tabular-nums">
            {stats.hidden}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tidak ditampilkan pada galeri publik</p>
        </div>
      </div>

      {/* Compact Management Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Urutan</th>
                <th className="px-4 py-3">Thumbnail</th>
                <th className="px-4 py-3">Nama Aplikasi</th>
                <th className="px-4 py-3">URL Demo</th>
                <th className="px-4 py-3">Status Publikasi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {displayList.map((app, index) => {
                const hasUrl = isSafeHttpUrl(app.demoUrl);
                const isPublished = app.isVisible && app.status === 'demo_tersedia' && hasUrl;
                const isBusy = busyId === app.id;
                const isRefreshing = refreshingId === app.id;
                const domain = extractDisplayDomain(app.demoUrl, app.domain);

                return (
                  <tr
                    key={app.id}
                    className={`hover:bg-slate-50/80 ${!isPublished ? 'bg-slate-50/50 opacity-75' : ''}`}
                  >
                    {/* Order */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="w-6 font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {String(app.orderNumber).padStart(2, '0')}
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={index === 0 || Boolean(busyId)}
                            onClick={() => handleMoveOrder(index, -1)}
                            title="Naikkan urutan"
                            className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={index === displayList.length - 1 || Boolean(busyId)}
                            onClick={() => handleMoveOrder(index, 1)}
                            title="Turunkan urutan"
                            className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* 16:9 Thumbnail */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="w-24">
                        <DemoAppPreviewVisual
                          name={app.name}
                          domain={domain}
                          screenshotUrl={app.screenshotUrl}
                          ogImageUrl={app.ogImageUrl}
                          faviconUrl={app.faviconUrl}
                          icon={app.icon}
                          category={app.category}
                          compact
                          className="rounded-lg border-slate-200"
                        />
                      </div>
                    </td>

                    {/* Name & Description */}
                    <td className="px-4 py-3 min-w-[200px] max-w-[280px]">
                      <p className="font-semibold text-slate-900">{app.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {app.description || app.subtitle || domain}
                      </p>
                    </td>

                    {/* Demo URL */}
                    <td className="px-4 py-3 max-w-[220px]">
                      {hasUrl ? (
                        <a
                          href={app.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 font-mono text-[11px] font-medium text-indigo-600 hover:underline"
                        >
                          <span className="truncate">{domain}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">Belum ada URL</span>
                      )}
                    </td>

                    {/* Publication Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePublish(app)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          isPublished
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {isPublished ? (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Dipublikasikan</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>Disembunyikan</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {hasUrl && (
                          <button
                            type="button"
                            disabled={Boolean(refreshingId) || isBusy}
                            onClick={() => handleRefreshRowPreview(app)}
                            title="Perbarui Preview & Screenshot Otomatis"
                            className="inline-flex items-center gap-1 rounded-md border border-cyan-200 bg-cyan-50 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-800 hover:bg-cyan-100 disabled:opacity-50"
                          >
                            {isRefreshing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" />
                            )}
                            <span className="hidden xl:inline">Perbarui Preview</span>
                          </button>
                        )}

                        {hasUrl && (
                          <a
                            href={app.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Demo di Tab Baru"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span className="hidden 2xl:inline">Buka Demo</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditModal(app)}
                          title="Edit Aplikasi"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        {confirmDeleteId === app.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(app)}
                              className="rounded-md bg-rose-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-600"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(app.id)}
                            title="Hapus Aplikasi"
                            className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================================
          PREMIUM SMART AUTO PREVIEW MODAL (PASTE LINK -> AUTO PREVIEW -> PUBLISH)
         ===================================================================== */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={() => !saving && !fetchingPreview && setDraft(null)}
        >
          <form
            onSubmit={handlePublishDraft}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {draft.isNew ? 'Tambahkan Aplikasi Baru' : `Edit ${draft.name}`}
                </h2>
                <p className="text-xs text-slate-500">
                  Tempel link aplikasi demo → Ambil Preview Otomatis → Publikasikan.
                </p>
              </div>
              <button
                type="button"
                disabled={saving || fetchingPreview}
                onClick={() => setDraft(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* STEP 1: Single Primary Input + Auto Preview CTA */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <label
                  htmlFor="sakita-demo-url-input"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
                >
                  <Link2 className="h-3.5 w-3.5 text-cyan-600" />
                  <span>Link Aplikasi Demo</span>
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="sakita-demo-url-input"
                    type="url"
                    required
                    value={draft.demoUrl}
                    onChange={(e) => setDraft({ ...draft, demoUrl: e.target.value })}
                    placeholder="https://nama-aplikasi.vercel.app/"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={fetchingPreview || !draft.demoUrl.trim()}
                    onClick={handleFetchSmartPreview}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 text-xs font-bold text-white transition-colors hover:bg-cyan-700 disabled:opacity-50 whitespace-nowrap sm:h-auto"
                  >
                    {fetchingPreview ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Mengambil Preview...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Ambil Preview Otomatis</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Sistem mengambil nama aplikasi, metadata, dan screenshot halaman depan (1280×720)
                  secara otomatis melalui backend aman.
                </p>
              </div>

              {/* Status Feedback Banner after Auto Preview */}
              {draft.previewMessage && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                    draft.previewTone === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {draft.previewTone === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <p>{draft.previewMessage}</p>
                </div>
              )}

              {/* STEP 2: Live Public Card Preview */}
              {(draft.previewFetched || draft.name || draft.screenshotUrl || draft.pendingScreenshotDataUrl) && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Preview Tampilan Kartu Publik
                  </p>
                  <div className="mx-auto max-w-sm rounded-2xl border border-slate-800 bg-gradient-to-b from-[#0F1B33] to-[#0A1324] p-3.5 text-white shadow-lg">
                    <DemoAppPreviewVisual
                      name={draft.name || extractDisplayDomain(draft.demoUrl)}
                      domain={draft.domain || extractDisplayDomain(draft.demoUrl)}
                      screenshotDataUrl={draft.pendingScreenshotDataUrl}
                      screenshotUrl={draft.screenshotUrl}
                      ogImageUrl={draft.ogImageUrl}
                      faviconUrl={draft.faviconUrl}
                      icon={draft.icon}
                      category={draft.category}
                    />
                    <div className="mt-3">
                      <p className="font-display text-sm font-bold text-[#F8FAFC]">
                        {draft.name || 'Nama Aplikasi Otomatis'}
                      </p>
                      {(draft.description || draft.subtitle) && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#94A3B8]">
                          {draft.description || draft.subtitle}
                        </p>
                      )}
                      <div className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#22D3EE] text-[11px] font-bold text-[#080F1D]">
                        <span>Coba Demo</span>
                        <ExternalLink className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Optional Manual Adjustments (Collapsible, Nothing Required) */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setShowOptionalFields((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Edit Informasi Tambahan (Opsional)</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      showOptionalFields ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showOptionalFields && (
                  <div className="space-y-4 border-t border-slate-200 p-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="block text-xs font-medium text-slate-700">
                          Nama Aplikasi (otomatis jika kosong)
                        </label>
                        <input
                          type="text"
                          value={draft.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              name: e.target.value,
                              id: draft.isNew ? slugifyId(e.target.value) : draft.id,
                            })
                          }
                          placeholder="Contoh: SAKITA ATTENDANCE"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-slate-700">
                          Kategori (Opsional)
                        </label>
                        <input
                          type="text"
                          list="sakita-demo-categories"
                          value={draft.category}
                          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                          placeholder="Aplikasi Digital"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <datalist id="sakita-demo-categories">
                          {PORTFOLIO_GALLERY_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat} />
                          ))}
                          <option value="Penerimaan Peserta Didik Baru" />
                          <option value="Keuangan & SPP Otomatis" />
                          <option value="Manajemen Akademik" />
                          <option value="Ujian & Evaluasi Digital" />
                          <option value="Bisnis & UMKM" />
                          <option value="Pemerintahan & Pelayanan Publik" />
                        </datalist>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700">Urutan</label>
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          value={draft.orderNumber}
                          onChange={(e) =>
                            setDraft({ ...draft, orderNumber: Number(e.target.value) || 1 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Deskripsi Singkat (otomatis dari metadata jika tersedia)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        placeholder="Ringkasan singkat mengenai fungsi karya atau aplikasi..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Link Video Preview (Opsional — untuk karya Video, Animasi, atau Demo)
                      </label>
                      <input
                        type="url"
                        value={draft.videoPreviewUrl}
                        onChange={(e) => setDraft({ ...draft, videoPreviewUrl: e.target.value })}
                        placeholder="https://youtube.com/... atau https://youtu.be/..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    {/* Optional Manual Screenshot Override */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Ganti Screenshot Manual (Opsional)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Gunakan jika ingin mengganti hasil screenshot otomatis dengan gambar
                          pilihan Anda (JPG/PNG/WEBP).
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                          {uploadingShot ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImagePlus className="h-3.5 w-3.5" />
                          )}
                          <span>{uploadingShot ? 'Mengunggah...' : 'Unggah Gambar'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleUploadManualScreenshot}
                            disabled={uploadingShot}
                            className="hidden"
                          />
                        </label>
                        {(draft.screenshotUrl || draft.pendingScreenshotDataUrl) && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                screenshotUrl: '',
                                pendingScreenshotDataUrl: '',
                              })
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={draft.isVisible}
                        onChange={(e) => setDraft({ ...draft, isVisible: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900"
                      />
                      <span>Publikasikan langsung di Galeri Aplikasi pada halaman utama</span>
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                disabled={saving || fetchingPreview}
                onClick={() => setDraft(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || fetchingPreview || uploadingShot || !draft.demoUrl.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {saving
                    ? 'Mempublikasikan...'
                    : draft.isNew
                      ? 'Publikasikan'
                      : 'Simpan Perubahan'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
