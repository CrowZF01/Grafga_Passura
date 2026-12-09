// ============================================================
//  PASSURA: Arena Hutan Sihir — js/xp.js
//  Kristal XP, Orb Penyembuh, Kurva Level & 17 Kartu Upgrade
// ============================================================

// ─── Daftar Kristal XP & Orb Penyembuh di Arena ──────────────
const xpGems = [];
const healOrbs = [];

// ─── Status Naik Level & Daftar 17 Kartu Upgrade ────────────
let pendingLevelUps = 0;
let currentUpgradeCards = [];
let hoveredUpgradeCard = -1;

const UPGRADE_DEFINITIONS = {
    strength: {
        id: 'strength',
        name: 'Kekuatan Sihir',
        sub: 'Spell Power',
        category: 'SERANGAN',
        color: '#ff4757',
        glow: '#ff6b81',
        weight: 28,
        maxLevel: 6,
        isRare: false,
        desc: 'Meningkatkan seluruh daya hancur mantra sihir sebesar +18%.',
        statPreview: () => {
            const cur = Math.round(((player.damageMult || 1) - 1) * 100);
            const next = Math.round(((player.damageMult || 1) + 0.18 - 1) * 100);
            return `Damage: +${cur}% ➔ +${next}%`;
        },
        apply: () => {
            player.damageMult = (player.damageMult || 1.0) + 0.18;
            player.upgradeLevels.strength = (player.upgradeLevels.strength || 0) + 1;
        }
    },
    speed: {
        id: 'speed',
        name: 'Kelincahan Gerak',
        sub: 'Movement Speed',
        category: 'MOBILITAS',
        color: '#2ed573',
        glow: '#7bed9f',
        weight: 26,
        maxLevel: 5,
        isRare: false,
        desc: 'Meningkatkan kecepatan lari penyihir sebesar +20 pixel/detik.',
        statPreview: () => {
            const cur = Math.round(player.speed);
            const next = Math.round(player.speed + 20);
            return `Speed: ${cur} ➔ ${next} px/s`;
        },
        apply: () => {
            player.speed += 20;
            player.upgradeLevels.speed = (player.upgradeLevels.speed || 0) + 1;
        }
    },
    hp: {
        id: 'hp',
        name: 'Vitalitas Jiwa',
        sub: 'Max HP & Heal',
        category: 'PERTAHANAN',
        color: '#ef4444',
        glow: '#fca5a5',
        weight: 26,
        maxLevel: 6,
        isRare: false,
        desc: 'Menambah +30 Max HP dan langsung memulihkan +25 HP seketika.',
        statPreview: () => {
            const cur = Math.round(player.maxHp);
            const next = Math.round(player.maxHp + 30);
            return `Max HP: ${cur} ➔ ${next}`;
        },
        apply: () => {
            player.maxHp += 30;
            player.hp = Math.min(player.maxHp, player.hp + 25);
            player.upgradeLevels.hp = (player.upgradeLevels.hp || 0) + 1;
        }
    },
    mana: {
        id: 'mana',
        name: 'Kapasitas Mana',
        sub: 'Mana & Regenerasi',
        category: 'SIHIR',
        color: '#0984e3',
        glow: '#74b9ff',
        weight: 26,
        maxLevel: 6,
        isRare: false,
        desc: 'Menambah +25 Max Mana serta mempercepat regenerasi +2.5 Mana/s.',
        statPreview: () => {
            const cur = Math.round(player.maxMana);
            const next = Math.round(player.maxMana + 25);
            return `Mana: ${cur} ➔ ${next} (+2.5/s)`;
        },
        apply: () => {
            player.maxMana += 25;
            player.mana = Math.min(player.maxMana, player.mana + 40);
            player.manaRegen += 2.5;
            player.upgradeLevels.mana = (player.upgradeLevels.mana || 0) + 1;
        }
    },
    cdr: {
        id: 'cdr',
        name: 'Ritme Cepat',
        sub: 'Cooldown Reduction',
        category: 'TEMPO',
        color: '#38bdf8',
        glow: '#bae6fd',
        weight: 24,
        maxLevel: 5,
        isRare: false,
        desc: 'Mengurangi cooldown semua kombinasi mantra sebesar 10% lebih cepat.',
        statPreview: () => {
            const cur = Math.round((1 - (player.cdrMult || 1)) * 100);
            const next = Math.round((1 - Math.max(0.45, (player.cdrMult || 1) - 0.10)) * 100);
            return `CDR: -${cur}% ➔ -${next}%`;
        },
        apply: () => {
            player.cdrMult = Math.max(0.45, (player.cdrMult || 1.0) - 0.10);
            player.upgradeLevels.cdr = (player.upgradeLevels.cdr || 0) + 1;
        }
    },
    aoe: {
        id: 'aoe',
        name: 'Ledakan Luas',
        sub: 'AoE & Radius',
        category: 'AREA',
        color: '#fb923c',
        glow: '#fed7aa',
        weight: 22,
        maxLevel: 4,
        isRare: false,
        desc: 'Memperluas radius ledakan & jangkauan area mantra sebesar +18%.',
        statPreview: () => {
            const cur = Math.round(((player.aoeMult || 1) - 1) * 100);
            const next = Math.round(((player.aoeMult || 1) + 0.18 - 1) * 100);
            return `Area: +${cur}% ➔ +${next}%`;
        },
        apply: () => {
            player.aoeMult = (player.aoeMult || 1.0) + 0.18;
            player.upgradeLevels.aoe = (player.upgradeLevels.aoe || 0) + 1;
        }
    },
    crit: {
        id: 'crit',
        name: 'Fokus Kritis',
        sub: 'Critical Strike',
        category: 'SERANGAN',
        color: '#facc15',
        glow: '#fef08a',
        weight: 22,
        maxLevel: 5,
        isRare: false,
        desc: 'Menambah +10% peluang Critical Hit (2x Damage) pada mantra.',
        statPreview: () => {
            const cur = Math.round((player.critChance || 0.05) * 100);
            const next = Math.round(((player.critChance || 0.05) + 0.10) * 100);
            return `Crit Chance: ${cur}% ➔ ${next}%`;
        },
        apply: () => {
            player.critChance = Math.min(0.75, (player.critChance || 0.05) + 0.10);
            player.upgradeLevels.crit = (player.upgradeLevels.crit || 0) + 1;
        }
    },
    dash_mastery: {
        id: 'dash_mastery',
        name: 'Langkah Angin',
        sub: 'Dash & Shockwave',
        category: 'MOBILITAS',
        color: '#4ade80',
        glow: '#bbf7d0',
        weight: 18,
        maxLevel: 3,
        isRare: false,
        desc: 'Memangkas cooldown Dash -0.45s dan memicu ledakan angin saat Dash.',
        statPreview: () => {
            const cur = Math.max(1.2, (player.dashCooldownMax || 3.0) - (player.dashLevel || 0) * 0.45);
            const next = Math.max(1.2, cur - 0.45);
            return `Dash CD: ${cur.toFixed(2)}s ➔ ${next.toFixed(2)}s`;
        },
        apply: () => {
            player.dashLevel = (player.dashLevel || 0) + 1;
            player.upgradeLevels.dash_mastery = (player.upgradeLevels.dash_mastery || 0) + 1;
        }
    },
    mastery_fire: {
        id: 'mastery_fire',
        name: 'Penguasa Api',
        sub: 'Fire Element +25%',
        category: 'ELEMEN API',
        color: '#ff3838',
        glow: '#ffa502',
        weight: 20,
        maxLevel: 3,
        isRare: false,
        condition: () => typeof isElementUnlocked !== 'function' || isElementUnlocked('1'),
        desc: 'Meningkatkan +25% damage untuk seluruh mantra yang mengandung Api [1].',
        statPreview: () => {
            const cur = Math.round(((player.elementBonus?.['1'] || 1) - 1) * 100);
            return `Api Dmg: +${cur}% ➔ +${cur + 25}%`;
        },
        apply: () => {
            if (!player.elementBonus) player.elementBonus = { '1': 1, '2': 1, '3': 1, '4': 1 };
            player.elementBonus['1'] = (player.elementBonus['1'] || 1) + 0.25;
            player.upgradeLevels.mastery_fire = (player.upgradeLevels.mastery_fire || 0) + 1;
        }
    },
    mastery_water: {
        id: 'mastery_water',
        name: 'Penguasa Air',
        sub: 'Water Element +25%',
        category: 'ELEMEN AIR',
        color: '#0ea5e9',
        glow: '#7dd3fc',
        weight: 20,
        maxLevel: 3,
        isRare: false,
        condition: () => typeof isElementUnlocked === 'function' && isElementUnlocked('2'),
        desc: 'Mantra mengandung Air [2] memberi +25% damage & efek slow lebih kuat.',
        statPreview: () => {
            const cur = Math.round(((player.elementBonus?.['2'] || 1) - 1) * 100);
            return `Air Dmg: +${cur}% ➔ +${cur + 25}%`;
        },
        apply: () => {
            if (!player.elementBonus) player.elementBonus = { '1': 1, '2': 1, '3': 1, '4': 1 };
            player.elementBonus['2'] = (player.elementBonus['2'] || 1) + 0.25;
            player.upgradeLevels.mastery_water = (player.upgradeLevels.mastery_water || 0) + 1;
        }
    },
    mastery_earth: {
        id: 'mastery_earth',
        name: 'Penguasa Tanah',
        sub: 'Earth Element +25%',
        category: 'ELEMEN TANAH',
        color: '#d97706',
        glow: '#fde047',
        weight: 20,
        maxLevel: 3,
        isRare: false,
        condition: () => typeof isElementUnlocked === 'function' && isElementUnlocked('3'),
        desc: 'Mantra mengandung Tanah [3] memberi +25% damage & durasi stun +0.25s.',
        statPreview: () => {
            const cur = Math.round(((player.elementBonus?.['3'] || 1) - 1) * 100);
            return `Tanah Dmg: +${cur}% ➔ +${cur + 25}%`;
        },
        apply: () => {
            if (!player.elementBonus) player.elementBonus = { '1': 1, '2': 1, '3': 1, '4': 1 };
            player.elementBonus['3'] = (player.elementBonus['3'] || 1) + 0.25;
            player.upgradeLevels.mastery_earth = (player.upgradeLevels.mastery_earth || 0) + 1;
        }
    },
    mastery_bolt: {
        id: 'mastery_bolt',
        name: 'Penguasa Petir',
        sub: 'Lightning Element +25%',
        category: 'ELEMEN PETIR',
        color: '#a855f7',
        glow: '#e9d5ff',
        weight: 20,
        maxLevel: 3,
        isRare: false,
        condition: () => typeof isElementUnlocked === 'function' && isElementUnlocked('4'),
        desc: 'Meningkatkan +25% damage seluruh mantra yang mengandung Petir [4].',
        statPreview: () => {
            const cur = Math.round(((player.elementBonus?.['4'] || 1) - 1) * 100);
            return `Petir Dmg: +${cur}% ➔ +${cur + 25}%`;
        },
        apply: () => {
            if (!player.elementBonus) player.elementBonus = { '1': 1, '2': 1, '3': 1, '4': 1 };
            player.elementBonus['4'] = (player.elementBonus['4'] || 1) + 0.25;
            player.upgradeLevels.mastery_bolt = (player.upgradeLevels.mastery_bolt || 0) + 1;
        }
    },
    magnet: {
        id: 'magnet',
        name: 'Magnet Penarik',
        sub: 'Pickup Range',
        category: 'LANGKA',
        color: '#f1c40f',
        glow: '#00d2d3',
        weight: 10,
        maxLevel: 4,
        isRare: true,
        desc: 'Menyedot XP Gems, Heal Orb, & Gulungan dari jarak sangat jauh (+65px).',
        statPreview: () => {
            const cur = Math.round(player.pickupRadius || 105);
            const next = Math.round((player.pickupRadius || 105) + 65);
            return `Radius: ${cur}px ➔ ${next}px`;
        },
        apply: () => {
            player.pickupRadius = (player.pickupRadius || 105) + 65;
            player.upgradeLevels.magnet = (player.upgradeLevels.magnet || 0) + 1;
        }
    },
    pierce_plus: {
        id: 'pierce_plus',
        name: 'Tombak Tembus',
        sub: 'Projectile Pierce +1',
        category: 'LANGKA',
        color: '#fbbf24',
        glow: '#fef08a',
        weight: 10,
        maxLevel: 2,
        isRare: true,
        desc: 'Semua proyektil sihir kini dapat menembus +1 musuh tambahan.',
        statPreview: () => `Pierce: +${player.bonusPierce || 0} ➔ +${(player.bonusPierce || 0) + 1}`,
        apply: () => {
            player.bonusPierce = (player.bonusPierce || 0) + 1;
            player.upgradeLevels.pierce_plus = (player.upgradeLevels.pierce_plus || 0) + 1;
        }
    },
    chain_plus: {
        id: 'chain_plus',
        name: 'Rantai Kilat',
        sub: 'Chain Bounce +1',
        category: 'LANGKA',
        color: '#c084fc',
        glow: '#f5d0fe',
        weight: 10,
        maxLevel: 2,
        isRare: true,
        desc: 'Semua mantra memicu +1 sambaran rantai petir ekstra ke musuh terdekat.',
        statPreview: () => `Chain: +${player.bonusChain || 0} ➔ +${(player.bonusChain || 0) + 1}`,
        apply: () => {
            player.bonusChain = (player.bonusChain || 0) + 1;
            player.upgradeLevels.chain_plus = (player.upgradeLevels.chain_plus || 0) + 1;
        }
    },
    burn_spread: {
        id: 'burn_spread',
        name: 'Api Menular',
        sub: 'Wildfire Spread',
        category: 'LANGKA',
        color: '#fb7185',
        glow: '#fda4af',
        weight: 10,
        maxLevel: 2,
        isRare: true,
        desc: 'Efek terbakar menyebar ke musuh di sekitar saat target terbakar/gugur.',
        statPreview: () => `Spread: ${(player.burnSpread || 0) * 2} ➔ ${((player.burnSpread || 0) + 1) * 2} musuh`,
        apply: () => {
            player.burnSpread = (player.burnSpread || 0) + 1;
            player.upgradeLevels.burn_spread = (player.upgradeLevels.burn_spread || 0) + 1;
        }
    },
    overcharge: {
        id: 'overcharge',
        name: 'Berkah Rimba',
        sub: 'Endless Power',
        category: 'ENDLESS',
        color: '#86efac',
        glow: '#fef08a',
        weight: 10,
        maxLevel: null,
        isRare: false,
        desc: 'Kekuatan tak terbatas: +12% Damage & langsung pulihkan +20 HP dan Mana.',
        statPreview: () => `Dmg: +${Math.round(((player.damageMult || 1) - 1) * 100)}% ➔ +${Math.round(((player.damageMult || 1) + 0.12 - 1) * 100)}%`,
        apply: () => {
            player.damageMult = (player.damageMult || 1.0) + 0.12;
            player.hp = Math.min(player.maxHp, player.hp + 20);
            player.mana = player.maxMana;
            player.upgradeLevels.overcharge = (player.upgradeLevels.overcharge || 0) + 1;
        }
    }
};

