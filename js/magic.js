// ============================================================
//  PASSURA 3D — js/magic.js
//  Mantra. Tiap elemen punya gaya sendiri:
//    Api    : membakar dan meledak
//    Air    : mendorong, membekukan, menyapu
//    Tanah  : mengangkat, menahan, memanggil batu
//    Petir  : seketika, melompat, bergerak cepat
//  CASTS[mode](c)  dijalankan saat merapal
//  MAGIC[kind]     { update(s, dt) -> false bila selesai, draw(s, x, z, t) }
//  c = { sp, key, x, y (ujung tongkat), a (arah), tx, ty (sasaran), dmg, area, child }
// ============================================================

// ─── Alat bersama ────────────────────────────────────────────
// Lempar musuh ke udara. Bos terlalu berat: hanya terhuyung.
function launch(e, t, dmg = 0) {
    if (e.dead) return;
    if (e.isBoss) { applyStun(e, t * 0.5); return; }
    if (e.airT > 0) return;
    e.airT = e.airMax = t; e.airDmg = dmg; e.fuse = 0; e.chargePrep = e.chargeActive = 0;
}
// Seret musuh ke satu titik dengan kecepatan tertentu
function drag(e, x, y, speed, dt) {
    if (e.isBoss) return;
    const d = Math.hypot(x - e.x, y - e.y); if (d < 6) return;
    const k = Math.min(d, speed * dt) / d; (e.fly ? flyMove : footSlide)(e, e.x + (x - e.x) * k, e.y + (y - e.y) * k);
}
const inside = (x, y, r) => enemies.filter(e => !e.dead && Math.hypot(e.x - x, e.y - y) < r + e.radius);
// Pukul semua di dalam lingkaran. o: stun, up (lemparan), push, burn, freeze, once (Set)
function strike(s, x, y, r, dmg, color, o = {}) {
    let n = 0;
    for (const e of inside(x, y, r)) {
        if (o.once) { if (o.once.has(e.id)) continue; o.once.add(e.id); }
        n++;
        hitEnemy(e, dmg, color, s);
        if (e.dead) continue;
        if (o.burn) e.burnTimer = Math.max(e.burnTimer, 3);
        if (o.stun) applyStun(e, o.stun);
        if (o.freeze) { applyStun(e, o.freeze); if (!e.isBoss) e.frozen = o.freeze; }
        if (o.up) launch(e, o.up, dmg * 0.35);
        if (o.push) { const f = o.push * (1 + sf('arus')); pushAway(e, x, y, f); }
        if (o.slow) { e.slowTimer = Math.max(e.slowTimer, 0.7); e.slowFactor = Math.min(e.slowFactor, 1 - o.slow * (e.isBoss ? 0.4 : 1)); }
    }
    return n;
}
const boltAt = (x, y, color = '#c9a2ff', life = 0.22) => { lightningFlashes.push({ x1: x, y1: y, sky: true, x2: x, y2: y, color, life, maxLife: life }); spawnBurst(x, y, '#e9d9ff', 7, 150, 5, 0.35); };
const arc = (a, b, color = '#c9a2ff', life = 0.2) => lightningFlashes.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, color, life, maxLife: life });
const boom = (x, y, r, color, big = false) => { ringFx(x, y, r, color, 0.4); spawnBurst(x, y, color, big ? 34 : 18, big ? 300 : 200, big ? 8 : 6, 0.55); SoundSystem.playExplosion(big); doShake(big ? 7 : 3.5, big ? 0.3 : 0.15); };
const cast1 = (c, o) => { const s = { life: 9, age: 0, damage: c.sp.damage, color: c.sp.color, glow: c.sp.glow, hit: new Set(), spellKey: c.key, child: c.child, ...o }; spells.push(s); return s; };
// Sasaran di tanah, paling jauh sekian px dari penyihir
const reach = (c, max = 640) => { const d = Math.hypot(c.tx - player.x, c.ty - player.y), k = d > max ? max / d : 1; return { x: player.x + (c.tx - player.x) * k, y: player.y + (c.ty - player.y) * k }; };
const seg = (x, y, r, n, t, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + t; f(toX(x + Math.cos(a) * r), toZ(y + Math.sin(a) * r), a, groundH(x + Math.cos(a) * r, y + Math.sin(a) * r), i); } };

const CASTS = {}, MAGIC = {};

// ══ DASAR ════════════════════════════════════════════════════
CASTS.fireball = c => { launchSingleProjectile(c.sp, c.x, c.y, c.a); spawnBurst(c.x, c.y, c.sp.glow, 6, 80, 4, 0.3); };

// 2 · Sabit air: menembus semua musuh, lalu kembali seperti bumerang
CASTS.crescent = c => cast1(c, { kind: 'sabit', x: c.x, y: c.y, angle: c.a, spin: 0, hw: 58 * c.area, back: false, trail: [] });
MAGIC.sabit = {
    update(s, dt) {
        s.age += dt; s.spin += dt * 16;
        if (!s.back) {
            const v = 980 * Math.max(0, 1 - s.age / 0.62);
            s.x += Math.cos(s.angle) * v * dt; s.y += Math.sin(s.angle) * v * dt;
            if (s.age > 0.55 || blocked(s, s.x, s.y)) { s.back = true; s.hit.clear(); }
        } else {
            const d = dist(s, player), v = 500 + (s.age - 0.5) * 900, a = Math.atan2(player.y - s.y, player.x - s.x);
            s.x += Math.cos(a) * v * dt; s.y += Math.sin(a) * v * dt; s.angle = a;
            if (d < 40 || s.age > 2.4) return false;
        }
        for (const e of inside(s.x, s.y, s.hw)) if (!s.hit.has(e.id)) { s.hit.add(e.id); hitEnemy(e, s.damage, s.color, s); if (!s.back) { e.vx += Math.cos(s.angle) * 300 * (e.isBoss ? 0.1 : 1) * (1 + sf('arus')); e.vy += Math.sin(s.angle) * 300 * (e.isBoss ? 0.1 : 1) * (1 + sf('arus')); } }
        if (Math.random() < 0.7) spawnParticle(s.x + rng(-20, 20), s.y + rng(-20, 20), rng(-50, 50), rng(-50, 50), '#cdeeff', 0.35, 5);
    },
    draw(s, x, z) {
        const h = groundH(s.x, s.y) + 1.05, R = s.hw / U;
        for (let i = -6; i <= 6; i++) { const a = s.spin + i * 0.24, w = 1 - Math.abs(i) / 7.5; put('oct*', x + Math.cos(a) * R, h, z + Math.sin(a) * R, 0.16 + w * 0.34, 0.13, 0.42, i % 2 ? '#7cc4ff' : '#eaf8ff', -a); }
        const pts = []; for (let i = -7; i <= 7; i++) { const a = s.spin + i * 0.22; pts.push(x + Math.cos(a) * R * 1.12, h, z + Math.sin(a) * R * 1.12); }
        ribbon(pts, 0.5, 0.05, '#4fb0ff', 0.9, 0.2); glow(x, h, z, R * 3, '#2f9bff', 0.45);
    },
};

// 3 · Barisan taji batu menyembul berurutan dan melempar musuh ke udara
CASTS.spikes = c => cast1(c, { kind: 'taji', x: c.x, y: c.y, angle: c.a, n: 0, r: 46 * c.area, list: [] });
MAGIC.taji = {
    update(s, dt) {
        s.age += dt;
        while (s.n < 7 && s.age > s.n * 0.045) {
            const d = 34 + s.n * 60, x = s.x + Math.cos(s.angle) * d, y = s.y + Math.sin(s.angle) * d; s.n++;
            if (blocked(s, x, y)) { s.n = 99; break; }
            s.list.push({ x, y, t: 0, r: rng(0, 6) });
            strike(s, x, y, s.r, s.damage, s.color, { up: 0.6, once: s.hit });
            spawnBurst(x, y, '#b98a4d', 6, 130, 5, 0.4, 'square');
            if (s.n % 3 === 1) { SoundSystem.playExplosion(false); doShake(2.5, 0.1); }
        }
        for (const q of s.list) q.t += dt;
        return s.n >= 7 && s.age > 0.95 ? false : undefined;
    },
    draw(s) {
        for (const q of s.list) {
            const k = Math.min(1, q.t * 12) * (q.t > 0.45 ? Math.max(0, 1 - (q.t - 0.45) / 0.3) : 1), g = groundH(q.x, q.y), x = toX(q.x), z = toZ(q.y), c = Math.cos(s.angle), n = Math.sin(s.angle);
            put('cone', x, g + 0.95 * k, z, 0.52, 2.5 * k, 0.52, '#a9793f', q.r, -n * 0.25, -c * 0.25 * -1);
            put('cone', x - n * 0.5, g + 0.6 * k, z + c * 0.5, 0.34, 1.6 * k, 0.34, '#8a5f2f', q.r, 0.35 * c, 0.35 * n); put('cone', x + n * 0.5, g + 0.6 * k, z - c * 0.5, 0.34, 1.6 * k, 0.34, '#c39454', q.r, -0.35 * c, -0.35 * n);
            decal(q.x, q.y, s.r * 0.6, s.r, '#ffc46a', 0.5 * k, 0, 16);
        }
    },
};

