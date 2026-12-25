// ============================================================
//  PASSURA 3D — js/collide.js
//  Tabrakan mengikuti bentuk asli benda: lingkaran untuk batang
//  pohon, pilar, batu bulat, dan tiang; kotak miring untuk rumah,
//  pagar, peti, altar, dan pijakan. Ukurannya diambil dari model.
//  Setiap petak peta menyimpan daftar benda yang menyentuhnya,
//  jadi pemeriksaannya tetap murah walau bendanya ribuan.
// ============================================================

// feet = tinggi kaki yang bergerak (satuan 3D). Benda yang puncaknya di
// bawah kaki bisa dilewati. -Infinity berarti semua benda menghalangi.
let feet = -Infinity;
const DI_ATAS_SEMUA = 1e6; // Hanya benda tak terpanjat (H = Infinity) yang menghalangi
const EDGE = 4;            // Tepi dunia: petak ke-4 dari pinggir
const NAV_R = 18;          // Setengah lebar badan yang dipakai saat memilah petak nav

let cells = [];                 // petak -> daftar benda
let walkGrid = new Uint8Array(0); // 0 kosong, 1 bisa dipanjat, 2 buntu

function addCollider(o) {
    o.R = o.r || Math.hypot(o.hw, o.hh); // Jari-jari luar
    const c0 = Math.max(0, Math.floor((o.x - o.R) / TILE)), c1 = Math.min(MAP_COLS - 1, Math.floor((o.x + o.R) / TILE));
    const r0 = Math.max(0, Math.floor((o.y - o.R) / TILE)), r1 = Math.min(MAP_ROWS - 1, Math.floor((o.y + o.R) / TILE));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * MAP_COLS + c; (cells[i] || (cells[i] = [])).push(o); }
    // Petak yang tengahnya tidak muat satu badan dianggap tertutup oleh pencarian jalan
    const v = o.H === Infinity ? 2 : 1;
    for (let r = Math.max(0, r0 - 1); r <= Math.min(MAP_ROWS - 1, r1 + 1); r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(MAP_COLS - 1, c1 + 1); c++) {
        const i = r * MAP_COLS + c;
        if (walkGrid[i] < v && gapTo(o, (c + 0.5) * TILE, (r + 0.5) * TILE) < NAV_R) walkGrid[i] = v;
    }
    return o;
}
const circle = (x, y, r, H = Infinity) => addCollider({ x, y, r: r * U, H });
const obox = (x, y, hw, hh, a, H = Infinity) => addCollider({ x, y, r: 0, hw: hw * U, hh: hh * U, c: Math.cos(a), s: Math.sin(a), H });

// Jarak dari titik ke permukaan benda (negatif = di dalam)
function gapTo(o, x, y) {
    const dx = x - o.x, dy = y - o.y;
    if (o.r) return Math.sqrt(dx * dx + dy * dy) - o.r;
    const u = Math.abs(dx * o.c + dy * o.s) - o.hw, v = Math.abs(dy * o.c - dx * o.s) - o.hh;
    return u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : Math.max(u, v);
}

// Jari-jari batang tiap jenis pohon setinggi badan (lihat TREE_MODELS). Bambu (3) berupa rumpun pipih.
const TRUNK = [0.32, 0.28, 0.32, 0, 0.23, 0.33];
function buildColliders() {
    cells = new Array(MAP_COLS * MAP_ROWS); walkGrid = new Uint8Array(MAP_COLS * MAP_ROWS);
    for (let r = 0; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) if (Math.min(c, r, MAP_COLS - 1 - c, MAP_ROWS - 1 - r) < EDGE) walkGrid[r * MAP_COLS + c] = 2;
    const g = o => groundH(o.x, o.y);
    for (const t of props.trees) t.kind === 3 ? obox(t.x, t.y, 0.6 * t.s, 0.38 * t.s, -t.rot) : circle(t.x, t.y, TRUNK[t.kind] * t.s);
    for (const p of props.pillars) circle(p.x, p.y, 0.92 * p.s);
    for (const h of props.houses) {
        obox(h.x, h.y, 2.35 * h.s, 1.35 * h.s, h.angle);
        for (const k of [-1, 1]) circle(h.x + Math.cos(h.angle) * 3.9 * h.s * k * U, h.y + Math.sin(h.angle) * 3.9 * h.s * k * U, 0.24 * h.s); // Tiang ujung atap
        if (h.small) obox(h.x, h.y, 3.9 * h.s, 0.2 * h.s, h.angle); // Lumbung kecil: sela badan dan tiang terlalu sempit untuk dilewati
    }
    for (const b of props.blocks) { b.H = g(b) + b.top; obox(b.x, b.y, b.w * TILE / U / 2, b.h * TILE / U / 2, 0, b.H); }
    for (const f of props.fences) obox(f.x, f.y, 0.64, 0.34, f.rot, g(f) + 0.95);
    for (const r of props.rocks) r.kind ? obox(r.x, r.y, 0.625, 0.6, -Math.round(r.rot) * 0.16, g(r) + r.top) : circle(r.x, r.y, 0.7, g(r) + r.top);
    for (const l of props.lamps) circle(l.x, l.y, 0.12);
    for (const s of props.scare) circle(s.x, s.y, 0.3);
    for (const a of props.altars) obox(a.x, a.y, 0.5, 0.85, Math.atan2(WORLD_H / 2 - a.y, WORLD_W / 2 - a.x));
    for (const c of props.chests) chestCollider(c);
    walkGrid.ready = true;
}
// Peti juga padat, dan bisa dinaiki
function chestCollider(c) { obox(c.x, c.y, 0.53, 0.73, -c.rot, groundH(c.x, c.y) + c.lift + 0.95); }

