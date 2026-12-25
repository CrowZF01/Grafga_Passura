# Passura 3D

Game arena roguelike 3D di browser. Racik empat elemen menjadi 34 mantra dan bertahan dari ukiran hutan yang hidup.

## Menjalankan
Buka `index.html` langsung di Chrome, Edge, atau Firefox. Tidak ada yang perlu dipasang.

## Hosting di Vercel
1. Push repo ini ke GitHub.
2. Di Vercel: **Add New > Project**, pilih repo-nya.
3. **Root Directory** dibiarkan kosong. **Framework Preset**: Other. Perintah build dikosongkan.
4. Tekan **Deploy**. Setiap push berikutnya otomatis tayang.

## Kontrol
| Tombol | Aksi |
|---|---|
| W A S D + mouse | Bergerak dan memutar kamera (roda mouse: jarak kamera) |
| 1 2 3 4 | Racik elemen, sampai tiga |
| Klik kiri / kanan | Lontarkan ke titik bidik / ledakkan di sekeliling |
| Spasi / Shift | Lompat / dash |
| R / Q | Ulangi racikan terakhir / hapus elemen terakhir |
| E | Buka peti, pakai altar, masuk gerbang |
| F | Kemampuan penyihir |
| Esc / M | Jeda / suara |

## Isi permainan
**Tempo.** Satu permainan 10 menit dengan jadwal tetap. Serbuan di 1:15, 3:45, 6:15, dan 8:45. Bos di 2:30 (Air), 5:00 (Tanah), 7:30 (Petir), dan 10:00 (Carved King). Setelah menang bisa lanjut Endless. Tiga tingkat kesulitan: Easy, Normal, Hard.

**Teks di dalam game memakai bahasa Inggris.** Aturan penulisannya: satu kartu, satu kalimat, satu angka.

**Penyihir.** Dipilih di menu utama. Kemajuan tersimpan di browser.

| Penyihir | Elemen awal | HP | Kemampuan (F) | Cara membuka |
|---|---|---|---|---|
| Ember | Fire | 120 | Firestorm: membakar musuh di sekitar | Sejak awal |
| Marina | Water | 110 | Tidal Guard: mendorong musuh, shield 40 | Kalahkan Ocean Lord |
| Terra | Earth | 150, lebih lambat | Earthbind: stun, damage diterima separuh selama 4 detik | Kalahkan Granite Giant |
| Volt | Lightning | 95, lebih cepat | Blink: teleport dan menyambar | Kalahkan Thunder Rooster |

Bos memberi elemennya sendiri. Bila elemen itu sudah dimiliki, ia memberi elemen lain yang belum terbuka.

**Kartu naik level**
- **Upgrade mantra**, maksimal dua per mantra: Backfire, Repeat, Shatter, Follow-up, Ricochet, Residue, Vortex.
- **Combo** dua elemen: Steam Burst, Conductor, Meltdown, Sinkhole, Overheat, Grounded.
- **Kartu elemen** (24, enam per elemen, sampai level 3): Fire membakar dan menyebar, Water membekukan dan melindungi, Earth menahan dan meremukkan, Lightning kritis dan cepat.
- **Movement**: Dash Trail, Slam, Airborne, Decoy.
- **Crafting**, muncul tiap 5 level: Leftovers, Mix It Up, Quick Hands, Purist, Trinity, Fourth Slot, Throwaway.
- **Evolution** (34, semua mantra): mantra level 4 ditambah kartu stat pasangannya. Peti bos langsung mengevolusikan mantra yang siap.
- **Curse**: satu keuntungan, satu kerugian, permanen.

Mantra naik level sendiri bila sering dipakai. Kartu stat (14, dalam 4 warna) terutama datang dari shrine; 3 dan 6 level pada satu warna membuka bonus.

**Map.** Empat peta, satu untuk tiap bos: Rice Terraces (Ocean Lord), Stone Cliffs (Granite Giant), The Village (Thunder Rooster), Ember Crater (Carved King). Setelah bos tumbang muncul gerbang ke peta berikutnya; tekan E atau tunggu 25 detik. Endless memakai satu peta besar yang menggabungkan keempatnya. Lava di Ember Crater melukai pemain.

**Bos.** Tiap bos punya lima jurus (Carved King delapan) dan tiga fase. Jam berhenti selama bos hidup. Granite Giant hanya menerima setengah damage selama tidak basah. Carved King kebal terhadap elemen yang mengitarinya.

**Anti-spam.** Mengulang mantra yang sama membuat mananya makin mahal; merapal mantra lain mengembalikannya. Di Endless, musuh menahan 60% damage dari elemen yang paling banyak dipakai, dihitung ulang tiap 45 detik. Hanya mantra yang mengandung Water yang mendorong musuh.

## Struktur
| Berkas | Isi |
|---|---|
| `js/config.js` | Konstanta, input, matematika |
| `js/world.js` | Pembuat keempat peta, peta Endless, dan tabrakan |
| `js/player.js` | Gerak, stat, XP, peti dan altar |
| `js/heroes.js` | Empat penyihir, kemampuan, dan syarat membuka |
| `js/cards.js` | Semua kartu, evolusi, relik (angka keseimbangan ada di atas berkas) |
| `js/effects.js` | Cara kerja sisipan, reaksi, gerak, dan kemahiran |
| `js/spells.js` | 34 resep dan fisikanya |
| `js/nav.js` | Pencarian jalan musuh |
| `js/enemies.js` | Musuh, bos, dan AI |
| `js/waves.js` | Jadwal 10 menit, serbuan, gerbang antarpeta, tingkat kesulitan |
| `js/audio.js` | Musik dan efek suara prosedural |
| `js/gfx/` | Motif SVG, model low-poly, mesin render, efek |
| `js/ui.js`, `style.css` | HUD, kartu, menu |

Logika berjalan di bidang datar (satuan px); `js/gfx/` menerjemahkannya ke 3D.

## Alat uji
Di konsol browser (F12): `jumpToMinute(5)` dan `addXp(200)`.

## Catatan budaya
Motif bergambar merujuk pada ukiran Pa'ssura' Toraja ([detikSulsel](https://www.detik.com/sulsel/budaya/d-6512516/15-ukiran-toraja-penuh-makna-serta-artinya)). Bentuknya digambar ulang secara sederhana. Periksa dulu dengan orang yang paham adat Toraja bila game ini akan dipublikasikan luas.

## Lisensi pihak ketiga
three.js (MIT). Font Londrina Solid dan Alegreya Sans (SIL Open Font License).