// 4 · Kilat seketika ke sasaran, lalu melompat ke musuh lain tanpa melemah
CASTS.arc_bolt = c => {
    const range = 760, from = { x: c.x, y: c.y };
    let e = aim.enemy && !aim.enemy.dead && !originAt ? aim.enemy : null;
    if (!e) { let bd = 190; for (const o of enemies) { if (o.dead || dist(o, player) > range) continue; const d = distToSegment(o, from, { x: c.tx, y: c.ty }) * 1.6 + Math.hypot(o.x - c.tx, o.y - c.ty) * 0.25; if (d < bd) { bd = d; e = o; } } }
    SoundSystem.playLightning(); doShake(2.5, 0.09);
    if (!e) { const q = reach(c, 420); arc(from, q, '#c9a2ff', 0.18); spawnBurst(q.x, q.y, '#c9a2ff', 8, 140, 4, 0.3); return; }
    const own = (player.sisip[c.key] || []).find(q => q.id === 'pantul'), seen = new Set(), src = { spellKey: c.key, child: c.child, mult: castMult };
    let a = from, jumps = 4 + player.bonusChain + (player.sifat.rantai || 0) + (own ? Math.round(own.v) : 0);
    for (let i = 0; e && i <= jumps; i++) {
        seen.add(e.id); const p0 = { x: a.x, y: a.y }, tgt = e;
        arc(p0, { x: tgt.x, y: tgt.y }, i ? '#a56bff' : '#e2cfff', 0.2 + i * 0.03); arc(p0, { x: tgt.x, y: tgt.y }, '#ffffff', 0.12);
        spawnBurst(tgt.x, tgt.y, '#d9bcff', 6, 140, 4, 0.3);
        hitEnemy(tgt, c.dmg, c.sp.color, src); applyStun(tgt, 0.15);
        a = { x: tgt.x, y: tgt.y }; e = null; let bd = 230;
        for (const o of enemies) { if (o.dead || seen.has(o.id)) continue; const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; e = o; } }
    }
};

// ══ DUA ELEMEN ═══════════════════════════════════════════════
CASTS.cluster_bomb = c => { const p = launchSingleProjectile(c.sp, c.x, c.y, c.a); p.isCluster = true; p.clusterCount = 5; p.aoe = c.sp.aoe; p.burn = true; };

// 12 · Kabut mendidih: musuh di dalamnya basah sekaligus terbakar
CASTS.fog = c => { const q = reach(c); boom(q.x, q.y, 120, '#ffe3cf'); cast1(c, { kind: 'kabut', ...q, radius: 140, life: 4.2, tick: 0 }); };
MAGIC.kabut = {
    update(s, dt) {
        if ((s.life -= dt) <= 0) return false;
        s.age += dt;
        if ((s.tick -= dt) <= 0) { s.tick = 0.35; strike(s, s.x, s.y, s.radius, s.damage, '#ffe3cf', { burn: true, slow: 0.45 }); }
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), R = s.radius / U, k = Math.min(1, s.age * 4, s.life * 2);
        for (let i = 0; i < 11; i++) { const a = i * 2.4 + t * 0.35, q = (0.25 + (i % 4) * 0.24) * R, b = 0.9 + Math.sin(t * 1.6 + i) * 0.2; put('ball~', x + Math.cos(a) * q, g + 0.8 + (i % 3) * 0.55 + Math.sin(t + i) * 0.2, z + Math.sin(a) * q, R * 0.42 * b * k, R * 0.3 * b * k, R * 0.42 * b * k, i % 3 ? '#fff1e6' : '#ffc9a0'); }
        decalDisc(s.x, s.y, s.radius, '#ff9a5a', 0.45 * k, 0.1, 30); decal(s.x, s.y, s.radius * 0.96, s.radius, '#ffe3cf', 0.6 * k, 0.6 * k, 34); glow(x, g + 1, z, R * 2.4, '#ff9a5a', 0.3 * k);
        if (Math.random() < 0.4) spawnFire(s.x + rng(-s.radius, s.radius) * 0.7, s.y + rng(-s.radius, s.radius) * 0.7, 1);
    },
};

// 13 · Memanggil golem magma yang bertarung di sisi pemain
CASTS.golem = c => {
    const mine = spells.filter(s => s.kind === 'golem'); if (mine.length >= 4) mine[0].life = 0.01;
    const q = nearFree(player.x + Math.cos(c.a) * 80, player.y + Math.sin(c.a) * 80, 18);
    boom(q.x, q.y, 110, '#ff7a2d');
    const s = cast1(c, { kind: 'golem', ...q, life: 13, reach: 78 * c.area, cd: 0.4, tgt: null });
    s.body = { ...ENEMY_TYPES.golem, type: 'golem', id: 9000 + Math.floor(Math.random() * 999), x: q.x, y: q.y, h: groundH(q.x, q.y), angle: c.a, size: 1.05, born: 0, phase: 0, flash: 0, hp: 1, maxHp: 1, stunTimer: 0, slowTimer: 0, chargePrep: 0, chargeActive: 0, burnTimer: 1, castT: 0, ally: true };
    strike(s, q.x, q.y, 100, s.damage, '#ff7a2d', { burn: true, stun: 0.5 });
};
MAGIC.golem = {
    update(s, dt) {
        const b = s.body; s.life -= dt; s.cd -= dt; b.castT = Math.max(0, b.castT - dt * 2.2); b.born = Math.min(1, b.born + dt * 3);
        if (s.life <= 0) { boom(s.x, s.y, 130, '#ff7a2d', true); strike(s, s.x, s.y, 130, s.damage * 2, '#ff7a2d', { burn: true }); return false; }
        if (!s.tgt || s.tgt.dead || Math.random() < dt) s.tgt = nearestEnemy(s.x, s.y, 720);
        const to = s.tgt || player, d = dist(s, to), a = Math.atan2(to.y - s.y, to.x - s.x), stop = s.tgt ? s.tgt.radius + 34 : 110;
        b.angle += angleDiff(b.angle, a) * (1 - Math.exp(-dt * 9));
        if (d > stop) { wallSlide(s, s.x + Math.cos(a) * 205 * dt, s.y + Math.sin(a) * 205 * dt, 17); b.phase += dt * 11; }
        if (dist(s, player) > 900) { const q = nearFree(player.x, player.y, 18); s.x = q.x; s.y = q.y; b.born = 0; }
        if (s.tgt && d < s.tgt.radius + 62 && s.cd <= 0) { s.cd = 0.8; b.castT = 1; boom(s.x + Math.cos(a) * 45, s.y + Math.sin(a) * 45, s.reach, '#ff7a2d'); strike(s, s.x + Math.cos(a) * 45, s.y + Math.sin(a) * 45, s.reach, s.damage, '#ff7a2d', { burn: true, stun: 0.35 }); }
        b.x = s.x; b.y = s.y; b.h = groundH(s.x, s.y);
    },
    draw(s, x, z, t) { const g = s.body.h, k = Math.min(1, s.life); glow(x, g + 1.4, z, 5, '#ff6a2d', 0.55 * k); decal(s.x, s.y, 30, 36, '#ffb02e', 0.8 * k, 0.8 * k, 20); if (Math.random() < 0.5) spawnFire(s.x + rng(-20, 20), s.y + rng(-20, 20), 1); for (let i = 0; i < 3; i++) put('ico*', x + Math.cos(t * 2 + i * 2.1) * 0.95, g + 1.7 + Math.sin(t * 3 + i) * 0.3, z + Math.sin(t * 2 + i * 2.1) * 0.95, 0.13, 0.13, 0.13, '#ffb02e', t); },
};

// 14 · Bola plasma yang melayang pelan sambil menyambar sekitarnya, lalu meledak
CASTS.plasma_orb = c => cast1(c, { kind: 'plasma', x: c.x, y: c.y, angle: c.a, life: 2.8, r: 215 * c.area, tick: 0 });
MAGIC.plasma = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const v = 215;
        const nx = s.x + Math.cos(s.angle) * v * dt, ny = s.y + Math.sin(s.angle) * v * dt;
        if (!blocked(s, nx, ny)) { s.x = nx; s.y = ny; }
        if ((s.tick -= dt) <= 0) {
            s.tick = 0.2;
            const near = inside(s.x, s.y, s.r).sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 4);
            for (const e of near) { arc(s, { x: e.x, y: e.y }, '#ff9d6a', 0.14); hitEnemy(e, s.damage, s.color, s); if (!e.dead) e.burnTimer = Math.max(e.burnTimer, 1.5); }
            if (near.length) SoundSystem.playLightning();
        }
        if (s.life <= 0) { boom(s.x, s.y, 150, '#ff9d6a', true); strike(s, s.x, s.y, 150, s.damage * 3, s.color, { burn: true, stun: 0.5 }); return false; }
    },
    draw(s, x, z, t) {
        const h = groundH(s.x, s.y) + 1.4, p = 0.55 + Math.sin(t * 13) * 0.06 + (s.life < 0.4 ? (0.4 - s.life) * 1.6 : 0);
        put('ico*', x, h, z, p, p, p, '#fff3e2', t * 5, t * 3); put('ball~', x, h, z, p * 1.7, p * 1.7, p * 1.7, '#ff8a5a');
        for (let i = 0; i < 3; i++) put('ring*', x, h, z, p * (1.7 + i * 0.35), p * (1.7 + i * 0.35), 0.4, i % 2 ? '#c9a2ff' : '#ffb27a', t * (3 + i), t * 2 + i * 1.1);
        glow(x, h, z, 6, '#ff7a4d', 0.85); decal(s.x, s.y, s.r * 0.97, s.r, '#ffb27a', 0.35, 0.35, 40);
    },
};

