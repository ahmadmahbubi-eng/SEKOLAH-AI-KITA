import { useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_LEARNING_TRACKS } from '../../lib/institutionalDefaults';
import {
  deleteLearningTrack,
  saveLearningTrack,
  seedDefaultLearningTracks,
} from '../../lib/sakitaService';
import type { LearningTrack, Program } from '../../types';

interface AdminLearningTracksProps {
  tracks: LearningTrack[];
  programs: Program[];
}

const TRACK_ICON_CHOICES = [
  'Code2',
  'Globe',
  'Palette',
  'Film',
  'Megaphone',
  'BookOpen',
  'Workflow',
  'Mic',
  'GraduationCap',
  'Briefcase',
  'Layers',
  'Compass',
];

function slugifyId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

export function AdminLearningTracks({ tracks, programs }: AdminLearningTracksProps) {
  const { toast } = useToast();
  const [editing, setEditing] = useState<{ item: LearningTrack; isNew: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const displayTracks = useMemo(() => {
    const source = tracks.length > 0 ? tracks : DEFAULT_LEARNING_TRACKS;
    return [...source].sort((a, b) => (a.orderNumber || 99) - (b.orderNumber || 99));
  }, [tracks]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultLearningTracks();
      toast(
        'success',
        count > 0 ? `${count} bidang pembelajaran resmi ditambahkan` : 'Semua 10 bidang sudah sinkron',
      );
    } catch (err) {
      toast('error', 'Gagal sinkronisasi bidang', err instanceof Error ? err.message : undefined);
    } finally {
      setSeeding(false);
    }
  };

  const openNew = () => {
    const nextOrder = displayTracks.reduce((m, t) => Math.max(m, t.orderNumber || 0), 0) + 1;
    setEditing({
      isNew: true,
      item: {
        id: '',
        number: String(nextOrder).padStart(2, '0'),
        name: '',
        fieldTitle: '',
        description: '',
        icon: 'Layers',
        orderNumber: nextOrder,
        isActive: true,
        linkedProgramIds: [],
      },
    });
  };

  const handleSave = async () => {
    if (!editing || saving) return;
    const item = editing.item;
    if (!item.name.trim() || !item.fieldTitle.trim() || !item.description.trim()) {
      toast('error', 'Lengkapi nama bidang, judul keahlian, dan deskripsi.');
      return;
    }
    const finalId = item.id.trim() || slugifyId(item.name);
    if (!finalId) {
      toast('error', 'Nama bidang tidak valid.');
      return;
    }
    setSaving(true);
    try {
      await saveLearningTrack({ ...item, id: finalId }, editing.isNew);
      toast('success', 'Bidang pembelajaran berhasil disimpan');
      setEditing(null);
    } catch (err) {
      toast('error', 'Gagal menyimpan bidang', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (track: LearningTrack) => {
    try {
      await saveLearningTrack({ ...track, isActive: !track.isActive }, false);
      toast('success', track.isActive ? 'Bidang disembunyikan' : 'Bidang ditampilkan');
    } catch (err) {
      toast('error', 'Gagal memperbarui status', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDelete = async (track: LearningTrack) => {
    try {
      await deleteLearningTrack(track);
      toast('success', `Bidang ${track.name} dihapus`);
    } catch (err) {
      toast('error', 'Gagal menghapus bidang', err instanceof Error ? err.message : undefined);
    }
  };

  const toggleLinkedProgram = (programId: string) => {
    if (!editing) return;
    const current = new Set(editing.item.linkedProgramIds || []);
    if (current.has(programId)) current.delete(programId);
    else current.add(programId);
    setEditing({
      ...editing,
      item: { ...editing.item, linkedProgramIds: Array.from(current) },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
            <Layers className="h-4 w-4" />
            <span>Kurikulum Ekosistem AI</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Bidang Pembelajaran ({displayTracks.length})
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar bidang AI SAKITA dan hubungkan ke kelas atau bootcamp aktif agar tombol
            &ldquo;Lihat Kelas Tersedia&rdquo; tampil otomatis di halaman Mengenal SAKITA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tracks.length < DEFAULT_LEARNING_TRACKS.length && (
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
              <span>Sinkronkan 10 Bidang Resmi</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Bidang</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {displayTracks.map((track) => {
          const linkedCount = (track.linkedProgramIds || []).filter((id) =>
            programs.some((p) => p.id === id && p.status !== 'archived'),
          ).length;

          return (
            <div
              key={track.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 ${
                track.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-amber-700">
                      {track.number}. {track.name}
                    </p>
                    <h2 className="mt-0.5 font-display text-base font-bold text-slate-900">
                      {track.fieldTitle}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    #{track.orderNumber}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{track.description}</p>
                <p className="mt-3 text-[11px] font-medium text-slate-500">
                  Kelas terhubung: <strong className="text-slate-800">{linkedCount}</strong> ·
                  Status:{' '}
                  <strong className={track.isActive ? 'text-emerald-700' : 'text-slate-500'}>
                    {track.isActive ? 'Aktif' : 'Disembunyikan'}
                  </strong>
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing({ item: { ...track }, isNew: false })}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(track)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {track.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{track.isActive ? 'Sembunyikan' : 'Tampilkan'}</span>
                </button>
                {tracks.some((t) => t.id === track.id) && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(track)}
                    className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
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
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editing.isNew ? 'Tambah Bidang Pembelajaran' : `Edit ${editing.item.name}`}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nomor (01-10)</label>
                  <input
                    type="text"
                    value={editing.item.number}
                    onChange={(e) =>
                      setEditing({ ...editing, item: { ...editing.item, number: e.target.value } })
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Urutan Tampil</label>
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
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Bidang (contoh: SAKITA AI DEVELOPER)
                </label>
                <input
                  type="text"
                  value={editing.item.name}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, name: e.target.value } })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Judul Fokus Keahlian
                  </label>
                  <input
                    type="text"
                    value={editing.item.fieldTitle}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, fieldTitle: e.target.value },
                      })
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Ikon</label>
                  <select
                    value={editing.item.icon || 'Layers'}
                    onChange={(e) =>
                      setEditing({ ...editing, item: { ...editing.item, icon: e.target.value } })
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  >
                    {TRACK_ICON_CHOICES.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Deskripsi</label>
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
                  Hubungkan ke Program / Kelas Tersedia
                </label>
                <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3">
                  {programs.filter((p) => p.status !== 'archived').length === 0 ? (
                    <p className="text-xs text-slate-500">Belum ada program aktif.</p>
                  ) : (
                    programs
                      .filter((p) => p.status !== 'archived')
                      .map((prog) => {
                        const checked = (editing.item.linkedProgramIds || []).includes(prog.id);
                        return (
                          <label
                            key={prog.id}
                            className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleLinkedProgram(prog.id)}
                            />
                            <span className="truncate font-medium">{prog.name}</span>
                            <span className="text-[11px] text-slate-400">
                              ({prog.isFree ? 'Gratis' : prog.status})
                            </span>
                          </label>
                        );
                      })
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
                <span>Simpan Bidang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
