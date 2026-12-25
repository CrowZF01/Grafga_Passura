// ============================================================
//  PASSURA 3D — js/waves.js
//  Sutradara permainan: 10 menit dengan jadwal tetap.
//  Jumlah musuh minimum terus diisi ulang, diselingi serbuan dan bos.
//  Jam berhenti selama bos hidup. Setelah bos tumbang muncul gerbang
//  ke peta berikutnya. Endless memakai peta gabungan dan musuh yang
//  menyesuaikan diri dengan elemen favorit pemain.
// ============================================================

const DIFFS = {
    mudah:  { name: 'Easy',   hp: 0.7,  dmg: 0.6,  pop: 0.8,  luck: 0,  gold: 1,    desc: 'Fewer, weaker enemies.' },
    normal: { name: 'Normal', hp: 1,    dmg: 1,    pop: 1,    luck: 0,  gold: 1,    desc: 'The standard challenge.' },
    sulit:  { name: 'Hard',   hp: 1.35, dmg: 1.35, pop: 1.3,  luck: 20, gold: 1.25, desc: 'Tougher enemies, better loot.' },
};
const DIFF = () => DIFFS[settings.diff] || DIFFS.normal;

const wave = {};
const RUN_TIME = 600;
const FINAL_WAVE = 15; // Tingkat ancaman saat bos terakhir (dipakai penskalaan & langit)
const SEC_PER_THREAT = 40;

// Jadwal tetap, dalam detik
const SCHEDULE = [
    { t: 75,  kind: 'serbu' }, { t: 150, kind: 'bos', boss: 'boss_water' },
    { t: 225, kind: 'serbu' }, { t: 300, kind: 'bos', boss: 'boss_earth' },
    { t: 375, kind: 'serbu' }, { t: 450, kind: 'bos', boss: 'boss_lightning' },
    { t: 525, kind: 'serbu' }, { t: 600, kind: 'bos', boss: 'boss_final' },
];
const SERBUAN = [
    { name: 'Hornets', min: 1, types: ['swarm'], n: 1.5 },
    { name: 'Skeletons', min: 1, types: ['skeleton', 'skeleton', 'goblin'], n: 1 },
    { name: 'Toads', min: 3, types: ['toad', 'goblin', 'swarm'], n: 0.8, at: 'sawah' },
    { name: 'Boars', min: 5, types: ['charger', 'goblin', 'goblin'], n: 0.8, at: 'tebing' },
    { name: 'Golems', min: 5, types: ['golem', 'skeleton', 'swarm'], n: 0.7, at: 'tebing' },
    { name: 'Wraiths', min: 6, types: ['wraith', 'swarm'], n: 0.9 },
    { name: 'Sentinels', min: 8, types: ['shielded', 'skeleton', 'wizard'], n: 0.8, at: 'kampung' },
    { name: 'Imps', min: 10, types: ['imp', 'imp', 'wraith'], n: 1.1, at: 'bara' },
];
// Musuh pengisi yang khas untuk tiap wilayah
const NATIVES = {
    sawah:   [{ k: 'goblin', w: 5 }, { k: 'swarm', w: 2 }, { k: 'toad', w: 1.4, min: 2 }],
    tebing:  [{ k: 'goblin', w: 4 }, { k: 'skeleton', w: 2 }, { k: 'charger', w: 1.4 }, { k: 'golem', w: 0.8 }],
    kampung: [{ k: 'skeleton', w: 5 }, { k: 'goblin', w: 2 }, { k: 'shielded', w: 1.2 }, { k: 'wizard', w: 1 }],
    bara:    [{ k: 'imp', w: 3.5 }, { k: 'skeleton', w: 3 }, { k: 'wraith', w: 2 }, { k: 'charger', w: 1 }],
};
const regionHere = () => { const r = regionName(player.x, player.y); return NATIVES[r] ? r : mapCfg.id === 'semua' ? 'sawah' : mapCfg.id; };
// Rombongan: kombinasi yang memaksa pemain menjawab dengan racikan berbeda
const PACKS = [
    { min: 1, w: 6, u: ['goblin', 'goblin', 'goblin'] },
    { min: 1, w: 3, u: ['skeleton', 'skeleton'] },
    { min: 2, w: 4, u: ['swarm', 'swarm', 'swarm', 'swarm', 'swarm'] },
    { min: 3, w: 4, u: ['golem', 'goblin', 'goblin', 'goblin'] },           // Perisai daging
    { min: 2, w: 3, u: ['toad', 'toad', 'goblin', 'goblin'], at: 'sawah' },
    { min: 4, w: 3, u: ['charger', 'charger'] },
    { min: 4, w: 4, u: ['skeleton', 'skeleton', 'skeleton', 'wizard'] },     // Penembak terlindung
    { min: 6, w: 4, u: ['shielded', 'shielded', 'wizard'] },
    { min: 6, w: 3, u: ['wraith', 'wraith', 'wraith'] },
    { min: 8, w: 4, u: ['golem', 'golem', 'wizard', 'wizard'] },
    { min: 9, w: 4, u: ['charger', 'charger', 'swarm', 'swarm', 'swarm', 'swarm'] },
    { min: 11, w: 4, u: ['shielded', 'shielded', 'golem', 'wraith', 'wraith'] },
    { min: 11, w: 5, u: ['imp', 'imp', 'imp', 'imp'], at: 'bara' },
    { min: 13, w: 4, u: ['golem', 'golem', 'golem', 'charger', 'charger'] },
];

