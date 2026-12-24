// ============================================================
//  PASSURA 3D — js/main.js
//  Mulai, jeda, akhir permainan & loop utama
// ============================================================

// Sapaan singkat saat memasuki wilayah baru
const REGION_INFO = { sawah: ['Rice Terraces', '#a8d858'], kampung: ['The Village', '#f0b02c'], tebing: ['Stone Cliffs', '#a9c8e8'] };
const regionS = { cur: 'pelataran', t: 0, seen: new Set() };
function updateRegion(dt) {
    const r = regionName(player.x, player.y);
    regionS.t = r === regionS.cur ? 0 : regionS.t + dt;
    if (regionS.t < 0.6) return;
    regionS.cur = r; regionS.t = 0;
    if (REGION_INFO[r] && !regionS.seen.has(r)) { regionS.seen.add(r); const [a, c] = REGION_INFO[r]; UI.banner(a, '', c, 2.5); }
}

let gameTime = 0;
let hitStop = 0; // Waktu melambat sesaat ketika bos tumbang

function clearWorld() {
    for (const l of [enemies, spells, puddles, particles, floats, lightningFlashes, enemyProjectiles, enemyHazards, xpGems, healOrbs, scrolls, delayed, rings, corpses]) l.length = 0;
    spellCooldowns.clear(); spellCooldownMax.clear(); recentReadySpells.clear();
}

function startGame() {
    clearWorld();
    bayangan = null;
    generateMap();
    resetWave(); resetPlayer(); resetCards();
    gameTime = 0; hitStop = 0;
    regionS.cur = 'pelataran'; regionS.seen.clear();
    look.yaw = -Math.PI / 2; look.pitch = 0.24;
    player.z = floorH(player.x, player.y, 99);
    camS.x = toX(player.x); camS.y = player.z; camS.z = toZ(player.y);
    buildScenery();
    UI.buildMinimap();
    gameState = 'playing';
    updateMood(0, true);
    releaseKeys();
    lockPointer();
    UI.screens();
}
function pauseGame() { if (gameState === 'playing') { gameState = 'paused'; releaseKeys(); if (isLocked()) document.exitPointerLock(); } }
function resumeGame() { gameState = 'playing'; releaseKeys(); SoundSystem.playUiClick(); lockPointer(); }
function saveRecord(win) {
    const r = record[settings.diff] || (record[settings.diff] = { detik: 0, gugur: 0, menang: 0 });
    if (win) r.menang++;
    if (gameTime > r.detik) { r.detik = Math.floor(gameTime); r.gugur = wave.totalKills; }
    try { localStorage.setItem('passura3d_rec2', JSON.stringify(record)); } catch (_) {}
}
function endRun() {
    gameState = 'dead';
    saveRecord(); releaseKeys();
    if (isLocked()) document.exitPointerLock();
    SoundSystem.playGameOver();
    UI.showEnd(false);
}
function winRun() {
    if (gameState !== 'playing') { later(0.1, winRun); return; }
    wave.won = true;
    gameState = 'victory';
    saveRecord(true); releaseKeys();
    if (isLocked()) document.exitPointerLock();
    SoundSystem.playScrollUnlock();
    UI.showEnd(true);
}
function toMenu() { clearWorld(); resetWave(); gameState = 'start'; updateMood(0, true); }

function update(dt) {
    gameTime += dt;
    updateDelayed(dt);
    updateAim();
    updatePlayer(dt);
    updateEnemies(dt);
    updatePickups(dt);
    updateScrolls(dt);
    updateEnemyHazards(dt);
    updateSpells(dt);
    updateEnemyProjectiles(dt);
    updateInteractables(dt);
    updateEffects(dt);
    updateRegion(dt);
    waterSteps();
    if (gameState === 'playing') updateWave(dt);
    if (pendingLevelUps > 0 && gameState === 'playing') openLevelCards();
}

function render(dt) {
    updateCamera(dt); updateSun(); updateMood(dt);
    syncScenery(dt); drawPoi();
    drawEnemies();
    if (gameState !== 'start') { drawPickups(); drawEnemyShots(); drawSpells(); if (gameState === 'playing') drawAim(); }
    drawHero(dt); drawShadowSelf(); drawFx(); drawAmbient(dt); drawParticles(); drawFireflies();
    for (const k in SHAPES) SHAPES[k].flush();
    Glow.m.geometry.setDrawRange(0, Glow.n);
    for (const [a, s] of [[Glow.p, 3], [Glow.c, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, Glow.n * s); a.needsUpdate = true; }
    Glow.n = 0;
    Ribbons.flush(); Decals.flush();
    renderer.render(scene, cam);
}

// Kunang-kunang di sekitar kamera, makin ramai saat malam
function drawFireflies() {
    const n = wave.number >= 7 && gameState !== 'start' ? 46 : 20, c = gameState === 'start' ? { x: 0, z: 0 } : { x: camS.x, z: camS.z }, t = GFX.t;
    for (let i = 0; i < n; i++) {
        const a = i * 2.39 + t * 0.05 * (i % 2 ? 1 : -1), d = 4 + (i * 7.3) % 20, x = c.x + Math.cos(a) * d + Math.sin(t * 0.7 + i) * 1.2, z = c.z + Math.sin(a) * d + Math.cos(t * 0.6 + i * 2) * 1.2;
        glow(x, groundH(x * U + WORLD_W / 2, z * U + WORLD_H / 2) + 1.4 + Math.sin(t + i * 1.7) * 0.7, z, 0.5, '#ffe98a', 0.35 + Math.sin(t * 2.4 + i * 3) * 0.35);
    }
}

let lastT = 0, lastState = '';
function loop(now) {
    requestAnimationFrame(loop);
    const raw = Math.min((now - lastT) / 1000, 0.3);
    lastT = now;
    watchPerf(raw);
    let dt = Math.min(raw, 0.05);
    if (hitStop > 0) { hitStop -= dt; dt *= 0.18; }
    GFX.t += dt; uTime.value = GFX.t;
    SoundSystem.update();
    if (gameState === 'playing') update(dt);
    if (gameState !== 'paused' && gameState !== 'upgrade') { updateShake(dt); updateParticles(dt); updateFx(dt); }
    if (gameState !== lastState) { lastState = gameState; UI.screens(); }
    render(dt);
    UI.draw(raw);
}

// ─── Alat uji lewat konsol browser (F12) ─────────────────────
window.jumpToMinute = m => { for (const e of enemies) e.dead = true; wave.time = m * 60; wave.next = SCHEDULE.findIndex(e => e.t >= wave.time); if (wave.next < 0) wave.next = SCHEDULE.length; for (const e of SCHEDULE.slice(0, wave.next)) { const b = e.boss && ENEMY_TYPES[e.boss].bossElement; if (b) player.unlockedElements[b] = true; } };
window.addXp = (n = 50) => addPlayerXp(n);

// ─── Mulai ───────────────────────────────────────────────────
(function boot() {
    try {
        resetWave(); resetPlayer(); generateMap();
        UI.init(); initEngine(); initActors(); initHero(); buildScenery(); UI.buildMinimap(); UI.screens();
        renderer.compile(scene, cam); // Siapkan semua shader di awal agar tidak tersendat saat bertarung
        requestAnimationFrame(t => { lastT = t; loop(t); });
    } catch (e) {
        console.error(e);
        document.body.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center"><div><h2 style="font-size:40px">3D is not available</h2><p>WebGL is off in this browser. Turn on hardware acceleration in the browser settings, then reload.</p></div></div>';
    }
})();
