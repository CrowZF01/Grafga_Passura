// ============================================================
//  PASSURA 3D — js/gfx/fx.js
//  Getar layar, partikel, kilat, cincin, teks damage, serta
//  tampilan 3D untuk semua mantra, peluru, jebakan & kristal
// ============================================================

// ─── Getar layar ─────────────────────────────────────────────
const shake = { x: 0, y: 0, dur: 0, max: 0, t: 1 };
function doShake(i, d) { if (i < shake.max * (shake.dur / shake.t)) return; shake.max = i; shake.dur = shake.t = d; }
function updateShake(dt) {
    if (shake.dur <= 0) { shake.x = shake.y = 0; return; }
    shake.dur -= dt;
    const k = shake.max * Math.max(0, shake.dur / shake.t);
    shake.x = rng(-k, k); shake.y = rng(-k, k);
}

// ─── Partikel serpihan kayu. x,y = px game, h = tinggi 3D ─────
const particles = [];
function spawnParticle(x, y, vx, vy, color, life, radius, gravity = 0, fade = true, shape = 'circle') {
    const cap = [350, 700, 1300][GFX.level];
    if (particles.length >= cap) { if (Math.random() < 0.6) return; particles[(Math.random() * particles.length) | 0] = particles[particles.length - 1]; particles.pop(); }
    particles.push({ x, y, h: groundH(x, y) + rng(0.4, 1.3), vx, vy, vh: rng(0.5, 3.6) + Math.hypot(vx, vy) * 0.008, color, life: life * 1.35, max: life * 1.35, r: radius / 32, spin: rng(-9, 9), a: rng(0, 6), glow: shape !== 'square' && Math.random() < 0.45 });
}
function spawnBurst(x, y, color, count, speed, radius, life, shape = 'circle') {
    count = Math.ceil(count * [0.45, 0.75, 1][GFX.level]);
    for (let i = 0; i < count; i++) { const a = rng(0, 6.283), s = rng(speed * 0.3, speed); spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, life, rng(radius * 0.5, radius), 0, true, shape); }
}
function spawnFire(x, y, n) { for (let i = 0; i < n; i++) spawnParticle(x + rng(-9, 9), y + rng(-9, 9), rng(-20, 20), rng(-20, 20), i % 2 ? '#ff6a2d' : '#ffd23a', rng(0.25, 0.5), rng(3, 7)); }
function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
        p.vh -= 9.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.a += p.spin * dt;
        const d = Math.pow(0.12, dt); p.vx *= d; p.vy *= d;
        if (p.vh < 0) { const g = groundH(p.x, p.y) + 0.05; if (p.h < g) { p.h = g; p.vh *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } }
    }
}
function drawParticles() {
    for (const p of particles) {
        const k = p.life / p.max, s = p.r * Math.min(1, k * 2.2) * 1.15, x = toX(p.x), z = toZ(p.y);
        put('chip', x, p.h, z, s, s, s, p.color, p.a, p.a * 0.7);
        if (p.glow) glow(x, p.h, z, s * 4.5, p.color, k * 0.32);
    }
}

// ─── Cincin ledakan & serpihan musuh gugur ───────────────────
const rings = [], corpses = [], lightningFlashes = [];
function ringFx(x, y, r, color, dur) { rings.push({ x, y, r, color, t: dur, max: dur }); }
function corpseFx(e) {
    spawnBurst(e.x, e.y, e.color, e.isBoss ? 40 : 12, 190, e.isBoss ? 13 : 8, 0.75, 'square');
    spawnBurst(e.x, e.y, '#8a5128', e.isBoss ? 30 : 6, 160, 7, 0.8, 'square');
    corpses.push({ x: e.x, y: e.y, h: e.h, tall: e.tall, t: 0.32, color: e.color });
}
function updateFx(dt) {
    for (const [l, k] of [[rings, 't'], [corpses, 't'], [lightningFlashes, 'life']]) for (let i = l.length - 1; i >= 0; i--) { l[i][k] -= dt; if (l[i][k] <= 0) l.splice(i, 1); }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > f.life) floats.splice(i, 1); }
}
function drawFx() {
    for (const r of rings) { const k = 1 - r.t / r.max, R = r.r * (1 - (1 - k) ** 3); decal(r.x, r.y, R * 0.78, R, r.color, 0, (1 - k) * 0.9, 40); decal(r.x, r.y, R, R + 6, '#ffffff', (1 - k) * 0.8, 0, 40); }
    for (const c of corpses) { const k = c.t / 0.32; put('ring*', toX(c.x), c.h + c.tall * 0.5, toZ(c.y), (1.3 - k) * c.tall * 0.75, (1.3 - k) * c.tall * 0.75, k, '#fff3d0', GFX.t, 1.57); glow(toX(c.x), c.h + c.tall * 0.5, toZ(c.y), c.tall * 2 * k, c.color, k * 0.7); }
    for (const f of lightningFlashes) {
        const k = clamp(f.life / f.maxLife, 0, 1), pts = [], x1 = toX(f.x2), z1 = toZ(f.y2), y1 = groundH(f.x2, f.y2) + (f.sky ? 0 : 1);
        const x0 = f.sky ? x1 + 2 : toX(f.x1), z0 = f.sky ? z1 + 1 : toZ(f.y1), y0 = f.sky ? y1 + 17 : groundH(f.x1, f.y1) + 1.2;
        const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = clamp(Math.round(len * 0.9), 4, 14), j = Math.min(0.9, len * 0.1);
        for (let i = 0; i <= n; i++) { const t = i / n, w = i && i < n ? j : 0; pts.push(lerp(x0, x1, t) + rng(-w, w), lerp(y0, y1, t) + rng(-w, w), lerp(z0, z1, t) + rng(-w, w)); }
        ribbon(pts, 0.55, 0.4, f.color, k * 0.8, k * 0.8); ribbon(pts, 0.16, 0.12, '#ffffff', k, k);
        glow(x1, y1, z1, f.sky ? 5 : 2.4, f.color, k * 0.8);
    }
}

