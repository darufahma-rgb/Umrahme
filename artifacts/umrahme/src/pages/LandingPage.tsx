import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import logoImg from '@assets/Umrahme_1782205247965.png';
import './LandingPage.css';

const WA_NUMBER = '6281311506025';
const waLink = (pesan: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(pesan)}`;
const WA_UMUM = waLink(
  "Assalamu'alaikum, saya pemilik travel umrah dan tertarik dengan Umrahme. Boleh minta info demo?"
);

const HARGA = 35_000;
const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

const WARNA = [
  { nama: 'Biru', kode: '#17549E' },
  { nama: 'Toska', kode: '#0F6C7A' },
  { nama: 'Biru tua', kode: '#1D3F72' },
  { nama: 'Hijau', kode: '#0F5F4F' },
  { nama: 'Marun', kode: '#8A2F45' },
];

const CONTOH = [
  { img: 'safa', nama: 'Safa Nusantara Travel', warna: WARNA[0] },
  { img: 'rihlah', nama: 'Rihlah Mulia Tour', warna: WARNA[1] },
  { img: 'bintang', nama: 'Bintang Madinah Travel', warna: WARNA[2] },
];

const MENU = [
  ['#aplikasi', 'Aplikasi'],
  ['#panel', 'Panel'],
  ['#cara', 'Cara mulai'],
  ['#harga', 'Harga'],
  ['#tanya-jawab', 'Tanya jawab'],
];

const PERTANYAAN = [
  {
    q: '“Besok kumpul jam berapa, Ustadz?”',
    a: 'Agenda Perjalanan memuat itinerary tiket dan itinerary kegiatan: penerbangan, jam, dan tempatnya. Diubah tim Anda, jamaah langsung melihat yang terbaru.',
    fitur: 'Agenda Perjalanan', benda: 'jam', img: 'agenda', alt: 'Layar Agenda Perjalanan berisi jadwal hari pertama dan kedua',
  },
  {
    q: '“Hotel saya yang mana?”',
    a: 'Kartu Jamaah menyimpan hotel Makkah dan Madinah, titik kumpul, dan kontak pembimbing. Hotel terbuka di Google Maps sekali ketuk.',
    fitur: 'Kartu Jamaah', benda: 'kunci', img: 'kartu', alt: 'Layar Kartu Jamaah dengan hotel, titik kumpul, dan kontak pembimbing',
  },
  {
    q: '“Visa saya sudah jadi?”',
    a: 'Status paspor, visa, dan tiket tampil di Dokumen Saya, lengkap dengan catatan dari tim Anda.',
    fitur: 'Dokumen Saya', benda: 'paspor', img: 'dokumen', alt: 'Layar Dokumen Saya dengan status paspor, visa, dan tiket',
  },
  {
    q: '“Ini putaran keberapa, ya?”',
    a: 'Jamaah menekan satu tombol besar tiap selesai satu putaran. Doa putaran berikutnya ikut tampil, dan hitungannya tersimpan walau HP terkunci.',
    fitur: 'Counter Tawaf', benda: 'tasbih', img: 'tawaf', alt: 'Layar Counter Tawaf menunjukkan putaran ketiga dari tujuh dan doanya',
  },
  {
    q: '“Ini tempat apa, Ustadz?”',
    a: 'Peta Lokasi menceritakan 33 tempat di Makkah, Madinah, dan sekitarnya: sejarah, keutamaan, dan adab ziarahnya.',
    fitur: 'Peta Lokasi', benda: 'kubah', img: 'peta', alt: 'Layar Peta Lokasi menampilkan Masjidil Haram',
  },
];

const FASE = [
  {
    judul: 'Sebelum Berangkat',
    foto: 'foto-pintu', alt: 'Pintu Ka’bah dan kiswah bersulam emas', posisi: '50% 40%',
    isi: [
      ['daftar', 'Persiapan', 'Checklist lebih dari 30 hal: dokumen, kesehatan, barang, dan ibadah.'],
      ['paspor', 'Dokumen Saya', 'Status paspor, visa, dan tiket dari tim Anda.'],
      ['kaabah', 'Manasik Interaktif', 'Empat modul latihan, dari ihram sampai tahallul, lengkap dengan kuis.'],
      ['kompas', 'Panduan', 'Tata cara, ihram, lima miqat, 14 tanya jawab fikih, dan 37 istilah.'],
      ['megafon', 'Pengumuman', 'Kabar penting tersemat di atas, tidak tenggelam di grup.'],
    ],
  },
  {
    judul: 'Di Tanah Suci',
    foto: 'foto-haram', alt: 'Jamaah bertawaf di sekitar Ka’bah', posisi: '55% 50%',
    isi: [
      ['rumah', 'Beranda', 'Arahan hari ini dan hitungan hari perjalanan.'],
      ['jam', 'Agenda Perjalanan', 'Itinerary tiket dan kegiatan: penerbangan, transit, sampai acara tiap hari.'],
      ['kartu', 'Kartu Jamaah', 'Hotel, rombongan, titik kumpul, dan kontak pembimbing.'],
      ['tasbih', 'Counter Tawaf dan Sa’i', 'Tujuh putaran dengan doanya, dari awal sampai Marwah.'],
      ['rute', 'Navigator Umrah', '10 tahap berurutan, dari miqat sampai tahallul.'],
      ['buku', 'Kumpulan Doa', '45 doa dengan tulisan Arab, latin, dan arti.'],
      ['pin', 'Peta Lokasi', '33 tempat ziarah dengan foto dan ceritanya.'],
      ['pesan', 'Bantuan Cepat', 'WhatsApp ke pembimbing, atau laporan langsung ke tim Anda.'],
    ],
  },
  {
    judul: 'Setelah Pulang',
    foto: 'foto-uhud', alt: 'Jamaah berjalan di pelataran dengan latar Jabal Uhud', posisi: '50% 50%',
    isi: [
      ['sertifikat', 'Sertifikat Umrah', 'Memakai desain travel Anda, bisa diunduh dan dibagikan jamaah.'],
      ['kamera', 'Jurnal dan Kenangan', 'Catatan dan foto perjalanan yang bisa dibuka lagi kapan saja.'],
    ],
  },
];

const ANGKA = [
  ['15', 'fitur di aplikasi jamaah'],
  ['45', 'doa Arab, latin, dan arti'],
  ['33', 'tempat ziarah dengan ceritanya'],
  ['1', 'link untuk semua jamaah Anda'],
];

const PANEL = [
  ['centang', 'Command Center', 'Kesiapan tiap batch dan apa yang masih kurang, dalam satu layar.'],
  ['koper', 'Keberangkatan', 'Tanggal, hotel beserta link Google Maps, titik kumpul, dan pembimbing.'],
  ['orang', 'Data Jamaah', 'Rombongan, bus, kamar, dan hotel khusus untuk yang di-upgrade.'],
  ['paspor', 'Dokumen', 'Status paspor, visa, dan tiket, satu per satu atau sekaligus satu batch.'],
  ['jam', 'Agenda', 'Itinerary tiket dan kegiatan dalam satu tabel. Diubah di sini, HP jamaah ikut.'],
  ['tambah', 'Itinerary Addon', 'Agenda tambahan untuk sebagian jamaah, tanpa memecah batch.'],
  ['megafon', 'Pengumuman', 'Tulis sekali, tampil di aplikasi semua jamaah.'],
  ['pesan', 'Care Center', 'Laporan bantuan jamaah dalam satu antrean sampai selesai.'],
  ['kotak', 'Perlengkapan', 'Siapa yang sudah menerima koper, seragam, dan ID card.'],
  ['dompet', 'Monitoring Pembayaran', 'DP, cicilan, sisa tagihan, dan siapa yang lewat jatuh tempo.'],
  ['faktur', 'Invoice', 'Invoice atas nama travel Anda, siap dicetak atau disimpan sebagai PDF.'],
  ['unggah', 'Impor Itinerary', 'Unggah itinerary dari Excel, langsung masuk ke agenda.'],
];

const LANGKAH = [
  ['palet', 'Kirim Logo dan Warna.', 'Cukup lewat WhatsApp, bersama nama travel dan foto sampul yang Anda suka.'],
  ['daftar', 'Kirim Daftar Jamaah.', 'Sertakan itinerary dan hotelnya. Format yang biasa Anda kirim ke grup sudah cukup.'],
  ['centang', 'Kami yang Pasang.', 'Batch, jamaah, dan agenda kami masukkan. Anda tinggal memeriksa.'],
  ['tautan', 'Bagikan Satu Link.', 'Jamaah membuka link travel Anda, mengetik nama lengkap, lalu masuk.'],
];

const TERMASUK = [
  '15 fitur aplikasi jamaah',
  'Panel untuk tim travel',
  'Nama, logo, dan warna Anda',
  'Link sendiri untuk travel Anda',
  'Desain sertifikat travel Anda',
  'Bantuan lewat WhatsApp',
];

const BANDING = [
  ['Isinya', 'Doa dan panduan dasar', 'Doa, panduan, manasik, agenda, hotel, dan peta'],
  ['Kalau jadwal berubah', 'Tidak bisa diperbarui', 'Diubah dari panel, langsung tampil di HP'],
  ['Kalau tertinggal', 'Jamaah tidak memegang apa-apa', 'Buka lagi link travel Anda dari HP'],
  ['Kalau jamaah tersesat', 'Mencari nomor pembimbing', 'Hotel, titik kumpul, dan kontak ada di satu kartu'],
  ['Setelah pulang', 'Selesai dipakai', 'Sertifikat dan jurnal dengan nama travel Anda'],
];

const FAQ = [
  ['Apakah jamaah harus mengunduh aplikasi?', 'Tidak. Jamaah membuka link travel Anda di browser HP dan masuk dengan nama lengkap. Kalau mau, aplikasinya bisa dipasang di layar utama tanpa Play Store.'],
  ['Jamaah kami banyak yang sepuh. Bisa pakai?', 'Bisa. Tidak ada email atau kata sandi, dan setelah masuk sekali jamaah tidak perlu masuk ulang setiap membuka.'],
  ['Kalau sinyal di Masjidil Haram lemah?', 'Doa, panduan, dan peta lokasi tetap terbuka tanpa sinyal setelah aplikasi pernah dibuka.'],
  ['Apakah jamaah melihat nama Umrahme?', 'Yang tampil di aplikasi adalah nama, logo, dan warna travel Anda. Alamat linknya umrahme.sbs/t/nama-travel.'],
  ['Siapa yang memasukkan data jamaah?', 'Kami. Kirim daftar jamaah dan itinerary lewat WhatsApp, lalu tim Anda mengatur perubahannya dari panel.'],
  ['Bisakah travel lain melihat data jamaah saya?', 'Tidak. Data tiap travel dipisah, dan panel hanya bisa dibuka dengan akun tim Anda.'],
  ['Bagaimana cara membayarnya?', 'Per keberangkatan, sesuai jumlah jamaah. Tidak ada biaya setup, langganan bulanan, atau jumlah minimum.'],
  ['Bisa lihat dulu sebelum memutuskan?', 'Bisa. Kami siapkan demo dengan nama dan warna travel Anda, lewat video call atau di kantor Anda. Gratis.'],
];

const UNTUNG = [
  ['Cukup Sekali Jawab', 'Jadwal, hotel, dan status dokumen ada di HP tiap jamaah. Tim Anda tinggal mengirim satu link.'],
  ['Tagihan Tidak Tercecer', 'Siapa yang lunas, siapa yang lewat jatuh tempo, dan berapa sisanya terlihat di satu halaman.'],
  ['Terlihat Siap Sejak Awal', 'Sebelum berangkat, jamaah sudah memegang aplikasi dengan nama, logo, dan warna Anda.'],
  ['Nama Anda Ikut Pulang', 'Sertifikat umrah membawa nama travel Anda, dan bisa dibagikan jamaah ke keluarganya.'],
];

const OBROLAN = [
  ['Ibu Ratna', 'Ustadz, besok kumpul jam berapa ya?', '19.02'],
  ['Pak Hadi', 'Hotel di Madinah yang mana, Ustadz?', '19.03'],
  ['Ibu Sri', 'Visa saya sudah jadi belum?', '19.05'],
];

/** Ikon garis khas perjalanan umrah, digambar di kanvas 64 x 64. */
const BENDA: Record<string, string> = {
  koper: 'M19 20h26a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V25a5 5 0 0 1 5-5zM24 20V8h16v12M25 29v16M32 29v16M39 29v16M21 54v4M43 54v4',
  tasbih: 'M29 42.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M21.48 40.9a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M15.25 36.38a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M11.41 29.72a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M10.6 22.07a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M12.98 14.75a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M18.13 9.033a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M25.15 5.904a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M32.85 5.904a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M39.87 9.033a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M45.02 14.75a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M47.4 22.07a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M46.59 29.72a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M42.75 36.38a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M36.52 40.9a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M32 45.5V50M29 50h6l2 10H27z',
  paspor: 'M18 7h28a5 5 0 0 1 5 5v40a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5zM22 27a10 10 0 1 0 20 0a10 10 0 1 0-20 0M32 17c-6 6-6 14 0 20M32 17c6 6 6 14 0 20M22 27h20M24 47h16',
  kaabah: 'M32 8l22 10v28L32 57 10 46V18zM10 18l22 10 22-10M32 28v29M10 25l22 10.5L54 25M10 30.5L32 41l22-10.5M40 53V42.5l7-3.4v10.4',
  kubah: 'M4 57h56M8 57V35h36v22M12 35c0-10 11-12 14-21 3 9 14 11 14 21M26 14V7M20.500 57v-8a5.500 5.500 0 0 1 11 0v8M49 57V21h8v36M47 21h12M50 21l3-11 3 11',
  jam: 'M8 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0M32 17v15l10 6',
  kunci: 'M9 43a11 11 0 1 0 22 0a11 11 0 1 0-22 0M28 35l25-25M42 21l8 8M35 28l6 6M18.500 43a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0',
  palet: 'M32 8a24 24 0 1 0 0 48c4 0 5-3 4-6-1.500-4 1-7 5-7h6c5 0 9-4 9-10C56 18 45 8 32 8zM18 31a3 3 0 1 0 6 0a3 3 0 1 0-6 0M26 20a3 3 0 1 0 6 0a3 3 0 1 0-6 0M39 22a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  dompet: 'M11 17h40a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5h34v8M56 30H43a6 6 0 0 0 0 12h13M44 36h1',
  faktur: 'M14 7h36v50l-6-4-6 4-6-4-6 4-6-4-6 4zM23 20h18M23 30h18M23 40h9',
  unggah: 'M32 42V10M20 21l12-12 12 12M9 40v11a5 5 0 0 0 5 5h36a5 5 0 0 0 5-5V40',
  daftar: 'M18 7h28a5 5 0 0 1 5 5v40a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5zM22 21h1M30 21h13M22 32h1M30 32h13M22 43h1M30 43h13',
  centang: 'M8 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0M21 33l8 8 15-17',
  tautan: 'M27 37a10 10 0 0 0 14 0l10-10a10 10 0 0 0-14-14l-4 4M37 27a10 10 0 0 0-14 0L13 37a10 10 0 0 0 14 14l4-4',
  kompas: 'M8 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0M42 22l-6 14-14 6 6-14z',
  megafon: 'M10 26h12l26-12v36L22 38H10zM22 26v12M16 38l4 14h7l-4-14M54 26c2.500 3.500 2.500 8.500 0 12',
  rumah: 'M8 30L32 10l24 20M14 26v28h36V26M26 54V38h12v16',
  kartu: 'M12 14h40a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5zM17 27a5 5 0 1 0 10 0a5 5 0 1 0-10 0M14 42c1-9 15-9 16 0M37 26h12M37 34h12',
  rute: 'M10 50a5 5 0 1 0 10 0a5 5 0 1 0-10 0M44 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0M20 50h22a9 9 0 0 0 0-18H22a9 9 0 0 1 0-18h22',
  buku: 'M32 18c-6-5-14-6-24-6v36c10 0 18 1 24 6 6-5 14-6 24-6V12c-10 0-18 1-24 6zM32 18v36',
  pin: 'M32 58C20 44 13 35 13 26a19 19 0 0 1 38 0c0 9-7 18-19 32zM25 26a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  pesan: 'M13 10h38a5 5 0 0 1 5 5v25a5 5 0 0 1-5 5H30L18 56V45h-5a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5zM20 23h24M20 32h16',
  sertifikat: 'M36 46H12a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5h40a5 5 0 0 1 5 5v14M17 21h24M17 31h14M39 39a8 8 0 1 0 16 0a8 8 0 1 0-16 0M42 46v12l5-3.500 5 3.500V46',
  kamera: 'M12 18h9l4-7h14l4 7h9a5 5 0 0 1 5 5v25a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V23a5 5 0 0 1 5-5zM22 35a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  orang: 'M15 20a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 54c0-20 34-20 34 0M39 12a9 9 0 0 1 0 16M47 38c7 2 10 8 10 16',
  tambah: 'M36 56H13a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5h38a5 5 0 0 1 5 5v17M8 25h48M21 7v10M43 7v10M50 42v16M42 50h16',
  kotak: 'M32 7l23 11v28L32 57 9 46V18zM9 18l23 11 23-11M32 29v28M20 12.500l23 11',
  zamzam: 'M26 6h12v8H26zM27 14c0 6-8 6-8 14v25a5 5 0 0 0 5 5h16a5 5 0 0 0 5-5V28c0-8-8-8-8-14M19 30h26M19 48h26M32 33c3 3.500 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3.500 4-7z',
};

const inisial = (nama: string) =>
  nama.trim().split(/\s+/).slice(0, 2).map((k) => k[0]?.toUpperCase() ?? '').join('') || 'TA';

const tautanWa = { target: '_blank', rel: 'noopener noreferrer' };

const jeda = (i: number) => ({ '--d': `${i * 70}ms` }) as React.CSSProperties;

/** Layar Beranda jamaah yang ikut berubah sesuai nama dan warna travel. */
function LayarContoh({ nama, warna }: { nama: string; warna: string }) {
  return (
    <div
      className="lp-hp" data-ui role="img"
      aria-label={`Contoh aplikasi jamaah dengan nama ${nama}`}
      style={{ '--merek': warna } as React.CSSProperties}
    >
      <div className="lp-layar" aria-hidden="true">
        <div className="lp-l-atas">
          <img src="/landing/foto-haram.webp" alt="" width={1100} height={733} />
          <div className="lp-l-salam">Assalamu’alaikum<b>Ahmad</b>{nama || '\u00a0'}</div>
        </div>
        <div className="lp-l-isi">
          <div className="lp-l-kartu">
            <div className="lp-l-kepala"><span>{inisial(nama)}</span><span>{nama}</span></div>
            <div className="lp-l-nama">Ahmad Fauzi</div>
            <div className="lp-l-hotel">
              <div><small>Makkah</small>Pullman Zamzam</div>
              <div><small>Madinah</small>Anwar Al Madinah</div>
            </div>
          </div>
          <div className="lp-l-agenda"><b>Arahan hari ini</b><span>08.00</span> Berkumpul di Terminal 3<br /><span>11.30</span> Penerbangan menuju Jeddah</div>
          <div className="lp-l-menu"><div>Agenda</div><div>Dokumen</div><div>Tata Cara</div><div>Bantuan</div></div>
          <div className="lp-l-agenda"><b>Dokumen Saya</b>2 dari 3 dokumen sudah siap</div>
        </div>
        <div className="lp-l-nav"><b>Beranda</b><span>Panduan</span><span>Ibadah</span><span>Doa</span><span>Profil</span></div>
      </div>
    </div>
  );
}

const AGENDA_CONTOH: [string, string[][]][] = [
  ['Kamis, 14 Januari', [
    ['08.00', 'Berkumpul di Terminal 3', 'Bandara Soekarno-Hatta'],
    ['11.30', 'Penerbangan ke Jeddah', 'Pesawat rombongan'],
  ]],
  ['Jumat, 15 Januari', [
    ['05.40', 'Tiba di Jeddah', 'Lanjut bus ke Makkah'],
    ['10.00', 'Check-in hotel', 'Pullman Zamzam'],
    ['20.00', 'Umrah bersama', 'Masjidil Haram'],
  ]],
];

/** Layar Agenda jamaah, warnanya ikut pilihan pengunjung. Pendamping LayarContoh, jadi tidak dibacakan. */
function LayarAgenda() {
  return (
    <div className="lp-hp lp-hp-agenda" data-ui aria-hidden="true">
      <div className="lp-layar">
        <div className="lp-a-kepala">Agenda Perjalanan</div>
        {AGENDA_CONTOH.map(([hari, isi]) => (
          <div className="lp-a-hari" key={hari}>
            <b>{hari}</b>
            {isi.map(([jam, acara, tempat]) => <div key={jam}><span>{jam}</span><p>{acara}<small>{tempat}</small></p></div>)}
          </div>
        ))}
      </div>
    </div>
  );
}

function LayarHp({ img, alt }: { img: string; alt: string }) {
  return (
    <div className="lp-hp" data-ui>
      <img key={img} src={`/landing/layar-${img}.webp`} alt={alt} width={600} height={1298} loading="lazy" />
    </div>
  );
}

/** Judul yang kata-katanya naik satu per satu. */
function Kata({ children }: { children: string }) {
  return (
    <>
      {children.split(' ').map((k, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' '}
          <span className="lp-kata"><span style={{ '--d': `${i * 80}ms` } as React.CSSProperties}>{k}</span></span>
        </React.Fragment>
      ))}
    </>
  );
}

/** Foto yang bergeser pelan mengikuti gulir. */
function FotoGeser({ src, alt, posisi }: { src: string; alt: string; posisi: string }) {
  const ref = useRef<HTMLElement>(null);
  const diam = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-9%', '9%']);
  return (
    <figure ref={ref}>
      <motion.img src={src} alt={alt} loading="lazy" style={{ objectPosition: posisi, y: diam ? 0 : y }} />
    </figure>
  );
}

const LAYAR_PANEL = [
  { img: 'pembayaran', label: 'Pembayaran', alt: 'Tab Pembayaran di panel travel: total tagihan, yang sudah dibayar, sisa, dan status tiap jamaah' },
  { img: 'batch', label: 'Kesiapan Batch', alt: 'Command Center di panel travel: kesiapan batch, jumlah jamaah, dan akses jamaah' },
  { img: 'invoice', label: 'Invoice', alt: 'Invoice atas nama travel berisi pembayaran yang diterima dan sisa tagihan' },
];

/** Tiga layar panel yang bisa diganti, membesar pelan saat digulir. */
function GambarPanel() {
  const ref = useRef<HTMLElement>(null);
  const diam = useReducedMotion();
  const [aktif, setAktif] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.25'] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  return (
    <>
      <div className="lp-pilih" role="group" aria-label="Pilih layar panel">
        {LAYAR_PANEL.map((l, i) => (
          <button key={l.img} type="button" aria-pressed={i === aktif} onClick={() => setAktif(i)}>{l.label}</button>
        ))}
      </div>
      <figure ref={ref} data-ui>
        <motion.div className="lp-panel-layar" style={diam ? undefined : { scale }}>
          {LAYAR_PANEL.map((l, i) => (
            <img
              key={l.img} src={`/landing/panel-${l.img}.webp`} width={2000} height={1271} loading="lazy"
              alt={i === aktif ? l.alt : ''} data-tampil={i === aktif || undefined}
            />
          ))}
        </motion.div>
      </figure>
    </>
  );
}

type Pilihan = { nama: string; warna: (typeof WARNA)[number] };

function Tombol({ href, children, terang }: { href: string; children: React.ReactNode; terang?: boolean }) {
  return <a className={`lp-tombol${terang ? ' terang' : ''}`} href={href} {...tautanWa}><Panah />{children}</a>;
}

function Panah() {
  return (
    <span className="lp-panah" aria-hidden="true">
      <svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 10h11M10 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>
    </span>
  );
}

/** Hiasan saja, jadi tidak dibacakan pembaca layar. */
function Benda({ nama, kelas = '' }: { nama: string; kelas?: string }) {
  return (
    <svg className={`lp-benda ${kelas}`} viewBox="0 0 64 64" aria-hidden="true">
      <path d={BENDA[nama]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Satu fitur: ikon di kiri, nama dan penjelasannya sejajar di kanan. */
function Fitur({ ikon, nama, isi, urut }: { ikon: string; nama: string; isi: string; urut: number }) {
  return (
    <li className="lp-satu lp-masuk" style={jeda(urut)}>
      <Benda nama={ikon} />
      <div><h4>{nama}</h4><p>{isi}</p></div>
    </li>
  );
}

/** Roda mouse jadi meluncur halus. Layar sentuh memakai gulir bawaan yang sudah halus. */
function useGulirHalus() {
  const diam = useReducedMotion();
  useEffect(() => {
    if (diam || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let tujuan = window.scrollY;
    let kini = tujuan;
    let id = 0;
    let lalu = 0;
    const batas = (y: number) => Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, y));
    const jalan = (t: number) => {
      const dt = Math.min(50, t - lalu);
      lalu = t;
      kini += (tujuan - kini) * (1 - Math.exp(-dt / 120));
      const sampai = Math.abs(tujuan - kini) < 0.5;
      if (sampai) kini = tujuan;
      window.scrollTo({ top: kini, behavior: 'instant' });
      id = sampai ? 0 : requestAnimationFrame(jalan);
    };
    const menuju = (y: number) => {
      if (!id) { kini = window.scrollY; lalu = performance.now(); id = requestAnimationFrame(jalan); }
      tujuan = batas(y);
    };
    const berhenti = () => { cancelAnimationFrame(id); id = 0; };
    const roda = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const satuan = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? window.innerHeight : 1;
      menuju((id ? tujuan : window.scrollY) + e.deltaY * satuan);
    };
    const klik = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]');
      const ke = a && document.getElementById(a.getAttribute('href')!.slice(1));
      if (!ke || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      window.history.replaceState(window.history.state, '', a!.getAttribute('href'));
      menuju(window.scrollY + ke.getBoundingClientRect().top - 72);
      ke.setAttribute('tabindex', '-1');
      ke.focus({ preventScroll: true });
    };
    // Keyboard dan tarikan scrollbar tetap memegang kendali.
    window.addEventListener('wheel', roda, { passive: false });
    window.addEventListener('keydown', berhenti);
    window.addEventListener('pointerdown', berhenti);
    document.addEventListener('click', klik);
    return () => {
      berhenti();
      window.removeEventListener('wheel', roda);
      window.removeEventListener('keydown', berhenti);
      window.removeEventListener('pointerdown', berhenti);
      document.removeEventListener('click', klik);
    };
  }, [diam]);
}

/** Pembuka. Selama belum disentuh, contoh nama mengetik sendiri dan warnanya berganti. */
function Pembuka({ pilihan, setPilihan, waDemo }: {
  pilihan: Pilihan | null; setPilihan: (p: Pilihan) => void; waDemo: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const terlihat = useInView(ref);
  const diam = useReducedMotion();
  const [urutan, setUrutan] = useState(0);
  const [ketik, setKetik] = useState(CONTOH[0].nama);
  const otomatis = !pilihan && terlihat && !diam;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const turun = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const naik = useTransform(scrollYProgress, [0, 1], [0, -70]);

  useEffect(() => {
    if (!otomatis) return;
    let i = urutan;
    let n = CONTOH[i].nama.length;
    let hapus = true;
    let t = 0;
    setKetik(CONTOH[i].nama);
    const langkah = () => {
      n += hapus ? -1 : 1;
      if (n === 0) { hapus = false; i = (i + 1) % CONTOH.length; setUrutan(i); }
      setKetik(CONTOH[i].nama.slice(0, n));
      const penuh = !hapus && n === CONTOH[i].nama.length;
      if (penuh) hapus = true;
      t = window.setTimeout(langkah, penuh ? 2800 : hapus ? 32 : 70);
    };
    t = window.setTimeout(langkah, 3000);
    return () => window.clearTimeout(t);
    // urutan hanya titik awal; mengulang efek di tiap pergantian akan memutus ketikan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otomatis]);

  const warna = pilihan?.warna ?? CONTOH[urutan].warna;
  const nama = pilihan ? pilihan.nama.trim() || 'Nama Travel Anda' : ketik;

  // Ukuran judul mengikuti nama terpanjang yang sedang tampil, supaya tidak berubah-ubah selama mengetik.
  const panjang = Math.max(14, pilihan ? nama.length : CONTOH[urutan].nama.length);

  return (
    <section className="lp-pembuka" id="atas" ref={ref} style={{ '--merek': warna.kode } as React.CSSProperties}>
      <div className="lp-buka-teks">
        <h1 aria-label="Aplikasi umrah atas nama travel Anda">
          <span aria-hidden="true"><Kata>Aplikasi Umrah Atas Nama</Kata></span>
          <em aria-hidden="true" className={otomatis ? 'lp-ketik' : undefined} style={{ '--n': panjang } as React.CSSProperties}>{nama || '\u200b'}</em>
        </h1>
        <p>Jadwal, hotel, doa, dan panduan ibadah untuk setiap jamaah, dengan logo dan warna travel Anda.</p>
        <form className="lp-coba" onSubmit={(e) => { e.preventDefault(); window.open(waDemo, '_blank', 'noopener'); }}>
          <div className="lp-isian">
            <label htmlFor="lp-nama">Coba ketik nama travel Anda</label>
            <input
              id="lp-nama" value={pilihan?.nama ?? ''} maxLength={40} autoComplete="organization" placeholder="Nama travel"
              onFocus={() => { if (!pilihan) setPilihan({ nama: '', warna }); }}
              onChange={(e) => setPilihan({ nama: e.target.value, warna })}
            />
          </div>
          <div className="lp-warna" role="group" aria-label="Warna travel">
            {WARNA.map((w) => (
              <button
                key={w.kode} type="button" aria-label={w.nama} title={w.nama} aria-pressed={w.kode === warna.kode}
                style={{ '--w': w.kode } as React.CSSProperties}
                onClick={() => setPilihan({ nama: pilihan?.nama ?? '', warna: w })}
              ><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" /></svg></button>
            ))}
          </div>
          <button type="submit" className="lp-tombol">Minta demo</button>
        </form>
      </div>
      <div className="lp-buka-hp">
        <img className="lp-latar" src="/landing/foto-nabawi.webp" alt="Kubah hijau dan pelataran Masjid Nabawi" width={1065} height={1331} />
        <motion.div className="lp-samping" style={diam ? undefined : { y: naik }}><LayarAgenda /></motion.div>
        <motion.div style={diam ? undefined : { y: turun }}><LayarContoh nama={nama} warna={warna.kode} /></motion.div>
      </div>
      <dl className="lp-fakta">
        {ANGKA.map(([n, t]) => <div key={t}><dt>{n}</dt><dd>{t}</dd></div>)}
      </dl>
    </section>
  );
}

const JudulTanya = () => <h2 className="lp-masuk"><Kata>Jamaah Bertanya.</Kata><br /><em><Kata>Aplikasi Menjawab.</Kata></em></h2>;

/** Lima pertanyaan jamaah; yang aktif mengikuti gulir, layar HP di sebelahnya ikut berganti. */
function Pertanyaan() {
  const ref = useRef<HTMLElement>(null);
  const diam = useReducedMotion();
  const [aktif, setAktif] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setAktif(Math.max(0, Math.min(PERTANYAAN.length - 1, Math.floor(v * PERTANYAAN.length))));
  });
  const latar = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const buka = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const awal = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo({ top: awal + (el.offsetHeight - window.innerHeight) * ((i + 0.5) / PERTANYAAN.length), behavior: 'smooth' });
  };

  if (diam) {
    return (
      <section className="lp-tanya-diam">
        <JudulTanya />
        {PERTANYAAN.map((p) => (
          <article key={p.img}><LayarHp img={p.img} alt={p.alt} /><h3>{p.q}</h3><p><b>{p.fitur}.</b> {p.a}</p></article>
        ))}
      </section>
    );
  }
  return (
    <section className="lp-adegan" ref={ref}>
      <div className="lp-panggung">
        <div className="lp-tanya">
          <JudulTanya />
          <ol>
            {PERTANYAAN.map((p, i) => (
              <li key={p.img} data-aktif={i === aktif || undefined}>
                <h3><button type="button" aria-expanded={i === aktif} onClick={() => buka(i)}><Benda nama={p.benda} /><span>{p.q}</span><small>{p.fitur}</small></button></h3>
                <div className="lp-jawab" aria-hidden={i !== aktif}><p>{p.a}</p></div>
              </li>
            ))}
          </ol>
        </div>
        <div className="lp-tanya-hp">
          <motion.img className="lp-latar" src="/landing/foto-kabah.webp" alt="" width={1200} height={1599} loading="lazy" style={{ y: latar }} />
          <div className="lp-hp" data-ui>
            <div className="lp-tumpuk">
              {PERTANYAAN.map((p, i) => (
                <img key={p.img} src={`/landing/layar-${p.img}.webp`} alt={i === aktif ? p.alt : ''} width={600} height={1298} data-tampil={i <= aktif || undefined} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Tiga warna travel contoh, keluar dari balik HP tengah seperti jajaran produk. */
function TigaWarna({ waDemo }: { waDemo: string }) {
  const ref = useRef<HTMLElement>(null);
  const diam = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end end'] });
  const kiri = useTransform(scrollYProgress, [0, 1], ['88%', '0%']);
  const kanan = useTransform(scrollYProgress, [0, 1], ['-88%', '0%']);
  const gaya = [
    diam ? undefined : { x: kiri },
    undefined,
    diam ? undefined : { x: kanan },
  ];
  return (
    <section className="lp-warna3" ref={ref}>
      <div className="lp-warna3-teks">
        <h2 className="lp-masuk"><Kata>Satu Aplikasi.</Kata><br /><em><Kata>Warna Travel Anda.</Kata></em></h2>
        <p className="lp-masuk">Logo, warna, dan foto sampul mengikuti travel Anda, sampai ke sertifikat yang dibawa pulang jamaah. Ketiga travel ini contoh.</p>
        <div className="lp-masuk"><Tombol href={waDemo}>Lihat dengan nama saya</Tombol></div>
      </div>
      <div className="lp-jajar">
        {CONTOH.map((c, i) => (
          <motion.figure key={c.img} style={gaya[i]}>
            <LayarHp img={c.img} alt={`Contoh aplikasi jamaah ${c.nama}`} />
            <figcaption>{c.nama}</figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}

/** Untungnya bagi travel: satu balasan di grup, lalu empat hasilnya. Ikut nama dan warna pilihan pengunjung. */
function Untung({ pilihan }: { pilihan: Pilihan | null }) {
  const nama = pilihan?.nama.trim() || CONTOH[0].nama;
  const slug = pilihan?.nama.trim() ? nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'travel-anda' : 'safa-nusantara';
  const warna = pilihan?.warna.kode ?? CONTOH[0].warna.kode;
  return (
    <section className="lp-untung" id="untung">
      <figure style={{ '--merek': warna } as React.CSSProperties}>
        <div className="lp-obrolan" data-ui>
          <div className="lp-o-kepala"><span aria-hidden="true">{inisial(nama)}</span><div><b>Grup Jamaah 14 Januari</b><small>{nama}</small></div></div>
          {OBROLAN.map(([siapa, isi, jam], i) => (
            <p key={siapa} className="lp-masuk" style={jeda(i * 4)}><b>{siapa}</b>{isi}<small>{jam}</small></p>
          ))}
          <p className="lp-o-balas lp-masuk" style={jeda(14)}>Semuanya ada di aplikasi, Bapak Ibu. Buka link ini, lalu masuk dengan nama lengkap.<u>umrahme.sbs/t/{slug}</u><small>19.06</small></p>
          <p className="lp-masuk" style={jeda(20)}><b>Ibu Ratna</b>Alhamdulillah, sudah ketemu. Syukran Ustadz.<small>19.08</small></p>
        </div>
        <figcaption>Contoh percakapan di grup jamaah.</figcaption>
      </figure>
      <div>
        <h2 className="lp-masuk"><Kata>Jamaah Lebih Tenang.</Kata><br /><em><Kata>Tim Anda Lebih Ringan.</Kata></em></h2>
        <dl>
          {UNTUNG.map(([judul, isi], i) => <div key={judul} className="lp-masuk" style={jeda(i)}><dt>{judul}</dt><dd>{isi}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

function Penutup({ waDemo }: { waDemo: string }) {
  return (
    <footer className="lp-akhir">
      <div className="lp-ajak">
        <div>
          <h2 className="lp-masuk"><Kata>Berikutnya,</Kata><br /><em><Kata>Travel Anda.</Kata></em></h2>
          <p className="lp-masuk" style={jeda(1)}>Kirim nama, logo, dan warna travel. Kami tunjukkan aplikasinya dengan nama Anda sendiri, gratis.</p>
          <div className="lp-masuk" style={jeda(2)}><Tombol href={waDemo}>Minta demo lewat WhatsApp</Tombol></div>
        </div>
        <div className="lp-akhir-hp" aria-hidden="true"><LayarHp img="rihlah" alt="" /><LayarHp img="safa" alt="" /><LayarHp img="bintang" alt="" /></div>
        <figure className="lp-qr">
          <img src="/landing/qr-wa.svg" alt="QR menuju WhatsApp Umrahme" width={220} height={220} loading="lazy" />
          <figcaption>Pindai dari HP, atau hubungi <span className="whitespace-nowrap">0813-1150-6025</span></figcaption>
        </figure>
      </div>
      <div className="lp-kaki-link">
        <div>
          {MENU.map(([h, l]) => <a key={h} href={h}>{l}</a>)}
          <a href="/travel/login">Masuk panel travel</a>
        </div>
        <span>© {new Date().getFullYear()} Umrahme</span>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  const akar = useRef<HTMLDivElement>(null);
  const [pilihan, setPilihan] = useState<Pilihan | null>(null);
  const [jumlah, setJumlah] = useState(40);
  useGulirHalus();

  useEffect(() => {
    document.title = 'Umrahme: aplikasi umrah atas nama travel Anda';
  }, []);

  // Bagian masuk pelan saat digulir. Tanpa IntersectionObserver semuanya langsung tampil.
  useEffect(() => {
    const el = akar.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (masuk) => masuk.forEach((m) => {
        if (m.isIntersecting) { m.target.setAttribute('data-tampil', ''); io.unobserve(m.target); }
      }),
      { rootMargin: '0px' }
    );
    el.classList.add('lp-siap');
    el.querySelectorAll('.lp-masuk').forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);

  const namaBersih = pilihan?.nama.trim();
  const waDemo = pilihan && namaBersih
    ? waLink(`Assalamu'alaikum, saya dari ${namaBersih}. Saya mau lihat demo Umrahme dengan nama travel kami, warna ${pilihan.warna.nama.toLowerCase()} (${pilihan.warna.kode}).`)
    : WA_UMUM;

  return (
    <div className="lp" ref={akar}>
      <header className="lp-nav">
        <a href="#atas" className="lp-merek" aria-label="Umrahme, ke atas"><img src={logoImg} alt="" />Umrahme</a>
        <nav aria-label="Menu utama">
          {MENU.map(([h, l]) => <a key={h} href={h}>{l}</a>)}
        </nav>
        <div className="lp-nav-aksi">
          <a href="/travel/login" className="lp-masuk-panel">Masuk panel</a>
          <a className="lp-tombol terang" href={waDemo} {...tautanWa}>Minta demo</a>
        </div>
      </header>

      <main>
        <Pembuka pilihan={pilihan} setPilihan={setPilihan} waDemo={waDemo} />

        <Pertanyaan />
        <TigaWarna waDemo={waDemo} />
        <Untung pilihan={pilihan} />

        <section className="lp-fitur" id="aplikasi">
          <div className="lp-kepala">
            <h2 className="lp-masuk"><Kata>Dari Persiapan</Kata><br /><em><Kata>Sampai Pulang.</Kata></em></h2>
            <p className="lp-masuk">15 fitur untuk jamaah, disusun mengikuti tahap perjalanannya.</p>
          </div>
          {FASE.map((f) => (
            <article className="lp-fase" key={f.judul}>
              <div className="lp-fase-foto lp-masuk">
                <FotoGeser src={`/landing/${f.foto}.webp`} alt={f.alt} posisi={f.posisi} />
                <h3>{f.judul}</h3>
              </div>
              <ul role="list">
                {f.isi.map(([ikon, nama, isi], i) => <Fitur key={nama} ikon={ikon} nama={nama} isi={isi} urut={(i + 1) % 3} />)}
              </ul>
            </article>
          ))}
        </section>

        <section className="lp-panel" id="panel">
          <div className="lp-kepala">
            <h2 className="lp-masuk"><Kata>Tim Anda Mengatur</Kata><br /><em><Kata>Dari Satu Panel.</Kata></em></h2>
            <p className="lp-masuk">Operasional tiap keberangkatan, dari pembayaran sampai pembagian koper.</p>
          </div>
          <GambarPanel />
          <ul role="list">
            {PANEL.map(([ikon, nama, isi], i) => <Fitur key={nama} ikon={ikon} nama={nama} isi={isi} urut={i % 3} />)}
          </ul>
        </section>

        <section className="lp-cara" id="cara">
          <h2 className="lp-masuk"><Kata>Anda Kirim Data.</Kata><br /><em><Kata>Kami yang Pasang.</Kata></em></h2>
          <ol>
            {LANGKAH.map(([ikon, t, d], i) => (
              <li key={t} className="lp-masuk" style={jeda(i * 2)}><Benda nama={ikon} /><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
        </section>

        <section className="lp-harga" id="harga">
          <div className="lp-harga-kiri">
            <h2 className="lp-masuk"><Kata>Bayar Sesuai Jamaah yang Berangkat</Kata></h2>
            <div className="lp-angka lp-masuk">{rupiah(HARGA)}<small>/jamaah</small></div>
            <p className="lp-masuk">Dibayar per keberangkatan. Tanpa biaya setup, tanpa langganan bulanan, tanpa jumlah minimum. Gratis untuk Travel Crew Official.</p>
            <ul className="lp-termasuk lp-masuk" aria-label="Sudah termasuk">{TERMASUK.map((t) => <li key={t}><Benda nama="centang" />{t}</li>)}</ul>
          </div>
          <div className="lp-hitung">
            <h3>Hitung untuk Satu Batch</h3>
            <label htmlFor="lp-jumlah">{jumlah} jamaah</label>
            <input id="lp-jumlah" type="range" min={5} max={200} step={1} value={jumlah} style={{ '--p': (jumlah - 5) / 195 } as React.CSSProperties} onChange={(e) => setJumlah(Number(e.target.value))} />
            <output htmlFor="lp-jumlah">{rupiah(jumlah * HARGA)}</output>
            <p>Total untuk satu keberangkatan. Geser sesuai jumlah jamaah Anda.</p>
            <Tombol href={waDemo} terang>Minta demo</Tombol>
          </div>
        </section>

        <section className="lp-banding">
          <h2 className="lp-masuk"><Kata>Dibanding Buku Doa Cetak</Kata></h2>
          <table className="lp-masuk">
            <thead><tr><th scope="col"><span className="sr-only">Hal</span></th><th scope="col">Buku Doa</th><th scope="col">Umrahme</th></tr></thead>
            <tbody>
              {BANDING.map(([h, b, u]) => (
                <tr key={h}><th scope="row">{h}</th><td data-kolom="Buku Doa">{b}</td><td data-kolom="Umrahme">{u}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="lp-faq" id="tanya-jawab">
          <div className="lp-faq-kepala">
            <h2 className="lp-masuk"><Kata>Masih Ada</Kata><br /><em><Kata>Yang Ditanyakan?</Kata></em></h2>
            <p className="lp-masuk">Kalau jawabannya belum ada di sini, tanya langsung lewat WhatsApp.</p>
            <div className="lp-masuk"><Tombol href={WA_UMUM}>Tanya lewat WhatsApp</Tombol></div>
          </div>
          <div className="lp-faq-isi">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Penutup waDemo={waDemo} />
    </div>
  );
}
