import { supabase } from './supabase';

export type JenisPembayaran = 'dp' | 'cicilan' | 'pelunasan';
export type MetodePembayaran = 'transfer' | 'tunai' | 'lainnya';

export type TagihanRow = {
  jamaah_id: string;
  tenant_id: string;
  total_biaya: number;
  jatuh_tempo: string | null;
  nomor_invoice: string;
  created_at: string;
};

export type PembayaranRow = {
  id: string;
  tenant_id: string;
  jamaah_id: string;
  tanggal: string;
  jumlah: number;
  jenis: JenisPembayaran;
  metode: MetodePembayaran;
  catatan: string | null;
  created_at: string;
};

const KOLOM_TAGIHAN = 'jamaah_id, tenant_id, total_biaya, jatuh_tempo, nomor_invoice, created_at';
const KOLOM_BAYAR = 'id, tenant_id, jamaah_id, tanggal, jumlah, jenis, metode, catatan, created_at';
const PER_HALAMAN = 1000;

function gagal(error: { code?: string; message: string }): never {
  if (error.code === '42P01' || error.code === 'PGRST205') {
    throw new Error('Fitur pembayaran belum aktif untuk akun ini. Hubungi Umrahme.');
  }
  throw new Error(error.message);
}

function potong<T>(items: T[], ukuran: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / ukuran) }, (_, i) => items.slice(i * ukuran, (i + 1) * ukuran));
}

export async function fetchTagihan(tenantId: string, jamaahIds: string[]): Promise<TagihanRow[]> {
  const hasil = await Promise.all(potong(jamaahIds, 100).map(async (ids) => {
    const { data, error } = await supabase.from('jamaah_billings').select(KOLOM_TAGIHAN).eq('tenant_id', tenantId).in('jamaah_id', ids);
    if (error) gagal(error);
    return data as TagihanRow[];
  }));
  return hasil.flat();
}

/** Diambil per halaman: Supabase membatasi 1000 baris, dan jumlah uang tidak boleh terpotong diam-diam. */
export async function fetchPembayaran(tenantId: string, jamaahIds: string[]): Promise<PembayaranRow[]> {
  const hasil = await Promise.all(potong(jamaahIds, 100).map(async (ids) => {
    const baris: PembayaranRow[] = [];
    for (let dari = 0; ; dari += PER_HALAMAN) {
      const { data, error } = await supabase.from('jamaah_payments').select(KOLOM_BAYAR)
        .eq('tenant_id', tenantId).in('jamaah_id', ids)
        .order('tanggal').order('created_at').order('id')
        .range(dari, dari + PER_HALAMAN - 1);
      if (error) gagal(error);
      baris.push(...(data as PembayaranRow[]));
      if ((data ?? []).length < PER_HALAMAN) return baris;
    }
  }));
  return hasil.flat();
}

export async function simpanTagihan(tenantId: string, jamaahIds: string[], totalBiaya: number, jatuhTempo: string | null): Promise<TagihanRow[]> {
  const rows = jamaahIds.map((jamaah_id) => ({ tenant_id: tenantId, jamaah_id, total_biaya: totalBiaya, jatuh_tempo: jatuhTempo }));
  const { data, error } = await supabase.from('jamaah_billings').upsert(rows, { onConflict: 'jamaah_id' }).select(KOLOM_TAGIHAN);
  if (error) gagal(error);
  return data as TagihanRow[];
}

export async function catatPembayaran(
  tenantId: string, jamaahId: string,
  isi: Pick<PembayaranRow, 'tanggal' | 'jumlah' | 'jenis' | 'metode' | 'catatan'>,
): Promise<PembayaranRow> {
  const { data, error } = await supabase.from('jamaah_payments').insert({ tenant_id: tenantId, jamaah_id: jamaahId, ...isi }).select(KOLOM_BAYAR).single();
  if (error) gagal(error);
  return data as PembayaranRow;
}

export async function hapusPembayaran(tenantId: string, id: string): Promise<void> {
  const { error } = await supabase.from('jamaah_payments').delete().eq('id', id).eq('tenant_id', tenantId);
  if (error) gagal(error);
}

export async function fetchRekening(tenantId: string): Promise<string> {
  const { data, error } = await supabase.from('travel_invoice_settings').select('rekening').eq('tenant_id', tenantId).maybeSingle();
  if (error) gagal(error);
  return data?.rekening ?? '';
}

export async function simpanRekening(tenantId: string, rekening: string): Promise<void> {
  const { error } = await supabase.from('travel_invoice_settings').upsert({ tenant_id: tenantId, rekening, updated_at: new Date().toISOString() });
  if (error) gagal(error);
}

export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
export const hariIni = () => new Date().toLocaleDateString('en-CA');

export type StatusBayar = 'belum-diisi' | 'belum' | 'mencicil' | 'terlambat' | 'lunas';

export function ringkasTagihan(tagihan: TagihanRow | undefined, pembayaran: PembayaranRow[]) {
  const terbayar = pembayaran.reduce((n, p) => n + p.jumlah, 0);
  const total = tagihan?.total_biaya ?? 0;
  const sisa = Math.max(total - terbayar, 0);
  let status: StatusBayar = 'belum-diisi';
  if (tagihan) {
    if (sisa === 0) status = 'lunas';
    else if (tagihan.jatuh_tempo && tagihan.jatuh_tempo < hariIni()) status = 'terlambat';
    else status = terbayar > 0 ? 'mencicil' : 'belum';
  }
  return { total, terbayar, sisa, lebih: tagihan ? Math.max(terbayar - total, 0) : 0, status };
}