// ─── Teks damage melayang (digambar UI di kanvas 2D) ──────────
const floats = [];
function spawnFloat(x, y, text, color = '#fff', size = 1, tall = 1.8) {
    if (floats.length > 70) floats.shift();
    floats.push({ x: toX(x) + rng(-0.3, 0.3), z: toZ(y) + rng(-0.3, 0.3), h: (x === player.x && y === player.y ? player.z : groundH(x, y)) + tall + 0.2, text, color, size, t: 0, life: 0.85, dx: rng(-26, 26) });
}

// ─── Kristal XP, orb, gulungan ───────────────────────────────
function drawPickups() {
    const t = GFX.t;
    for (const g of xpGems) {
        const c = g.value >= 40 ? '#ff6a4a' : g.value >= 18 ? '#ffc83d' : g.value >= 9 ? '#5ab8ff' : '#7ee06a', s = g.value >= 40 ? 0.3 : g.value >= 18 ? 0.25 : g.value >= 9 ? 0.21 : 0.17;
        const x = toX(g.x), z = toZ(g.y), h = groundH(g.x, g.y) + 0.42 + Math.sin(g.t * 3.4) * 0.09 + Math.sin(g.pop * Math.PI) * 1.1;
        put('oct', x, h, z, s, s * 1.55, s, c, g.t * 2.4); glow(x, h, z, s * 5.5, c, 0.4);
    }
    for (const o of healOrbs) {
        if (o.life < 5 && Math.floor(t * 8) % 2) continue;
        const x = toX(o.x), z = toZ(o.y), h = groundH(o.x, o.y) + 0.6 + Math.sin(o.t * 3) * 0.1;
        put('box', x, h, z, 0.15, 0.48, 0.15, '#ff5a4d', o.t * 2); put('box', x, h, z, 0.48, 0.15, 0.15, '#ff5a4d', o.t * 2); glow(x, h, z, 1.7, '#ff7a6a', 0.45);
    }
    for (const s of scrolls) {
        const x = toX(s.x), z = toZ(s.y), h = groundH(s.x, s.y) + 1.25 + Math.sin(s.t * 2.4) * 0.16, a = s.t * 1.1;
        put('box', x, h, z, 0.95, 0.62, 0.1, '#f7ecd2', a); put('box', x, h, z, 0.3, 0.64, 0.12, s.color, a);
        for (const k of [-1, 1]) put('cyl', x + Math.cos(a) * 0.5 * k, h, z - Math.sin(a) * 0.5 * k, 0.09, 0.86, 0.09, '#e8a92c', a);
        glow(x, h, z, 5 + Math.sin(s.t * 4), s.color, 0.5); ribbon([x, h, z, x, h + 24, z], 1.6, 0.4, s.color, 0.55, 0);
        decal(s.x, s.y, 44, 52, s.color, 0.8, 0.1, 30);
    }
}

