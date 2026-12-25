// ============================================================
//  PASSURA 3D — js/player.js
//  Penyihir: gerak, lompat, dash, bidik, stat, gulungan & XP
// ============================================================

const player = {};

function resetPlayer() {
    const h = HERO(), kedua = secondEl();
    Object.assign(player, {
        x: WORLD_W / 2, y: WORLD_H / 2 + 60, z: 0, vz: 0, air: 0, grounded: true, jumpsUsed: 0, fallFrom: 0,
        vx: 0, vy: 0, angle: -Math.PI / 2, face: -Math.PI / 2, bodyRadius: 15,
        hero: h.id, skillCd: 0, skillMax: 1, guardT: 0, buka: unlockTimes([h.el, kedua]),
        hp: h.hp, mana: 100, shield: 0, shieldWait: 0,
        queue: [], lastRecipe: null, castCooldown: 0, castCooldownMax: 0.34, castAnim: 0,
        invincible: 0, hurtFlash: 0, dashTimer: 0, dashCooldown: 0, dashDirX: 1, dashDirY: 0, dashHit: new Set(),
        walkPhase: 0, isMoving: false, moveBlend: 0,
        level: 1, xp: 0, nextXp: xpNeed(1), gold: 0, chestsOpened: 0, revived: false,
        unlockedElements: { [h.el]: true, [kedua]: true },
        ukiran: {}, spellMods: {}, spellUse: {}, sisip: {}, sisipT: {}, aturan: {}, reaksi: {}, gerak: {}, pamali: [], relics: {},
        irama: [], lastOrder: null, queueT: 0, lemparT: -9, rakus: 0, highT: 0, inWater: false,
        relicClock: 0, killCounter: 0, sifat: {}, strain: { key: null, n: 0, t: -9 }, killMana: 8, kerasT: 0, nApi: 0, nKilat: 0, lavaT: 0,
    });
    recomputeStats();
    player.hp = player.maxHp;
    player.mana = player.maxMana;
}

// ─── Semua stat dihitung ulang dari ukiran, altar, relik & pamali ─
function ukVal(id) { return player.ukiran[id] ? player.ukiran[id].val : 0; }
// Kekuatan kartu elemen yang dimiliki, 0 bila belum punya
const sf = id => player.sifat[id] ? SIFAT[id].base * aktifMult(player.sifat[id]) : 0;
function relic(id) { return player.relics[id] || 0; }
function setLevel(warna) {
    let n = 0;
    for (const id in player.ukiran) if (UKIRAN[id].warna === warna) n += player.ukiran[id].lv;
    return n;
}
function hasSet(warna, tier) { return setLevel(warna) >= SET_STEPS[tier - 1]; }

