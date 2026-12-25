// ============================================================
//  PASSURA 3D — js/enemies.js
//  Ukiran hutan yang hidup: 10 musuh, elite, 4 bos, AI & jurus
// ============================================================

const enemies = [];
let enemyIdCounter = 0;

// tall = tinggi model (satuan 3D), dipakai untuk bar HP, teks, dan lompat
const ENEMY_TYPES = {
    goblin:   { name: 'Goblin', hp: 62, speed: 108, damage: 15, radius: 15, tall: 1.5, color: '#8fbf3f', xp: 5, gold: [1, 2] },
    skeleton: { name: 'Skeleton', hp: 48, speed: 132, damage: 13, radius: 14, tall: 1.6, color: '#efe6cf', xp: 4, gold: [1, 2] },
    golem:    { name: 'Golem', hp: 230, speed: 66, damage: 34, radius: 25, tall: 2.5, color: '#7c8590', xp: 20, gold: [4, 7] },
    wizard:   { name: 'Shaman', hp: 85, speed: 76, damage: 20, radius: 15, tall: 2.0, color: '#7a4fb0', xp: 14, gold: [3, 5], ranged: true, shootRate: 2.4 },
    wraith:   { name: 'Wraith', hp: 64, speed: 152, damage: 21, radius: 14, tall: 1.8, color: '#9fd8d2', xp: 11, gold: [2, 4], fly: true },
    swarm:    { name: 'Hornet', hp: 26, speed: 178, damage: 9, radius: 11, tall: 1.6, color: '#f0b429', xp: 3, gold: [0, 1], fly: true },
    charger:  { name: 'Boar', hp: 118, speed: 92, damage: 25, radius: 20, tall: 1.4, color: '#8a4a2b', xp: 14, gold: [3, 5] },
    shielded: { name: 'Sentinel', hp: 108, speed: 84, damage: 20, radius: 17, tall: 1.9, color: '#b5532f', xp: 16, gold: [3, 5] },

    toad:     { name: 'Toad', hp: 70, speed: 82, damage: 14, radius: 18, tall: 1.3, color: '#4f9a6a', xp: 9, gold: [2, 3], ranged: true, shootRate: 3 },
    imp:      { name: 'Imp', hp: 46, speed: 158, damage: 26, radius: 13, tall: 1.4, color: '#ff6a2d', xp: 9, gold: [1, 3] },

    boss_water:     { name: 'Ocean Lord', hp: 6200, speed: 88, damage: 22, radius: 46, tall: 4.3, color: '#2f9bff', xp: 150, gold: [40, 50], isBoss: true, bossElement: '2' },
    boss_earth:     { name: 'Granite Giant', hp: 21000, speed: 82, damage: 32, radius: 54, tall: 4.8, color: '#c98a35', xp: 300, gold: [60, 75], isBoss: true, bossElement: '3' },
    boss_lightning: { name: 'Thunder Rooster', hp: 50000, speed: 126, damage: 40, radius: 44, tall: 4.6, color: '#a56bff', xp: 480, gold: [80, 100], isBoss: true, bossElement: '4' },
    boss_final:     { name: 'Carved King', hp: 125000, speed: 106, damage: 46, radius: 62, tall: 6.0, color: '#c0352b', xp: 700, gold: [150, 180], isBoss: true, final: true },
};

function spawnEnemy(type, x, y, opts = {}) {
    const t = ENEMY_TYPES[type];
    if (!t || enemies.length > 260) return null;
    const D = DIFF(), wn = Math.max(1, wave.number), over = Math.max(0, wn - 15);
    const hpMult = (t.isBoss ? 1 + over * 0.2 + over ** 2 * 0.012 : (1 + (wn - 1) * 0.15 + (wn - 1) ** 2 * 0.026) * (1 + over * 0.07)) * (1 + player.pamali.reduce((s, id) => s + (PAMALI[id].mods.enemyHp || 0), 0)) * D.hp * (1 + player.rakus * 0.12);
    const dmgMult = (t.isBoss ? 1 + over * 0.05 : 0.9 + (wn - 1) * 0.055 + over * 0.035) * D.dmg;
    const isElite = !t.isBoss && (opts.isElite || (wn >= 3 && Math.random() < Math.min(0.25, 0.03 + wn * 0.012)));
    const el = isElite ? 1 : 0;

    let shieldElement = null;
    if (type === 'shielded') shieldElement = pick(['1', '2', '3', '4'].filter(isElementUnlocked));

    const e = {
        id: enemyIdCounter++, ...t, type, isElite, shieldElement,
        hp: 0, maxHp: Math.round(t.hp * hpMult * (el ? 2 : 1)),
        damage: Math.round(t.damage * dmgMult * (el ? 1.25 : 1)),
        speed: t.speed * (el ? 1.12 : 1) * (t.isBoss ? 1 : rng(0.93, 1.07)),
        radius: t.radius * (el ? 1.3 : 1), size: el ? 1.35 : 1, tall: t.tall * (el ? 1.35 : 1),
        xpValue: Math.round(t.xp * (t.isBoss ? 1 : 1 + (wn - 1) * 0.09) * (el ? 2.4 : 1)),
        x, y, h: groundH(x, y), angle: 0, vx: 0, vy: 0, phase: rng(0, 6.28), born: 0,
        flash: 0, stunTimer: 0, stunImmune: 0, slowTimer: 0, slowFactor: 1, burnTimer: 0, burnTick: 0, wet: 0,
        shootCd: rng(0.6, 2), blinkCd: rng(2.2, 3.6), chargeCd: rng(1.4, 2.5), chargePrep: 0, chargeActive: 0, chargeAngle: 0,
        dead: false,
        bossSkillTimer: 2.4, phaseB: 1, age: 0, bossDmgScale: dmgMult,
    };
    e.hp = e.maxHp;
    enemies.push(e);
    return e;
}

