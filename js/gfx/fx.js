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
        const x = toX(g.x), z = toZ(g.y), h = floorH(g.x, g.y, 99) + 0.42 + Math.sin(g.t * 3.4) * 0.09 + Math.sin(g.pop * Math.PI) * 1.1;
        put('oct', x, h, z, s, s * 1.55, s, c, g.t * 2.4); glow(x, h, z, s * 5.5, c, 0.4);
    }
    for (const o of healOrbs) {
        if (o.life < 5 && Math.floor(t * 8) % 2) continue;
        const x = toX(o.x), z = toZ(o.y), h = floorH(o.x, o.y, 99) + 0.6 + Math.sin(o.t * 3) * 0.1;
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
        const K = MAGIC[s.kind];
        if (K) { K.draw(s, x, z, t); continue; }
        switch (s.kind) {
        case 'projectile': drawProjectile(s, x, z, a); break;
        case 'homing_shard': { const h = flightH(s); if (s.plasma) { put('oct*', x, h, z, 0.55, 0.13, 0.13, '#ffe2f4', -s.angle); glow(x, h, z, 2, '#ff4f8a', 0.85); trailRibbon(s, h, 0.42, '#d07bff', 0.95); break; } put('oct*', x, h, z, 0.42, 0.15, 0.15, '#efe2ff', -s.angle); put('box', x, h, z, 0.1, 0.06, 0.75, '#4a3f66', -s.angle); glow(x, h, z, 1.7, '#a56bff', 0.8); trailRibbon(s, h, 0.4, '#a56bff'); break; }
        case 'death_ray': {
            const k = s.duration / s.maxDuration, y0 = player.z + 1.2, x0 = toX(s.startX), z0 = toZ(s.startY), x1 = toX(s.endX), z1 = toZ(s.endY), pts = [];
            for (let i = 0; i <= 12; i++) { const q = i / 12; pts.push(lerp(x0, x1, q), lerp(y0, groundH(lerp(s.startX, s.endX, q), lerp(s.startY, s.endY, q)) + 1.1, Math.min(1, q * 3)), lerp(z0, z1, q)); }
            ribbon(pts, 2.2 * k, 1.6 * k, s.glow, k * 0.75, k * 0.5); ribbon(pts, 1.1 * k, 0.9 * k, s.color, k, k); ribbon(pts, 0.4 * k, 0.4 * k, '#ffffff', 1, 1); glow(x0, y0, z0, 6 * k, s.color, 0.9);
            break; }
        case 'fire_tornado': {
            const g = groundH(s.x, s.y), R = s.radius / U, k = Math.min(1, s.life * 3);
            for (let i = 0; i < 9; i++) { const q = i / 8, r = (0.35 + q * 0.95) * R * 0.62 * k; put('ring*', x + Math.sin(t * 5 + i * 0.7) * 0.22 * q, g + 0.2 + q * 4.6, z + Math.cos(t * 5 + i * 0.7) * 0.22 * q, r, r, 1.5, ['#ffd84a', '#ff8a2d', '#e2391b'][i % 3], t * 9 + i, 1.57 + Math.sin(t * 7 + i) * 0.12); }
            put('tube~', x, g + 2.4 * k, z, R * 0.85 * k, 4.8 * k, R * 0.85 * k, '#ff6a2d', t * 6); glow(x, g + 1.5, z, 8, '#ff6a2d', 0.6); decalDisc(s.x, s.y, s.radius, '#ff7a2d', 0.7 * k, 0, 28);
            if (Math.random() < 0.8) spawnFire(s.x + rng(-40, 40), s.y + rng(-40, 40), 1);
            break; }
        case 'area': {
            const k = clamp(s.duration / s.maxDuration, 0, 1), R = s.radius, c = s.glow || s.color; if (R < 2) break;
            const wide = s.visual === 'expanding_tsunami_rings';
            decal(s.x, s.y, R * (wide ? 0.72 : 0.8), R, s.color, 0, k * 0.95, 44); decal(s.x, s.y, R, R + 7, '#ffffff', k * 0.9, 0, 44);
            const n = Math.min(26, Math.ceil(R / 9)), g = groundH(s.x, s.y); for (let i = 0; i < n; i++) { const an = i / n * 6.283 + (s.visual === 'sonic_shockwave' ? t * 5 : 0), px = s.x + Math.cos(an) * R, py = s.y + Math.sin(an) * R, hh = (wide ? 1.7 : 0.75) * k; put(wide ? 'cone' : 'cone*', toX(px), groundH(px, py) + hh * 0.4, toZ(py), wide ? 0.5 : 0.17, hh, wide ? 0.5 : 0.17, i % 3 ? c : '#ffffff', -an, 0, -0.35); }
            glow(x, g + 0.8, z, R / U * 3, s.color, k * 0.4);
            break; }
        }
    }
}

