// ============================================================
//  PASSURA 3D — js/main.js
//  Mulai, jeda, akhir permainan & loop utama
// ============================================================

// Di peta gabungan, nama wilayah muncul saat pertama dimasuki
const regionS = { cur: 'pelataran', t: 0, seen: new Set() };
function updateRegion(dt) {
    const r = regionName(player.x, player.y);
    regionS.t = r === regionS.cur ? 0 : regionS.t + dt;
    if (regionS.t < 0.6) return;
    regionS.cur = r; regionS.t = 0;
    if (mapCfg.id !== 'semua' || r === 'pelataran' || regionS.seen.has(r)) return;
    regionS.seen.add(r);
    const s = STAGES.find(q => q.id === r); UI.banner(s.name, '', s.color, 2.5);
}

let gameTime = 0;
let hitStop = 0; // Waktu melambat sesaat ketika bos tumbang

function clearWorld() {
    for (const l of [enemies, spells, puddles, particles, floats, lightningFlashes, enemyProjectiles, enemyHazards, xpGems, healOrbs, scrolls, delayed, rings, corpses]) l.length = 0;
    spellCooldowns.clear(); spellCooldownMax.clear(); recentReadySpells.clear();
}

// Bangun peta dan taruh pemain di pelataran tengahnya
function loadMap(cfg) {
    generateMap(cfg);
    Object.assign(player, { x: WORLD_W / 2, y: WORLD_H / 2 + 60, vx: 0, vy: 0, vz: 0, dashTimer: 0, grounded: true });
    regionS.cur = 'pelataran'; regionS.seen.clear();
    look.yaw = -Math.PI / 2; look.pitch = 0.24;
    player.z = floorH(player.x, player.y, 99);
    camS.x = toX(player.x); camS.y = player.z; camS.z = toZ(player.y);
    buildNav();
    buildScenery();
    UI.buildMinimap();
    updateMood(0, true);
    if (cfg.name) UI.banner(cfg.name, '', cfg.color, 3);
}

function startGame() {
    clearWorld();
    bayangan = null;
    resetWave(); resetPlayer(); resetCards(); buildHero(player.hero);
    gameTime = 0; hitStop = 0;
    gameState = 'playing';
    loadMap(STAGES[0]);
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
    wave.won = true; heroWon();
    gameState = 'victory';
    saveRecord(true); releaseKeys();
    if (isLocked()) document.exitPointerLock();
    SoundSystem.playScrollUnlock();
    UI.showEnd(true);
}
function toMenu() { clearWorld(); resetWave(); resetPlayer(); gameState = 'start'; generateMap(MENU_MAP); buildScenery(); updateMood(0, true); }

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
    updateCamera(dt); updateSun(); readView(); updateMood(dt);
    syncScenery(dt); drawPoi(); drawGate();
    drawEnemies();
    if (gameState !== 'start') { drawPickups(); drawEnemyShots(); drawSpells(); if (gameState === 'playing') drawAim(); }
    drawHero(dt); drawShadowSelf(); drawFx(); drawAmbient(dt); drawParticles(); drawFireflies();
    for (const k in SHAPES) SHAPES[k].flush();
    Glow.m.geometry.setDrawRange(0, Glow.n);
    pushRange(Glow.p, Glow.n * 3); pushRange(Glow.c, Glow.n * 4); Glow.n = 0;
    Ribbons.flush(); Decals.flush();
    // Peta bayangan cukup diperbarui tiap dua frame
    if (GFX.shadowNow || (GFX.odd = !GFX.odd)) { renderer.shadowMap.needsUpdate = true; GFX.shadowNow = false; }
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
window.jumpToMinute = m => { wave.time = m * 60; wave.next = SCHEDULE.findIndex(e => e.t >= wave.time); if (wave.next < 0) wave.next = SCHEDULE.length; for (const e of SCHEDULE.slice(0, wave.next)) { const b = e.boss && bossGift(e.boss); if (b) player.unlockedElements[b] = true; } wave.stage = Math.min(3, SCHEDULE.slice(0, wave.next).filter(e => e.boss).length) - 1; doTravel(); };
window.addXp = (n = 50) => addPlayerXp(n);

// ─── Mulai ───────────────────────────────────────────────────
(function boot() {
    try {
        resetWave(); generateMap(MENU_MAP); resetPlayer();
        UI.init(); initEngine(); initProps(); initActors(); initHero(); buildScenery(); UI.buildMinimap(); UI.screens();
        renderer.compile(scene, cam); // Siapkan semua shader di awal agar tidak tersendat saat bertarung
        requestAnimationFrame(t => { lastT = t; loop(t); });
    } catch (e) {
        console.error(e);
        document.body.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center"><div><h2 style="font-size:40px">3D is not available</h2><p>WebGL is off in this browser. Turn on hardware acceleration in the browser settings, then reload.</p></div></div>';
    }
})();
