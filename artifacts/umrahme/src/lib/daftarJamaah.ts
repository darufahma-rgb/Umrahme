/**
 * Membaca daftar jamaah yang ditempel dari WhatsApp, misalnya:
 *
 *   🏨 Makkah : Royal Majestic
 *   🏨 Madinah : Al-Ansr Golden Tulip
 *   SYAUFIANDI DUMJATI
 *   2. Akhmad Hadi Kusumah
 *
 * Baris hotel membuka grup baru; nama di bawahnya ikut hotel grup itu.
 * Judul, cara masuk, kontak pembimbing, dan baris lain yang bukan nama diabaikan.
 */

export type JamaahTerbaca = {
  nama: string;
  /** Hotel dari grup tempat nama itu berada, kosong kalau sama dengan hotel batch. */
  hotel_makkah: string;
  hotel_madinah: string;
};

export type HasilBacaDaftar = {
  jamaah: JamaahTerbaca[];
  /** Nama yang muncul lebih dari sekali; hanya yang pertama diambil. */
  dobel: string[];
};

const RE_HOTEL = /^(?:hotel\s+)?(makk?ah|mekk?ah|mecca|madinah|madina|medinah|medina)\s*(?:[:：=\-–—]\s*)+(.+)$/i;
const RE_NOMOR = /^\d{1,3}\s*[.)\-:]\s*/;
const RE_NAMA = /^\p{L}[\p{L}'’.\- ]{1,79}$/u;
const KATA_BUKAN_NAMA = new Set([
  'daftar', 'nama', 'jamaah', 'jemaah', 'peserta', 'cara', 'masuk', 'keberangkatan', 'berangkat',
  'tour', 'leader', 'muthowwif', 'mutawwif', 'muthawif', 'pembimbing', 'titik', 'kumpul',
  'umroh', 'umrah', 'program', 'hotel', 'makkah', 'madinah', 'link', 'buka', 'ketik', 'tekan',
  'catatan', 'info', 'informasi', 'jadwal', 'itinerary', 'paket', 'rombongan', 'grup', 'group',
]);

function bersihkan(baris: string): string {
  return baris
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍]/gu, '')
    .replace(/[*_~`]/g, '')
    .replace(/^[\s•·▪◦>-]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Samakan penulisan nama hotel supaya "Pullman ZamZam" dan "pullman zamzam" dianggap sama. */
export function kunciHotel(hotel: string | null | undefined): string {
  return (hotel ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/** "SYAUFIANDI DUMJATI" jadi "Syaufiandi Dumjati". Nama yang sudah campuran huruf besar-kecil dibiarkan. */
export function rapikanNama(nama: string): string {
  const bersih = nama.replace(/\s+/g, ' ').trim();
  if (bersih !== bersih.toUpperCase() && bersih !== bersih.toLowerCase()) return bersih;
  return bersih.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, pemisah: string, huruf: string) => pemisah + huruf.toUpperCase());
}

function sepertiNama(teks: string): boolean {
  if (!RE_NAMA.test(teks)) return false;
  const kata = teks.toLowerCase().split(/[\s.\-]+/).filter(Boolean);
  if (kata.length === 0) return false;
  return !kata.some(k => KATA_BUKAN_NAMA.has(k));
}

export function bacaDaftarJamaah(
  teks: string,
  hotelBatch: { hotel_makkah: string | null; hotel_madinah: string | null },
): HasilBacaDaftar {
  const baris = teks.split(/\r?\n/).map(bersihkan).filter(Boolean);
  const adaBarisHotel = baris.some(b => RE_HOTEL.test(b));

  let makkah = '';
  let madinah = '';
  let sudahLewatHotel = false;
  const jamaah: JamaahTerbaca[] = [];
  const dobel: string[] = [];
  const sudahAda = new Set<string>();

  for (const b of baris) {
    const hotel = b.match(RE_HOTEL);
    if (hotel) {
      const nama = hotel[2].trim();
      if (/^m[ae]k|^mecca/i.test(hotel[1])) makkah = nama; else madinah = nama;
      sudahLewatHotel = true;
      continue;
    }

    const bernomor = RE_NOMOR.test(b);
    const calon = b.replace(RE_NOMOR, '').trim();
    if (!sepertiNama(calon)) continue;
    // Kalau ada baris hotel, nama tanpa nomor sebelum grup pertama biasanya judul pesan.
    if (adaBarisHotel && !sudahLewatHotel && !bernomor) continue;

    const nama = rapikanNama(calon);
    const kunci = nama.toLowerCase();
    if (sudahAda.has(kunci)) { dobel.push(nama); continue; }
    sudahAda.add(kunci);

    jamaah.push({
      nama,
      hotel_makkah: makkah && kunciHotel(makkah) !== kunciHotel(hotelBatch.hotel_makkah) ? makkah : '',
      hotel_madinah: madinah && kunciHotel(madinah) !== kunciHotel(hotelBatch.hotel_madinah) ? madinah : '',
    });
  }

  return { jamaah, dobel };
}

/**
 * Nomor jamaah berikutnya, melanjutkan pola yang paling banyak dipakai travel
 * (misalnya DM-069 lanjut DM-070). Tanpa nomor lama, mulai dari 001.
 */
export function nomorJamaahBerikutnya(nomorLama: string[], jumlah: number): string[] {
  const perAwalan = new Map<string, { maks: number; lebar: number; jumlah: number }>();
  for (const n of nomorLama) {
    const m = n.trim().match(/^(.*?)(\d+)$/);
    if (!m) continue;
    const [, awalan, angka] = m;
    const data = perAwalan.get(awalan) ?? { maks: 0, lebar: 0, jumlah: 0 };
    data.maks = Math.max(data.maks, Number(angka));
    data.lebar = Math.max(data.lebar, angka.length);
    data.jumlah += 1;
    perAwalan.set(awalan, data);
  }

  let awalan = '';
  let pola = { maks: 0, lebar: 3, jumlah: 0 };
  for (const [a, d] of perAwalan) {
    if (d.jumlah > pola.jumlah || (d.jumlah === pola.jumlah && d.maks > pola.maks)) { awalan = a; pola = d; }
  }

  const lebar = Math.max(pola.lebar, 3);
  return Array.from({ length: jumlah }, (_, i) => awalan + String(pola.maks + 1 + i).padStart(lebar, '0'));
}