// ─── Pemeriksaan ─────────────────────────────────────────────
const outside = (x, y, m) => x < EDGE * TILE + m || y < EDGE * TILE + m || x > WORLD_W - EDGE * TILE - m || y > WORLD_H - EDGE * TILE - m;
const _hit = { o: null, d: 0 };
// Benda yang paling dalam ditembus lingkaran berjari-jari m
function deepest(x, y, m) {
    _hit.o = null; _hit.d = 0;
    const c0 = Math.max(0, Math.floor((x - m) / TILE)), c1 = Math.min(MAP_COLS - 1, Math.floor((x + m) / TILE));
    const r0 = Math.max(0, Math.floor((y - m) / TILE)), r1 = Math.min(MAP_ROWS - 1, Math.floor((y + m) / TILE));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const l = cells[r * MAP_COLS + c];
        if (l) for (let i = 0; i < l.length; i++) {
            const o = l[i];
            if (o.H <= feet) continue;
            const d = m - gapTo(o, x, y);
            if (d > _hit.d) { _hit.d = d; _hit.o = o; }
        }
    }
    return _hit;
}
const isWallBox = (x, y, m = 14) => outside(x, y, m) || deepest(x, y, m).d > 0.02;
const isWall = (x, y) => isWallBox(x, y, 0.05);

// Dorong keluar dari semua benda yang tertembus. false bila terjepit.
function pushOut(p, m) {
    p.x = clamp(p.x, EDGE * TILE + m, WORLD_W - EDGE * TILE - m); p.y = clamp(p.y, EDGE * TILE + m, WORLD_H - EDGE * TILE - m);
    for (let k = 0; k < 6; k++) {
        const { o, d } = deepest(p.x, p.y, m);
        if (!o || d <= 0.02) return true;
        const dx = p.x - o.x, dy = p.y - o.y;
        let nx, ny;
        if (o.r) { const l = Math.sqrt(dx * dx + dy * dy); if (l > 0.01) { nx = dx / l; ny = dy / l; } else { nx = 1; ny = 0; } }
        else {
            const u = dx * o.c + dy * o.s, v = dy * o.c - dx * o.s, su = u < 0 ? -1 : 1, sv = v < 0 ? -1 : 1, eu = u * su - o.hw, ev = v * sv - o.hh;
            let a, b;
            if (eu > 0 && ev > 0) { const l = Math.sqrt(eu * eu + ev * ev); a = eu / l * su; b = ev / l * sv; } // Meluncur di sudut
            else if (eu > ev) { a = su; b = 0; } else { a = 0; b = sv; }
            nx = a * o.c - b * o.s; ny = a * o.s + b * o.c;
        }
        p.x += nx * (d + 0.02); p.y += ny * (d + 0.02);
    }
    return deepest(p.x, p.y, m).d <= 0.5;
}
// Arah permukaan benda di suatu titik, untuk peluru yang memantul
function wallNormal(x, y) {
    const p = { x, y }; pushOut(p, 1);
    const dx = p.x - x, dy = p.y - y, l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l, px: p.x, py: p.y };
}
// Bergerak sambil meluncur di permukaan benda. Langkah panjang dipecah supaya tidak menembus.
const _step = { x: 0, y: 0 };
function wallSlide(obj, nx, ny, radius = 14) {
    const m = Math.min(radius, 17); // Bos tetap bisa menyelip di antara pohon
    const dx = nx - obj.x, dy = ny - obj.y, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / 8)), x0 = obj.x, y0 = obj.y;
    for (let i = 0; i < n; i++) {
        _step.x = obj.x + dx / n; _step.y = obj.y + dy / n;
        if (!pushOut(_step, m)) break;
        // Di sela sempit, dorongan bisa memindahkan badan ke sisi seberang. Tahan di tempat, kecuali memang sedang tertanam.
        if (Math.hypot(_step.x - obj.x, _step.y - obj.y) > 13 && deepest(obj.x, obj.y, m).d < 1) break;
        obj.x = _step.x; obj.y = _step.y;
    }
    return L < 0.01 || Math.hypot(obj.x - x0, obj.y - y0) > L * 0.15;
}

// Lantai pijakan: tanah, atau puncak benda bila kaki cukup tinggi.
// Tepi badan ikut diperiksa supaya tidak tergelincir di bibir pijakan.
const FOOT = [0, 0, 11, 0, -11, 0, 0, 11, 0, -11];
function floorH(x, y, f) {
    let best = groundH(x, y);
    for (let k = 0; k < 10; k += 2) {
        const X = x + FOOT[k], Y = y + FOOT[k + 1], c = Math.floor(X / TILE), r = Math.floor(Y / TILE);
        if (c < 0 || r < 0 || c >= MAP_COLS || r >= MAP_ROWS) continue;
        const l = cells[r * MAP_COLS + c];
        if (l) for (let i = 0; i < l.length; i++) { const o = l[i]; if (o.H > best && o.H < Infinity && f >= o.H - 0.35 && gapTo(o, X, Y) <= 0) best = o.H; }
    }
    return best;
}
// Puncak benda yang bisa dipanjat di suatu titik; Infinity bila buntu, -Infinity bila kosong
function topAt(x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE), l = c >= 0 && r >= 0 && c < MAP_COLS && r < MAP_ROWS && cells[r * MAP_COLS + c];
    let h = -Infinity;
    if (l) for (const o of l) if (o.H > h && gapTo(o, x, y) <= 0) h = o.H;
    return h;
}
