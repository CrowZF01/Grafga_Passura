// ============================================================
//  PASSURA: Arena Hutan Sihir — js/wave.js
//  Progres Gelombang (Wave), Spawn Boss, Endless Mode & Posisi Aman
// ============================================================

// ─── Status Manajemen Gelombang (Wave) ───────────────────────
const wave = {
    number: 0,
    kills: 0,
    totalKills: 0,
    toSpawn: [],
    spawnTimer: 0,
    spawnInterval: 1.05,
    betweenWaveTimer: 0,
    betweenWaveMax: 3.5,
    active: false,
    bossWave: false,
    bossType: null,
    bossAlertTimer: 0,
    waitingForScroll: false,
    endlessMode: false,
    victoryTriggered: false,
};

// ─── Komposisi Musuh Per Wave (Skala Tanpa Batas & Variasi) ───
function buildWave(wn) {
    const list = [];
    const isBoss = (wn > 0 && wn % 5 === 0);

    if (isBoss) {
        wave.bossWave = true;
        if (wn === 5) wave.bossType = 'boss_water';
        else if (wn === 10) wave.bossType = 'boss_earth';
        else if (wn === 15) wave.bossType = 'boss_lightning';
        else {
            const cycle = ['boss_water', 'boss_earth', 'boss_lightning'];
            wave.bossType = cycle[Math.floor((wn / 5) - 1) % 3];
        }

        // Pasukan pengawal boss ikut bertambah sesuai wave
        const goblins = 4 + Math.floor(wn * 0.6);
        const skeletons = Math.floor(wn * 0.45);
        const wizards = Math.floor(wn / 5);
        const chargers = wn >= 10 ? Math.floor(wn / 5) : 0;
        const shielded = wn >= 10 ? Math.floor(wn / 5) : 0;

        for (let i = 0; i < goblins; i++) list.push('goblin');
        for (let i = 0; i < skeletons; i++) list.push('skeleton');
        for (let i = 0; i < wizards; i++) list.push('wizard');
        for (let i = 0; i < chargers; i++) list.push('charger');
        for (let i = 0; i < shielded; i++) list.push('shielded');
    } else {
        wave.bossWave = false;
        wave.bossType = null;

        // Skala tanpa batas agar tekanan terus naik di wave akhir & endless mode
        const goblins = 5 + wn * 3;
        const skeletons = wn >= 2 ? 2 + Math.floor(wn * 2.1) : 0;
        const swarms = wn >= 3 ? Math.floor(3 + wn * 1.4) : 0;
        const golems = wn >= 3 ? Math.floor(1 + wn * 0.55) : 0;
        const wizards = wn >= 4 ? Math.floor(1 + wn * 0.45) : 0;
        const chargers = wn >= 4 ? Math.floor(1 + (wn - 2) * 0.55) : 0;
        const wraiths = wn >= 5 ? Math.floor(1 + (wn - 3) * 0.65) : 0;
        const shielded = wn >= 6 ? Math.floor(1 + (wn - 5) * 0.45) : 0;

        for (let i = 0; i < goblins; i++) list.push('goblin');
        for (let i = 0; i < skeletons; i++) list.push('skeleton');
        for (let i = 0; i < swarms; i++) list.push('swarm');
        for (let i = 0; i < golems; i++) list.push('golem');
        for (let i = 0; i < wizards; i++) list.push('wizard');
        for (let i = 0; i < chargers; i++) list.push('charger');
        for (let i = 0; i < wraiths; i++) list.push('wraith');
        for (let i = 0; i < shielded; i++) list.push('shielded');
    }

    // Acak urutan kemunculan musuh
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    wave.toSpawn = list;
}

