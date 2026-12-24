// ============================================================
//  PASSURA 3D — js/waves.js
//  Sutradara permainan: 10 menit dengan jadwal tetap.
//  Tempo tidak menunggu musuh habis; jumlah musuh minimum terus
//  diisi ulang, diselingi serbuan bertema dan bos.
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
    { name: 'Boars', min: 5, types: ['charger', 'goblin', 'goblin'], n: 0.8 },
    { name: 'Wraiths', min: 6, types: ['wraith', 'swarm'], n: 0.9 },
    { name: 'Sentinels', min: 8, types: ['shielded', 'skeleton', 'wizard'], n: 0.8 },
];
// Rombongan: kombinasi yang memaksa pemain menjawab dengan racikan berbeda
const PACKS = [
    { min: 1, w: 6, u: ['goblin', 'goblin', 'goblin'] },
    { min: 1, w: 3, u: ['skeleton', 'skeleton'] },
    { min: 2, w: 4, u: ['swarm', 'swarm', 'swarm', 'swarm', 'swarm'] },
    { min: 3, w: 4, u: ['golem', 'goblin', 'goblin', 'goblin'] },           // Perisai daging
    { min: 4, w: 3, u: ['charger', 'charger'] },
    { min: 4, w: 4, u: ['skeleton', 'skeleton', 'skeleton', 'wizard'] },     // Penembak terlindung
    { min: 6, w: 4, u: ['shielded', 'shielded', 'wizard'] },
    { min: 6, w: 3, u: ['wraith', 'wraith', 'wraith'] },
    { min: 8, w: 4, u: ['golem', 'golem', 'wizard', 'wizard'] },
    { min: 9, w: 4, u: ['charger', 'charger', 'swarm', 'swarm', 'swarm', 'swarm'] },
    { min: 11, w: 4, u: ['shielded', 'shielded', 'golem', 'wraith', 'wraith'] },
    { min: 13, w: 4, u: ['golem', 'golem', 'golem', 'charger', 'charger'] },
];

function resetWave() {
    Object.assign(wave, { number: 1, time: 0, kills: 0, totalKills: 0, next: 0, tick: 0, pack: 3, rushT: 0, rushTick: 0, rush: null, warned: -1, restock: 60, endless: false, won: false, campT: 0 });
}

const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function popTarget() {
    const m = Math.min(wave.time, 1500) / 60;
    const boss = enemies.some(e => e.isBoss && !e.dead);
    return (6 + m * 5.2 + m * m * 0.22) * DIFF().pop * (1 + player.rakus * 0.12) * (boss ? 0.55 : 1);
}

function getSpawnPos(near = 500, far = 820) {
    for (let k = 0; k < 60; k++) {
        const a = rng(0, Math.PI * 2), d = rng(near, far);
        const x = clamp(player.x + Math.cos(a) * d, TILE * 5, WORLD_W - TILE * 5);
        const y = clamp(player.y + Math.sin(a) * d, TILE * 5, WORLD_H - TILE * 5);
        if (!isWallBox(x, y, 24) && Math.hypot(x - player.x, y - player.y) > 340) return { x, y };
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
    const r = pick(SERBUAN.filter(s => s.min <= wave.number));
    wave.rush = r; wave.rushT = 14; wave.rushTick = 0;
    wave.rushEach = (24 + wave.number * 4.5) * r.n * DIFF().pop / 28;
    wave.rushAcc = 0;
    doShake(4, 0.4);
    SoundSystem.playWaveStart(true);
}
function startBoss(type) {
    const t = ENEMY_TYPES[type], p = getSpawnPos(420, 620), b = spawnEnemy(type, p.x, p.y);
    if (b) b.bossSkillTimer = 3.2;
    doShake(7, 0.6);
    SoundSystem.playWaveStart(true);
    UI.banner(t.name, t.bossElement && !isElementUnlocked(t.bossElement) ? `Beat it to unlock ${ELEMENTS[t.bossElement].name}.` : '', t.color, 3.5, true);
}

function enterEndless() { wave.endless = true; gameState = 'playing'; }

function updateWave(dt) {
    const w = wave;
    // Jam berhenti menunggu bos terakhir tumbang, supaya kemenangan tetap duel
    const finalAlive = enemies.some(e => e.final && !e.dead);
    if (!(finalAlive && !w.endless)) w.time += dt;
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
        for (let i = 0; i < lack; i++) { const p = getSpawnPos(); spawnEnemy(weighted([{ k: 'goblin', w: 5 }, { k: 'skeleton', w: 2 + w.number * 0.3 }, { k: 'swarm', w: w.number > 1 ? 2.2 : 0 }]).k, p.x, p.y); }
    }
    if (w.pack <= 0) {
        w.pack = Math.max(3.2, 8 - w.number * 0.28);
        if (alive < target * 1.45) spawnPack(weighted(PACKS.filter(k => k.min <= w.number && w.number - k.min < 11)).u);
    }

    // Bertahan terlalu lama di puncak batu mengundang tawon
    if (player.grounded && player.air > 1.1) { w.campT += dt; if (w.campT > 4) { w.campT = 1.6; for (let i = 0; i < 2 + w.number / 4; i++) { const p = getSpawnPos(360, 480); spawnEnemy('swarm', p.x, p.y); } } }
    else w.campT = Math.max(0, w.campT - dt * 2);

    w.restock -= dt;
    if (w.restock <= 0) { w.restock = 45; restockChests(); }
}