function pushAway(e, x, y, force) {
    const a = Math.atan2(e.y - y, e.x - x), k = e.isBoss ? 0.12 : 1;
    e.vx += Math.cos(a) * force * k;
    e.vy += Math.sin(a) * force * k;
}

// ─── [DAMAGE & CRITICAL] ─────────────────────────────────────
function hitEnemy(e, damage, color = '#ffffff', meta = {}) {
    if (!e || e.dead || !(damage > 0)) return;
    const key = meta.spellKey;
    let dmg = damage * player.damageMult;

    // Penjaga Segel: kebal elemen murni yang sama, tahan terhadap campurannya
    if (e.shieldElement && key && key.includes(e.shieldElement)) {
        if ([...key].every(ch => ch === e.shieldElement)) {
            if (!e.immuneT || gameTime - e.immuneT > 0.5) { spawnFloat(e.x, e.y, 'Immune', ELEMENTS[e.shieldElement].glow, 0.9, e.tall + e.h - groundH(e.x, e.y)); e.immuneT = gameTime; }
            return;
        }
        dmg *= 0.45;
    }
    if (relic('parang') && (e.isBoss || e.isElite)) dmg *= 1 + relic('parang') * 0.25;

    // Sifat elemen
    if (e.wet > 0) dmg *= 1 + sf('basah');
    if (key) {
        if (e.burnTimer > 0 && key.includes('1')) dmg *= 1 + sf('bakar');
        if (e.stunTimer > 0 && key.includes('3')) dmg *= 1 + sf('remuk');
    }
    // Zirah granit hanya retak saat basah
    if (e.type === 'boss_earth' && !(e.wet > 0)) dmg *= 0.5;
    // Endless: musuh menahan 60% dari elemen favorit pemain
    const el = key || meta.el;
    if (wave.resist && el) dmg *= 1 - 0.6 * [...el].filter(c => c === wave.resist).length / el.length;

    let crit = false;
    if (!meta.isDot && Math.random() < player.critChance + (key && key.includes('4') ? sf('statis') : 0)) {
        crit = true;
        dmg *= player.critDmg;
        if (hasSet('merah', 2)) e.burnTimer = Math.max(e.burnTimer, 3);
    }
    if (el) for (const c of el) wave.dmgEl[c] += dmg / el.length;
    e.hp -= dmg;
    if (!e.isBoss && e.burnTimer > 0 && e.hp > 0 && e.hp < e.maxHp * sf('abu')) e.hp = 0;
    e.flash = 1;
    if (!meta.isDot || dmg > 12) spawnFloat(e.x, e.y, `${Math.round(dmg)}`, crit ? '#ffe04a' : dmg >= 90 ? '#ff7a4d' : dmg >= 45 ? '#ffc07a' : '#ffffff', crit ? 1.5 : 0.95 + Math.min(0.4, dmg / 400), e.tall + e.h - groundH(e.x, e.y));
    spawnBurst(e.x, e.y, crit ? '#ffe04a' : color, crit ? 8 : 4, 120, 4, 0.3);
    if (key && !meta.isDot) onSpellHit(e, meta, dmg);
    if (crit && key && key.includes('4') && sf('guntur') && gameTime - (player.gunturT || -9) > 0.25) {
        player.gunturT = gameTime;
        lightningFlashes.push({ x1: e.x, y1: e.y, sky: true, x2: e.x, y2: e.y, color: '#c9a2ff', life: 0.18, maxLife: 0.18 });
        hurtAround(e.x, e.y, 70, dmg / player.damageMult / player.critDmg * sf('guntur') * 1.5, '#c9a2ff');
    }
    if (e.dead) return;
    SoundSystem.playEnemyHit(crit || dmg >= 45);
    if (e.hp <= 0) killEnemy(e, meta);
}