function resetWave() {
    Object.assign(wave, { number: 1, time: 0, kills: 0, totalKills: 0, next: 0, tick: 0, pack: 3, rushT: 0, rushTick: 0, rush: null, warned: -1, restock: 60, endless: false, won: false, campT: 0, calm: false, stage: 0, gate: null, resist: null, dmgEl: { 1: 0, 2: 0, 3: 0, 4: 0 }, resistT: 30 });
}

const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function popTarget() {
    const m = Math.min(wave.time, 1500) / 60;
    const boss = enemies.some(e => e.isBoss && !e.dead);
    return (6 + m * 5.2 + m * m * 0.22) * DIFF().pop * (1 + player.rakus * 0.12) * (boss ? wave.stage || wave.endless ? 0.55 : 0.3 : 1);
}

// Tertutup rumah, pilar, pohon, atau bukit dari kamera
function hidden(x, y) {
    const eye = player.z + 2.6, h = groundH(x, y) + 1.6;
    for (let t = 0.12; t < 0.95; t += 0.045) { const X = lerp(player.x, x, t), Y = lerp(player.y, y, t), c = (X / TILE) | 0, r = (Y / TILE) | 0, top = MAP[r] && MAP[r][c] && TOP[r][c] !== THIN ? Math.min(TOP[r][c], 3.5) : 0; if (groundH(X, Y) + top > lerp(eye, h, t)) return true; }
    return false;
}
function getSpawnPos(near = 500, far = 820) {
    for (let k = 0; k < 60; k++) {
        const a = rng(0, Math.PI * 2), d = rng(near, far);
        const x = clamp(player.x + Math.cos(a) * d, TILE * 5, WORLD_W - TILE * 5);
        const y = clamp(player.y + Math.sin(a) * d, TILE * 5, WORLD_H - TILE * 5);
        const D = Math.hypot(x - player.x, y - player.y);
        if (isWallBox(x, y, 24) || D < 340 || navAt(x, y) === FAR) continue;
        // Muncul di luar pandangan, di balik penghalang, atau jauh di depan lalu berjalan mendekat
        if (!inView(x, y) || (k > 15 && hidden(x, y))) return { x, y };
        if (k % 3 === 0) { const f = rng(1250, 1600) / D, X = player.x + (x - player.x) * f, Y = player.y + (y - player.y) * f; if (X > TILE * 5 && Y > TILE * 5 && X < WORLD_W - TILE * 5 && Y < WORLD_H - TILE * 5 && !isWallBox(X, Y, 24) && navAt(X, Y) < FAR) return { x: X, y: Y }; }
    }
    return nearFree(WORLD_W / 2, WORLD_H / 2);
}
function spawnPack(units) {
    const c = getSpawnPos(), back = Math.atan2(c.y - player.y, c.x - player.x);
    units.forEach((t, i) => {
        // Penembak berdiri di belakang rombongan
        const o = ENEMY_TYPES[t].ranged ? { x: Math.cos(back) * 70, y: Math.sin(back) * 70 } : { x: 0, y: 0 }, a = i * 2.4;
        const p = nearFree(c.x + o.x + Math.cos(a) * 38, c.y + o.y + Math.sin(a) * 38);
        spawnEnemy(t, p.x, p.y);
    });
}

