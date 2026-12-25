// ============================================================
//  PASSURA 3D — js/effects.js
//  Pengait untuk kartu yang mengubah cara main. Mantra, musuh,
//  dan gerak memanggil fungsi di sini pada saat yang tepat:
//    onSpellHit   mantra mengenai musuh (reaksi + sisipan)
//    onSpellKill  musuh gugur oleh mantra
//    onDash, onDashStep, onLand   gerak pemain
// ============================================================

// Jalankan fn seolah-olah penyihir berdiri di titik lain
let originAt = null; // Dipakai mantra tertunda seperti Ocean Surge
function withOrigin(x, y, tx, ty, fn) {
    originAt = { x, y };
    const p = player, sx = p.x, sy = p.y, sz = p.z, mx = mouse.x, my = mouse.y;
    p.x = x; p.y = y; p.z = groundH(x, y); mouse.x = tx; mouse.y = ty;
    fn();
    p.x = sx; p.y = sy; p.z = sz; mouse.x = mx; mouse.y = my; originAt = null;
}
function nearestEnemy(x, y, range, except) {
    let b = null, bd = range;
    for (const e of enemies) { if (e.dead || e === except) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } }
    return b;
}
function hurtAround(x, y, r, dmg, color, except, opt = {}) {
    for (const e of enemies) {
        if (e.dead || e === except || Math.hypot(e.x - x, e.y - y) > r + e.radius) continue;
        hitEnemy(e, dmg, color, { isDot: true, ...opt });
        if (opt.push) pushAway(e, x, y, opt.push);
    }
}
function pullTo(x, y, r, force, except) {
    for (const e of enemies) {
        if (e.dead || e === except) continue;
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < r && d > 12) { const a = Math.atan2(y - e.y, x - e.x), k = e.isBoss ? 0.12 : 1; e.vx += Math.cos(a) * force * k; e.vy += Math.sin(a) * force * k; }
    }
}

const PUDDLE_OF = { '1': 'lava', '2': 'air', '3': 'mud', '4': 'kilat' };
function dropElementPuddle(x, y, el, radius, dur, dmg) { spawnPuddle(x, y, radius * player.aoeMult, PUDDLE_OF[el], dur, dmg, el === '3' ? 0.6 : el === '2' ? 0.25 : 0); }