// 22 · Ombak raksasa yang menyeret musuh sepanjang jalan lalu pecah
CASTS.wave = c => cast1(c, { kind: 'ombak', x: c.x, y: c.y, angle: c.a, width: 290, life: 1.35, carried: new Set() });
MAGIC.ombak = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const v = 470, c = Math.cos(s.angle), n = Math.sin(s.angle), hw = s.width / 2;
        s.x += c * v * dt; s.y += n * v * dt;
        for (const e of enemies) {
            if (e.dead) continue; const dx = e.x - s.x, dy = e.y - s.y, al = dx * c + dy * n, pe = -dx * n + dy * c;
            if (Math.abs(pe) > hw + e.radius || al < -40 - e.radius || al > 34 + e.radius) continue;
            if (!s.hit.has(e.id)) { s.hit.add(e.id); hitEnemy(e, s.damage, s.color, s); }
            if (!e.dead && !e.isBoss) { (e.fly ? flyMove : footSlide)(e, e.x + c * (v + 30) * dt, e.y + n * (v + 30) * dt); e.stunTimer = Math.max(e.stunTimer, 0.12); s.carried.add(e); }
        }
        if (Math.random() < 0.9) spawnParticle(s.x + rng(-hw, hw) * -n, s.y + rng(-hw, hw) * c, c * 150, n * 150, '#dff3ff', 0.4, 6);
        if (s.life <= 0) { boom(s.x, s.y, hw, '#8fd3ff', true); strike(s, s.x, s.y, hw * 0.95, s.damage * 0.9, s.color, { stun: 0.5 }); return false; }
    },
    draw(s, x, z, t) {
        const w = s.width / U, g = groundH(s.x, s.y), up = Math.min(1, s.age * 7) * Math.min(1, s.life * 5), c = Math.cos(s.angle), n = Math.sin(s.angle);
        for (let i = -5; i <= 5; i++) {
            const o = i / 5 * w * 0.5, bx = x - n * o - c * Math.abs(i) * 0.14, bz = z + c * o - n * Math.abs(i) * 0.14, hh = (3.5 - Math.abs(i) * 0.24 + Math.sin(t * 9 + i) * 0.22) * up;
            put('box', bx, g + hh * 0.42, bz, 0.8, hh, w / 10, i % 2 ? '#2f8fe0' : '#3fa4f0', -s.angle, 0, -0.24); put('ico', bx + c * 0.7, g + hh * 0.98, bz + n * 0.7, 0.62, 0.5, w / 16, '#f2fbff', t * 2 + i); put('box~', bx - c * 0.6, g + hh * 0.3, bz - n * 0.6, 0.9, hh * 0.7, w / 10, '#8fd3ff', -s.angle);
        }
        glow(x, g + 1.8, z, 9, '#3f9fff', 0.4);
    },
};

// 23 · Rawa: menyedot musuh ke tengah, lalu taji menyembul
CASTS.swamp = c => { const q = reach(c); spawnBurst(q.x, q.y, '#8a6238', 22, 190, 7, 0.5); cast1(c, { kind: 'rawa', ...q, radius: 155, life: 3.2, tick: 0.1 }); };
MAGIC.rawa = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        for (const e of inside(s.x, s.y, s.radius)) if (!e.fly) drag(e, s.x, s.y, 95, dt);
        if ((s.tick -= dt) <= 0) { s.tick = 0.4; strike(s, s.x, s.y, s.radius, s.damage, '#a67c4e', { slow: 0.75 }); }
        if (s.life <= 0) { boom(s.x, s.y, s.radius, '#c49a6a', true); strike(s, s.x, s.y, s.radius * 0.95, s.damage * 5, '#c49a6a', { up: 0.8 }); cast1({ sp: RECIPES['3'] }, { kind: 'hias_taji', x: s.x, y: s.y, r: s.radius, life: 0.7 }); return false; }
    },
    draw(s, x, z, t) {
        const k = Math.min(1, s.age * 5), R = s.radius * k; decalDisc(s.x, s.y, R, '#4a3018', 0.95, 0.8, 34);
        for (let i = 0; i < 4; i++) { const q = 1 - (t * 0.55 + i * 0.25) % 1; decal(s.x, s.y, R * q * 0.92, R * q, '#c49a6a', 0, (1 - q) * 0.75, 34); }
        seg(s.x, s.y, R * 0.62, 7, t * 1.4, (X, Z, a, g, i) => put('ico', X, g + 0.12 + Math.sin(t * 4 + i) * 0.1, Z, 0.28, 0.22, 0.28, '#6d4a2c', a));
        decal(s.x, s.y, R * 0.97, R, '#8fd3ff', 0.6, 0.6, 36); glow(x, groundH(s.x, s.y) + 0.6, z, 5, '#a67c4e', 0.3);
    },
};
// Hiasan taji melingkar yang menyembul lalu tenggelam
MAGIC.hias_taji = {
    update(s, dt) { s.age += dt; return s.age > s.life ? false : undefined; },
    draw(s) { const k = Math.min(1, s.age * 11) * (s.age > 0.4 ? Math.max(0, 1 - (s.age - 0.4) / 0.3) : 1); for (const [q, n, h] of [[0.3, 5, 2.6], [0.72, 11, 1.9]]) seg(s.x, s.y, s.r * q, n, 0.4 + q, (X, Z, a, g, i) => put('cone', X, g + h * 0.4 * k, Z, 0.4, h * k, 0.4, s.tint || (i % 2 ? '#a9793f' : '#c39454'), a, Math.sin(a) * 0.3, -Math.cos(a) * 0.3)); },
};

// 24 · Puting beliung: mengangkat semua yang dilewatinya
CASTS.tornado = c => cast1(c, { kind: 'puyuh', x: c.x, y: c.y, angle: c.a, radius: 66, life: 2 });
MAGIC.puyuh = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const nx = s.x + Math.cos(s.angle) * 380 * dt, ny = s.y + Math.sin(s.angle) * 380 * dt;
        if (blocked(s, nx, ny)) s.life -= dt * 3; else { s.x = nx; s.y = ny; }
        for (const e of inside(s.x, s.y, s.radius)) if (!s.hit.has(e.id)) { s.hit.add(e.id); hitEnemy(e, s.damage, s.color, s); launch(e, 1.25, s.damage * 0.9); if (Math.random() < 0.6) boltAt(e.x, e.y); }
        if (s.life <= 0) return false;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), R = s.radius / U, k = Math.min(1, s.age * 5, s.life * 3);
        for (let i = 0; i < 11; i++) { const q = i / 10, r = (0.3 + q * 1.15) * R * 0.75 * k; put('ring*', x + Math.sin(t * 6 + i * 0.6) * 0.28 * q, g + 0.2 + q * 5.6, z + Math.cos(t * 6 + i * 0.6) * 0.28 * q, r, r, 1.4, i % 3 === 0 ? '#c9a2ff' : i % 2 ? '#a9d4ff' : '#e8f7ff', t * 11 + i, 1.57 + Math.sin(t * 7 + i) * 0.12); }
        put('tube~', x, g + 2.7 * k, z, R * 0.95 * k, 5.4 * k, R * 0.95 * k, '#8fd3ff', t * 6); glow(x, g + 2, z, 8, '#6fb8ff', 0.5); decalDisc(s.x, s.y, s.radius * 1.2, '#6fb8ff', 0.6 * k, 0, 26);
        if (Math.random() < 0.25) { const a = rng(0, 6.28); arc(s, { x: s.x + Math.cos(a) * 70, y: s.y + Math.sin(a) * 70 }, '#d9bcff', 0.1); }
    },
};

// 33 · Batu gelinding yang makin besar dan makin sakit
CASTS.boulder = c => cast1(c, { kind: 'gelinding', x: c.x, y: c.y, angle: c.a, base: 30 * c.area, life: 1.9, bounces: 0 });
MAGIC.gelinding = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const k = 1 + Math.min(1.25, s.age * 0.8), v = 400; s.size = s.base * k;
        const nx = s.x + Math.cos(s.angle) * v * dt, ny = s.y + Math.sin(s.angle) * v * dt;
        if (blocked(s, nx, ny)) { if (s.bounces > 0) { s.bounces--; if (blocked(s, nx, s.y)) s.angle = Math.PI - s.angle; else s.angle = -s.angle; s.hit.clear(); } else s.life = 0; } else { s.x = nx; s.y = ny; }
        for (const e of inside(s.x, s.y, s.size)) if (!s.hit.has(e.id)) { s.hit.add(e.id); hitEnemy(e, s.damage * k, s.color, s); applyStun(e, 1.1); doShake(3, 0.12); }
        if (Math.random() < 0.6) spawnParticle(s.x, s.y, rng(-60, 60), rng(-60, 60), '#c9b08a', 0.45, 7);
        if (s.life <= 0) { boom(s.x, s.y, 130, '#c9b08a', true); strike(s, s.x, s.y, 130, s.damage * k * 0.7, s.color, { stun: 0.8, up: 0.5 }); return false; }
    },
    draw(s, x, z) { const R = (s.size || s.base) / U * 1.15, h = groundH(s.x, s.y) + R * 0.85, a = s.age, y = -s.angle; put('ico', x, h, z, R, R, R, '#9a8f80', y, 0, -a * 8); put('ico', x, h, z, R * 0.97, R * 0.97, R * 0.97, '#7d7265', y, 0.8, -a * 8); put('ico', x, h, z, R * 0.94, R * 0.94, R * 0.94, '#b3a797', y + 1.2, 0.3, -a * 8); glow(x, h, z, R * 2.2, '#ffc46a', 0.25); decalDisc(s.x, s.y, R * U * 1.1, '#3a2a18', 0.5, 0, 18); },
};

