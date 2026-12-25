// ============================================================
//  PASSURA 3D — js/spells.js
//  34 resep mantra. Resep dan fisikanya dibawa dari versi 2D;
//  yang baru: aturan racik, sisipan, kemahiran, evolusi, dan gema.
//  Elemen: 1 = Api, 2 = Air, 3 = Tanah, 4 = Petir
// ============================================================

// ─── 34 resep ────────────────────────────────────────────────
const RECIPES = {
    // ══════════════════════════════════════════════════════════════
    //  TIER 1: ELEMEN TUNGGAL / BASIC (4 Kombinasi)
    // ══════════════════════════════════════════════════════════════
    // [SPELL API BASIC] Bola Api Biasa (Tombol: 1)
    '1': {
        name: 'Fireball',
        mode: 'fireball',
        speed: 420, damage: 37, radius: 13, hitRadius: 28,
        visual: 'fireball', color: '#ff4757', glow: '#ffa502',
        burn: true,
        desc: 'Burns enemies'
    },
    // [SPELL AIR BASIC] Tembakan Air Biasa (Tombol: 2)
    '2': {
        name: 'Aqua Shot',
        mode: 'aqua_jets',
        count: 3, spread: 0.38, speed: 450, damage: 28, radius: 11, hitRadius: 26,
        visual: 'aqua_jets', color: '#00a8ff', glow: '#74b9ff',
        knockback: 420,
        desc: '3 shots with strong knockback'
    },
    // [SPELL TANAH BASIC] Tombak Batu Biasa (Tombol: 3)
    '3': {
        name: 'Stone Spike',
        mode: 'stone_lance',
        speed: 410, damage: 50, radius: 14, hitRadius: 28,
        visual: 'stone_lance', color: '#b7791f', glow: '#d69e2e',
        pierce: true, maxHits: 3, stun: 1.0, shatter: true, shatterCount: 4,
        desc: 'Pierces, stuns, then shatters'
    },
    // [SPELL PETIR BASIC] Percikan Petir Biasa (Tombol: 4)
    '4': {
        name: 'Spark',
        mode: 'ricochet_spark',
        bounces: 5, speed: 620, damage: 30, radius: 9, hitRadius: 22,
        visual: 'ricochet_spark', color: '#9b59b6', glow: '#a29bfe',
        stun: 0.35,
        desc: 'Bounces between walls and enemies'
    },

    // ══════════════════════════════════════════════════════════════
    //  TIER 2: KOMBINASI DUA ELEMEN (10 Kombinasi)
    // ══════════════════════════════════════════════════════════════
    // [SPELL API TIER 2] Bom Api Berpecah (Tombol: 1+1)
    '11': {
        name: 'Flame Burst',
        mode: 'cluster_bomb',
        speed: 340, damage: 50, radius: 16, hitRadius: 36, aoe: 75,
        visual: 'cluster_bomb', color: '#ff3838', glow: '#ff9f43',
        burn: true,
        desc: 'Bomb that splits into 4'
    },
    '12': {
        name: 'Steam Blast',
        mode: 'steam_flamethrower',
        damage: 72, radius: 85,
        visual: 'steam_cloud', color: '#dfe6e9', glow: '#b2bec3',
        knockback: 140,
        desc: 'Cone of hot steam'
    },
    '13': {
        name: 'Magma Ball',
        mode: 'magma_dripper',
        speed: 250, damage: 100, radius: 19, hitRadius: 40,
        visual: 'magma_dripper', color: '#d63031', glow: '#ff7675',
        burn: true,
        desc: 'Rolls and leaves lava'
    },
    '14': {
        name: 'Thunder Fire',
        mode: 'helix_twins',
        speed: 390, damage: 74, radius: 12, hitRadius: 30,
        visual: 'helix_twins', color: '#ff793f', glow: '#a29bfe',
        desc: 'Twin fire and lightning orbs'
    },
    '22': {
        name: 'Tidal Wave',
        mode: 'tsunami_wall',
        speed: 300, damage: 68, radius: 120, width: 160,
        visual: 'tsunami_wall', color: '#0984e3', glow: '#74b9ff',
        knockback: 500,
        desc: 'Wide wave that pushes enemies'
    },
    '23': {
        name: 'Mud Glob',
        mode: 'quicksand_trap',
        speed: 310, damage: 38, radius: 16, hitRadius: 32,
        visual: 'quicksand_trap', color: '#6d4c41', glow: '#8d6e63',
        slow: 0.75,
        desc: 'Mud pool that slows'
    },
    '24': {
        name: 'Shock Current',
        mode: 'electric_tether',
        speed: 460, damage: 74, radius: 11, hitRadius: 26,
        visual: 'electric_tether', color: '#00d2d3', glow: '#9b59b6',
        chain: 5, knockback: 220,
        desc: 'Chains to 5 enemies'
    },
    '33': {
        name: 'Boulder Toss',
        mode: 'rolling_boulder',
        speed: 230, damage: 95, radius: 25, hitRadius: 50,
        visual: 'rolling_boulder', color: '#795548', glow: '#d7ccc8',
        pierce: true, stun: 1.5, shatter: true, shatterCount: 6,
        desc: 'Rolls through everything and stuns'
    },
    '34': {
        name: 'Volt Spike',
        mode: 'electric_pylon',
        damage: 40, radius: 18, pulseRadius: 115, duration: 4.2,
        visual: 'electric_pylon', color: '#a29bfe', glow: '#fdcb6e',
        desc: 'Totem that shocks nearby enemies'
    },
    '44': {
        name: 'Chain Lightning',
        mode: 'chain_lightning',
        damage: 70, radius: 170, chain: 8,
        visual: 'chain_lightning', color: '#a29bfe', glow: '#6c5ce7',
        stun: 0.45,
        desc: 'Instantly hits up to 8 enemies'
    },

    // ══════════════════════════════════════════════════════════════
    //  TIER 3: KOMBINASI TIGA ELEMEN / ULTIMATE (20 Kombinasi)
    // ══════════════════════════════════════════════════════════════
    // [SPELL API TIER 3] Ledakan Matahari / Sun Flare (Tombol: 1+1+1)
    '111': {
        name: 'Sun Flare',
        mode: 'solar_supernova',
        damage: 155, radius: 130,
        visual: 'solar_supernova', color: '#fed330', glow: '#fa8231',
        burn: true,
        desc: 'Blast around you plus 12 fire bolts'
    },
    '112': {
        name: 'Fire Storm',
        mode: 'fire_tornado',
        damage: 46, radius: 70, speed: 140, life: 3.5,
        visual: 'fire_tornado', color: '#ff4757', glow: '#ff9f43',
        burn: true,
        desc: 'Tornado that pulls enemies in'
    },
    '113': {
        name: 'Meteor Strike',
        mode: 'sky_meteor',
        damage: 135, aoe: 100,
        visual: 'sky_meteor', color: '#c0392b', glow: '#ff793f',
        burn: true,
        desc: 'Meteor on your target'
    },
    '114': {
        name: 'Plasma Bolt',
        mode: 'death_ray',
        damage: 225,
        visual: 'death_ray', color: '#ff3838', glow: '#e056fd',
        desc: 'Laser through everything'
    },
    '122': {
        name: 'Boiling Geyser',
        mode: 'steam_geysers',
        damage: 104,
        visual: 'steam_geysers', color: '#00a8ff', glow: '#dfe6e9',
        knockback: 400, burn: true,
        desc: 'Line of 4 geysers'
    },
    '123': {
        name: 'Lava Splash',
        mode: 'lava_mortar',
        damage: 135,
        visual: 'lava_mortar', color: '#d63031', glow: '#e17055',
        desc: '4 bombs that leave lava'
    },
    '124': {
        name: 'Tempest',
        mode: 'cyclone_twins',
        damage: 105, speed: 360,
        visual: 'cyclone_twins', color: '#74b9ff', glow: '#e056fd',
        knockback: 340,
        desc: 'Two blades that cross'
    },
    '133': {
        name: 'Inferno Rock',
        mode: 'molten_juggernaut',
        speed: 240, damage: 140, radius: 26, hitRadius: 52, pierce: true,
        visual: 'molten_juggernaut', color: '#b71540', glow: '#ff793f',
        burn: true, stun: 1.4, shatter: true, shatterCount: 8,
        desc: 'Burning boulder that leaves lava'
    },
    '134': {
        name: 'Volcano Burst',
        mode: 'volcanic_mortar',
        damage: 74, aoe: 90,
        visual: 'volcanic_mortar', color: '#c0392b', glow: '#f39c12',
        burn: true,
        desc: 'Eruption on your target'
    },
    '144': {
        name: 'Arc Flash',
        mode: 'plasma_shotgun',
        count: 5, spread: 0.65, speed: 480, damage: 92,
        visual: 'plasma_shotgun', color: '#ff4757', glow: '#a29bfe',
        desc: '5 bolts that chain'
    },
    '222': {
        name: 'Ocean Surge',
        mode: 'expanding_tsunami_rings',
        damage: 145, radius: 170,
        visual: 'expanding_tsunami_rings', color: '#0984e3', glow: '#74b9ff',
        knockback: 520,
        desc: '3 waves around you'
    },
    '223': {
        name: 'Flash Flood',
        mode: 'hydro_geyser',
        damage: 108,
        visual: 'hydro_geyser', color: '#00a8ff', glow: '#74b9ff',
        knockback: 540,
        desc: 'Water beam and a geyser'
    },
    '224': {
        name: 'Thunder Rain',
        mode: 'storm_cloud',
        damage: 42, radius: 85, duration: 3.5,
        visual: 'storm_cloud', color: '#0984e3', glow: '#a29bfe',
        desc: 'Storm cloud on your target'
    },
    '233': {
        name: 'Mudslide',
        mode: 'rock_avalanche',
        speed: 250, damage: 80, pierce: true,
        visual: 'rock_avalanche', color: '#5d4037', glow: '#8d6e63',
        stun: 1.3, shatter: true,
        desc: '3 boulders that leave mud'
    },
    '234': {
        name: 'Storm Spike',
        mode: 'homing_shards',
        damage: 140, speed: 360, count: 4,
        visual: 'homing_shards', color: '#2d3436', glow: '#a29bfe',
        desc: '4 homing blades'
    },
    '244': {
        name: 'Electric Storm',
        mode: 'orbiting_shield',
        damage: 86, duration: 4.5,
        visual: 'orbiting_shield', color: '#0984e3', glow: '#e056fd',
        knockback: 260,
        desc: '3 orbs circle you'
    },
    '333': {
        name: 'Earthquake',
        mode: 'fissure_crack',
        damage: 200, length: 350,
        visual: 'fissure_crack', color: '#3d1f05', glow: '#d69e2e',
        stun: 2.0,
        desc: 'Long crack that stuns'
    },
    '334': {
        name: 'Golem Fist',
        mode: 'rocket_fist',
        speed: 490, damage: 180, radius: 28,
        visual: 'rocket_fist', color: '#576574', glow: '#feca57',
        stun: 2.5,
        desc: 'Rocket fist that stuns for longer'
    },
    '344': {
        name: 'Thunder Clap',
        mode: 'sonic_shockwave',
        damage: 145, radius: 100,
        visual: 'sonic_shockwave', color: '#8e44ad', glow: '#f1c40f',
        stun: 1.2,
        desc: 'Shockwave around you that stuns'
    },
    '444': {
        name: 'Thunderstorm',
        mode: 'heavens_wrath',
        damage: 72, duration: 2.6,
        visual: 'heavens_wrath', color: '#6c5ce7', glow: '#fd79a8',
        stun: 0.5,
        desc: 'Lightning strikes all around'
    },
};

