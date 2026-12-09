// ============================================================
//  PASSURA: Arena Hutan Sihir — js/player.js
//  Status Penyihir (Pemain), Gerak, Dash, Gulungan Elemen & Gambar
// ============================================================

// ─── Data Penyihir (Pemain) ──────────────────────────────────
const player = {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    angle: 0,
    speed: 195,
    hp: 100,
    maxHp: 100,
    mana: 100,
    maxMana: 100,
    manaRegen: 10,
    damageMult: 1.0,
    cdrMult: 1.0,
    aoeMult: 1.0,
    critChance: 0.05,
    elementBonus: { '1': 1.0, '2': 1.0, '3': 1.0, '4': 1.0 },
    bonusPierce: 0,
    bonusChain: 0,
    burnSpread: 0,
    upgradeLevels: {},
    queue: [],
    castCooldown: 0,
    castCooldownMax: 0.38,
    invincible: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashCooldownMax: 3.0,
    dashDirX: 1,
    dashDirY: 0,
    dashLevel: 0,
    bodyRadius: 15,
    walkPhase: 0,
    isMoving: false,
    level: 1,
    xp: 0,
    nextXp: 20,
    pickupRadius: 105,
    unlockedElements: { '1': true, '2': false, '3': false, '4': false },
};

// ─── Status Pembukaan Elemen (Unlock) ────────────────────────
const elementUnlockFlash = { '1': 0, '2': 0, '3': 0, '4': 0 };
let activeUnlockBanner = null;

function isElementUnlocked(key) {
    if (!player || !player.unlockedElements) return key === '1';
    return !!player.unlockedElements[key];
}

function unlockElement(key) {
    if (!player.unlockedElements) {
        player.unlockedElements = { '1': true, '2': false, '3': false, '4': false };
    }
    if (player.unlockedElements[key]) return; // Sudah terbuka sebelumnya

    player.unlockedElements[key] = true;
    elementUnlockFlash[key] = 2.5;

    const el = ELEMENTS[key];
    const elName = el ? el.name : key;

    // Pemulihan HP & Mana secukupnya saat membuka gulungan bos
    player.hp = Math.min(player.maxHp, player.hp + 35);
    player.mana = Math.min(player.maxMana, player.mana + 50);

    // Munculkan spanduk pengumuman di HUD
    activeUnlockBanner = {
        key,
        name: elName,
        color: el ? el.color : '#f1c40f',
        timer: 5.0,
        maxTimer: 5.0,
    };

    // Efek partikel & teks selebrasi
    if (typeof SoundSystem !== 'undefined') SoundSystem.playScrollUnlock();
    if (typeof spawnBurst === 'function') {
        spawnBurst(player.x, player.y, el ? el.color : '#f1c40f', 36, 210, 6, 0.7);
        spawnBurst(player.x, player.y, '#ffffff', 20, 150, 4, 0.45);
        spawnBurst(player.x, player.y, '#f1c40f', 18, 120, 3.5, 0.4);
    }
    if (typeof spawnFloat === 'function') {
        spawnFloat(player.x, player.y - player.bodyRadius - 26, `ELEMEN [${elName.toUpperCase()}] TERBUKA!`, el ? el.color : '#f1c40f', 3.0);
    }
    if (typeof doShake === 'function') {
        doShake(6.5, 0.35);
    }
}

// ─── Sistem Gulungan Elemen (Scroll Drop dari Boss) ──────────
const scrolls = [];

function spawnScroll(x, y, elementKey) {
    const el = ELEMENTS[elementKey];
    if (!el) return;
    scrolls.push({
        x, y,
        elementKey,
        name: el.name,
        color: el.color,
        glow: el.glow,
        icon: el.icon,
        bobPhase: rng(0, Math.PI * 2),
        collected: false,
        spawnTimer: 0,
        homing: false,
        speed: 160,
    });

    if (typeof SoundSystem !== 'undefined') SoundSystem.playScrollDrop();
    if (typeof spawnBurst === 'function') {
        spawnBurst(x, y, el.color, 28, 180, 6, 0.65);
        spawnBurst(x, y, '#ffffff', 16, 120, 4, 0.4);
    }
    if (typeof spawnFloat === 'function') {
        spawnFloat(x, y - 35, `Gulungan Elemen ${el.name}!`, el.color, 2.5);
    }
    if (typeof doShake === 'function') {
        doShake(5.0, 0.3);
    }
}

