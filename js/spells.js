// ============================================================
//  PASSURA 3D — js/spells.js
//  34 resep mantra, aturan merapal, proyektil, dan genangan.
//  Mekanik dan gambar tiap mantra ada di js/magic.js.
//  Elemen: 1 = Api, 2 = Air, 3 = Tanah, 4 = Petir
// ============================================================

// ─── 34 resep ────────────────────────────────────────────────
// Cara kerja tiap mode ada di js/magic.js.
const R3 = (name, mode, damage, color, glow, desc, o = {}) => ({ name, mode, damage, color, glow, desc, visual: mode, ...o });
const RECIPES = {
    // Satu elemen: murah, bisa dirapal terus
    '1':   R3('Fireball', 'fireball', 28, '#ff4757', '#ffa502', 'Explodes and burns enemies', { speed: 420, radius: 13, hitRadius: 28, aoe: 52, burn: true, visual: 'fireball' }),
    '2':   R3('Tide Blade', 'crescent', 27, '#2f9bff', '#8fd3ff', 'Cuts through everything, then comes back'),
    '3':   R3('Earth Spikes', 'spikes', 45, '#b7791f', '#d69e2e', 'A row of spikes throws enemies into the air'),
    '4':   R3('Arc Bolt', 'arc_bolt', 48, '#a56bff', '#d9bcff', 'Hits at once and jumps to 4 more enemies'),

    // Dua elemen
    '11':  R3('Flame Burst', 'cluster_bomb', 70, '#ff3838', '#ff9f43', 'Bomb that splits into 5', { speed: 340, radius: 16, hitRadius: 36, aoe: 75, burn: true }),
    '12':  R3('Boiling Fog', 'fog', 14, '#ffe3cf', '#ff9a5a', 'Fog that soaks, burns and slows'),
    '13':  R3('Magma Golem', 'golem', 34, '#ff6a2d', '#ffb02e', 'Summons a golem that fights for you'),
    '14':  R3('Plasma Orb', 'plasma_orb', 22, '#ff793f', '#ffb27a', 'Slow orb that zaps everything near it, then explodes'),
    '22':  R3('Tidal Wave', 'wave', 74, '#0984e3', '#74b9ff', 'Huge wave that carries enemies away'),
    '23':  R3('Swamp Maw', 'swamp', 13, '#6d4c41', '#c49a6a', 'Swamp that sucks enemies in, then spikes them'),
    '24':  R3('Tornado', 'tornado', 68, '#6fb8ff', '#a9d4ff', 'Lifts every enemy it touches'),
    '33':  R3('Rolling Boulder', 'boulder', 90, '#795548', '#d7ccc8', 'Grows bigger and hits harder as it rolls'),
    '34':  R3('Magnet Totem', 'magnet', 19, '#a29bfe', '#fdcb6e', 'Pulls enemies in and shocks them'),
    '44':  R3('Lightning Dash', 'bolt_dash', 100, '#a29bfe', '#d9bcff', 'You become lightning and strike everything on the way'),

    // Tiga elemen
    '111': R3('Sunbeam', 'sunbeam', 21, '#fed330', '#ffb02e', 'Beam from the sky that follows your aim'),
    '112': R3('Fire Tornado', 'fire_tornado', 66, '#ff4757', '#ff9f43', 'Tornado of fire that pulls enemies in', { burn: true }),
    '113': R3('Meteor', 'meteor', 190, '#c0392b', '#ff793f', 'Falls from the sky, then keeps rolling'),
    '114': R3('Plasma Laser', 'laser', 180, '#ff3838', '#e056fd', 'Laser through everything, followed by explosions'),
    '122': R3('Geyser Field', 'geysers', 85, '#00a8ff', '#dfe6e9', '8 geysers launch enemies into the air'),
    '123': R3('Primal Wave', 'primal', 250, '#e17055', '#f0c069', 'Fire, water and stone sweep everything in front of you'),
    '124': R3('Typhoon', 'typhoon', 14, '#74b9ff', '#e056fd', 'A storm spins around you and moves with you'),
    '133': R3('Volcano', 'volcano', 22, '#b71540', '#ff793f', 'Raises a volcano that bombards enemies'),
    '134': R3('Sky Hammer', 'hammer', 250, '#f39c12', '#ffd84a', 'A giant hammer falls and stuns everyone'),
    '144': R3('Plasma Needles', 'needles', 62, '#ff4757', '#d07bff', '10 needles hunt down enemies'),
    '222': R3('Ice Age', 'ice_age', 120, '#8fd3ff', '#dff6ff', 'Freezes everyone around you, then shatters them'),
    '223': R3('Kraken', 'kraken', 20, '#2a76b8', '#74b9ff', 'Giant tentacles slam enemies'),
    '224': R3('Storm Cloud', 'storm_cloud', 19, '#5b7fe0', '#a9c4ff', 'Cloud that chases enemies with rain and lightning'),
    '233': R3('Avalanche', 'avalanche', 120, '#5d4037', '#8d6e63', 'A wall of boulders rolls forward', { speed: 330, visual: 'rock_avalanche' }),
    '234': R3('Ancient Grove', 'grove', 28, '#6fb84a', '#c8f09a', 'Roots hold enemies and heal you'),
    '244': R3('Storm Guard', 'guard', 24, '#6f8cff', '#e056fd', '5 orbs circle you and shoot lightning'),
    '333': R3('Earthquake', 'quake', 72, '#b7791f', '#d69e2e', '3 shockwaves, stronger with more enemies around'),
    '334': R3('Titan Hands', 'hands', 340, '#8d949b', '#feca57', 'Two stone hands crush everything between them'),
    '344': R3('Black Hole', 'singularity', 175, '#8e44ad', '#d9bcff', 'Swallows enemies, then collapses'),
    '444': R3('Wrath of Heaven', 'wrath', 150, '#6c5ce7', '#fd79a8', 'Lightning strikes every enemy you can see'),
};

