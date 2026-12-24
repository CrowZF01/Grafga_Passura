// ============================================================
//  PASSURA 3D — js/enemies.js
//  Ukiran hutan yang hidup: 8 musuh, elite, 4 bos, AI & jurus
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

    boss_water:     { name: 'Ocean Lord', hp: 1700, speed: 78, damage: 20, radius: 46, tall: 4.3, color: '#2f9bff', xp: 130, gold: [40, 50], isBoss: true, bossElement: '2' },
    boss_earth:     { name: 'Granite Giant', hp: 6000, speed: 66, damage: 30, radius: 54, tall: 4.8, color: '#c98a35', xp: 260, gold: [60, 75], isBoss: true, bossElement: '3' },
    boss_lightning: { name: 'Thunder Rooster', hp: 13000, speed: 98, damage: 32, radius: 44, tall: 4.6, color: '#a56bff', xp: 420, gold: [80, 100], isBoss: true, bossElement: '4' },
    boss_final:     { name: 'Carved King', hp: 30000, speed: 90, damage: 38, radius: 62, tall: 6.0, color: '#c0352b', xp: 700, gold: [150, 180], isBoss: true, final: true },
};

function spawnEnemy(type, x, y, opts = {}) {
    const t = ENEMY_TYPES[type];
    if (!t || enemies.length > 260) return null;
    const D = DIFF(), wn = Math.max(1, wave.number), over = Math.max(0, wn - 15);
    const hpMult = (t.isBoss ? 1 + over * 0.2 + over ** 2 * 0.012 : 1 + (wn - 1) * 0.15 + (wn - 1) ** 2 * 0.026) * (1 + player.pamali.reduce((s, id) => s + (PAMALI[id].mods.enemyHp || 0), 0)) * D.hp * (1 + player.rakus * 0.12);
    const dmgMult = (t.isBoss ? 1 + over * 0.05 : 0.9 + (wn - 1) * 0.055) * D.dmg;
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
        dead: false, lastX: x, lastY: y, best: 1e9, lost: 0, stuckTimer: 0, steerTimer: 0, steerAngle: 0,
        bossSkillTimer: 2.4, bossSkillIndex: 0, bossDmgScale: dmgMult,
    };
    e.hp = e.maxHp;
    enemies.push(e);
    return e;
}

function pushAway(e, x, y, force) {
    const a = Math.atan2(e.y - y, e.x - x), k = e.isBoss ? 0.25 : 1;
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
            if (!e.immuneT || gameTime - e.immuneT > 0.5) { spawnFloat(e.x, e.y, 'Immune', ELEMENTS[e.shieldElement].glow, 0.9, e.tall); e.immuneT = gameTime; }
            return;
        }
        dmg *= 0.45;
    }
    if (relic('parang') && (e.isBoss || e.isElite)) dmg *= 1 + relic('parang') * 0.25;

    let crit = false;
    if (!meta.isDot && Math.random() < player.critChance) {
        crit = true;
        dmg *= player.critDmg;
        if (hasSet('merah', 2)) e.burnTimer = Math.max(e.burnTimer, 3);
    }
    e.hp -= dmg;
    e.flash = 1;
    if (!meta.isDot || dmg > 12) spawnFloat(e.x, e.y, `${Math.round(dmg)}`, crit ? '#ffe04a' : dmg >= 90 ? '#ff7a4d' : dmg >= 45 ? '#ffc07a' : '#ffffff', crit ? 1.5 : 0.95 + Math.min(0.4, dmg / 400), e.tall);
    spawnBurst(e.x, e.y, crit ? '#ffe04a' : color, crit ? 8 : 4, 120, 4, 0.3);
    if (key && !meta.isDot) onSpellHit(e, meta, dmg);
    if (e.dead) return;
    SoundSystem.playEnemyHit(crit || dmg >= 45);
    if (e.hp <= 0) killEnemy(e, meta);
}