// ─── Peluru musuh & tanda bahaya ─────────────────────────────
function drawEnemyShots() {
    for (const p of enemyProjectiles) {
        const x = toX(p.x), z = toZ(p.y), h = groundH(p.x, p.y) + 0.95, r = p.radius / U * 1.25, bx = x - Math.cos(p.angle) * 1.3, bz = z - Math.sin(p.angle) * 1.3;
        if (p.visual === 'boulder') put('ico', x, h, z, r * 1.4, r * 1.4, r * 1.4, '#8a6a48', p.spin, p.spin);
        else if (p.visual === 'spark') put('oct*', x, h, z, r * 0.8, r * 1.4, r * 0.8, '#f0e2ff', p.spin * 2);
        else put('ico*', x, h, z, r, r, r, p.visual === 'water_jet' ? '#bfe6ff' : '#f0c8ff', p.spin);
        glow(x, h, z, r * 6, p.color, 0.75); ribbon([x, h, z, bx, h, bz], r * 1.9, 0, p.color, 0.7, 0);
        decalDisc(p.x, p.y, p.radius * 1.4, '#ff2a1a', 0.4, 0, 12);
    }
    for (const h of enemyHazards) {
        const x = toX(h.x), z = toZ(h.y), g = groundH(h.x, h.y);
        if (h.delay > 0) {
            const k = 1 - h.delay / h.maxDelay;
            decal(h.x, h.y, h.radius * 0.93, h.radius, '#ff3b22', 0.95, 0.95, 30); decal(h.x, h.y, h.radius, h.radius + 3.5, '#ffe9b0', 0.95, 0.95, 30); decalDisc(h.x, h.y, h.radius * k, '#ff5a36', 0.25, 0.6, 26);
        } else {
            const k = h.duration / h.maxDuration, R = h.radius / U;
            decalDisc(h.x, h.y, h.radius, h.color, 0.6 * k, 0.15 * k, 26);
            if (h.type === 'earth_spike') for (let i = 0; i < 6; i++) { const a = i * 1.05; put('cone', x + Math.cos(a) * R * 0.55, g + 0.8 * k, z + Math.sin(a) * R * 0.55, 0.3, 2.3 * k, 0.3, '#a9763d', a, Math.sin(a) * 0.3, -Math.cos(a) * 0.3); }
            else if (h.type === 'water_geyser') { put('tube~', x, g + 2 * k, z, R * 0.8, 4.4 * k, R * 0.8, '#bfe6ff', GFX.t * 4); glow(x, g + 2, z, 5, '#4fb0ff', k * 0.6); }
            else { ribbon([x + 1.5, g + 16, z, x + rng(-0.6, 0.6), g + 9, z + rng(-0.6, 0.6), x + rng(-0.4, 0.4), g + 4, z, x, g, z], 0.9, 0.6, '#c9a2ff', k, k); glow(x, g + 0.6, z, 6, '#a56bff', k); }
        }
    }
}

// ─── Mantra ──────────────────────────────────────────────────
function flightH(s) { // Tinggi terbang halus di atas tanah berundak
    const g = groundH(s.x, s.y) + 1.0;
    s.h3 = s.h3 === undefined ? (dist(s, player) < 70 ? player.z + 1.15 : g) : lerp(s.h3, g, 0.16);
    return s.h3;
}
function trailRibbon(s, h, w, color, a = 0.8) {
    const tr = s.trail;
    if (!tr || tr.length < 2) return;
    const pts = [toX(s.x), h, toZ(s.y)];
    for (let i = tr.length - 1; i >= 0; i--) pts.push(toX(tr[i].x), lerp(h, groundH(tr[i].x, tr[i].y) + 1.0, 0.5), toZ(tr[i].y));
    ribbon(pts, w, 0, color, a, 0);
}