// ─── Pengacak 3 Kartu Upgrade Unik (Berdasarkan Bobot & Batas) ─
function rollUpgradeCards() {
    const allKeys = Object.keys(UPGRADE_DEFINITIONS).filter(k => k !== 'overcharge');
    const pool = allKeys.filter(k => {
        const def = UPGRADE_DEFINITIONS[k];
        const cur = player.upgradeLevels?.[k] || 0;
        if (def.maxLevel && cur >= def.maxLevel) return false;
        if (def.condition && !def.condition()) return false;
        return true;
    });

    const chosen = [];
    for (let i = 0; i < 3; i++) {
        if (pool.length === 0) break;
        const totalWeight = pool.reduce((sum, k) => sum + UPGRADE_DEFINITIONS[k].weight, 0);
        let r = Math.random() * totalWeight;
        for (let j = 0; j < pool.length; j++) {
            const k = pool[j];
            r -= UPGRADE_DEFINITIONS[k].weight;
            if (r <= 0 || j === pool.length - 1) {
                chosen.push(UPGRADE_DEFINITIONS[k]);
                pool.splice(j, 1);
                break;
            }
        }
    }

    // Cadangan jika semua kartu upgrade sudah mencapai level maksimal
    while (chosen.length < 3) {
        chosen.push(UPGRADE_DEFINITIONS.overcharge);
    }
    return chosen;
}

