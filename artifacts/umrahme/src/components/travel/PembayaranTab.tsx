import { useCallback, useEffect, useMemo, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { ChevronDown, FileText, Trash2 } from 'lucide-react';
import type { JamaahAccountRow, KeberangkatanRow, TenantRow } from '../../lib/supabase';
import {
  catatPembayaran, fetchPembayaran, fetchRekening, fetchTagihan, hapusPembayaran, hariIni, ringkasTagihan, rupiah, simpanRekening, simpanTagihan,
  type JenisPembayaran, type MetodePembayaran, type PembayaranRow, type StatusBayar, type TagihanRow,
} from '../../lib/pembayaran';
import InvoiceJamaah from './InvoiceJamaah';

const STATUS: Record<StatusBayar, { label: string; color: string; bg: string }> = {
  'belum-diisi': { label: 'Biaya belum diisi', color: '#575757', bg: '#f3f4f6' },
  belum: { label: 'Belum bayar', color: '#b45309', bg: 'rgba(245,158,11,0.12)' },
  mencicil: { label: 'Mencicil', color: '#1d4ed8', bg: 'rgba(37,99,235,0.09)' },
  terlambat: { label: 'Lewat jatuh tempo', color: '#b91c1c', bg: 'rgba(220,38,38,0.09)' },
  lunas: { label: 'Lunas', color: '#15803d', bg: 'rgba(22,163,74,0.10)' },
};
const JENIS: { value: JenisPembayaran; label: string }[] = [{ value: 'dp', label: 'DP' }, { value: 'cicilan', label: 'Cicilan' }, { value: 'pelunasan', label: 'Pelunasan' }];
const METODE: { value: MetodePembayaran; label: string }[] = [{ value: 'transfer', label: 'Transfer' }, { value: 'tunai', label: 'Tunai' }, { value: 'lainnya', label: 'Lainnya' }];

const KOLOM = 'mt-1 block h-10 w-full rounded-xl border border-hairline bg-white px-3 text-[13px] text-ink focus:border-primary focus:outline-none';
const TOMBOL = 'h-10 rounded-xl bg-primary px-4 text-[12.5px] font-semibold text-white disabled:opacity-50';

const pesan = (e: unknown, cadangan: string) => (e instanceof Error ? e.message : cadangan);
const tanggalPendek = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

function Label({ teks, children }: { teks: string; children: ReactNode }) {
  return <label className="block min-w-0 text-[11.5px] font-semibold text-charcoal">{teks}{children}</label>;
}

/** Angka disimpan sebagai digit, ditampilkan dengan titik ribuan. */
function InputRupiah({ nilai, onNilai, ...sisa }: { nilai: string; onNilai: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <span className="relative block">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-charcoal" aria-hidden="true">Rp</span>
      <input {...sisa} inputMode="numeric" value={nilai ? Number(nilai).toLocaleString('id-ID') : ''}
        onChange={(e) => onNilai(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10))} className={`${KOLOM} pl-9 tabular-nums`} />
    </span>
  );
}

function FormTagihan({ tagihan, tombol, onSimpan }: { tagihan?: TagihanRow; tombol: string; onSimpan: (total: number, tempo: string | null) => Promise<void> }) {
  const [total, setTotal] = useState(tagihan ? String(tagihan.total_biaya) : '');
  const [tempo, setTempo] = useState(tagihan?.jatuh_tempo ?? '');
  const [sibuk, setSibuk] = useState(false);
  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!total || sibuk) return;
    setSibuk(true);
    await onSimpan(Number(total), tempo || null);
    setSibuk(false);
  }
  return (
    <form onSubmit={kirim} className="grid grid-cols-2 items-end gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
      <Label teks="Total biaya"><InputRupiah nilai={total} onNilai={setTotal} required placeholder="35.000.000" /></Label>
      <Label teks="Jatuh tempo (opsional)"><input type="date" value={tempo} onChange={(e) => setTempo(e.target.value)} className={KOLOM} /></Label>
      <button type="submit" disabled={!total || sibuk} className={`${TOMBOL} col-span-2 sm:col-span-1`}>{sibuk ? 'Menyimpan...' : tombol}</button>
    </form>
  );
}