function recomputeStats() {
    const p = player, oldHp = p.maxHp || 0, oldMana = p.maxMana || 0;
    const pm = k => p.pamali.reduce((s, id) => s + (PAMALI[id].mods[k] || 0), 0);

    p.damageMult = (1 + ukVal('barre') + (hasSet('merah', 1) ? 0.15 : 0)) * (1 + pm('dmg'));
    p.critChance = Math.max(0, Math.min(0.85, 0.05 + ukVal('londong') + pm('crit')));
    p.critDmg = 2 + ukVal('dadu');
    p.echo = Math.min(0.5, ukVal('sussuk'));
    p.maxHp = Math.round((HEROES[p.hero].hp + ukVal('tedong') + (hasSet('putih', 1) ? 30 : 0)) * (1 + pm('hp')));
    p.armor = clamp(ukVal('salabi') + relic('sarung') * 0.06 + pm('armor'), -0.5, 0.65);
    p.shieldMax = ukVal('tutu');
    p.hpRegen = ukVal('lolo');
    p.xpMult = 1 + ukVal('ulu') + pm('xp') + p.rakus * 0.15;
    p.maxMana = Math.round(100 + ukVal('limbongan') * 8);
    p.manaRegen = (10 + ukVal('limbongan') + relic('kopi') * 1.2) * (1 + pm('regen'));
    p.luck = ukVal('doti') + relic('kandaure') * 10 + (hasSet('kuning', 1) ? 20 : 0) + pm('luck') + p.rakus * 10 + DIFF().luck;
    p.speed = 232 * HEROES[p.hero].speed * (1 + ukVal('lamban') + relic('kopi') * 0.06 + pm('speed'));
    p.cdrMult = Math.max(0.45, (1 - ukVal('mokki')) * (1 - Math.min(0.4, relic('jampasir') * 0.06)) * (hasSet('hitam', 1) ? 0.9 : 1) * (1 + pm('cd')));
    p.aoeMult = 1 + ukVal('tangke');
    p.pickupRadius = 140 + relic('magnet') * 60;
    p.goldMult = (1 + pm('gold')) * DIFF().gold;
    p.bonusPierce = relic('tombak');
    p.bonusChain = relic('kawat');
    p.burnSpread = relic('jimat') + (p.sifat.menyebar || 0);
    p.maxJumps = 1 + relic('bulu') + pm('jump');
    p.dashCdMax = Math.max(1, 2.6 - relic('tanduk') * 0.15);

    // Naiknya batas maksimum ikut menambah isi saat ini
    if (p.maxHp > oldHp && oldHp) p.hp += p.maxHp - oldHp;
    if (p.maxMana > oldMana && oldMana) p.mana += p.maxMana - oldMana;
    p.hp = Math.min(p.hp, p.maxHp);
    p.mana = Math.min(p.mana, p.maxMana);
    p.maxQueue = p.aturan.bumbu ? 4 : 3;
}

// ─── Elemen & racikan ────────────────────────────────────────
function isElementUnlocked(k) { return !!player.unlockedElements[k]; }

function queueElement(k) {
    if (!isElementUnlocked(k)) {
        UI.toast(`${ELEMENTS[k].name} is locked. Beat the ${player.buka[k]} boss.`, 'warn');
        SoundSystem.playError();
        return;
    }
    if (player.queue.length >= player.maxQueue) { SoundSystem.playError(); return; }
    if (!player.queue.length) player.queueT = gameTime;
    player.queue.push(k);
    SoundSystem.playElementSelect(k, player.queue.length);
}
function repeatRecipe() {
    if (!player.lastOrder) { SoundSystem.playError(); return; }
    player.queue = player.lastOrder.slice(0, player.maxQueue);
    player.queueT = 0; // Tangan Kilat hanya untuk racikan tangan sendiri
    SoundSystem.playElementSelect(player.queue[player.queue.length - 1], player.queue.length);
}

// Q: hapus elemen terakhir. Dengan aturan Lempar Elemen, ia menjadi mantra gratis.
function dropElement() {
    const p = player;
    if (!p.queue.length) return;
    const k = p.queue.pop();
    SoundSystem.playElementRemove();
    if (!p.aturan.lempar || gameTime - p.lemparT < 0.35) return;
    p.lemparT = gameTime; p.castAnim = 1;
    castOnce(RECIPES[k], 'left', k, { mult: 0.8 });
}

function unlockElement(key) {
    if (player.unlockedElements[key]) return;
    player.unlockedElements[key] = true;
    cardState.baru = key; // Kartu berikutnya memperkenalkan elemen ini
    player.hp = Math.min(player.maxHp, player.hp + 35);
    player.mana = player.maxMana;
    const el = ELEMENTS[key];
    SoundSystem.playScrollUnlock();
    UI.banner(`${el.name} unlocked`, `Press ${key} to use it.`, el.color, 4);
    spawnBurst(player.x, player.y, el.color, 40, 230, 7, 0.8);
    spawnBurst(player.x, player.y, '#ffffff', 18, 150, 4, 0.5);
    doShake(6, 0.35);
}

