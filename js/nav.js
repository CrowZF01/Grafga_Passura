// ============================================================
//  PASSURA 3D — js/nav.js
//  Pencarian jalan musuh. Peta jarak dari pemain dihitung ulang
//  beberapa kali per detik; tiap musuh cukup menuruni jarak itu
//  untuk memutari rumah, pagar, dan batu. Tidak ada yang dipindahkan.
//  Bila pemain naik ke batu atau pijakan, musuh darat ikut memanjat.
// ============================================================

const FAR = 65535;
const nav = { d: null, q: null, t: 0, cols: 0, climb: false, climbT: 0 };
// Petak yang bisa dilalui: kosong, atau bisa dipanjat saat pemain ada di atas
const passable = (c, r) => { const v = walkGrid[r * MAP_COLS + c]; return !v || (v === 1 && nav.climb); };

function buildNav() {
    const C = MAP_COLS, R = MAP_ROWS, n = C * R;
    if (!nav.d || nav.d.length !== n) { nav.d = new Uint16Array(n); nav.q = new Uint32Array(n); }
    nav.cols = C; nav.t = 0.3;
    const { d, q } = nav; d.fill(FAR);
    const s = nav.climb ? player : nearFree(player.x, player.y, 8), c0 = clamp((s.x / TILE) | 0, 0, C - 1), r0 = clamp((s.y / TILE) | 0, 0, R - 1);
    let head = 0, tail = 0;
    d[r0 * C + c0] = 0; q[tail++] = r0 * C + c0;
    // Pemain menempel di dinding: mulai juga dari petak kosong di sekitarnya yang benar-benar terjangkau
    if (!passable(c0, r0)) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const c = c0 + i, r = r0 + j; if (c < 1 || r < 1 || c >= C - 1 || r >= R - 1 || d[r * C + c] !== FAR || !passable(c, r)) continue;
        if (clearPath(s.x, s.y, (c + 0.5) * TILE, (r + 0.5) * TILE, 8)) { d[r * C + c] = 1; q[tail++] = r * C + c; }
    }
    if (tail > 1) head = 1; // Petak awal sendiri tidak menyebar menembus dinding
    while (head < tail) {
        const i = q[head++], c = i % C, r = (i - c) / C, v = d[i] + 1;
        if (c > 0 && d[i - 1] === FAR && passable(c - 1, r)) { d[i - 1] = v; q[tail++] = i - 1; }
        if (c < C - 1 && d[i + 1] === FAR && passable(c + 1, r)) { d[i + 1] = v; q[tail++] = i + 1; }
        if (r > 0 && d[i - C] === FAR && passable(c, r - 1)) { d[i - C] = v; q[tail++] = i - C; }
        if (r < R - 1 && d[i + C] === FAR && passable(c, r + 1)) { d[i + C] = v; q[tail++] = i + C; }
    }
}
function updateNav(dt) {
    // Pemain berdiri di atas batu? Diingat sebentar supaya melompat antarpijakan tidak membuat musuh bingung
    const c = (player.x / TILE) | 0, r = (player.y / TILE) | 0;
    if (player.grounded && player.air > 0.5) nav.climbT = 1.2; else nav.climbT = Math.max(0, nav.climbT - dt);
    const up = nav.climbT > 0 && walkGrid[r * MAP_COLS + c] !== 2;
    if (up !== nav.climb) { nav.climb = up; nav.t = 0; }
    if ((nav.t -= dt) <= 0 || nav.cols !== MAP_COLS) buildNav();
}
const navAt = (x, y) => { const c = (x / TILE) | 0, r = (y / TILE) | 0; return c >= 0 && r >= 0 && c < nav.cols && r < MAP_ROWS && nav.d ? nav.d[r * nav.cols + c] : FAR; };