// 34 · Totem magnet: menarik musuh lalu menyetrum
CASTS.magnet = c => { const q = reach(c); boom(q.x, q.y, 80, '#f0c069'); cast1(c, { kind: 'magnet', ...q, pulseRadius: 240, life: 4.6, tick: 0.3 }); };
MAGIC.magnet = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        for (const e of inside(s.x, s.y, s.pulseRadius)) if (dist(e, s) > 52) drag(e, s.x, s.y, 120, dt);
        if ((s.tick -= dt) <= 0) {
            s.tick = 0.6; ringFx(s.x, s.y, s.pulseRadius, '#c9a2ff', 0.35); SoundSystem.playLightning();
            for (const e of inside(s.x, s.y, s.pulseRadius)) { arc(s, { x: e.x, y: e.y }, '#d9bcff', 0.14); hitEnemy(e, s.damage, s.color, s); applyStun(e, 0.25); }
        }
        if (s.life <= 0) { boom(s.x, s.y, 120, '#c9a2ff', true); strike(s, s.x, s.y, 120, s.damage * 2, s.color); return false; }
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), k = Math.min(1, s.age * 7, s.life * 4), q = 1 - clamp(s.tick / 0.6, 0, 1);
        put('cyl', x, g + 1.5 * k, z, 0.42, 3.2 * k, 0.42, '#5b5248', 0.4); for (const [y, c] of [[0.8, '#f0b02c'], [1.7, '#b8301f'], [2.5, '#f0b02c']]) put('cyl', x, g + y * k, z, 0.48, 0.2, 0.48, c);
        for (let i = 0; i < 6; i++) { const a = t * 1.8 + i * 1.047, r = 1.25 + Math.sin(t * 3 + i) * 0.2; put('ico', x + Math.cos(a) * r, g + 1.6 + Math.sin(t * 2 + i * 1.7) * 0.8, z + Math.sin(a) * r, 0.28, 0.24, 0.28, '#8a7a68', a, t); }
        put('oct*', x, g + 3.8 * k, z, 0.45, 0.7, 0.45, '#e2cfff', t * 3); glow(x, g + 3.8, z, 3.2 + q * 3, '#a56bff', 0.85);
        for (let i = 0; i < 3; i++) { const u = 1 - (t * 0.9 + i / 3) % 1; decal(s.x, s.y, s.pulseRadius * u * 0.95, s.pulseRadius * u, '#c9a2ff', 0, (1 - u) * 0.7, 40); } decal(s.x, s.y, s.pulseRadius * 0.98, s.pulseRadius, '#c9a2ff', 0.4, 0.4, 44);
    },
};

// 44 · Menjadi kilat: melesat menembus musuh
CASTS.bolt_dash = c => {
    const p = player, L = 440, move = !c.child && !originAt; let d = 0;
    for (let q = 20; q <= L; q += 12) { if (move ? isWallBox(p.x + Math.cos(c.a) * q, p.y + Math.sin(c.a) * q, p.bodyRadius) : false) break; d = q; }
    const from = { x: p.x, y: p.y }, to = { x: p.x + Math.cos(c.a) * d, y: p.y + Math.sin(c.a) * d }, src = { spellKey: c.key, child: c.child, mult: castMult };
    if (move && d > 40) { p.dashDirX = Math.cos(c.a); p.dashDirY = Math.sin(c.a); p.dashTimer = d / 2600; p.dashSpeed = 2600; p.invincible = Math.max(p.invincible, 0.4); p.dashHit.clear(); if (p.vz < 0) p.vz = 0; }
    SoundSystem.playLightning(); doShake(5, 0.2);
    for (let i = 0; i < 3; i++) arc(from, to, ['#ffffff', '#c9a2ff', '#a56bff'][i], 0.24 + i * 0.05);
    for (const e of enemies) if (!e.dead && distToSegment(e, from, to) < e.radius + 58 * c.area) { boltAt(e.x, e.y); hitEnemy(e, c.dmg, c.sp.color, src); applyStun(e, 0.5); }
    later(d / 2600 + 0.02, () => { const o = move ? p : to; boom(o.x, o.y, 130 * c.area, '#d9bcff'); strike(src, o.x, o.y, 130 * c.area, c.dmg * 0.8, c.sp.color, { stun: 0.4 }); });
};

// ══ TIGA ELEMEN ══════════════════════════════════════════════
// 111 · Sinar matahari yang mengikuti bidikan
CASTS.sunbeam = c => { const q = reach(c); cast1(c, { kind: 'surya', ...q, ox: q.x - c.tx, oy: q.y - c.ty, radius: 84, life: 2.7, tick: 0 }); };
MAGIC.surya = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const d = Math.hypot(mouse.x + s.ox - s.x, mouse.y + s.oy - s.y);
        if (d > 5) { const k = Math.min(1, 430 * dt / d); s.x += (mouse.x + s.ox - s.x) * k; s.y += (mouse.y + s.oy - s.y) * k; }
        if (s.age > 0.25 && (s.tick -= dt) <= 0) { s.tick = 0.14; strike(s, s.x, s.y, s.radius, s.damage, '#ffd84a', { burn: true }); doShake(2.5, 0.1); if (Math.random() < 0.3) SoundSystem.playExplosion(false); }
        if (Math.random() < 0.8) spawnFire(s.x + rng(-50, 50), s.y + rng(-50, 50), 2);
        if (s.life <= 0) return false;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), R = s.radius / U, k = Math.min(1, s.age * 5) * Math.min(1, s.life * 5);
        put('tube~', x, g + 15, z, R * k, 30, R * k, '#ffcf4a', t * 3); put('cyl*', x, g + 15, z, R * 0.42 * k, 31, R * 0.42 * k, '#fff6d0', t * 5);
        ribbon([x, g, z, x, g + 32, z], R * 2.6 * k, R * 2.6 * k, '#ffb02e', 0.55, 0.35); glow(x, g + 1, z, R * 5, '#ffd84a', 0.9 * k);
        decalDisc(s.x, s.y, s.radius, '#fff0b0', 0.95 * k, 0.7 * k, 34); seg(s.x, s.y, s.radius * 1.12, 14, t * 1.5, (X, Z, a, G) => put('cone*', X, G + 0.2, Z, 0.16, 0.8 * k, 0.16, '#ff8a2d', -a, 0, -1.57));
    },
};

CASTS.fire_tornado = c => cast1(c, { kind: 'fire_tornado', x: c.x, y: c.y, angle: c.a, speed: 240, radius: 78, life: 3.6, tickTimer: 0 });

// 113 · Meteor yang jatuh lalu terus menggelinding
CASTS.meteor = c => { const q = reach(c, 700); cast1(c, { kind: 'meteor', ...q, angle: c.a, aoe: 125, p: 0, tick: 0, drip: 0, roll: 1.5 }); };
MAGIC.meteor = {
    update(s, dt) {
        if (s.p < 1) {
            s.p += dt / 0.55; if (s.p < 1) return;
            boom(s.x, s.y, s.aoe * 1.2, '#ff7a2d', true); doShake(9, 0.4); spawnBurst(s.x, s.y, '#ffd84a', 26, 280, 7, 0.6); strike(s, s.x, s.y, s.aoe, s.damage, s.color, { burn: true, stun: 0.6 }); return;
        }
        s.roll -= dt; s.x += Math.cos(s.angle) * 290 * dt; s.y += Math.sin(s.angle) * 290 * dt;
        if ((s.tick -= dt) <= 0) { s.tick = 0.18; strike(s, s.x, s.y, 72, s.damage * 0.22, s.color, { burn: true }); }
        if ((s.drip -= dt) <= 0) { s.drip = 0.2; spawnPuddle(s.x, s.y, 38, 'lava', 3, 7 * (s.mult || 1)); }
        if (s.roll <= 0 || blocked(s, s.x, s.y)) { boom(s.x, s.y, 90, '#ff7a2d'); return false; }
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), k = Math.min(1, s.p), h = g + 1.3 + (1 - k) * 28, mx = x - (1 - k) * 11, mz = z - (1 - k) * 5;
        if (k < 1) { decal(s.x, s.y, s.aoe * 0.94, s.aoe, '#ff3b22', 0.95, 0.95, 40); decalDisc(s.x, s.y, s.aoe * k, '#ff7a2d', 0.15, 0.6, 36); ribbon([mx, h, mz, mx - 4.4, h + 10.4, mz - 2], 3.4, 0, '#ff8a3d', 0.9, 0); ribbon([mx, h, mz, mx - 2.6, h + 6, mz - 1.2], 1.4, 0, '#fff0b0', 0.9, 0); }
        put('ico', mx, h, mz, 1.6, 1.5, 1.6, '#5a2415', -s.angle, 0, -t * 7); put('ico*', mx, h, mz, 1.44, 1.4, 1.46, '#ff7a2d', -s.angle + 0.8, 0.4, -t * 7); glow(mx, h, mz, 10, '#ff6a2d', 0.85); if (k >= 1 && Math.random() < 0.8) spawnFire(s.x, s.y, 2);
    },
};