// ─── Mantra mengenai musuh ───────────────────────────────────
let effectDepth = 0; // Rem agar reaksi tidak memicu dirinya sendiri tanpa henti
function onSpellHit(e, meta, dmg) {
    const key = meta.spellKey, has = k => key.includes(k), R = player.reaksi;
    const base = dmg / player.damageMult; // hitEnemy mengalikan damageMult lagi, jadi mulai dari angka dasarnya
    const wet = e.wet > 0, burning = e.burnTimer > 0.2, stunned = e.stunTimer > 0;

    if (effectDepth < 2 && gameTime - (e.reactT || -9) > 0.7) {
        effectDepth++;
        const go = c => { e.reactT = gameTime; SoundSystem.playExplosion(false); spawnBurst(e.x, e.y, c, 14, 210, 6, 0.45); };
        if (R.uap && wet && has('1')) {
            const m = aktifMult(R.uap), r = 105 * player.aoeMult;
            go('#fff1e0'); e.wet = 0; ringFx(e.x, e.y, r, '#ffe3cf', 0.4);
            hurtAround(e.x, e.y, r, (24 + base * 0.5) * m, '#ffe3cf');
        } else if (R.hantar && wet && has('4') && gameTime - (player.hantarT || -9) > 0.35) {
            player.hantarT = gameTime;
            const m = aktifMult(R.hantar); let n = 0;
            go('#a9d4ff');
            for (const o of enemies) {
                if (o.dead || o === e || !(o.wet > 0) || dist(o, e) > 340 || n >= 8) continue;
                n++; lightningFlashes.push({ x1: e.x, y1: e.y, x2: o.x, y2: o.y, color: '#9fd0ff', life: 0.2, maxLife: 0.2 });
                hitEnemy(o, (18 + base * 0.6) * m, '#9fd0ff', { isDot: true }); applyStun(o, 0.4);
            }
        } else if (R.bara && burning && has('4')) {
            const left = e.burnTimer * 2 * (5 + wave.number * 0.6);
            go('#ffb02e'); e.burnTimer = 0; ringFx(e.x, e.y, 66, '#ff7a2d', 0.3);
            hurtAround(e.x, e.y, 66 * player.aoeMult, (left * 0.7 + 14) * aktifMult(R.bara), '#ff9a3d', null);
        } else if (R.lumpur && wet && has('3')) {
            go('#a67c4e'); e.wet = 0; applyStun(e, 1.2 * aktifMult(R.lumpur));
            dropElementPuddle(e.x, e.y, '3', 62, 3.2, 7 * aktifMult(R.lumpur));
        } else if (R.magnet && stunned && has('4')) {
            go('#d9bcff');
            hitEnemy(e, base * aktifMult(R.magnet), '#d9bcff', { isDot: true });
        }
        effectDepth--;
    }

    // Status & sifat elemen
    if (has('2')) {
        if (wet && Math.random() < sf('beku')) { applyStun(e, 1.5); if (!e.isBoss) e.frozen = 1.5; }
        e.wet = 5;
    }
    if (has('4') && Math.random() < sf('lumpuh')) applyStun(e, 0.7);
    if (sf('getar') && has('3') && !effectDepth && !meta.child && gameTime - (player.getarT || -9) > 0.35) {
        player.getarT = gameTime; effectDepth++;
        ringFx(e.x, e.y, 95, '#d9a25a', 0.3); hurtAround(e.x, e.y, 95, base * sf('getar'), '#d9a25a', e);
        effectDepth--;
    }

    if (meta.child || effectDepth) return;
    const list = player.sisip[key];
    if (!list) return;
    for (const s of list) {
        const ck = key + s.id, ready = t => gameTime - (player.sisipT[ck] || -9) > t && (player.sisipT[ck] = gameTime, true);
        if (s.id === 'titip' && ready(0.9)) {
            const x = e.x, y = e.y, o = nearestEnemy(x, y, 420, e), a = rng(0, 6.28);
            later(0.04, () => withOrigin(x, y, o ? o.x : x + Math.cos(a) * 200, o ? o.y : y + Math.sin(a) * 200, () => castOnce(RECIPES[s.carry], 'left', s.carry, { mult: s.v, child: true })));
        } else if (s.id === 'genang' && ready(0.7)) dropElementPuddle(e.x, e.y, key[key.length - 1], 42, 3.4, 9 * s.v * 1.6);
        else if (s.id === 'pusar' && ready(0.6)) {
            const r = pullRange(s.v); pullTo(e.x, e.y, r, 420, e); ringFx(e.x, e.y, r, '#d9bcff', 0.3);
        }
    }
}

function onSpellKill(e, meta) {
    const R = player.reaksi;
    if (R.lahar && e.burnTimer > 0) dropElementPuddle(e.x, e.y, '1', 34 + 6 * R.lahar, 3.2, 9 * aktifMult(R.lahar));
    if (e.burnTimer > 0 && sf('hangat') && gameTime - (player.hangatT || -9) > 0.4) { player.hangatT = gameTime; healPlayer(sf('hangat'), false); }
    if (e.stunTimer > 0 && sf('runcing') && !(meta && meta.runcing)) {
        const n = Math.round(sf('runcing')), a0 = rng(0, 6.28);
        for (let i = 0; i < n && spells.length < 220; i++) spells.push({
            kind: 'projectile', x: e.x, y: e.y, angle: a0 + i * 6.283 / n, speed: 520, damage: 26 + wave.number * 2, radius: 7, hitRadius: 24, visual: 'stone_shard', color: '#d9a25a', glow: '#ffd08a',
            pierce: false, maxHits: 1, life: 0.42, hit: new Set([e.id]), trail: [], animTime: 0, bounces: 0, runcing: true, child: true, alt: 1,
        });
    }
    if (meta && meta.spellKey && meta.spellKey.includes('3')) player.gold += Math.round(sf('emas'));
    if (!meta || !meta.spellKey || meta.child) return;
    masterRecipe(meta.spellKey, 0.35);
    const s = (player.sisip[meta.spellKey] || []).find(q => q.id === 'pecah');
    if (!s) return;
    const r = RECIPES[meta.spellKey], a0 = rng(0, 6.28);
    for (let i = 0; i < 5; i++) spells.push({
        kind: 'projectile', x: e.x, y: e.y, angle: a0 + i * 1.257, speed: 560, damage: Math.max(12, r.damage * s.v * (meta.mult || 1)), radius: 7, hitRadius: 24, visual: 'stone_shard', color: r.color, glow: r.glow,
        burn: meta.spellKey.includes('1'), pierce: false, maxHits: 1, life: 0.5, hit: new Set([e.id]), trail: [], animTime: 0, bounces: 0, spellKey: meta.spellKey, child: true, alt: 1,
    });
}