function killEnemy(e, meta) {
    if (e.dead) return;
    e.dead = true;
    wave.kills++; wave.totalKills++;
    const sip = Math.min(2, player.killMana); // Mana dari musuh gugur dibatasi 8 per detik
    player.killMana -= sip; player.mana = Math.min(player.maxMana, player.mana + sip);
    SoundSystem.playEnemyKill(!!e.isBoss);
    if (e.burnTimer > 0) spreadBurnFromEnemy(e);
    onSpellKill(e, meta);
    if (relic('kendi') && ++player.killCounter >= 30) { player.killCounter = 0; healPlayer(12 * relic('kendi')); }
    corpseFx(e);

    const gold = Math.round(rngI(e.gold[0], e.gold[1]) * (e.isElite ? 3 : 1) * player.goldMult * (e.isBoss || Math.random() < 0.5 ? 1 : 0));
    if (e.isBoss) {
        doShake(9, 0.7);
        hitStop = 0.28;
        spawnBurst(e.x, e.y, e.color, 60, 340, 9, 1);
        spawnBurst(e.x, e.y, '#f6c445', 40, 260, 6, 0.8);
        ringFx(e.x, e.y, 320, e.color, 0.8);
        for (let k = 0; k < 14; k++) spawnXpGem(e.x + rng(-40, 40), e.y + rng(-40, 40), Math.ceil(e.xpValue / 14), Math.ceil(gold / 14));
        for (let k = 0; k < 3; k++) spawnHealOrb(e.x + rng(-50, 50), e.y + rng(-50, 50), 20);
        dropChestNear(e.x, e.y, true);
        for (const g of xpGems) g.homing = true; // Semua kristal di arena tersedot
        if (e.final && !wave.endless) later(2.2, winRun);
        cardState.reroll++;
        const gift = bossGift(e.type);
        if (gift) spawnScroll(e.x, e.y, gift);
        else if (!e.final && !wave.endless) { cardState.bonus = true; pendingLevelUps++; }
        if (!wave.endless && !e.final) { wave.calm = true; later(1.6, () => { wave.calm = false; openGate(); }); }
        for (const o of enemies) if (!o.dead && !o.isBoss && (!wave.endless || dist(o, e) < 380)) { o.hp = 0; later(rng(0.05, 0.5), () => killEnemy(o)); }
        return;
    }
    spawnXpGem(e.x, e.y, e.xpValue, gold);
    if (Math.random() < (e.isElite ? 0.55 : e.type === 'golem' ? 0.25 : 0.07)) spawnHealOrb(e.x, e.y, e.isElite ? 20 : 14);
    if (hasSet('hitam', 2)) {
        const r = 85, d = 18 + e.maxHp * 0.12;
        ringFx(e.x, e.y, r, '#e9d9ff', 0.3);
        later(0.08, () => { for (const o of enemies) if (!o.dead && dist(o, e) < r + o.radius) hitEnemy(o, d / player.damageMult, '#e9d9ff', { isDot: true }); });
    }
}

// ─── Proyektil musuh (bisa dilompati) ────────────────────────
const enemyProjectiles = [];

function spawnEnemyProjectile(x, y, angle, speed, damage, color, radius = 7, extra = {}) {
    if (enemyProjectiles.length > 260) enemyProjectiles.shift();
    enemyProjectiles.push({
        x, y, angle, speed: speed * 1.35, damage, color,
        radius,
        life: extra.life || 3.5,
        visual: extra.visual || 'ball', // 'ball' | 'water_jet' | 'boulder' | 'spark'
        bounces: extra.bounces || 0,
        spin: 0,
    });
}

function updateEnemyProjectiles(dt) {
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
        const p = enemyProjectiles[i];
        p.x += Math.cos(p.angle) * p.speed * dt;
        p.y += Math.sin(p.angle) * p.speed * dt;
        p.life -= dt;
        p.spin = (p.spin || 0) + dt * 5;

        if (p.life <= 0) {
            spawnBurst(p.x, p.y, p.color, 6, 60, 3, 0.3);
            enemyProjectiles.splice(i, 1);
            continue;
        }

        feet = groundH(p.x, p.y) + (player.air > 1 ? 5 : 0.8);
        const n = isWall(p.x, p.y) && wallNormal(p.x, p.y); feet = -Infinity;
        if (n) {
            if (p.bounces > 0) {
                p.bounces--;
                const vx = Math.cos(p.angle), vy = Math.sin(p.angle), k = Math.min(0, vx * n.x + vy * n.y) * 2;
                p.angle = Math.atan2(vy - k * n.y, vx - k * n.x); p.x = n.px; p.y = n.py;
                spawnBurst(p.x, p.y, p.color, 5, 80, 3, 0.2);
            } else {
                spawnBurst(p.x, p.y, p.color, 6, 60, 3, 0.3);
                enemyProjectiles.splice(i, 1);
                continue;
            }
        }

        if (dist(p, player) < player.bodyRadius + p.radius && player.invincible <= 0 && (player.air < 1.7 || player.grounded)) {
            damagePlayer(p.damage);
            spawnBurst(p.x, p.y, p.color, 8, 90, 4, 0.4);
            enemyProjectiles.splice(i, 1);
        }
    }
}

// ─── Tanda bahaya di tanah ───────────────────────────────────
const enemyHazards = [];

function spawnEnemyHazard(x, y, radius, delay, duration, damage, type, color, glow) {
    enemyHazards.push({
        x, y, radius,
        delay, maxDelay: delay,
        duration, maxDuration: duration,
        damage, type, color, glow,
        triggered: false,
        hitPlayer: false,
    });
}

