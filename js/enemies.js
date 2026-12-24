// ============================================================
//  PASSURA: Arena Hutan Sihir — js/enemies.js
//  Tipe Musuh, 3 Boss, Gambar Karakter, AI, Proyektil & Jebakan
// ============================================================

// ─── Daftar Musuh & Definisi Statistik Dasar ─────────────────
const enemies = [];
let enemyIdCounter = 0;

const ENEMY_TYPES = {
    goblin: {
        name: 'Goblin', hp: 65, speed: 85, damage: 16, radius: 14,
        color: '#6bb343', darkColor: '#4d8a2f',
        xpValue: 5, drawFn: drawGoblin
    },
    skeleton: {
        name: 'Skeleton', hp: 50, speed: 105, damage: 14, radius: 13,
        color: '#e4e7eb', darkColor: '#2c3e50',
        xpValue: 4, drawFn: drawSkeleton
    },
    golem: {
        name: 'Golem', hp: 220, speed: 50, damage: 38, radius: 22,
        color: '#576574', darkColor: '#222f3e',
        xpValue: 20, drawFn: drawGolem
    },
    wizard: {
        name: 'Wizard', hp: 85, speed: 60, damage: 22, radius: 14,
        color: '#8e44ad', darkColor: '#5b2c6f',
        xpValue: 15, drawFn: drawWizardEnemy, ranged: true, shootCd: 0, shootRate: 2.3
    },
    wraith: {
        name: 'Wraith', hp: 65, speed: 125, damage: 24, radius: 12,
        color: '#9b59b6', darkColor: '#4a235a',
        xpValue: 11, drawFn: drawWraith, phaseTimer: 0
    },
    swarm: {
        name: 'Hornet Imp', hp: 28, speed: 150, damage: 10, radius: 9,
        color: '#a3e635', darkColor: '#3f6212',
        xpValue: 3, drawFn: drawSwarm
    },
    charger: {
        name: 'Thorn Charger', hp: 115, speed: 74, damage: 28, radius: 17,
        color: '#c2410c', darkColor: '#7c2d12',
        xpValue: 14, drawFn: drawCharger
    },
    shielded: {
        name: 'Runic Sentinel', hp: 105, speed: 68, damage: 22, radius: 16,
        color: '#0f766e', darkColor: '#134e4a',
        xpValue: 16, drawFn: drawShielded
    },

    // ── Daftar Boss (Wave 5, 10, 15, dan Siklus Endless) ──
    boss_water: {
        name: 'Aqua Overlord', hp: 850, speed: 52, damage: 20, radius: 34,
        color: '#0984e3', darkColor: '#0c2461', glow: '#74b9ff',
        xpValue: 120, drawFn: drawAquaBoss, isBoss: true, bossElement: '2',
        title: 'Penguasa Samudra'
    },
    boss_earth: {
        name: 'Terra Titan', hp: 1800, speed: 42, damage: 32, radius: 40,
        color: '#b7791f', darkColor: '#78350f', glow: '#d69e2e',
        xpValue: 240, drawFn: drawTerraBoss, isBoss: true, bossElement: '3',
        title: 'Raksasa Granit'
    },
    boss_lightning: {
        name: 'Volt Archon', hp: 3200, speed: 70, damage: 34, radius: 32,
        color: '#9b59b6', darkColor: '#6c5ce7', glow: '#a29bfe',
        xpValue: 400, drawFn: drawVoltBoss, isBoss: true, bossElement: '4',
        title: 'Dewa Badai Halilintar'
    },
};

function spawnEnemy(type, x, y, opts = {}) {
    const t = ENEMY_TYPES[type];
    if (!t) return null;
    const wn = (typeof wave !== 'undefined' && wave.number > 0) ? wave.number : 1;

    // Penskalaan HP & Damage per wave (dan siklus boss setelah Wave 15)
    const waveHpMult = 1 + (wn - 1) * 0.14;
    const waveDmgMult = 1 + (wn - 1) * 0.08;
    const waveXpMult = 1 + (wn - 1) * 0.08;
    const bossCycleScale = wn <= 15 ? 1 : (1 + Math.floor((wn - 15) / 5) * 0.65 + (wn - 15) * 0.06);
    const bossDmgScale = wn <= 15 ? 1 : (1 + (wn - 15) * 0.05);

    const isElite = !t.isBoss && (opts.isElite || (wn >= 4 && Math.random() < Math.min(0.28, 0.05 + wn * 0.014)));

    let finalHp = Math.round(t.hp * (t.isBoss ? bossCycleScale : waveHpMult));
    let finalDamage = Math.round(t.damage * (t.isBoss ? bossDmgScale : waveDmgMult));
    let finalSpeed = t.speed;
    let finalRadius = t.radius;
    let finalXp = Math.round((t.xpValue || 5) * (t.isBoss ? Math.max(1, bossCycleScale * 0.8) : waveXpMult));

    if (isElite) {
        finalHp = Math.round(finalHp * 1.85);
        finalDamage = Math.round(finalDamage * 1.25);
        finalSpeed = Math.round(finalSpeed * 1.18);
        finalRadius = Math.round(finalRadius * 1.18);
        finalXp = Math.round(finalXp * 2.2);
    }

    // Pilih elemen perisai dari elemen yang sudah terbuka (khusus Runic Sentinel)
    let shieldElement = null;
    if (type === 'shielded') {
        const unlocked = ['1', '2', '3', '4'].filter(k => typeof isElementUnlocked === 'function' ? isElementUnlocked(k) : k === '1');
        if (unlocked.length > 1) {
            shieldElement = unlocked[Math.floor(Math.random() * unlocked.length)];
        } else {
            shieldElement = '2'; // Cadangan aman jika muncul lebih awal
        }
    }

    const title = t.isBoss ? `${t.title} (Wave ${wn} Boss)` : t.title;

    const e = {
        id: enemyIdCounter++,
        type, ...t,
        title,
        isElite,
        shieldElement,
        damage: finalDamage,
        speed: finalSpeed,
        radius: finalRadius,
        xpValue: finalXp,
        x, y,
        hp: finalHp, maxHp: finalHp,
        angle: 0,
        vx: 0, vy: 0,
        walkPhase: rng(0, Math.PI * 2),
        flashTimer: 0,
        stunTimer: 0,
        stunImmune: 0,
        bossDmgScale,
        slowTimer: 0, slowFactor: 1,
        burnTimer: 0,
        shootCd: t.shootCd || 0,
        phaseTimer: t.phaseTimer || 0,
        blinkCd: rng(2.2, 3.6),
        chargeCd: rng(1.4, 2.5),
        chargePrep: 0,
        chargeActive: 0,
        chargeAngle: 0,
        dead: false,
        // Sistem navigasi & anti-nyangkut di dinding
        lastX: x,
        lastY: y,
        stuckTimer: 0,
        steerTimer: 0,
        steerAngle: 0,
        // Timer serangan skill boss
        bossSkillTimer: 2.2,
        bossSkillIndex: 0,
    };
    enemies.push(e);
    return e;
}