// ─── Gulungan elemen dari bos ────────────────────────────────
const scrolls = [];
function spawnScroll(x, y, key) {
    ({ x, y } = nearFree(x, y, 24)); // Jangan jatuh di dalam pohon atau rumah
    scrolls.push({ x, y, key, color: ELEMENTS[key].color, t: 0, homing: false, speed: 160, collected: false });
    SoundSystem.playScrollDrop();
}
function updateScrolls(dt) {
    for (let i = scrolls.length - 1; i >= 0; i--) {
        const s = scrolls[i];
        s.t += dt;
        const d = dist(s, player);
        if (d < player.pickupRadius || s.t > 15) s.homing = true; // Lama tidak diambil: gulungan yang mendatangi pemain
        if (s.homing) {
            const a = Math.atan2(player.y - s.y, player.x - s.x);
            s.speed += dt * 620;
            s.x += Math.cos(a) * Math.min(d, s.speed * dt);
            s.y += Math.sin(a) * Math.min(d, s.speed * dt);
        }
        if (d < player.bodyRadius + 24) {
            s.collected = true;
            unlockElement(s.key);
            scrolls.splice(i, 1);
        }
    }
}

// ─── Menerima damage ─────────────────────────────────────────
function damagePlayer(amount) {
    const p = player;
    if (gameState !== 'playing' || p.invincible > 0) return;
    amount *= (1 - p.armor) * (p.kerasT > 0 ? 1 - sf('keras') : 1) * (p.guardT > 0 ? 0.5 : 1);
    p.shieldWait = 6;
    p.invincible = 0.75;
    // Setiap terkena pukulan, musuh terdekat terhempas supaya ada celah kabur
    for (const e of enemies) if (!e.dead && dist(e, p) < 95 + e.radius) pushAway(e, p.x, p.y, 330);
    if (p.shield > 0) {
        const s = Math.min(p.shield, amount);
        p.shield -= s; amount -= s;
        spawnBurst(p.x, p.y, '#f3e9d2', 12, 130, 4, 0.35);
    }
    if (amount > 0.5) {
        p.hp -= amount;
        p.hurtFlash = 1;
        spawnFloat(p.x, p.y, `-${Math.round(amount)}`, '#ff5a4d', 1.3);
        spawnBurst(p.x, p.y, '#ff4b3a', 14, 120, 5, 0.45);
        doShake(6.5, 0.25);
    }
    if (p.hp <= 0) {
        if (hasSet('putih', 2) && !p.revived) {
            p.revived = true;
            p.hp = p.maxHp * 0.4;
            p.invincible = 2.5;
            UI.banner('Revived', '', '#f3e9d2', 3.5);
            for (const e of enemies) if (!e.dead && dist(e, p) < 260) pushAway(e, p.x, p.y, 620);
            spawnBurst(p.x, p.y, '#ffffff', 50, 300, 7, 0.9);
            SoundSystem.playScrollUnlock();
            return;
        }
        p.hp = 0;
        endRun();
    } else SoundSystem.playPlayerHit();
}
function healPlayer(n, show = true) {
    const h = Math.min(n, player.maxHp - player.hp);
    if (h <= 0) return;
    player.hp += h;
    if (show && h >= 1) spawnFloat(player.x, player.y, `+${Math.round(h)}`, '#7ee787', 1);
}

// ─── Lompat & dash ───────────────────────────────────────────
function playerJump() {
    const p = player;
    if (!p.grounded && p.coyote <= 0 && p.jumpsUsed === 0) p.jumpsUsed = 1;
    if (p.jumpsUsed >= p.maxJumps) { p.jumpBuffer = 0.13; return; }
    p.vz = p.jumpsUsed ? 9.6 : 10.2;
    p.jumpsUsed++;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0;
    SoundSystem.playJump();
    spawnBurst(p.x, p.y, '#e9d9b0', 7, 90, 4, 0.3);
}

function moveInput() {
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1;
    const l = Math.hypot(f, s);
    if (!l) return null;
    const c = Math.cos(look.yaw), n = Math.sin(look.yaw);
    return { x: (c * f - n * s) / l, y: (n * f + c * s) / l };
}

function triggerDash() {
    const p = player;
    if (p.dashTimer > 0) return;
    if (p.dashCooldown > 0) { SoundSystem.playError(); return; }
    const m = moveInput() || { x: Math.cos(look.yaw), y: Math.sin(look.yaw) };
    p.dashDirX = m.x; p.dashDirY = m.y;
    p.dashTimer = 0.18; p.dashSpeed = 0;
    p.dashCooldown = p.dashCdMax;
    p.invincible = Math.max(p.invincible, 0.3);
    p.dashHit.clear();
    onDash();
    if (p.vz < 0) p.vz = 0;
    SoundSystem.playDash();
    spawnBurst(p.x, p.y, '#f6d37a', 12, 140, 4, 0.32);
    doShake(2, 0.09);
}