// ─── Kemahiran racikan ───────────────────────────────────────
function masterRecipe(k, n) {
    const m = player.spellMods[k] || (player.spellMods[k] = { xp: 0, lv: 0, dmg: 0, cd: 0, aoe: 0, evo: false });
    m.xp += n;
    if (m.lv >= MAHIR.length || m.xp < MAHIR[m.lv]) return;
    m.lv++; m.dmg += 0.15; m.aoe += 0.04;
    const evo = EVOLUSI[k];
    UI.toast(`${RECIPES[k].name} level ${m.lv}${m.lv === EVO_SPELL_LV && evo ? (player.ukiran[evo.need] ? '. Ready to evolve!' : `. Get ${UKIRAN[evo.need].name} to evolve it.`) : ''}`);
    spawnBurst(player.x, player.y, RECIPES[k].glow, 16, 160, 5, 0.5);
}

// ─── Gerak ───────────────────────────────────────────────────
let bayangan = null;
function lastElement() { const p = player; return p.queue.length ? p.queue[p.queue.length - 1] : p.lastOrder ? p.lastOrder[p.lastOrder.length - 1] : HEROES[p.hero].el; }
function onDash() { if (player.gerak.bayang) bayangan = { x: player.x, y: player.y, z: player.z, face: player.face, t: 3.2 }; }
function onDashStep(dt) {
    const lv = player.gerak.jejak;
    if (!lv) return;
    player.jejakT = (player.jejakT || 0) - dt;
    if (player.jejakT > 0) return;
    player.jejakT = 0.03;
    dropElementPuddle(player.x, player.y, lastElement(), 30, 2.4, 9 * aktifMult(lv));
}
function onLand(drop) {
    const lv = player.gerak.pijak, p = player;
    if (!lv || drop < 0.8 || gameTime - (p.pijakT || -9) < 1.1 || !p.lastRecipe) return;
    p.pijakT = gameTime;
    castOnce(RECIPES[p.lastRecipe], 'area', p.lastRecipe, { mult: 0.8 * aktifMult(lv), child: true });
}
function updateEffects(dt) {
    if (bayangan && (bayangan.t -= dt) <= 0) bayangan = null;
    const p = player;
    // Air sawah membasahi musuh yang melintas
    for (const e of enemies) {
        if (e.wet > 0) e.wet -= dt;
        if (!e.fly && isWater(e.x, e.y)) e.wet = Math.max(e.wet || 0, 1.5);
        if (!e.fly && !e.isBoss && e.type !== 'imp' && isLava(e.x, e.y)) e.burnTimer = Math.max(e.burnTimer, 0.8);
    }
    // Lava melukai siapa pun yang menginjaknya, kecuali Imp
    p.lavaT = Math.max(0, p.lavaT - dt);
    if (p.air < 0.25 && p.lavaT <= 0 && isLava(p.x, p.y)) { p.lavaT = 0.5; damagePlayer(11 * DIFF().dmg); spawnFire(p.x, p.y, 6); }
    p.inWater = p.air < 0.3 && isWater(p.x, p.y);
}