// 114 · Laser, disusul ledakan di sepanjang jalurnya
CASTS.laser = c => {
    fireDeathRay(player.x, player.y, c.a, 1050, c.sp.damage, c.sp.color, c.sp.glow, c.key);
    const x0 = player.x, y0 = player.y, src = { spellKey: c.key, child: true, mult: castMult }, d = c.dmg * 0.55, r = 82 * c.area;
    for (let i = 1; i <= 9; i++) later(0.3 + i * 0.03, () => { const x = x0 + Math.cos(c.a) * i * 105, y = y0 + Math.sin(c.a) * i * 105; ringFx(x, y, r, '#ff9ad0', 0.3); spawnBurst(x, y, '#ff7a8a', 9, 180, 6, 0.4); if (i % 3 === 1) { SoundSystem.playExplosion(false); doShake(4, 0.15); } strike(src, x, y, r, d, c.sp.color, { burn: true }); });
};

// 122 · Padang geyser: semburan beruntun melempar musuh ke udara
CASTS.geysers = c => { const q = reach(c); cast1(c, { kind: 'geyser', ...q, n: 0, list: [], spread: 165 * c.area, r: 72 * c.area, life: 2 }); };
MAGIC.geyser = {
    update(s, dt) {
        s.age += dt;
        while (s.n < 8 && s.age > 0.15 + s.n * 0.11) {
            const a = s.n * 2.4, d = s.n ? s.spread * (0.45 + (s.n % 3) * 0.27) : 0, x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; s.n++; s.list.push({ x, y, t: 0 });
            strike(s, x, y, s.r, s.damage, s.color, { up: 0.95, burn: true }); spawnBurst(x, y, '#cdeeff', 12, 190, 6, 0.45); if (s.n % 2) SoundSystem.playExplosion(false); doShake(3, 0.1);
        }
        for (const q of s.list) q.t += dt;
        return s.age > 1.9 ? false : undefined;
    },
    draw(s, _x, _z, t) {
        if (s.n < 8) decal(s.x, s.y, s.spread * 0.97, s.spread, '#8fd3ff', 0.5, 0.5, 40);
        for (const q of s.list) { const k = Math.max(0, Math.sin(Math.min(1, q.t / 0.8) * Math.PI)); if (!k) continue; const x = toX(q.x), z = toZ(q.y), g = groundH(q.x, q.y); put('tube~', x, g + 3.4 * k, z, 1.1, 7 * k, 1.1, '#d6f0ff', t * 7); put('tube~', x, g + 2.8 * k, z, 0.65, 5.8 * k, 0.65, '#ffffff', -t * 7); put('ico', x, g + 6.6 * k, z, 1.0 * k, 0.6 * k, 1.0 * k, '#f2fbff', t * 3); decalDisc(q.x, q.y, s.r, '#8fd3ff', 0.7 * k, 0, 22); glow(x, g + 2, z, 6, '#7cc4ff', k * 0.6); }
    },
};

// 123 · Gelombang purba: api, air, dan batu menyapu ke depan
CASTS.primal = c => cast1(c, { kind: 'purba', x: player.x, y: player.y, angle: c.a, half: 0.72, maxRadius: 470, life: 0.75, r: 0 });
MAGIC.purba = {
    update(s, dt) {
        s.age += dt; s.r = s.maxRadius * Math.min(1, s.age / 0.7);
        for (const e of inside(s.x, s.y, s.r)) {
            if (s.hit.has(e.id) || Math.abs(angleDiff(s.angle, Math.atan2(e.y - s.y, e.x - s.x))) > s.half + e.radius / 200) continue;
            s.hit.add(e.id); hitEnemy(e, s.damage, s.color, s); if (e.dead) continue; e.burnTimer = Math.max(e.burnTimer, 3); applyStun(e, 0.9); pushAway(e, s.x, s.y, 620 * (1 + sf('arus')));
        }
        if (s.age > 0.12 && !s.pool) { s.pool = true; for (let i = 1; i <= 4; i++) spawnPuddle(s.x + Math.cos(s.angle + (i - 2.5) * 0.35) * (130 + i * 45), s.y + Math.sin(s.angle + (i - 2.5) * 0.35) * (130 + i * 45), 46, 'lava', 3.5, 8 * (s.mult || 1)); }
        doShake(4, 0.1);
        return s.age > 0.8 ? false : undefined;
    },
    draw(s, _x, _z, t) {
        const k = 1 - Math.max(0, s.age - 0.5) / 0.3;
        for (let j = 0; j < 3; j++) for (let i = -8; i <= 8; i++) {
            const a = s.angle + i / 8 * s.half, r = s.r - j * 34; if (r < 20) continue; const px = s.x + Math.cos(a) * r, py = s.y + Math.sin(a) * r, x = toX(px), z = toZ(py), g = groundH(px, py), h = (1.9 - j * 0.45 + Math.sin(t * 14 + i) * 0.2) * k;
            if (j === 0) put('cone', x, g + h * 0.4, z, 0.5, h, 0.5, i % 2 ? '#8a5f2f' : '#c39454', a, 0, -Math.cos(a) * 0.3); else if (j === 1) put('ico', x, g + h * 0.5, z, 0.6, h * 0.7, 0.6, i % 2 ? '#3fa4f0' : '#dff3ff', t * 3 + i); else { put('ico*', x, g + h * 0.5, z, 0.42, h * 0.7, 0.42, i % 2 ? '#ff7a2d' : '#ffd84a', t * 5 + i); }
            if (i % 4 === 0) glow(x, g + 0.8, z, 4, ['#f0c069', '#4fb0ff', '#ff6a2d'][j], 0.6 * k);
        }
    },
};

// 124 · Topan mengelilingi penyihir: menyeret, menyambar, membakar
CASTS.typhoon = c => { for (const s of spells) if (s.kind === 'topan' && !c.child) s.life = 0; boom(player.x, player.y, 230, '#a9d4ff'); cast1(c, { kind: 'topan', x: player.x, y: player.y, radius: 235, life: 4.6, tick: 0, bolt: 0.2 }); };
MAGIC.topan = {
    update(s, dt) {
        s.life -= dt; s.age += dt; s.x = player.x; s.y = player.y; const near = inside(s.x, s.y, s.radius);
        for (const e of near) { const a = Math.atan2(e.y - s.y, e.x - s.x) + 0.9, R = 165; drag(e, s.x + Math.cos(a) * R, s.y + Math.sin(a) * R, 270, dt); }
        if ((s.tick -= dt) <= 0) { s.tick = 0.33; for (const e of near) { hitEnemy(e, s.damage, s.color, s); if (!e.dead) e.burnTimer = Math.max(e.burnTimer, 1.2); } }
        if ((s.bolt -= dt) <= 0) { s.bolt = 0.24; const e = near.length && pick(near); if (e && !e.dead) { boltAt(e.x, e.y); SoundSystem.playLightning(); strike(s, e.x, e.y, 55, s.damage * 1.7, '#d9bcff', { stun: 0.3 }); } }
        if (s.life <= 0) return false;
    },
    draw(s, _x, _z, t) {
        const x = toX(player.x), z = toZ(player.y), k = Math.min(1, s.age * 3, s.life * 2), R = s.radius / U;
// Pita angin berputar, bukan cincin padat, supaya pemain tetap melihat sekitarnya
        for (let i = 0; i < 10; i++) { const a0 = t * (4.4 - (i % 3) * 0.5) + i * 0.63, r = R * (0.62 + (i % 4) * 0.1) * k, y = player.z + 0.3 + (i * 0.47) % 3.4, pts = []; for (let j = 0; j <= 9; j++) { const a = a0 - j * 0.15; pts.push(x + Math.cos(a) * r, y + j * 0.03, z + Math.sin(a) * r); } ribbon(pts, 0.42, 0, ['#a9d4ff', '#ffb27a', '#c9a2ff'][i % 3], 0.7 * k, 0); }
        for (let i = 0; i < 16; i++) { const a = t * (3.2 + (i % 3) * 0.6) + i * 0.7, r = R * (0.5 + (i % 5) * 0.12) * k; put(i % 2 ? 'ico*' : 'oct', x + Math.cos(a) * r, player.z + 0.5 + (i * 0.43) % 4, z + Math.sin(a) * r, 0.17, 0.17, 0.17, i % 2 ? '#ff8a3d' : '#8fd3ff', a); }
        decal(player.x, player.y, s.radius * 0.95, s.radius, '#a9d4ff', 0.7 * k, 0.7 * k, 44); glow(x, player.z + 2, z, R * 1.7, '#7fb0ff', 0.25 * k);
    },
};