// ─── Pencarian Posisi Lantai Aman untuk Spawn Musuh ──────────
function getSpawnPos(type = 'goblin') {
    const rad = ENEMY_TYPES[type]?.radius || 15;
    let x, y, tries = 0;
    do {
        const ang = rng(0, Math.PI * 2);
        const d = rng(450, 780);
        x = clamp(player.x + Math.cos(ang) * d, TILE * 2.5, WORLD_W - TILE * 2.5);
        y = clamp(player.y + Math.sin(ang) * d, TILE * 2.5, WORLD_H - TILE * 2.5);
        tries++;
    } while (isWallBox(x, y, rad + 4) && tries < 60);

    if (isWallBox(x, y, rad + 4)) {
        for (let r = 4; r < MAP_ROWS - 4; r += 2) {
            for (let c = 4; c < MAP_COLS - 4; c += 2) {
                const tx = c * TILE + TILE / 2;
                const ty = r * TILE + TILE / 2;
                if (!isWallBox(tx, ty, rad + 4) && dist({ x: tx, y: ty }, player) > 320) {
                    return { x: tx, y: ty };
                }
            }
        }
    }
    return { x, y };
}

// ─── Transisi & Pemicu Wave Berikutnya ────────────────────────
function startNextWave() {
    wave.number++;
    wave.kills = 0;
    wave.waitingForScroll = false;
    buildWave(wave.number);
    wave.active = true;
    wave.spawnTimer = 0;
    wave.betweenWaveTimer = 0;

    if (wave.bossWave && wave.bossType) {
        wave.bossAlertTimer = 3.5;
        const pos = getSpawnPos(wave.bossType);
        spawnEnemy(wave.bossType, pos.x, pos.y);
        doShake(6.5, 0.45);
        if (typeof SoundSystem !== 'undefined') SoundSystem.playWaveStart(true);
    } else if (typeof SoundSystem !== 'undefined') {
        SoundSystem.playWaveStart(false);
    }
}

function enterEndlessMode() {
    wave.endlessMode = true;
    wave.active = false;
    wave.betweenWaveTimer = 1.5;
    gameState = 'playing';
}

// ─── Pembaruan Tick Wave Per Frame ───────────────────────────
function updateWave(dt) {
    if (wave.bossAlertTimer > 0) {
        wave.bossAlertTimer -= dt;
    }

    if (!wave.active) {
        if (wave.betweenWaveTimer <= 0 && wave.number === 0) {
            startNextWave();
            return;
        }
        wave.betweenWaveTimer -= dt;
        if (wave.betweenWaveTimer <= 0) startNextWave();
        return;
    }

    if (wave.toSpawn.length > 0) {
        wave.spawnTimer -= dt;
        if (wave.spawnTimer <= 0) {
            wave.spawnTimer = wave.spawnInterval * Math.max(0.18, 1 - wave.number * 0.045);
            const batch = wave.toSpawn.length > 26 ? 2 : 1;
            for (let b = 0; b < batch && wave.toSpawn.length > 0; b++) {
                const type = wave.toSpawn.shift();
                const pos = getSpawnPos(type);
                spawnEnemy(type, pos.x, pos.y);
            }
        }
    }

    if (wave.toSpawn.length === 0 && enemies.filter(e => !e.dead).length === 0) {
        const hasUncollectedScroll = (typeof scrolls !== 'undefined' && scrolls.some(s => !s.collected));
        if (hasUncollectedScroll) {
            wave.waitingForScroll = true;
            return;
        }

        wave.waitingForScroll = false;

        // Kemenangan Wave 15 (Menawarkan lanjut ke Endless Mode)
        if (wave.number === 15 && !wave.endlessMode && !wave.victoryTriggered) {
            wave.victoryTriggered = true;
            wave.active = false;
            gameState = 'victory';
            if (typeof SoundSystem !== 'undefined') SoundSystem.playScrollUnlock();
            return;
        }

        wave.active = false;
        wave.betweenWaveTimer = wave.betweenWaveMax;
        // Pemulihan otomatis antar-wave yang seimbang (tidak berlebihan)
        player.hp = Math.min(player.maxHp, player.hp + 10);
        player.mana = Math.min(player.maxMana, player.mana + Math.round(player.maxMana * 0.5));
    }
}