function updateScrolls(dt) {
    const p = player;
    for (let i = scrolls.length - 1; i >= 0; i--) {
        const s = scrolls[i];
        s.bobPhase += dt * 3.5;
        s.spawnTimer += dt;

        // Partikel kilau yang sesekali naik dari gulungan
        if (Math.random() < 0.28 && typeof spawnParticle === 'function') {
            spawnParticle(s.x + rng(-14, 14), s.y + rng(-10, 10), rng(-10, 10), rng(-24, -6), s.color, 0.35, 3.2, 0, true);
        }

        const d = dist(s, p);
        if (d < p.pickupRadius) {
            s.homing = true;
        }

        if (s.homing) {
            const angle = Math.atan2(p.y - s.y, p.x - s.x);
            s.speed += dt * 620;
            s.x += Math.cos(angle) * s.speed * dt;
            s.y += Math.sin(angle) * s.speed * dt;
        }

        if (d < p.bodyRadius + 22) {
            s.collected = true;
            unlockElement(s.elementKey);
            scrolls.splice(i, 1);
        }
    }

    // Hitung mundur kilatan animasi pembukaan elemen
    for (const k in elementUnlockFlash) {
        if (elementUnlockFlash[k] > 0) {
            elementUnlockFlash[k] = Math.max(0, elementUnlockFlash[k] - dt);
        }
    }

    if (activeUnlockBanner) {
        activeUnlockBanner.timer -= dt;
        if (activeUnlockBanner.timer <= 0) activeUnlockBanner = null;
    }
}

function drawScrolls() {
    const now = Date.now();
    for (const s of scrolls) {
        const bob = Math.sin(s.bobPhase) * 4.5;
        const x = s.x;
        const y = s.y + bob;

        ctx.save();
        ctx.translate(x, y);

        // Bayangan gulungan di tanah
        ctx.save();
        ctx.scale(1, 0.45);
        ctx.fillStyle = 'rgba(6, 20, 10, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 26 - bob * 0.5, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Kelopak cahaya berputar di belakang gulungan
        ctx.save();
        ctx.rotate(now * 0.0012 + s.bobPhase);
        ctx.globalAlpha = 0.25 + 0.12 * Math.sin(s.bobPhase * 1.5);
        ctx.fillStyle = s.glow;
        for (let r = 0; r < 6; r++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-5, -34);
            ctx.lineTo(5, -34);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // Aura lembut berdenyut sesuai warna elemen
        const glowPulse = 0.32 + 0.16 * Math.sin(s.bobPhase * 1.5);
        const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
        auraGrad.addColorStop(0, s.glow);
        auraGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = auraGrad;
        ctx.globalAlpha = glowPulse;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();

        // Lingkaran rune sihir berputar
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.65 + 0.3 * Math.sin(s.bobPhase);
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 1.0;

        // Badan gulungan perkamen kuno dengan gradasi hangat
        const parchGrad = ctx.createLinearGradient(0, -11, 0, 11);
        parchGrad.addColorStop(0, '#fffbef');
        parchGrad.addColorStop(0.6, '#f7ecc9');
        parchGrad.addColorStop(1, '#dfc68c');
        ctx.fillStyle = parchGrad;
        ctx.strokeStyle = '#2d1c10';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-16, -11, 32, 22, 4);
        ctx.fill();
        ctx.stroke();

        // Ujung penggulung kayu & emas (kiri dan kanan)
        const rodGrad = ctx.createLinearGradient(-19, -14, -14, 14);
        rodGrad.addColorStop(0, '#ffeaa7');
        rodGrad.addColorStop(0.5, '#d4af37');
        rodGrad.addColorStop(1, '#8c6216');
        ctx.fillStyle = rodGrad;
        ctx.strokeStyle = '#4a2c11';
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.roundRect(-19, -14, 5.5, 28, 2.5);
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(13.5, -14, 5.5, 28, 2.5);
        ctx.fill(); ctx.stroke();

        // Pita sutra berwarna elemen di bagian tengah
        ctx.fillStyle = s.color;
        ctx.fillRect(-5.5, -11, 11, 22);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-5.5, -10, 11, 20);

        // Simbol ikon elemen di dalam pita
        drawElementIcon(0, 0, 5.5, { icon: s.icon, color: '#ffffff' }, 1.0, '#ffffff');

        ctx.restore();

        // Label nama gulungan melayang di atas gulungan
        ctx.save();
        ctx.font = '800 10.5px "Cinzel", "Segoe UI", sans-serif';
        const labelText = `📜 GULUNGAN ELEMEN ${s.name.toUpperCase()}`;
        const tw = ctx.measureText(labelText).width;
        const pillW = tw + 20, pillH = 21;
        const pillX = x - pillW / 2;
        const pillY = y - 38;

        ctx.fillStyle = 'rgba(10, 32, 18, 0.94)';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.fillText(labelText, x, pillY + 14.5);
        ctx.restore();
    }
}