// ─── Spesifikasi Cooldown (Waktu Tunggu) Per Resep Mantra ─────
// Tier 1 (Basic): Hampir tanpa cooldown (~0.35s, selaras animasi tongkat)
// Tier 2: Cooldown menengah (~1.8s - 2.2s)
// Tier 3 (Ultimate): Resep dahsyat seperti Meteor (±4.0s), mendorong rotasi mantra
const RECIPE_COOLDOWNS = {
    // Tier 1 (Elemen Tunggal / Basic - Serangan cepat)
    '1': 0.35, '2': 0.35, '3': 0.35, '4': 0.35,

    // Tier 2 (Dua Elemen - Kombo taktis)
    '11': 2.0, '12': 1.8, '13': 2.0, '14': 2.0,
    '22': 2.2, '23': 1.8, '24': 2.0, '33': 2.2,
    '34': 2.0, '44': 2.2,

    // Tier 3 (Tiga Elemen - Serangan dahsyat, ~4.0 detik)
    '111': 4.0, '112': 3.8, '113': 4.0, '114': 4.0,
    '122': 3.8, '123': 3.8, '124': 3.8, '133': 4.0,
    '134': 4.0, '144': 3.8, '222': 4.2, '223': 3.8,
    '224': 4.0, '233': 4.0, '234': 3.8, '244': 4.5,
    '333': 4.2, '334': 4.2, '344': 4.0, '444': 4.5,
};

for (const k in RECIPES) {
    RECIPES[k].key = k;
    RECIPES[k].cooldown = RECIPE_COOLDOWNS[k] || (k.length === 1 ? 0.35 : k.length === 2 ? 2.0 : 4.0);
}

// Dunia 3D lebih lapang, jadi proyektil melaju lebih cepat dan sedikit lebih lebar
for (const k in RECIPES) {
    if (RECIPES[k].speed) RECIPES[k].speed *= 1.5;
    if (RECIPES[k].hitRadius) RECIPES[k].hitRadius *= 1.25;
}

function getSpellKey(queue) {
    if (!queue || !queue.length) return null;
    const k = [...queue].sort().join('');
    return RECIPES[k] ? k : null;
}

// Jangkauan mantra jarak dekat ikut dilebarkan
RECIPES['44'].radius = 300; RECIPES['344'].radius = 150; RECIPES['111'].radius = 165; RECIPES['222'].radius = 215; RECIPES['333'].length = 460;

// Kamera semu untuk mantra yang menyasar "area di sekitar layar"
const camera = { get x() { return player.x - BASE_W / 2; }, get y() { return player.y - BASE_H / 2; } };

const spellCooldowns = new Map();
const spellCooldownMax = new Map();
const recentReadySpells = new Map();

// Pengali damage untuk mantra yang memukul seketika (laser, rantai, jet air)
let castMult = 1;

// ─── Genangan di tanah (lava & lumpur) ───────────────────────
const puddles = [];
const PUDDLE_COLOR = { lava: '#ff7a3d', mud: '#c49a6a', air: '#7cc4ff', kilat: '#c9a2ff' };
const PUDDLE_EL = { lava: '1', mud: '3', air: '2', kilat: '4' };
function spawnPuddle(x, y, radius, type, duration, damage = 8, slow = 0) {
    if (puddles.length > 70) puddles.shift();
    puddles.push({
        x, y, radius, type,
        duration, maxDuration: duration,
        damage, slow, tickTimer: 0
    });
}

// Jatuhkan genangan dari proyektil jebakan (maksimal satu per proyektil)
function dropTrapPuddle(s) {
    if (s.trapDropped) return;
    s.trapDropped = true;
    let x = s.x, y = s.y;
    // Jika membentur dinding, mundur ke posisi terakhir yang masih di lantai
    if (isWall(x, y) && s.trail && s.trail.length) {
        const last = s.trail[s.trail.length - 1];
        x = last.x; y = last.y;
    }
    spawnPuddle(x, y, s.trapRadius || 32, s.trapType, s.trapDuration || 5.0, 9 * (s.mult || 1), s.trapType === 'mud' ? 0.75 : 0);
}

function updatePuddles(dt) {
    for (let i = puddles.length - 1; i >= 0; i--) {
        const p = puddles[i];
        p.duration -= dt;
        p.tickTimer -= dt;
        if (p.tickTimer <= 0) {
            p.tickTimer = 0.3;
            for (const e of enemies) {
                if (e.dead) continue;
                if (dist(p, e) < p.radius + e.radius) {
                    if (e.fly && p.type !== 'kilat') continue;
                    hitEnemy(e, p.damage, PUDDLE_COLOR[p.type], { isDot: true, el: PUDDLE_EL[p.type] });
                    if (e.dead) continue;
                    if (p.type === 'lava') e.burnTimer = Math.max(e.burnTimer, 2.5);
                    if (p.type === 'air') e.wet = 5;
                    if (p.type === 'kilat' && Math.random() < 0.35) applyStun(e, 0.25);
                    if (p.slow > 0) {
                        e.slowTimer = Math.max(e.slowTimer, 0.6);
                        e.slowFactor = Math.min(e.slowFactor, 1 - p.slow * (e.isBoss ? 0.4 : 1));
                    }
                }
            }
        }
        if (p.duration <= 0) puddles.splice(i, 1);
    }
}
// ─── Merapal ─────────────────────────────────────────────────
const spells = [];

// Biaya mana. Mengulang mantra yang sama terus-menerus makin mahal;
// merapal mantra lain (atau berhenti 3 detik) mengembalikannya.
const TIER_COST = [0, 15, 22, 30];
function strainMult(key) {
    const s = player.strain;
    return s.key === key && gameTime - s.t < 3 ? Math.min(3, 1 + Math.max(0, s.n - 2) * 0.25) : 1;
}
function spellCost(base) {
    const key = getSpellKey(base); if (!key) return 0;
    return Math.round(TIER_COST[base.length] * strainMult(key) * (key.includes('2') ? 1 - sf('sumber') : 1));
}