function drawSpells() {
    const t = GFX.t;
    for (const p of puddles) {
        const k = Math.min(1, p.duration / p.maxDuration * 3), x = toX(p.x), z = toZ(p.y), g = groundH(p.x, p.y);
        if (p.type === 'lava') {
            decalDisc(p.x, p.y, p.radius, '#ffb52e', 0.95 * k, 0.9 * k, 18); decal(p.x, p.y, p.radius * 0.55, p.radius, '#e2391b', 0.15 * k, 0.95 * k, 18);
            glow(x, g + 0.3, z, p.radius / U * 3.2, '#ff6a2d', 0.28 * k);
            if (Math.random() < 0.05) spawnFire(p.x + rng(-p.radius, p.radius) * 0.6, p.y + rng(-p.radius, p.radius) * 0.6, 1);
        } else if (p.type === 'air' || p.type === 'kilat') {
            const kl = p.type === 'kilat', q = (t * 0.7) % 1;
            decalDisc(p.x, p.y, p.radius, kl ? '#8a5be0' : '#3d9be0', 0.6 * k, 0.35 * k, 20); decal(p.x, p.y, p.radius * q * 0.92, p.radius * q, '#ffffff', 0, (1 - q) * 0.6 * k, 20);
            glow(x, g + 0.3, z, p.radius / U * 2.8, kl ? '#a56bff' : '#4fb0ff', 0.22 * k);
            if (kl && Math.random() < 0.06) { const a = rng(0, 6.28); lightningFlashes.push({ x1: p.x, y1: p.y, x2: p.x + Math.cos(a) * p.radius, y2: p.y + Math.sin(a) * p.radius, color: '#c9a2ff', life: 0.1, maxLife: 0.1 }); }
        } else {
            decalDisc(p.x, p.y, p.radius, '#5a3a20', 0.92 * k, 0.75 * k, 28);
            for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i * 0.5) % 1; decal(p.x, p.y, p.radius * q * 0.94, p.radius * q, '#a67c4e', 0, (1 - q) * 0.6 * k, 28); }
        }
    }

    for (const s of spells) {
        const x = s.x !== undefined ? toX(s.x) : 0, z = s.y !== undefined ? toZ(s.y) : 0, a = s.animTime || 0;
        switch (s.kind) {
        case 'projectile': drawProjectile(s, x, z, a); break;
        case 'helix': { const h = flightH(s) + Math.cos(s.helixPhase) * 0.45; put('ico*', x, h, z, 0.24, 0.24, 0.24, '#fff', a * 9); glow(x, h, z, 2.1, s.color, 0.95); trailRibbon(s, h, 0.5, s.color); break; }
        case 'cyclone': { const h = flightH(s); for (let i = 0; i < 4; i++) { const r = 0.45 + i * 0.27; put('ring*', x, h - 0.7 + i * 0.5, z, r, r, r * 0.6, i % 2 ? '#e6d4ff' : '#a9d4ff', t * 9, 1.57 + Math.sin(t * 8 + i) * 0.15); } glow(x, h, z, 3.2, s.glow, 0.5); trailRibbon(s, h, 1.0, s.color, 0.5); break; }
        case 'homing_shard': { const h = flightH(s); put('oct*', x, h, z, 0.42, 0.15, 0.15, '#efe2ff', -s.angle); put('box', x, h, z, 0.1, 0.06, 0.75, '#4a3f66', -s.angle); glow(x, h, z, 1.7, '#a56bff', 0.8); trailRibbon(s, h, 0.4, '#a56bff'); break; }
        case 'tsunami_wall': {
            const w = s.width / U, g = groundH(s.x, s.y), up = Math.min(1, (1.8 - s.life) * 6) * Math.min(1, s.life * 4), c = Math.cos(s.angle), n = Math.sin(s.angle);
            for (let i = -3; i <= 3; i++) {
                const o = i / 3 * w * 0.5, bx = x - n * o - c * Math.abs(i) * 0.16, bz = z + c * o - n * Math.abs(i) * 0.16, hh = (2.7 - Math.abs(i) * 0.24 + Math.sin(t * 9 + i) * 0.18) * up;
                put('box', bx, g + hh * 0.42, bz, 0.65, hh, w / 6.4, i % 2 ? '#2f8fe0' : '#3fa4f0', -s.angle, 0, -0.22);
                put('ico', bx + c * 0.55, g + hh * 0.98, bz + n * 0.55, 0.5, 0.4, w / 11, '#f2fbff', t * 2 + i);
            }
            glow(x, g + 1.5, z, 6, '#3f9fff', 0.35);
            if (Math.random() < 0.7) spawnParticle(s.x + rng(-60, 60), s.y + rng(-60, 60), c * 120, n * 120, '#dff3ff', 0.4, 6);
            break; }
        case 'steam_cone': { const px = toX(player.x), pz = toZ(player.y), an = player.angle; for (let i = 1; i < 6; i++) { const q = (i / 6 + t * 2.2) % 1, d = 0.8 + q * 3.7, sp = Math.sin(i * 2.4 + t * 5) * 0.4 * q; put('ball~', px + Math.cos(an + sp) * d, player.z + 1.1 + q * 0.35, pz + Math.sin(an + sp) * d, 0.35 + q * 0.85, 0.35 + q * 0.75, 0.35 + q * 0.85, '#ffe3cf'); } glow(px + Math.cos(an) * 2.2, player.z + 1.1, pz + Math.sin(an) * 2.2, 4.5, '#ff9a5a', 0.16); break; }
        case 'steam_geysers': for (let i = 0; i < s.triggeredIndex; i++) {
            const gx = s.startX + Math.cos(s.angle) * s.spacing * (i + 1), gy = s.startY + Math.sin(s.angle) * s.spacing * (i + 1), age = (s.triggeredIndex - 1 - i) * 0.11 + s.timer, k = Math.max(0, 1 - age / 0.5), g = groundH(gx, gy);
            if (k > 0) { put('tube~', toX(gx), g + 2 * k, toZ(gy), 1.2, 4.6 * k, 1.2, '#e8f7ff', t * 5); decalDisc(gx, gy, 50, '#8fd3ff', 0.6 * k, 0, 22); glow(toX(gx), g + 1.6, toZ(gy), 5, '#7cc4ff', k * 0.6); }
        } break;
        case 'death_ray': {
            const k = s.duration / s.maxDuration, y0 = player.z + 1.2, x0 = toX(s.startX), z0 = toZ(s.startY), x1 = toX(s.endX), z1 = toZ(s.endY), pts = [];
            for (let i = 0; i <= 12; i++) { const q = i / 12; pts.push(lerp(x0, x1, q), lerp(y0, groundH(lerp(s.startX, s.endX, q), lerp(s.startY, s.endY, q)) + 1.1, Math.min(1, q * 3)), lerp(z0, z1, q)); }
            ribbon(pts, 2.2 * k, 1.6 * k, s.glow, k * 0.75, k * 0.5); ribbon(pts, 1.1 * k, 0.9 * k, s.color, k, k); ribbon(pts, 0.4 * k, 0.4 * k, '#ffffff', 1, 1); glow(x0, y0, z0, 6 * k, s.color, 0.9);
            break; }
        case 'sky_meteor': {
            const k = s.progress, g = groundH(s.targetX, s.targetY), tx = toX(s.targetX), tz = toZ(s.targetY), r = s.aoe;
            decal(s.targetX, s.targetY, r * 0.94, r, '#ff3b22', 0.95, 0.95, 40); decalDisc(s.targetX, s.targetY, r * k, '#ff7a2d', 0.15, 0.6, 36);
            const h = g + (1 - k) * 26, mx = tx - (1 - k) * 11, mz = tz - (1 - k) * 5; put('ico', mx, h, mz, 1.5, 1.4, 1.5, '#6b2a1a', t * 7, t * 5); put('ico*', mx + 0.12, h - 0.15, mz, 1.25, 1.2, 1.3, '#ff7a2d', t * 7 + 1, t * 5);
            glow(mx, h, mz, 10, '#ff6a2d', 0.9); ribbon([mx, h, mz, mx - 4.4, h + 10.4, mz - 2], 2.8, 0, '#ff8a3d', 0.9, 0); ribbon([mx, h, mz, mx - 2.6, h + 6, mz - 1.2], 1.2, 0, '#fff0b0', 0.9, 0);
            break; }
        case 'volcanic_fissure': { const g = groundH(s.x, s.y); decalDisc(s.x, s.y, s.aoe * s.progress, '#ff5a1f', 0.8, 0.3, 32); decal(s.x, s.y, s.aoe * 0.95, s.aoe, '#ffb02e', 0.9, 0.9, 36); put('cone', x, g + 0.5 * s.progress, z, 1.5, 1.5 * s.progress, 1.5, '#4a2a1c'); glow(x, g + 1, z, 7 * s.progress, '#ff6a2d', 0.9); break; }
        case 'solar_supernova': {
            const k = s.duration / s.maxDuration, R = s.radius / U, g = groundH(s.x, s.y) + 1;
            put('ball~', x, g, z, R, R * 0.7, R, '#ffcf4a'); glow(x, g, z, R * 4.2, '#ffb02e', k * 0.9); decal(s.x, s.y, s.radius * 0.72, s.radius, '#ffd84a', 0, k, 40);
            for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283 + t; put('cone*', x + Math.cos(an) * R, g, z + Math.sin(an) * R, 0.24, 1.5 * k, 0.24, i % 2 ? '#ff6a2d' : '#ffe27a', -an, 0, -1.57); }
            break; }
        case 'fire_tornado': {
            const g = groundH(s.x, s.y), R = s.radius / U, k = Math.min(1, s.life * 3);
            for (let i = 0; i < 9; i++) { const q = i / 8, r = (0.35 + q * 0.95) * R * 0.62 * k; put('ring*', x + Math.sin(t * 5 + i * 0.7) * 0.22 * q, g + 0.2 + q * 4.6, z + Math.cos(t * 5 + i * 0.7) * 0.22 * q, r, r, 1.5, ['#ffd84a', '#ff8a2d', '#e2391b'][i % 3], t * 9 + i, 1.57 + Math.sin(t * 7 + i) * 0.12); }
            put('tube~', x, g + 2.4 * k, z, R * 0.85 * k, 4.8 * k, R * 0.85 * k, '#ff6a2d', t * 6); glow(x, g + 1.5, z, 8, '#ff6a2d', 0.6); decalDisc(s.x, s.y, s.radius, '#ff7a2d', 0.7 * k, 0, 28);
            if (Math.random() < 0.8) spawnFire(s.x + rng(-40, 40), s.y + rng(-40, 40), 1);
            break; }
        case 'storm_cloud': { const g = groundH(s.x, s.y) + 5.6, R = s.radius / U; for (let i = 0; i < 6; i++) { const an = i * 1.05 + t * 0.3; put('ico', x + Math.cos(an) * R * 0.6, g + Math.sin(t + i) * 0.12, z + Math.sin(an) * R * 0.6, R * 0.55, 0.62, R * 0.5, i % 2 ? '#4a4f78' : '#5d6494', i); } put('ico', x, g + 0.35, z, R * 0.75, 0.8, R * 0.75, '#6d75a8', t * 0.2); decal(s.x, s.y, s.radius * 0.95, s.radius, '#8fb8ff', 0.6, 0.6, 32); decalDisc(s.x, s.y, s.radius, '#10142e', 0.35, 0.05, 28); glow(x, g, z, 6, '#7f8cff', 0.25); break; }
        case 'fissure_crack': {
            const L = s.length * Math.min(1, s.progress * 1.5), k = 1 - s.progress * 0.6, c = Math.cos(s.angle), n = Math.sin(s.angle); decalLine(s.startX, s.startY, s.startX + c * L, s.startY + n * L, 46, '#1a0d06', 0.9 * k, 0.9 * k); decalLine(s.startX, s.startY, s.startX + c * L, s.startY + n * L, 14, '#ffb02e', 0.9 * k, 0.9 * k);
            for (let d = 26; d < L; d += 30) { const sd = Math.floor(d / 30) % 2 ? 1 : -1, px = s.startX + c * d - n * sd * 20, py = s.startY + n * d + c * sd * 20, hh = (1.2 + Math.sin(d) * 0.5) * k; put('cone', toX(px), groundH(px, py) + hh * 0.35, toZ(py), 0.42, hh * 1.5, 0.42, '#9b6b3a', d, sd * c * 0.4, sd * n * 0.4); }
            break; }
        case 'rocket_fist': {
            const h = flightH(s) + 0.3, c = Math.cos(s.angle), n = Math.sin(s.angle), yw = -s.angle; put('box', x, h, z, 1.15, 1.0, 1.05, '#7d8790', yw); for (let i = -1.5; i <= 1.5; i++) put('box', x + c * 0.62 - n * i * 0.26, h + 0.12, z + n * 0.62 + c * i * 0.26, 0.4, 0.5, 0.22, '#98a2aa', yw); put('box', x - c * 0.75, h, z - n * 0.75, 0.42, 0.75, 0.75, '#b8301f', yw); put('box', x - c * 1.0, h, z - n * 1.0, 0.14, 0.85, 0.85, '#f0b02c', yw);
            glow(x - c * 1.4, h, z - n * 1.4, 4, '#ffb02e', 0.95); trailRibbon(s, h, 1.4, '#ff9d3d', 0.9); break; }
        case 'orbiting_shield': { const h = player.z + 1.0 + Math.sin(t * 4 + s.orbitIndex) * 0.15; put('ico*', x, h, z, 0.34, 0.34, 0.34, '#f4eaff', t * 5); put('ring*', x, h, z, 0.52, 0.52, 0.5, s.glow, t * 6, t * 4); glow(x, h, z, 3, s.glow, 0.8); if (Math.random() < 0.15) lightningFlashes.push({ x1: player.x, y1: player.y, x2: s.x, y2: s.y, color: s.glow, life: 0.08, maxLife: 0.12 }); break; }
        case 'electric_pylon': {
            const g = groundH(s.x, s.y), k = Math.min(1, (4.2 - s.duration) * 6, s.duration * 4), q = 1 - clamp(s.pulseTimer / 0.7, 0, 1); put('cyl', x, g + 1.2 * k, z, 0.36, 2.6 * k, 0.36, '#5b5248', 0.4); put('cyl', x, g + 1.7 * k, z, 0.4, 0.2, 0.4, '#b8301f'); put('cyl', x, g + 0.8 * k, z, 0.4, 0.2, 0.4, '#f0b02c'); put('oct*', x, g + 3.1 * k, z, 0.36, 0.55, 0.36, '#e2cfff', t * 3);
            glow(x, g + 3.1, z, 2.6 + q * 2.2, '#a56bff', 0.8); decal(s.x, s.y, s.pulseRadius * (1 - (1 - q) ** 2) * 0.9, s.pulseRadius * (1 - (1 - q) ** 2), '#c9a2ff', 0, (1 - q) * 0.9, 40); decal(s.x, s.y, s.pulseRadius * 0.98, s.pulseRadius, '#c9a2ff', 0.4, 0.4, 40);
            break; }
        case 'sonic_shockwave': case 'area': {
            const k = clamp(s.duration / s.maxDuration, 0, 1), R = s.radius, c = s.glow || s.color; if (R < 2) break;
            const wide = s.visual === 'expanding_tsunami_rings';
            decal(s.x, s.y, R * (wide ? 0.72 : 0.8), R, s.color, 0, k * 0.95, 44); decal(s.x, s.y, R, R + 7, '#ffffff', k * 0.9, 0, 44);
            const n = Math.min(26, Math.ceil(R / 9)), g = groundH(s.x, s.y); for (let i = 0; i < n; i++) { const an = i / n * 6.283 + (s.visual === 'sonic_shockwave' ? t * 5 : 0), px = s.x + Math.cos(an) * R, py = s.y + Math.sin(an) * R, hh = (wide ? 1.7 : 0.75) * k; put(wide ? 'cone' : 'cone*', toX(px), groundH(px, py) + hh * 0.4, toZ(py), wide ? 0.5 : 0.17, hh, wide ? 0.5 : 0.17, i % 3 ? c : '#ffffff', -an, 0, -0.35); }
            glow(x, g + 0.8, z, R / U * 3, s.color, k * 0.4);
            break; }
        case 'hydro_geyser': { const k = Math.sin(clamp(1 - s.duration / s.maxDuration, 0, 1) * Math.PI), g = groundH(s.x, s.y), R = Math.max(0.3, s.radius / U); put('tube~', x, g + 3.2 * k, z, R, 6.6 * k, R, '#cdeeff', t * 6); put('tube~', x, g + 2.6 * k, z, R * 0.6, 5.4 * k, R * 0.6, '#ffffff', -t * 6); decalDisc(s.x, s.y, s.radius * 1.15, '#4fb0ff', 0.7 * k, 0.1, 32); glow(x, g + 2, z, 8, '#4fb0ff', k * 0.7); if (s.duration > s.maxDuration - 0.12) { const pts = [toX(player.x), player.z + 1.1, toZ(player.y), x, g + 1, z]; ribbon(pts, 0.8, 1.2, '#7cc4ff', 0.9, 0.9); } break; }
        }
    }
}