function nextEvent() {
    if (wave.next < SCHEDULE.length) return SCHEDULE[wave.next];
    // Endless: serbuan dan bos bergantian tiap 60 detik
    const i = wave.next - SCHEDULE.length;
    return { t: RUN_TIME + 60 * (i + 1), kind: i % 2 ? 'bos' : 'serbu', boss: ['boss_water', 'boss_earth', 'boss_lightning', 'boss_final'][Math.floor(i / 2) % 4] };
}
function startRush() {
    const here = regionHere(), r = pick(SERBUAN.filter(s => s.min <= wave.number && (!s.at || s.at === here)));
    wave.rush = r; wave.rushT = 14; wave.rushTick = 0;
    wave.rushEach = (24 + wave.number * 4.5) * r.n * DIFF().pop / 28;
    wave.rushAcc = 0;
    doShake(4, 0.4);
    SoundSystem.playWaveStart(true);
}
const BOSS_TIP = { boss_earth: 'Its armor only breaks while it is wet.', boss_final: 'It resists the element around it.' };
function startBoss(type) {
    const t = ENEMY_TYPES[type], p = getSpawnPos(420, 620), b = spawnEnemy(type, p.x, p.y);
    if (b) b.bossSkillTimer = 2.6;
    doShake(7, 0.6);
    SoundSystem.playWaveStart(true);
    const gift = bossGift(type);
    UI.banner(t.name, wave.endless ? '' : BOSS_TIP[type] || (gift ? `Beat it to unlock ${ELEMENTS[gift].name}.` : 'Beat it for a Crafting card.'), t.color, 4, true);
}

// ─── Gerbang ke peta berikutnya ──────────────────────────────
const GATE_TIME = 25;
function openGate() {
    const a = look.yaw, p = nearFree(player.x + Math.cos(a) * 230, player.y + Math.sin(a) * 230, 30);
    wave.gate = { x: p.x, y: p.y, t: GATE_TIME, born: 0, to: STAGES[wave.stage + 1] };
    ringFx(p.x, p.y, 200, wave.gate.to.color, 0.8);
    SoundSystem.playScrollUnlock();
    UI.banner('Gate open', `Next: ${wave.gate.to.name}`, wave.gate.to.color, 3.5);
}
// Layar menggelap sebentar selagi peta baru dibangun
function travel() {
    if (gameState !== 'playing' && gameState !== 'victory') return;
    const to = wave.endless ? ALL_LANDS : STAGES[wave.stage + 1];
    gameState = 'travel'; releaseKeys();
    UI.fade(to);
    setTimeout(() => { doTravel(); UI.fade(null); }, 700);
}
function doTravel() {
    const p = player;
    if (!wave.endless) wave.stage++;
    // Tidak ada hadiah yang tertinggal
    for (const s of scrolls) unlockElement(s.key);
    for (const c of props.chests) if (c.boss && !c.opened) openChest(c);
    let xp = 0; for (const g of xpGems) { xp += g.value; p.gold += g.gold; }
    clearWorld(); bayangan = null; nearby = null; wave.gate = null; wave.rushT = 0; wave.pack = 4; wave.campT = 0;
    loadMap(wave.endless ? ALL_LANDS : STAGES[wave.stage]);
    p.invincible = 2; healPlayer(p.maxHp * 0.25, false);
    gameState = 'playing';
    addPlayerXp(xp);
}
function enterEndless() { wave.endless = true; travel(); }