function jalur(x0, y0, x1, y1, m) {
    for (let n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10), i = 1; i <= n; i++) if (isWallBox(lerp(x0, x1, i / n), lerp(y0, y1, i / n), m)) return false;
    return true;
}
// Apakah jalan lurus ke pemain bebas untuk badan selebar m?
function clearPath(x0, y0, x1, y1, m, fly) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(8, m * 0.9));
    const old = feet; let ok = true;
    if (nav.climb || fly) feet = DI_ATAS_SEMUA; // Yang bisa dipanjat tidak dianggap menghalangi
    for (let i = 1; ok && i < n; i++) { const t = i / n; if (isWallBox(lerp(x0, x1, t), lerp(y0, y1, t), m)) ok = false; }
    feet = old;
    return ok;
}
// Dari petak tertutup (di atas batu, atau di sela rumah) menuju petak kosong terbaik yang terjangkau
function keluar(e, c, r, direct) {
    if ((e.outT = (e.outT || 0) - 1) > 0) return Math.atan2(e.outY - e.y, e.outX - e.x);
    let best = 1e9, found = false;
    for (let pass = 0; pass < 2 && !found; pass++) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const C = c + i, R = r + j; if (C < 1 || R < 1 || C >= nav.cols - 1 || R >= MAP_ROWS - 1 || !passable(C, R)) continue;
        const X = (C + 0.5) * TILE, Y = (R + 0.5) * TILE, v = nav.d[R * nav.cols + C] + Math.hypot(X - e.x, Y - e.y) / TILE;
        if (nav.d[R * nav.cols + C] === FAR || v >= best) continue;
        feet = e.h + 0.15; const ok = pass || jalur(e.x, e.y, X, Y, 12); feet = -Infinity;
        if (ok) { best = v; found = true; e.outX = X; e.outY = Y; }
    }
    if (!found) return direct;
    e.outT = 8;
    return Math.atan2(e.outY - e.y, e.outX - e.x);
}
// Petak berikutnya yang lebih dekat ke pemain, dua langkah ke depan supaya belokannya halus
function navAngle(e, direct, m) {
    const C = nav.cols, d = nav.d, free = (c, r) => clearPath(e.x, e.y, (c + 0.5) * TILE, (r + 0.5) * TILE, Math.min(m, 10), e.fly); // Sentuhan tipis cukup diluncuri
    let c = (e.x / TILE) | 0, r = (e.y / TILE) | 0;
    if (c < 1 || r < 1 || c >= C - 1 || r >= MAP_ROWS - 1 || (d[r * C + c] === FAR && !walkGrid[r * C + c])) return direct;
    const atas = !passable(c, r); // Masih berdiri di atas batu padahal pemain sudah turun
    if (atas) return keluar(e, c, r, direct);
    for (let step = 0; step < 2; step++) {
        let best = d[r * C + c], bc = c, br = r;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            if (!i && !j) continue;
            const C2 = c + i, R2 = r + j; if (C2 < 0 || R2 < 0 || C2 >= C || R2 >= MAP_ROWS) continue;
            if (i && j && !(passable(C2, r) && passable(c, R2))) continue; // Jangan memotong sudut dinding
            const v = d[R2 * C + C2] + (i && j ? 0.4 : 0);
            if (v < best) { best = v; bc = C2; br = R2; }
        }
        if (bc === c && br === r) break;
        if (!free(bc, br)) { // Badan masih tersangkut sudut: ke tengah petak dulu, baru ke petak berikutnya
            if (!step && Math.hypot((c + 0.5) * TILE - e.x, (r + 0.5) * TILE - e.y) < 5) { c = bc; r = br; }
            break;
        }
        c = bc; r = br;
    }
    const tx = (c + 0.5) * TILE, ty = (r + 0.5) * TILE;
    return Math.hypot(tx - e.x, ty - e.y) < 3 ? (e.sees ? direct : direct + 1.2) : Math.atan2(ty - e.y, tx - e.x);
}
// Arah jalan seekor musuh: lurus bila bebas, memutar bila terhalang
function steer(e, dt, d, direct) {
    const m = Math.min(17, e.radius) - 1;
    if ((e.seeT = (e.seeT || 0) - dt) <= 0) { e.seeT = rng(0.15, 0.3); e.sees = d < 620 && clearPath(e.x, e.y, player.x, player.y, m, e.fly); }
    return e.sees ? direct : navAngle(e, direct, m);
}

// ─── Gerak musuh darat ───────────────────────────────────────
// Ketinggian kaki menentukan penghalang mana yang sudah bisa diinjak
function footSlide(e, x, y) {
    feet = e.h + 0.15;
    const ok = wallSlide(e, x, y, e.radius); feet = -Infinity;
    return ok;
}
// Melangkah ke arah a. Bila di depan ada batu yang bisa dipanjat dan pemain ada di atas, naiki.
const CLIMB_SPEED = 3.6; // satuan 3D per detik
function walk(e, a, s, dt) {
    if (nav.climb && s > 1 && player.z > e.h + 0.3) {
        const m = Math.min(17, e.radius) + 9, x = e.x + Math.cos(a) * m, y = e.y + Math.sin(a) * m, top = topAt(x, y);
        if (top > -Infinity && top < Infinity) {
            if (top > e.h + 0.08) { // Menempel di dinding sambil naik
                e.h = Math.min(top, e.h + CLIMB_SPEED * Math.min(1.3, s / 90) * dt); e.climbT = 0.35;
                if (Math.random() < 0.12) spawnParticle(x, y, rng(-30, 30), rng(-30, 30), '#c9b08a', 0.35, 4);
                e.x += e.vx * dt * 0.3; e.y += e.vy * dt * 0.3;
                return;
            }
        }
    }
    footSlide(e, e.x + (Math.cos(a) * s + e.vx) * dt, e.y + (Math.sin(a) * s + e.vy) * dt);
}
// Kaki mengikuti lantai: tanah atau puncak batu. Turun dari tepi berarti jatuh.
function settle(e, dt) {
    if (e.climbT > 0) { e.climbT -= dt; return; }
    const f = floorH(e.x, e.y, e.h);
    e.h = f >= e.h ? lerp(e.h, f, 1 - Math.exp(-dt * 14)) : Math.max(f, e.h - 12 * dt);
}

// ─── Apakah suatu titik terlihat oleh kamera? ────────────────
function inView(x, y) {
    const a = Math.abs(angleDiff(look.yaw, Math.atan2(y - player.y, x - player.x))), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
    return a < half + 0.18;
}