// ─── Pemain Menerima Damage ──────────────────────────────────
function damagePlayer(amount) {
    player.hp -= amount;
    player.invincible = 0.50;
    if (typeof spawnFloat === 'function') {
        spawnFloat(player.x, player.y - player.bodyRadius, `-${Math.round(amount)}`, '#ff3838', 1.25);
    }
    spawnBurst(player.x, player.y, '#ff3838', 14, 110, 5, 0.45);
    doShake(6.5, 0.25);
    if (player.hp <= 0) {
        player.hp = 0;
        gameState = 'dead';
        if (typeof SoundSystem !== 'undefined') SoundSystem.playGameOver();
    } else if (typeof SoundSystem !== 'undefined') {
        SoundSystem.playPlayerHit();
    }
}

// ─── Aksi Dash / Menghindar (Spasi / Shift) ───────────────────
function triggerDash() {
    const p = player;
    if (p.dashTimer > 0) return;
    if (p.dashCooldown > 0) {
        if (typeof SoundSystem !== 'undefined') SoundSystem.playError();
        if (typeof spawnFloat === 'function') {
            spawnFloat(p.x, p.y - p.bodyRadius - 18, `Dash ${p.dashCooldown.toFixed(1)}s`, '#a3e635', 0.8);
        }
        return;
    }

    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    const len = Math.hypot(dx, dy);
    if (len > 0) {
        dx /= len; dy /= len;
    } else {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
    }

    p.dashDirX = dx;
    p.dashDirY = dy;
    p.dashTimer = 0.16;
    p.dashCooldown = Math.max(1.2, p.dashCooldownMax - (p.dashLevel || 0) * 0.45);
    p.invincible = Math.max(p.invincible, 0.25);

    if (typeof SoundSystem !== 'undefined') SoundSystem.playDash();
    if (typeof spawnBurst === 'function') {
        spawnBurst(p.x, p.y, '#86efac', 12, 130, 4, 0.32, 'leaf');
        spawnBurst(p.x, p.y, '#fef08a', 6, 90, 3, 0.25);
    }
    if (typeof doShake === 'function') doShake(2.2, 0.09);

    // Dash yang sudah di-upgrade menghasilkan gelombang kejut angin di titik awal
    if ((p.dashLevel || 0) > 0 && typeof enemies !== 'undefined') {
        const dashDmg = (22 + p.dashLevel * 16) * (p.damageMult || 1);
        const dashRad = 80 + p.dashLevel * 18;
        if (typeof spells !== 'undefined') {
            spells.push({
                kind: 'area', x: p.x, y: p.y,
                damage: 0, radius: 0, maxRadius: dashRad,
                color: '#4ade80', glow: '#fef08a', visual: 'wind_dash',
                duration: 0.28, maxDuration: 0.28,
                chain: 0, burn: false, slow: 0, stun: 0, knockback: 0, aoe: 0,
                hit: new Set(), name: 'wind_dash', animTime: 0
            });
        }
        for (const e of enemies) {
            if (e.dead) continue;
            if (dist(p, e) < dashRad + e.radius) {
                if (typeof hitEnemy === 'function') hitEnemy(e, dashDmg, '#86efac');
                const ka = Math.atan2(e.y - p.y, e.x - p.x);
                e.vx += Math.cos(ka) * 260;
                e.vy += Math.sin(ka) * 260;
            }
        }
    }
}