function drawProjectile(s, x, z, a) {
    const h = flightH(s), r = s.radius / U, y = -s.angle, big = r * 1.5;
    switch (s.visual) {
    case 'stone_shard': put('oct', x, h, z, 0.26, 0.15, 0.15, s.burn ? '#ff7a2d' : '#b98a4d', y + a * 9, a * 7); trailRibbon(s, h, 0.2, s.color, 0.5); break;
    case 'rock_avalanche': { const R = 1.05; s.h3 = groundH(s.x, s.y) + 0.95; put('ico', x, h - 0.2, z, R, R * 0.85, R, '#6d4a2c', y, 0, -a * 7); put('ico', x + 0.2, h + 0.12, z, R * 0.5, R * 0.5, R * 0.5, '#8a6238', a * 5); trailRibbon(s, h - 0.2, 0.7, '#7a5633', 0.35); break; }
    case 'cluster_bomb': case 'flame_burst': { const R = s.isCluster ? 0.55 : 0.3; put('ico', x, h, z, R, R, R, '#5a1d12', a * 6, a * 5); put('ico*', x, h, z, R * 0.92, R * 0.92, R * 0.92, '#ff6a2d', a * 6 + 0.7, a * 5); put('ring*', x, h, z, R * 1.35, R * 1.35, R, '#ffd84a', a * 7, a * 4); glow(x, h, z, R * 6, '#ff6a2d', 0.85); trailRibbon(s, h, R * 1.3, '#ff8a2d'); break; }
    default: put('ico*', x, h, z, big * 0.62, big * 0.62, big * 0.62, '#fff0b8', a * 9, a * 7); put('ico', x, h, z, big * 0.72, big * 0.72, big * 0.72, '#ff5a1f', -a * 7, a * 5); glow(x, h, z, big * 5, '#ff7a2d', 0.95); trailRibbon(s, h, big * 1.6, '#ff8a2d', 0.95); trailRibbon(s, h, big * 0.7, '#ffe9a0', 0.8);
    }
}

// Penanda titik jatuh untuk racikan yang menyasar kursor
const GROUND_TARGET = { fog: 140, swamp: 155, magnet: 240, sunbeam: 84, meteor: 125, geysers: 185, volcano: 130, hammer: 200, kraken: 185, storm_cloud: 135, grove: 215, hands: 150, singularity: 310 };
function drawAim() {
    const q = player.queue, key = getSpellKey(q.slice(0, 3));
    if (!q.length || !key) return;
    const sp = RECIPES[key], m = player.spellMods[key], r = GROUND_TARGET[sp.mode], cd = spellCooldowns.get(key) > 0, c = cd ? '#8a8078' : sp.glow;
    if (r) { const R = r * player.aoeMult * (1 + (m ? m.aoe : 0)), t = reach({ tx: mouse.x, ty: mouse.y }); decal(t.x, t.y, R * 0.96, R, c, 0.8, 0.8, 40); decalDisc(t.x, t.y, R, c, 0.05, 0.2, 32); }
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