function openUpgradeMenu() {
    currentUpgradeCards = rollUpgradeCards();
    hoveredUpgradeCard = -1;
    gameState = 'upgrade';

    if (typeof keys !== 'undefined') {
        for (const k in keys) keys[k] = false;
    }
    if (typeof mouse !== 'undefined') {
        mouse.leftPending = false;
        mouse.rightPending = false;
    }
    if (typeof player !== 'undefined') {
        player.isMoving = false;
    }
}

function selectUpgradeCard(index) {
    if (!currentUpgradeCards || !currentUpgradeCards[index]) return;
    const card = currentUpgradeCards[index];

    card.apply();

    if (typeof SoundSystem !== 'undefined') SoundSystem.playUpgradeSelect(card.isRare);
    if (typeof spawnFloat === 'function') {
        spawnFloat(player.x, player.y - player.bodyRadius - 26, `+ ${card.name}!`, card.color, 2.0);
    }
    if (typeof spawnBurst === 'function') {
        spawnBurst(player.x, player.y, card.color, 30, 180, 5, 0.6);
        spawnBurst(player.x, player.y, '#ffffff', 16, 120, 3.5, 0.4);
    }
    if (typeof doShake === 'function') doShake(3.5, 0.15);

    pendingLevelUps = Math.max(0, pendingLevelUps - 1);

    if (pendingLevelUps > 0) {
        currentUpgradeCards = rollUpgradeCards();
        hoveredUpgradeCard = -1;
    } else {
        gameState = 'playing';
        currentUpgradeCards = [];
        hoveredUpgradeCard = -1;

        if (typeof keys !== 'undefined') {
            for (const k in keys) keys[k] = false;
        }
        if (typeof mouse !== 'undefined') {
            mouse.leftPending = false;
            mouse.rightPending = false;
        }
        if (typeof canvas !== 'undefined') {
            canvas.style.cursor = 'crosshair';
        }
    }
}