function killEnemy(e, meta) {
    if (e.dead) return;
    e.dead = true;
    wave.kills++; wave.totalKills++;
    player.mana = Math.min(player.maxMana, player.mana + 2);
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
        if (e.bossElement && !isElementUnlocked(e.bossElement)) spawnScroll(e.x, e.y, e.bossElement);
        for (const o of enemies) if (!o.dead && !o.isBoss && dist(o, e) < 380) { o.hp = 0; later(rng(0.05, 0.5), () => killEnemy(o)); }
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
    if (enemyProjectiles.length > 160) enemyProjectiles.shift();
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

        clearance = player.air > 1 ? 5 : 0.8;
        const wall = isWall(p.x, p.y); clearance = 0;
        if (wall) {
            if (p.bounces > 0) {
                p.bounces--;
                const prevX = p.x - Math.cos(p.angle) * p.speed * dt;
                const prevY = p.y - Math.sin(p.angle) * p.speed * dt;
                if (isWall(p.x, prevY)) p.angle = Math.PI - p.angle;
                else p.angle = -p.angle;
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
function castBossSkill(e, directAngle, as = e.type) {
    e.bossSkillIndex = ((e.bossSkillIndex || 0) + 1) % 3;
    const isEnraged = e.hp < e.maxHp * 0.35;
    // Damage skill ikut menguat di Endless (tetap 1x sampai bos terakhir)
    const skillDmg = base => Math.round(base * (e.bossDmgScale || 1));
    SoundSystem.playBossSkill(as);

    if (as === 'boss_water') {
        // Skill Boss Air (elemen Air)
        if (e.bossSkillIndex === 0) {
            doShake(3.0, 0.12);
            const count = isEnraged ? 5 : 3;
            const spread = 0.45;
            for (let k = 0; k < count; k++) {
                const a = directAngle - spread / 2 + (k / Math.max(1, count - 1)) * spread;
                spawnEnemyProjectile(e.x, e.y, a, 280, skillDmg(16), '#0984e3', 9, { visual: 'water_jet' });
            }
        } else if (e.bossSkillIndex === 1) {
            doShake(4.5, 0.2);
            const count = isEnraged ? 12 : 8;
            for (let k = 0; k < count; k++) {
                const a = (k / count) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 190, skillDmg(18), '#74b9ff', 10, { visual: 'water_jet' });
            }
        } else {
            const count = isEnraged ? 3 : 2;
            for (let k = 0; k < count; k++) {
                const offset = k === 0 ? { x: 0, y: 0 } : { x: rng(-60, 60), y: rng(-60, 60) };
                spawnEnemyHazard(player.x + offset.x, player.y + offset.y, 42, 0.95, 0.5, skillDmg(26), 'water_geyser', '#0984e3', '#74b9ff');
            }
        }
    } else if (as === 'boss_earth') {
        // Skill Boss Tanah (elemen Tanah)
        if (e.bossSkillIndex === 0) {
            doShake(4.0, 0.15);
            const count = isEnraged ? 3 : 2;
            const spread = 0.35;
            for (let k = 0; k < count; k++) {
                const a = directAngle - spread / 2 + (k / Math.max(1, count - 1)) * spread;
                spawnEnemyProjectile(e.x, e.y, a, 200, skillDmg(28), '#795548', 16, { visual: 'boulder' });
            }
        } else if (e.bossSkillIndex === 1) {
            doShake(6.0, 0.25);
            spawnBurst(e.x, e.y, '#b7791f', 24, 180, 6, 0.5);
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 240, skillDmg(22), '#d69e2e', 10, { visual: 'boulder' });
            }
        } else {
            const count = isEnraged ? 4 : 3;
            for (let k = 0; k < count; k++) {
                const a = rng(0, Math.PI * 2);
                const d = rng(40, 110);
                spawnEnemyHazard(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 40, 0.9, 0.45, skillDmg(30), 'earth_spike', '#b7791f', '#d69e2e');
            }
        }
    } else if (as === 'boss_lightning') {
        // Skill Boss Petir (elemen Petir)
        if (e.bossSkillIndex === 0) {
            const count = isEnraged ? 4 : 3;
            for (let k = 0; k < count; k++) {
                const offset = k === 0 ? { x: 0, y: 0 } : { x: rng(-75, 75), y: rng(-75, 75) };
                spawnEnemyHazard(player.x + offset.x, player.y + offset.y, 38, 0.8, 0.4, skillDmg(30), 'lightning_strike', '#9b59b6', '#a29bfe');
            }
        } else if (e.bossSkillIndex === 1) {
            doShake(3.5, 0.15);
            const count = isEnraged ? 12 : 8;
            for (let k = 0; k < count; k++) {
                const a = (k / count) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 270, skillDmg(18), '#9b59b6', 8, { visual: 'spark', bounces: 2 });
            }
        } else {
            doShake(4.0, 0.15);
            for (let k = -1; k <= 1; k++) {
                spawnEnemyProjectile(e.x, e.y, directAngle + k * 0.22, 380, skillDmg(24), '#a29bfe', 9, { visual: 'spark' });
            }
        }
    }
}

