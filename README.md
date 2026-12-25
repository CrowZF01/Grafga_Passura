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

**Penyihir.** Semua terbuka sejak awal. Penyihir membawa satu elemen, lalu pemain memilih satu elemen lagi, jadi selalu mulai dengan dua.

| Penyihir | Elemen | HP | Kemampuan (F) |
|---|---|---|---|
| Ember | Fire | 120 | Firestorm: membakar musuh di sekitar |
| Marina | Water | 110 | Tidal Guard: mendorong musuh, shield 40 |
| Terra | Earth | 150, lebih lambat | Earthbind: stun, damage diterima separuh selama 4 detik |
| Volt | Lightning | 95, lebih cepat | Blink: teleport dan menyambar |

Bos memberi elemen yang belum dimiliki. Bos tanpa elemen baru memberi satu kartu Crafting.

**Mantra**

| Racikan | Nama | Efek |
|---|---|---|
| Fire | Fireball | Explodes and burns enemies |
| Water | Tide Blade | Cuts through everything, then comes back |
| Earth | Earth Spikes | A row of spikes throws enemies into the air |
| Lightning | Arc Bolt | Hits at once and jumps to 4 more enemies |
| Fire + Fire | Flame Burst | Bomb that splits into 5 |
| Fire + Water | Boiling Fog | Fog that soaks, burns and slows |
| Fire + Earth | Magma Golem | Summons a golem that fights for you |
| Fire + Lightning | Plasma Orb | Slow orb that zaps everything near it, then explodes |
| Water + Water | Tidal Wave | Huge wave that carries enemies away |
| Water + Earth | Swamp Maw | Swamp that sucks enemies in, then spikes them |
| Water + Lightning | Tornado | Lifts every enemy it touches |
| Earth + Earth | Rolling Boulder | Grows bigger and hits harder as it rolls |
| Earth + Lightning | Magnet Totem | Pulls enemies in and shocks them |
| Lightning + Lightning | Lightning Dash | You become lightning and strike everything on the way |
| Fire + Fire + Fire | Sunbeam | Beam from the sky that follows your aim |
| Fire + Fire + Water | Fire Tornado | Tornado of fire that pulls enemies in |
| Fire + Fire + Earth | Meteor | Falls from the sky, then keeps rolling |
| Fire + Fire + Lightning | Plasma Laser | Laser through everything, followed by explosions |
| Fire + Water + Water | Geyser Field | 8 geysers launch enemies into the air |
| Fire + Water + Earth | Primal Wave | Fire, water and stone sweep everything in front of you |
| Fire + Water + Lightning | Typhoon | A storm spins around you and moves with you |
| Fire + Earth + Earth | Volcano | Raises a volcano that bombards enemies |
| Fire + Earth + Lightning | Sky Hammer | A giant hammer falls and stuns everyone |
| Fire + Lightning + Lightning | Plasma Needles | 10 needles hunt down enemies |
| Water + Water + Water | Ice Age | Freezes everyone around you, then shatters them |
| Water + Water + Earth | Kraken | Giant tentacles slam enemies |
| Water + Water + Lightning | Storm Cloud | Cloud that chases enemies with rain and lightning |
| Water + Earth + Earth | Avalanche | A wall of boulders rolls forward |
| Water + Earth + Lightning | Ancient Grove | Roots hold enemies and heal you |
| Water + Lightning + Lightning | Storm Guard | 5 orbs circle you and shoot lightning |
| Earth + Earth + Earth | Earthquake | 3 shockwaves, stronger with more enemies around |
| Earth + Earth + Lightning | Titan Hands | Two stone hands crush everything between them |
| Earth + Lightning + Lightning | Black Hole | Swallows enemies, then collapses |
| Lightning + Lightning + Lightning | Wrath of Heaven | Lightning strikes every enemy you can see |

**Kartu naik level**
- **Upgrade mantra**, maksimal dua per mantra: Backfire, Repeat, Shatter, Follow-up, Ricochet, Residue, Vortex.
- **Combo** dua elemen: Steam Burst, Conductor, Meltdown, Sinkhole, Overheat, Grounded.
- **Kartu elemen** (24, enam per elemen, sampai level 3): Fire membakar dan menyebar, Water membekukan dan melindungi, Earth menahan dan meremukkan, Lightning kritis dan cepat.
- **Movement**: Dash Trail, Slam, Airborne, Decoy.
- **Crafting**, muncul tiap 5 level: Leftovers, Mix It Up, Quick Hands, Purist, Trinity, Fourth Slot, Throwaway.
- **Evolution** (34, semua mantra): mantra level 4 ditambah kartu stat pasangannya. Peti bos langsung mengevolusikan mantra yang siap.
- **Curse**: satu keuntungan, satu kerugian, permanen.

Mantra naik level sendiri bila sering dipakai. Kartu stat (14, dalam 4 warna) terutama datang dari shrine; 3 dan 6 level pada satu warna membuka bonus.

**Map.** Empat peta, satu untuk tiap bos: Rice Terraces (Ocean Lord), Stone Cliffs (Granite Giant), The Village (Thunder Rooster), Ember Crater (Carved King). Setelah bos tumbang muncul gerbang ke peta berikutnya; tekan E atau tunggu 25 detik. Endless memakai satu peta besar yang menggabungkan keempatnya. Ukuran peta diatur lewat `size` di `STAGES` dan `ALL_LANDS` (`js/world.js`); jumlah benda mengikuti luasnya. Lava di Ember Crater melukai pemain. Bila pemain naik ke batu atau pijakan, musuh darat memanjat mengejarnya.

**Bos.** Tiap bos punya lima jurus (Carved King delapan) dan tiga fase. Jam berhenti selama bos hidup. Granite Giant hanya menerima setengah damage selama tidak basah. Carved King kebal terhadap elemen yang mengitarinya.

**Anti-spam.** Mengulang mantra yang sama membuat mananya makin mahal; merapal mantra lain mengembalikannya. Di Endless, musuh menahan 60% damage dari elemen yang paling banyak dipakai, dihitung ulang tiap 45 detik. Hanya mantra yang mengandung Water yang mendorong musuh.

## Struktur
| Berkas | Isi |
|---|---|
| `js/config.js` | Konstanta, input, matematika |
| `js/world.js` | Pembuat keempat peta dan peta Endless |
| `js/collide.js` | Tabrakan mengikuti bentuk tiap benda. Mengubah ukuran model? Ubah juga ukurannya di `buildColliders` |
| `js/player.js` | Gerak, stat, XP, peti dan altar |
| `js/heroes.js` | Empat penyihir dan kemampuannya |
| `js/cards.js` | Semua kartu, evolusi, relik (angka keseimbangan ada di atas berkas) |
| `js/effects.js` | Cara kerja sisipan, reaksi, gerak, dan kemahiran |
| `js/spells.js` | Daftar 34 resep, aturan merapal, proyektil |
| `js/magic.js` | Mekanik dan gambar tiap mantra |
| `js/nav.js` | Pencarian jalan dan memanjat untuk musuh |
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