// 133 · Gunung api kecil yang menembaki musuh di sekitarnya
CASTS.volcano = c => { const q = reach(c); boom(q.x, q.y, 130, '#ff7a2d', true); const s = cast1(c, { kind: 'gunung', ...q, radius: 460, life: 6, tick: 0.5, bombs: [] }); strike(s, q.x, q.y, 125 * c.area, s.damage * 1.6 * castMult, s.color, { up: 0.9, burn: true }); };
MAGIC.gunung = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        if (s.life > 0.6 && (s.tick -= dt) <= 0) { s.tick = 0.24; const near = inside(s.x, s.y, s.radius), e = near.length ? pick(near) : null, a = rng(0, 6.28), d = rng(90, 260); s.bombs.push({ x: e ? e.x + rng(-12, 12) : s.x + Math.cos(a) * d, y: e ? e.y + rng(-12, 12) : s.y + Math.sin(a) * d, t: 0 }); spawnFire(s.x, s.y, 3); }
        for (let i = s.bombs.length - 1; i >= 0; i--) { const b = s.bombs[i]; if ((b.t += dt / 0.55) >= 1) { s.bombs.splice(i, 1); ringFx(b.x, b.y, 70, '#ff8a2d', 0.3); spawnBurst(b.x, b.y, '#ff7a2d', 9, 170, 6, 0.4); SoundSystem.playExplosion(false); strike(s, b.x, b.y, 70, s.damage, s.color, { burn: true }); if (Math.random() < 0.4) spawnPuddle(b.x, b.y, 34, 'lava', 2.6, 6 * (s.mult || 1)); } }
        return s.life <= 0 ? false : undefined;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), k = Math.min(1, s.age * 5, s.life * 2); put('cone', x, g + 1.25 * k, z, 2.5, 3 * k, 2.5, '#4a2f2a', 0.3); put('cyl', x, g + 2.35 * k, z, 0.7, 0.5 * k, 0.7, '#6b3a2c'); put('ico*', x, g + 2.6 * k, z, 0.56, 0.24, 0.56, '#ffb02e', t);
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; ribbon([x + Math.cos(a) * 0.6, g + 2.4 * k, z + Math.sin(a) * 0.6, x + Math.cos(a) * 2.2, g + 0.35 * k, z + Math.sin(a) * 2.2], 0.3, 0.12, '#ff6a2d', 0.95, 0.6); }
        glow(x, g + 2.8, z, 6, '#ff6a2d', 0.8 * k); decalDisc(s.x, s.y, 95, '#ff6a2d', 0.6 * k, 0, 30); if (Math.random() < 0.5) spawnFire(s.x + rng(-20, 20), s.y + rng(-20, 20), 1);
        for (const b of s.bombs) { const X = lerp(x, toX(b.x), b.t), Z = lerp(z, toZ(b.y), b.t), H = lerp(g + 2.8, groundH(b.x, b.y) + 0.3, b.t) + Math.sin(b.t * Math.PI) * 4.2; put('ico*', X, H, Z, 0.36, 0.36, 0.36, '#ff8a2d', t * 9); glow(X, H, Z, 3, '#ff6a2d', 0.9); decal(b.x, b.y, 60, 66, '#ffb02e', 0.5 * b.t, 0.5 * b.t, 20); }
    },
};

// 134 · Palu raksasa jatuh dari langit
CASTS.hammer = c => { const q = reach(c); cast1(c, { kind: 'palu', ...q, angle: c.a, aoe: 200, p: 0, after: 0 }); };
MAGIC.palu = {
    update(s, dt) {
        if (s.p < 1) {
            s.p += dt / 0.6; if (s.p < 1) return;
            boom(s.x, s.y, s.aoe, '#ffd84a', true); doShake(11, 0.5); spawnBurst(s.x, s.y, '#d9c79c', 34, 320, 9, 0.7, 'square'); strike(s, s.x, s.y, s.aoe, s.damage, s.color, { stun: 1.6, burn: true });
            for (let i = 0; i < 9; i++) { const a = i * 0.698, b = { x: s.x + Math.cos(a) * s.aoe * 1.55, y: s.y + Math.sin(a) * s.aoe * 1.55 }; arc(s, b, '#ffe27a', 0.35); }
            later(0.22, () => { ringFx(s.x, s.y, s.aoe * 1.6, '#c9a2ff', 0.45); strike(s, s.x, s.y, s.aoe * 1.6, s.damage * 0.4, '#c9a2ff', { stun: 0.6 }); });
            return;
        }
        return (s.after += dt) > 0.75 ? false : undefined;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), k = Math.min(1, s.p), fall = k * k, fade = 1 - Math.max(0, s.after - 0.45) / 0.3, h = g + 1.5 + (1 - fall) * 20 - (1 - fade) * 3, y = -s.angle, tilt = (1 - fall) * 0.9, c = Math.cos(s.angle), n = Math.sin(s.angle);
        if (k < 1) { decal(s.x, s.y, s.aoe * 0.96, s.aoe, '#ffd84a', 0.95, 0.95, 44); decalDisc(s.x, s.y, s.aoe * fall, '#ffb02e', 0.15, 0.5, 38); }
        put('box', x, h, z, 2.5, 3, 4.2, '#6d625a', y, 0, tilt); put('box', x, h, z, 2.62, 0.6, 4.3, '#b8301f', y, 0, tilt); for (const q of [-1, 1]) put('box', x - n * q * 1.9, h, z + c * q * 1.9, 2.7, 3.15, 0.45, '#f0b02c', y, 0, tilt);
        put('cyl', x - c * 0.2, h + 4.2, z - n * 0.2, 0.34, 6.4, 0.34, '#7a4a28', y, 0, tilt); put('oct*', x + c * 1.35, h, z + n * 1.35, 0.25, 0.8, 0.8, '#ffe27a', y);
        glow(x, h, z, 9, '#ffc04a', 0.6 * fade); if (k < 1 && Math.random() < 0.6) arc({ x: s.x + rng(-60, 60), y: s.y + rng(-60, 60) }, { x: s.x + rng(-160, 160), y: s.y + rng(-160, 160) }, '#ffe27a', 0.1);
    },
};

// 144 · Kawanan jarum plasma pencari
CASTS.needles = c => { for (let i = 0; i < 10; i++) cast1(c, { kind: 'homing_shard', x: c.x, y: c.y, angle: c.a + (i - 4.5) * 0.27, speed: 520 + (i % 3) * 60, radius: 13, life: 2.6, trail: [], plasma: true }); SoundSystem.playLightning(); };

// 222 · Zaman es: membekukan semua di sekitar, lalu pecah
CASTS.ice_age = c => { const s = cast1(c, { kind: 'es', x: player.x, y: player.y, maxRadius: 300, r: 0, life: 2.6 }); boom(s.x, s.y, 300 * c.area, '#cdeeff', true); };
MAGIC.es = {
    update(s, dt) {
        s.age += dt; s.r = s.maxRadius * Math.min(1, s.age / 0.3);
        if (s.age < 0.36) strike(s, s.x, s.y, s.r, s.damage, '#bfeaff', { freeze: 2.1, slow: 0.7, once: s.hit });
        if (s.age > 1.9 && !s.crack) { s.crack = true; boom(s.x, s.y, s.maxRadius, '#ffffff', true); for (const e of enemies) if (!e.dead && s.hit.has(e.id)) { spawnBurst(e.x, e.y, '#dff6ff', 9, 190, 6, 0.5, 'square'); e.frozen = 0; e.stunTimer = Math.min(e.stunTimer, 0.1); hitEnemy(e, s.damage * 1.4, '#dff6ff', s); } }
        return s.age > 2.3 ? false : undefined;
    },
    draw(s, _x, _z, t) {
        const k = s.age > 1.9 ? Math.max(0, 1 - (s.age - 1.9) / 0.4) : 1; decalDisc(s.x, s.y, s.r, '#dff6ff', 0.55 * k, 0.8 * k, 44); decal(s.x, s.y, s.r * 0.97, s.r, '#ffffff', k, k, 46);
        for (const [q, n, h] of [[0.98, 26, 1.7], [0.66, 13, 1.1], [0.36, 7, 0.8]]) seg(s.x, s.y, s.r * q, n, q * 5, (X, Z, a, g, i) => { const hh = (h + (i % 3) * 0.4) * k; put('cone', X, g + hh * 0.42, Z, 0.3, hh, 0.3, i % 2 ? '#bfeaff' : '#eefaff', a, Math.sin(a) * 0.35, -Math.cos(a) * 0.35); });
        glow(toX(s.x), groundH(s.x, s.y) + 1, toZ(s.y), 12, '#8fd3ff', 0.35 * k);
    },
};