function updateEnemyHazards(dt) {
    for (let i = enemyHazards.length - 1; i >= 0; i--) {
        const h = enemyHazards[i];
        if (h.delay > 0) {
            h.delay -= dt;
            if (h.delay <= 0) {
                h.triggered = true;
                doShake(3.8, 0.16);
                spawnBurst(h.x, h.y, h.color, 16, 120, 5, 0.4);

                if (dist(h, player) < h.radius + player.bodyRadius * 0.5 && player.invincible <= 0 && player.air < 1.3) {
                    damagePlayer(h.damage);
                    h.hitPlayer = true;
                }
            }
        } else {
            h.duration -= dt;
            if (!h.hitPlayer && dist(h, player) < h.radius + player.bodyRadius * 0.5 && player.invincible <= 0 && player.air < 1.3) {
                damagePlayer(h.damage);
                h.hitPlayer = true;
            }
            if (h.duration <= 0) {
                enemyHazards.splice(i, 1);
            }
        }
    }
}

// ─── Jurus bos ───────────────────────────────────────────────
// Tiap bos punya lima jurus dan tiga fase (di atas 66%, 33%, dan sisanya).
// f = fase 1..3. Semua serangan memberi tanda lebih dulu sehingga bisa dihindari.
const BOSS_MOVES = {
    boss_water: ['jet', 'cincin', 'geyser', 'ombak', 'pusaran'],
    boss_earth: ['batu', 'gempa', 'tombak', 'lompat', 'retak'],
    boss_lightning: ['sambar', 'pantul', 'plasma', 'terjang', 'kisi'],
    boss_final: ['jet', 'pusaran', 'lompat', 'retak', 'sambar', 'terjang', 'kisi', 'spiral'],
};
const HZ = { air: ['water_geyser', '#0984e3', '#74b9ff'], tanah: ['earth_spike', '#b7791f', '#d69e2e'], petir: ['lightning_strike', '#9b59b6', '#a29bfe'] };
const hazard = (e, el, x, y, r, delay, base) => spawnEnemyHazard(x, y, r, delay, 0.45, bossDmg(e, base), ...HZ[el]);
const bossDmg = (e, base) => Math.round(base * (wave.endless ? 1 : { boss_water: 0.9, boss_earth: 1.15, boss_final: 1.4 }[e.type] || 1.2) * (e.bossDmgScale || 1) * (e.rage || 1));
// Titik yang akan dituju pemain sesaat lagi
const ahead = t => ({ x: player.x + player.vx * t, y: player.y + player.vy * t });
const volley = (e, n, a0, spread, speed, base, color, r, visual, bounces = 0) => { for (let k = 0; k < n; k++) spawnEnemyProjectile(e.x, e.y, a0 + (n > 1 ? (k / (n - 1) - 0.5) * spread : 0), speed, bossDmg(e, base), color, r, { visual, bounces, life: 4 }); };
const ringShot = (e, n, a0, speed, base, color, r, visual, bounces = 0) => { for (let k = 0; k < n; k++) spawnEnemyProjectile(e.x, e.y, a0 + k / n * 6.2832, speed, bossDmg(e, base), color, r, { visual, bounces, life: 4 }); };
const nanti = (e, t, fn) => later(t, () => { if (!e.dead) fn(); });
const toPlayer = e => Math.atan2(player.y - e.y, player.x - e.x);

