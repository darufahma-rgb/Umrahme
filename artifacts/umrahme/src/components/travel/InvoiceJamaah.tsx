import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { JamaahAccountRow, KeberangkatanRow, TenantRow } from '../../lib/supabase';
import { hariIni, ringkasTagihan, rupiah, type PembayaranRow, type TagihanRow } from '../../lib/pembayaran';

/* Saat dicetak, hanya lembar invoice yang tampil. */
const CSS_CETAK = `
@media print {
  @page { size: A4; margin: 14mm; }
  body > *:not(.invoice-latar) { display: none !important; }
  .invoice-latar { position: static !important; overflow: visible !important; padding: 0 !important; background: #fff !important; }
  .invoice-lembar { box-shadow: none !important; border-radius: 0 !important; max-width: none !important; padding: 0 !important; margin: 0 !important; }
  .invoice-aksi { display: none !important; }
  .invoice-lembar * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .invoice-lembar tr, .invoice-utuh { break-inside: avoid; }
}`;

const JENIS = { dp: 'DP', cicilan: 'Cicilan', pelunasan: 'Pelunasan' } as const;
const METODE = { transfer: 'Transfer', tunai: 'Tunai', lainnya: 'Lainnya' } as const;

const tanggal = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

export default function InvoiceJamaah({ tenant, batch, jamaah, tagihan, pembayaran, rekening, onClose }: {
  tenant: TenantRow;
  batch: KeberangkatanRow;
  jamaah: JamaahAccountRow;
  tagihan: TagihanRow;
  pembayaran: PembayaranRow[];
  rekening: string;
  onClose: () => void;
}) {
  const tutupRef = useRef<HTMLButtonElement>(null);
  const { total, terbayar, sisa, lebih, status } = ringkasTagihan(tagihan, pembayaran);
  const lunas = status === 'lunas';

  useEffect(() => {
    const sebelumnya = document.activeElement as HTMLElement | null;
    const judul = document.title;
    // Nama berkas PDF mengikuti judul halaman.
    document.title = `${tagihan.nomor_invoice} ${jamaah.nama}`;
    document.body.style.overflow = 'hidden';
    tutupRef.current?.focus();
    const tekan = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', tekan);
    return () => {
      window.removeEventListener('keydown', tekan);
      document.title = judul;
      document.body.style.overflow = '';
      sebelumnya?.focus();
    };
  }, [jamaah.nama, onClose, tagihan.nomor_invoice]);

  return createPortal(
    <div className="invoice-latar fixed inset-0 z-50 overflow-y-auto bg-black/40 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Invoice ${jamaah.nama}`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <style>{CSS_CETAK}</style>
      <div className="invoice-aksi mx-auto mb-3 flex max-w-[720px] justify-end gap-2">
        <button ref={tutupRef} type="button" onClick={onClose} className="rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-ink">Tutup</button>
        <button type="button" onClick={() => window.print()} className="rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-white">Cetak / simpan PDF</button>
      </div>

      <article className="invoice-lembar mx-auto max-w-[720px] rounded-2xl bg-white p-5 text-[13px] text-ink shadow-xl sm:p-9">
        <header className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {tenant.logo_url && (
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-primary p-1.5">
                <img src={tenant.logo_url} alt="" className="h-full w-full object-contain" />
              </span>
            )}
            <p className="text-[16px] font-bold leading-tight">{tenant.nama_travel}</p>
          </div>
          <div className="flex-none text-right">
            <h2 className="font-display text-[22px] font-bold leading-none text-primary">Invoice</h2>
            <p className="mt-1.5 text-[12px] font-semibold">{tagihan.nomor_invoice}</p>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-hairline pt-5">
          <div>
            <p className="text-[11.5px] text-charcoal">Untuk</p>
            <p className="mt-0.5 font-bold">{jamaah.nama}</p>
            <p className="text-[12px] text-charcoal">{jamaah.nomor_jamaah}</p>
          </div>
          <div className="text-right">
            <p className="text-[11.5px] text-charcoal">Dicetak {tanggal(hariIni())}</p>
            {tagihan.jatuh_tempo && !lunas && <p className="mt-0.5 font-semibold">Jatuh tempo {tanggal(tagihan.jatuh_tempo)}</p>}
            <p className="mt-1 text-[14px] font-bold" style={{ color: lunas ? '#15803d' : '#b45309' }}>{lunas ? 'Lunas' : 'Belum lunas'}</p>
          </div>
        </div>

        <div className="invoice-utuh mt-6 flex items-start justify-between gap-4 rounded-xl bg-surface-bone px-4 py-3">
          <div className="min-w-0">
            <p className="font-bold">Paket umrah</p>
            <p className="text-[12px] text-charcoal">{batch.nama_batch}{batch.tanggal_keberangkatan ? `, berangkat ${tanggal(batch.tanggal_keberangkatan)}` : ''}</p>
          </div>
          <p className="flex-none font-bold tabular-nums">{rupiah(total)}</p>
        </div>

        <h3 className="mt-6 text-[13px] font-bold">Pembayaran diterima</h3>
        {pembayaran.length === 0 ? <p className="mt-1.5 text-[12px] text-charcoal">Belum ada pembayaran.</p> : (
          <table className="mt-1.5 w-full text-left text-[12.5px]">
            <thead><tr className="text-[11.5px] text-charcoal">
              <th className="py-1.5 font-medium">Tanggal</th><th className="py-1.5 font-medium">Jenis</th><th className="py-1.5 font-medium">Metode</th><th className="py-1.5 text-right font-medium">Jumlah</th>
            </tr></thead>
            <tbody>{pembayaran.map((p) => (
              <tr key={p.id} className="border-t border-hairline">
                <td className="py-2 pr-2">{tanggal(p.tanggal)}</td><td className="py-2 pr-2">{JENIS[p.jenis]}</td><td className="py-2 pr-2">{METODE[p.metode]}</td>
                <td className="py-2 text-right tabular-nums">{rupiah(p.jumlah)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}

        <dl className="invoice-utuh ml-auto mt-5 max-w-[300px] space-y-1.5 border-t border-hairline pt-3">
          <div className="flex justify-between gap-4"><dt className="text-charcoal">Total biaya</dt><dd className="tabular-nums">{rupiah(total)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-charcoal">Sudah dibayar</dt><dd className="tabular-nums">{rupiah(terbayar)}</dd></div>
          <div className="flex justify-between gap-4 text-[16px] font-bold"><dt>{lebih ? 'Kelebihan bayar' : 'Sisa tagihan'}</dt><dd className="tabular-nums">{rupiah(lebih || sisa)}</dd></div>
        </dl>

        {rekening && !lunas && (
          <div className="invoice-utuh mt-7">
            <h3 className="text-[13px] font-bold">Pembayaran ke</h3>
            <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed">{rekening}</p>
          </div>
        )}
      </article>
    </div>,
    document.body,
  );
}