// ─── Endless: musuh kebal terhadap elemen yang paling sering dipakai ─
function updateResist(dt) {
    const w = wave;
    if ((w.resistT -= dt) > 0) return;
    w.resistT = 45;
    const top = Object.keys(w.dmgEl).sort((a, b) => w.dmgEl[b] - w.dmgEl[a])[0];
    if (w.dmgEl[top] > 0) {
        if (top !== w.resist) UI.banner(`Enemies resist ${ELEMENTS[top].name}`, 'Use other elements.', ELEMENTS[top].color, 3.5);
        w.resist = top;
    }
    for (const k in w.dmgEl) w.dmgEl[k] = 0;
}

function updateWave(dt) {
    const w = wave;
    if (w.gate) {
        const g = w.gate; g.t -= dt; g.born = Math.min(1, g.born + dt * 1.6);
        if (dist(g, player) < 85) nearby = { type: 'gate', ref: g };
        if (g.t <= 0) travel();
        return;
    }
    // Jam berhenti selama bos hidup: bos harus dikalahkan untuk maju
    const boss = enemies.some(e => e.isBoss && !e.dead);
    if (w.endless) { w.time += dt; updateResist(dt); } else if (!boss && !w.calm) w.time += dt;
    if (w.calm) return; // Jeda singkat antara bos tumbang dan gerbang terbuka
    w.number = 1 + Math.floor(w.time / SEC_PER_THREAT);

    const ev = nextEvent();
    if (ev.t - w.time < 4 && w.warned !== w.next && ev.kind === 'serbu') { w.warned = w.next; UI.banner('Rush incoming', '', '#ff7a4d', 2.5); SoundSystem.playError(); }
    if (w.time >= ev.t && (w.next < SCHEDULE.length || w.endless)) { w.next++; ev.kind === 'bos' ? startBoss(ev.boss) : startRush(); }

    // Serbuan: datang melingkar dari segala arah
    if (w.rushT > 0) {
        w.rushT -= dt; w.rushTick -= dt;
        if (w.rushTick <= 0) {
            w.rushTick = 0.5; w.rushAcc += w.rushEach;
            while (w.rushAcc >= 1) { w.rushAcc--; const p = getSpawnPos(470, 640); spawnEnemy(pick(w.rush.types), p.x, p.y); }
        }
    }

    // Jumlah minimum selalu dijaga, ditambah rombongan berkala
    w.tick -= dt; w.pack -= dt;
    const alive = enemies.length, target = popTarget();
    if (w.tick <= 0) {
        w.tick = 0.55;
        const lack = Math.min(target - alive, 1.2 + w.number / 5);
        for (let i = 0; i < lack; i++) { const p = getSpawnPos(); spawnEnemy(weighted(NATIVES[regionHere()].filter(n => (n.min || 0) <= w.number)).k, p.x, p.y); }
    }
    if (w.pack <= 0) {
        w.pack = Math.max(3.2, 8 - w.number * 0.28);
        if (alive < target * 1.45) spawnPack(weighted(PACKS.filter(k => k.min <= w.number && Math.min(18, w.number) - k.min < 11 && (!k.at || k.at === regionHere()))).u);
    }

    // Bertahan terlalu lama di puncak batu mengundang tawon
    if (player.grounded && player.air > 1.1) { w.campT += dt; if (w.campT > 9) { w.campT = 5; for (let i = 0; i < 2 + w.number / 5; i++) { const p = getSpawnPos(360, 480); spawnEnemy('swarm', p.x, p.y); } } }
    else w.campT = Math.max(0, w.campT - dt * 2);

    w.restock -= dt;
    if (w.restock <= 0) { w.restock = 45; restockChests(); }
}