// ─── Pembaruan Gerak & Status Pemain ──────────────────────────
function updatePlayer(dt) {
    const p = player;

    p.dashCooldown = Math.max(0, p.dashCooldown - dt);

    if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpeed = 660;
        const nx = p.x + p.dashDirX * dashSpeed * dt;
        const ny = p.y + p.dashDirY * dashSpeed * dt;
        wallSlide(p, nx, ny, p.bodyRadius);
        if (typeof spawnParticle === 'function') {
            spawnParticle(
                p.x + rng(-6, 6), p.y + rng(-6, 6),
                -p.dashDirX * 45 + rng(-20, 20), -p.dashDirY * 45 + rng(-20, 20),
                Math.random() < 0.5 ? '#86efac' : '#fef08a',
                0.24, rng(3, 5), 0, true, 'leaf'
            );
        }
    } else {
        // Gerak dasar (WASD / Panah)
        let dx = 0, dy = 0;
        if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

        const len = Math.hypot(dx, dy);
        if (len > 0) {
            dx /= len; dy /= len;
            p.isMoving = true;
            p.walkPhase += dt * 8;
            if (Math.random() < dt * 9 && typeof spawnParticle === 'function') {
                spawnParticle(
                    p.x + rng(-5, 5), p.y + p.bodyRadius * 0.6 + rng(-2, 2),
                    -dx * rng(10, 24) + rng(-8, 8), -dy * rng(10, 24) + rng(-8, 8),
                    Math.random() < 0.5 ? '#a3e635' : '#d9f99d',
                    0.28, rng(1.8, 3.0), 0, true, 'leaf'
                );
            }
        } else {
            p.isMoving = false;
        }

        const nx = p.x + dx * p.speed * dt;
        const ny = p.y + dy * p.speed * dt;
        wallSlide(p, nx, ny, p.bodyRadius);
    }

    // Koordinat mouse di dunia game (mengikuti kamera)
    mouse.x = mouse.screenX + camera.x;
    mouse.y = mouse.screenY + camera.y;
    p.angle = Math.atan2(mouse.y - p.y, mouse.x - p.x);

    p.castCooldown = Math.max(0, p.castCooldown - dt);
    p.invincible = Math.max(0, p.invincible - dt);
    p.mana = Math.min(p.maxMana, p.mana + p.manaRegen * dt);

    if (mouse.leftPending) {
        if (p.castCooldown <= 0) castSpell('left');
        mouse.leftPending = false;
    }
    if (mouse.rightPending) {
        if (p.castCooldown <= 0) castSpell('right');
        mouse.rightPending = false;
    }
}

