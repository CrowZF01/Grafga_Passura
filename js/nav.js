// ============================================================
//  PASSURA 3D — js/nav.js
//  Pencarian jalan musuh. Peta jarak dari pemain dihitung ulang
//  beberapa kali per detik; tiap musuh cukup menuruni jarak itu
//  untuk memutari rumah, pagar, dan batu. Tidak ada yang dipindahkan.
// ============================================================

const FAR = 65535;
const nav = { d: null, q: null, t: 0, cols: 0 };

function buildNav() {
    const C = MAP_COLS, R = MAP_ROWS, n = C * R;
    if (!nav.d || nav.d.length !== n) { nav.d = new Uint16Array(n); nav.q = new Uint32Array(n); }
    nav.cols = C; nav.t = 0.3;
    const { d, q } = nav; d.fill(FAR);
    // Pemain bisa berdiri di atas batu, jadi mulai dari petak kosong terdekat
    const s = nearFree(player.x, player.y, 8), c0 = clamp((s.x / TILE) | 0, 0, C - 1), r0 = clamp((s.y / TILE) | 0, 0, R - 1);
    let head = 0, tail = 0;
    d[r0 * C + c0] = 0; q[tail++] = r0 * C + c0;
    while (head < tail) {
        const i = q[head++], c = i % C, r = (i - c) / C, v = d[i] + 1;
        if (c > 0 && d[i - 1] === FAR && !MAP[r][c - 1]) { d[i - 1] = v; q[tail++] = i - 1; }
        if (c < C - 1 && d[i + 1] === FAR && !MAP[r][c + 1]) { d[i + 1] = v; q[tail++] = i + 1; }
        if (r > 0 && d[i - C] === FAR && !MAP[r - 1][c]) { d[i - C] = v; q[tail++] = i - C; }
        if (r < R - 1 && d[i + C] === FAR && !MAP[r + 1][c]) { d[i + C] = v; q[tail++] = i + C; }
    }
}
function updateNav(dt) { if ((nav.t -= dt) <= 0 || nav.cols !== MAP_COLS) buildNav(); }
const navAt = (x, y) => { const c = (x / TILE) | 0, r = (y / TILE) | 0; return c >= 0 && r >= 0 && c < nav.cols && r < MAP_ROWS && nav.d ? nav.d[r * nav.cols + c] : FAR; };

// Apakah jalan lurus ke pemain bebas untuk badan selebar m?
function clearPath(x0, y0, x1, y1, m) {
    const l = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(l / 18), px = -(y1 - y0) / (l || 1) * m, py = (x1 - x0) / (l || 1) * m;
    for (let i = 1; i < n; i++) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t); if (isWall(x + px, y + py) || isWall(x - px, y - py)) return false; }
    return true;
}
// Petak berikutnya yang lebih dekat ke pemain, dua langkah ke depan supaya belokannya halus
function navAngle(e, direct, m) {
    const C = nav.cols, d = nav.d, free = (c, r) => clearPath(e.x, e.y, (c + 0.5) * TILE, (r + 0.5) * TILE, m);
    let c = (e.x / TILE) | 0, r = (e.y / TILE) | 0;
    if (c < 1 || r < 1 || c >= C - 1 || r >= MAP_ROWS - 1 || (d[r * C + c] === FAR && !MAP[r][c])) return direct;
    for (let step = 0; step < 2; step++) {
        let best = d[r * C + c], bc = c, br = r;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            if (!i && !j) continue;
            const C2 = c + i, R2 = r + j; if (C2 < 0 || R2 < 0 || C2 >= C || R2 >= MAP_ROWS) continue;
            if (i && j && (MAP[r][C2] || MAP[R2][c])) continue; // Jangan memotong sudut dinding
            const v = d[R2 * C + C2] + (i && j ? 0.4 : 0);
            if (v < best) { best = v; bc = C2; br = R2; }
        }
        if (bc === c && br === r) break;
        if (!free(bc, br)) break; // Badan masih tersangkut sudut: ke tengah petak dulu
        c = bc; r = br;
    }
    const tx = (c + 0.5) * TILE, ty = (r + 0.5) * TILE;
    return Math.hypot(tx - e.x, ty - e.y) < 3 ? (e.sees ? direct : direct + 1.2) : Math.atan2(ty - e.y, tx - e.x);
}
// Arah jalan seekor musuh: lurus bila bebas, memutar bila terhalang
function steer(e, dt, d, direct) {
    if (e.fly) return direct;
    const m = Math.min(17, e.radius) + 1;
    if ((e.seeT = (e.seeT || 0) - dt) <= 0) { e.seeT = rng(0.15, 0.3); e.sees = d < 620 && clearPath(e.x, e.y, player.x, player.y, m); }
    return e.sees ? direct : navAngle(e, direct, m);
}

// ─── Apakah suatu titik terlihat oleh kamera? ────────────────
function inView(x, y) {
    const a = Math.abs(angleDiff(look.yaw, Math.atan2(y - player.y, x - player.x))), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
    return a < half + 0.18;
}
