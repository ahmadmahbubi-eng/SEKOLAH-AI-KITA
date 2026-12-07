import { useEffect, useState } from 'react';
import {
  Building2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_INSTITUTION_PROFILE } from '../../lib/institutionalDefaults';
import { saveInstitutionProfile, uploadAdminAsset } from '../../lib/sakitaService';
import { ResolvedAssetImage } from '../ResolvedAssetImage';
import type { InstitutionAdvantageItem, InstitutionProfile } from '../../types';

interface AdminInstitutionProfileProps {
  profile: InstitutionProfile;
}

type ProfileTab = 'identitas' | 'narasi' | 'filosofi' | 'visimisi' | 'founder' | 'penutup';

function linesToParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function paragraphsToLines(arr: string[]): string {
  return (arr || []).join('\n\n');
}

export function AdminInstitutionProfile({ profile }: AdminInstitutionProfileProps) {
  const { toast } = useToast();
  const [tab, setTab] = useState<ProfileTab>('identitas');
  const [draft, setDraft] = useState<InstitutionProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveInstitutionProfile(draft);
      toast('success', 'Profil SAKITA berhasil disimpan', 'Perubahan langsung tampil di website.');
    } catch (err) {
      toast(
        'error',
        'Gagal menyimpan Profil SAKITA',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFounderPhoto = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const url = await uploadAdminAsset(file);
      setDraft((prev) => ({ ...prev, founderPhotoUrl: url }));
      toast('success', 'Foto founder berhasil diunggah', 'Klik Simpan Perubahan untuk menerapkan.');
    } catch (err) {
      toast('error', 'Gagal mengunggah foto founder', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUploadInstitutionalCover = async (file: File) => {
    setUploadingCover(true);
    try {
      const url = await uploadAdminAsset(file);
      setDraft((prev) => ({ ...prev, institutionalCoverUrl: url }));
      toast('success', 'Gambar cover SEO institusi berhasil diunggah');
    } catch (err) {
      toast('error', 'Gagal mengunggah gambar cover', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingCover(false);
    }
  };

  const updateAdvantage = (
    idx: number,
    patch: Partial<InstitutionAdvantageItem>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      advantages: prev.advantages.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const addAdvantage = () => {
    setDraft((prev) => ({
      ...prev,
      advantages: [
        ...prev.advantages,
        { title: 'KEUNGGULAN BARU', description: 'Deskripsi singkat keunggulan pembelajaran.' },
      ],
    }));
  };

  const removeAdvantage = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      advantages: prev.advantages.filter((_, i) => i !== idx),
    }));
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_INSTITUTION_PROFILE });
    toast('info', 'Konten dikembalikan ke draf resmi V5.0', 'Klik Simpan Perubahan untuk menerapkan.');
  };

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'identitas', label: 'Identitas & Beranda' },
    { id: 'narasi', label: 'Tentang & Sejarah' },
    { id: 'filosofi', label: 'Filosofi & Keunggulan' },
    { id: 'visimisi', label: 'Visi & Misi' },
    { id: 'founder', label: 'Founder & Pesan' },
    { id: 'penutup', label: 'Penutup & Kontak' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
            <Building2 className="h-4 w-4" />
            <span>Identitas Lembaga Permanen</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Profil SAKITA
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola narasi institusi, filosofi pembelajaran, visi-misi, profil founder, dan informasi
            resmi untuk halaman Beranda, Mengenal SAKITA (/tentang), dan Kontak (/kontak).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Muat Teks Resmi</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Form Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        {tab === 'identitas' && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Nama Lembaga</label>
                <input
                  type="text"
                  value={draft.brandName}
                  onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Singkatan</label>
                <input
                  type="text"
                  value={draft.shortName}
                  onChange={(e) => setDraft({ ...draft, shortName: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Tagline Utama</label>
                <input
                  type="text"
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">
                Section Pengenalan di Beranda (MENGENAL SAKITA)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Label Atas</label>
                  <input
                    type="text"
                    value={draft.homeLabel}
                    onChange={(e) => setDraft({ ...draft, homeLabel: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    3 Prinsip Beranda (1 baris per prinsip)
                  </label>
                  <textarea
                    rows={3}
                    value={(draft.homePrinciples || []).join('\n')}
                    onChange={(e) =>
                      setDraft({ ...draft, homePrinciples: linesToParagraphs(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Headline Beranda
                </label>
                <textarea
                  rows={2}
                  value={draft.homeHeadline}
                  onChange={(e) => setDraft({ ...draft, homeHeadline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat Beranda
                </label>
                <textarea
                  rows={3}
                  value={draft.homeDescription}
                  onChange={(e) => setDraft({ ...draft, homeDescription: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <label className="block text-xs font-semibold text-slate-700">
                Cover / Open Graph Institusi (Digunakan saat membagikan /tentang, /galeri, /kontak)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <div className="h-16 w-28 overflow-hidden rounded-lg border border-slate-200 bg-slate-900 p-2">
                  <ResolvedAssetImage
                    src={draft.institutionalCoverUrl}
                    alt="Cover Institusi SAKITA"
                    className="h-full w-full object-contain"
                  />
                </div>
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  {uploadingCover ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{uploadingCover ? 'Mengunggah...' : 'Unggah Cover Institusi'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadInstitutionalCover(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </>
        )}

        {tab === 'narasi' && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Label Header Halaman /tentang
                </label>
                <input
                  type="text"
                  value={draft.aboutTitle}
                  onChange={(e) => setDraft({ ...draft, aboutTitle: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Headline Utama /tentang (Enter untuk baris baru)
                </label>
                <textarea
                  rows={2}
                  value={draft.aboutHeadline}
                  onChange={(e) => setDraft({ ...draft, aboutHeadline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Judul Bagian &ldquo;Apa Itu SEKOLAH AI KITA?&rdquo;
              </label>
              <input
                type="text"
                value={draft.whatIsSakitaTitle}
                onChange={(e) => setDraft({ ...draft, whatIsSakitaTitle: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <label className="mt-3 block text-xs font-semibold text-slate-700">
                Paragraf (pisahkan antar paragraf dengan Enter)
              </label>
              <textarea
                rows={7}
                value={paragraphsToLines(draft.whatIsSakitaParagraphs)}
                onChange={(e) =>
                  setDraft({ ...draft, whatIsSakitaParagraphs: linesToParagraphs(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
              />
            </div>

            <div className="border-t border-slate-200 pt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Judul Bagian &ldquo;Mengapa SAKITA Didirikan?&rdquo;
              </label>
              <input
                type="text"
                value={draft.whyFoundedTitle}
                onChange={(e) => setDraft({ ...draft, whyFoundedTitle: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <label className="mt-3 block text-xs font-semibold text-slate-700">
                Paragraf (pisahkan antar paragraf dengan Enter)
              </label>
              <textarea
                rows={9}
                value={paragraphsToLines(draft.whyFoundedParagraphs)}
                onChange={(e) =>
                  setDraft({ ...draft, whyFoundedParagraphs: linesToParagraphs(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
              />
            </div>
          </>
        )}

        {tab === 'filosofi' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Headline Filosofi Pembelajaran (Enter untuk baris baru)
              </label>
              <textarea
                rows={3}
                value={draft.philosophyHeadline}
                onChange={(e) => setDraft({ ...draft, philosophyHeadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Paragraf Filosofi (pisahkan dengan Enter)
              </label>
              <textarea
                rows={6}
                value={paragraphsToLines(draft.philosophyParagraphs)}
                onChange={(e) =>
                  setDraft({ ...draft, philosophyParagraphs: linesToParagraphs(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  5 Prinsip Pembelajaran (1 baris per poin)
                </label>
                <textarea
                  rows={5}
                  value={(draft.philosophyPrinciples || []).join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      philosophyPrinciples: linesToParagraphs(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan Jujur Kecepatan Belajar
                </label>
                <textarea
                  rows={5}
                  value={draft.philosophyNote}
                  onChange={(e) => setDraft({ ...draft, philosophyNote: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Keunggulan Pembelajaran ({draft.advantages.length} Poin)
                </h2>
                <button
                  type="button"
                  onClick={addAdvantage}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Poin</span>
                </button>
              </div>
              <div className="mt-3 space-y-3">
                {draft.advantages.map((adv, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      value={adv.title}
                      onChange={(e) => updateAdvantage(idx, { title: e.target.value })}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold sm:col-span-4"
                      placeholder="Judul Keunggulan"
                    />
                    <input
                      type="text"
                      value={adv.description}
                      onChange={(e) => updateAdvantage(idx, { description: e.target.value })}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:col-span-7"
                      placeholder="Penjelasan singkat"
                    />
                    <button
                      type="button"
                      onClick={() => removeAdvantage(idx)}
                      aria-label="Hapus keunggulan"
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'visimisi' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Visi SAKITA</label>
              <textarea
                rows={4}
                value={draft.vision}
                onChange={(e) => setDraft({ ...draft, vision: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Misi SAKITA (1 baris per poin misi)
              </label>
              <textarea
                rows={9}
                value={(draft.missions || []).join('\n')}
                onChange={(e) =>
                  setDraft({ ...draft, missions: linesToParagraphs(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
              />
            </div>
          </>
        )}

        {tab === 'founder' && (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Foto Resmi Founder (Gunakan foto asli)
                </label>
                <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                  <div className="aspect-[4/5] w-full">
                    <ResolvedAssetImage
                      src={draft.founderPhotoUrl}
                      alt={draft.founderName}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
                <label className="mt-3 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  {uploadingPhoto ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{uploadingPhoto ? 'Mengunggah...' : 'Ganti Foto Founder'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadFounderPhoto(f);
                    }}
                  />
                </label>
              </div>

              <div className="space-y-4 lg:col-span-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Nama Founder
                    </label>
                    <input
                      type="text"
                      value={draft.founderName}
                      onChange={(e) => setDraft({ ...draft, founderName: e.target.value })}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Jabatan</label>
                    <input
                      type="text"
                      value={draft.founderRole}
                      onChange={(e) => setDraft({ ...draft, founderRole: e.target.value })}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Profesi</label>
                  <input
                    type="text"
                    value={draft.founderProfession}
                    onChange={(e) => setDraft({ ...draft, founderProfession: e.target.value })}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Biografi Founder (pisahkan paragraf dengan Enter)
                  </label>
                  <textarea
                    rows={7}
                    value={paragraphsToLines(draft.founderBioParagraphs)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        founderBioParagraphs: linesToParagraphs(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Pesan dari Founder (pisahkan paragraf dengan Enter)
                </label>
                <textarea
                  rows={8}
                  value={paragraphsToLines(draft.founderMessageParagraphs)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      founderMessageParagraphs: linesToParagraphs(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kutipan Utama Founder (Pull Quote)
                </label>
                <textarea
                  rows={2}
                  value={draft.founderMessageQuote}
                  onChange={(e) => setDraft({ ...draft, founderMessageQuote: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>
          </>
        )}

        {tab === 'penutup' && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Judul CTA Penutup /tentang
                </label>
                <input
                  type="text"
                  value={draft.closingTitle}
                  onChange={(e) => setDraft({ ...draft, closingTitle: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kalimat Penutup (Enter untuk baris baru)
                </label>
                <textarea
                  rows={2}
                  value={draft.closingHeadline}
                  onChange={(e) => setDraft({ ...draft, closingHeadline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Paragraf Penutup (pisahkan dengan Enter)
              </label>
              <textarea
                rows={5}
                value={paragraphsToLines(draft.closingParagraphs)}
                onChange={(e) =>
                  setDraft({ ...draft, closingParagraphs: linesToParagraphs(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
              />
            </div>

            <div className="border-t border-slate-200 pt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Judul Halaman Kontak
                </label>
                <input
                  type="text"
                  value={draft.contactTitle}
                  onChange={(e) => setDraft({ ...draft, contactTitle: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  WhatsApp Resmi SAKITA
                </label>
                <input
                  type="text"
                  value={draft.contactWhatsapp}
                  onChange={(e) => setDraft({ ...draft, contactWhatsapp: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Website Resmi SAKITA
                </label>
                <input
                  type="url"
                  value={draft.contactWebsite}
                  onChange={(e) => setDraft({ ...draft, contactWebsite: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