function drawProjectile(s, x, z, a) {
    const h = flightH(s), r = s.radius / U, y = -s.angle, big = r * 1.5;
    switch (s.visual) {
    case 'aqua_jets': put('ico*', x, h, z, big * 1.7, big * 0.75, big * 0.75, '#c9ecff', y); glow(x, h, z, 1.8, '#2f9bff', 0.75); trailRibbon(s, h, 0.62, '#4fb0ff'); break;
    case 'stone_lance': put('cone', x, h, z, 0.27, 1.7, 0.27, '#b98a4d', y, a * 14, -1.57); put('cyl', x - Math.cos(s.angle) * 0.55, h, z - Math.sin(s.angle) * 0.55, 0.3, 0.16, 0.3, '#b8301f', y, 0, -1.57); glow(x, h, z, 1.7, '#ffc46a', 0.35); trailRibbon(s, h, 0.4, '#d9a25a', 0.5); break;
    case 'stone_shard': put('oct', x, h, z, 0.26, 0.15, 0.15, s.burn ? '#ff7a2d' : '#b98a4d', y + a * 9, a * 7); trailRibbon(s, h, 0.2, s.color, 0.5); break;
    case 'ricochet_spark': put('oct*', x, h, z, 0.42, 0.16, 0.16, '#ffffff', y); glow(x, h, z, 1.8, '#a56bff', 0.95); trailRibbon(s, h + Math.sin(a * 60) * 0.12, 0.36, '#c9a2ff', 0.95); break;
    case 'rolling_boulder': case 'molten_juggernaut': { const m = s.visual !== 'rolling_boulder', R = r * 1.35; s.h3 = groundH(s.x, s.y) + R * 0.85; put('ico', x, s.h3, z, R, R, R, m ? '#4a2318' : '#9a8f80', y, 0, -a * 7); put('ico', x, s.h3, z, R * 0.98, R * 0.98, R * 0.98, m ? '#ff6a2d' : '#7d7265', y, 0.8, -a * 7); if (m) { glow(x, s.h3, z, 4.6, '#ff6a2d', 0.75); if (Math.random() < 0.5) spawnFire(s.x, s.y, 1); } else if (Math.random() < 0.35) spawnParticle(s.x, s.y, rng(-40, 40), rng(-40, 40), '#c9b08a', 0.4, 6); break; }
    case 'magma_dripper': s.h3 = s.trapType ? h : groundH(s.x, s.y) + r; put('ico', x, s.h3, z, big * 0.95, big * 0.95, big * 0.95, '#5a2415', y, 0, -a * 8); put('ico*', x, s.h3, z, big * 0.86, big * 0.86, big * 0.86, '#ff8a2d', y + 1, 0, -a * 8); glow(x, s.h3, z, 2.9, '#ff5a1f', 0.8); trailRibbon(s, s.h3, 0.8, '#ff6a2d', 0.6); break;
    case 'lava_mortar': { const k = s.life, hh = h + Math.max(0, Math.sin(Math.min(1, k / 0.8) * Math.PI)) * 1.6; put('ico*', x, hh, z, 0.4, 0.4, 0.4, '#ff8a2d', a * 9, a * 6); glow(x, hh, z, 2.7, '#ff5a1f', 0.85); trailRibbon(s, hh, 0.6, '#ff6a2d', 0.7); break; }
    case 'quicksand_trap': case 'rock_avalanche': { const R = s.visual === 'rock_avalanche' ? 0.72 : 0.5; put('ico', x, h - 0.2, z, R, R * 0.85, R, '#6d4a2c', y, 0, -a * 7); put('ico', x + 0.2, h + 0.12, z, R * 0.5, R * 0.5, R * 0.5, '#8a6238', a * 5); trailRibbon(s, h - 0.2, 0.7, '#7a5633', 0.35); break; }
    case 'electric_tether': put('cone*', x, h, z, 0.15, 1.3, 0.15, '#d5fbff', y, 0, -1.57); glow(x, h, z, 2.1, '#2fd8e0', 0.85); trailRibbon(s, h, 0.5, '#8f7bff', 0.9); break;
    case 'plasma_shotgun': put('oct*', x, h, z, 0.5, 0.14, 0.14, '#ffe2f4', y); glow(x, h, z, 1.8, '#ff4f8a', 0.85); trailRibbon(s, h, 0.4, '#d07bff', 0.95); break;
    case 'cluster_bomb': case 'flame_burst': { const R = s.isCluster ? 0.55 : 0.3; put('ico', x, h, z, R, R, R, '#5a1d12', a * 6, a * 5); put('ico*', x, h, z, R * 0.92, R * 0.92, R * 0.92, '#ff6a2d', a * 6 + 0.7, a * 5); put('ring*', x, h, z, R * 1.35, R * 1.35, R, '#ffd84a', a * 7, a * 4); glow(x, h, z, R * 6, '#ff6a2d', 0.85); trailRibbon(s, h, R * 1.3, '#ff8a2d'); break; }
    default: put('ico*', x, h, z, big * 0.62, big * 0.62, big * 0.62, '#fff0b8', a * 9, a * 7); put('ico', x, h, z, big * 0.72, big * 0.72, big * 0.72, '#ff5a1f', -a * 7, a * 5); glow(x, h, z, big * 5, '#ff7a2d', 0.95); trailRibbon(s, h, big * 1.6, '#ff8a2d', 0.95); trailRibbon(s, h, big * 0.7, '#ffe9a0', 0.8);
    }
}

