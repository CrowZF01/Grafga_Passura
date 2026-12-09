// ============================================================
//  PASSURA: Arena Hutan Sihir — js/main.js
//  Inisialisasi Game, Transisi Status & Loop Utama Per Frame
// ============================================================

// ─── Reset & Mulai Permainan Baru ────────────────────────────
function startGame() {
    generateMap();
    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2;
    player.maxHp = 100;
    player.maxMana = 100;
    player.manaRegen = 10;
    player.hp = player.maxHp;
    player.mana = player.maxMana;
    player.speed = 195;
    player.queue = [];
    player.castCooldown = 0;
    player.invincible = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.dashCooldownMax = 3.0;
    player.dashLevel = 0;
    player.level = 1;
    player.xp = 0;
    player.nextXp = 20;
    player.pickupRadius = 105;

    // Reset elemen terbuka: Awal permainan hanya Elemen 1 (Api) yang terbuka!
    player.unlockedElements = { '1': true, '2': false, '3': false, '4': false };

    // Reset statistik & level kartu upgrade
    player.damageMult = 1.0;
    player.cdrMult = 1.0;
    player.aoeMult = 1.0;
    player.critChance = 0.05;
    player.elementBonus = { '1': 1.0, '2': 1.0, '3': 1.0, '4': 1.0 };
    player.bonusPierce = 0;
    player.bonusChain = 0;
    player.burnSpread = 0;
    player.upgradeLevels = {};
    if (typeof pendingLevelUps !== 'undefined') pendingLevelUps = 0;
    if (typeof currentUpgradeCards !== 'undefined') currentUpgradeCards = [];
    if (typeof hoveredUpgradeCard !== 'undefined') hoveredUpgradeCard = -1;

    camera.x = player.x - BASE_W / 2;
    camera.y = player.y - BASE_H / 2;

    enemies.length = 0;
    spells.length = 0;
    puddles.length = 0;
    particles.length = 0;
    floats.length = 0;
    lightningFlashes.length = 0;
    enemyProjectiles.length = 0;
    if (typeof xpGems !== 'undefined') xpGems.length = 0;
    if (typeof healOrbs !== 'undefined') healOrbs.length = 0;
    if (typeof scrolls !== 'undefined') scrolls.length = 0;
    if (typeof enemyHazards !== 'undefined') enemyHazards.length = 0;
    if (typeof activeUnlockBanner !== 'undefined') activeUnlockBanner = null;
    if (typeof spellCooldowns !== 'undefined') spellCooldowns.clear();
    if (typeof spellCooldownMax !== 'undefined') spellCooldownMax.clear();
    if (typeof recentReadySpells !== 'undefined') recentReadySpells.clear();

    wave.number = 0;
    wave.kills = 0;
    wave.totalKills = 0;
    wave.toSpawn = [];
    wave.active = false;
    wave.bossWave = false;
    wave.bossType = null;
    wave.bossAlertTimer = 0;
    wave.waitingForScroll = false;
    wave.betweenWaveTimer = 1.0;
    wave.endlessMode = false;
    wave.victoryTriggered = false;

    gameState = 'playing';
}

// ─── Helper Debug untuk Tes Lompat Wave (contoh: jumpToWave(5)) ─
window.jumpToWave = function(wn) {
    wave.number = wn - 1;
    wave.active = false;
    wave.betweenWaveTimer = 0.1;
    wave.toSpawn.length = 0;
    for (const e of enemies) e.dead = true;
    console.log(`[PASSURA] Jumping to Wave ${wn}...`);
};

// ─── Helper Debug untuk Tes Naik Level (contoh: addXp(50)) ────
window.addXp = function(amount = 50) {
    if (typeof addPlayerXp === 'function') {
        addPlayerXp(amount);
        console.log(`[PASSURA] Added ${amount} XP. Level: ${player.level}`);
    }
};

// ─── Loop Utama Permainan ─────────────────────────────────────
let lastTime = 0;

function renderWorldScene() {
    ctx.save();
    const snapScale = RENDER_SCALE || 2;
    const camX = Math.round(camera.x * snapScale) / snapScale;
    const camY = Math.round(camera.y * snapScale) / snapScale;
    const shX = Math.round(shake.x * snapScale) / snapScale;
    const shY = Math.round(shake.y * snapScale) / snapScale;
    ctx.translate(shX - camX, shY - camY);

    drawMap();
    drawPuddles();
    if (typeof drawEnemyHazards === 'function') drawEnemyHazards();
    if (typeof drawXpGems === 'function') drawXpGems();
    if (typeof drawHealOrbs === 'function') drawHealOrbs();
    if (typeof drawScrolls === 'function') drawScrolls();
    drawParticles();
    drawEnemyProjectiles();
    drawSpells();
    drawLightningFlashes();
    drawEnemies();
    drawPlayer();
    if (typeof drawForestAtmosphere === 'function') drawForestAtmosphere();
    drawFloats();

    ctx.restore();
}

function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (typeof SoundSystem !== 'undefined') SoundSystem.update();

    const rScale = RENDER_SCALE || 2;
    ctx.setTransform(rScale, 0, 0, rScale, 0, 0);
    ctx.clearRect(0, 0, BASE_W, BASE_H);

    if (gameState === 'start') {
        drawStartScreen();
        requestAnimationFrame(loop);
        return;
    }

    if (gameState === 'dead') {
        renderWorldScene();
        drawDeadScreen();
        requestAnimationFrame(loop);
        return;
    }

    if (gameState === 'paused') {
        renderWorldScene();
        drawHUD();
        drawPauseScreen();
        requestAnimationFrame(loop);
        return;
    }

    if (gameState === 'victory') {
        renderWorldScene();
        drawHUD();
        if (typeof drawVictoryScreen === 'function') drawVictoryScreen();
        requestAnimationFrame(loop);
        return;
    }

    if (gameState === 'upgrade') {
        renderWorldScene();

        // Gambar HUD di belakang layar pilihan upgrade
        drawHUD();

        // Gambar layar 3 Kartu Upgrade Roguelike
        if (typeof drawUpgradeScreen === 'function') {
            drawUpgradeScreen();
        }

        requestAnimationFrame(loop);
        return;
    }

    // ── PEMBARUAN LOGIKA GAME (UPDATE) ──
    updateShake(dt);
    updatePlayer(dt);
    camera.update(dt);
    updateEnemies(dt);
    if (typeof updateXpGems === 'function') updateXpGems(dt);
    if (typeof updateHealOrbs === 'function') updateHealOrbs(dt);
    if (typeof updateScrolls === 'function') updateScrolls(dt);
    if (typeof updateEnemyHazards === 'function') updateEnemyHazards(dt);
    updateSpells(dt);
    updateEnemyProjectiles(dt);
    updateParticles(dt);
    updateFloats(dt);
    updateLightningFlashes(dt);
    if (typeof updateForestAtmosphere === 'function') updateForestAtmosphere(dt);
    updateWave(dt);

    // ── RENDER DUNIA GAME (Dengan Kamera & Getar Layar HiDPI) ──
    renderWorldScene();

    // ── RENDER HUD (Tetap menempel di layar) ──
    drawHUD();

    requestAnimationFrame(loop);
}

// ─── Inisialisasi Awal ────────────────────────────────────────
generateMap();
requestAnimationFrame(t => { lastTime = t; requestAnimationFrame(loop); });