// 223 · Tentakel raksasa muncul dan membanting
CASTS.kraken = c => { const q = reach(c); boom(q.x, q.y, 190, '#4fb0ff', true); const s = cast1(c, { kind: 'gurita', ...q, radius: 185, life: 4.6, arms: Array.from({ length: 6 }, (_, i) => ({ a: i * 1.047 + rng(-0.2, 0.2), cd: 0.35 + i * 0.13, slam: 0 })) }); strike(s, q.x, q.y, 185 * c.area, s.damage * castMult, s.color, { up: 0.7 }); };
MAGIC.gurita = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        for (const m of s.arms) {
            m.slam = Math.max(0, m.slam - dt * 2.6); if ((m.cd -= dt) > 0 || s.life < 0.5) continue; m.cd = 0.85;
            const bx = s.x + Math.cos(m.a) * s.radius * 0.72, by = s.y + Math.sin(m.a) * s.radius * 0.72; let e = null, bd = 175; for (const o of enemies) { if (o.dead) continue; const d = Math.hypot(o.x - bx, o.y - by); if (d < bd) { bd = d; e = o; } }
            if (!e) continue; m.tx = e.x; m.ty = e.y; m.slam = 1;
            later(0.13, () => { ringFx(m.tx, m.ty, 78, '#8fd3ff', 0.3); spawnBurst(m.tx, m.ty, '#cdeeff', 10, 190, 6, 0.4); SoundSystem.playExplosion(false); doShake(4, 0.14); strike(s, m.tx, m.ty, 78, s.damage, s.color, { up: 0.5 }); });
        }
        return s.life <= 0 ? false : undefined;
    },
    draw(s, x, z, t) {
        const k = Math.min(1, s.age * 3.5, s.life * 2.5); decalDisc(s.x, s.y, s.radius, '#12406e', 0.95 * k, 0.6 * k, 40); decal(s.x, s.y, s.radius * 0.95, s.radius, '#8fd3ff', 0.9 * k, 0.9 * k, 42); for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i * 0.5) % 1; decal(s.x, s.y, s.radius * q * 0.95, s.radius * q, '#ffffff', 0, (1 - q) * 0.5 * k, 36); }
        for (const m of s.arms) {
            const bx = s.x + Math.cos(m.a) * s.radius * 0.72, by = s.y + Math.sin(m.a) * s.radius * 0.72, X = toX(bx), Z = toZ(by), g = groundH(bx, by), w = Math.sin(m.slam * Math.PI), dir = m.tx !== undefined ? Math.atan2(m.ty - by, m.tx - bx) : m.a, L = m.tx !== undefined ? Math.min(4.6, Math.hypot(m.tx - bx, m.ty - by) / U) : 2;
            for (let j = 0; j < 10; j++) { const q = j / 9, out = q * q * (0.7 + w * L) + Math.sin(t * 2.4 + m.a * 3 + q * 4) * 0.35 * q * (1 - w), up = (Math.sin(q * 1.9) * 4.1 * (1 - w * q * 0.92)) * k, r = (0.62 - q * 0.46) * k; put('ico', X + Math.cos(dir) * out, g + up, Z + Math.sin(dir) * out, r, r * 1.15, r, j % 2 ? '#2a76b8' : '#3b8fd0', j); if (j % 2 && j < 9) put('ico', X + Math.cos(dir) * (out + r * 0.75), g + up, Z + Math.sin(dir) * (out + r * 0.75), r * 0.35, r * 0.35, r * 0.35, '#f2c9b0'); }
        }
        glow(x, groundH(s.x, s.y) + 1.5, z, 9, '#2f9bff', 0.35 * k);
    },
};

// 224 · Awan badai yang memburu musuh
CASTS.storm_cloud = c => { const q = reach(c); cast1(c, { kind: 'awan', ...q, radius: 135, life: 6, tick: 0.3, wet: 0 }); };
MAGIC.awan = {
    update(s, dt) {
        s.life -= dt; s.age += dt; const near = inside(s.x, s.y, s.radius);
        if (near.length < 3) { const e = nearestEnemy(s.x, s.y, 760); if (e) { const d = dist(e, s); if (d > 12) { s.x += (e.x - s.x) / d * 210 * dt; s.y += (e.y - s.y) / d * 210 * dt; } } }
        if ((s.wet -= dt) <= 0) { s.wet = 0.5; for (const e of near) { e.wet = 5; e.slowTimer = Math.max(e.slowTimer, 0.6); e.slowFactor = Math.min(e.slowFactor, e.isBoss ? 0.85 : 0.65); } }
        if ((s.tick -= dt) <= 0 && near.length) { s.tick = 0.19; const e = pick(near); boltAt(e.x, e.y, '#a9c4ff'); SoundSystem.playLightning(); strike(s, e.x, e.y, 58, s.damage, s.color, { stun: 0.15 }); }
        return s.life <= 0 ? false : undefined;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y) + 6, R = s.radius / U, k = Math.min(1, s.age * 3, s.life * 2);
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 0.35; put('ico', x + Math.cos(a) * R * (0.35 + (i % 3) * 0.24), g + (i % 2) * 0.35 + Math.sin(t + i) * 0.12, z + Math.sin(a) * R * (0.35 + (i % 3) * 0.24), R * 0.46 * k, 0.75 * k, R * 0.42 * k, ['#3e4470', '#565e92', '#6d75a8'][i % 3], i); }
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = R * (0.2 + (i % 4) * 0.22), q = (t * 2.2 + i * 0.37) % 1; put('oct*', x + Math.cos(a) * r, g - q * 5.6, z + Math.sin(a) * r, 0.04, 0.34, 0.04, '#8fd3ff'); }
        decal(s.x, s.y, s.radius * 0.96, s.radius, '#8fb8ff', 0.6 * k, 0.6 * k, 34); decalDisc(s.x, s.y, s.radius, '#10142e', 0.45 * k, 0.1, 30); glow(x, g, z, 8, '#7f8cff', 0.3 * k);
    },
};

// 233 · Longsor: barisan batu besar menggulung ke depan
CASTS.avalanche = c => {
    const n = Math.sin(c.a), o = Math.cos(c.a), x0 = player.x, y0 = player.y, sp = c.sp, mult = castMult, child = castChild, area = castArea;
    doShake(9, 0.6);
    for (let i = 0; i < 9; i++) later(i * 0.05, () => {
        const w = ((i * 5) % 9 - 4) * 46, p = launchSingleProjectile(sp, x0 - n * w - o * 40, y0 + o * w - n * 40, c.a + rng(-0.05, 0.05));
        Object.assign(p, { spellKey: c.key, child: child || i > 2, mult, damage: sp.damage * mult, speed: sp.speed + rng(-50, 50), radius: 20, hitRadius: 54 * area, pierce: true, maxHits: 99, stun: 1, life: rng(1.2, 1.5), alt: 1.6, trapType: i % 3 ? null : 'mud', trapRadius: 60, trapDuration: 3 }); if (i % 3 === 0) SoundSystem.playExplosion(false);
    });
};

// 234 · Hutan purba: akar menjerat, daunnya menyembuhkan
CASTS.grove = c => { const q = reach(c); boom(q.x, q.y, 200, '#a9e07a', true); const s = cast1(c, { kind: 'hutan', ...q, radius: 215, life: 4.2, tick: 0.35 }); for (const e of inside(q.x, q.y, 215 * c.area)) { hitEnemy(e, s.damage * castMult, s.color, { spellKey: c.key, child: c.child, mult: castMult }); applyStun(e, 1.6); } };
MAGIC.hutan = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        if ((s.tick -= dt) <= 0) { s.tick = 0.4; const n = strike(s, s.x, s.y, s.radius, s.damage, '#a9e07a', { slow: 0.6 }); if (n) healPlayer(Math.min(3, 0.8 + n * 0.3), false); if (dist(player, s) < s.radius) healPlayer(1, false); }
        return s.life <= 0 ? false : undefined;
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y), k = Math.min(1, s.age * 5, s.life * 2.5); decalDisc(s.x, s.y, s.radius, '#3f7d2c', 0.6 * k, 0.35 * k, 42); decal(s.x, s.y, s.radius * 0.97, s.radius, '#c8f09a', 0.8 * k, 0.8 * k, 44);
        for (const [q, n, h] of [[0.92, 20, 1.7], [0.6, 12, 2.3], [0.3, 6, 1.6]]) seg(s.x, s.y, s.radius * q, n, q * 7, (X, Z, a, G, i) => { const w = Math.sin(t * 3 + i) * 0.18, hh = (h + (i % 3) * 0.35) * k; put('cone', X, G + hh * 0.42, Z, 0.17, hh, 0.17, i % 2 ? '#4f8f38' : '#6fb84a', a, Math.sin(a) * -0.5 + w, Math.cos(a) * 0.5 + w); if (i % 2) put('oct', X - Math.cos(a) * 0.3, G + hh * 0.72, Z - Math.sin(a) * 0.3, 0.26, 0.08, 0.16, '#a9e07a', a + t); });
        put('cyl', x, g + 1.4 * k, z, 0.34, 2.8 * k, 0.34, '#7a5230'); put('ico', x, g + 3.5 * k, z, 1.5 * k, 1.1 * k, 1.5 * k, '#6fbe4c', t * 0.2); put('ico', x + 0.7, g + 4.1 * k, z + 0.3, 0.8 * k, 0.65 * k, 0.8 * k, '#9ad86a', t * 0.2);
        for (let i = 0; i < 7; i++) { const q = (t * 0.5 + i * 0.143) % 1, a = i * 2.4 + t; glow(x + Math.cos(a) * 3.4 * q, g + 0.6 + q * 3.5, z + Math.sin(a) * 3.4 * q, 0.7, '#d6ff9a', (1 - q) * k); } glow(x, g + 3, z, 7, '#a9e07a', 0.35 * k);
    },
};