function castSpell(type) {
    const p = player, order = p.queue.slice();
    if (!order.length) { UI.hintQueue(); return; }
    const base = order.slice(0, 3);
    const key = getSpellKey(base), spell = RECIPES[key], A = p.aturan;
    if (!spell) { p.queue = []; return; }

    const gratis = A.irama && p.irama.length >= 3; // Irama Tiga sudah penuh
    const cd = spellCooldowns.get(key) || 0;
    if (cd > 0 && !gratis) {
        UI.toast(`${spell.name}: ${cd.toFixed(1)}s`, 'warn');
        SoundSystem.playError();
        return;
    }
    const cost = spellCost(base);
    const free = gratis || (relic('kandaure') && Math.random() < Math.min(0.5, relic('kandaure') * 0.12));
    if (!free && p.mana < cost) {
        UI.toast('Not enough mana', 'warn');
        SoundSystem.playError();
        return;
    }
    if (!free) p.mana -= cost;
    const st = p.strain, ulang = st.key === key && gameTime - st.t < 3;
    p.strain = { key, n: ulang ? st.n + 1 : 1, t: gameTime };
    if (p.strain.n === 4 && !p.strainHint) { p.strainHint = true; UI.toast('Repeating a spell costs more mana'); }

    // Aturan racik
    let mult = 1, cdMul = 1;
    if (gratis) cdMul = 0;
    if (A.cepat && p.queueT && gameTime - p.queueT < 1) mult *= 1.4;
    if (A.murni && new Set(base).size === 1) mult *= 1.5;
    if (order.length > 3) mult *= 1.4;
    if (p.gerak.melayang && !p.grounded) mult *= 1 + 0.35 * aktifMult(p.gerak.melayang);

    // Sifat elemen yang bekerja saat merapal
    if (key.includes('4') && sf('tegang') && ++p.nKilat % 4 === 0) { mult *= 1 + sf('tegang'); spawnBurst(p.x, p.y, '#d9bcff', 14, 170, 5, 0.4); }
    if (key.includes('3') && sf('keras')) p.kerasT = 4;
    if (key.includes('2') && sf('perisai')) p.shield = Math.min(p.shieldMax + 40, p.shield + sf('perisai'));

    SoundSystem.playSpellCast(key, spell);
    p.castAnim = 1;
    p.lastRecipe = key; p.lastOrder = order;
    p.spellUse[key] = (p.spellUse[key] || 0) + 1;
    masterRecipe(key, 1);

    const opt = { mult };
    castWithMods(spell, type, key, opt);

    // Sisipan yang bekerja saat merapal
    for (const s of p.sisip[key] || []) {
        if (s.id === 'balik') {
            if (SELF_CENTERED_MODES.has(spell.mode) || type === 'right') later(0.3, () => castWithMods(spell, type, key, { ...opt, mult: mult * s.v, child: true }));
            else castWithMods(spell, type, key, { ...opt, mult: mult * s.v, turn: Math.PI, child: true });
        } else if (s.id === 'susul') later(0.5, () => castWithMods(spell, type, key, { ...opt, mult: mult * s.v, child: true }));
    }
    if (key.includes('1') && sf('ledak') && ++p.nApi % 5 === 0) later(0.18, () => castWithMods(spell, type, key, { ...opt, mult: mult * sf('ledak'), child: true }));
    if (bayangan) {
        const b = bayangan, v = 0.6 * aktifMult(p.gerak.bayang);
        withOrigin(b.x, b.y, mouse.x, mouse.y, () => castWithMods(spell, type, key, { ...opt, mult: mult * v, child: true }));
        spawnBurst(b.x, b.y, '#e9d9ff', 20, 190, 6, 0.5);
        bayangan = null;
    }
    if (A.campur && new Set(base).size === 3) later(0.25, () => castWithMods(spell, type, key, { ...opt, child: true }));
    else if (Math.random() < p.echo) later(0.22, () => castWithMods(spell, type, key, { ...opt, child: true }));

    // Hitungan Irama Tiga: hanya racikan yang berbeda dari dua sebelumnya
    if (A.irama) { if (gratis) p.irama = []; else p.irama = p.irama.includes(key) ? [key] : [...p.irama, key]; }

    const mod = p.spellMods[key], wait = spell.cooldown * p.cdrMult * (1 - (mod ? mod.cd : 0)) * cdMul * (key.includes('4') ? 1 - sf('kilat') : 1);
    if (wait > 0) { spellCooldowns.set(key, wait); spellCooldownMax.set(key, wait); }
    p.queue = A.sisa ? [order[order.length - 1]] : [];
    p.queueT = A.sisa ? gameTime : 0;
    p.castCooldown = p.castCooldownMax;
}

// Satu rapalan bisa berisi beberapa lontaran bila mantranya sudah berevolusi
function castWithMods(spell, type, key, opt = {}) {
    const mod = player.spellMods[key], evo = mod && mod.evo && type === 'left' ? EVOLUSI[key] : null;
    if (!evo) { castOnce(spell, type, key, opt); return; }
    if (!opt.child) {
        if (evo.heal) healPlayer(evo.heal);
        if (evo.mana) player.mana = Math.min(player.maxMana, player.mana + evo.mana);
    }
    const n = evo.multi || 1;
    for (let i = 0; i < n; i++) {
        const off = (n > 1 && evo.spread ? (i - (n - 1) / 2) * evo.spread : 0) + (opt.turn || 0);
        const fire = () => castOnce(spell, type, key, { ...opt, turn: off, scatter: i && evo.scatter ? evo.scatter : 0, evo });
        if (i && evo.delay) later(i * evo.delay, fire); else fire();
    }
}

// Penanda untuk pukulan seketika (laser, rantai petir, jet air)
let castChild = false;

function castOnce(spell, type, key, opt = {}) {
    const { turn = 0, scatter = 0, evo = null, child = false } = opt;
    const mx = mouse.x, my = mouse.y, p = player;
    if (turn) {
        const dx = mx - p.x, dy = my - p.y, c = Math.cos(turn), s = Math.sin(turn);
        mouse.x = p.x + dx * c - dy * s; mouse.y = p.y + dx * s + dy * c;
    }
    if (scatter) { const a = rng(0, 6.28); mouse.x += Math.cos(a) * scatter; mouse.y += Math.sin(a) * scatter; }

    const mod = p.spellMods[key];
    const area = p.aoeMult * (1 + (mod ? mod.aoe : 0)) * (key.includes('2') ? 1 + sf('pasang') : 1);
    castMult = (1 + (mod ? mod.dmg : 0)) * (evo && evo.dmg ? evo.dmg : 1) * (opt.mult || 1);
    castChild = child;
    const loncat = (p.sisip[key] || []).find(q => q.id === 'pantul');

    const n0 = spells.length, p0 = puddles.length;
    if (type === 'area') castAreaBurst(spell, key); else executeSpell(spell, type, key);
    for (let i = n0; i < spells.length; i++) {
        const s = spells[i];
        s.spellKey = key; s.mult = castMult; s.child = child;
        s.alt = Math.max(0.9, p.air + 0.9);
        if (s.damage) s.damage *= castMult;
        if (evo && evo.aoe && s.kind === 'projectile') s.aoe = Math.max(s.aoe || 0, evo.aoe);
        if (loncat && s.kind === 'projectile') s.bounces = (s.bounces || 0) + Math.round(loncat.v);
        for (const f of ['aoe', 'maxRadius', 'pulseRadius', 'trapRadius', 'width']) if (s[f]) s[f] *= area;
        if (s.radius && s.kind !== 'projectile' && s.kind !== 'homing_shard' && s.kind !== 'helix') s.radius *= area;
        if (s.knockback) s.knockback *= 1 + sf('arus');
        if (p.bonusPierce && (s.kind === 'projectile' || s.kind === 'homing_shard')) { s.pierce = true; s.maxHits = (s.maxHits || 1) + p.bonusPierce; }
        const lompat = p.bonusChain + (key.includes('4') ? p.sifat.rantai || 0 : 0);
        if (lompat && s.kind === 'projectile') { if (!s.isTether) s.chain = (s.chain || 0) + lompat; s.chainCount = (s.chainCount || 0) + lompat; }
    }
    for (let i = p0; i < puddles.length; i++) { puddles[i].damage *= castMult; puddles[i].radius *= area; }
    castMult = 1; castChild = false;
    mouse.x = mx; mouse.y = my;
}

// Dinding bagi mantra: batu yang lebih rendah dari ketinggian terbangnya dilewati
function blocked(s, x, y) {
    const c = clearance; clearance = Math.max(0.5, s.alt || 0.9);
    const w = isWall(x, y); clearance = c;
    return w;
}

function launchSingleProjectile(spell, x, y, angle) {
    const p = {
        kind: 'projectile',
        x, y, angle,
        speed: spell.speed || 380,
        damage: spell.damage,
        radius: spell.radius || 12,
        hitRadius: spell.hitRadius || (spell.radius ? spell.radius * 2 : 24),
        visual: spell.visual,
        color: spell.color,
        glow: spell.glow,
        pierce: spell.pierce || false,
        maxHits: spell.maxHits || (spell.pierce ? 999 : 1),
        hitsCount: 0,
        chain: spell.chain || 0,
        chainCount: spell.chain || 0,
        aoe: spell.aoe || 0,
        burn: spell.burn || false,
        slow: spell.slow || 0,
        stun: spell.stun || 0,
        knockback: spell.knockback || 0,
        shatter: spell.shatter || false,
        shatterCount: spell.shatterCount || 4,
        name: spell.name,
        life: 4.5,
        hit: new Set(),
        trail: [],
        animTime: 0,
        bounces: 0,
        isCluster: false,
        dripLava: false,
        dripTimer: 0,
        trapType: null,
        isTether: false,
        isPlasmaNeedle: false,
    };
    spells.push(p);
    return p;
}

function launchHelixProjectile(spell, x, y, baseAngle, phaseOffset, orbColor) {
    spells.push({
        kind: 'helix',
        forwardX: x, forwardY: y,
        x, y,
        baseAngle,
        helixPhase: phaseOffset,
        speed: spell.speed || 390,
        damage: spell.damage * 0.55,
        radius: spell.radius || 12,
        hitRadius: 28,
        visual: 'helix_twins',
        color: orbColor,
        glow: spell.glow,
        life: 3.5,
        hit: new Set(),
        trail: [],
        animTime: 0,
    });
}

function launchCyclone(wandX, wandY, baseAngle, curveDir, spell) {
    spells.push({
        kind: 'cyclone',
        x: wandX, y: wandY,
        angle: baseAngle + curveDir * 0.25,
        curveDir,
        speed: spell.speed || 360,
        radius: 42,
        damage: spell.damage,
        knockback: spell.knockback || 340,
        color: spell.color,
        glow: spell.glow,
        life: 1.6,
        hitCooldowns: new Map(),
        trail: [],
        animTime: 0,
    });
}

function fireDeathRay(startX, startY, angle, length, damage, color, glow, spellKey = '114') {
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;
    const dmg = damage * castMult;

    // Kenai semua musuh di sepanjang garis sinar laser
    for (const e of enemies) {
        if (e.dead) continue;
        const d = distToSegment({ x: e.x, y: e.y }, { x: startX, y: startY }, { x: endX, y: endY });
        if (d < e.radius + 18) {
            hitEnemy(e, dmg, color, { spellKey, child: castChild });
            spawnBurst(e.x, e.y, color, 8, 100, 4, 0.35);
        }
    }

    spells.push({
        kind: 'death_ray',
        startX, startY, endX, endY,
        angle, length,
        color, glow,
        duration: 0.28, maxDuration: 0.28,
    });
}

// ─── Mantra Area / Bertahan (Klik Kanan) ──────────────────────
// Ledakan melingkar di sekitar penyihir. Kekuatan mengikuti jumlah elemen,
// efek mengikuti elemennya: Api = bakar, Air = dorong, Tanah & Petir = stun.
// Hanya mantra yang mengandung Air yang mendorong musuh.
const AREA_CAST = {
    1: { damage: 28, radius: 95 },
    2: { damage: 55, radius: 115 },
    3: { damage: 100, radius: 135 },
};