// ─── Menggambar Karakter Penyihir Hutan Sihir ─────────────────
function drawPlayer() {
    const p = player;
    const now = Date.now();
    ctx.save();
    ctx.translate(p.x, p.y);

    // Aura kecepatan angin & daun saat melakukan Dash
    if (p.dashTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#86efac';
        ctx.fillStyle = 'rgba(134, 239, 172, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.bodyRadius * 1.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    // Bayangan oval lembut di bawah kaki penyihir
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(7, 26, 12, 0.42)';
    ctx.beginPath();
    ctx.arc(0, p.bodyRadius + 10, p.bodyRadius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(p.angle);

    const bob = p.isMoving ? Math.sin(p.walkPhase) * 2.2 : Math.sin(now * 0.003) * 0.6;
    const isFlashing = p.dashTimer <= 0 && p.invincible > 0 && Math.floor(now / 80) % 2 === 0;
    const activeOrbColor = p.queue.length ? ELEMENTS[p.queue[p.queue.length - 1]].color : '#f5d97e';
    const activeOrbGlow = p.queue.length ? ELEMENTS[p.queue[p.queue.length - 1]].glow : '#fef08a';

    // ── Jubah Penyihir Berkibar di Belakang ──
    const flutter = Math.sin(now * 0.008 + (p.isMoving ? p.walkPhase : 0)) * (p.isMoving ? 3.5 : 1.5);
    ctx.fillStyle = isFlashing ? '#ffffff' : '#b91c1c';
    ctx.strokeStyle = '#191418';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -8 + bob * 0.5);
    ctx.quadraticCurveTo(-18, -11 + flutter, -24 - (p.isMoving ? 3 : 0), -4 + flutter);
    ctx.lineTo(-19, bob);
    ctx.lineTo(-24 - (p.isMoving ? 3 : 0), 5 - flutter * 0.8);
    ctx.quadraticCurveTo(-18, 11 - flutter * 0.8, -6, 8 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Garis tepi emas pada jubah
    if (!isFlashing) {
        ctx.strokeStyle = '#f5d97e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-18, -7 + flutter * 0.6);
        ctx.lineTo(-21, bob);
        ctx.lineTo(-18, 7 - flutter * 0.5);
        ctx.stroke();
    }

    // ── Tongkat Sihir Hutan Hidup (Tangan Kanan) ──
    ctx.save();
    // Batang tongkat kayu mahoni berukir
    ctx.strokeStyle = '#4a2912';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 7 + bob);
    ctx.lineTo(24, 5 + bob);
    ctx.stroke();

    ctx.strokeStyle = '#8b5228';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, 7 + bob);
    ctx.lineTo(24, 5 + bob);
    ctx.stroke();

    // Sulur hijau zamrud & daun kecil melilit tongkat
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(11, 7.5 + bob);
    ctx.quadraticCurveTo(15, 3.5 + bob, 19, 6.2 + bob);
    ctx.stroke();

    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(17, 3.5 + bob, 3.2, 1.6, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Lingkaran aura kristal elemen di ujung tongkat
    const orbAura = ctx.createRadialGradient(26.5, 4.5 + bob, 1, 26.5, 4.5 + bob, 12);
    orbAura.addColorStop(0, activeOrbGlow);
    orbAura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = orbAura;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(26.5, 4.5 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Penjepit emas & bola kristal bercahaya
    ctx.fillStyle = activeOrbColor;
    ctx.strokeStyle = '#18241b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(26.5, 4.5 + bob, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kilatan cahaya pada kristal tongkat
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(25.2, 3.2 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ── Tangan (Sarung Tangan Hangat dengan Manset Zamrud) ──
    ctx.fillStyle = isFlashing ? '#ffffff' : '#ffd3b6';
    ctx.strokeStyle = '#18241b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(9, 6.5 + bob, 3.6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, -6.5 + bob, 3.6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // ── Kerah Bahu Berhias Zamrud & Badan Jubah ──
    ctx.fillStyle = isFlashing ? '#ffffff' : '#1b6b3a';
    ctx.strokeStyle = '#142219';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-2, bob, p.bodyRadius * 0.96, p.bodyRadius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lapisan jubah dalam berwarna merah tua
    ctx.fillStyle = isFlashing ? '#ffffff' : '#dc2626';
    ctx.beginPath();
    ctx.ellipse(-1, bob, p.bodyRadius * 0.82, p.bodyRadius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ── Tudung Kepala Lancip (Merah Tua dengan List Emas) ──
    const hoodGrad = ctx.createRadialGradient(2, -3 + bob, 2, -1, bob, p.bodyRadius * 0.95);
    hoodGrad.addColorStop(0, isFlashing ? '#ffffff' : '#f87171');
    hoodGrad.addColorStop(0.55, isFlashing ? '#ffffff' : '#dc2626');
    hoodGrad.addColorStop(1, isFlashing ? '#ffffff' : '#991b1b');

    ctx.fillStyle = hoodGrad;
    ctx.strokeStyle = '#142219';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(0, bob, p.bodyRadius * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ujung lancip tudung mengarah ke belakang
    ctx.fillStyle = isFlashing ? '#ffffff' : '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-p.bodyRadius * 0.55, -p.bodyRadius * 0.48 + bob);
    ctx.lineTo(-p.bodyRadius * 1.38, bob);
    ctx.lineTo(-p.bodyRadius * 0.55, p.bodyRadius * 0.48 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bros daun emas di puncak tudung
    if (!isFlashing) {
        ctx.fillStyle = '#f5d97e';
        ctx.beginPath();
        ctx.arc(-p.bodyRadius * 0.35, bob, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // ── Bayangan Wajah Gelap di Dalam Tudung ──
    ctx.fillStyle = '#161116';
    ctx.beginPath();
    ctx.arc(3.2, bob, p.bodyRadius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // ── Mata Berkilau Warna Emas-Amber ──
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(5.4, -3 + bob, 2.3, 0, Math.PI * 2);
    ctx.arc(5.4, 3 + bob, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6.0, -3 + bob, 1.0, 0, Math.PI * 2);
    ctx.arc(6.0, 3 + bob, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ── Antrean Elemen Melayang di Atas Kepala Pemain ──
    if (player.queue.length > 0) {
        drawQueueAbovePlayer();
    }
}

// ─── Gambar Antrean Elemen di Atas Kepala Pemain ─────────────
function drawQueueAbovePlayer() {
    const p = player;
    const total = p.queue.length;
    const gap = 30;
    const sz = 24;
    const startX = p.x - ((total - 1) * gap) / 2;
    const baseY = p.y - p.bodyRadius - 44;

    for (let i = 0; i < total; i++) {
        const el = ELEMENTS[p.queue[i]];
        const x = startX + i * gap;
        const bob = Math.sin(Date.now() * 0.005 + i * 1.5) * 3;
        const y = baseY + bob;

        ctx.save();
        // Aura luar lembut sesuai warna elemen
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = el.glow;
        ctx.beginPath();
        ctx.arc(x, y, sz / 2 + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Badan medali antrean elemen
        const medGrad = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, sz / 2);
        medGrad.addColorStop(0, el.glow);
        medGrad.addColorStop(1, el.color);
        ctx.fillStyle = medGrad;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, sz / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#112217';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, sz / 2 + 1.5, 0, Math.PI * 2);
        ctx.stroke();

        // Ikon elemen tajam di dalam medali
        drawElementIcon(x, y, 7, el, 1.0, '#ffffff');

        // Label angka tombol di bawah medali
        ctx.fillStyle = '#fef3c7';
        ctx.font = '800 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0d2214';
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.strokeText(`[${el.key}]`, x, y + sz / 2 + 12);
        ctx.fillText(`[${el.key}]`, x, y + sz / 2 + 12);

        ctx.restore();
    }

    // Indikator waktu tunggu (cooldown) mantra di atas antrean elemen
    if (typeof getSpellKey === 'function' && typeof getSpellCooldown === 'function') {
        const key = getSpellKey(p.queue);
        const cd = key ? getSpellCooldown(key) : 0;
        if (cd > 0) {
            const badgeW = 68, badgeH = 18;
            const badgeX = p.x - badgeW / 2;
            const badgeY = baseY - 25;

            ctx.save();
            ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 9.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`⏳ ${cd.toFixed(1)}s`, p.x, badgeY + 12.5);
            ctx.restore();
        }
    }
}

// ─── Penggambar Ikon Vektor untuk 4 Elemen ───────────────────
function drawElementIcon(x, y, r, el, alpha = 1, iconColor = null) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = iconColor || el.color;
    ctx.strokeStyle = '#112217';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';

    if (el.icon === 'triangle') {
        // Ikon Api (Nyala Api)
        ctx.beginPath();
        ctx.moveTo(x, y - r * 1.05);
        ctx.quadraticCurveTo(x + r * 0.95, y + r * 0.1, x + r * 0.85, y + r * 0.78);
        ctx.lineTo(x - r * 0.85, y + r * 0.78);
        ctx.quadraticCurveTo(x - r * 0.95, y + r * 0.1, x, y - r * 1.05);
        ctx.closePath();
        ctx.fill();
        if (!iconColor) {
            ctx.stroke();
            ctx.fillStyle = '#ffeaa7';
            ctx.beginPath();
            ctx.moveTo(x, y - r * 0.35);
            ctx.lineTo(x + r * 0.42, y + r * 0.58);
            ctx.lineTo(x - r * 0.42, y + r * 0.58);
            ctx.closePath();
            ctx.fill();
        }
    } else if (el.icon === 'drop' || el.icon === 'circle') {
        // Ikon Air (Tetesan Air Mengkilap)
        ctx.beginPath();
        ctx.arc(x, y + r * 0.18, r * 0.78, 0, Math.PI);
        ctx.lineTo(x, y - r * 1.05);
        ctx.closePath();
        ctx.fill();
        if (!iconColor) {
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(x - r * 0.24, y + r * 0.25, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (el.icon === 'square') {
        // Ikon Tanah (Kristal Batu)
        ctx.beginPath();
        ctx.roundRect(x - r * 0.82, y - r * 0.82, r * 1.64, r * 1.64, 3);
        ctx.fill();
        if (!iconColor) {
            ctx.stroke();
            ctx.fillStyle = '#f6e58d';
            ctx.beginPath();
            ctx.moveTo(x - r * 0.45, y - r * 0.45);
            ctx.lineTo(x + r * 0.45, y - r * 0.45);
            ctx.lineTo(x, y);
            ctx.closePath();
            ctx.fill();
        }
    } else if (el.icon === 'bolt') {
        // Ikon Petir (Halilintar)
        ctx.beginPath();
        ctx.moveTo(x + r * 0.35, y - r);
        ctx.lineTo(x - r * 0.32, y - r * 0.02);
        ctx.lineTo(x + r * 0.32, y - r * 0.02);
        ctx.lineTo(x - r * 0.35, y + r);
        ctx.lineTo(x + r * 0.18, y + r * 0.08);
        ctx.lineTo(x - r * 0.24, y + r * 0.08);
        ctx.closePath();
        ctx.fill();
        if (!iconColor) ctx.stroke();
    }
    ctx.restore();
}