const JURUS = {
    // Kipas air berlapis
    jet(e, a, f) { for (let i = 0; i < f; i++) nanti(e, i * 0.4, () => volley(e, 5 + i, toPlayer(e), 0.85, 260, 19, '#0984e3', 10, 'water_jet')); },
    // Cincin peluru berselang-seling
    cincin(e, a, f) { for (let i = 0; i <= f; i++) nanti(e, i * 0.5, () => ringShot(e, 13, i * 0.24, 175, 20, '#74b9ff', 10, 'water_jet')); },
    // Geyser yang mengejar langkah pemain
    geyser(e, a, f) { for (let i = 0; i < 4 + f * 2; i++) nanti(e, i * 0.24, () => { const q = ahead(0.45); hazard(e, 'air', q.x, q.y, 50, 0.75, 26); }); },
    // Jalur geyser merambat lurus ke arah pemain
    ombak(e, a, f) { for (const o of f > 1 ? [-0.42, 0, 0.42] : [0]) for (let i = 1; i <= 10; i++) hazard(e, 'air', e.x + Math.cos(a + o) * i * 72, e.y + Math.sin(a + o) * i * 72, 46, 0.55 + i * 0.09, 26); },
    // Menyedot pemain mendekat, lalu meledak
    pusaran(e, a, f) { e.pull = 2.3; hazard(e, 'air', e.x, e.y, 215, 2.3, 40); if (f > 1) nanti(e, 2.4, () => ringShot(e, 16, 0, 220, 20, '#74b9ff', 10, 'water_jet')); },

    batu(e, a, f) { for (let i = 0; i < 1 + (f > 1); i++) nanti(e, i * 0.6, () => volley(e, 2 + f, toPlayer(e), 0.6, 215, 30, '#795548', 17, 'boulder', 1)); },
    gempa(e, a, f) { doShake(6, 0.3); for (let i = 0; i < f; i++) nanti(e, i * 0.55, () => ringShot(e, 12, i * 0.26, 210, 24, '#d69e2e', 11, 'boulder')); },
    // Tombak bumi mengepung, menyisakan satu celah
    tombak(e, a, f) { const g = rng(0, 6.28), q = ahead(0.2); for (let i = 0; i < 9; i++) hazard(e, 'tanah', q.x + Math.cos(g + i * 0.62) * 105, q.y + Math.sin(g + i * 0.62) * 105, 42, 0.75, 28); nanti(e, 0.45, () => hazard(e, 'tanah', q.x, q.y, 62, 0.7, 34)); if (f > 2) nanti(e, 1, () => JURUS.tombak(e, a, 1)); },
    // Melompat ke arah pemain dan menghantam tanah
    lompat(e, a, f) { const q = ahead(0.5), p = nearFree(q.x, q.y, 17); e.leap = { t: 0, d: 1.05, x0: e.x, y0: e.y, x1: p.x, y1: p.y, n: f }; hazard(e, 'tanah', p.x, p.y, 145, 1.05, 42); },
    // Retakan menyebar ke segala arah
    retak(e, a, f) { const n = f > 2 ? 8 : f > 1 ? 6 : 4; for (let k = 0; k < n; k++) for (let i = 1; i <= 8; i++) { const b = a + k / n * 6.2832; hazard(e, 'tanah', e.x + Math.cos(b) * i * 74, e.y + Math.sin(b) * i * 74, 40, 0.65 + i * 0.07, 30); } },

    sambar(e, a, f) { for (let i = 0; i < 6 + f * 2; i++) nanti(e, i * 0.17, () => { const q = ahead(0.4); hazard(e, 'petir', q.x + rng(-22, 22), q.y + rng(-22, 22), 44, 0.62, 30); }); },
    pantul(e, a, f) { for (let i = 0; i < (f > 1 ? 2 : 1); i++) nanti(e, i * 0.45, () => ringShot(e, 11 + f, i * 0.2, 240, 20, '#9b59b6', 9, 'spark', 2)); },
    plasma(e, a, f) { for (let i = 0; i < 2 + f; i++) nanti(e, i * 0.28, () => volley(e, 3, toPlayer(e), 0.3, 370, 24, '#a29bfe', 9, 'spark')); },
    // Terjangan beruntun
    terjang(e, a, f) { e.dashN = 1 + f; },
    // Kisi petir: pindah ke petak yang aman, lalu pindah lagi
    kisi(e, a, f) { const cx = player.x, cy = player.y, S = 118; for (let k = 0; k < (f > 2 ? 3 : 2); k++) nanti(e, k * 0.85, () => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j + k + 4) % 2 === 0) hazard(e, 'petir', cx + i * S, cy + j * S, 62, 0.85, 32); }); },

    // Peluru berputar
    spiral(e) { e.spiral = 2.6; e.spA = toPlayer(e); },
};
const ELEMENT_OF_MOVE = { jet: 'boss_water', cincin: 'boss_water', geyser: 'boss_water', ombak: 'boss_water', pusaran: 'boss_water', batu: 'boss_earth', gempa: 'boss_earth', tombak: 'boss_earth', lompat: 'boss_earth', retak: 'boss_earth' };
function castBossSkill(e, a) {
    const m = pick(BOSS_MOVES[e.type].filter(k => k !== e.lastMove));
    e.lastMove = m; e.castT = 1;
    SoundSystem.playBossSkill(ELEMENT_OF_MOVE[m] || 'boss_lightning');
    JURUS[m](e, a, e.phaseB);
}
// Masuk fase baru: mengaum, memanggil bantuan, dan menyerang lebih cepat
const HELPERS = { boss_water: ['swarm', 'toad'], boss_earth: ['golem', 'goblin'], boss_lightning: ['skeleton', 'shielded'], boss_final: ['imp', 'wraith', 'shielded'] };
function bossPhase(e, f) {
    e.phaseB = f; e.bossSkillTimer = 0.9;
    ringFx(e.x, e.y, 340, e.color, 0.7); doShake(8, 0.5); SoundSystem.playWaveStart(true);
    const n = f + (e.type === 'boss_water' ? 0 : 3);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28, p = nearFree(e.x + Math.cos(a) * 130, e.y + Math.sin(a) * 130); spawnEnemy(pick(HELPERS[e.type]), p.x, p.y, { isElite: e.final && i < 2 }); }
}
function updateBoss(e, dt, d, direct, go, step) {
    const f = e.hp > e.maxHp * 0.66 ? 1 : e.hp > e.maxHp * 0.33 ? 2 : 3;
    if (f > e.phaseB) bossPhase(e, f);
    // Pertarungan yang berlarut-larut membuat bos makin buas
    e.age += dt; e.rage = 1 + Math.max(0, Math.floor((e.age - 65) / 12)) * 0.12;
    // Raja Ukiran berganti elemen pelindung setelah fase pertama
    if (e.final && f > 1 && (e.elT = (e.elT || 0) - dt) <= 0) { e.elT = 9; e.shieldElement = pick(['1', '2', '3', '4'].filter(k => isElementUnlocked(k) && k !== e.shieldElement)); ringFx(e.x, e.y, 200, ELEMENTS[e.shieldElement].color, 0.5); }

    if (e.leap) {
        const l = e.leap; l.t += dt; const q = Math.min(1, l.t / l.d);
        e.x = lerp(l.x0, l.x1, smooth(q)); e.y = lerp(l.y0, l.y1, smooth(q)); e.h = groundH(e.x, e.y) + Math.sin(q * Math.PI) * 5.5;
        if (q >= 1) { e.leap = null; e.h = groundH(e.x, e.y); doShake(9, 0.4); SoundSystem.playExplosion(true); spawnBurst(e.x, e.y, '#d9c79c', 30, 260, 7, 0.6); ringShot(e, 8 + l.n * 3, 0, 210, 24, '#d69e2e', 11, 'boulder'); }
        return;
    }
    if (e.chargePrep > 0) { e.chargePrep -= dt; e.angle = e.chargeAngle; if (e.chargePrep <= 0) e.chargeActive = 0.42; return; }
    if (e.chargeActive > 0) {
        e.chargeActive -= dt; e.angle = e.chargeAngle; touchPlayer(e, 1.2);
        step(e.chargeAngle, 1150);
        if (Math.random() < 0.8) spawnBurst(e.x, e.y, '#c9a2ff', 3, 90, 5, 0.4);
        return;
    }
    if (e.dashN > 0) { e.dashN--; e.chargePrep = 0.5; e.chargeAngle = Math.atan2(player.y + player.vy * 0.25 - e.y, player.x + player.vx * 0.25 - e.x); return; }
    if (e.spiral > 0) {
        e.spiral -= dt; e.spT = (e.spT || 0) - dt;
        if (e.spT <= 0) { e.spT = 0.1; e.spA += 0.21; ringShot(e, e.phaseB + 2, e.spA, 165, 22, '#ff7a4d', 10, 'ball'); }
        touchPlayer(e); return;
    }
    if (e.pull > 0) {
        e.pull -= dt;
        if (d > 90 && d < 700 && player.dashTimer <= 0) { feet = player.z + 0.12; wallSlide(player, player.x - Math.cos(direct) * 128 * dt, player.y - Math.sin(direct) * 128 * dt, player.bodyRadius); feet = -Infinity; }
        touchPlayer(e); return;
    }
    step(d < 130 ? go + Math.PI : go, e.speed * e.slowFactor * (d < 130 ? 0.4 : d > 240 ? 1.15 : 0.4) * (1 + (f - 1) * 0.18));
    touchPlayer(e);
    e.bossSkillTimer -= dt;
    if (e.bossSkillTimer <= 0) { e.bossSkillTimer = [0, 2.25, 1.8, 1.35][f] * rng(0.9, 1.1) * (e.final ? 0.85 : e.type === 'boss_water' ? 1.12 : 1); castBossSkill(e, direct); if (f > 1 && Math.random() < (f - 1) * 0.3) nanti(e, 0.45, () => { if (!e.leap && !e.dashN && !(e.chargePrep > 0) && !(e.spiral > 0) && !(e.pull > 0)) castBossSkill(e, toPlayer(e)); }); }
    e.castT = Math.max(0, (e.castT || 0) - dt * 1.8);
}