// Mantra yang sejak awal sudah berpusat di penyihir: klik kiri & kanan sama
const SELF_CENTERED_MODES = new Set(['solar_supernova', 'expanding_tsunami_rings', 'sonic_shockwave', 'orbiting_shield']);

function castAreaBurst(spell, spellKey) {
    const tier = spellKey.length;
    const cfg = AREA_CAST[tier];
    spells.push({
        kind: 'area',
        x: player.x, y: player.y,
        damage: cfg.damage,
        radius: 0, maxRadius: cfg.radius,
        visual: 'area_burst',
        color: spell.color, glow: spell.glow,
        duration: 0.4, maxDuration: 0.4,
        burn: spellKey.includes('1'),
        knockback: spellKey.includes('2') ? 320 : 0,
        stun: spellKey.includes('3') ? 0.7 : spellKey.includes('4') ? 0.35 : 0,
        slow: 0,
        hit: new Set(),
        name: spell.name,
    });
    spawnBurst(player.x, player.y, spell.color, 12 + tier * 4, 190, 5, 0.4);
    spawnBurst(player.x, player.y, spell.glow, 8, 130, 4, 0.3);
    doShake(2.5 + tier, 0.12 + tier * 0.03);
}

// ─── Eksekusi Mantra (34 Mode Mantra Unik) ────────────────────
function executeSpell(spell, castType, spellKey) {
    if (castType === 'right' && !SELF_CENTERED_MODES.has(spell.mode)) {
        castAreaBurst(spell, spellKey);
        return;
    }

    const mouseAngle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const targetX = mouse.x;
    const targetY = mouse.y;
    const wandDist = player.bodyRadius + 16;
    const wandX = player.x + Math.cos(mouseAngle) * wandDist;
    const wandY = player.y + Math.sin(mouseAngle) * wandDist;

    switch (spell.mode) {
        // ── 1. [SPELL API BASIC] Bola Api Biasa (Fireball - 1) ──
        case 'fireball':
            launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            doShake(2.5, 0.08);
            spawnBurst(wandX, wandY, spell.glow, 6, 80, 4, 0.3);
            break;

        // ── 2. [SPELL AIR BASIC] Tembakan Air Biasa (Aqua Shot - 2) ──
        case 'aqua_jets': {
            const count = spell.count || 3;
            const spread = spell.spread || 0.38;
            const startA = mouseAngle - spread / 2;
            const stepA = spread / (count - 1);
            for (let i = 0; i < count; i++) {
                const p = launchSingleProjectile(spell, wandX, wandY, startA + i * stepA);
                p.knockback = spell.knockback || 420;
            }
            doShake(3, 0.1);
            spawnBurst(wandX, wandY, '#74b9ff', 8, 110, 4, 0.3);
            break;
        }

        // ── 3. [SPELL TANAH BASIC] Tombak Batu Biasa (Stone Spike - 3) ──
        case 'stone_lance': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.pierce = true;
            p.maxHits = spell.maxHits || 3;
            p.stun = spell.stun || 1.0;
            p.shatter = true;
            p.shatterCount = spell.shatterCount || 4;
            doShake(3.5, 0.1);
            break;
        }

        // ── 4. [SPELL PETIR BASIC] Percikan Petir Biasa (Spark - 4) ──
        case 'ricochet_spark': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.bounces = spell.bounces || 5;
            p.chainCount = 3;
            p.stun = spell.stun || 0.35;
            doShake(2, 0.08);
            break;
        }

        // ── 5. [SPELL API TIER 2] Bom Api Berpecah (Cluster Bomb - 1+1) ──
        case 'cluster_bomb': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.isCluster = true;
            p.clusterCount = 4;
            p.aoe = spell.aoe || 75;
            p.burn = true;
            doShake(3.5, 0.12);
            break;
        }

        // ── 6. [SPELL API+AIR] Semburan Uap Panas (Steam Blast - 1+2) ──
        case 'steam_flamethrower':
            spells.push({
                kind: 'steam_cone',
                duration: 0.9, maxDuration: 0.9,
                angle: mouseAngle,
                damage: spell.damage,
                color: spell.color,
                knockback: spell.knockback || 140,
                tickTimer: 0,
            });
            doShake(2.5, 0.15);
            break;

        // ── 7. [SPELL API+TANAH] Bola Magma Menetes (Magma Ball - 1+3) ──
        case 'magma_dripper': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.dripLava = true;
            p.dripTimer = 0;
            p.burn = true;
            doShake(3, 0.1);
            break;
        }

        // ── 8. [SPELL API+PETIR] Kembar Api Petir (Thunder Fire - 1+4) ──
        case 'helix_twins':
            launchHelixProjectile(spell, wandX, wandY, mouseAngle, 0, '#ff4757');
            launchHelixProjectile(spell, wandX, wandY, mouseAngle, Math.PI, '#a29bfe');
            doShake(3, 0.1);
            break;

        // ── 9. [SPELL AIR TIER 2] Dinding Ombak Tsunami (Tidal Wave - 2+2) ──
        case 'tsunami_wall':
            spells.push({
                kind: 'tsunami_wall',
                x: wandX, y: wandY,
                angle: mouseAngle,
                speed: spell.speed || 300,
                width: spell.width || 160,
                height: 42,
                damage: spell.damage,
                knockback: spell.knockback || 500,
                color: spell.color, glow: spell.glow,
                visual: spell.visual,
                life: 1.8,
                hit: new Set(),
            });
            doShake(4.5, 0.18);
            break;

        // ── 10. [SPELL AIR+TANAH] Perangkap Lumpur (Mud Glob - 2+3) ──
        case 'quicksand_trap': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.trapType = 'mud';
            p.trapRadius = 85;
            p.trapDuration = 5.5;
            p.slow = spell.slow || 0.75;
            doShake(2.5, 0.08);
            break;
        }

        // ── 11. [SPELL AIR+PETIR] Panah Arus Listrik (Shock Current - 2+4) ──
        case 'electric_tether': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.isTether = true;
            p.chainCount = spell.chain || 5;
            p.knockback = spell.knockback || 220;
            doShake(3, 0.1);
            break;
        }

        // ── 12. [SPELL TANAH TIER 2] Batu Gelinding Raksasa (Boulder Toss - 3+3) ──
        case 'rolling_boulder': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.pierce = true;
            p.stun = spell.stun || 1.5;
            p.shatter = true;
            p.shatterCount = spell.shatterCount || 6;
            doShake(4.5, 0.18);
            break;
        }

        // ── 13. [SPELL TANAH+PETIR] Totem Menara Petir (Volt Spike - 3+4) ──
        case 'electric_pylon':
            spells.push({
                kind: 'electric_pylon',
                x: targetX, y: targetY,
                radius: spell.radius || 18,
                pulseRadius: spell.pulseRadius || 115,
                duration: spell.duration || 4.2,
                damage: spell.damage,
                pulseTimer: 0.3,
            });
            doShake(3, 0.12);
            break;

        // ── 14. [SPELL PETIR TIER 2] Petir Berantai (Chain Lightning - 4+4) ──
        case 'chain_lightning':
            doChainLightning(player.x, player.y, spell.radius || 170, (spell.chain || 8) + player.bonusChain + (player.sifat.rantai || 0), spell.damage * castMult, spell.glow, new Set(), spellKey, castChild);
            doShake(4, 0.15);
            break;

        // ── 15. [SPELL API TIER 3] Ledakan Matahari (Sun Flare - 1+1+1) ──
        case 'solar_supernova':
            spells.push({
                kind: 'solar_supernova',
                x: player.x, y: player.y,
                radius: 0,
                maxRadius: spell.radius || 130,
                damage: spell.damage,
                burn: true,
                duration: 0.55, maxDuration: 0.55,
                color: spell.color, glow: spell.glow,
                hit: new Set(),
            });
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2;
                const p = launchSingleProjectile({
                    speed: 440, damage: Math.round(spell.damage * 0.4),
                    radius: 8, hitRadius: 20,
                    visual: 'fireball', color: '#fed330', glow: '#fa8231',
                    burn: true
                }, player.x, player.y, a);
                p.life = 0.5;
            }
            doShake(5.5, 0.25);
            break;

        // ── 16. [SPELL API+API+AIR] Tornado Api (Fire Storm - 1+1+2) ──
        case 'fire_tornado':
            spells.push({
                kind: 'fire_tornado',
                x: wandX, y: wandY,
                angle: mouseAngle,
                speed: spell.speed || 140,
                radius: spell.radius || 70,
                damage: spell.damage,
                color: spell.color, glow: spell.glow,
                visual: 'fire_tornado',
                life: spell.life || 3.5,
                tickTimer: 0,
            });
            doShake(4.0, 0.16);
            break;

        // ── 17. [SPELL API+API+TANAH] Hantaman Meteor (Meteor Strike - 1+1+3) ──
        case 'sky_meteor':
            spells.push({
                kind: 'sky_meteor',
                targetX, targetY,
                damage: spell.damage,
                aoe: spell.aoe || 100,
                color: spell.color, glow: spell.glow,
                progress: 0,
                duration: 0.42,
            });
            doShake(3, 0.1);
            break;

        // ── 18. [SPELL API+API+PETIR] Sinar Laser Plasma (Plasma Bolt - 1+1+4) ──
        case 'death_ray':
            fireDeathRay(player.x, player.y, mouseAngle, 1050, spell.damage, spell.color, spell.glow);
            doShake(5.5, 0.2);
            break;

        // ── 19. [SPELL API+AIR+AIR] Geyser Uap Mendidih (Boiling Geyser - 1+2+2) ──
        case 'steam_geysers':
            spells.push({
                kind: 'steam_geysers',
                startX: wandX, startY: wandY,
                angle: mouseAngle,
                damage: spell.damage,
                count: 4,
                spacing: 70,
                timer: 0,
                triggeredIndex: 0,
                color: spell.color,
                glow: spell.glow,
                hit: new Set(),
            });
            doShake(4.5, 0.2);
            break;

        // ── 20. [SPELL API+AIR+TANAH] Mortir Hujan Lava (Lava Splash - 1+2+3) ──
        case 'lava_mortar':
            for (let i = 0; i < 4; i++) {
                const spreadA = mouseAngle + rng(-0.55, 0.55);
                const p = launchSingleProjectile(spell, wandX, wandY, spreadA);
                p.speed *= rng(0.75, 1.25);
                p.life = rng(0.45, 0.85);
                p.trapType = 'lava';
            }
            doShake(3.5, 0.12);
            break;

        // ── 21. [SPELL API+AIR+PETIR] Topan Angin Kembar (Tempest - 1+2+4) ──
        case 'cyclone_twins':
            launchCyclone(wandX, wandY, mouseAngle, -1, spell);
            launchCyclone(wandX, wandY, mouseAngle, 1, spell);
            doShake(3.5, 0.14);
            break;

        // ── 22. [SPELL API+TANAH+TANAH] Batu Magma Raksasa (Inferno Rock - 1+3+3) ──
        case 'molten_juggernaut': {
            const p = launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            p.pierce = true;
            p.dripLava = true;
            p.dripTimer = 0;
            p.burn = true;
            p.stun = spell.stun || 1.4;
            p.shatter = true;
            p.shatterCount = spell.shatterCount || 8;
            doShake(4.5, 0.2);
            break;
        }

        // ── 23. [SPELL API+TANAH+PETIR] Letusan Gunung Berapi (Volcano Burst - 1+3+4) ──
        case 'volcanic_mortar':
            spells.push({
                kind: 'volcanic_fissure',
                x: targetX, y: targetY,
                damage: spell.damage,
                aoe: spell.aoe || 90,
                progress: 0,
                duration: 0.35,
                color: spell.color, glow: spell.glow,
            });
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + rng(-0.2, 0.2);
                const p = launchSingleProjectile({
                    speed: rng(180, 260),
                    damage: Math.round(spell.damage * 0.45),
                    radius: 10, hitRadius: 24,
                    visual: 'magma_dripper',
                    color: '#c0392b', glow: '#f39c12',
                    burn: true
                }, targetX, targetY, a);
                p.life = rng(0.35, 0.65);
                p.trapType = 'lava';
            }
            doShake(5, 0.22);
            break;

        // ── 24. [SPELL API+PETIR+PETIR] Tembakan Jarum Plasma (Arc Flash - 1+4+4) ──
        case 'plasma_shotgun': {
            const count = spell.count || 5;
            const spread = spell.spread || 0.65;
            const startA = mouseAngle - spread / 2;
            const stepA = spread / (count - 1);
            for (let i = 0; i < count; i++) {
                const p = launchSingleProjectile(spell, wandX, wandY, startA + i * stepA);
                p.isPlasmaNeedle = true;
            }
            doShake(4, 0.15);
            break;
        }

        // ── 25. [SPELL AIR TIER 3] Gelombang Tsunami Meluas (Ocean Surge - 2+2+2) ──
        case 'expanding_tsunami_rings': {
            const elMult = castMult, child = castChild;
            const from = originAt;
            const m222 = player.spellMods['222'];
            const aoeMult = player.aoeMult * (1 + (m222 ? m222.aoe : 0)) * (1 + sf('pasang'));
            for (let i = 0; i < 3; i++) {
                later(i * 0.22, () => {
                    spells.push({
                        kind: 'area',
                        spellKey: '222', child, alt: 9,
                        x: from ? from.x : player.x, y: from ? from.y : player.y,
                        damage: spell.damage * 0.7 * elMult,
                        radius: 0,
                        maxRadius: (spell.radius || 170) * (0.8 + i * 0.2) * aoeMult,
                        visual: 'expanding_tsunami_rings',
                        color: spell.color, glow: spell.glow,
                        duration: 0.7, maxDuration: 0.7,
                        knockback: (spell.knockback || 520) * (1 + sf('arus')),
                        hit: new Set(),
                    });
                    doShake(3.5, 0.12);
                });
            }
            break;
        }

        // ── 26. [SPELL AIR+AIR+TANAH] Banjir Bandang Geyser (Flash Flood - 2+2+3) ──
        case 'hydro_geyser': {
            const distToTarget = Math.min(dist(player, { x: targetX, y: targetY }), 620);
            const burstX = player.x + Math.cos(mouseAngle) * distToTarget;
            const burstY = player.y + Math.sin(mouseAngle) * distToTarget;
            const geyserDmg = spell.damage * 0.75 * castMult;

            for (const e of enemies) {
                if (e.dead) continue;
                const d = distToSegment({ x: e.x, y: e.y }, { x: wandX, y: wandY }, { x: burstX, y: burstY });
                if (d < e.radius + 22) {
                    hitEnemy(e, geyserDmg, '#00a8ff', { spellKey: '223', child: castChild });
                    const a = Math.atan2(e.y - wandY, e.x - wandX);
                    e.vx += Math.cos(a) * 440;
                    e.vy += Math.sin(a) * 440;
                    wallSlide(e, e.x + Math.cos(a) * 25, e.y + Math.sin(a) * 25, e.radius);
                }
            }

            spells.push({
                kind: 'hydro_geyser',
                x: burstX, y: burstY,
                radius: 15, maxRadius: 85,
                damage: spell.damage,
                knockback: spell.knockback || 540,
                color: '#00a8ff', glow: '#74b9ff',
                duration: 0.65, maxDuration: 0.65,
                hit: new Set(),
            });

            for (let k = 0; k < 20; k++) {
                const a = rng(0, Math.PI * 2);
                const s = rng(80, 220);
                spawnParticle(burstX, burstY, Math.cos(a) * s, Math.sin(a) * s, '#74b9ff', 0.45, rng(3, 7));
            }
            doShake(5.0, 0.22);
            break;
        }

        // ── 27. [SPELL AIR+AIR+PETIR] Awan Hujan Petir (Thunder Rain - 2+2+4) ──
        case 'storm_cloud':
            spells.push({
                kind: 'storm_cloud',
                x: targetX, y: targetY,
                radius: spell.radius || 85,
                duration: spell.duration || 3.5,
                damage: spell.damage,
                tickTimer: 0,
            });
            doShake(3, 0.15);
            break;

        // ── 28. [SPELL AIR+TANAH+TANAH] Longsor Batu Lumpur (Mudslide - 2+3+3) ──
        case 'rock_avalanche': {
            const spread = 0.28;
            for (let k = -1; k <= 1; k++) {
                const a = mouseAngle + k * spread;
                const p = launchSingleProjectile(spell, wandX, wandY, a);
                p.speed = (spell.speed || 250) + rng(-25, 25);
                p.radius = 18;
                p.hitRadius = 38;
                p.pierce = true;
                p.stun = spell.stun || 1.3;
                p.shatter = true;
                p.shatterCount = 5;
                p.trapType = 'mud';
            }
            doShake(4.5, 0.22);
            break;
        }

        // ── 29. [SPELL AIR+TANAH+PETIR] Serpihan Kristal Pengejar (Storm Spike - 2+3+4) ──
        case 'homing_shards': {
            const count = spell.count || 4;
            for (let i = 0; i < count; i++) {
                const a = mouseAngle + (i - 1.5) * 0.35;
                spells.push({
                    kind: 'homing_shard',
                    x: wandX, y: wandY,
                    angle: a,
                    speed: spell.speed || 360,
                    damage: spell.damage,
                    radius: 12,
                    color: spell.color, glow: spell.glow,
                    life: 3.5,
                    hit: new Set(),
                    trail: [],
                });
            }
            doShake(3, 0.1);
            break;
        }

        // ── 30. [SPELL AIR+PETIR+PETIR] Bola Perisai Mengorbit (Electric Storm - 2+4+4) ──
        case 'orbiting_shield': {
            for (let i = spells.length - 1; i >= 0; i--) {
                if (spells[i].kind === 'orbiting_shield') spells.splice(i, 1);
            }
            const count = 3;
            for (let i = 0; i < count; i++) {
                spells.push({
                    kind: 'orbiting_shield',
                    orbitIndex: i,
                    totalOrbits: count,
                    radius: 14,
                    damage: spell.damage,
                    knockback: spell.knockback || 260,
                    color: spell.color, glow: spell.glow,
                    duration: spell.duration || 4.5,
                    maxDuration: spell.duration || 4.5,
                    hitCooldowns: new Map(),
                });
            }
            doShake(3, 0.1);
            break;
        }

        // ── 31. [SPELL TANAH TIER 3] Retakan Gempa Bumi (Earthquake - 3+3+3) ──
        case 'fissure_crack':
            spells.push({
                kind: 'fissure_crack',
                startX: player.x, startY: player.y,
                angle: mouseAngle,
                length: spell.length || 350,
                damage: spell.damage,
                stun: spell.stun || 2.0,
                progress: 0,
                duration: 0.65,
                hit: new Set(),
            });
            doShake(4.5, 0.25);
            break;

        // ── 32. [SPELL TANAH+TANAH+PETIR] Tinju Roket Golem (Golem Fist - 3+3+4) ──
        case 'rocket_fist':
            spells.push({
                kind: 'rocket_fist',
                x: wandX, y: wandY,
                angle: mouseAngle,
                speed: spell.speed || 490,
                radius: spell.radius || 28,
                damage: spell.damage,
                stun: spell.stun || 2.0,
                life: 1.4,
                hit: new Set(),
                trail: [],
            });
            doShake(5.5, 0.22);
            break;

        // ── 33. [SPELL TANAH+PETIR+PETIR] Gelombang Kejut Sonik (Thunder Clap - 3+4+4) ──
        case 'sonic_shockwave':
            spells.push({
                kind: 'sonic_shockwave',
                x: player.x, y: player.y,
                damage: spell.damage,
                radius: 0,
                maxRadius: spell.radius || 100,
                visual: spell.visual,
                color: spell.color, glow: spell.glow,
                duration: 0.55, maxDuration: 0.55,
                stun: spell.stun || 1.2,
                hit: new Set(),
            });
            doShake(4.5, 0.2);
            spawnBurst(player.x, player.y, spell.color, 24, 200, 7, 0.65);
            break;

        // ── 34. [SPELL PETIR TIER 3] Badai Petir Langit (Thunderstorm - 4+4+4) ──
        case 'heavens_wrath':
            spells.push({
                kind: 'heavens_wrath',
                duration: spell.duration || 2.6,
                strikeTimer: 0.08,
                damage: spell.damage,
                color: spell.color, glow: spell.glow,
                stun: spell.stun || 0.5,
            });
            doShake(5.5, 0.3);
            break;

        default:
            launchSingleProjectile(spell, wandX, wandY, mouseAngle);
            break;
    }
}