// 244 · Lima bola badai menjaga penyihir
CASTS.guard = c => { for (const s of spells) if (s.kind === 'penjaga' && !c.child) s.life = 0; cast1(c, { kind: 'penjaga', x: player.x, y: player.y, r: 125, radius: 34, life: 7, cds: [0, 0.07, 0.14, 0.21, 0.28], touch: new Map() }); boom(player.x, player.y, 125, '#c9a2ff'); };
MAGIC.penjaga = {
    update(s, dt) {
        s.life -= dt; s.age += dt; s.x = player.x; s.y = player.y;
        for (const [k, v] of s.touch) if (v - dt <= 0) s.touch.delete(k); else s.touch.set(k, v - dt);
        s.cds.forEach((cd, i) => {
            const a = s.age * 3.4 + i * 1.2566, o = { x: player.x + Math.cos(a) * s.r, y: player.y + Math.sin(a) * s.r };
            for (const e of inside(o.x, o.y, s.radius)) if (!s.touch.has(e.id)) { s.touch.set(e.id, 0.45); hitEnemy(e, s.damage * 0.8, s.color, s); pushAway(e, player.x, player.y, 260 * (1 + sf('arus'))); }
            if ((s.cds[i] = cd - dt) <= 0) { s.cds[i] = 0.4; const e = nearestEnemy(o.x, o.y, 190); if (e) { arc(o, { x: e.x, y: e.y }, '#8fd3ff', 0.13); hitEnemy(e, s.damage, s.color, s); if (i === 0) SoundSystem.playLightning(); } }
        });
        return s.life <= 0 ? false : undefined;
    },
    draw(s, _x, _z, t) {
        const k = Math.min(1, s.age * 4, s.life * 2);
        for (let i = 0; i < 5; i++) { const a = s.age * 3.4 + i * 1.2566, X = toX(player.x + Math.cos(a) * s.r), Z = toZ(player.y + Math.sin(a) * s.r), h = player.z + 1.1 + Math.sin(t * 4 + i) * 0.2; put('ico*', X, h, Z, 0.38 * k, 0.38 * k, 0.38 * k, i % 2 ? '#e2cfff' : '#cdeeff', t * 5); put('ring*', X, h, Z, 0.62 * k, 0.62 * k, 0.5, i % 2 ? '#a56bff' : '#4fb0ff', t * 6, t * 4); glow(X, h, Z, 3.2, i % 2 ? '#a56bff' : '#4fb0ff', 0.75 * k); const pts = []; for (let j = 0; j < 7; j++) { const b = a - j * 0.13; pts.push(toX(player.x + Math.cos(b) * s.r), h, toZ(player.y + Math.sin(b) * s.r)); } ribbon(pts, 0.5, 0, i % 2 ? '#a56bff' : '#4fb0ff', 0.7, 0); }
        decal(player.x, player.y, s.r - 3, s.r + 3, '#8fb8ff', 0.4 * k, 0.4 * k, 40);
    },
};

// 333 · Gempa: tiga hentakan, makin banyak musuh makin sakit
CASTS.quake = c => { const x = player.x, y = player.y, src = { spellKey: c.key, child: c.child, mult: castMult }, d = c.dmg, ar = c.area; [190, 300, 410].forEach((r, i) => later(0.02 + i * 0.42, () => { const R = r * ar, n = inside(x, y, R).length; doShake(8 + i * 2, 0.4); boom(x, y, R, '#d9a25a', true); cast1({ sp: RECIPES['3'] }, { kind: 'hias_taji', x, y, r: R, life: 0.7 }); strike(src, x, y, R, d * (1 + Math.min(1.2, n * 0.06)), c.sp.color, { up: 0.65 }); })); };

// 334 · Dua tangan batu bertepuk
CASTS.hands = c => { const q = reach(c); cast1(c, { kind: 'tangan', ...q, angle: c.a, radius: 150, p: 0, after: 0 }); };
MAGIC.tangan = {
    update(s, dt) {
        if (s.p < 1) {
            s.p += dt / 0.6; for (const e of inside(s.x, s.y, s.radius * 1.5)) drag(e, s.x, s.y, 330 * s.p, dt);
            if (s.p < 1) return; boom(s.x, s.y, s.radius * 1.15, '#feca57', true); doShake(11, 0.45); spawnBurst(s.x, s.y, '#c9b08a', 32, 300, 9, 0.6, 'square'); strike(s, s.x, s.y, s.radius, s.damage, s.color, { stun: 2.2 }); return;
        }
        return (s.after += dt) > 0.7 ? false : undefined;
    },
    draw(s, _x, _z) {
        const g = groundH(s.x, s.y), n = Math.sin(s.angle), c = Math.cos(s.angle), k = Math.min(1, s.p), rise = Math.min(1, k * 2.4) * (1 - Math.max(0, s.after - 0.35) / 0.35), o = (1 - k ** 3) * 5.4 + 0.75, y = -s.angle;
        if (k < 1) { decal(s.x, s.y, s.radius * 0.95, s.radius, '#feca57', 0.9, 0.9, 40); }
        for (const q of [-1, 1]) {
            const X = toX(s.x) - n * o * q, Z = toZ(s.y) + c * o * q, h = g - 3.6 + rise * 5.4;
            put('box', X, h, Z, 3.2, 3.4, 0.95, '#8d949b', y); put('box', X, h - 2.6, Z, 2.1, 2.4, 1.05, '#6d757c', y); put('box', X, h - 1.6, Z, 2.4, 0.4, 1.2, '#b8301f', y);
            for (let i = 0; i < 4; i++) put('box', X + c * (i - 1.5) * 0.8, h + 2.5 - Math.abs(i - 1.6) * 0.18, Z + n * (i - 1.5) * 0.8, 0.68, 2.1, 0.8, i % 2 ? '#98a2aa' : '#a7b0b7', y); put('box', X - c * 1.95, h + 0.5, Z - n * 1.95, 0.8, 1.7, 0.8, '#98a2aa', y, 0, 0.55);
            glow(X, h + 1, Z, 4, '#feca57', 0.4 * rise);
        }
    },
};

// 344 · Lubang hitam kecil: menyedot semuanya, lalu runtuh
CASTS.singularity = c => { const q = reach(c); SoundSystem.playLightning(); cast1(c, { kind: 'lubang', ...q, radius: 310, life: 2.3, tick: 0.2 }); };
MAGIC.lubang = {
    update(s, dt) {
        s.life -= dt; s.age += dt;
        for (const e of inside(s.x, s.y, s.radius)) { const a = Math.atan2(e.y - s.y, e.x - s.x) + 0.5, d = dist(e, s) * 0.6; drag(e, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 330, dt); }
        if ((s.tick -= dt) <= 0) { s.tick = 0.3; strike(s, s.x, s.y, 130, s.damage * 0.16, '#c9a2ff'); }
        if (s.life <= 0) { boom(s.x, s.y, 190, '#e2cfff', true); doShake(12, 0.5); for (let i = 0; i < 8; i++) { const a = i * 0.785; arc(s, { x: s.x + Math.cos(a) * 250, y: s.y + Math.sin(a) * 250 }, '#d9bcff', 0.35); } strike(s, s.x, s.y, 190, s.damage, s.color, { stun: 1.2 }); return false; }
    },
    draw(s, x, z, t) {
        const g = groundH(s.x, s.y) + 2, k = Math.min(1, s.age * 3) * (s.life < 0.25 ? s.life * 4 : 1), p = (1.15 + Math.sin(t * 9) * 0.06) * k; put('ico', x, g, z, p, p, p, '#0d0716', t); put('ball~', x, g, z, p * 1.5, p * 1.5, p * 1.5, '#8a5be0');
        for (let i = 0; i < 5; i++) { const r = p * (1.7 + i * 0.62); put('ring*', x, g, z, r, r, 0.35, ['#e2cfff', '#a56bff', '#ffc46a'][i % 3], t * (4 - i * 0.5) + i, 1.25 + Math.sin(t + i) * 0.1); }
        for (let i = 0; i < 18; i++) { const q = 1 - (t * 0.7 + i * 0.0556) % 1, a = i * 2.4 + (1 - q) * 5, r = q * s.radius / U; put(i % 2 ? 'ico' : 'oct*', x + Math.cos(a) * r, g * 1 - 1.5 * q, z + Math.sin(a) * r, 0.2 * (1.2 - q), 0.2, 0.2, i % 2 ? '#8a6a48' : '#d9bcff', a); }
        for (let i = 0; i < 3; i++) { const q = 1 - (t * 0.8 + i / 3) % 1; decal(s.x, s.y, s.radius * q * 0.95, s.radius * q, '#a56bff', 0, (1 - q) * 0.8, 44); } decalDisc(s.x, s.y, s.radius * 0.5, '#150a26', 0.85 * k, 0, 36); glow(x, g, z, 9, '#a56bff', 0.55 * k);
    },
};

// 444 · Murka langit: petir menyambar semua musuh yang terlihat
CASTS.wrath = c => {
    const src = { spellKey: c.key, child: c.child, mult: castMult }, d = c.dmg, list = enemies.filter(e => !e.dead && dist(e, player) < 900).sort((a, b) => dist(a, player) - dist(b, player)).slice(0, 26);
    for (const e of [...list]) if (e.isBoss) list.push(e, e, e);
    cast1(c, { kind: 'kilasan', x: player.x, y: player.y, life: 0.5 + list.length * 0.03 }); doShake(8, 0.6);
    list.forEach((e, i) => later(0.12 + i * 0.03, () => { if (e.dead) return; boltAt(e.x, e.y, '#c9a2ff', 0.3); boltAt(e.x, e.y, '#ffffff', 0.14); if (i % 3 === 0) { SoundSystem.playLightning(); SoundSystem.playExplosion(false); } ringFx(e.x, e.y, 60, '#d9bcff', 0.3); hitEnemy(e, d, c.sp.color, src); applyStun(e, 0.7); }));
};
MAGIC.kilasan = {
    update(s, dt) { s.age += dt; return s.age > s.life ? false : undefined; },
    draw(s, _x, _z, t) { const x = toX(player.x), z = toZ(player.y), k = 1 - s.age / s.life; for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 0.6; put('ico', x + Math.cos(a) * (6 + i % 3 * 4), player.z + 13 + (i % 2), z + Math.sin(a) * (6 + i % 3 * 4), 4 * k, 1.2 * k, 3.4 * k, i % 2 ? '#3a3560' : '#544d86', i); } glow(x, player.z + 2, z, 9, '#c9a2ff', k * 0.7); decal(player.x, player.y, 60, 66, '#d9bcff', k, k, 30); },
};
