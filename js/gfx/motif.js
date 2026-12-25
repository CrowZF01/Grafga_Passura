// ============================================================
//  PASSURA 3D — js/gfx/motif.js
//  Motif ukiran & ikon, digambar dengan kode sebagai SVG.
//  Dipakai di kartu, HUD, jubah, pelataran, dan rumah.
// ============================================================

const INK = { hitam: '#1d1410', merah: '#a92a20', putih: '#f3e9d2', kuning: '#e8a92c' };

const _rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const _ray = (n, r0, r1, w, fill, off = 0) => _rep(n, i => `<path d="M${-w} ${-r0}L0 ${-r1}L${w} ${-r0}Z" fill="${fill}" transform="translate(50 50) rotate(${off + i * 360 / n})"/>`);
const _spiral = (x, y, r, dir, col, sw = 3) => {
    let d = '';
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = dir * t * 9.2, q = r * (1 - t * 0.88); d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
};

// Isi SVG 100x100 untuk tiap motif
const MOTIF = {
    barre: () => { const { hitam: h, merah: m, putih: p, kuning: k } = INK;
        return _ray(16, 30, 48, 5, k) + _ray(16, 29, 40, 3.4, m, 11.25) + `<circle cx="50" cy="50" r="30" fill="${p}"/><circle cx="50" cy="50" r="26" fill="${m}"/>` + _ray(12, 11, 25, 4.6, k) + `<circle cx="50" cy="50" r="11" fill="${h}"/><circle cx="50" cy="50" r="6" fill="${p}"/>`; },
    tedong: () => { const { hitam: h, merah: m, putih: p, kuning: k } = INK;
        return `<path d="M50 40C30 42 12 34 8 10C2 38 16 56 40 54Z" fill="${p}"/><path d="M50 40C70 42 88 34 92 10C98 38 84 56 60 54Z" fill="${p}"/><path d="M34 44L66 44L70 62L60 90L50 95L40 90L30 62Z" fill="${m}"/><path d="M42 48L58 48L55 72L50 78L45 72Z" fill="${k}"/><path d="M33 52L18 58L32 62ZM67 52L82 58L68 62Z" fill="${m}"/><circle cx="39" cy="60" r="3.6" fill="${h}"/><circle cx="61" cy="60" r="3.6" fill="${h}"/><circle cx="46" cy="87" r="2.2" fill="${h}"/><circle cx="54" cy="87" r="2.2" fill="${h}"/>`; },
    londong: () => { const { hitam: h, merah: m, putih: p, kuning: k } = INK;
        return `<path d="M62 44C78 40 90 26 88 8C98 34 90 62 66 68Z" fill="${m}"/><path d="M60 48C72 46 82 36 80 20C88 40 80 60 62 64Z" fill="${k}"/><path d="M22 34C22 22 36 18 42 28C46 44 60 44 72 52C70 74 54 80 42 76C28 72 26 52 22 34Z" fill="${p}"/><path d="M40 52C50 50 60 54 64 60C56 70 44 68 40 52Z" fill="${m}"/><path d="M20 24L24 12L29 20L34 10L38 21L43 16L42 28Z" fill="${m}"/><path d="M22 30L8 36L23 40Z" fill="${k}"/><path d="M24 41C20 50 28 52 28 44Z" fill="${m}"/><circle cx="31" cy="29" r="3" fill="${h}"/><path d="M44 76L42 92M54 76L56 92M34 93L48 93M50 93L64 93" stroke="${k}" stroke-width="4" fill="none"/>`; },
    sussuk: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(9, i => `<rect x="${10 + i * 9.2}" y="${i % 2 ? 20 : 12}" width="5" height="${i % 2 ? 60 : 76}" fill="${[p, k, m][i % 3]}"/>`); },
    salabi: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(4, i => `<path d="M${2 + i * 22} 90L${30 + i * 22} 10" stroke="${p}" stroke-width="7"/>`) + _rep(4, i => `<path d="M${4 + i * 22} 10L${32 + i * 22} 90" stroke="${i % 2 ? m : k}" stroke-width="7"/>`); },
    tutu: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(4, i => `<path d="M50 ${8 + i * 17}L${88 - i * 7} ${40 + i * 14}L50 ${26 + i * 17}L${12 + i * 7} ${40 + i * 14}Z" fill="${[p, m, k, p][i]}"/>`); },
    lolo: () => { const { hitam: h, merah: m, putih: p, kuning: k } = INK;
        return `<path d="M50 4C70 28 70 56 50 80C30 56 30 28 50 4Z" fill="${m}"/><path d="M50 16C60 34 60 54 50 70C40 54 40 34 50 16Z" fill="${k}"/><path d="M46 84C22 82 10 62 8 38C28 46 42 60 46 84Z" fill="${p}"/><path d="M54 84C78 82 90 62 92 38C72 46 58 60 54 84Z" fill="${p}"/><path d="M50 30L50 96" stroke="${h}" stroke-width="3.5"/>`; },
    ulu: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(8, i => { const a = i * Math.PI / 4, x = 50 + Math.cos(a) * 32, y = 50 + Math.sin(a) * 32; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11.5" fill="${i % 2 ? m : p}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${k}"/>`; }) + `<circle cx="50" cy="50" r="15" fill="${k}"/><circle cx="50" cy="50" r="8" fill="${m}"/>`; },
    limbongan: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(4, i => `<g transform="rotate(${i * 90} 50 50)"><path d="M50 2L58 18L50 14L42 18Z" fill="${k}"/>${_spiral(24, 24, 13, 1, p)}</g>`) + `<circle cx="50" cy="50" r="24" fill="none" stroke="${p}" stroke-width="4"/><circle cx="50" cy="50" r="16" fill="none" stroke="${m}" stroke-width="5"/><circle cx="50" cy="50" r="8" fill="${k}"/>`; },
    doti: () => { const { merah: m, putih: p, kuning: k } = INK;
        const st = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z" fill="${c}"/>`;
        return `<path d="M44 8L56 8L56 44L92 44L92 56L56 56L56 92L44 92L44 56L8 56L8 44L44 44Z" fill="${m}"/>` + st(50, 50, 1.9, k) + st(22, 22, 1.25, p) + st(78, 22, 1.25, p) + st(22, 78, 1.25, p) + st(78, 78, 1.25, p); },
    lamban: () => { const { merah: m, putih: p, kuning: k } = INK;
        return `<path d="M6 84C28 84 22 50 46 50C70 50 62 16 94 16" fill="none" stroke="${k}" stroke-width="6" stroke-linecap="round"/>` + _spiral(26, 40, 17, 1, p, 4) + _spiral(74, 62, 17, -1, p, 4) + `<path d="M58 34L48 18L66 22ZM40 66L52 82L32 78Z" fill="${m}"/>`; },
    mokki: () => { const { merah: m, putih: p, kuning: k } = INK;
        return _rep(4, i => _rep(4, j => `<path transform="translate(${11 + i * 20.5} ${11 + j * 20.5})" d="M9 0L18 9L9 18L0 9Z" fill="${(i + j) % 3 ? (i + j) % 2 ? p : m : k}"/>`)); },
    tangke: () => { const { merah: m, putih: p, kuning: k } = INK;
        return `<path d="M50 8L50 94" stroke="${k}" stroke-width="6"/>` + _rep(3, i => `<path d="M50 ${32 + i * 22}C${34} ${30 + i * 22} ${20} ${22 + i * 22} ${14} ${10 + i * 22}M50 ${32 + i * 22}C66 ${30 + i * 22} 80 ${22 + i * 22} 86 ${10 + i * 22}" stroke="${p}" stroke-width="5" fill="none"/><circle cx="14" cy="${12 + i * 22}" r="6.5" fill="${m}"/><circle cx="86" cy="${12 + i * 22}" r="6.5" fill="${m}"/>`); },
    dadu: () => { const { hitam: h, merah: m, putih: p, kuning: k } = INK;
        return `<rect x="8" y="8" width="84" height="84" fill="${m}"/><rect x="18" y="18" width="64" height="64" fill="${p}"/><rect x="28" y="28" width="44" height="44" fill="${k}"/><rect x="39" y="39" width="22" height="22" fill="${h}"/>`; },
};