function getUpgradeCardAtPos(mx, my) {
    const cardW = 220;
    const cardH = 320;
    const cardGap = 26;
    const totalW = 3 * cardW + 2 * cardGap;
    const startX = (BASE_W - totalW) / 2;
    const baseY = 110;

    for (let i = 0; i < currentUpgradeCards.length; i++) {
        const cx = startX + i * (cardW + cardGap);
        const cy = baseY - 12;
        if (mx >= cx && mx <= cx + cardW && my >= cy && my <= cy + cardH + 20) {
            return i;
        }
    }
    return -1;
}

// ─── Sistem Drop & Magnet Orb Penyembuh (Heal Orb) ────────────
function spawnHealOrb(x, y, amount = 14) {
    const a = rng(0, Math.PI * 2);
    const spd = rng(35, 80);
    healOrbs.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        amount,
        size: 7.5,
        bobPhase: rng(0, Math.PI * 2),
        homing: false,
        speed: 170,
        life: 24.0
    });
}

function updateHealOrbs(dt) {
    const p = player;
    const pullRadius = Math.max(70, (p.pickupRadius || 105) * 0.85);

    for (let i = healOrbs.length - 1; i >= 0; i--) {
        const o = healOrbs[i];
        o.life -= dt;
        if (o.life <= 0) { healOrbs.splice(i, 1); continue; }

        o.vx *= Math.pow(0.04, dt);
        o.vy *= Math.pow(0.04, dt);
        o.x += o.vx * dt;
        o.y += o.vy * dt;

        const d = dist(o, p);
        if (p.hp < p.maxHp && d < pullRadius) {
            o.homing = true;
        }

        if (o.homing) {
            const angle = Math.atan2(p.y - o.y, p.x - o.x);
            o.speed += dt * 620;
            o.x += Math.cos(angle) * o.speed * dt;
            o.y += Math.sin(angle) * o.speed * dt;
        }

        if (d < p.bodyRadius + o.size + 4) {
            if (p.hp < p.maxHp) {
                const healed = Math.min(o.amount, p.maxHp - p.hp);
                p.hp = Math.min(p.maxHp, p.hp + o.amount);
                if (typeof SoundSystem !== 'undefined') SoundSystem.playHealPickup();
                if (typeof spawnBurst === 'function') spawnBurst(o.x, o.y, '#4ade80', 10, 95, 3.5, 0.35);
                if (typeof spawnFloat === 'function') spawnFloat(o.x, o.y - 14, `+${Math.round(healed)} HP`, '#4ade80', 1.05);
                healOrbs.splice(i, 1);
            }
        }
    }
}