// ─── Loop Pembaruan Fisika & Logika Mantra ────────────────────
function updateSpells(dt) {
    updatePuddles(dt);

    // ── Kurangi Cooldown Resep Mantra (Map: kode -> sisa waktu) ──
    for (const [key, timer] of spellCooldowns) {
        const nextTimer = timer - dt;
        if (nextTimer <= 0) {
            spellCooldowns.delete(key);
            const maxCd = spellCooldownMax.get(key) || 0;
            if (maxCd >= 1.0) {
                recentReadySpells.set(key, 0.9);
            }
        } else {
            spellCooldowns.set(key, nextTimer);
        }
    }

    // ── Perbarui Lencana Kedip "SIAP!" saat Cooldown Selesai ──
    for (const [key, f] of recentReadySpells) {
        const nextF = f - dt;
        if (nextF <= 0) recentReadySpells.delete(key);
        else recentReadySpells.set(key, nextF);
    }

    for (let i = spells.length - 1; i >= 0; i--) {
        const s = spells[i];
        s.animTime = (s.animTime || 0) + dt;

        // ── 1. Proyektil Sihir ──
        if (s.kind === 'projectile') {
            s.trail.push({ x: s.x, y: s.y });
            if (s.trail.length > 10) s.trail.shift();

            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;

            // Bola magma meneteskan genangan lava panas di tanah
            if (s.dripLava) {
                s.dripTimer += dt;
                if (s.dripTimer >= 0.16) {
                    s.dripTimer = 0;
                    spawnPuddle(s.x, s.y, 20, 'lava', 3.5, 8 * (s.mult || 1));
                }
            }

            // Tabrakan Dinding Arena
            if (blocked(s, s.x, s.y)) {
                if (s.bounces > 0) {
                    s.bounces--;
                    const prevX = s.x - Math.cos(s.angle) * s.speed * dt;
                    const prevY = s.y - Math.sin(s.angle) * s.speed * dt;
                    if (blocked(s, s.x, prevY)) s.angle = Math.PI - s.angle;
                    else s.angle = -s.angle;
                    spawnBurst(s.x, s.y, s.glow, 6, 90, 3, 0.25);
                } else {
                    if (s.trapType === 'mud') dropTrapPuddle(s);
                    explodeSpell(s);
                    spells.splice(i, 1);
                    continue;
                }
            }

            // Cek Tabrakan dengan Musuh
            let hitEnemyRef = null;
            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < e.radius + s.hitRadius * 0.5) {
                    applySpellHit(s, e);
                    s.hit.add(e.id);
                    s.hitsCount = (s.hitsCount || 0) + 1;
                    hitEnemyRef = e;

                    // Lumpur langsung membentuk kubangan di titik benturan pertama
                    if (s.trapType === 'mud') dropTrapPuddle(s);

                    // Efek sambaran rantai listrik untuk panah Air+Petir
                    if (s.isTether) {
                        doChainLightning(s.x, s.y, 180, s.chainCount, s.damage * 0.55, s.glow, new Set([e.id]), s.spellKey);
                    }
                    // Percikan listrik untuk jarum Plasma
                    if (s.isPlasmaNeedle) {
                        doChainLightning(s.x, s.y, 130, 2, s.damage * 0.6, s.glow, new Set([e.id]), s.spellKey);
                    }

                    if (!s.pierce || s.hitsCount >= s.maxHits) break;
                }
            }

            if (hitEnemyRef && s.chain > 0 && !s.isTether && !s.chainedOnce && s.aoe <= 0) {
                s.chainedOnce = true;
                doChainLightning(s.x, s.y, 140, s.chainCount || s.chain, s.damage * 0.45, s.glow || s.color, new Set([hitEnemyRef.id]), s.spellKey);
            }

            if (hitEnemyRef && (!s.pierce || s.hitsCount >= s.maxHits)) {
                if (s.bounces > 0) {
                    s.bounces--;
                    let nextTarget = null, minD = 260;
                    for (const other of enemies) {
                        if (other.dead || s.hit.has(other.id)) continue;
                        const d = dist(s, other);
                        if (d < minD) { minD = d; nextTarget = other; }
                    }
                    if (nextTarget) {
                        s.angle = Math.atan2(nextTarget.y - s.y, nextTarget.x - s.x);
                        lightningFlashes.push({ x1: s.x, y1: s.y, x2: nextTarget.x, y2: nextTarget.y, color: s.glow, life: 0.14, maxLife: 0.14 });
                    } else {
                        s.angle += rng(Math.PI * 0.5, Math.PI * 1.5);
                    }
                    spawnBurst(s.x, s.y, s.glow, 6, 95, 3, 0.25);
                } else {
                    explodeSpell(s);
                    spells.splice(i, 1);
                    continue;
                }
            }

            if (s.life <= 0) {
                if (s.trapType) dropTrapPuddle(s);
                spells.splice(i, 1);
                continue;
            }

            if (Math.random() < 0.4) {
                spawnParticle(s.x + rng(-3, 3), s.y + rng(-3, 3), rng(-20, 20), rng(-20, 20), s.glow, 0.25, rng(2, 5));
            }

        // ── 2. Proyektil Kembar Berpilin DNA (Helix) ──
        } else if (s.kind === 'helix') {
            s.trail.push({ x: s.x, y: s.y });
            if (s.trail.length > 8) s.trail.shift();

            s.forwardX += Math.cos(s.baseAngle) * s.speed * dt;
            s.forwardY += Math.sin(s.baseAngle) * s.speed * dt;
            s.helixPhase += dt * 14;
            const perp = s.baseAngle + Math.PI / 2;
            const offset = Math.sin(s.helixPhase) * 18;
            s.x = s.forwardX + Math.cos(perp) * offset;
            s.y = s.forwardY + Math.sin(perp) * offset;
            s.life -= dt;

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < e.radius + 15) {
                    hitEnemy(e, s.damage, s.color, s);
                    s.hit.add(e.id);
                }
            }

            if (s.life <= 0 || blocked(s, s.x, s.y)) {
                spawnBurst(s.x, s.y, s.color, 6, 80, 3, 0.25);
                spells.splice(i, 1);
                continue;
            }

        // ── 3. Topan Angin Kembar (Cyclone) ──
        } else if (s.kind === 'cyclone') {
            s.trail.push({ x: s.x, y: s.y });
            if (s.trail.length > 8) s.trail.shift();

            s.angle += s.curveDir * dt * 2.2;
            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;

            // Tarikan pusaran angin menyedot musuh ke pusat topan
            for (const e of enemies) {
                if (e.dead) continue;
                const d = dist(s, e);
                if (d < s.radius * 2.2) {
                    const a = Math.atan2(s.y - e.y, s.x - e.x);
                    e.vx += Math.cos(a) * 110;
                    e.vy += Math.sin(a) * 110;
                }
            }

            // Jeda damage per musuh agar tidak hit terlalu cepat
            for (const [eId, cd] of s.hitCooldowns) {
                s.hitCooldowns.set(eId, cd - dt);
                if (cd <= 0) s.hitCooldowns.delete(eId);
            }

            for (const e of enemies) {
                if (e.dead || s.hitCooldowns.has(e.id)) continue;
                if (dist(s, e) < e.radius + s.radius) {
                    hitEnemy(e, s.damage * 0.8, s.color, s);
                    s.hitCooldowns.set(e.id, 0.25);
                    const pushA = s.angle + s.curveDir * Math.PI * 0.4;
                    e.vx += Math.cos(pushA) * (s.knockback * 0.6);
                    e.vy += Math.sin(pushA) * (s.knockback * 0.6);
                }
            }

            if (s.life <= 0 || blocked(s, s.x, s.y)) {
                spawnBurst(s.x, s.y, s.color, 10, 90, 4, 0.3);
                spells.splice(i, 1);
                continue;
            }

        // ── 4. Dinding Ombak Tsunami Bergerak Maju ──
        } else if (s.kind === 'tsunami_wall') {
            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < s.width * 0.48 + e.radius) {
                    hitEnemy(e, s.damage, s.color, s);
                    e.vx += Math.cos(s.angle) * s.knockback;
                    e.vy += Math.sin(s.angle) * s.knockback;
                    wallSlide(e, e.x + Math.cos(s.angle) * 35, e.y + Math.sin(s.angle) * 35, e.radius);
                    s.hit.add(e.id);
                }
            }

            if (s.life <= 0 || blocked(s, s.x, s.y)) {
                spawnBurst(s.x, s.y, s.color, 14, 110, 5, 0.4);
                spells.splice(i, 1);
                continue;
            }

        // ── 5. Kerucut Semburan Uap Panas (Flamethrower) ──
        } else if (s.kind === 'steam_cone') {
            s.duration -= dt;
            s.tickTimer -= dt;
            const wandA = player.angle;
            const wandTipX = player.x + Math.cos(wandA) * 26;
            const wandTipY = player.y + Math.sin(wandA) * 26;

            for (let k = 0; k < 3; k++) {
                const spreadA = wandA + rng(-0.55, 0.55);
                const spd = rng(160, 280);
                spawnParticle(wandTipX, wandTipY, Math.cos(spreadA) * spd, Math.sin(spreadA) * spd, '#dfe6e9', rng(0.2, 0.45), rng(6, 14), 0, true);
            }

            if (s.tickTimer <= 0) {
                s.tickTimer = 0.15;
                for (const e of enemies) {
                    if (e.dead) continue;
                    const d = dist(player, e);
                    if (d < 205) {
                        const angToEnemy = Math.atan2(e.y - player.y, e.x - player.x);
                        let diff = Math.abs(angToEnemy - wandA);
                        if (diff > Math.PI) diff = Math.PI * 2 - diff;
                        if (diff < 0.62) {
                            hitEnemy(e, s.damage * 0.35, '#dfe6e9', s);
                            e.vx += Math.cos(wandA) * (s.knockback || 140);
                            e.vy += Math.sin(wandA) * (s.knockback || 140);
                        }
                    }
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 6. Semburan Geyser Uap Panas ──
        } else if (s.kind === 'steam_geysers') {
            s.timer += dt;
            if (s.timer >= 0.11 && s.triggeredIndex < s.count) {
                const gx = s.startX + Math.cos(s.angle) * s.spacing * (s.triggeredIndex + 1);
                const gy = s.startY + Math.sin(s.angle) * s.spacing * (s.triggeredIndex + 1);

                for (let k = 0; k < 12; k++) {
                    const a = rng(0, Math.PI * 2);
                    spawnParticle(gx, gy, Math.cos(a) * rng(50, 160), Math.sin(a) * rng(50, 160), '#74b9ff', 0.35, rng(3, 6));
                    spawnParticle(gx, gy, rng(-20, 20), rng(-60, -120), '#dfe6e9', 0.45, rng(5, 10));
                }

                for (const e of enemies) {
                    if (e.dead || s.hit.has(e.id)) continue;
                    if (dist({ x: gx, y: gy }, e) < 48 + e.radius) {
                        hitEnemy(e, s.damage, '#00a8ff', s);
                        e.burnTimer = Math.max(e.burnTimer, 2.5);
                        const pushA = Math.atan2(e.y - gy, e.x - gx);
                        e.vx += Math.cos(pushA) * 380;
                        e.vy += Math.sin(pushA) * 380;
                        s.hit.add(e.id);
                    }
                }

                s.triggeredIndex++;
                s.timer = 0;
                doShake(2.5, 0.08);
            }

            if (s.triggeredIndex >= s.count && s.timer >= 0.25) {
                spells.splice(i, 1);
            }

        // ── 7. Sinar Laser Kematian (Death Ray) ──
        } else if (s.kind === 'death_ray') {
            s.duration -= dt;
            if (s.duration <= 0) spells.splice(i, 1);

        // ── 8. Meteor Jatuh dari Langit ──
        } else if (s.kind === 'sky_meteor') {
            s.progress += dt / s.duration;
            if (s.progress >= 1) {
                doShake(6, 0.25);
                SoundSystem.playExplosion(true);
                spawnBurst(s.targetX, s.targetY, '#c0392b', 24, 220, 8, 0.65);
                spawnBurst(s.targetX, s.targetY, '#f1c40f', 16, 160, 5, 0.4);
                spawnPuddle(s.targetX, s.targetY, 34, 'lava', 4, 8);

                for (const e of enemies) {
                    if (e.dead) continue;
                    const d = Math.hypot(e.x - s.targetX, e.y - s.targetY);
                    if (d < s.aoe + e.radius) {
                        hitEnemy(e, s.damage, s.color, s);
                        e.burnTimer = 3.5;
                    }
                }
                spells.splice(i, 1);
            }

        // ── 9. Letusan Kawah Gunung Berapi ──
        } else if (s.kind === 'volcanic_fissure') {
            s.progress += dt / s.duration;
            if (s.progress >= 1) {
                doShake(5.0, 0.2);
                SoundSystem.playExplosion(true);
                spawnBurst(s.x, s.y, '#c0392b', 18, 180, 6, 0.5);
                spawnBurst(s.x, s.y, '#f39c12', 12, 120, 4, 0.35);
                spawnPuddle(s.x, s.y, 28, 'lava', 4.0, 10);

                for (const e of enemies) {
                    if (e.dead) continue;
                    if (dist(s, e) < s.aoe + e.radius) {
                        hitEnemy(e, s.damage, s.color, s);
                        e.burnTimer = 3.5;
                    }
                }
                spells.splice(i, 1);
            }

        // ── 10. Ledakan Matahari (Solar Supernova) ──
        } else if (s.kind === 'solar_supernova') {
            s.duration -= dt;
            const progress = 1 - (s.duration / s.maxDuration);
            s.radius = s.maxRadius * Math.sin(progress * Math.PI * 0.5);

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < s.radius + e.radius) {
                    hitEnemy(e, s.damage, s.color, s);
                    e.burnTimer = 4.5;
                    s.hit.add(e.id);
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 11. Tornado Api Berputar ──
        } else if (s.kind === 'fire_tornado') {
            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;
            s.tickTimer -= dt;

            // Tarikan gravitasi tornado menyedot musuh ke pusaran api
            for (const e of enemies) {
                if (e.dead) continue;
                const d = dist(s, e);
                if (d < s.radius * 1.8) {
                    const a = Math.atan2(s.y - e.y, s.x - e.x);
                    e.vx += Math.cos(a) * 130;
                    e.vy += Math.sin(a) * 130;
                }
            }

            if (s.tickTimer <= 0) {
                s.tickTimer = 0.18;
                for (const e of enemies) {
                    if (e.dead) continue;
                    if (dist(s, e) < s.radius + e.radius) {
                        hitEnemy(e, s.damage * 0.32, s.color, s);
                        e.burnTimer = Math.max(e.burnTimer, 2.5);
                    }
                }
            }

            if (s.life <= 0 || blocked(s, s.x, s.y)) spells.splice(i, 1);

        // ── 12. Awan Hujan Petir ──
        } else if (s.kind === 'storm_cloud') {
            s.duration -= dt;
            s.tickTimer -= dt;

            if (Math.random() < 0.6) {
                const rx = s.x + rng(-s.radius * 0.7, s.radius * 0.7);
                const ry = s.y + rng(-15, 15);
                spawnParticle(rx, ry, rng(-10, 10), rng(80, 140), '#74b9ff', 0.25, 2);
            }

            if (s.tickTimer <= 0) {
                s.tickTimer = 0.28;
                for (const e of enemies) {
                    if (e.dead) continue;
                    if (dist(s, e) < s.radius + e.radius) {
                        hitEnemy(e, s.damage * 0.35, '#a29bfe', s);
                        lightningFlashes.push({ x1: s.x, y1: s.y, x2: e.x, y2: e.y, color: '#a29bfe', life: 0.12, maxLife: 0.12 });
                    }
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 13. Serpihan Kristal Pengejar Musuh (Homing) ──
        } else if (s.kind === 'homing_shard') {
            s.trail.push({ x: s.x, y: s.y });
            if (s.trail.length > 8) s.trail.shift();

            let nearest = null, nd = 360;
            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                const d = dist(s, e);
                if (d < nd) { nd = d; nearest = e; }
            }

            if (nearest) {
                const targetA = Math.atan2(nearest.y - s.y, nearest.x - s.x);
                let diff = targetA - s.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                s.angle += Math.sign(diff) * Math.min(Math.abs(diff), dt * 7.5);
            }

            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;

            let hit = false;
            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < e.radius + s.radius) {
                    hitEnemy(e, s.damage, s.color, s);
                    s.hit.add(e.id);
                    s.hitsCount = (s.hitsCount || 0) + 1;
                    // Kartu Tombak Tembus: terus memburu target berikutnya
                    hit = s.hitsCount >= (s.maxHits || 1);
                    break;
                }
            }

            if (hit || s.life <= 0 || blocked(s, s.x, s.y)) {
                spawnBurst(s.x, s.y, s.glow, 6, 80, 3, 0.25);
                spells.splice(i, 1);
            }

        // ── 14. Retakan Gempa Bumi di Tanah ──
        } else if (s.kind === 'fissure_crack') {
            s.progress += dt / s.duration;
            const currentLen = s.length * Math.min(1, s.progress * 1.5);

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                const endX = s.startX + Math.cos(s.angle) * currentLen;
                const endY = s.startY + Math.sin(s.angle) * currentLen;
                const d = distToSegment({ x: e.x, y: e.y }, { x: s.startX, y: s.startY }, { x: endX, y: endY });
                if (d < e.radius + 18) {
                    hitEnemy(e, s.damage, '#d69e2e', s);
                    applyStun(e, s.stun);
                    s.hit.add(e.id);
                    spawnBurst(e.x, e.y, '#b7791f', 8, 90, 4, 0.35, 'square');
                }
            }

            if (s.progress >= 1) spells.splice(i, 1);

        // ── 15. Tinju Roket Golem Raksasa ──
        } else if (s.kind === 'rocket_fist') {
            s.trail.push({ x: s.x, y: s.y });
            if (s.trail.length > 6) s.trail.shift();

            s.x += Math.cos(s.angle) * s.speed * dt;
            s.y += Math.sin(s.angle) * s.speed * dt;
            s.life -= dt;

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < e.radius + s.radius) {
                    hitEnemy(e, s.damage, '#576574', s);
                    applyStun(e, s.stun);
                    s.hit.add(e.id);
                    doShake(3.5, 0.12);
                    spawnBurst(e.x, e.y, '#feca57', 10, 110, 4, 0.35);
                }
            }

            if (s.life <= 0 || blocked(s, s.x, s.y)) {
                spawnBurst(s.x, s.y, '#576574', 16, 130, 6, 0.45, 'square');
                doShake(4, 0.15);
                spells.splice(i, 1);
            }

        // ── 16. Bola Listrik Perisai Mengorbit Pemain ──
        } else if (s.kind === 'orbiting_shield') {
            s.duration -= dt;
            const orbitSpeed = 4.2;
            const orbitA = (Date.now() * 0.003 * orbitSpeed) + (s.orbitIndex / s.totalOrbits) * Math.PI * 2;
            const orbitRadius = 65;
            s.x = player.x + Math.cos(orbitA) * orbitRadius;
            s.y = player.y + Math.sin(orbitA) * orbitRadius;

            for (const [eId, cd] of s.hitCooldowns) {
                s.hitCooldowns.set(eId, cd - dt);
                if (cd <= 0) s.hitCooldowns.delete(eId);
            }

            for (const e of enemies) {
                if (e.dead || s.hitCooldowns.has(e.id)) continue;
                if (dist(s, e) < e.radius + s.radius + 4) {
                    hitEnemy(e, s.damage, s.color, s);
                    e.vx += Math.cos(orbitA) * s.knockback;
                    e.vy += Math.sin(orbitA) * s.knockback;
                    s.hitCooldowns.set(e.id, 0.4);
                    lightningFlashes.push({ x1: s.x, y1: s.y, x2: e.x, y2: e.y, color: s.glow, life: 0.12, maxLife: 0.12 });
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 17. Totem Menara Petir ──
        } else if (s.kind === 'electric_pylon') {
            s.duration -= dt;
            s.pulseTimer -= dt;

            if (s.pulseTimer <= 0) {
                s.pulseTimer = 0.7;
                doShake(2, 0.08);
                for (const e of enemies) {
                    if (e.dead) continue;
                    if (dist(s, e) < s.pulseRadius + e.radius) {
                        hitEnemy(e, s.damage * 0.5, '#a29bfe', s);
                        applyStun(e, 0.6);
                        lightningFlashes.push({ x1: s.x, y1: s.y, x2: e.x, y2: e.y, color: '#a29bfe', life: 0.12, maxLife: 0.12 });
                    }
                }
            }

            if (s.duration <= 0) {
                spawnBurst(s.x, s.y, '#a29bfe', 12, 100, 4, 0.35);
                spells.splice(i, 1);
            }

        // ── 18. Gelombang Kejut Sonik ──
        } else if (s.kind === 'sonic_shockwave') {
            s.duration -= dt;
            const progress = 1 - (s.duration / s.maxDuration);
            s.radius = s.maxRadius * Math.sin(progress * Math.PI * 0.5);

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < s.radius + e.radius) {
                    hitEnemy(e, s.damage, s.color, s);
                    applyStun(e, s.stun);
                    s.hit.add(e.id);
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 19. Badai Petir Langit (Thunderstorm Barrage) ──
        } else if (s.kind === 'heavens_wrath') {
            s.duration -= dt;
            s.strikeTimer -= dt;

            if (s.strikeTimer <= 0) {
                s.strikeTimer = 0.14;
                let strikeX, strikeY;
                const alive = enemies.filter(e => !e.dead);
                if (alive.length > 0 && Math.random() < 0.75) {
                    const tgt = alive[Math.floor(Math.random() * alive.length)];
                    strikeX = tgt.x + rng(-25, 25);
                    strikeY = tgt.y + rng(-25, 25);
                } else {
                    strikeX = camera.x + rng(60, BASE_W - 60);
                    strikeY = camera.y + rng(60, BASE_H - 60);
                }

                lightningFlashes.push({
                    x1: strikeX, y1: strikeY, sky: true,
                    x2: strikeX, y2: strikeY,
                    color: '#6c5ce7', life: 0.18, maxLife: 0.18
                });
                doShake(3, 0.1);
                spawnBurst(strikeX, strikeY, '#a29bfe', 8, 100, 4, 0.3);

                for (const e of enemies) {
                    if (e.dead) continue;
                    if (Math.hypot(e.x - strikeX, e.y - strikeY) < 55) {
                        hitEnemy(e, s.damage * 0.45, '#a29bfe', s);
                        applyStun(e, s.stun || 0.4);
                    }
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 20. Gelombang Ledakan Area Meluas ──
        } else if (s.kind === 'area') {
            s.duration -= dt;
            const progress = 1 - (s.duration / s.maxDuration);
            s.radius = s.maxRadius * Math.sin(progress * Math.PI * 0.5);

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < s.radius + e.radius) {
                    applySpellHit(s, e);
                    s.hit.add(e.id);
                }
            }

            if (s.duration <= 0) spells.splice(i, 1);

        // ── 21. Ledakan Tekanan Geyser Air ──
        } else if (s.kind === 'hydro_geyser') {
            s.duration -= dt;
            const progress = 1 - (s.duration / s.maxDuration);
            s.radius = s.maxRadius * Math.sin(progress * Math.PI);

            for (const e of enemies) {
                if (e.dead || s.hit.has(e.id)) continue;
                if (dist(s, e) < s.radius + e.radius) {
                    applySpellHit(s, e);
                    s.hit.add(e.id);
                }
            }

            if (Math.random() < 0.6) {
                const a = rng(0, Math.PI * 2);
                spawnParticle(s.x, s.y, Math.cos(a) * rng(40, 160), Math.sin(a) * rng(40, 160), '#74b9ff', 0.35, rng(2, 5));
            }

            if (s.duration <= 0) spells.splice(i, 1);
        }
    }
}