const ELEMENT_ICON = {
    '1': c => `<path d="M52 6C58 26 80 36 78 62C77 82 64 94 50 94C35 94 22 82 22 64C22 50 32 44 34 30C42 36 45 42 45 48C52 38 54 22 52 6Z" fill="${c}"/><path d="M50 52C60 62 64 68 62 76C60 84 55 88 50 88C44 88 38 83 38 75C38 67 46 64 50 52Z" fill="#fff2c4"/>`,
    '2': c => `<path d="M50 6C66 32 80 46 80 64C80 82 67 94 50 94C33 94 20 82 20 64C20 46 34 32 50 6Z" fill="${c}"/><path d="M34 62C34 74 40 82 50 84" stroke="#e4f5ff" stroke-width="7" stroke-linecap="round" fill="none"/>`,
    '3': c => `<path d="M8 84L34 30L50 56L64 20L94 84Z" fill="${c}"/><path d="M34 30L42 43L34 50L25 48ZM64 20L73 40L63 46L55 42Z" fill="#fff1cf"/>`,
    '4': c => `<path d="M60 4L18 56L44 56L34 96L82 40L54 40Z" fill="${c}"/><path d="M56 18L32 50L50 50L45 72L68 46L50 46Z" fill="#f6eaff"/>`,
};

