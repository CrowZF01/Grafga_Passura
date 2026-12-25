// ============================================================
//  PASSURA 3D — js/world.js
//  Empat peta, satu untuk tiap bos:
//    Sawah    : terasering terbuka, airnya membasahi musuh
//    Tebing   : pijakan batu bertingkat, hadiah terbaik di puncak
//    Kampung  : lorong antara tongkonan, dinding untuk pantulan
//    Bara     : kawah hitam dengan sungai lava yang melukai
//  Endless memakai satu peta besar yang menggabungkan keempatnya.
// ============================================================

const STAGES = [
    { id: 'sawah',   name: 'Rice Terraces', color: '#a8d858', size: 108, mood: 'pagi' },
    { id: 'tebing',  name: 'Stone Cliffs',  color: '#a9c8e8', size: 108, mood: 'kabut' },
    { id: 'kampung', name: 'The Village',   color: '#f0b02c', size: 108, mood: 'senja' },
    { id: 'bara',    name: 'Ember Crater',  color: '#ff7a3d', size: 108, mood: 'bara' },
];
const ALL_LANDS = { id: 'semua', name: 'All Lands', color: '#e0b8ff', size: 168 };
const MENU_MAP = { id: 'semua', name: '', color: '#fff', size: 108 };
let mapCfg = STAGES[0];

let _seed = 1;
function srand() {
    _seed = (_seed + 0x6D2B79F5) | 0;
    let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const sr = (a, b) => a + srand() * (b - a);

let noiseSeed = 0;
function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(noiseSeed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = smooth(x - xi), fy = smooth(y - yi);
    return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), fx), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), fx), fy);
}

// ─── Data dunia ──────────────────────────────────────────────
let VN, MID;
let heights;  // tinggi titik sudut petak (satuan 3D)
let pathMask; // 0..1 jalan setapak
let field;    // 0 bukan, 1 sawah berair, 2 padi hijau, 3 padi menguning, 4 lava
const MAP = [];  // 1 = petak terhalang
const TOP = [];  // tinggi penghalang (batu dan pijakan bisa dilompati)
const props = { trees: [], rocks: [], houses: [], pots: [], chests: [], altars: [], blocks: [], pillars: [], fences: [], lamps: [], scare: [] };
const REGION_IDS = ['sawah', 'kampung', 'tebing', 'bara'];
const REGION = { axis: 0, sawah: 0, kampung: 0, tebing: 0, bara: 0 };
function setMapSize(n) {
    MAP_COLS = MAP_ROWS = n; WORLD_W = WORLD_H = n * TILE; MID = n / 2; VN = n + 1;
    heights = new Float32Array(VN * VN); pathMask = new Float32Array(VN * VN); field = new Uint8Array(VN * VN);
    MAP.length = TOP.length = 0;
}
setMapSize(MAP_COLS);

// Bobot wilayah di suatu petak: [sawah, kampung, tebing, bara]
function regionW(c, r) {
    const d = Math.hypot(c - MID, r - MID), out = smooth((d - 11) / 5);
    if (mapCfg.id !== 'semua') return REGION_IDS.map(k => k === mapCfg.id ? out : 0);
    const a = Math.atan2(r - MID, c - MID);
    return REGION_IDS.map(k => smooth((0.94 - Math.abs(angleDiff(a, REGION[k]))) / 0.32) * out);
}
// Untuk warna tanah dan jenis pohon: satu peta satu gaya, sampai ke tepi pelataran
function regionLook(c, r) {
    if (mapCfg.id === 'semua') return regionW(c, r);
    const v = smooth((Math.hypot(c - MID, r - MID) - 5) / 3);
    return REGION_IDS.map(k => k === mapCfg.id ? v : 0);
}
function regionName(x, y) {
    const w = regionW(x / TILE, y / TILE), m = Math.max(...w);
    return m < 0.5 ? 'pelataran' : REGION_IDS[w.indexOf(m)];
}