// ─── Efek Stun (Boss punya ketahanan agar tidak bisa dikunci) ─
function applyStun(e, duration) {
    if (!(duration > 0)) return;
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
            if (o === e || o.dead) continue;
            const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), m = e.radius + o.radius + 3;
            if (d < m && d > 0.01) {
                const p = (m - d) / m * (o.isBoss ? 90 : 46) * (e.isBoss ? 0.1 : 1);
                e.vx += dx / d * p; e.vy += dy / d * p;
            }
        }
    }
}

function flyMove(e, x, y) { e.x = clamp(x, TILE * 4.5, WORLD_W - TILE * 4.5); e.y = clamp(y, TILE * 4.5, WORLD_H - TILE * 4.5); return true; }

function touchPlayer(e, mult = 1) {
    // Pemain yang melompat lebih tinggi dari musuh tidak tersentuh
    const up = e.fly ? Math.abs(player.z - e.h) : player.air;
    if (player.invincible > 0 || up > Math.min(2.2, e.tall * 0.8)) return;
    if (dist(e, player) < player.bodyRadius + e.radius + 3) damagePlayer(e.damage * mult);
}

function updateEnemies(dt) {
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
                hitEnemy(e, 5 + wave.number * 0.6, '#ff7a3d', { isDot: true });
                spawnFire(e.x, e.y, 2);
                if (player.burnSpread && Math.random() < 0.35) spreadBurnFromEnemy(e);
                if (e.dead) continue;
            }
        }

        e.vx *= damp; e.vy *= damp;
        let g = groundH(e.x, e.y);
        if (e.fly && player.air > 1) g = Math.max(g, player.z - 0.3); // Yang terbang mengejar sampai ke atas batu
        e.h = lerp(e.h, g, 1 - Math.exp(-dt * (e.fly ? 5 : 14)));

        if (e.stunTimer > 0) {
            e.stunTimer -= dt;
            wallSlide(e, e.x + e.vx * dt, e.y + e.vy * dt, e.radius);
            continue;
        }
        if (e.slowTimer > 0) e.slowTimer -= dt; else e.slowFactor = 1;

        const d = dist(e, player);
        // Musuh yang tertinggal jauh dipindahkan mendekat supaya tekanan terjaga
        // Begitu juga yang tersangkut: 7 detik tidak makin dekat berarti salah jalan
        if (d < e.best - 25 || d < 300) { e.best = d; e.lost = 0; } else e.lost += dt;
        if ((d > 1250 && !e.isBoss) || e.lost > 7) {
            const p = getSpawnPos();
            e.x = p.x; e.y = p.y; e.h = groundH(p.x, p.y); e.born = 0; e.lost = 0; e.best = 1e9;
            continue;
        }

        const direct = Math.atan2(player.y - e.y, player.x - e.x);
        const moved = Math.hypot(e.x - e.lastX, e.y - e.lastY);
        e.lastX = e.x; e.lastY = e.y;
        const holding = (e.ranged && d > 250 && d < 380) || e.chargePrep > 0;
        if (moved < e.speed * e.slowFactor * dt * 0.25 && !holding) e.stuckTimer += dt;
        else e.stuckTimer = Math.max(0, e.stuckTimer - dt * 2.5);
        if (e.stuckTimer > 0.18) {
            const side = e.id % 2 ? -1 : 1;
            e.steerAngle = direct + side * 1.3;
            for (const off of [side * 1.1, -side * 1.1, side * 1.7, -side * 1.7]) {
                if (!isWallBox(e.x + Math.cos(direct + off) * 40, e.y + Math.sin(direct + off) * 40, Math.min(17, e.radius))) { e.steerAngle = direct + off; break; }
            }
            e.steerTimer = 0.55; e.stuckTimer = 0;
        }
        if (e.steerTimer > 0) e.steerTimer -= dt;
        const go = e.steerTimer > 0 ? e.steerAngle : direct;
        e.angle += angleDiff(e.angle, direct) * (1 - Math.exp(-dt * 10));
        const spd = e.speed * e.slowFactor * Math.min(1, e.born * 1.5);
        const step = (a, s) => (e.fly ? flyMove : wallSlide)(e, e.x + (Math.cos(a) * s + e.vx) * dt, e.y + (Math.sin(a) * s + e.vy) * dt, e.radius);
        let anim = spd;

        if (e.isBoss) {
            const rage = e.hp < e.maxHp * 0.35;
            step(d < 150 ? go + Math.PI : go, spd * (d < 150 ? 0.4 : d > 260 ? 1 : 0.35) * (rage ? 1.3 : 1));
            touchPlayer(e);
            e.bossSkillTimer -= dt;
            if (e.bossSkillTimer <= 0) {
                e.bossSkillTimer = (rage ? rng(1.6, 2.2) : rng(2.5, 3.2)) * (e.final ? 0.8 : 1);
                e.castT = 1;
                castBossSkill(e, direct, e.final ? pick(['boss_water', 'boss_earth', 'boss_lightning']) : e.type);
            }
            e.castT = Math.max(0, (e.castT || 0) - dt * 1.8);
        } else if (e.ranged) {
            const dir = d < 250 ? -1 : d > 380 ? 1 : 0;
            step(dir < 0 ? go + Math.PI : go, dir ? spd : 0);
            if (!dir) anim = 0;
            e.shootCd -= dt;
            if (e.shootCd <= 0 && d < 620) {
                e.shootCd = e.shootRate; e.castT = 1;
                spawnEnemyProjectile(e.x, e.y, direct + rng(-0.12, 0.12), 190, e.damage, '#c77dff', 8);
            }
            e.castT = Math.max(0, (e.castT || 0) - dt * 2.5);
        } else if (e.type === 'wraith') {
            e.blinkCd -= dt;
            if (e.blinkCd <= 0 && d > 110 && d < 480) {
                const a = direct + (Math.random() < 0.5 ? 0.55 : -0.55), l = rng(110, 160);
                const tx = e.x + Math.cos(a) * l, ty = e.y + Math.sin(a) * l;
                if (tx > 200 && ty > 200 && tx < WORLD_W - 200 && ty < WORLD_H - 200) {
                    spawnBurst(e.x, e.y, '#9fd8d2', 8, 110, 5, 0.35);
                    e.x = tx; e.y = ty; e.h = groundH(tx, ty);
                    spawnBurst(tx, ty, '#ffffff', 8, 110, 5, 0.35);
                    e.blinkCd = rng(2.8, 4.2);
                } else e.blinkCd = 0.6;
            }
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
                if (isWallBox(nx, ny, 16)) { e.chargeActive = 0; e.stunTimer = 0.8; doShake(2, 0.1); spawnBurst(e.x, e.y, '#d9c79c', 8, 120, 4, 0.3); }
                else { e.x = nx; e.y = ny; }
                touchPlayer(e, 1.25);
            } else {
                if (e.chargeCd <= 0 && d < 330 && d > 70) { e.chargePrep = 0.65; e.chargeAngle = direct; e.chargeCd = rng(2.6, 3.6); }
                else step(go, spd);
                touchPlayer(e);
            }
        } else if (e.type === 'swarm') {
            step(go + Math.sin(e.phase * 0.7 + e.id) * 0.55, spd); touchPlayer(e);
        } else { step(go, spd); touchPlayer(e); }

        e.phase += dt * (2.5 + anim * 0.075);
        const br = Math.min(17, e.radius);
        if (!e.fly && isWallBox(e.x, e.y, br)) { const p = nearFree(e.x, e.y, br + 2); e.x = lerp(e.x, p.x, 0.25); e.y = lerp(e.y, p.y, 0.25); }
        separate(e);
    }
}