// ── [MUSUH GOBLIN] Pengintai Hutan dengan Tombak & Rompi ─────
function drawGoblin(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan di tanah
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.36)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 7, e.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const skinColor = isHit ? '#ffffff' : '#9ae64e';
    const skinDark = isHit ? '#ffffff' : '#5aa62b';
    const vestColor = isHit ? '#ffffff' : '#8b4513';
    const legSwing = Math.sin(e.walkPhase) * 6;
    const armSwing = Math.sin(e.walkPhase + Math.PI) * 6.5;

    ctx.strokeStyle = '#122116';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Kaki goblin
    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.roundRect(-7, e.radius * 0.25 + legSwing, 5, 8, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(2, e.radius * 0.25 - legSwing, 5, 8, 2);
    ctx.fill(); ctx.stroke();

    // Belati / Tombak kayu bergerigi di tangan kanan
    if (!isHit) {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(e.radius * 0.85, -e.radius * 0.35 - armSwing);
        ctx.lineTo(e.radius * 1.45, -e.radius * 0.8 - armSwing);
        ctx.lineTo(e.radius * 1.05, -e.radius * 0.15 - armSwing);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    }

    // Lengan goblin
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.9, -e.radius * 0.4 + armSwing, 4.5, 8, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(e.radius * 0.6, -e.radius * 0.4 - armSwing, 4.5, 8, 2);
    ctx.fill(); ctx.stroke();

    // Rompi kulit penjelajah / Badan
    ctx.fillStyle = vestColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 0.72, e.radius * 0.66, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Kilau gesper sabuk
    if (!isHit) {
        ctx.fillStyle = '#f5d97e';
        ctx.fillRect(-2.5, e.radius * 0.2, 5, 3);
    }

    // Telinga goblin lancip ekspresif
    const earWiggle = Math.sin(e.walkPhase * 1.3) * 1.5;
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.55, -e.radius * 0.6);
    ctx.lineTo(-e.radius * 1.38, -e.radius * 1.02 + earWiggle);
    ctx.lineTo(-e.radius * 0.38, -e.radius * 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(e.radius * 0.55, -e.radius * 0.6);
    ctx.lineTo(e.radius * 1.38, -e.radius * 1.02 - earWiggle);
    ctx.lineTo(e.radius * 0.38, -e.radius * 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Kepala dengan pencahayaan matahari hutan
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(0, -e.radius * 0.65, e.radius * 0.76, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Mata kuning menyala garang
    if (!isHit) {
        ctx.fillStyle = '#122116';
        ctx.beginPath();
        ctx.arc(3.6, -e.radius * 0.66, 2.7, 0, Math.PI * 2);
        ctx.arc(-3.6, -e.radius * 0.66, 2.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffd32a';
        ctx.beginPath();
        ctx.arc(3.6, -e.radius * 0.66, 1.7, 0, Math.PI * 2);
        ctx.arc(-3.6, -e.radius * 0.66, 1.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(4.1, -e.radius * 0.72, 0.7, 0, Math.PI * 2);
        ctx.arc(-3.1, -e.radius * 0.72, 0.7, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH SKELETON] Tengkorak Berlumut Pengintai ──────────────
function drawSkeleton(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan di tanah
    ctx.save();
    ctx.scale(1, 0.42);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.32)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 7, e.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const boneColor = isHit ? '#ffffff' : '#f1ede1';
    const boneShade = isHit ? '#ffffff' : '#cbd5e1';
    const legSwing = Math.sin(e.walkPhase) * 7;
    const armSwing = Math.sin(e.walkPhase + Math.PI) * 8;

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Kaki tengkorak
    ctx.fillStyle = boneShade;
    ctx.beginPath();
    ctx.roundRect(-6, e.radius * 0.2 + legSwing, 4.2, 10, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(2, e.radius * 0.2 - legSwing, 4.2, 10, 2);
    ctx.fill(); ctx.stroke();

    // Pedang melengkung berkarat di tangan
    if (!isHit) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(e.radius * 0.8, -e.radius * 0.3 - armSwing);
        ctx.quadraticCurveTo(e.radius * 1.45, -e.radius * 0.65 - armSwing, e.radius * 1.25, -e.radius * 1.15 - armSwing);
        ctx.lineTo(e.radius * 0.9, -e.radius * 0.55 - armSwing);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    }

    // Lengan tengkorak
    ctx.fillStyle = boneColor;
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.9, -e.radius * 0.3 + armSwing, 3.8, 9, 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(e.radius * 0.6, -e.radius * 0.3 - armSwing, 3.8, 9, 2);
    ctx.fill(); ctx.stroke();

    // Tulang rusuk badan
    ctx.fillStyle = boneColor;
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.48, -e.radius * 0.2, e.radius * 0.96, e.radius * 0.72, 3);
    ctx.fill(); ctx.stroke();

    // Sulur lumut menjuntai di bahu
    if (!isHit) {
        ctx.strokeStyle = '#2d8a3e';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-e.radius * 0.4, -e.radius * 0.15);
        ctx.quadraticCurveTo(0, e.radius * 0.15, e.radius * 0.4, e.radius * 0.4);
        ctx.stroke();
    }

    // Kepala tengkorak
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.1;
    ctx.fillStyle = boneColor;
    ctx.beginPath();
    ctx.arc(0, -e.radius * 0.7, e.radius * 0.72, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Rongga mata dengan percikan jiwa hijau zamrud
    if (!isHit) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(3.5, -e.radius * 0.72, 2.7, 0, Math.PI * 2);
        ctx.arc(-3.5, -e.radius * 0.72, 2.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(3.5, -e.radius * 0.72, 1.3, 0, Math.PI * 2);
        ctx.arc(-3.5, -e.radius * 0.72, 1.3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH GOLEM] Penjaga Batu Granit Kuno Berlumut ─────────
function drawGolem(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan berat di tanah
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.42)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 9, e.radius * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const stoneColor = isHit ? '#ffffff' : '#64748b';
    const stoneDark = isHit ? '#ffffff' : '#334155';
    const fistSwing = Math.sin(e.walkPhase * 0.8) * 3.5;

    ctx.strokeStyle = '#142019';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';

    // Tinju batu granit besar
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.roundRect(e.radius * 0.3, -e.radius * 1.05 + fistSwing, e.radius * 0.55, e.radius * 0.48, 5);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(e.radius * 0.3, e.radius * 0.58 - fistSwing, e.radius * 0.55, e.radius * 0.48, 5);
    ctx.fill(); ctx.stroke();

    // Badan batu bersudut kokoh
    ctx.fillStyle = stoneColor;
    ctx.beginPath();
    const pts = 8;
    for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const rad = e.radius * (0.86 + 0.14 * Math.sin(i * 3 + e.walkPhase * 0.3));
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Lapisan lumut hijau & tunas di bahu
    if (!isHit) {
        ctx.fillStyle = '#389e45';
        ctx.beginPath();
        ctx.ellipse(-e.radius * 0.3, -e.radius * 0.45, e.radius * 0.45, e.radius * 0.25, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7bed65';
        ctx.beginPath();
        ctx.ellipse(-e.radius * 0.35, -e.radius * 0.48, e.radius * 0.24, e.radius * 0.12, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Inti rune & mata kuning-emas menyala
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(6, -5, 3.6, 0, Math.PI * 2);
        ctx.arc(6, 5, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(6.6, -5, 1.5, 0, Math.PI * 2);
        ctx.arc(6.6, 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH WIZARD] Penyihir Gelap Hutan Penembak Jarak Jauh ───
function drawWizardEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan di tanah
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.36)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 7, e.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const robeColor = isHit ? '#ffffff' : e.color;
    const hatColor = isHit ? '#ffffff' : e.darkColor;

    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    // Tongkat kayu bengkok & bola kristal ungu menyala
    ctx.strokeStyle = '#5d3a22';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.lineTo(22, 7);
    ctx.stroke();

    if (!isHit) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
        ctx.beginPath();
        ctx.arc(23, 7, 8, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = isHit ? '#ffffff' : '#c084fc';
    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(23, 7, 4.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Badan jubah penyihir
    ctx.fillStyle = robeColor;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.85, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Garis tepi emas pada jubah
    if (!isHit) {
        ctx.strokeStyle = '#f5d97e';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.65, -0.9, 0.9);
        ctx.stroke();
    }

    // Topi lancip tinggi penyihir gelap
    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.65, -e.radius * 0.55);
    ctx.lineTo(-e.radius * 1.85, 0);
    ctx.lineTo(-e.radius * 0.65, e.radius * 0.55);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Pita topi & mata menyala
    if (!isHit) {
        ctx.fillStyle = '#e056fd';
        ctx.beginPath();
        ctx.arc(5, -3.2, 2.1, 0, Math.PI * 2);
        ctx.arc(5, 3.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH WRAITH] Roh Hantu Hutan Transparan (Bisa Blink) ──
function drawWraith(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const ghostColor = isHit ? '#ffffff' : '#a855f7';
    const bob = Math.sin(e.phaseTimer * 5) * 3.5;

    // Lingkaran aura roh lembut
    if (!isHit) {
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, e.radius * 1.9);
        aura.addColorStop(0, 'rgba(192, 132, 252, 0.45)');
        aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = ghostColor;
    ctx.strokeStyle = '#2e1065';
    ctx.lineWidth = 2;

    // Ekor kain hantu berkibar
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, Math.PI * 0.5, Math.PI * 1.5, true);
    ctx.lineTo(-e.radius * 1.4 + bob, -e.radius * 0.55);
    ctx.lineTo(-e.radius * 1.95 - bob * 0.5, 0);
    ctx.lineTo(-e.radius * 1.4 + bob, e.radius * 0.55);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Inti ektoplasma terang di dalam tubuh
    if (!isHit) {
        ctx.fillStyle = '#e9d5ff';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(1, 0, e.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();

        // Mata merah-emas tajam
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.arc(4.5, -3.2, 2.4, 0, Math.PI * 2);
        ctx.arc(4.5, 3.2, 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(5, -3.2, 1.0, 0, Math.PI * 2);
        ctx.arc(5, 3.2, 1.0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH SWARM] Tawon Duri Hutan (Hornet Imp) Super Cepat ──
function drawSwarm(e) {
    const wingFlap = Math.sin(Date.now() * 0.03 + e.id) * 4;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan musuh
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.3)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 9, e.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    ctx.strokeStyle = '#14260e';
    ctx.lineWidth = 1.8;

    // Sayap serangga transparan bergetar cepat
    ctx.fillStyle = isHit ? '#ffffff' : 'rgba(236, 253, 245, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-2, -e.radius * 0.9 - wingFlap * 0.3, e.radius * 0.55, e.radius * 0.85, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-2, e.radius * 0.9 + wingFlap * 0.3, e.radius * 0.55, e.radius * 0.85, 0.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Badan belang hijau/emas mirip tawon
    ctx.fillStyle = isHit ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 1.1, e.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (!isHit) {
        ctx.fillStyle = '#365314';
        ctx.fillRect(-4, -e.radius * 0.65, 3, e.radius * 1.3);

        // Ujung sengat ekor
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(e.radius * 0.95, -2.5);
        ctx.lineTo(e.radius * 1.5, 0);
        ctx.lineTo(e.radius * 0.95, 2.5);
        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(e.radius * 0.45, -3, 1.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.45, 3, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH CHARGER] Babi Duri Penyeruduk (Thorn Charger) ─────
function drawCharger(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Garis peringatan merah sebelum menyeruduk
    if (e.chargePrep > 0) {
        ctx.save();
        ctx.rotate(e.chargeAngle);
        const pulse = 0.45 + 0.4 * Math.sin(Date.now() * 0.025);
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(220, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    // Bayangan musuh
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.38)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 8, e.radius * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.chargePrep > 0 || e.chargeActive > 0 ? e.chargeAngle : e.angle);

    const isHit = e.flashTimer > 0;
    ctx.strokeStyle = '#1f1008';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';

    // Tempurung punggung berduri keras
    ctx.fillStyle = isHit ? '#ffffff' : (e.chargeActive > 0 ? '#ef4444' : e.color);
    ctx.beginPath();
    ctx.ellipse(-1, 0, e.radius * 1.05, e.radius * 0.84, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Sepasang taring gading penyeruduk
    ctx.fillStyle = isHit ? '#ffffff' : '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(e.radius * 0.5, -e.radius * 0.55);
    ctx.lineTo(e.radius * 1.48, -e.radius * 0.38);
    ctx.lineTo(e.radius * 0.72, -e.radius * 0.15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(e.radius * 0.5, e.radius * 0.55);
    ctx.lineTo(e.radius * 1.48, e.radius * 0.38);
    ctx.lineTo(e.radius * 0.72, e.radius * 0.15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (!isHit) {
        // Garis belang punggung
        ctx.fillStyle = e.darkColor;
        ctx.beginPath();
        ctx.ellipse(-4, 0, e.radius * 0.55, e.radius * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mata garang menyala
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(e.radius * 0.45, -5, 2.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.45, 5, 2.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [MUSUH SHIELDED] Penjaga Perisai Elemen (Runic Sentinel) ─
function drawShielded(e) {
    const el = (typeof ELEMENTS !== 'undefined' && e.shieldElement) ? ELEMENTS[e.shieldElement] : null;
    const shieldColor = el ? el.color : '#38bdf8';

    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan musuh
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.38)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 8, e.radius * 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cincin perisai elemen berputar mengelilingi penjaga
    ctx.save();
    ctx.rotate(Date.now() * 0.003 + e.id);
    ctx.strokeStyle = shieldColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    ctx.strokeStyle = '#091f18';
    ctx.lineWidth = 2.4;

    // Badan penjaga lapis baja
    ctx.fillStyle = isHit ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.82, -e.radius * 0.85, e.radius * 1.64, e.radius * 1.7, 6);
    ctx.fill(); ctx.stroke();

    // Pelat perisai rune di bagian depan
    ctx.fillStyle = isHit ? '#ffffff' : shieldColor;
    ctx.beginPath();
    ctx.roundRect(e.radius * 0.38, -e.radius * 0.78, 6, e.radius * 1.56, 3);
    ctx.fill(); ctx.stroke();

    if (!isHit) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(3, -4.5, 2.4, 0, Math.PI * 2);
        ctx.arc(3, 4.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();

    // Label kecil kekebalan elemen di bawah penjaga
    if (el && typeof drawElementIcon === 'function') {
        ctx.save();
        ctx.fillStyle = 'rgba(9, 25, 16, 0.9)';
        ctx.strokeStyle = shieldColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(e.x + e.radius + 3, e.y - e.radius + 2, 8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        drawElementIcon(e.x + e.radius + 3, e.y - e.radius + 2, 4.5, el, 1.0, '#ffffff');
        ctx.restore();
    }
}

// ── [BOSS 1 - WAVE 5] Aqua Overlord (Penguasa Samudra) ───────
function drawAquaBoss(e) {
    const time = Date.now() * 0.003;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Aura pusaran air sungai di bawah boss
    ctx.save();
    ctx.rotate(time * 0.8);
    ctx.strokeStyle = 'rgba(116, 185, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Bayangan raksasa boss
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(4, 20, 30, 0.42)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 10, e.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bola-bola air berkilau mengorbit mengelilingi boss
    for (let k = 0; k < 4; k++) {
        const orbitA = time + (k / 4) * Math.PI * 2;
        const ox = Math.cos(orbitA) * (e.radius + 15);
        const oy = Math.sin(orbitA) * (e.radius + 15) * 0.65;
        ctx.fillStyle = '#74b9ff';
        ctx.strokeStyle = '#0984e3';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox - 1.5, oy - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const bodyColor = isHit ? '#ffffff' : e.color;
    const darkColor = isHit ? '#ffffff' : e.darkColor;

    ctx.strokeStyle = '#0a1c30';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Sirip samping naga air (Leviathan)
    const finWave = Math.sin(e.walkPhase * 0.8) * 4.5;
    ctx.fillStyle = isHit ? '#ffffff' : '#00cec9';
    ctx.beginPath();
    ctx.moveTo(-10, -e.radius * 0.68);
    ctx.lineTo(-e.radius * 1.35, -e.radius * 1.25 + finWave);
    ctx.lineTo(-e.radius * 0.42, -e.radius * 0.28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, e.radius * 0.68);
    ctx.lineTo(-e.radius * 1.35, e.radius * 1.25 - finWave);
    ctx.lineTo(-e.radius * 0.42, e.radius * 0.28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Cangkang tubuh lapis baja biru laut
    const shellGrad = ctx.createRadialGradient(8, -6, 4, 0, 0, e.radius * 1.1);
    shellGrad.addColorStop(0, isHit ? '#ffffff' : '#38bdf8');
    shellGrad.addColorStop(0.65, bodyColor);
    shellGrad.addColorStop(1, darkColor);
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 1.06, e.radius * 0.86, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Mahkota sirip emas-biru di kepala
    ctx.fillStyle = isHit ? '#ffffff' : '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(e.radius * 0.3, -e.radius * 0.7);
    ctx.lineTo(e.radius * 0.95, 0);
    ctx.lineTo(e.radius * 0.3, e.radius * 0.7);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Pelat rune samudra di punggung
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.arc(-e.radius * 0.3, 0, e.radius * 0.44, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Mata biru menyala tajam
    if (!isHit) {
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(e.radius * 0.46, -e.radius * 0.34, 4.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.46, e.radius * 0.34, 4.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.radius * 0.52, -e.radius * 0.34, 2.1, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.52, e.radius * 0.34, 2.1, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [BOSS 2 - WAVE 10] Terra Titan (Raksasa Granit) ──────────
function drawTerraBoss(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Cincin aura gelombang kejut tanah
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 10 + Math.sin(Date.now() * 0.005) * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Bayangan berat boss tanah
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(6, 20, 10, 0.46)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 12, e.radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const stoneColor = isHit ? '#ffffff' : e.color;
    const darkStone = isHit ? '#ffffff' : e.darkColor;

    ctx.strokeStyle = '#181410';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Kepalan batu raksasa berlapis lumut
    const punchBob = Math.sin(e.walkPhase * 0.7) * 5.5;
    ctx.fillStyle = darkStone;
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.2, -e.radius * 1.32 + punchBob, e.radius * 0.78, e.radius * 0.66, 7);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-e.radius * 0.2, e.radius * 0.68 - punchBob, e.radius * 0.78, e.radius * 0.66, 7);
    ctx.fill(); ctx.stroke();

    // Badan batu granit bersudut raksasa
    ctx.fillStyle = stoneColor;
    ctx.beginPath();
    const pts = 8;
    for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const rad = e.radius * (0.9 + 0.12 * Math.cos(i * 3));
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Bahu berlumut tebal & inti rune emas menyala
    if (!isHit) {
        ctx.fillStyle = '#389e45';
        ctx.beginPath();
        ctx.ellipse(-e.radius * 0.35, -e.radius * 0.45, e.radius * 0.4, e.radius * 0.22, -0.4, 0, Math.PI * 2);
        ctx.ellipse(-e.radius * 0.35, e.radius * 0.45, e.radius * 0.4, e.radius * 0.22, 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Inti rune emas menyala di dada
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(-e.radius * 0.34, -e.radius * 0.34, e.radius * 0.68, e.radius * 0.68, 5);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Celah mata menyala kuning bara
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(e.radius * 0.56, -e.radius * 0.3, 4.4, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.56, e.radius * 0.3, 4.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.radius * 0.62, -e.radius * 0.3, 2.0, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.62, e.radius * 0.3, 2.0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ── [BOSS 3 - WAVE 15] Volt Archon (Dewa Badai Halilintar) ───
function drawVoltBoss(e) {
    const time = Date.now() * 0.004;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Bayangan melayang boss petir
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(12, 10, 28, 0.4)';
    ctx.beginPath();
    ctx.arc(0, e.radius + 10, e.radius * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pilar rune magnetik melayang mengorbit boss
    const obsPts = [];
    for (let k = 0; k < 5; k++) {
        const orbitA = time + (k / 5) * Math.PI * 2;
        const ox = Math.cos(orbitA) * (e.radius + 17);
        const oy = Math.sin(orbitA) * (e.radius + 17) * 0.72;
        obsPts.push({ x: ox, y: oy });
    }

    // Sambaran listrik antar pilar obelisk
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < obsPts.length; k++) {
        const a = obsPts[k];
        const b = obsPts[(k + 1) % obsPts.length];
        if (Math.random() < 0.45) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo((a.x + b.x) / 2 + rng(-5, 5), (a.y + b.y) / 2 + rng(-5, 5));
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }
    }

    for (const op of obsPts) {
        ctx.fillStyle = '#7c3aed';
        ctx.strokeStyle = '#ddd6fe';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(op.x, op.y - 6.5);
        ctx.lineTo(op.x + 4.5, op.y);
        ctx.lineTo(op.x, op.y + 6.5);
        ctx.lineTo(op.x - 4.5, op.y);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
    }

    ctx.rotate(e.angle);

    const isHit = e.flashTimer > 0;
    const shroudColor = isHit ? '#ffffff' : e.color;
    const darkShroud = isHit ? '#ffffff' : e.darkColor;

    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 2.8;

    // Jubah luar badai petir
    ctx.fillStyle = shroudColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius, e.radius * 0.86, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Inti badai gelap di bagian dalam
    ctx.fillStyle = darkShroud;
    ctx.beginPath();
    ctx.arc(e.radius * 0.2, 0, e.radius * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Tanduk mahkota petir emas menyala
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(e.radius * 0.2, -e.radius * 0.82);
    ctx.lineTo(e.radius * 0.88, -e.radius * 0.62);
    ctx.lineTo(e.radius * 0.42, -e.radius * 0.3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(e.radius * 0.2, e.radius * 0.82);
    ctx.lineTo(e.radius * 0.88, e.radius * 0.62);
    ctx.lineTo(e.radius * 0.42, e.radius * 0.3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Mata ungu / petir menyala terang
    if (!isHit) {
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(e.radius * 0.42, -e.radius * 0.22, 3.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.42, e.radius * 0.22, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.radius * 0.46, -e.radius * 0.22, 1.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.46, e.radius * 0.22, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ─── Proyektil Serangan Musuh ────────────────────────────────
const enemyProjectiles = [];

function spawnEnemyProjectile(x, y, angle, speed, damage, color, radius = 7, extra = {}) {
    enemyProjectiles.push({
        x, y, angle, speed, damage, color,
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

        if (isWall(p.x, p.y)) {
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

        if (dist(p, player) < player.bodyRadius + p.radius && player.invincible <= 0) {
            damagePlayer(p.damage);
            spawnBurst(p.x, p.y, p.color, 8, 90, 4, 0.4);
            enemyProjectiles.splice(i, 1);
        }
    }
}

function drawEnemyProjectiles() {
    for (const p of enemyProjectiles) {
        ctx.save();
        ctx.translate(p.x, p.y);

        // Aura cahaya lembut di belakang setiap proyektil musuh
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (p.visual === 'boulder') {
            ctx.rotate(p.spin || 0);
            ctx.fillStyle = '#8d6e63';
            ctx.strokeStyle = '#2d1c12';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#4e342e';
            ctx.beginPath();
            ctx.arc(p.radius * 0.3, p.radius * 0.2, p.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#d7ccc8';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-p.radius * 0.5, -p.radius * 0.3);
            ctx.lineTo(0, 0);
            ctx.lineTo(p.radius * 0.4, -p.radius * 0.5);
            ctx.stroke();
        } else if (p.visual === 'water_jet') {
            ctx.rotate(p.angle);
            ctx.fillStyle = '#0ea5e9';
            ctx.strokeStyle = '#bae6fd';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radius * 1.35, p.radius * 0.8, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(p.radius * 0.35, -p.radius * 0.12, p.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();
        } else if (p.visual === 'spark') {
            ctx.rotate(p.spin || p.angle);
            ctx.fillStyle = '#c084fc';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, -p.radius * 1.35);
            ctx.lineTo(p.radius * 0.72, 0);
            ctx.lineTo(0, p.radius * 1.35);
            ctx.lineTo(-p.radius * 0.72, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 0.38, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#181326';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-p.radius * 0.15, -p.radius * 0.15, p.radius * 0.42, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

// ─── Jebakan Tanah & Peringatan Serangan Boss (Hazards) ───────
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

                if (dist(h, player) < h.radius + player.bodyRadius && player.invincible <= 0) {
                    damagePlayer(h.damage);
                    h.hitPlayer = true;
                }
            }
        } else {
            h.duration -= dt;
            if (!h.hitPlayer && dist(h, player) < h.radius + player.bodyRadius && player.invincible <= 0) {
                damagePlayer(h.damage);
                h.hitPlayer = true;
            }
            if (h.duration <= 0) {
                enemyHazards.splice(i, 1);
            }
        }
    }
}

function drawEnemyHazards() {
    const now = Date.now();
    for (const h of enemyHazards) {
        ctx.save();
        if (h.delay > 0) {
            const progress = clamp(1 - (h.delay / h.maxDelay), 0, 1);
            const pulse = 0.25 + 0.15 * Math.sin(now * 0.015);

            // Cincin batas bahaya merah menyala
            ctx.strokeStyle = h.color;
            ctx.lineWidth = 2.4;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
            ctx.stroke();

            // Lingkaran pengisi waktu ledakan di dalam area
            ctx.fillStyle = h.color;
            ctx.globalAlpha = pulse * 0.55;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
            ctx.fill();

            // Rune berlian peringatan berputar di tengah area
            ctx.save();
            ctx.translate(h.x, h.y);
            ctx.rotate(now * 0.004);
            ctx.globalAlpha = 0.9;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(10, 0);
            ctx.lineTo(0, 10);
            ctx.lineTo(-10, 0);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        } else {
            const alpha = clamp(h.duration / h.maxDuration, 0, 1);
            ctx.globalAlpha = alpha;

            if (h.type === 'water_geyser') {
                ctx.fillStyle = '#38bdf8';
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.ellipse(h.x, h.y, h.radius, h.radius * 0.6, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();

                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath();
                ctx.ellipse(h.x, h.y - 10, h.radius * 0.65, h.radius * 0.42, 0, 0, Math.PI * 2);
                ctx.fill();
            } else if (h.type === 'earth_spike') {
                ctx.fillStyle = '#8d6e63';
                ctx.strokeStyle = '#2d1505';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(h.x - h.radius * 0.65, h.y + 4);
                ctx.lineTo(h.x, h.y - h.radius * 1.15);
                ctx.lineTo(h.x + h.radius * 0.65, h.y + 4);
                ctx.closePath();
                ctx.fill(); ctx.stroke();

                ctx.fillStyle = '#d7ccc8';
                ctx.beginPath();
                ctx.moveTo(h.x - h.radius * 0.25, h.y + 4);
                ctx.lineTo(h.x, h.y - h.radius * 1.15);
                ctx.lineTo(h.x + h.radius * 0.05, h.y + 4);
                ctx.closePath();
                ctx.fill();
            } else if (h.type === 'lightning_strike') {
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(h.x, h.y - 180);
                ctx.lineTo(h.x - 10, h.y - 95);
                ctx.lineTo(h.x + 10, h.y - 50);
                ctx.lineTo(h.x, h.y);
                ctx.stroke();

                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3.5;
                ctx.stroke();

                ctx.fillStyle = 'rgba(192, 132, 252, 0.55)';
                ctx.beginPath();
                ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }
}

// ─── Sistem Serangan Skill Khusus Boss ───────────────────────
function castBossSkill(e, directAngle) {
    e.bossSkillIndex = ((e.bossSkillIndex || 0) + 1) % 3;
    const isEnraged = e.hp < e.maxHp * 0.35;
    // Damage skill ikut menguat di Endless (tetap 1x sampai Wave 15)
    const skillDmg = base => Math.round(base * (e.bossDmgScale || 1));
    if (typeof SoundSystem !== 'undefined') SoundSystem.playBossSkill(e.type);

    if (e.type === 'boss_water') {
        // Skill Boss Air (Wave 5 - Elemen Air)
        if (e.bossSkillIndex === 0) {
            spawnFloat(e.x, e.y - e.radius - 16, '🌊 SEMBURAN AIR!', '#74b9ff', 1.2);
            doShake(3.0, 0.12);
            const count = isEnraged ? 5 : 3;
            const spread = 0.45;
            for (let k = 0; k < count; k++) {
                const a = directAngle - spread / 2 + (k / Math.max(1, count - 1)) * spread;
                spawnEnemyProjectile(e.x, e.y, a, 280, skillDmg(16), '#0984e3', 9, { visual: 'water_jet' });
            }
        } else if (e.bossSkillIndex === 1) {
            spawnFloat(e.x, e.y - e.radius - 16, '🌊 OMBAK TSUNAMI!', '#00a8ff', 1.2);
            doShake(4.5, 0.2);
            const count = isEnraged ? 12 : 8;
            for (let k = 0; k < count; k++) {
                const a = (k / count) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 190, skillDmg(18), '#74b9ff', 10, { visual: 'water_jet' });
            }
        } else {
            spawnFloat(e.x, e.y - e.radius - 16, '🌊 GEYSER MENDIDIH!', '#dfe6e9', 1.2);
            const count = isEnraged ? 3 : 2;
            for (let k = 0; k < count; k++) {
                const offset = k === 0 ? { x: 0, y: 0 } : { x: rng(-60, 60), y: rng(-60, 60) };
                spawnEnemyHazard(player.x + offset.x, player.y + offset.y, 42, 0.95, 0.5, skillDmg(26), 'water_geyser', '#0984e3', '#74b9ff');
            }
        }
    } else if (e.type === 'boss_earth') {
        // Skill Boss Tanah (Wave 10 - Elemen Tanah)
        if (e.bossSkillIndex === 0) {
            spawnFloat(e.x, e.y - e.radius - 16, '⛰️ GELOMBANG BATU!', '#d69e2e', 1.2);
            doShake(4.0, 0.15);
            const count = isEnraged ? 3 : 2;
            const spread = 0.35;
            for (let k = 0; k < count; k++) {
                const a = directAngle - spread / 2 + (k / Math.max(1, count - 1)) * spread;
                spawnEnemyProjectile(e.x, e.y, a, 200, skillDmg(28), '#795548', 16, { visual: 'boulder' });
            }
        } else if (e.bossSkillIndex === 1) {
            spawnFloat(e.x, e.y - e.radius - 16, '⛰️ GEMPA BUMI!', '#b7791f', 1.2);
            doShake(6.0, 0.25);
            spawnBurst(e.x, e.y, '#b7791f', 24, 180, 6, 0.5);
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 240, skillDmg(22), '#d69e2e', 10, { visual: 'boulder' });
            }
        } else {
            spawnFloat(e.x, e.y - e.radius - 16, '⛰️ TOMBAK BUMI!', '#8d6e63', 1.2);
            const count = isEnraged ? 4 : 3;
            for (let k = 0; k < count; k++) {
                const a = rng(0, Math.PI * 2);
                const d = rng(40, 110);
                spawnEnemyHazard(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, 40, 0.9, 0.45, skillDmg(30), 'earth_spike', '#b7791f', '#d69e2e');
            }
        }
    } else if (e.type === 'boss_lightning') {
        // Skill Boss Petir (Wave 15 - Elemen Petir)
        if (e.bossSkillIndex === 0) {
            spawnFloat(e.x, e.y - e.radius - 16, '⚡ SAMBARAN PETIR!', '#a29bfe', 1.2);
            const count = isEnraged ? 4 : 3;
            for (let k = 0; k < count; k++) {
                const offset = k === 0 ? { x: 0, y: 0 } : { x: rng(-75, 75), y: rng(-75, 75) };
                spawnEnemyHazard(player.x + offset.x, player.y + offset.y, 38, 0.8, 0.4, skillDmg(30), 'lightning_strike', '#9b59b6', '#a29bfe');
            }
        } else if (e.bossSkillIndex === 1) {
            spawnFloat(e.x, e.y - e.radius - 16, '⚡ NOVA KILAT!', '#e056fd', 1.2);
            doShake(3.5, 0.15);
            const count = isEnraged ? 12 : 8;
            for (let k = 0; k < count; k++) {
                const a = (k / count) * Math.PI * 2;
                spawnEnemyProjectile(e.x, e.y, a, 270, skillDmg(18), '#9b59b6', 8, { visual: 'spark', bounces: 2 });
            }
        } else {
            spawnFloat(e.x, e.y - e.radius - 16, '⚡ TEMBAKAN PLASMA!', '#6c5ce7', 1.2);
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

// ─── [DAMAGE & CRITICAL] Perhitungan Damage & Eliminasi Musuh ─
function hitEnemy(e, damage, color = '#ffffff', meta = {}) {
    if (!e || e.dead) return;

    // Cek kekebalan & resistensi perisai elemen (khusus Runic Sentinel)
    if (e.shieldElement && meta && meta.spellKey) {
        const keyChars = meta.spellKey.split('');
        if (keyChars.length > 0 && keyChars.every(ch => ch === e.shieldElement)) {
            const elName = (typeof ELEMENTS !== 'undefined' && ELEMENTS[e.shieldElement]) ? ELEMENTS[e.shieldElement].name : 'Elemen';
            spawnFloat(e.x, e.y - e.radius - 6, `KEBAL (${elName})!`, color, 0.9);
            spawnBurst(e.x, e.y, color, 4, 60, 3, 0.22);
            return;
        }
    }

    const mult = (typeof player !== 'undefined' && player.damageMult) ? player.damageMult : 1.0;
    let finalDamage = damage * mult;

    // Resistensi parsial (45% damage) jika mantra campuran mengandung elemen perisai
    if (e.shieldElement && meta && meta.spellKey && meta.spellKey.includes(e.shieldElement)) {
        finalDamage *= 0.45;
    }

    // Peluang Serangan Kritis (Critical Hit 2x damage, tidak berlaku untuk DoT)
    let isCrit = !!meta.isCrit;
    if (!isCrit && !meta.isDot && typeof player !== 'undefined' && (player.critChance || 0) > 0) {
        if (Math.random() < player.critChance) {
            isCrit = true;
            finalDamage *= 2.0;
        }
    }

    e.hp -= finalDamage;
    e.flashTimer = 0.14;
    const rounded = Math.round(finalDamage);
    const floatColor = isCrit ? '#fde047' : (finalDamage >= 90 ? '#ff3838' : finalDamage >= 45 ? '#e67e22' : '#ffffff');
    const floatText = isCrit ? `CRIT -${rounded}!` : `-${rounded}`;
    spawnFloat(e.x, e.y - e.radius, floatText, floatColor, isCrit ? 1.4 : 1.0);
    spawnBurst(e.x, e.y, isCrit ? '#fde047' : color, isCrit ? 9 : 6, 75, 3.5, 0.3);
    if (typeof SoundSystem !== 'undefined') SoundSystem.playEnemyHit(isCrit || finalDamage >= 45);
    if (e.hp <= 0) killEnemy(e);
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

function killEnemy(e) {
    e.dead = true;
    if (typeof wave !== 'undefined') {
        wave.kills++;
        wave.totalKills = (wave.totalKills || 0) + 1;
    }
    player.mana = Math.min(player.maxMana, player.mana + 5);
    if (typeof SoundSystem !== 'undefined') SoundSystem.playEnemyKill(!!e.isBoss);

    // Efek kartu Wildfire: sebarkan api ke musuh sekitar saat mati terbakar
    if (e.burnTimer > 0) spreadBurnFromEnemy(e);

    if (e.isBoss) {
        doShake(8.0, 0.5);
        spawnBurst(e.x, e.y, e.color, 45, 260, 7, 0.8);
        spawnBurst(e.x, e.y, '#f1c40f', 30, 200, 5, 0.6);
        spawnBurst(e.x, e.y, '#ffffff', 20, 140, 4, 0.4);

        spawnFloat(e.x, e.y - e.radius - 20, '🏆 BOSS DIKALAHKAN!', '#f1c40f', 3.0);

        // Ledakan banyak kristal XP saat boss kalah!
        if (typeof spawnXpGem === 'function') {
            for (let k = 0; k < 12; k++) {
                spawnXpGem(e.x + rng(-25, 25), e.y + rng(-25, 25), Math.floor((e.xpValue || 200) / 10));
            }
        }

        // Boss menjatuhkan 3 Orb Penyembuh (Heal Orb)
        if (typeof spawnHealOrb === 'function') {
            for (let h = 0; h < 3; h++) {
                spawnHealOrb(e.x + rng(-30, 30), e.y + rng(-30, 30), 18);
            }
        }

        // Jatuhkan Gulungan Elemen (khusus Wave 5, 10, 15 jika elemen masih terkunci)
        if (typeof spawnScroll === 'function' && e.bossElement &&
            (typeof isElementUnlocked !== 'function' || !isElementUnlocked(e.bossElement))) {
            spawnScroll(e.x, e.y, e.bossElement);
        }
    } else {
        spawnBurst(e.x, e.y, e.color, 18, 140, 5, 0.55);
        spawnBurst(e.x, e.y, '#ffffff', 8, 90, 3, 0.35);
        doShake(2.5, 0.12);

        // Jatuhkan Kristal XP di posisi musuh mati
        if (typeof spawnXpGem === 'function') {
            spawnXpGem(e.x, e.y, e.xpValue || 5);
        }

        // Peluang acak menjatuhkan Orb Penyembuh (lebih tinggi pada Elite & Golem)
        if (typeof spawnHealOrb === 'function') {
            const healChance = e.isElite ? 0.65 : e.type === 'golem' ? 0.22 : 0.08;
            if (Math.random() < healChance) {
                spawnHealOrb(e.x + rng(-8, 8), e.y + rng(-8, 8), e.isElite ? 18 : 14);
            }
        }
    }
}

// ─── Pembaruan AI & Pergerakan Semua Musuh ────────────────────
function updateEnemies(dt) {
    const toRemove = [];
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.dead) { toRemove.push(i); continue; }

        e.flashTimer = Math.max(0, e.flashTimer - dt);
        e.walkPhase += dt * 5;
        if (e.type === 'wraith') e.phaseTimer += dt;

        if (e.stunImmune > 0) e.stunImmune -= dt;

        // Efek bakar tetap berjalan walaupun musuh sedang stun
        if (e.burnTimer > 0) {
            const prevTick = Math.floor(e.burnTimer * 4);
            e.burnTimer -= dt;
            if (Math.floor(e.burnTimer * 4) !== prevTick && Math.floor(e.burnTimer * 4) % 2 === 0) {
                hitEnemy(e, 5, '#ff4757', { isDot: true });
                spawnFire(e.x, e.y - e.radius, 2);
                if ((player.burnSpread || 0) > 0 && Math.random() < 0.35) spreadBurnFromEnemy(e);
                if (e.dead) continue;
            }
        }

        e.vx *= Math.pow(0.03, dt);
        e.vy *= Math.pow(0.03, dt);

        // Saat stun musuh tidak bertindak, tetapi tetap terpental oleh dorongan
        if (e.stunTimer > 0) {
            e.stunTimer -= dt;
            wallSlide(e, e.x + e.vx * dt, e.y + e.vy * dt, e.radius);
            continue;
        }

        if (e.slowTimer > 0) e.slowTimer -= dt;
        else e.slowFactor = 1;

        // ── AI Navigasi Pintar & Anti-Nyangkut ──
        const directAngle = Math.atan2(player.y - e.y, player.x - e.x);

        const movedDist = Math.hypot(e.x - (e.lastX || e.x), e.y - (e.lastY || e.y));
        e.lastX = e.x;
        e.lastY = e.y;

        if (movedDist < e.speed * dt * 0.25 && e.stunTimer <= 0) {
            e.stuckTimer = (e.stuckTimer || 0) + dt;
        } else {
            e.stuckTimer = Math.max(0, (e.stuckTimer || 0) - dt * 2.5);
        }

        if (e.stuckTimer > 0.18) {
            e.steerTimer = 0.55;
            const side = (e.id % 2 === 0) ? 1 : -1;
            const testOffsets = [side * 1.1, -side * 1.1, side * 1.7, -side * 1.7];
            let bestAngle = directAngle + side * 1.3;
            for (const off of testOffsets) {
                const probeA = directAngle + off;
                const probeX = e.x + Math.cos(probeA) * e.radius * 2.5;
                const probeY = e.y + Math.sin(probeA) * e.radius * 2.5;
                if (!isWallBox(probeX, probeY, e.radius)) {
                    bestAngle = probeA;
                    break;
                }
            }
            e.steerAngle = bestAngle;
            e.stuckTimer = 0;
        }

        if (e.steerTimer > 0) {
            e.steerTimer -= dt;
        }

        const moveAngle = (e.steerTimer > 0) ? e.steerAngle : directAngle;
        e.angle = directAngle;

        if (e.isBoss) {
            // AI Gerakan Boss
            const d = dist(e, player);
            const preferDist = 180;
            const moveDir = d < preferDist ? -0.4 : (d > 260 ? 1 : 0.2);
            const spd = e.speed * e.slowFactor * (e.hp < e.maxHp * 0.35 ? 1.25 : 1.0);
            const moveDirAngle = moveDir < 0 ? moveAngle + Math.PI : moveAngle;
            const nx = e.x + (moveDir !== 0 ? Math.cos(moveDirAngle) * spd + e.vx : e.vx) * dt;
            const ny = e.y + (moveDir !== 0 ? Math.sin(moveDirAngle) * spd + e.vy : e.vy) * dt;
            wallSlide(e, nx, ny, e.radius);

            if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                damagePlayer(e.damage);
            }

            // Siklus Skill Khusus Boss
            e.bossSkillTimer -= dt;
            if (e.bossSkillTimer <= 0) {
                const isEnraged = e.hp < e.maxHp * 0.35;
                e.bossSkillTimer = isEnraged ? rng(1.8, 2.5) : rng(2.6, 3.4);
                castBossSkill(e, directAngle);
            }
        } else if (e.type === 'wizard' && e.ranged) {
            const d = dist(e, player);
            const preferDist = 240;
            const moveDir = d < preferDist ? -1 : (d > 320 ? 1 : 0);
            const spd = e.speed * e.slowFactor;
            const moveDirAngle = moveDir < 0 ? moveAngle + Math.PI : moveAngle;
            const nx = e.x + (moveDir !== 0 ? Math.cos(moveDirAngle) * spd + e.vx : e.vx) * dt;
            const ny = e.y + (moveDir !== 0 ? Math.sin(moveDirAngle) * spd + e.vy : e.vy) * dt;
            wallSlide(e, nx, ny, e.radius);

            e.shootCd -= dt;
            if (e.shootCd <= 0) {
                e.shootCd = e.shootRate;
                spawnEnemyProjectile(e.x, e.y, directAngle + rng(-0.15, 0.15), 180, e.damage, e.color);
            }
        } else if (e.type === 'wraith') {
            // AI Wraith: Teleport (blink) mendekat untuk menyergap pemain
            e.blinkCd -= dt;
            const d = dist(e, player);
            if (e.blinkCd <= 0 && d > 95 && d < 390) {
                const flankA = directAngle + (Math.random() < 0.5 ? 0.55 : -0.55);
                const blinkDist = rng(95, 135);
                const tx = clamp(e.x + Math.cos(flankA) * blinkDist, TILE * 2, WORLD_W - TILE * 2);
                const ty = clamp(e.y + Math.sin(flankA) * blinkDist, TILE * 2, WORLD_H - TILE * 2);
                if (!isWallBox(tx, ty, e.radius)) {
                    spawnBurst(e.x, e.y, '#c084fc', 8, 90, 4, 0.3);
                    e.x = tx; e.y = ty;
                    spawnBurst(e.x, e.y, '#e9d5ff', 10, 110, 4, 0.35);
                    e.blinkCd = rng(2.8, 4.2);
                } else {
                    e.blinkCd = 0.6;
                }
            }
            const spd = e.speed * e.slowFactor;
            const nx = e.x + (Math.cos(moveAngle) * spd + e.vx) * dt;
            const ny = e.y + (Math.sin(moveAngle) * spd + e.vy) * dt;
            wallSlide(e, nx, ny, e.radius);

            if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                damagePlayer(e.damage);
            }
        } else if (e.type === 'charger') {
            // AI Charger: Peringatan lalu seruduk cepat ke arah pemain
            const d = dist(e, player);
            e.chargeCd -= dt;
            if (e.chargePrep > 0) {
                e.chargePrep -= dt;
                if (e.chargePrep <= 0) {
                    e.chargeActive = 0.42;
                }
            } else if (e.chargeActive > 0) {
                e.chargeActive -= dt;
                const lungeSpd = 380 * e.slowFactor;
                const nx = e.x + Math.cos(e.chargeAngle) * lungeSpd * dt;
                const ny = e.y + Math.sin(e.chargeAngle) * lungeSpd * dt;
                if (isWallBox(nx, ny, e.radius)) {
                    e.chargeActive = 0;
                    e.stunTimer = 0.55;
                    spawnBurst(e.x, e.y, '#d69e2e', 8, 90, 3.5, 0.3);
                } else {
                    e.x = nx; e.y = ny;
                }
                if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                    damagePlayer(Math.round(e.damage * 1.25));
                }
            } else {
                if (e.chargeCd <= 0 && d < 250 && d > 55) {
                    e.chargePrep = 0.62;
                    e.chargeAngle = directAngle;
                    e.chargeCd = rng(2.4, 3.3);
                } else {
                    const spd = e.speed * e.slowFactor;
                    const nx = e.x + (Math.cos(moveAngle) * spd + e.vx) * dt;
                    const ny = e.y + (Math.sin(moveAngle) * spd + e.vy) * dt;
                    wallSlide(e, nx, ny, e.radius);
                }
                if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                    damagePlayer(e.damage);
                }
            }
        } else if (e.type === 'swarm') {
            // AI Swarm: Terbang zig-zag cepat mendekati pemain
            const weave = Math.sin(e.walkPhase * 1.5 + e.id) * 0.55;
            const swarmA = moveAngle + weave;
            const spd = e.speed * e.slowFactor;
            const nx = e.x + (Math.cos(swarmA) * spd + e.vx) * dt;
            const ny = e.y + (Math.sin(swarmA) * spd + e.vy) * dt;
            wallSlide(e, nx, ny, e.radius);

            if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                damagePlayer(e.damage);
            }
        } else {
            const spd = e.speed * e.slowFactor;
            const nx = e.x + (Math.cos(moveAngle) * spd + e.vx) * dt;
            const ny = e.y + (Math.sin(moveAngle) * spd + e.vy) * dt;
            wallSlide(e, nx, ny, e.radius);

            if (dist(e, player) < player.bodyRadius + e.radius + 3 && player.invincible <= 0) {
                damagePlayer(e.damage);
            }
        }

        // Pengaman agar musuh terdorong keluar jika menembus dinding
        if (isWall(e.x, e.y)) {
            const tcX = Math.floor(e.x / TILE) * TILE + TILE / 2;
            const tcY = Math.floor(e.y / TILE) * TILE + TILE / 2;
            const pushX = e.x - tcX || rng(-1, 1);
            const pushY = e.y - tcY || rng(-1, 1);
            const pushLen = Math.hypot(pushX, pushY) || 1;
            e.x += (pushX / pushLen) * 70 * dt;
            e.y += (pushY / pushLen) * 70 * dt;
        }

        // Pemisahan jarak (boid separation) agar musuh tidak menumpuk satu titik
        for (let j = 0; j < enemies.length; j++) {
            if (i === j || enemies[j].dead) continue;
            const dx = e.x - enemies[j].x, dy = e.y - enemies[j].y;
            const d = Math.hypot(dx, dy);
            const minD = e.radius + enemies[j].radius + 2;
            if (d < minD && d > 0) {
                const push = (minD - d) / minD * 45;
                e.vx += (dx / d) * push;
                e.vy += (dy / d) * push;
            }
        }
    }

    for (const i of toRemove) enemies.splice(i, 1);
}

// ─── Menggambar Semua Musuh, Aura Elite & Bar Darah (HP) ────
function drawEnemies() {
    const now = Date.now();
    for (const e of enemies) {
        // Cincin aura emas di bawah monster Elite
        if (e.isElite) {
            const pulse = 0.5 + 0.35 * Math.sin(now * 0.008 + e.id);
            ctx.save();
            ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(e.x, e.y + 4, e.radius * 1.35, e.radius * 0.9, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        e.drawFn(e);

        // Label mahkota ★ ELITE di atas kepala
        if (e.isElite) {
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#091f12';
            ctx.lineWidth = 2.5;
            ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const tagY = e.y - e.radius - (e.hp < e.maxHp ? 18 : 9);
            ctx.strokeText('★ ELITE', e.x, tagY);
            ctx.fillText('★ ELITE', e.x, tagY);
            ctx.restore();
        }

        // Bar darah (HP) berbingkai emas di atas kepala musuh
        if (e.hp < e.maxHp) {
            const bw = e.radius * 2.3;
            const bx = e.x - bw / 2;
            const by = e.y - e.radius - 13;

            ctx.fillStyle = 'rgba(10, 24, 14, 0.9)';
            ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 7, 3.5);
            ctx.fill();
            ctx.stroke();

            const pct = Math.max(0, e.hp / e.maxHp);
            ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
            ctx.beginPath();
            ctx.roundRect(bx, by, bw * pct, 4, 2);
            ctx.fill();
        }
    }
}