function drawHealOrbs() {
    const now = Date.now();
    for (const o of healOrbs) {
        const bob = Math.sin(now * 0.006 + o.bobPhase) * 2.5;
        const y = o.y + bob;
        const r = o.size;
        const fadeAlpha = o.life < 4 ? clamp(o.life / 4, 0.25, 1) : 1;

        ctx.save();
        ctx.globalAlpha = fadeAlpha;
        ctx.translate(o.x, y);

        // Bayangan orb penyembuh
        ctx.save();
        ctx.scale(1, 0.45);
        ctx.fillStyle = 'rgba(6, 20, 10, 0.32)';
        ctx.beginPath();
        ctx.arc(0, r * 1.9, r * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Aura hijau-merah muda lembut
        const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.3);
        aura.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
        aura.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Bola hati merah-koral dengan tanda tambah emas
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.4, -4, 2.8, 8);
        ctx.fillRect(-4, -1.4, 8, 2.8);

        ctx.restore();
    }
}

// ─── Munculkan Kristal XP Saat Musuh Mati ─────────────────────
function spawnXpGem(x, y, value = 5) {
    let color = '#2ecc71';
    let glow = '#55efc4';
    let size = 5.5;

    if (value >= 20) {
        color = '#f1c40f';
        glow = '#ffeaa7';
        size = 8.5;
    } else if (value >= 15) {
        color = '#9b59b6';
        glow = '#e056fd';
        size = 7.0;
    } else if (value >= 10) {
        color = '#0984e3';
        glow = '#74b9ff';
        size = 6.5;
    } else if (value >= 5) {
        color = '#1dd1a1';
        glow = '#55efc4';
        size = 6.0;
    }

    const popAngle = rng(0, Math.PI * 2);
    const popSpeed = rng(30, 95);

    xpGems.push({
        x, y,
        vx: Math.cos(popAngle) * popSpeed,
        vy: Math.sin(popAngle) * popSpeed,
        value,
        color,
        glow,
        size,
        bobPhase: rng(0, Math.PI * 2),
        homing: false,
        speed: 180,
    });
}

