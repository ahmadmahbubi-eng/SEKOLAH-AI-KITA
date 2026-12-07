import { useMemo, useState } from 'react';
import {
  Cpu,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  AI_TOOL_CATEGORY_LABELS,
  DEFAULT_AI_TOOLS,
} from '../../lib/institutionalDefaults';
import {
  deleteAiTool,
  saveAiTool,
  seedDefaultAiTools,
  uploadAdminAsset,
} from '../../lib/sakitaService';
import { ResolvedAssetImage } from '../ResolvedAssetImage';
import { ToolBrandLogo } from '../landing/ToolBrandLogo';
import type { AiToolCategory, AiToolItem } from '../../types';

interface AdminAiToolsProps {
  tools: AiToolItem[];
}

function slugifyId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

export function AdminAiTools({ tools }: AdminAiToolsProps) {
  const { toast } = useToast();
  const [editing, setEditing] = useState<{ item: AiToolItem; isNew: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const displayTools = useMemo(() => {
    const source = tools.length > 0 ? tools : DEFAULT_AI_TOOLS;
    return [...source].sort((a, b) => (a.orderNumber || 99) - (b.orderNumber || 99));
  }, [tools]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultAiTools();
      toast(
        'success',
        count > 0 ? `${count} tools AI resmi berhasil ditambahkan` : 'Semua tools AI sudah sinkron',
      );
    } catch (err) {
      toast('error', 'Gagal menyinkronkan tools AI', err instanceof Error ? err.message : undefined);
    } finally {
      setSeeding(false);
    }
  };

  const openNew = () => {
    const nextOrder = displayTools.reduce((m, t) => Math.max(m, t.orderNumber || 0), 0) + 1;
    setEditing({
      isNew: true,
      item: {
        id: '',
        name: '',
        category: 'assistant_productivity',
        description: '',
        logoUrl: '',
        officialUrl: '',
        orderNumber: nextOrder,
        isActive: true,
      },
    });
  };

  const handleUploadLogo = async (file: File) => {
    if (!editing) return;
    setUploadingLogo(true);
    try {
      const url = await uploadAdminAsset(file);
      setEditing({ ...editing, item: { ...editing.item, logoUrl: url } });
      toast('success', 'Logo tool berhasil diunggah');
    } catch (err) {
      toast('error', 'Gagal mengunggah logo', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!editing || saving) return;
    const item = editing.item;
    if (!item.name.trim() || !item.description.trim()) {
      toast('error', 'Nama tool dan deskripsi wajib diisi.');
      return;
    }
    const finalId = item.id.trim() || slugifyId(item.name);
    if (!finalId) {
      toast('error', 'Nama tool tidak valid.');
      return;
    }
    setSaving(true);
    try {
      await saveAiTool({ ...item, id: finalId }, editing.isNew);
      toast('success', 'Tool AI berhasil disimpan');
      setEditing(null);
    } catch (err) {
      toast('error', 'Gagal menyimpan tool AI', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (tool: AiToolItem) => {
    try {
      await saveAiTool({ ...tool, isActive: !tool.isActive }, false);
      toast('success', tool.isActive ? 'Tool disembunyikan' : 'Tool ditampilkan');
    } catch (err) {
      toast('error', 'Gagal mengubah status', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDelete = async (tool: AiToolItem) => {
    try {
      await deleteAiTool(tool);
      toast('success', `${tool.name} berhasil dihapus`);
    } catch (err) {
      toast('error', 'Gagal menghapus tool', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
            <Cpu className="h-4 w-4" />
            <span>Ekosistem Teknologi AI</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Tools AI ({displayTools.length})
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar tools AI yang ditampilkan pada halaman Mengenal SAKITA (/tentang).
            Unggah logo resmi atau biarkan kosong untuk menggunakan ikon merek bawaan/tipografi rapi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tools.length < DEFAULT_AI_TOOLS.length && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDefaults}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Database className="h-3.5 w-3.5" />
              )}
              <span>Sinkronkan Tools Resmi</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Tool AI</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayTools.map((tool) => {
          const catMeta = AI_TOOL_CATEGORY_LABELS[tool.category];
          return (
            <div
              key={tool.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 ${
                tool.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center gap-3">
                  {tool.logoUrl?.trim() ? (
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                      <ResolvedAssetImage
                        src={tool.logoUrl}
                        alt={tool.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B192E]">
                      <ToolBrandLogo name={tool.name} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-sm font-bold text-slate-900">
                      {tool.name}
                    </h2>
                    <p className="truncate text-[11px] font-medium text-amber-700">
                      {catMeta.code}. {catMeta.title}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">{tool.description}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing({ item: { ...tool }, isNew: false })}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(tool)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {tool.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{tool.isActive ? 'Sembunyikan' : 'Tampilkan'}</span>
                </button>
                {tools.some((t) => t.id === tool.id) && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(tool)}
                    className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Editor */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editing.isNew ? 'Tambah Tool AI' : `Edit ${editing.item.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Nama Tool AI</label>
                <input
                  type="text"
                  value={editing.item.name}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, name: e.target.value } })
                  }
                  placeholder="Contoh: ChatGPT, Lovable, Emergent"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Kategori</label>
                  <select
                    value={editing.item.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, category: e.target.value as AiToolCategory },
                      })
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  >
                    <option value="assistant_productivity">A. AI Assistant &amp; Productivity</option>
                    <option value="application_development">B. AI Application Development</option>
                    <option value="creative_multimedia">C. AI Creative &amp; Multimedia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Urutan</label>
                  <input
                    type="number"
                    min={1}
                    value={editing.item.orderNumber}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, orderNumber: Number(e.target.value) || 1 },
                      })
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Deskripsi Singkat</label>
                <textarea
                  rows={3}
                  value={editing.item.description}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, description: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Link Resmi (Opsional)
                </label>
                <input
                  type="url"
                  value={editing.item.officialUrl || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, officialUrl: e.target.value },
                    })
                  }
                  placeholder="https://..."
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Logo Resmi (Opsional — Unggah PNG/SVG resmi)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  {editing.item.logoUrl && (
                    <div className="h-10 w-10 overflow-hidden rounded-lg border border-slate-200 p-1">
                      <ResolvedAssetImage
                        src={editing.item.logoUrl}
                        alt="Logo preview"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    {uploadingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingLogo ? 'Mengunggah...' : 'Unggah Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadLogo(f);
                      }}
                    />
                  </label>
                  {editing.item.logoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({ ...editing, item: { ...editing.item, logoUrl: '' } })
                      }
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Hapus Logo
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.item.isActive}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, isActive: e.target.checked },
                    })
                  }
                />
                <span>Tampilkan di halaman Mengenal SAKITA</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span>Simpan Tool</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