// Tinggi tanah di titik mana pun, persis mengikuti segitiga mesh terrain
function groundH(x, y) {
    const gx = clamp(x / TILE, 0, MAP_COLS - 0.001), gy = clamp(y / TILE, 0, MAP_ROWS - 0.001);
    const c = gx | 0, r = gy | 0, fx = gx - c, fy = gy - r;
    const i = r * VN + c;
    const b = heights[i + 1], d = heights[i + VN];
    if (fx + fy <= 1) return heights[i] + (b - heights[i]) * fx + (d - heights[i]) * fy;
    const e = heights[i + VN + 1];
    return e + (d - e) * (1 - fx) + (b - e) * (1 - fy);
}
const cellIs = (c, r, v) => { const i = r * VN + c; return field[i] === v && field[i + 1] === v && field[i + VN] === v && field[i + VN + 1] === v && !MAP[r][c]; };
const fieldAt = (x, y, v) => { const c = (x / TILE) | 0, r = (y / TILE) | 0; return c > 0 && r > 0 && c < MAP_COLS - 1 && r < MAP_ROWS - 1 && cellIs(c, r, v); };
const isWater = (x, y) => fieldAt(x, y, 1), isLava = (x, y) => fieldAt(x, y, 4);

const setWall = (c, r, top) => { if (r >= 0 && c >= 0 && r < MAP_ROWS && c < MAP_COLS) { MAP[r][c] = 1; TOP[r][c] = top; } };
function stampPath(cx, cy, w) {
    for (let r = Math.floor(cy - w - 1); r <= cy + w + 1; r++) for (let c = Math.floor(cx - w - 1); c <= cx + w + 1; c++) {
        if (c < 0 || r < 0 || c >= VN || r >= VN) continue;
        const v = clamp(w + 0.5 - Math.hypot(c - cx, r - cy), 0, 1), i = r * VN + c;
        if (v > pathMask[i]) pathMask[i] = v;
    }
}