// ─── Pembaruan Kristal XP & Tarikan Magnet ke Pemain ───────────
function updateXpGems(dt) {
    const p = player;
    const magnetRadius = p.pickupRadius || 105;

    for (let i = xpGems.length - 1; i >= 0; i--) {
        const g = xpGems[i];

        g.vx *= Math.pow(0.04, dt);
        g.vy *= Math.pow(0.04, dt);
        g.x += g.vx * dt;
        g.y += g.vy * dt;

        const d = dist(g, p);

        if (d < magnetRadius) {
            g.homing = true;
        }

        if (g.homing) {
            const angle = Math.atan2(p.y - g.y, p.x - g.x);
            g.speed += dt * 680;
            g.x += Math.cos(angle) * g.speed * dt;
            g.y += Math.sin(angle) * g.speed * dt;

            if (Math.random() < 0.35 && typeof spawnParticle === 'function') {
                spawnParticle(g.x, g.y, rng(-15, 15), rng(-15, 15), g.color, 0.2, 2.5, 0, true);
            }
        }

        if (d < p.bodyRadius + g.size + 4) {
            if (typeof SoundSystem !== 'undefined') SoundSystem.playXpPickup(g.value);
            addPlayerXp(g.value);
            if (typeof spawnBurst === 'function') {
                spawnBurst(g.x, g.y, g.color, 7, 85, 2.8, 0.28);
            }
            if (typeof spawnFloat === 'function') {
                spawnFloat(g.x, g.y - 12, `+${g.value} XP`, g.color, 0.85);
            }
            xpGems.splice(i, 1);
        }
    }
}