const RELIC_ICON = {
    tanduk: `<path d="M50 74C22 74 6 48 14 14C22 42 36 52 50 52C64 52 78 42 86 14C94 48 78 74 50 74Z" fill="#f3e9d2"/><path d="M40 53L60 53L58 74L42 74Z" fill="#a92a20"/>`,
    bulu: `<path d="M20 90C24 50 46 18 84 8C84 48 62 76 28 80Z" fill="#a92a20"/><path d="M28 80C40 54 56 34 84 8" stroke="#f3e9d2" stroke-width="4" fill="none"/><path d="M42 66L70 56M50 50L76 38" stroke="#e8a92c" stroke-width="4"/>`,
    magnet: `<path d="M18 14L38 14L38 52C38 68 62 68 62 52L62 14L82 14L82 54C82 98 18 98 18 54Z" fill="#a92a20"/><path d="M18 14L38 14L38 30L18 30ZM62 14L82 14L82 30L62 30Z" fill="#f3e9d2"/>`,
    sarung: `<path d="M16 10L84 10L78 92L22 92Z" fill="#a92a20"/><path d="M17 24L83 24M19 44L81 44M20 64L80 64M21 82L79 82" stroke="#e8a92c" stroke-width="5"/><path d="M36 10L39 92M64 10L61 92" stroke="#1d1410" stroke-width="4"/>`,
    kopi: `<path d="M14 40L74 40L68 88L22 88Z" fill="#f3e9d2"/><path d="M72 48C94 46 92 76 70 74" stroke="#f3e9d2" stroke-width="7" fill="none"/><path d="M19 48L69 48L68 58L20 58Z" fill="#5a2f16"/><path d="M32 30C26 20 40 18 34 6M54 30C48 20 62 18 56 6" stroke="#e8a92c" stroke-width="5" fill="none"/>`,
    lonceng: `<path d="M50 10C72 10 76 34 78 66L88 78L12 78L22 66C24 34 28 10 50 10Z" fill="#e8a92c"/><circle cx="50" cy="86" r="9" fill="#a92a20"/><path d="M30 60L70 60" stroke="#1d1410" stroke-width="5"/>`,
    gong: `<path d="M8 8L92 8L92 18L8 18Z" fill="#a92a20"/><path d="M30 18L36 30M70 18L64 30" stroke="#f3e9d2" stroke-width="4"/><circle cx="50" cy="60" r="34" fill="#e8a92c"/><circle cx="50" cy="60" r="23" fill="none" stroke="#7d4e10" stroke-width="4"/><circle cx="50" cy="60" r="10" fill="#fff0bf"/>`,
    jimat: `<path d="M26 4L50 26L74 4" stroke="#f3e9d2" stroke-width="5" fill="none"/><path d="M50 22L80 52L50 96L20 52Z" fill="#a92a20"/><path d="M50 40C60 52 62 58 58 68C54 76 46 76 42 68C38 60 48 54 50 40Z" fill="#ffb02e"/>`,
    kendi: `<path d="M40 8L60 8L58 28C84 38 88 82 62 92L38 92C12 82 16 38 42 28Z" fill="#b5532f"/><path d="M20 58L80 58" stroke="#f3e9d2" stroke-width="6"/><path d="M24 72L76 72" stroke="#1d1410" stroke-width="4"/>`,
    parang: `<path d="M8 92L20 70L34 82L18 96Z" fill="#7a4a22"/><path d="M22 68C44 44 60 30 92 6C88 44 66 66 36 82Z" fill="#dfe5ea"/><path d="M30 74C52 58 74 40 92 6" stroke="#a92a20" stroke-width="4" fill="none"/>`,
    jampasir: `<path d="M18 6L82 6L82 16L18 16ZM18 84L82 84L82 94L18 94Z" fill="#a92a20"/><path d="M26 16L74 16C74 38 56 44 56 50C56 56 74 62 74 84L26 84C26 62 44 56 44 50C44 44 26 38 26 16Z" fill="#f3e9d2"/><path d="M34 28L66 28L50 48ZM50 60L68 82L32 82Z" fill="#e8a92c"/>`,
    tombak: `<path d="M12 96L56 44" stroke="#7a4a22" stroke-width="9"/><path d="M50 50L58 20L94 6L80 42Z" fill="#dfe5ea"/><path d="M42 48L52 58L46 64L36 54Z" fill="#a92a20"/>`,
    kawat: `<path d="M8 60L30 30L42 58L58 26L70 54L92 34" stroke="#d9bcff" stroke-width="8" fill="none"/><circle cx="8" cy="62" r="7" fill="#e8a92c"/><circle cx="92" cy="33" r="7" fill="#e8a92c"/>`,
    kandaure: `<path d="M50 6L78 18L90 46L50 34L10 46L22 18Z" fill="#e8a92c"/><path d="M14 46L50 36L86 46" stroke="#a92a20" stroke-width="6" fill="none"/><path d="M18 50L16 90M34 45L33 94M50 42L50 96M66 45L67 94M82 50L84 90" stroke="#f3e9d2" stroke-width="5" stroke-dasharray="5 4"/>`,
};