// ─── Efek Stun (Boss punya ketahanan agar tidak bisa dikunci) ─
function applyStun(e, duration) {
    if (!(duration > 0)) return;
    duration *= 1 + sf('lama');
    if (e.isBoss) {
        if (e.stunImmune > 0) return;
        const bossStun = Math.min(0.8, duration * 0.5);
        e.stunTimer = Math.max(e.stunTimer, bossStun);
        e.stunImmune = bossStun + 2.5; // Kebal 2.5 detik setelah stun selesai
        return;
    }
    e.stunTimer = Math.max(e.stunTimer, duration);
}

function spreadBurnFromEnemy(sourceEnemy) {
    const spreadLvl = (typeof player !== 'undefined' && player.burnSpread) ? player.burnSpread : 0;
    if (spreadLvl <= 0) return;
    let count = 0;
    const maxTargets = spreadLvl * 2;
    const range = 105 + spreadLvl * 25;
    for (const other of enemies) {
        if (other.dead || other.id === sourceEnemy.id || other.burnTimer > 0.5) continue;
        if (dist(sourceEnemy, other) <= range) {
            other.burnTimer = Math.max(other.burnTimer, 3.0);
            spawnFire(other.x, other.y - other.radius * 0.5, 4);
            count++;
            if (count >= maxTargets) break;
        }
    }
}


// ─── Kisi ruang: musuh hanya saling dorong dengan tetangga dekat ─
const GRID = 64, gridMap = new Map();
function buildGrid() {
    gridMap.clear();
    for (const e of enemies) {
        if (e.dead) continue;
        const k = ((e.x / GRID) | 0) * 1000 + ((e.y / GRID) | 0);
        const c = gridMap.get(k);
        if (c) c.push(e); else gridMap.set(k, [e]);
    }
}
function separate(e) {
    const cx = (e.x / GRID) | 0, cy = (e.y / GRID) | 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const c = gridMap.get((cx + i) * 1000 + cy + j);
        if (!c) continue;
        for (const o of c) {
            if (o === e || o.dead || (o.ghostT > 0 && !o.isBoss)) continue;
            const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), m = e.radius + o.radius + 3;
            if (d < m && d > 0.01) {
                const p = (m - d) / m * (o.isBoss ? 90 : 46) * (e.isBoss ? 0.1 : 1);
                e.vx += dx / d * p; e.vy += dy / d * p;
            }
        }
    }
}

