import { useState } from 'react';
import {
  bulkInsertJamaah, updateJamaah, fetchJamaahTerdaftar, fetchBatchRingkas,
  type KeberangkatanRow, type JamaahAccountRow, type JamaahTerdaftarRow, type BatchRingkasRow,
} from '../../lib/supabase';
import { bacaDaftarJamaah, nomorJamaahBerikutnya } from '../../lib/daftarJamaah';

/**
 * Khusus admin Umrahme: tempel daftar jamaah dari WhatsApp ke satu batch.
 * Sengaja tidak ada di panel travel, karena jumlah jamaah per keberangkatan dihitung untuk tagihan.
 */

type Baris = { nama: string; nomor_jamaah: string; hotel_makkah: string; hotel_madinah: string };

type Status =
  | { jenis: 'baru' }
  | { jenis: 'sudah' }
  | { jenis: 'pindah'; id: string; asal: string }
  | { jenis: 'bentrok'; asal: string };

const UNGU = '#4338ca';
const garis = { border: '1px solid rgba(0,0,0,0.1)' };

export default function ImportDaftarWA({ tenantId, batch, onTersimpan }: {
  tenantId: string;
  batch: KeberangkatanRow;
  onTersimpan: () => void | Promise<void>;
}) {
  const [teks, setTeks] = useState('');
  const [baris, setBaris] = useState<Baris[]>([]);
  const [akun, setAkun] = useState<JamaahTerdaftarRow[]>([]);
  const [batchLain, setBatchLain] = useState<BatchRingkasRow[]>([]);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [hasil, setHasil] = useState('');
  const [sibuk, setSibuk] = useState(false);

  async function muat() {
    const [a, b] = await Promise.all([fetchJamaahTerdaftar(tenantId), fetchBatchRingkas(tenantId)]);
    setAkun(a); setBatchLain(b);
    return { a, b };
  }

  function status(nama: string, a = akun, b = batchLain): Status {
    const kunci = nama.trim().toLowerCase();
    const ada = a.find(x => x.nama.trim().toLowerCase() === kunci);
    if (!kunci || !ada) return { jenis: 'baru' };
    if (ada.keberangkatan_id === batch.id) return { jenis: 'sudah' };
    const asalBatch = b.find(x => x.id === ada.keberangkatan_id);
    const akhir = asalBatch?.tanggal_kepulangan ?? asalBatch?.tanggal_keberangkatan ?? null;
    const selesai = !asalBatch || asalBatch.fase_override === 'selesai'
      || (akhir !== null && akhir < new Date().toLocaleDateString('en-CA'));
    const asal = asalBatch?.nama_batch ?? 'batch lama';
    return selesai ? { jenis: 'pindah', id: ada.id, asal } : { jenis: 'bentrok', asal };
  }

  async function baca() {
    setError(''); setInfo(''); setHasil('');
    const { jamaah, dobel } = bacaDaftarJamaah(teks, batch);
    if (jamaah.length === 0) { setError('Tidak ada nama jamaah yang terbaca. Pastikan satu nama per baris.'); return; }
    setSibuk(true);
    try {
      const { a, b } = await muat();
      const perluNomor = jamaah.filter(j => status(j.nama, a, b).jenis !== 'sudah').length;
      const nomor = nomorJamaahBerikutnya(a.map(x => x.nomor_jamaah), perluNomor);
      let i = 0;
      setBaris(jamaah.map(j => ({ ...j, nomor_jamaah: status(j.nama, a, b).jenis === 'sudah' ? '' : nomor[i++] })));
      if (dobel.length > 0) setInfo(`Ditulis dua kali, cukup diambil sekali: ${dobel.join(', ')}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memeriksa daftar jamaah.');
    } finally { setSibuk(false); }
  }

  function ubah(idx: number, kolom: keyof Baris, nilai: string) {
    setBaris(prev => prev.map((r, i) => i === idx ? { ...r, [kolom]: nilai } : r));
  }

  async function simpan() {
    setSibuk(true); setError('');
    try {
      // Cek ulang ke database: bisa saja ada yang berubah sejak daftar dibaca.
      const { a, b } = await muat();
      const semua = baris.map(r => ({ r, st: status(r.nama, a, b) }));
      const disimpan = semua.filter(x => x.st.jenis !== 'sudah');

      if (disimpan.some(x => !x.r.nama.trim() || !x.r.nomor_jamaah.trim())) throw new Error('Semua baris harus punya Nama & No. Jamaah.');
      const bentrok = semua.filter(x => x.st.jenis === 'bentrok').map(x => x.r.nama.trim());
      if (bentrok.length > 0) throw new Error(`Masih terdaftar di batch lain yang belum selesai: ${bentrok.join(', ')}. Bedakan namanya dulu.`);
      const namaKunci = disimpan.map(x => x.r.nama.trim().toLowerCase());
      if (namaKunci.some((n, i) => namaKunci.indexOf(n) !== i)) throw new Error('Ada nama yang ditulis dua kali di daftar ini.');

      const idDipindah = new Set(disimpan.flatMap(x => x.st.jenis === 'pindah' ? [x.st.id] : []));
      const terpakai = new Set(a.filter(x => !idDipindah.has(x.id)).map(x => x.nomor_jamaah.trim().toLowerCase()));
      const nomorKunci = disimpan.map(x => x.r.nomor_jamaah.trim().toLowerCase());
      const nomorBentrok = disimpan
        .filter((_, i) => terpakai.has(nomorKunci[i]) || nomorKunci.indexOf(nomorKunci[i]) !== i)
        .map(x => x.r.nomor_jamaah.trim());
      if (nomorBentrok.length > 0) throw new Error(`No. Jamaah sudah dipakai: ${[...new Set(nomorBentrok)].join(', ')}.`);

      const baru = disimpan.filter(x => x.st.jenis === 'baru');
      if (baru.length > 0) {
        await bulkInsertJamaah(tenantId, batch.id, baru.map(({ r }) => ({
          nama: r.nama.trim(), nomor_jamaah: r.nomor_jamaah.trim(), fase: 'persiapan',
          hotel_makkah: r.hotel_makkah.trim() || null, hotel_madinah: r.hotel_madinah.trim() || null,
        })));
      }
      // Jamaah lama pindah ke batch ini dengan nomor baru, jadi catatan ibadah dan sertifikat trip lama tidak terbawa.
      let dipindah = 0;
      for (const { r, st } of disimpan) {
        if (st.jenis !== 'pindah') continue;
        await updateJamaah(tenantId, st.id, {
          keberangkatan_id: batch.id, nama: r.nama.trim(), nomor_jamaah: r.nomor_jamaah.trim(),
          hotel_makkah: r.hotel_makkah.trim() || null, hotel_madinah: r.hotel_madinah.trim() || null,
          rombongan: null, nomor_bus: null, nomor_kamar: null, fase: 'persiapan', fase_override: null,
        } as Partial<JamaahAccountRow>);
        dipindah += 1;
      }

      const dilewati = semua.length - disimpan.length;
      setHasil([
        baru.length > 0 ? `${baru.length} jamaah baru masuk` : '',
        dipindah > 0 ? `${dipindah} jamaah lama dipindah (status dokumen trip lamanya masih terbawa)` : '',
        dilewati > 0 ? `${dilewati} dilewati karena sudah ada` : '',
      ].filter(Boolean).join(', ') + '.');
      setBaris([]); setTeks(''); setInfo('');
      await onTersimpan();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally { setSibuk(false); }
  }

  const statusPer = baris.map(r => status(r.nama));
  const hitung = { baru: 0, pindah: 0, sudah: 0, bentrok: 0 };
  statusPer.forEach(s => { hitung[s.jenis] += 1; });
  const akanDisimpan = baris.length - hitung.sudah;

  return (
    <div>
      {baris.length === 0 ? (
        <div>
          <p className="text-[12px] mb-2" style={{ color: '#6b7280' }}>
            Batch <span className="font-semibold" style={{ color: '#111827' }}>{batch.nama_batch}</span>. Tempel daftar dari WhatsApp, satu nama per baris.
            Baris <span className="font-semibold">🏨 Makkah : …</span> dan <span className="font-semibold">🏨 Madinah : …</span> berlaku untuk nama di bawahnya.
            Judul, cara masuk, dan kontak pembimbing otomatis dilewati.
          </p>
          <textarea value={teks} onChange={e => setTeks(e.target.value)} rows={10} aria-label="Daftar jamaah dari WhatsApp"
            placeholder={'🏨 Makkah : Pullman Zamzam\n🏨 Madinah : Al-Ansr Golden Tulip\n\n1. NAMA JAMAAH PERTAMA\n2. NAMA JAMAAH KEDUA'}
            className="w-full rounded-xl px-3 py-2.5 text-[13px] leading-relaxed focus:outline-none" style={garis} />
          <button type="button" onClick={baca} disabled={sibuk || !teks.trim()}
            className="mt-3 px-5 py-2.5 text-[12px] font-semibold rounded-xl disabled:opacity-60" style={{ background: UNGU, color: '#fff' }}>
            {sibuk ? 'Memeriksa daftar...' : 'Baca daftar'}
          </button>
          {hasil && <p className="mt-3 text-[12px] font-semibold" style={{ color: '#15803d' }}>{hasil}</p>}
        </div>
      ) : (
        <div>
          <p className="text-[12px] font-semibold mb-2" style={{ color: '#374151' }}>
            {baris.length} jamaah terbaca: {hitung.baru} baru
            {hitung.pindah > 0 && `, ${hitung.pindah} jamaah lama ikut lagi`}
            {hitung.sudah > 0 && `, ${hitung.sudah} sudah ada di batch ini`}
            {hitung.bentrok > 0 && <span style={{ color: '#dc2626' }}>, {hitung.bentrok} perlu dibedakan namanya</span>}.
          </p>
          {info && <p className="text-[12px] mb-2" style={{ color: '#6b7280' }}>{info}</p>}
          <ol className="rounded-xl" style={{ border: '1px solid rgba(0,0,0,0.06)' }}>
            {baris.map((r, idx) => {
              const st = statusPer[idx];
              const ket = st.jenis === 'pindah' ? { teks: `Pernah ikut ${st.asal}. Akunnya dipindah ke batch ini dengan nomor baru.`, warna: '#1d4ed8' }
                : st.jenis === 'sudah' ? { teks: 'Sudah ada di batch ini, dilewati.', warna: '#6b7280' }
                : st.jenis === 'bentrok' ? { teks: `Masih terdaftar di ${st.asal}. Bedakan namanya, misalnya tambah nama ayah.`, warna: '#dc2626' }
                : null;
              return (
                <li key={idx} className="px-3 py-3" style={{ borderTop: idx > 0 ? '1px solid rgba(0,0,0,0.05)' : undefined, background: st.jenis === 'bentrok' ? 'rgba(220,38,38,0.04)' : st.jenis === 'sudah' ? '#fafaf9' : undefined }}>
                  <div className="flex items-start gap-2">
                    <span className="w-6 flex-none pt-1.5 text-right font-mono text-[11px]" style={{ color: '#9ca3af' }}>{idx + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex gap-2">
                        <input value={r.nama} onChange={e => ubah(idx, 'nama', e.target.value)} aria-label={`Nama jamaah ${idx + 1}`} aria-invalid={st.jenis === 'bentrok'}
                          className="min-w-0 flex-1 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold" style={{ border: `1px solid ${st.jenis === 'bentrok' ? '#fca5a5' : 'rgba(0,0,0,0.1)'}` }} />
                        <input value={r.nomor_jamaah} onChange={e => ubah(idx, 'nomor_jamaah', e.target.value)} aria-label={`No. jamaah ${idx + 1}`} placeholder="No."
                          className="w-[92px] flex-none rounded-lg px-2.5 py-1.5 text-[12px] font-mono" style={garis} />
                        <button type="button" onClick={() => setBaris(prev => prev.filter((_, i) => i !== idx))} className="flex-none px-1.5 text-[11px]" style={{ color: '#dc2626' }}>Hapus</button>
                      </div>
                      {ket && <p className="mt-1 text-[11px] leading-snug" style={{ color: ket.warna }}>{ket.teks}</p>}
                      {st.jenis !== 'sudah' && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <label className="text-[10px]" style={{ color: '#9ca3af' }}>Hotel Makkah
                            <input value={r.hotel_makkah} onChange={e => ubah(idx, 'hotel_makkah', e.target.value)} placeholder={batch.hotel_makkah ? `Ikuti batch: ${batch.hotel_makkah}` : 'Ikuti batch'}
                              className="mt-0.5 block w-full rounded-lg px-2.5 py-1.5 text-[12px]" style={{ ...garis, color: '#111827' }} />
                          </label>
                          <label className="text-[10px]" style={{ color: '#9ca3af' }}>Hotel Madinah
                            <input value={r.hotel_madinah} onChange={e => ubah(idx, 'hotel_madinah', e.target.value)} placeholder={batch.hotel_madinah ? `Ikuti batch: ${batch.hotel_madinah}` : 'Ikuti batch'}
                              className="mt-0.5 block w-full rounded-lg px-2.5 py-1.5 text-[12px]" style={{ ...garis, color: '#111827' }} />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="flex gap-2 mt-4">
            <button type="button" onClick={simpan} disabled={sibuk || akanDisimpan === 0}
              className="px-5 py-2.5 text-[12px] font-semibold rounded-xl disabled:opacity-60" style={{ background: UNGU, color: '#fff' }}>
              {sibuk ? 'Menyimpan...' : `Simpan ${akanDisimpan} Jamaah`}
            </button>
            <button type="button" onClick={() => { setBaris([]); setError(''); setInfo(''); }}
              className="px-5 py-2.5 text-[12px] font-semibold rounded-xl" style={{ color: '#6b7280', ...garis }}>
              Kembali ke teks
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-3 text-[12px]" style={{ color: '#dc2626' }}>{error}</p>}
    </div>
  );
}