// ─── Pembaruan tiap frame ────────────────────────────────────
function updatePlayer(dt) {
    const p = player;
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.castCooldown = Math.max(0, p.castCooldown - dt);
    p.castAnim = Math.max(0, p.castAnim - dt * 3.2);
    p.invincible = Math.max(0, p.invincible - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt * 2.5);
    p.coyote = Math.max(0, (p.coyote || 0) - dt);
    p.jumpBuffer = Math.max(0, (p.jumpBuffer || 0) - dt);
    p.mana = Math.min(p.maxMana, p.mana + p.manaRegen * dt);
    if (p.hpRegen > 0) p.hp = Math.min(p.maxHp, p.hp + p.hpRegen * dt);
    p.killMana = Math.min(8, p.killMana + dt * 8);
    p.kerasT = Math.max(0, p.kerasT - dt);
    p.guardT = Math.max(0, p.guardT - dt);
    p.skillCd = Math.max(0, p.skillCd - dt);
    p.shieldWait = Math.max(0, p.shieldWait - dt);
    if (p.shield > p.shieldMax) p.shield = Math.max(p.shieldMax, p.shield - dt * 1.5);
    else if (p.shieldWait <= 0 && p.shield < p.shieldMax) p.shield = Math.min(p.shieldMax, p.shield + p.shieldMax * 0.5 * dt);

    feet = p.z + 0.12;
    const m = moveInput(), xa = p.x, ya = p.y;
    if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        onDashStep(dt);
        const s = p.dashSpeed || 780;
        wallSlide(p, p.x + p.dashDirX * s * dt, p.y + p.dashDirY * s * dt, p.bodyRadius);
        p.vx = p.dashDirX * p.speed * 1.25; p.vy = p.dashDirY * p.speed * 1.25;
        if (relic('tanduk')) for (const e of enemies) {
            if (e.dead || p.dashHit.has(e.id) || dist(e, p) > e.radius + 34) continue;
            p.dashHit.add(e.id);
            hitEnemy(e, 45 * relic('tanduk'), '#f3e9d2');
            pushAway(e, p.x, p.y, 420);
        }
    } else {
        // Percepatan halus; di udara kendali lebih licin supaya momentum terasa
        const k = 1 - Math.exp(-dt * (p.grounded ? 14 : 4.5));
        let sp = p.speed;
        if (p.grounded && m) { // Mendaki terjal melambat, menuruni bukit mempercepat
            const rise = (groundH(p.x + m.x * 18, p.y + m.y * 18) - groundH(p.x - m.x * 6, p.y - m.y * 6)) / 0.75;
            if (p.air < 0.3) sp *= rise > 0 ? Math.max(0.55, 1 - Math.max(0, rise - 0.35) * 0.55) : Math.min(1.25, 1 - rise * 0.25);
        }
        p.vx = lerp(p.vx, m ? m.x * sp : 0, k);
        p.vy = lerp(p.vy, m ? m.y * sp : 0, k);
        const ox = p.x, oy = p.y;
        wallSlide(p, p.x + p.vx * dt, p.y + p.vy * dt, p.bodyRadius);
        if (Math.hypot(p.x - ox, p.y - oy) < 0.2 * Math.hypot(p.vx, p.vy) * dt) { p.vx *= 0.5; p.vy *= 0.5; }
    }
    // Jaga-jaga bila terjepit di dalam penghalang
    if (isWallBox(p.x, p.y, p.bodyRadius)) { const q = nearFree(p.x, p.y, p.bodyRadius + 1); p.x = lerp(p.x, q.x, 0.3); p.y = lerp(p.y, q.y, 0.3); }
    feet = -Infinity;
    p.isMoving = !!m;
    // Ayunan kaki mengikuti laju yang sebenarnya: menabrak dinding berarti kaki ikut melambat
    const laju = Math.min(1.3, Math.hypot(p.x - xa, p.y - ya) / (p.speed * dt || 1));
    p.moveBlend = lerp(p.moveBlend, p.grounded && p.dashTimer <= 0 ? Math.min(1, laju * 1.4) : 0, 1 - Math.exp(-dt * 12));
    p.walkPhase += dt * p.speed * 0.052 * Math.max(0.35, laju);

    // Gerak vertikal
    const floor = floorH(p.x, p.y, p.z);
    if (p.grounded) {
        if (p.z - floor > 0.42) { p.grounded = false; p.vz = 0; p.coyote = 0.1; p.fallFrom = p.z; }
        else p.z = Math.max(floor - 0.12, lerp(p.z, floor, 1 - Math.exp(-dt * 26))); // Kaki tidak tenggelam di lereng terjal
    }
    if (!p.grounded) {
        p.vz -= 27 * dt * (p.vz < 0 ? 1.15 : 1);
        p.z += p.vz * dt;
        if (p.vz > 0 && p.z < floor) p.z = floor; // Melompat ke arah tanjakan: kaki tetap di atas tanah
        p.fallFrom = Math.max(p.fallFrom, p.z);
        if (p.z <= floor && p.vz <= 0) {
            const drop = p.fallFrom - floor;
            p.z = floor; p.vz = 0; p.grounded = true; p.jumpsUsed = 0; p.fallFrom = p.z;
            p.landT = 1;
            onLand(drop);
            if (drop > 0.8) {
                spawnBurst(p.x, p.y, '#d9c79c', 8, 110, 4, 0.3);
                if (relic('gong')) {
                    const r = 110 + relic('gong') * 25;
                    ringFx(p.x, p.y, r, '#f0b84a', 0.4);
                    doShake(4, 0.15);
                    SoundSystem.playExplosion(false);
                    for (const e of enemies) if (!e.dead && dist(e, p) < r + e.radius) { hitEnemy(e, (30 + drop * 12) * relic('gong'), '#f0b84a'); pushAway(e, p.x, p.y, 300); }
                }
            }
            if (p.jumpBuffer > 0) playerJump();
        }
    } else p.fallFrom = p.z;
    p.landT = Math.max(0, (p.landT || 0) - dt * 5);
    p.air = Math.max(0, p.z - groundH(p.x, p.y));

    // Arah badan: ikut gerak, tetapi menghadap bidikan saat merapal
    p.angle = Math.atan2(mouse.y - p.y, mouse.x - p.x);
    const want = p.castAnim > 0.05 || !m ? (p.castAnim > 0.05 ? p.angle : p.face) : Math.atan2(m.y, m.x);
    p.face += angleDiff(p.face, want) * (1 - Math.exp(-dt * 14));

    if (mouse.leftPending) { if (p.castCooldown <= 0) castSpell('left'); mouse.leftPending = false; }
    if (mouse.rightPending) { if (p.castCooldown <= 0) castSpell('right'); mouse.rightPending = false; }

    updateRelics(dt);
}