// Yang terbang melewati batu dan pagar, tetapi memutari pohon, rumah, dan pilar
function flyMove(e, x, y) { feet = DI_ATAS_SEMUA; const ok = wallSlide(e, x, y, e.radius); feet = -Infinity; return ok; }

function touchPlayer(e, mult = 1) {
    // Pemain yang melompat lebih tinggi dari musuh tidak tersentuh
    const up = Math.abs(player.z - e.h);
    if (player.invincible > 0 || up > Math.min(2.2, e.tall * 0.8)) return;
    if (dist(e, player) < player.bodyRadius + e.radius + 3) damagePlayer(e.damage * mult);
}

function updateEnemies(dt) {
    updateNav(dt);
    buildGrid();
    const damp = Math.pow(0.03, dt);
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.dead) { enemies[i] = enemies[enemies.length - 1]; enemies.pop(); continue; }

        e.flash = Math.max(0, e.flash - dt * 7);
        e.born = Math.min(1, e.born + dt * 2.2);
        if (e.stunImmune > 0) e.stunImmune -= dt;

        // Api tetap membakar walaupun musuh sedang stun
        if (e.burnTimer > 0) {
            e.burnTimer -= dt;
            e.burnTick += dt;
            if (e.burnTick >= 0.5) {
                e.burnTick = 0;
                hitEnemy(e, (5 + wave.number * 0.6) * (1 + sf('panas')), '#ff7a3d', { isDot: true, el: '1' });
                spawnFire(e.x, e.y, 2);
                if (player.burnSpread && Math.random() < 0.35) spreadBurnFromEnemy(e);
                if (e.dead) continue;
            }
        }

        e.vx *= damp; e.vy *= damp;
        const dorong = Math.hypot(e.vx, e.vy); if (dorong > 1300) { e.vx *= 1300 / dorong; e.vy *= 1300 / dorong; } // Dorongan bertumpuk tidak melempar musuh sejauh peta
        let g = groundH(e.x, e.y);
        if (e.fly && player.air > 1) g = Math.max(g, player.z - 0.3); // Yang terbang mengejar sampai ke atas batu
        if (e.fly) e.h = lerp(e.h, g, 1 - Math.exp(-dt * 5)); else if (!(e.airT > 0)) { settle(e, dt); g = floorH(e.x, e.y, e.h); }

        if (e.frozen > 0) e.frozen -= dt;
        // Terlempar ke udara oleh mantra Tanah dan angin
        if (e.airT > 0) {
            e.airT -= dt; e.stunTimer = Math.max(0, e.stunTimer - dt);
            const q = Math.min(1, 1 - e.airT / e.airMax); e.airG = e.airG ?? e.h;
            const f = floorH(e.x, e.y, Math.max(e.airG, e.h)); e.airF = f > (e.airF ?? f) ? f : Math.max(f, (e.airF ?? f) - 12 * dt); // Terseret keluar dari pijakan: turun, tidak melompat ke bawah
            e.h = lerp(e.airG, e.airF, q) + Math.sin(q * Math.PI) * 3.4 * Math.sqrt(e.airMax);
            if (e.airT <= 0) { e.h = e.airF; e.airG = e.airF = undefined; spawnBurst(e.x, e.y, '#d9c79c', 6, 110, 4, 0.3); if (e.airDmg) hitEnemy(e, e.airDmg, '#ffe2a0', { isDot: true }); }
            continue;
        }
        if (e.stunTimer > 0 && !e.leap) {
            e.stunTimer -= dt;
            (e.fly ? flyMove : footSlide)(e, e.x + e.vx * dt, e.y + e.vy * dt);
            continue;
        }
        if (e.slowTimer > 0) e.slowTimer -= dt; else e.slowFactor = 1;

        const d = dist(e, player);
        const direct = Math.atan2(player.y - e.y, player.x - e.x);
        const go = steer(e, dt, d, direct);
        e.angle += angleDiff(e.angle, d < 420 ? direct : go) * (1 - Math.exp(-dt * 10));
        // Yang tertinggal berlari lebih cepat untuk menyusul, tidak pernah dipindahkan
        const spd = e.speed * e.slowFactor * Math.min(1, e.born * 1.5) * (1 + clamp((d - 620) / 500, 0, 1.3));
        const step = (a, s) => { if (e.fly) flyMove(e, e.x + (Math.cos(a) * s + e.vx) * dt, e.y + (Math.sin(a) * s + e.vy) * dt); else walk(e, a, s, dt); };
        let anim = spd;

        if (e.isBoss) {
            updateBoss(e, dt, d, direct, go, step);
            if (e.leap || e.dead) { e.phase += dt * 6; continue; }
        } else if (e.ranged) {
            const dir = d < 250 ? -1 : d > 380 ? 1 : 0;
            step(dir < 0 ? go + Math.PI : go, dir ? spd : 0);
            if (!dir) anim = 0;
            e.shootCd -= dt;
            if (e.shootCd <= 0 && d < 620) {
                e.shootCd = e.shootRate; e.castT = 1;
                if (e.type === 'toad') { const q = ahead(0.5); spawnEnemyHazard(q.x, q.y, 46, 1.05, 0.4, e.damage, ...HZ.air); }
                else spawnEnemyProjectile(e.x, e.y, direct + rng(-0.12, 0.12), 190, e.damage, '#c77dff', 8);
            }
            e.castT = Math.max(0, (e.castT || 0) - dt * 2.5);
        } else if (e.type === 'wraith') {
            // Menyambar miring dengan cepat; geraknya terlihat, bukan berpindah seketika
            if (e.lunge > 0) { e.lunge -= dt; step(e.lungeA, 520 * e.slowFactor); touchPlayer(e); if (Math.random() < 0.5) spawnBurst(e.x, e.y, '#9fd8d2', 2, 60, 4, 0.35); e.phase += dt * 12; continue; }
            e.blinkCd -= dt;
            if (e.blinkCd <= 0 && d > 110 && d < 480) { e.lunge = 0.28; e.lungeA = direct + (Math.random() < 0.5 ? 0.55 : -0.55); e.blinkCd = rng(2.8, 4.2); }
            step(go, spd); touchPlayer(e);
        } else if (e.type === 'charger') {
            e.chargeCd -= dt;
            if (e.chargePrep > 0) {
                e.chargePrep -= dt; anim = e.speed * 2.5;
                e.angle = e.chargeAngle;
                if (e.chargePrep <= 0) e.chargeActive = 0.55;
            } else if (e.chargeActive > 0) {
                e.chargeActive -= dt; anim = e.speed * 3;
                e.angle = e.chargeAngle;
                const nx = e.x + Math.cos(e.chargeAngle) * 520 * e.slowFactor * dt, ny = e.y + Math.sin(e.chargeAngle) * 520 * e.slowFactor * dt;
                feet = e.h + 0.15; const tabrak = isWallBox(nx, ny, 16); feet = -Infinity;
                if (tabrak) { e.chargeActive = 0; e.stunTimer = 0.8; doShake(2, 0.1); spawnBurst(e.x, e.y, '#d9c79c', 8, 120, 4, 0.3); }
                else { e.x = nx; e.y = ny; }
                touchPlayer(e, 1.25);
            } else {
                if (e.chargeCd <= 0 && d < 330 && d > 70) { e.chargePrep = 0.65; e.chargeAngle = direct; e.chargeCd = rng(2.6, 3.6); }
                else step(go, spd);
                touchPlayer(e);
            }
        } else if (e.type === 'imp') {
            // Berlari mendekat, menyala, lalu meledak
            if (e.fuse > 0) {
                e.fuse -= dt; anim = 0; e.flash = Math.sin(e.fuse * 40) > 0 ? 1 : 0;
                if (e.fuse <= 0) {
                    SoundSystem.playExplosion(false); ringFx(e.x, e.y, 95, '#ff7a2d', 0.35); spawnBurst(e.x, e.y, '#ff7a2d', 18, 210, 6, 0.5); doShake(3, 0.15);
                    if (d < 95 && Math.abs(player.z - e.h) < 1.5) damagePlayer(e.damage);
                    for (const o of enemies) if (o !== e && !o.dead && !o.isBoss && dist(o, e) < 95) o.burnTimer = Math.max(o.burnTimer, 3);
                    killEnemy(e); continue;
                }
            } else if (d < 62 && Math.abs(player.z - e.h) < 1.6) e.fuse = 0.6;
            else step(go + Math.sin(e.phase * 0.5 + e.id) * 0.3, spd);
        } else if (e.type === 'swarm') {
            step(go + Math.sin(e.phase * 0.7 + e.id) * 0.55, spd); touchPlayer(e);
        } else { step(go, spd); touchPlayer(e); }

        e.phase += dt * (2.5 + anim * 0.075);
        const br = Math.min(17, e.radius);
        feet = e.h + 0.5; const jepit = !e.fly && isWallBox(e.x, e.y, br); feet = -Infinity;
        if (jepit) { const p = nearFree(e.x, e.y, br + 2); e.x = lerp(e.x, p.x, 0.25); e.y = lerp(e.y, p.y, 0.25); }
        // Dua musuh berpapasan di lorong sempit bisa saling mengunci: biarkan sesaat saling menembus
        if (e.ghostT > 0) e.ghostT -= dt;
        else {
            separate(e);
            if (!e.fly && d > 110 && !(e.climbT > 0) && !(e.ranged && d < 400)) {
                const mv = Math.hypot(e.x - (e.ox ?? e.x), e.y - (e.oy ?? e.y));
                e.diamT = mv < spd * dt * 0.25 ? (e.diamT || 0) + dt : 0;
                if (e.diamT > 0.5) { e.diamT = 0; e.ghostT = 0.9; }
            }
        }
        e.ox = e.x; e.oy = e.y;
    }
}