function FormBayar({ sisa, adaPembayaran, onCatat }: { sisa: number; adaPembayaran: boolean; onCatat: (isi: Pick<PembayaranRow, 'tanggal' | 'jumlah' | 'jenis' | 'metode' | 'catatan'>) => Promise<boolean> }) {
  const [jumlah, setJumlah] = useState('');
  const [tanggal, setTanggal] = useState(hariIni());
  const [jenis, setJenis] = useState<JenisPembayaran>(adaPembayaran ? 'cicilan' : 'dp');
  const [metode, setMetode] = useState<MetodePembayaran>('transfer');
  const [catatan, setCatatan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!jumlah || !tanggal || sibuk) return;
    if (Number(jumlah) > sisa && !window.confirm(`Jumlah ini lebih besar dari sisa tagihan (${rupiah(sisa)}). Tetap catat?`)) return;
    setSibuk(true);
    if (await onCatat({ jumlah: Number(jumlah), tanggal, jenis, metode, catatan: catatan.trim() || null })) { setJumlah(''); setCatatan(''); setJenis('cicilan'); }
    setSibuk(false);
  }
  return (
    <form onSubmit={kirim} className="grid grid-cols-2 items-end gap-2.5 lg:grid-cols-4">
      <Label teks="Jumlah diterima"><InputRupiah nilai={jumlah} onNilai={setJumlah} required placeholder="5.000.000" /></Label>
      <Label teks="Tanggal"><input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={KOLOM} /></Label>
      <Label teks="Jenis"><select value={jenis} onChange={(e) => {
        const v = e.target.value as JenisPembayaran;
        setJenis(v);
        if (v === 'pelunasan' && !jumlah && sisa) setJumlah(String(sisa));
      }} className={KOLOM}>{JENIS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Label>
      <Label teks="Metode"><select value={metode} onChange={(e) => setMetode(e.target.value as MetodePembayaran)} className={KOLOM}>{METODE.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Label>
      <div className="col-span-2 lg:col-span-3"><Label teks="Catatan (opsional)"><input value={catatan} maxLength={200} onChange={(e) => setCatatan(e.target.value)} className={KOLOM} /></Label></div>
      <button type="submit" disabled={!jumlah || !tanggal || sibuk} className={`${TOMBOL} col-span-2 lg:col-span-1`}>{sibuk ? 'Menyimpan...' : 'Catat pembayaran'}</button>
    </form>
  );
}

export default function PembayaranTab({ tenant, batch, jamaahList }: { tenant: TenantRow; batch: KeberangkatanRow | null; jamaahList: JamaahAccountRow[] }) {
  const [tagihan, setTagihan] = useState<TagihanRow[]>([]);
  const [pembayaran, setPembayaran] = useState<PembayaranRow[]>([]);
  const [rekening, setRekening] = useState('');
  const [draftRekening, setDraftRekening] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [siap, setSiap] = useState(false);
  const [error, setError] = useState('');
  const [cari, setCari] = useState('');
  const [filter, setFilter] = useState<StatusBayar | 'semua'>('semua');
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<string | null>(null);

  const kunciJamaah = jamaahList.map((j) => j.id).join(',');
  const muat = useCallback(async (masihAktif: () => boolean = () => true) => {
    const ids = kunciJamaah ? kunciJamaah.split(',') : [];
    setMemuat(true); setError('');
    try {
      const [t, p, r] = await Promise.all([fetchTagihan(tenant.id, ids), fetchPembayaran(tenant.id, ids), fetchRekening(tenant.id)]);
      if (!masihAktif()) return;
      setTagihan(t); setPembayaran(p); setRekening(r); setDraftRekening(r); setSiap(true);
    } catch (e) {
      if (masihAktif()) { setError(pesan(e, 'Gagal memuat pembayaran.')); setSiap(false); }
    } finally {
      if (masihAktif()) setMemuat(false);
    }
  }, [tenant.id, kunciJamaah]);

  useEffect(() => {
    let aktif = true;
    void muat(() => aktif);
    return () => { aktif = false; };
  }, [muat]);

  const daftar = useMemo(() => {
    const perTagihan = new Map(tagihan.map((t) => [t.jamaah_id, t]));
    const perBayar = new Map<string, PembayaranRow[]>();
    for (const p of pembayaran) perBayar.set(p.jamaah_id, [...(perBayar.get(p.jamaah_id) ?? []), p]);
    return jamaahList.map((jamaah) => {
      const t = perTagihan.get(jamaah.id);
      const bayar = [...(perBayar.get(jamaah.id) ?? [])].sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.created_at.localeCompare(b.created_at));
      return { jamaah, tagihan: t, bayar, ...ringkasTagihan(t, bayar) };
    });
  }, [jamaahList, tagihan, pembayaran]);

  const total = daftar.reduce((n, d) => n + d.total, 0);
  const terbayar = daftar.reduce((n, d) => n + d.terbayar, 0);
  const sisa = daftar.reduce((n, d) => n + d.sisa, 0);
  const lebih = daftar.reduce((n, d) => n + d.lebih, 0);
  const jumlahStatus = (s: StatusBayar) => daftar.filter((d) => d.status === s).length;
  const tanpaTagihan = daftar.filter((d) => !d.tagihan);
  const kata = cari.trim().toLowerCase();
  const tampil = daftar.filter((d) => (filter === 'semua' || d.status === filter) && (!kata || `${d.jamaah.nama} ${d.jamaah.nomor_jamaah}`.toLowerCase().includes(kata)));
  const dataInvoice = daftar.find((d) => d.jamaah.id === invoice);
  const tutupInvoice = useCallback(() => setInvoice(null), []);

  async function terapkanTagihan(ids: string[], nilai: number, tempo: string | null) {
    setError('');
    try {
      const baru = await simpanTagihan(tenant.id, ids, nilai, tempo);
      setTagihan((lama) => [...lama.filter((t) => !ids.includes(t.jamaah_id)), ...baru]);
    } catch (e) { setError(pesan(e, 'Gagal menyimpan total biaya.')); }
  }

  async function catat(jamaahId: string, isi: Parameters<typeof catatPembayaran>[2]) {
    setError('');
    try {
      const baru = await catatPembayaran(tenant.id, jamaahId, isi);
      setPembayaran((lama) => [...lama, baru]);
      return true;
    } catch (e) { setError(pesan(e, 'Gagal mencatat pembayaran.')); return false; }
  }

  async function hapus(p: PembayaranRow, nama: string) {
    if (!window.confirm(`Hapus pembayaran ${rupiah(p.jumlah)} dari ${nama}? Ini tidak bisa dibatalkan.`)) return;
    setError('');
    try {
      await hapusPembayaran(tenant.id, p.id);
      setPembayaran((lama) => lama.filter((x) => x.id !== p.id));
    } catch (e) { setError(pesan(e, 'Gagal menghapus pembayaran.')); }
  }

  async function simpanRek(e: FormEvent) {
    e.preventDefault();
    setError('');
    try { await simpanRekening(tenant.id, draftRekening.trim()); setRekening(draftRekening.trim()); setDraftRekening(draftRekening.trim()); }
    catch (err) { setError(pesan(err, 'Gagal menyimpan rekening.')); }
  }

  const kosong = (teks: string) => <p className="rounded-2xl border border-dashed border-hairline px-5 py-10 text-center text-[13px] text-charcoal">{teks}</p>;
  if (!batch) return kosong('Pilih atau buat batch keberangkatan terlebih dahulu.');

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[16px] font-bold text-ink">Pembayaran dan invoice</h2>
        <p className="mt-0.5 text-[12px] text-charcoal">Hanya terlihat oleh tim travel, tidak tampil di aplikasi jamaah.</p>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-[12.5px]" style={{ color: '#b91c1c', background: 'rgba(220,38,38,0.07)' }}>
          <span>{error}</span>
          {!siap && !memuat && <button type="button" onClick={() => void muat()} className="flex-none font-semibold underline">Coba lagi</button>}
        </div>
      )}

      {memuat && !siap ? <p className="py-10 text-center text-[12.5px] text-charcoal">Memuat pembayaran...</p>
        : !siap ? null
        : jamaahList.length === 0 ? kosong('Belum ada jamaah di batch ini.')
        : (
        <>
          <div className="rounded-2xl border border-hairline bg-white p-4 shadow-drop-card">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              {[
                { l: 'Total tagihan', v: rupiah(total), w: '#202020' },
                { l: 'Sudah dibayar', v: rupiah(terbayar), w: '#15803d' },
                { l: 'Sisa tagihan', v: rupiah(sisa), w: sisa ? '#b45309' : '#202020' },
                { l: 'Jamaah lunas', v: `${jumlahStatus('lunas')} dari ${daftar.length}`, w: '#202020' },
              ].map((x) => (
                <div key={x.l} className="min-w-0">
                  <dt className="text-[11.5px] text-charcoal">{x.l}</dt>
                  <dd className="mt-0.5 font-display text-[16px] font-bold leading-tight tabular-nums sm:text-[19px]" style={{ color: x.w }}>{x.v}</dd>
                </div>
              ))}
            </dl>
            {lebih > 0 && <p className="mt-2.5 text-[12px] text-charcoal">Sudah termasuk kelebihan bayar {rupiah(lebih)}.</p>}
            {total > 0 && (
              <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-surface-bone" role="progressbar" aria-label="Tagihan yang sudah dibayar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((total - sisa) / total) * 100)}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${((total - sisa) / total) * 100}%` }} />
              </div>
            )}
          </div>

          {tanpaTagihan.length > 0 && (
            <div className="rounded-2xl border border-hairline bg-white p-4 shadow-drop-card">
              <h3 className="text-[13.5px] font-bold text-ink">Isi biaya untuk {tanpaTagihan.length} jamaah sekaligus</h3>
              <p className="mb-3 mt-0.5 text-[12px] text-charcoal">Berlaku untuk yang biayanya belum diisi. Setelah itu tetap bisa diubah per jamaah.</p>
              <FormTagihan tombol="Terapkan" onSimpan={(n, t) => terapkanTagihan(tanpaTagihan.map((d) => d.jamaah.id), n, t)} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:max-w-md">
            <input value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari jamaah" placeholder="Cari nama jamaah" className={KOLOM} />
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Saring status pembayaran" className={KOLOM}>
              <option value="semua">Semua status ({daftar.length})</option>
              {(Object.keys(STATUS) as StatusBayar[]).map((s) => <option key={s} value={s}>{STATUS[s].label} ({jumlahStatus(s)})</option>)}
            </select>
          </div>

          <ul className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-white shadow-drop-card">
            {tampil.length === 0 && <li className="px-4 py-8 text-center text-[12.5px] text-charcoal">Tidak ada jamaah yang cocok.</li>}
            {tampil.map((d) => {
              const buka = terbuka === d.jamaah.id;
              const s = STATUS[d.status];
              return (
                <li key={d.jamaah.id}>
                  <button type="button" aria-expanded={buka} onClick={() => setTerbuka(buka ? null : d.jamaah.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-bone">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{d.jamaah.nama}</span>
                      <span className="mt-0.5 block text-[11.5px] tabular-nums text-charcoal">
                        {d.tagihan ? `${rupiah(d.terbayar)} dari ${rupiah(d.total)}` : d.jamaah.nomor_jamaah}
                        {d.tagihan?.jatuh_tempo && d.sisa > 0 ? `, tempo ${tanggalPendek(d.tagihan.jatuh_tempo)}` : ''}
                      </span>
                    </span>
                    <span className="flex-none rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ color: s.color, background: s.bg }}>{s.label}</span>
                    <ChevronDown className={`h-4 w-4 flex-none text-ash transition-transform ${buka ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {buka && (
                    <div className="space-y-5 px-4 pb-5 pt-2">
                      <FormTagihan key={`${d.tagihan?.total_biaya}-${d.tagihan?.jatuh_tempo}`} tagihan={d.tagihan} tombol="Simpan biaya" onSimpan={(n, t) => terapkanTagihan([d.jamaah.id], n, t)} />
                      {d.tagihan && (
                        <>
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <h3 className="text-[13px] font-bold text-ink">{d.lebih ? `Lebih bayar ${rupiah(d.lebih)}` : d.sisa ? `Sisa ${rupiah(d.sisa)}` : 'Sudah lunas'}</h3>
                              <button type="button" onClick={() => setInvoice(d.jamaah.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-primary" style={{ background: 'color-mix(in srgb, var(--color-primary) 9%, transparent)' }}>
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Lihat invoice
                              </button>
                            </div>
                            {d.bayar.length > 0 && (
                              <ul className="mt-1 divide-y divide-hairline">
                                {d.bayar.map((p) => (
                                  <li key={p.id} className="flex items-center gap-3 py-1.5">
                                    <span className="min-w-0 flex-1">
                                      <span className="block text-[13px] font-semibold tabular-nums text-ink">{rupiah(p.jumlah)}</span>
                                      <span className="block truncate text-[11.5px] text-charcoal">{tanggalPendek(p.tanggal)}, {JENIS.find((o) => o.value === p.jenis)?.label} {METODE.find((o) => o.value === p.metode)?.label.toLowerCase()}{p.catatan ? `. ${p.catatan}` : ''}</span>
                                    </span>
                                    <button type="button" onClick={() => void hapus(p, d.jamaah.nama)} aria-label={`Hapus pembayaran ${rupiah(p.jumlah)}`} className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-ash hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <FormBayar sisa={d.sisa} adaPembayaran={d.bayar.length > 0} onCatat={(isi) => catat(d.jamaah.id, isi)} />
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <form onSubmit={simpanRek} className="rounded-2xl border border-hairline bg-white p-4 shadow-drop-card">
            <Label teks="Rekening tujuan di invoice">
              <textarea rows={2} maxLength={500} value={draftRekening} onChange={(e) => setDraftRekening(e.target.value)} placeholder="Nama bank, nomor rekening, atas nama"
                className="mt-1 block w-full resize-none rounded-xl border border-hairline bg-white px-3 py-2 text-[13px] font-normal text-ink focus:border-primary focus:outline-none" />
            </Label>
            <button type="submit" disabled={draftRekening.trim() === rekening} className={`${TOMBOL} mt-2.5`}>Simpan rekening</button>
          </form>
        </>
      )}

      {dataInvoice?.tagihan && (
        <InvoiceJamaah tenant={tenant} batch={batch} jamaah={dataInvoice.jamaah} tagihan={dataInvoice.tagihan} pembayaran={dataInvoice.bayar} rekening={rekening} onClose={tutupInvoice} />
      )}
    </section>
  );
}