// Penanda titik jatuh untuk racikan yang menyasar kursor
const GROUND_TARGET = { sky_meteor: 100, volcanic_mortar: 90, electric_pylon: 115, storm_cloud: 85, hydro_geyser: 85 };
function drawAim() {
    const q = player.queue, key = getSpellKey(q);
    if (!q.length || !key) return;
    const sp = RECIPES[key], m = player.spellMods[key], r = GROUND_TARGET[sp.mode], cd = spellCooldowns.get(key) > 0, c = cd ? '#8a8078' : sp.glow;
    if (r) { const R = r * player.aoeMult * (1 + (m ? m.aoe : 0)); decal(mouse.x, mouse.y, R * 0.96, R, c, 0.8, 0.8, 40); decalDisc(mouse.x, mouse.y, R, c, 0.05, 0.2, 32); }
    else decal(mouse.x, mouse.y, 11, 15, c, 0.9, 0.9, 16);
}

// Bayangan Ukir: siluet penyihir yang ditinggalkan dash
function drawShadowSelf() {
    if (!bayangan) return;
    const b = bayangan, x = toX(b.x), z = toZ(b.y), k = Math.min(1, b.t), y = b.z;
    put('cone', x, y + 0.75, z, 0.5 * k, 1.5, 0.5 * k, '#8f7bb8'); put('ico', x, y + 1.6, z, 0.38 * k, 0.4, 0.38 * k, '#b9a3e6');
    glow(x, y + 1, z, 3.2, '#a56bff', 0.45 * k); decal(b.x, b.y, 20, 25, '#c9a2ff', 0.8 * k, 0.2, 20);
}