// Waktu tunggu: satu elemen nyaris tanpa jeda, tiga elemen sekitar 4 detik
const COOLDOWN = { 1: 0.35, 2: 1.9, 3: 4 }, COOLDOWN_KHUSUS = { '13': 5, '44': 2.4, '124': 6, '133': 5.5, '223': 5, '224': 5.5, '234': 6, '244': 7, '222': 5, '444': 5, '344': 5 };

for (const k in RECIPES) {
    RECIPES[k].key = k;
    RECIPES[k].cooldown = COOLDOWN_KHUSUS[k] || COOLDOWN[k.length];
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
let castChild = false, castArea = 1;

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
    castChild = child; castArea = area;
    const loncat = (p.sisip[key] || []).find(q => q.id === 'pantul');

    const n0 = spells.length, p0 = puddles.length;
    if (type === 'area') castAreaBurst(spell, key); else executeSpell(spell, type, key);
    for (let i = n0; i < spells.length; i++) {
        const s = spells[i];
        if (s.scaled) continue;
        s.scaled = true; s.spellKey = key; s.mult = castMult; s.child = child;
        s.alt = Math.max(0.9, p.air + 0.9);
        if (s.damage) s.damage *= castMult;
        if (evo && evo.aoe && s.kind === 'projectile') s.aoe = Math.max(s.aoe || 0, evo.aoe);
        if (loncat && (s.kind === 'projectile' || s.kind === 'gelinding')) s.bounces = (s.bounces || 0) + Math.round(loncat.v);
        for (const f of ['aoe', 'maxRadius', 'pulseRadius', 'trapRadius', 'width']) if (s[f]) s[f] *= area;
        if (s.radius && s.kind !== 'projectile' && s.kind !== 'homing_shard' && s.kind !== 'helix') s.radius *= area;
        if (s.knockback) s.knockback *= 1 + sf('arus');
        if (p.bonusPierce && (s.kind === 'projectile' || s.kind === 'homing_shard')) { s.pierce = true; s.maxHits = (s.maxHits || 1) + p.bonusPierce; }
        const lompat = p.bonusChain + (key.includes('4') ? p.sifat.rantai || 0 : 0);
        if (lompat && s.kind === 'projectile') { if (!s.isTether) s.chain = (s.chain || 0) + lompat; s.chainCount = (s.chainCount || 0) + lompat; }
    }
    for (let i = p0; i < puddles.length; i++) { puddles[i].damage *= castMult; puddles[i].radius *= area; }
    castMult = 1; castChild = false; castArea = 1;
    mouse.x = mx; mouse.y = my;
}

// Dinding bagi mantra: batu yang lebih rendah dari ketinggian terbangnya dilewati
function blocked(s, x, y) {
    const f = feet; feet = groundH(x, y) + Math.max(0.5, s.alt || 0.9);
    const w = isWall(x, y); feet = f;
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
const SELF_CENTERED_MODES = new Set(['ice_age', 'typhoon', 'guard', 'quake', 'wrath', 'golem']);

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

// ─── Eksekusi: siapkan konteks, lalu serahkan ke magic.js ────
function executeSpell(spell, castType, spellKey) {
    if (castType === 'right' && !SELF_CENTERED_MODES.has(spell.mode)) { castAreaBurst(spell, spellKey); return; }
    const a = Math.atan2(mouse.y - player.y, mouse.x - player.x), w = player.bodyRadius + 16;
    doShake(1.5 + spellKey.length, 0.1);
    CASTS[spell.mode]({ sp: spell, key: spellKey, a, x: player.x + Math.cos(a) * w, y: player.y + Math.sin(a) * w, tx: mouse.x, ty: mouse.y, dmg: spell.damage * castMult, area: castArea, child: castChild });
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
        const K = MAGIC[s.kind];
        if (K) { if (K.update(s, dt) === false) { const n = spells.indexOf(s); if (n >= 0) spells.splice(n, 1); } continue; }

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

        // ── 7. Sinar Laser Kematian (Death Ray) ──
        } else if (s.kind === 'death_ray') {
            s.duration -= dt;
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
        (e.fly ? flyMove : footSlide)(e, e.x + Math.cos(a) * shove, e.y + Math.sin(a) * shove);
    }
    if (s.burn) e.burnTimer = Math.max(e.burnTimer, 3.5);
    if (s.slow > 0) {
        e.slowTimer = Math.max(e.slowTimer, 2.5);
        e.slowFactor = Math.min(e.slowFactor || 1, 1 - s.slow * (e.isBoss ? 0.4 : 1));
    }
    if (s.stun > 0) applyStun(e, s.stun);
}