// Ikon sisipan, aturan racik, dan gerak
const _p = (d, c, w) => w ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="${c}"/>`;
const _c = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const CARD_ICON = {
    balik: () => _p('M6 50L30 28L30 42L46 42L46 58L30 58L30 72Z', INK.merah) + _p('M94 50L70 28L70 42L54 42L54 58L70 58L70 72Z', INK.kuning),
    susul: () => _c(30, 50, 15, '#7d4b20') + _c(48, 50, 18, '#c17a22') + _c(70, 50, 22, INK.kuning) + _c(70, 50, 11, INK.putih),
    pecah: () => _rep(5, i => `<path d="M50 40L42 14L50 4L58 14Z" fill="${i % 2 ? INK.merah : INK.kuning}" transform="rotate(${i * 72} 50 50)"/>`) + _p('M50 36L62 46L58 62L42 62L38 46Z', INK.putih),
    titip: () => _p('M50 6L88 28L88 72L50 94L12 72L12 28Z', '#7d4b20') + _p('M50 18L78 34L78 66L50 82L22 66L22 34Z', INK.merah) + _p('M50 32L56 46L70 50L56 54L50 68L44 54L30 50L44 46Z', INK.putih),
    pantul: () => _p('M8 84L32 26L54 72L74 22L92 52', INK.kuning, 8) + _c(32, 26, 8, INK.merah) + _c(54, 72, 8, INK.merah) + _c(74, 22, 8, INK.merah) + _c(92, 52, 7, INK.putih),
    genang: () => `<ellipse cx="50" cy="70" rx="44" ry="20" fill="${INK.merah}"/><ellipse cx="50" cy="68" rx="30" ry="12" fill="${INK.kuning}"/>` + _p('M50 8C60 26 66 34 66 44C66 54 59 60 50 60C41 60 34 54 34 44C34 34 40 26 50 8Z', INK.putih),
    pusar: () => _spiral(50, 50, 42, 1, INK.putih, 8) + _spiral(50, 50, 32, 1, INK.merah, 5) + _c(50, 50, 7, INK.kuning),
    sisa: () => _c(20, 50, 13, '#6a5545') + _c(50, 50, 13, '#6a5545') + _c(80, 50, 17, INK.kuning) + _c(80, 50, 8, INK.putih) + _p('M80 24L80 10M66 28L58 16M94 28L98 18', INK.kuning, 5),
    irama: () => _p('M22 78L22 26L78 14L78 66', INK.putih, 7) + _c(15, 79, 11, INK.merah) + _c(71, 67, 11, INK.merah) + _p('M22 42L78 30', INK.kuning, 7),
    cepat: () => _p('M58 6L22 54L46 54L38 94L80 40L54 40Z', INK.kuning) + _p('M4 30L24 30M2 48L16 48M8 66L22 66', INK.putih, 5),
    murni: () => _c(50, 50, 42, INK.merah) + _c(50, 50, 30, INK.putih) + _c(50, 50, 19, INK.merah) + _c(50, 50, 8, INK.kuning),
    campur: () => _c(50, 32, 24, INK.merah) + _c(32, 64, 24, INK.kuning) + _c(68, 64, 24, INK.nila || '#3d8fd6') + _p('M50 42L58 56L50 68L42 56Z', INK.putih),
    bumbu: () => _p('M24 44L76 44L70 92L30 92Z', '#7d4b20') + _p('M20 34L80 34L80 46L20 46Z', INK.merah) + _p('M64 4L78 12L56 48L46 42Z', INK.putih) + _c(38, 16, 5, INK.kuning) + _c(28, 24, 4, INK.kuning) + _c(46, 24, 4, INK.kuning),
    lempar: () => _p('M12 84C20 50 40 30 66 26', INK.putih, 6) + _p('M12 84C26 60 42 46 62 40', '#8a7460', 4) + _c(76, 28, 18, INK.merah) + _c(76, 28, 8, INK.kuning),
    jejak: () => _c(16, 80, 9, INK.merah) + _c(34, 64, 10, INK.kuning) + _c(54, 50, 11, INK.merah) + _p('M64 44L94 10L88 50Z', INK.putih),
    pijak: () => _p('M38 6L62 6L62 40L82 40L50 72L18 40L38 40Z', INK.putih) + _p('M10 84L90 84M24 94L76 94', INK.kuning, 6) + _p('M14 66L4 54M86 66L96 54', INK.merah, 6),
    melayang: () => _p('M50 8L58 34L84 42L58 50L50 76L42 50L16 42L42 34Z', INK.kuning) + _p('M18 84C30 74 40 74 50 84C60 94 70 94 82 84', INK.putih, 6),
    bayang: () => _p('M30 92L30 48C30 30 40 20 50 20C60 20 70 30 70 48L70 92L60 82L50 92L40 82Z', '#6d5a88') + _p('M44 92L44 44C44 26 54 14 66 14C78 14 88 26 88 44L88 92L77 82L66 92L55 82Z', INK.putih) + _c(59, 44, 5, INK.hitam) + _c(74, 44, 5, INK.hitam),
};
const cardSvg = id => svgTag(CARD_ICON[id]());

// Ikon sifat elemen. c = warna elemen, g = warna terangnya
const _api = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M2 -44C8 -24 28 -14 28 12C28 32 15 44 0 44C-15 44 -28 32 -28 14C-28 0 -18 -6 -16 -20C-8 -14 -5 -8 -5 -2C2 -12 4 -28 2 -44Z" fill="${c}"/>`;
const _tetes = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -42C16 -16 28 -2 28 16C28 32 15 42 0 42C-15 42 -28 32 -28 16C-28 -2 -16 -16 0 -42Z" fill="${c}"/>`;
const _petir = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M10 -46L-30 8L-6 8L-16 46L32 -10L4 -10Z" fill="${c}"/>`;
const _batu = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-20 -34L16 -40L40 -8L32 30L-14 40L-40 10Z" fill="${c}"/>`;
const _kepala = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-26 -10C-26 -34 26 -34 26 -10L24 12L14 18L14 30L-14 30L-14 18L-24 12Z" fill="${c}"/><circle cx="-10" cy="-4" r="7" fill="${INK.hitam}"/><circle cx="10" cy="-4" r="7" fill="${INK.hitam}"/></g>`;
const _perisai = (c, d) => _p('M50 6L86 18L82 58C80 76 64 88 50 95C36 88 20 76 18 58L14 18Z', c) + _p('M50 18L75 27L72 56C70 68 60 76 50 82C40 76 30 68 28 56L25 27Z', d);
const SIFAT_ICON = {
    menyebar: (c, g) => _api(50, 40, 0.8, c) + _api(18, 74, 0.45, g) + _api(82, 74, 0.45, g) + _p('M36 66L26 74M64 66L74 74', INK.putih, 5),
    panas: (c, g) => _api(50, 50, 1.05, c) + _api(50, 62, 0.68, g) + _api(50, 72, 0.36, INK.putih),
    bakar: (c, g) => _api(50, 34, 0.68, g) + _p('M12 78L88 92', '#8a5128', 14) + _p('M88 78L12 92', '#6b3f22', 14) + _c(12, 78, 6, c) + _c(88, 78, 6, c),
    abu: (c, g) => _api(50, 46, 1.08, c) + _kepala(50, 60, 0.85, INK.putih),
    hangat: (c, g) => _p('M50 92C10 62 4 36 20 20C34 8 46 18 50 30C54 18 66 8 80 20C96 36 90 62 50 92Z', c) + _api(50, 54, 0.52, g),
    ledak: (c, g) => _api(32, 50, 0.82, c) + _api(68, 50, 0.82, g) + _p('M42 90L50 82L58 90', INK.putih, 5),
    basah: (c, g) => _tetes(50, 36, 0.72, c) + _tetes(20, 66, 0.42, g) + _tetes(80, 66, 0.42, g) + _p('M14 92C28 84 40 98 50 90C60 82 72 98 86 90', INK.putih, 6),
    arus: (c, g) => _p('M6 34C24 18 38 48 58 32', c, 11) + _p('M6 58C24 42 38 72 58 56', g, 11) + _p('M6 82C24 66 38 96 58 80', c, 11) + _p('M62 22L94 56L62 90Z', INK.putih),
    beku: (c, g) => _rep(6, i => `<path d="M50 50L50 8M50 24L38 14M50 24L62 14M50 38L41 30M50 38L59 30" stroke="${i % 2 ? g : INK.putih}" stroke-width="6" fill="none" stroke-linecap="round" transform="rotate(${i * 60} 50 50)"/>`) + _c(50, 50, 8, c),
    sumber: (c, g) => _p('M14 62L86 62L74 94L26 94Z', '#7d4b20') + `<ellipse cx="50" cy="62" rx="36" ry="10" fill="${g}"/>` + _tetes(50, 30, 0.6, c),
    perisai: (c, g) => _c(50, 50, 44, c) + _c(50, 50, 35, '#17374f') + _p('M26 42C30 30 38 24 48 22', INK.putih, 7) + _tetes(54, 58, 0.42, g),
    pasang: (c, g) => _p('M4 88C10 40 34 12 66 14C88 16 92 40 74 46C78 34 64 28 54 40C44 54 60 78 96 88Z', c) + _p('M22 82C28 54 40 36 56 30', INK.putih, 6) + _p('M4 94L96 94', g, 7),
    keras: (c, g) => _perisai(c, '#6d4a22') + _batu(50, 48, 0.44, g),
    remuk: (c, g) => _p('M22 8L78 8L78 44L22 44Z', c) + _p('M22 8L78 8L78 18L22 18Z', g) + _p('M44 44L56 44L56 60L44 60Z', '#8a5128') + _p('M10 92L30 66L42 84L52 64L64 84L74 66L92 92Z', INK.putih),
    getar: (c, g) => _p('M4 60L22 60L32 36L46 84L58 24L70 70L78 60L96 60', g, 8) + _p('M10 92L90 92', c, 8),
    lama: (c, g) => _batu(50, 62, 0.78, c) + _rep(3, i => `<path transform="translate(${22 + i * 28} ${i === 1 ? 14 : 22}) scale(1)" d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z" fill="${i === 1 ? INK.putih : g}"/>`),
    emas: (c, g) => _batu(50, 54, 0.98, c) + _p('M22 40L40 52L48 36L64 60L80 50', '#ffd84a', 9) + _c(40, 76, 7, '#ffd84a') + _c(62, 78, 5, '#ffd84a'),
    runcing: (c, g) => _rep(6, i => `<path d="M50 36L41 20L50 2L59 20Z" fill="${i % 2 ? g : c}" transform="rotate(${i * 60} 50 50)"/>`) + _c(50, 50, 11, INK.putih),
    tegang: (c, g) => _petir(50, 48, 0.98, c) + _petir(50, 48, 0.55, INK.putih) + _p('M8 30L18 38M92 30L82 38M8 72L18 64M92 72L82 64', g, 6),
    statis: (c, g) => _c(50, 50, 44, c) + _c(50, 50, 34, '#2c1c48') + _petir(50, 50, 0.6, g) + _p('M50 2L50 18M50 82L50 98M2 50L18 50M82 50L98 50', INK.putih, 7),
    kilat: (c, g) => _petir(62, 50, 0.95, c) + _p('M6 26L34 26M2 50L26 50M6 74L30 74', g, 7),
    rantai: (c, g) => _p('M12 80L34 30L56 66L88 18', g, 8) + _c(12, 80, 10, c) + _c(34, 30, 10, c) + _c(56, 66, 10, c) + _c(88, 18, 10, INK.putih),
    lumpuh: (c, g) => _kepala(50, 60, 1.0, INK.putih) + _petir(50, 24, 0.5, c) + _petir(20, 34, 0.3, g) + _petir(80, 34, 0.3, g),
    guntur: (c, g) => _p('M20 42C6 40 8 20 24 20C28 4 54 2 60 16C76 10 92 22 86 36C84 42 80 43 76 43Z', INK.putih) + _petir(50, 66, 0.72, c),
};
const sifatSvg = id => { const e = ELEMENTS[SIFAT[id].el]; return svgTag(SIFAT_ICON[id](e.color, e.glow)); };