function generateMap(cfg = STAGES[0], seed = (Math.random() * 1e9) | 0) {
    _seed = seed; noiseSeed = seed % 100000;
    mapCfg = cfg; setMapSize(cfg.size);
    for (const k in props) props[k].length = 0;
    const all = cfg.id === 'semua', has = k => all || cfg.id === k, RAD = MID, ringD = Math.round(RAD * 0.56);

    REGION.axis = Math.floor(srand() * 4) * Math.PI / 2;
    const side = srand() < 0.5 ? 1 : -1;
    REGION.kampung = REGION.axis; REGION.bara = REGION.axis + Math.PI;
    REGION.sawah = REGION.axis + side * Math.PI / 2; REGION.tebing = REGION.axis - side * Math.PI / 2;
    // Arah acak di dalam satu wilayah
    const angIn = (k, w) => all ? REGION[k] + sr(-w, w) : sr(0, 6.283);

    // ── Tinggi tanah ──
    for (let r = 0; r < VN; r++) for (let c = 0; c < VN; c++) {
        const i = r * VN + c, d = Math.hypot(c - MID, r - MID), a = Math.atan2(r - MID, c - MID), W = regionW(c, r);
        const base = vnoise(c * 0.07, r * 0.07) * 1.5 + vnoise(c * 0.2 + 40, r * 0.2) * 0.45;
        // Sawah: undakan naik ke luar, tiap undakan datar dengan pematang di bibirnya
        const u = (d - 12) / 7.4 + (vnoise(c * 0.055 + 9, r * 0.055) - 0.5) * 1.7, f = Math.floor(u), t = u - f;
        const paddy = Math.max(0, f + smooth((t - 0.86) / 0.14)) * 1.05 + (t > 0.74 && t < 0.9 && u > 0 ? 0.2 : 0);
        // Kampung: nyaris datar
        const vill = 0.5 + vnoise(c * 0.12, r * 0.12 + 30) * 0.25;
        // Tebing: undakan besar dan kasar
        const v = vnoise(c * 0.085 + 70, r * 0.085) * 2.6 + clamp((d - 16) / 22, 0, 1) * 1.5, vf = Math.floor(v);
        const cliff = (vf + smooth((v - vf - 0.62) / 0.38)) * 1.7;
        // Bara: basal bergelombang, sungai lava mengisi celah terendah
        const riv = Math.abs(vnoise(c * 0.075 + 220, r * 0.075) - 0.5), b1 = vnoise(c * 0.1 + 140, r * 0.1) * 2.4 + clamp((d - 14) / 34, 0, 1) * 1.4, bf = Math.floor(b1);
        const ember = 0.7 + (bf + smooth((b1 - bf - 0.5) / 0.5)) * 1.05 - smooth((0.15 - riv) / 0.08) * 0.75;
        const sum = W[0] + W[1] + W[2] + W[3], mixw = Math.min(1, sum);
        let h = lerp(base, sum > 0 ? (paddy * W[0] + vill * W[1] + cliff * W[2] + ember * W[3]) / sum : 0, mixw) * smooth((d - 7.5) / 8);
        const edge = Math.min(c, r, MAP_COLS - c, MAP_ROWS - r);
        if (edge < 8) h += Math.pow((8 - edge) / 8, 1.5) * (10 + vnoise(c * 0.3, r * 0.3) * 7);
        if (d > 8) h += (hash2(c, r) - 0.5) * (W[0] > 0.6 ? 0.03 : 0.13);
        heights[i] = h;
        if (W[0] > 0.75 && u > 0.02 && t > 0.02 && t < 0.76 && edge > 6) {
            const plot = hash2(f * 7 + 3, Math.floor(a * (13 + f * 7) / 10) + 50);
            field[i] = plot < 0.56 ? 1 : plot < 0.84 ? 2 : 3;
        }
        if (W[3] > 0.85 && riv < 0.085 && d > 15 && edge > 7) field[i] = 4;
    }
    const flatten = (cx, cy, rad, soft, h) => {
        for (let r = Math.max(0, Math.floor(cy - rad - soft)); r <= Math.min(VN - 1, cy + rad + soft); r++) for (let c = Math.max(0, Math.floor(cx - rad - soft)); c <= Math.min(VN - 1, cx + rad + soft); c++) {
            const t = smooth((Math.max(Math.abs(c - cx), Math.abs(r - cy)) - rad) / soft);
            if (t < 1) { const i = r * VN + c; heights[i] = lerp(h, heights[i], t); field[i] = 0; }
        }
    };
    const gh = (c, r) => groundH(c * TILE, r * TILE);

    for (let r = 0; r < MAP_ROWS; r++) {
        MAP[r] = new Uint8Array(MAP_COLS); TOP[r] = new Float32Array(MAP_COLS);
        for (let c = 0; c < MAP_COLS; c++) if (Math.min(c, r, MAP_COLS - 1 - c, MAP_ROWS - 1 - r) < 4) { MAP[r][c] = 1; TOP[r][c] = 99; }
    }

    // ── Jalan: empat jari-jari dan satu jalan lingkar ──
    const roads = all ? REGION_IDS.map(k => [REGION[k], k]) : [0, 1, 2, 3].map(i => [REGION.axis + i * Math.PI / 2, cfg.id]);
    for (const [a, k] of roads) {
        const bend = k === 'kampung' ? 0 : sr(-4, 4), end = RAD - 13;
        for (let d = 5; d < end; d += 0.4) { const w = Math.sin((d - 5) / (end - 5) * Math.PI * 2) * bend; stampPath(MID + Math.cos(a) * d - Math.sin(a) * w, MID + Math.sin(a) * d + Math.cos(a) * w, k === 'kampung' ? 2 : 1.2); }
    }
    for (let a = 0; a < 6.283; a += 0.3 / ringD) { const d = ringD + Math.sin(a * 3 + noiseSeed) * 2; stampPath(MID + Math.cos(a) * d, MID + Math.sin(a) * d, 1.1); }
    for (let i = 0; i < field.length; i++) if (pathMask[i] > 0.05) field[i] = 0;

    const taken = [];
    const claim = (c, r, g) => taken.push({ c, r, g });

    // ── Kampung: tongkonan berhadapan dengan lumbung di tepi tiap jalan ──
    if (has('kampung')) for (const ax of all ? [REGION.axis] : roads.map(r => r[0])) {
        const dir = { x: Math.round(Math.cos(ax)), y: Math.round(Math.sin(ax)) }, lat = { x: -dir.y, y: dir.x }, far = RAD - 12;
        const at = (s, l) => ({ c: MID + dir.x * s + lat.x * l, r: MID + dir.y * s + lat.y * l });
        const house = (s, l, small) => {
            const q = at(s, l), c = Math.floor(q.c), r = Math.floor(q.r), H = small ? 1 : 2, L = small ? 2 : 3;
            if (Math.abs(s - ringD) < 5 || taken.some(t => Math.hypot(t.c - c, t.r - r) < t.g + 2)) return;
            flatten(c + 0.5, r + 0.5, L + 1.5, 3, gh(c, r));
            for (let i = -L; i <= L; i++) for (let j = -H; j <= H; j++) setWall(c + lat.x * i + dir.x * j, r + lat.y * i + dir.y * j, 99);
            props.houses.push({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, angle: ax + Math.PI / 2, small, s: small ? 0.62 : 1 });
            claim(c, r, small ? 4 : 6);
        };
        for (let s = 19; s < far; s += 9.5) house(Math.round(s), -9, false);
        for (let s = 17; s < far; s += 7) house(s, 8, true);
        // Pagar batu rendah membentuk lorong dan bisa dilompati
        for (const l of [-4, 4]) for (let s = 14; s < far + 2; s++) {
            if ((s % 9 < 3) || Math.abs(s - ringD) < 4) continue;
            const q = at(s, l), c = Math.floor(q.c), r = Math.floor(q.r);
            setWall(c, r, 0.95); props.fences.push({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, rot: ax });
            claim(c, r, 1);
        }
        for (let s = 15; s < far + 2; s += 9) for (const l of [-3, 3]) { const q = at(s, l); props.lamps.push({ x: q.c * TILE, y: q.r * TILE, h: 0 }); }
    }

    // ── Tebing: tangga batu menuju puncak ──
    const put = (c, r, w, h, top) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) setWall(c + i, r + j, top); props.blocks.push({ x: (c + w / 2) * TILE, y: (r + h / 2) * TILE, w, h, top, kind: Math.floor(srand() * 3) }); };
    const peaks = [];
    for (let tries = 0; has('tebing') && tries < 600 && peaks.length < (all ? 9 : 13); tries++) {
        const a = angIn('tebing', 0.65), d = sr(17, RAD - 12), c = Math.floor(MID + Math.cos(a) * d), r = Math.floor(MID + Math.sin(a) * d);
        if (Math.min(c, r, MAP_COLS - c, MAP_ROWS - r) < 11 || peaks.some(q => Math.hypot(q.c - c, q.r - r) < 10) || pathMask[r * VN + c] > 0.05 || regionW(c, r)[2] < 0.8) continue;
        flatten(c, r, 4, 3, gh(c, r));
        const m = Math.floor(srand() * 4), R = (x, y, w, h, top) => { const [X, Y, A, B] = [[x, y, w, h], [-y - h, x, h, w], [-x - w, -y - h, w, h], [y, -x - w, h, w]][m]; put(c + X, r + Y, A, B, top); };
        R(-4, 1, 2, 2, 1.35); R(-2, 1, 2, 3, 2.7); R(0, 0, 3, 3, 4.05); R(-1, -2, 1, 2, 2.7);
        const [px, py] = [[1.5, 1.5], [-1.5, 1.5], [-1.5, -1.5], [1.5, -1.5]][m];
        peaks.push({ c, r, x: (c + px) * TILE, y: (r + py) * TILE });
        claim(c, r, 7);
    }
    peaks.forEach((q, i) => addChest(q.x, q.y, i < 2, sr(0, 6.28), 4.05, i === 0));

    // ── Penempatan benda dengan jarak aman ──
    const place = (gap, ok, rMin = 13, rMax = RAD - 10, tries = 60) => {
        for (let k = 0; k < tries; k++) {
            const a = sr(0, 6.283), d = Math.sqrt(sr(rMin * rMin, rMax * rMax));
            const c = Math.floor(MID + Math.cos(a) * d), r = Math.floor(MID + Math.sin(a) * d);
            if (c < 7 || r < 7 || c > MAP_COLS - 8 || r > MAP_ROWS - 8 || MAP[r][c] || field[r * VN + c] === 4 || field[r * VN + c + 1] === 4 || field[(r + 1) * VN + c] === 4) continue;
            if (pathMask[r * VN + c] > 0.05 && gap < 7) continue;
            const W = regionW(c, r);
            if (ok && !ok(W, c, r)) continue;
            if (taken.some(t => Math.hypot(t.c - c, t.r - r) < Math.max(gap, t.g))) continue;
            claim(c, r, gap);
            return { c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, W };
        }
        return null;
    };
    const addAltar = (kind, ok, gap = 8) => {
        const p = place(gap, ok, 15, RAD - 12, 250);
        if (!p) return;
        flatten(p.c + 0.5, p.r + 0.5, 2, 3, gh(p.c, p.r));
        props.altars.push({ x: p.x, y: p.y, kind, charge: 0, used: false, active: null });
        setWall(p.c, p.r, 99);
    };
    REGION_IDS.forEach((id, k) => {
        if (!has(id)) return;
        const inR = W => W[k] > 0.7;
        for (let i = 0; i < (all ? 2 : 3); i++) addAltar('berkah', inR);
        addAltar('tantangan', (W, c, r) => W[k] > 0.7 && Math.hypot(c - MID, r - MID) > RAD * 0.6);
        addAltar('rakus', inR);
        for (let i = 0; i < (all ? 6 : 8); i++) { const p = place(5, inR); if (p) addChest(p.x, p.y, false, sr(0, 6.28)); }
        for (let i = 0; i < [22, 40, 22, 22][k]; i++) { const p = place(1.7, inR); if (p) props.pots.push({ x: p.x, y: p.y, rot: sr(0, 6.28), kind: 0, broken: false, s: sr(0.85, 1.2) }); }
    });
    for (let i = 0; i < 8; i++) { const p = place(3, null, 9, 16); if (p) props.pots.push({ x: p.x, y: p.y, rot: sr(0, 6.28), kind: 0, broken: false, s: 1 }); }

    // Pilar karst di tebing, menara obsidian di kawah bara
    const pillars = (n, k) => { for (let i = 0; i < n; i++) { const p = place(3.4, W => W[k] > 0.6, 15); if (p) { setWall(p.c, p.r, 99); props.pillars.push({ x: p.x, y: p.y, s: sr(0.8, 1.5) * (k === 3 ? 0.75 : 1), rot: sr(0, 6.28), h: sr(3.5, 8) * (k === 3 ? 0.65 : 1), bara: k === 3 }); } } };
    if (has('tebing')) pillars(all ? 30 : 46, 2);
    if (has('bara')) pillars(all ? 26 : 40, 3);
    // Pohon mengikuti wilayah: bambu & enau di sawah, pinus di tebing, batang hangus di kawah
    const kindFor = W => { const k = srand(); if (W[3] > 0.5) return 5; if (W[2] > 0.5) return k < 0.85 ? 1 : 0; if (W[0] > 0.5) return k < 0.45 ? 4 : k < 0.8 ? 3 : 0; if (W[1] > 0.5) return k < 0.4 ? 2 : k < 0.75 ? 4 : 0; return k < 0.5 ? 0 : k < 0.75 ? 2 : 1; };
    const tree = (p, s) => { setWall(p.c, p.r, 99); field[p.r * VN + p.c] = 0; props.trees.push({ x: p.x, y: p.y, kind: kindFor(regionLook(p.c, p.r)), s, rot: sr(0, 6.28) }); };
    for (let i = 0; i < (all ? 460 : 230); i++) {
        const p = place(2.7, (W, c, r) => srand() < (W[0] > 0.5 ? 0.3 : W[1] > 0.5 ? 0.45 : W[3] > 0.5 ? 0.35 : 0.8) && !(field[r * VN + c] === 1), 11);
        if (p) tree(p, sr(0.85, 1.35));
    }
    for (let i = 0; i < MAP_COLS * 3.4; i++) { // Hutan pembatas, hanya hiasan
        const sd = Math.floor(srand() * 4), t = sr(1, MAP_COLS - 1), d = sr(0.8, 5), c = sd < 2 ? t : sd === 2 ? d : MAP_COLS - d, r = sd === 0 ? d : sd === 1 ? MAP_ROWS - d : t;
        props.trees.push({ x: c * TILE, y: r * TILE, kind: kindFor(regionLook(c, r)), s: sr(1.0, 1.9), rot: sr(0, 6.28) });
    }
    for (let i = 0; i < (all ? 80 : 42); i++) {
        const p = place(2.7, W => W[1] < 0.4 && (W[0] < 0.8 || srand() < 0.2), 10);
        if (p) { const top = sr(0.65, 1.15); setWall(p.c, p.r, top); props.rocks.push({ x: p.x, y: p.y, top, rot: sr(0, 6.28), kind: srand() < 0.5 ? 0 : 1, bara: p.W[3] > 0.5 }); }
    }
    for (let i = 0; i < 9; i++) { const p = place(4, (W, c, r) => W[0] > 0.8 && field[r * VN + c] >= 2, 13, RAD - 10, 200); if (p) props.scare.push({ x: p.x, y: p.y, rot: sr(0, 6.28) }); }
}