// ─── Fisika Ledakan Mantra (Serpihan, Pecahan Bom & Area) ───
function explodeSpell(s) {
    SoundSystem.playExplosion((s.aoe || 0) >= 85);
    spawnBurst(s.x, s.y, s.color, 14, 130, s.radius * 0.7, 0.45);
    spawnBurst(s.x, s.y, s.glow, 8, 90, s.radius * 0.5, 0.3);
    doShake(3.5, 0.14);

    // Pecahan serpihan batu tajam untuk mantra Tanah
    if (s.shatter) {
        const shardCount = s.shatterCount || 4;
        for (let k = 0; k < shardCount; k++) {
            const a = rng(0, Math.PI * 2);
            spells.push({
                kind: 'projectile', spellKey: s.spellKey, child: true, alt: s.alt, mult: s.mult,
                x: s.x, y: s.y,
                angle: a,
                speed: rng(260, 420),
                damage: Math.max(10, Math.round(s.damage * 0.35)),
                radius: 6,
                hitRadius: 18,
                visual: 'stone_shard',
                color: s.color || '#b7791f',
                glow: s.glow || '#d69e2e',
                pierce: false,
                stun: 0.6,
                life: 0.45,
                hit: new Set(),
                trail: [],
                animTime: 0,
                bounces: 0,
            });
        }
        spawnBurst(s.x, s.y, s.color || '#b7791f', 12, 110, 4, 0.35, 'square');
        doShake(3.5, 0.12);
    }

    // Pecahan bom api kecil (Cluster Bomb)
    if (s.isCluster) {
        for (let i = 0; i < (s.clusterCount || 4); i++) {
            const a = s.angle + (i - 1.5) * 0.8;
            spells.push({
                kind: 'projectile', spellKey: s.spellKey, child: true, alt: s.alt, mult: s.mult,
                x: s.x, y: s.y,
                angle: a,
                speed: 310,
                damage: s.damage * 0.45,
                radius: 9,
                hitRadius: 20,
                visual: 'flame_burst',
                color: s.color, glow: s.glow,
                pierce: false,
                life: 0.8,
                hit: new Set(),
                trail: [],
            });
        }
    }

    if (s.aoe > 0) {
        for (const e of enemies) {
            if (e.dead) continue;
            if (dist(s, e) < s.aoe + e.radius) {
                applySpellHit(s, e);
            }
        }
        spells.push({
            kind: 'area', x: s.x, y: s.y,
            damage: 0, radius: 0, maxRadius: s.aoe,
            color: s.color, glow: s.glow, visual: 'explosion_ring',
            duration: 0.35, maxDuration: 0.35,
            chain: 0, burn: false, slow: 0, stun: 0, knockback: 0, aoe: 0,
            hit: new Set(), name: 'explosion', animTime: 0
        });
    }

    if (s.chain > 0) {
        doChainLightning(s.x, s.y, 130, s.chainCount, s.damage * 0.55, s.glow, new Set([...s.hit]), s.spellKey);
    }
}