// ─── Kristal XP & orb penyembuh ──────────────────────────────
const xpGems = [];
const healOrbs = [];
function spawnXpGem(x, y, value, gold = 0) {
    const a = rng(0, Math.PI * 2), s = rng(40, 120);
    if (xpGems.length > 260) { // Gabungkan ke kristal lama agar layar tidak penuh
        const g = pick(xpGems); g.value += value; g.gold += gold; return;
    }
    xpGems.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, value, gold, t: rng(0, 6), homing: false, speed: 200, pop: 1 });
}
function spawnHealOrb(x, y, amount = 14) {
    healOrbs.push({ x, y, amount, t: rng(0, 6), life: 28, homing: false, speed: 180 });
}
function updatePickups(dt) {
    const p = player;
    const pull = (o, d, r) => {
        if (d < r) o.homing = true;
        if (!o.homing) return;
        const a = Math.atan2(p.y - o.y, p.x - o.x);
        o.speed += dt * 900;
        const s = Math.min(d, o.speed * dt);
        o.x += Math.cos(a) * s; o.y += Math.sin(a) * s;
    };
    for (let i = xpGems.length - 1; i >= 0; i--) {
        const g = xpGems[i];
        g.t += dt; g.pop = Math.max(0, g.pop - dt * 2.4);
        g.vx *= Math.pow(0.03, dt); g.vy *= Math.pow(0.03, dt);
        g.x += g.vx * dt; g.y += g.vy * dt;
        const d = dist(g, p);
        pull(g, d, p.pickupRadius);
        if (d < 26) {
            SoundSystem.playXpPickup(g.value);
            player.gold += g.gold;
            xpGems.splice(i, 1);
            addPlayerXp(g.value);
        }
    }
    for (let i = healOrbs.length - 1; i >= 0; i--) {
        const o = healOrbs[i];
        o.t += dt; o.life -= dt;
        if (o.life <= 0) { healOrbs.splice(i, 1); continue; }
        const d = dist(o, p);
        if (p.hp < p.maxHp) pull(o, d, p.pickupRadius * 0.85); else o.homing = false;
        if (d < 28 && p.hp < p.maxHp) {
            healPlayer(o.amount);
            SoundSystem.playHealPickup();
            healOrbs.splice(i, 1);
        }
    }
}