// ─── Tambah XP & Proses Naik Level (Kurva Seimbang ~1.20x) ───
function addPlayerXp(amount) {
    player.xp = (player.xp || 0) + amount;

    while (player.xp >= player.nextXp) {
        player.xp -= player.nextXp;
        player.level = (player.level || 1) + 1;

        // Kurva kebutuhan XP yang mulus agar Level 15-25+ tetap terjangkau
        player.nextXp = Math.floor(20 * Math.pow(1.20, player.level - 1) + (player.level - 1) * 8);

        // Pemulihan ringan saat naik level (bukan full heal instan)
        player.hp = Math.min(player.maxHp, player.hp + 5);
        player.mana = Math.min(player.maxMana, player.mana + Math.round(player.maxMana * 0.5));

        pendingLevelUps++;

        if (typeof SoundSystem !== 'undefined') SoundSystem.playLevelUp();
        if (typeof spawnFloat === 'function') {
            spawnFloat(player.x, player.y - player.bodyRadius - 26, `LEVEL UP! [LV. ${player.level}]`, '#f1c40f', 1.7);
        }
        if (typeof spawnBurst === 'function') {
            spawnBurst(player.x, player.y, '#f1c40f', 26, 170, 5, 0.65);
            spawnBurst(player.x, player.y, '#2ecc71', 18, 130, 4, 0.5);
            spawnBurst(player.x, player.y, '#ffffff', 10, 90, 3, 0.35);
        }
        if (typeof doShake === 'function') doShake(5.0, 0.25);
    }

    if (pendingLevelUps > 0 && gameState === 'playing') {
        openUpgradeMenu();
    }
}

// ─── Gambar Kristal XP (Kristal Mana Hutan Berkilau) ──────────
function drawXpGems() {
    const now = Date.now();
    for (const g of xpGems) {
        const bob = Math.sin(now * 0.006 + g.bobPhase) * 2.6;
        const y = g.y + bob;
        const r = g.size;

        ctx.save();
        ctx.translate(g.x, y);

        ctx.save();
        ctx.scale(1, 0.42);
        ctx.fillStyle = 'rgba(6, 20, 10, 0.36)';
        ctx.beginPath();
        ctx.arc(0, r * 1.9, r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const glowAlpha = 0.28 + 0.16 * Math.sin(now * 0.008 + g.bobPhase);
        const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.4);
        aura.addColorStop(0, g.glow);
        aura.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = aura;
        ctx.globalAlpha = glowAlpha;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        if (g.value >= 15) {
            ctx.globalAlpha = 0.6;
            ctx.strokeStyle = g.glow;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.7, r * 0.7, now * 0.003 + g.bobPhase, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = '#0f2616';
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';

        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.35);
        ctx.lineTo(r * 0.95, 0);
        ctx.lineTo(0, r * 1.35);
        ctx.lineTo(-r * 0.95, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.35);
        ctx.lineTo(0, 0);
        ctx.lineTo(-r * 0.95, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.moveTo(r * 0.95, 0);
        ctx.lineTo(0, r * 1.35);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        const twinkle = 0.5 + 0.5 * Math.sin(now * 0.01 + g.bobPhase * 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.65 + 0.35 * twinkle;
        const sr = 2.0 + twinkle * 1.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.25, -r * 0.4 - sr);
        ctx.lineTo(-r * 0.25 + sr * 0.28, -r * 0.4 - sr * 0.28);
        ctx.lineTo(-r * 0.25 + sr, -r * 0.4);
        ctx.lineTo(-r * 0.25 + sr * 0.28, -r * 0.4 + sr * 0.28);
        ctx.lineTo(-r * 0.25, -r * 0.4 + sr);
        ctx.lineTo(-r * 0.25 - sr * 0.28, -r * 0.4 + sr * 0.28);
        ctx.lineTo(-r * 0.25 - sr, -r * 0.4);
        ctx.lineTo(-r * 0.25 - sr * 0.28, -r * 0.4 - sr * 0.28);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }
}