function doChainLightning(x, y, range, chains, damage, color, alreadyHit, spellKey = null, chainChild = true) {
    if (chains <= 0) return;
    let nearest = null, nd = Infinity;
    for (const e of enemies) {
        if (e.dead || alreadyHit.has(e.id)) continue;
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < range && d < nd) { nd = d; nearest = e; }
    }
    if (!nearest) return;
    alreadyHit.add(nearest.id);

    SoundSystem.playLightning();
    lightningFlashes.push({ x1: x, y1: y, x2: nearest.x, y2: nearest.y, color, life: 0.16, maxLife: 0.16 });
    hitEnemy(nearest, damage, color, { spellKey, child: chainChild });
    doChainLightning(nearest.x, nearest.y, range * 0.9, chains - 1, damage * 0.85, color, alreadyHit, spellKey, chainChild);
}

function applySpellHit(s, e) {
    const dmg = s.damage + rng(-s.damage * 0.1, s.damage * 0.1);
    hitEnemy(e, dmg, s.color, s);
    if (s.knockback > 0) {
        const a = Math.atan2(e.y - (s.y || player.y), e.x - (s.x || player.x));
        e.vx += Math.cos(a) * s.knockback;
        e.vy += Math.sin(a) * s.knockback;
        const shove = s.knockback * 0.045;
        wallSlide(e, e.x + Math.cos(a) * shove, e.y + Math.sin(a) * shove, e.radius);
    }
    if (s.burn) e.burnTimer = Math.max(e.burnTimer, 3.5);
    if (s.slow > 0) {
        e.slowTimer = Math.max(e.slowTimer, 2.5);
        e.slowFactor = Math.min(e.slowFactor || 1, 1 - s.slow * (e.isBoss ? 0.4 : 1));
    }
    if (s.stun > 0) applyStun(e, s.stun);
}