// Suasana: daun gugur, serpih padi, dan debu cahaya sesuai wilayah
const drift = [];
function drawAmbient(dt) {
    const start = gameState === 'start', R = start ? [0, 0, 0] : GFX.reg, cx = start ? 0 : camS.x, cz = start ? 0 : camS.z, t = GFX.t, n = [16, 34, 60][GFX.level];
    while (drift.length < n) drift.push({ x: rng(-22, 22), y: rng(0, 11), z: rng(-22, 22), a: rng(0, 6), s: rng(0.05, 0.1), v: rng(0.5, 1.2), k: Math.random() });
    for (const d of drift) {
        d.y -= d.v * dt; d.x += Math.sin(t * 0.8 + d.a) * dt * 0.9 + dt * 0.5; d.z += Math.cos(t * 0.6 + d.a) * dt * 0.6;
        if (d.y < 0) { d.y = rng(7, 11); d.x = rng(-22, 22); d.z = rng(-22, 22); }
        const x = cx + ((d.x - cx + 22 * 99) % 44) - 22 , z = cz + ((d.z - cz + 22 * 99) % 44) - 22;
        const c = R[2] > 0.5 ? '#eef4fa' : R[0] > 0.5 ? (d.k < 0.5 ? '#f2dc7a' : '#c8e884') : R[1] > 0.5 ? (d.k < 0.5 ? '#ff9a4a' : '#ffd27a') : d.k < 0.4 ? '#f0913a' : '#a9d860';
        put('chip', x, groundH(x * U + WORLD_W / 2, z * U + WORLD_H / 2) + d.y, z, d.s, d.s * 0.35, d.s, c, t * d.v * 2 + d.a, t * d.v + d.a);
    }
}