// lift = tinggi pijakan peti di atas tanah; boss = peti hadiah bos
function addChest(x, y, free, rot = 0, lift = 0, boss = false) {
    props.chests.push({ x, y, free, rot, lift, boss, opened: false, openT: 0, born: free && !lift ? 0 : 1 });
}

// ─── Tabrakan ────────────────────────────────────────────────
// clearance = seberapa tinggi benda yang bergerak di atas tanah;
// penghalang yang lebih rendah dari itu bisa dilewati (lompat batu).
let clearance = 0;
function isWall(x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) return true;
    return MAP[r][c] === 1 && TOP[r][c] > clearance;
}
function isWallBox(x, y, m = 14) {
    return isWall(x - m, y - m) || isWall(x + m, y - m) || isWall(x - m, y + m) || isWall(x + m, y + m) ||
           isWall(x, y - m) || isWall(x, y + m) || isWall(x - m, y) || isWall(x + m, y);
}
function wallSlide(obj, nx, ny, radius = 14) {
    const m = Math.min(radius, 17); // Bos tetap bisa menyelip di antara pohon
    if (!isWallBox(nx, ny, m)) { obj.x = nx; obj.y = ny; return true; }
    if (!isWallBox(nx, obj.y, m)) { obj.x = nx; return true; }
    if (!isWallBox(obj.x, ny, m)) { obj.y = ny; return true; }
    if (!isWallBox(obj.x, obj.y, m)) return false;
    for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
        if (!isWallBox(obj.x + dx, obj.y + dy, m)) { obj.x += dx; obj.y += dy; return true; }
    }
    return false;
}
// Lantai pijakan pemain: tanah, atau puncak batu bila cukup tinggi.
// Tepi badan ikut diperiksa supaya tidak tergelincir di bibir pijakan.
function floorH(x, y, feet) {
    const g = groundH(x, y);
    let best = g;
    for (const [dx, dy] of [[0, 0], [11, 0], [-11, 0], [0, 11], [0, -11]]) {
        const c = Math.floor((x + dx) / TILE), r = Math.floor((y + dy) / TILE);
        if (MAP[r] && MAP[r][c] === 1 && TOP[r][c] < 50 && feet >= g + TOP[r][c] - 0.35) best = Math.max(best, g + TOP[r][c]);
    }
    return best;
}