const svgTag = (inner, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const motifSvg = (id, cls) => svgTag(MOTIF[id] ? MOTIF[id]() : '', cls);
const elemSvg = (k, cls) => svgTag(ELEMENT_ICON[k](ELEMENTS[k].color), cls);
const relicSvg = (id, cls) => svgTag(RELIC_ICON[id], cls);

// ─── Tekstur 3D dari motif ───────────────────────────────────
function svgTexture(inner, w, h, px) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${px}" height="${Math.round(px * h / w)}">${inner}</svg>`;
    const t = new THREE.TextureLoader().load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}
const cell = (id, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 100 100">${MOTIF[id]()}</svg>`;

function makeTextures() {
    const { hitam: h, merah: m, putih: p, kuning: k } = INK;
    // Pelataran: matahari besar dikelilingi cincin motif
    let ring = '';
    const ids = ['tedong', 'doti', 'londong', 'limbongan', 'ulu', 'tangke'];
    for (let i = 0; i < 12; i++) ring += `<g transform="rotate(${i * 30} 500 500) translate(441 62)">${cell(ids[i % 6], 0, 0, 118)}</g>`;
    const plaza = `<circle cx="500" cy="500" r="498" fill="${h}"/><circle cx="500" cy="500" r="484" fill="${k}"/><circle cx="500" cy="500" r="472" fill="${h}"/>${ring}<circle cx="500" cy="500" r="300" fill="${k}"/><circle cx="500" cy="500" r="290" fill="${m}"/>`
        + _rep(24, i => `<path d="M478 226L500 260L522 226Z" fill="${p}" transform="rotate(${i * 15} 500 500)"/>`) + `<svg x="240" y="240" width="520" height="520" viewBox="0 0 100 100">${MOTIF.barre()}</svg>`;
    // Dinding tongkonan: petak-petak motif
    const wallIds = ['barre', 'mokki', 'tedong', 'salabi', 'londong', 'doti', 'ulu', 'tutu'];
    let wall = `<rect width="400" height="200" fill="${h}"/>`;
    for (let i = 0; i < 8; i++) wall += `<rect x="${(i % 4) * 100 + 4}" y="${(i >> 2) * 100 + 4}" width="92" height="92" fill="${i % 2 ? '#7d1d16' : '#2b1a13'}"/>` + cell(wallIds[i], (i % 4) * 100 + 13, (i >> 2) * 100 + 13, 74);
    // Jubah penyihir
    const cape = c => `<rect width="100" height="130" fill="${c}"/><rect y="112" width="100" height="18" fill="${h}"/>` + _rep(8, i => `<path d="M${i * 12.5} 112L${i * 12.5 + 6.25} 102L${i * 12.5 + 12.5} 112Z" fill="${k}"/><path d="M${i * 12.5 + 2} 126L${i * 12.5 + 6.25} 116L${i * 12.5 + 10.5} 126Z" fill="${p}"/>`) + cell('barre', 20, 30, 60);
    // Altar
    const altar = `<rect width="100" height="200" fill="#3a332e"/>` + cell('limbongan', 14, 14, 72) + cell('barre', 14, 104, 72);
    const trial = `<rect width="100" height="200" fill="#4a1712"/>` + cell('tedong', 10, 16, 80) + cell('salabi', 14, 110, 72);
    const greed = `<rect width="100" height="200" fill="#5a3a0c"/>` + cell('dadu', 14, 18, 72) + cell('ulu', 14, 108, 72);
    const chest = `<rect width="200" height="100" fill="#6b3a1c"/><rect y="10" width="200" height="80" fill="${m}"/>` + cell('mokki', 8, 18, 64) + cell('barre', 68, 18, 64) + cell('mokki', 128, 18, 64);
    const scroll = `<rect width="200" height="100" fill="${p}"/>` + cell('barre', 60, 10, 80);
    return {
        plaza: svgTexture(plaza, 1000, 1000, 1024), wall: svgTexture(wall, 400, 200, 512), capes: Object.fromEntries(Object.values(HEROES).map(h => [h.id, svgTexture(cape(h.look.cape), 100, 130, 256)])),
        altar: svgTexture(altar, 100, 200, 256), trial: svgTexture(trial, 100, 200, 256), greed: svgTexture(greed, 100, 200, 256), chest: svgTexture(chest, 200, 100, 256), scroll: svgTexture(scroll, 200, 100, 256),
    };
}