// Sekitar 20 level dalam 10 menit: lebih jarang, tetapi tiap kartu terasa
function xpNeed(lv) { return Math.floor(24 * Math.pow(1.27, lv - 1) + (lv - 1) * 44); }
let pendingLevelUps = 0;
function addPlayerXp(amount) {
    const p = player;
    p.xp += amount * p.xpMult;
    while (p.xp >= p.nextXp) {
        p.xp -= p.nextXp;
        p.level++;
        p.nextXp = xpNeed(p.level);
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15);
        p.mana = Math.min(p.maxMana, p.mana + p.maxMana * 0.5);
        pendingLevelUps++;
        SoundSystem.playLevelUp();
        spawnBurst(p.x, p.y, '#f6c445', 30, 200, 6, 0.7);
        ringFx(p.x, p.y, 120, '#f6c445', 0.5);
    }
}

// ─── Interaksi: peti, altar, kendi ───────────────────────────
function chestPrice() { return Math.round(30 * Math.pow(1.24, player.chestsOpened)); }

let nearby = null; // Benda yang bisa diinteraksi saat ini (untuk petunjuk di HUD)
function updateInteractables(dt) {
    const p = player;
    nearby = null;
    for (const c of props.chests) {
        c.born = Math.min(1, c.born + dt * 2);
        if (c.opened) { c.openT = Math.min(1, c.openT + dt * 3); continue; }
        if (dist(c, p) < 62 && Math.abs(p.z - groundH(c.x, c.y) - c.lift) < 1.6) nearby = { type: 'chest', ref: c };
    }
    for (const al of props.altars) {
        const d = dist(al, p);
        if (al.kind === 'rakus') { if (!al.used && d < 80) nearby = nearby || { type: 'rakus', ref: al }; continue; }
        if (al.kind === 'berkah' && !al.used) {
            if (d < 105) {
                al.charge = Math.min(1, al.charge + dt / 3.2);
                nearby = nearby || { type: 'berkah', ref: al };
                if (al.charge >= 1) {
                    al.used = true;
                    ringFx(al.x, al.y, 170, '#f6c445', 0.6);
                    openBlessing();
                }
            } else al.charge = Math.max(0, al.charge - dt * 0.35);
        } else if (al.kind === 'tantangan') {
            if (al.active) {
                if (al.active.every(e => e.dead)) {
                    al.active = null;
                    dropChestNear(al.x, al.y);
                    UI.banner('Challenge complete', 'A free chest appeared.', '#f6c445', 3.5);
                    SoundSystem.playScrollDrop();
                }
            } else if (!al.used && d < 80) nearby = nearby || { type: 'tantangan', ref: al };
        }
    }
    for (const k of props.pots) {
        if (!k.broken && dist(k, p) < 34 && p.air < 1.2) breakPot(k);
    }
}
// Peti baru muncul berkala supaya koin selalu berguna
function restockChests() {
    if (props.chests.filter(c => !c.opened).length >= 40) return;
    for (let i = 0; i < 2; i++) {
        const a = rng(0, 6.28), d = rng(400, WORLD_W / 2 - 500);
        const p = nearFree(WORLD_W / 2 + Math.cos(a) * d, WORLD_H / 2 + Math.sin(a) * d, 26);
        addChest(p.x, p.y, false, rng(0, 6.28));
        props.chests[props.chests.length - 1].born = 0;
    }
}
function dropChestNear(x, y, boss = false) {
    for (let k = 0; k < 40; k++) {
        const a = rng(0, 6.28), d = rng(60, 130);
        const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        if (!isWallBox(cx, cy, 24)) { addChest(cx, cy, true, rng(0, 6.28), 0, boss); return; }
    }
    const p = nearFree(player.x + 60, player.y, 26); addChest(p.x, p.y, true, 0, 0, boss);
}
function breakPot(k) {
    k.broken = true;
    SoundSystem.playPot();
    spawnBurst(k.x, k.y, '#b5532f', 14, 150, 6, 0.5, 'square');
    const r = Math.random();
    if (r < 0.18) spawnHealOrb(k.x, k.y, 16);
    else for (let i = 0; i < 3; i++) spawnXpGem(k.x, k.y, 2 + Math.floor(wave.number * 0.7), rngI(2, 4));
}
function openChest(ref) {
    ref.opened = true;
    spawnBurst(ref.x, ref.y, '#f6c445', 34, 220, 6, 0.8);
    SoundSystem.playUpgradeSelect(true);
    const evo = ref.boss && readyEvolutions()[0];
    if (evo) { // Peti bos: racikan yang sudah siap langsung berevolusi
        player.spellMods[evo].evo = true;
        UI.banner(EVOLUSI[evo].name, EVOLUSI[evo].desc, RARITY.legenda.color, 4.5, true);
        SoundSystem.playScrollUnlock();
    }
    giveRelic(rollRelic(ref.boss || ref.lift > 2 ? 2 : 0));
}
function interact() {
    if (!nearby) return;
    const { type, ref } = nearby;
    if (type === 'chest') {
        const cost = ref.free ? 0 : chestPrice();
        if (player.gold < cost) {
            UI.toast(`You need ${cost} gold`, 'warn');
            SoundSystem.playError();
            return;
        }
        player.gold -= cost;
        if (!ref.free) player.chestsOpened++;
        openChest(ref);
    } else if (type === 'gate') travel();
    else if (type === 'rakus') {
        ref.used = true;
        player.rakus++;
        recomputeStats();
        ringFx(ref.x, ref.y, 260, '#ffb52e', 0.7);
        doShake(5, 0.3);
        SoundSystem.playWaveStart(true);
        UI.banner('Greed', 'Tougher enemies. More XP and luck.', '#ffb52e', 3.5);
    } else if (type === 'tantangan') {
        ref.used = true;
        ref.active = [];
        const pool = ['goblin', 'skeleton', 'swarm', ...(wave.number >= 3 ? ['golem', 'wizard'] : []), ...(wave.number >= 5 ? ['charger', 'wraith'] : [])];
        const n = 4 + Math.floor(wave.number / 3);
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            const pos = nearFree(ref.x + Math.cos(a) * 190, ref.y + Math.sin(a) * 190);
            const e = spawnEnemy(pick(pool), pos.x, pos.y, { isElite: true });
            if (e) ref.active.push(e);
        }
        UI.banner('Challenge', 'Kill all the elites.', '#ff5a36', 3);
        SoundSystem.playWaveStart(true);
        doShake(5, 0.3);
    }
}
function nearFree(x, y, rad = 22) {
    for (let k = 0; k < 40; k++) {
        const a = k * 2.4, d = k * 7;
        const nx = clamp(x + Math.cos(a) * d, TILE * 5, WORLD_W - TILE * 5), ny = clamp(y + Math.sin(a) * d, TILE * 5, WORLD_H - TILE * 5);
        if (!isWallBox(nx, ny, rad)) return { x: nx, y: ny };
    }
    return { x, y };
}