// Percikan saat berlari di air sawah
function waterSteps() {
    const p = player;
    if (p.inWater && p.isMoving && Math.random() < 0.35) { spawnParticle(p.x + rng(-8, 8), p.y + rng(-8, 8), rng(-50, 50), rng(-50, 50), '#dff3ff', 0.35, 4); if (Math.random() < 0.3) ringFx(p.x, p.y, 34, '#cfeaff', 0.45); }
}

// Gerbang ke peta berikutnya: dua tiang ukir, atap melengkung, dan tirai cahaya
function drawGate() {
    const g = wave.gate;
    if (!g || gameState === 'start') return;
    const x = toX(g.x), z = toZ(g.y), k = smooth(g.born), h = groundH(g.x, g.y), t = GFX.t, yaw = 0, c = g.to.color;
    for (const s of [-1, 1]) { put('box', x + s * 1.5, h + 1.7 * k, z, 0.42, 3.6 * k, 0.42, '#3a1d12', yaw); put('box', x + s * 1.5, h + 1.0 * k, z, 0.5, 0.3, 0.5, '#b8301f', yaw); put('box', x + s * 1.5, h + 2.4 * k, z, 0.5, 0.3, 0.5, '#f0b02c', yaw); put('cone', x + s * 2.35, h + 4.35 * k, z, 0.4, 1.7, 0.4, '#b8301f', 0, 0, s * -0.95); }
    put('box', x, h + 3.6 * k, z, 4.2, 0.34, 0.6, '#b8301f'); put('box', x, h + 3.88 * k, z, 4.6, 0.16, 0.72, '#f0b02c');
    for (let i = 0; i < 4; i++) { const q = (t * 0.6 + i * 0.25) % 1; put('ring*', x, h + 1.75 * k, z, 1.25 * q * k, 1.6 * q * k, 0.3, i % 2 ? '#ffffff' : c, 0, 0, t * (i % 2 ? 1 : -1)); }
    put('ball~', x, h + 1.75 * k, z, 1.2 * k, 1.6 * k, 0.18, c);
    glow(x, h + 1.8, z, 7 * k, c, 0.55); decal(g.x, g.y, 78, 85, c, 0.8 * k, 0.8 * k, 34);
    ribbon([x, h + 4, z, x, h + 22, z], 1.2, 0.3, c, 0.4 * k, 0);
}
