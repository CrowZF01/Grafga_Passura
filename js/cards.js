// ============================================================
//  PASSURA 3D — js/cards.js
//  Sistem kartu. Naik level memberi kartu yang MENGUBAH CARA MAIN:
//    Sisipan  : menempel ke satu racikan (2 slot per racikan)
//    Aturan   : mengubah aturan meracik elemen
//    Reaksi   : kombo dua elemen pada musuh
//    Sifat    : kekuatan khusus satu elemen (6 per elemen)
//    Gerak    : lompat dan dash menjadi serangan
//    Evolusi  : racikan mahir + ukiran pasangannya
//  Kartu angka (Ukiran) kini terutama datang dari altar.
//
//  Teks untuk pemain memakai bahasa Inggris yang pendek: satu kartu,
//  satu kalimat, satu angka.
// ============================================================

const RARITY = {
    biasa:   { name: 'Common',     mult: 1.0, w: 100, color: '#b9ab91' },
    apik:    { name: 'Uncommon',   mult: 1.3, w: 44,  color: '#7fb069' },
    langka:  { name: 'Rare',       mult: 1.7, w: 18,  color: '#4aa3d8' },
    epik:    { name: 'Epic',       mult: 2.3, w: 6,   color: '#b26bd6' },
    legenda: { name: 'Legendary', mult: 3.2, w: 1.6, color: '#f6b52e' },
};
const RARITY_KEYS = Object.keys(RARITY);

const WARNA = {
    merah:  { name: 'Red',    color: '#c0352b', set: ['+15% damage', 'Crits burn enemies'] },
    putih:  { name: 'White',  color: '#f3e9d2', set: ['+30 max HP', 'Revive once'] },
    kuning: { name: 'Yellow', color: '#eeb02f', set: ['+20 luck', 'Choose from 4 cards'] },
    hitam:  { name: 'Black',  color: '#5b5048', set: ['-10% cooldowns', 'Enemies explode on death'] },
};
const SET_STEPS = [3, 6];

const pct = v => `${Math.round(v * 100)}%`;
const n1 = v => (Math.round(v * 10) / 10).toString();

// ─── Kartu stat ──────────────────────────────────────────────
const UKIRAN = {
    barre:     { name: 'Power', warna: 'merah', stat: 'Damage', base: 0.13, fmt: v => '+' + pct(v), desc: 'More spell damage.' },
    londong:   { name: 'Precision', warna: 'merah', stat: 'Crit chance', base: 0.06, fmt: v => '+' + pct(v), desc: 'Crit more often.' },
    sussuk:    { name: 'Echo', warna: 'merah', stat: 'Repeat chance', base: 0.07, fmt: v => pct(v), desc: 'Spells can repeat for free.' },
    tedong:    { name: 'Vitality', warna: 'putih', stat: 'Max HP', base: 20, fmt: v => '+' + Math.round(v), desc: 'More health.' },
    salabi:    { name: 'Armor', warna: 'putih', stat: 'Damage taken', base: 0.05, fmt: v => '-' + pct(v), desc: 'Take less damage.' },
    tutu:      { name: 'Shield', warna: 'putih', stat: 'Shield', base: 12, fmt: v => Math.round(v).toString(), desc: 'Refills after 6 seconds without a hit.' },
    lolo:      { name: 'Recovery', warna: 'putih', stat: 'HP per second', base: 0.5, fmt: v => '+' + n1(v), desc: 'Heal over time.' },
    ulu:       { name: 'Wisdom', warna: 'kuning', stat: 'XP', base: 0.09, fmt: v => '+' + pct(v), desc: 'Level up faster.' },
    limbongan: { name: 'Mana Spring', warna: 'kuning', stat: 'Mana per second', base: 1.8, fmt: v => '+' + n1(v), desc: 'More mana, faster refill.' },
    doti:      { name: 'Luck', warna: 'kuning', stat: 'Luck', base: 10, fmt: v => '+' + Math.round(v), desc: 'Find rarer cards and relics.' },
    lamban:    { name: 'Swiftness', warna: 'kuning', stat: 'Move speed', base: 0.055, fmt: v => '+' + pct(v), desc: 'Run faster.' },
    mokki:     { name: 'Haste', warna: 'hitam', stat: 'Cooldowns', base: 0.055, fmt: v => '-' + pct(v), desc: 'Cast more often.' },
    tangke:    { name: 'Reach', warna: 'hitam', stat: 'Area', base: 0.09, fmt: v => '+' + pct(v), desc: 'Bigger explosions and pools.' },
    dadu:      { name: 'Brutality', warna: 'hitam', stat: 'Crit damage', base: 0.2, fmt: v => '+' + pct(v), desc: 'Crits hit harder.' },
};
for (const k in UKIRAN) UKIRAN[k].id = k;
const MAX_UKIRAN_LV = 8;

// ─── Sisipan: ditempel ke satu racikan ───────────────────────
// base = kekuatan pada kartu Biasa (bagian dari damage racikan)
const PROJ_MODES = new Set(['fireball', 'arc_bolt', 'cluster_bomb', 'boulder', 'avalanche']);
const POOL_NAME = { '1': 'lava', '2': 'water', '3': 'mud', '4': 'electric' };
const pullRange = v => 130 + 130 * v; // px game
const SISIPAN = {
    balik:  { name: 'Backfire', base: 0.5, stat: 'Damage', fmt: pct, desc: r => `${r} also fires behind you.` },
    susul:  { name: 'Repeat', base: 0.45, stat: 'Damage', fmt: pct, desc: r => `${r} fires again after half a second.` },
    pecah:  { name: 'Shatter', base: 0.35, stat: 'Shard damage', fmt: pct, desc: r => `${r} kills burst into 5 shards.` },
    titip:  { name: 'Follow-up', base: 0.45, stat: 'Damage', fmt: pct, desc: (r, c) => `${r} hits also cast ${RECIPES[c].name}.` },
    pantul: { name: 'Ricochet', base: 2, stat: 'Bounces', fmt: v => '+' + v, desc: r => `${r} bounces to more enemies.`, ok: k => PROJ_MODES.has(RECIPES[k].mode) },
    genang: { name: 'Residue', base: 0.45, stat: 'Pool damage', fmt: pct, desc: (r, c, k) => `${r} hits leave a ${POOL_NAME[k[k.length - 1]]} pool.` },
    pusar:  { name: 'Vortex', base: 0.5, stat: 'Pull range', fmt: v => `${Math.round(pullRange(v) / 32)} m`, desc: r => `${r} hits pull enemies together.` },
};
const MAX_SISIP = 2;
// Mantra yang aman dilepas dari tubuh musuh
const CARRY = ['1', '2', '3', '4', '11', '12', '14', '22', '23', '24', '33', '34', '122', '334'];

// ─── Aturan racik ────────────────────────────────────────────
const ATURAN = {
    sisa:   { name: 'Leftovers', desc: 'Keep your last element after casting.' },
    irama:  { name: 'Mix It Up', desc: 'Cast 3 different spells in a row. The next one is free with no cooldown.' },
    cepat:  { name: 'Quick Hands', desc: 'Cast within 1 second of your first element for +40% damage.' },
    murni:  { name: 'Purist', desc: 'Spells made of one element deal +50% damage.' },
    campur: { name: 'Trinity', desc: 'Spells made of 3 different elements cast twice.', need: 3 },
    bumbu:  { name: 'Fourth Slot', desc: 'You can add a 4th element for +40% damage.' },
    lempar: { name: 'Throwaway', desc: 'Right click throws the element instead of deleting it. Costs no mana.' },
};

// ─── Reaksi duo ──────────────────────────────────────────────
const REAKSI = {
    uap:    { name: 'Steam Burst', el: '12', desc: 'Fire makes wet enemies explode.' },
    hantar: { name: 'Conductor', el: '24', desc: 'Lightning spreads to all wet enemies nearby.' },
    lahar:  { name: 'Meltdown', el: '13', desc: 'Burning enemies leave lava when they die.' },
    lumpur: { name: 'Sinkhole', el: '23', desc: 'Earth traps wet enemies in mud.' },
    bara:   { name: 'Overheat', el: '14', desc: 'Lightning makes burning enemies explode.' },
    magnet: { name: 'Grounded', el: '34', desc: 'Lightning hits stunned enemies twice as hard.' },
};
const GERAK = {
    jejak:    { name: 'Dash Trail', desc: 'Dashing leaves a trail of your last element.' },
    pijak:    { name: 'Slam', desc: 'Landing from a jump casts your last spell around you.' },
    melayang: { name: 'Airborne', desc: 'Deal more damage while in the air.' },
    bayang:   { name: 'Decoy', desc: 'Dashing leaves a clone that copies your next spell.' },
};
const MAX_LV_AKTIF = 3;
const aktifMult = lv => [0, 1, 1.5, 2.1][lv] || 0;

// ─── Sifat elemen: tiap elemen punya gaya sendiri ────────────
// base = nilai level 1, naik ke 1,5x dan 2,1x
const SIFAT = {
    // Api: membakar dan menyebar
    menyebar: { el: '1', name: 'Wildfire', base: 1, stat: 'Enemies lit', fmt: (v, lv) => `${lv * 2}`, desc: 'Burning enemies set others on fire when they die.' },
    panas:    { el: '1', name: 'Hotter Flames', base: 0.8, stat: 'Burn damage', desc: 'Burning hurts more.' },
    bakar:    { el: '1', name: 'Fuel the Fire', base: 0.2, stat: 'Damage', desc: 'Fire spells hit burning enemies harder.' },
    abu:      { el: '1', name: 'Cremation', base: 0.1, stat: 'Below', fmt: v => `${pct(v)} HP`, desc: 'Burning enemies die at low health. Not bosses.' },
    hangat:   { el: '1', name: 'Warm Blood', base: 1, stat: 'Heal', fmt: v => `${n1(v)} HP`, desc: 'Heal when a burning enemy dies.' },
    ledak:    { el: '1', name: 'Backdraft', base: 0.5, stat: 'Second cast', fmt: pct, desc: 'Every 5th Fire spell casts twice.' },
    // Air: membasahi, mendorong, melindungi
    basah:    { el: '2', name: 'Soaked', base: 0.12, stat: 'Damage', desc: 'Wet enemies take more damage from everything.' },
    arus:     { el: '2', name: 'Riptide', base: 0.5, stat: 'Knockback', desc: 'Water pushes enemies further.' },
    beku:     { el: '2', name: 'Deep Freeze', base: 0.12, stat: 'Freeze chance', fmt: pct, desc: 'Water spells can freeze wet enemies.' },
    sumber:   { el: '2', name: 'Clear Spring', base: 0.18, stat: 'Mana cost', fmt: v => `-${pct(v)}`, desc: 'Water spells cost less mana.' },
    perisai:  { el: '2', name: 'Bubble', base: 5, stat: 'Shield', fmt: v => `+${Math.round(v)}`, desc: 'Water spells give you a shield.' },
    pasang:   { el: '2', name: 'High Tide', base: 0.2, stat: 'Area', desc: 'Water spells cover more ground.' },
    // Tanah: menahan dan meremukkan
    keras:    { el: '3', name: 'Stone Skin', base: 0.15, stat: 'Damage taken', fmt: v => `-${pct(v)}`, desc: 'Take less damage for 4 seconds after an Earth spell.' },
    remuk:    { el: '3', name: 'Crush', base: 0.3, stat: 'Damage', desc: 'Earth spells hit stunned enemies harder.' },
    getar:    { el: '3', name: 'Aftershock', base: 0.35, stat: 'Splash damage', fmt: pct, desc: 'Earth hits also hurt everyone nearby.' },
    lama:     { el: '3', name: 'Heavy Stun', base: 0.35, stat: 'Stun time', desc: 'Stuns last longer.' },
    emas:     { el: '3', name: 'Gold Vein', base: 2, stat: 'Gold per kill', fmt: v => `+${Math.round(v)}`, desc: 'Earth kills drop extra gold.' },
    runcing:  { el: '3', name: 'Sharp Stones', base: 4, stat: 'Shards', fmt: v => `${Math.round(v)}`, desc: 'Stunned enemies burst into shards when they die.' },
    // Petir: cepat dan kritis
    tegang:   { el: '4', name: 'Overcharge', base: 0.8, stat: 'Damage', desc: 'Every 4th Lightning spell hits harder.' },
    statis:   { el: '4', name: 'Static', base: 0.12, stat: 'Crit chance', desc: 'Lightning spells crit more often.' },
    kilat:    { el: '4', name: 'Quick Current', base: 0.12, stat: 'Cooldown', fmt: v => `-${pct(v)}`, desc: 'Lightning spells are ready sooner.' },
    rantai:   { el: '4', name: 'Long Arc', base: 1, stat: 'Extra jumps', fmt: (v, lv) => `+${lv}`, desc: 'Lightning jumps to more enemies.' },
    lumpuh:   { el: '4', name: 'Paralyze', base: 0.1, stat: 'Stun chance', fmt: pct, desc: 'Lightning spells can stun.' },
    guntur:   { el: '4', name: 'Thunderclap', base: 0.6, stat: 'Bolt damage', fmt: pct, desc: 'Lightning crits call down a bolt.' },
};
const sifatText = (id, lv) => { const v = SIFAT[id].base * aktifMult(lv); return SIFAT[id].fmt ? SIFAT[id].fmt(v, lv) : `+${pct(v)}`; };

// ─── Kemahiran & evolusi ─────────────────────────────────────
// Racikan naik level sendiri bila sering dipakai.
const MAHIR = [7, 20, 38, 62, 95, 140, 200];
const EVO_SPELL_LV = 4;
const EVOLUSI = {
    '1':   { name: 'Triple Fireball', need: 'barre', multi: 3, spread: 0.2, dmg: 0.75, desc: 'Fires 3 fireballs.' },
    '2':   { name: 'Twin Blades', need: 'limbongan', multi: 2, spread: 0.6, dmg: 0.85, desc: 'Throws 2 blades.' },
    '3':   { name: 'Spike Fan', need: 'salabi', multi: 3, spread: 0.42, dmg: 0.8, desc: 'Raises 3 rows of spikes.' },
    '4':   { name: 'Double Bolt', need: 'doti', multi: 2, delay: 0.12, dmg: 0.85, desc: 'Strikes twice.' },
    '11':  { name: 'Carpet Bomb', need: 'tangke', multi: 3, spread: 0.3, desc: 'Throws 3 bombs.' },
    '12':  { name: 'Healing Fog', need: 'lolo', heal: 6, dmg: 1.8, desc: '+80% damage and heals 6 HP per cast.' },
    '13':  { name: 'Twin Golems', need: 'ulu', multi: 2, spread: 0.9, desc: 'Summons 2 golems.' },
    '14':  { name: 'Twin Orbs', need: 'londong', multi: 2, spread: 0.55, desc: 'Fires 2 orbs.' },
    '22':  { name: 'Triple Wave', need: 'tedong', multi: 3, spread: 1.0, dmg: 0.85, desc: 'Sends waves in 3 directions.' },
    '23':  { name: 'Twin Swamps', need: 'tangke', multi: 2, scatter: 190, desc: 'Opens 2 swamps.' },
    '24':  { name: 'Twin Tornadoes', need: 'limbongan', multi: 2, spread: 0.5, desc: 'Sends out 2 tornadoes.' },
    '33':  { name: 'Landslide', need: 'tutu', multi: 3, spread: 0.4, dmg: 0.85, desc: 'Rolls 3 boulders.' },
    '34':  { name: 'Twin Totems', need: 'lamban', multi: 2, scatter: 170, desc: 'Places 2 totems.' },
    '44':  { name: 'Thunder Step', need: 'mokki', dmg: 2, desc: 'The dash deals double damage.' },
    '111': { name: 'Twin Suns', need: 'londong', multi: 2, scatter: 130, desc: 'Calls 2 beams.' },
    '112': { name: 'Twin Fire Tornadoes', need: 'sussuk', multi: 2, spread: 0.8, desc: 'Sends out 2 fire tornadoes.' },
    '113': { name: 'Meteor Shower', need: 'dadu', multi: 3, delay: 0.22, scatter: 140, dmg: 0.8, desc: 'Drops 3 meteors.' },
    '114': { name: 'Triple Laser', need: 'barre', multi: 3, spread: 0.2, dmg: 0.8, desc: 'Fires 3 lasers.' },
    '122': { name: 'Great Geysers', need: 'lamban', multi: 2, scatter: 210, desc: 'Opens 16 geysers.' },
    '123': { name: 'Second Wave', need: 'doti', multi: 2, delay: 0.4, desc: 'Sweeps twice.' },
    '124': { name: 'Hurricane', need: 'mokki', dmg: 2, desc: 'The typhoon deals double damage.' },
    '133': { name: 'Twin Volcanoes', need: 'salabi', multi: 2, scatter: 200, desc: 'Raises 2 volcanoes.' },
    '134': { name: 'Double Hammer', need: 'dadu', multi: 2, delay: 0.55, desc: 'The hammer falls twice.' },
    '144': { name: 'Needle Storm', need: 'londong', multi: 2, delay: 0.25, desc: 'Fires 20 needles.' },
    '222': { name: 'Deep Winter', need: 'tedong', dmg: 2, desc: 'Ice deals double damage.' },
    '223': { name: 'Two Krakens', need: 'lolo', multi: 2, scatter: 240, desc: 'Calls 2 krakens.' },
    '224': { name: 'Twin Storms', need: 'ulu', multi: 2, scatter: 170, desc: 'Calls 2 clouds.' },
    '233': { name: 'Long Slide', need: 'tutu', multi: 2, delay: 0.6, desc: 'Rolls 18 boulders.' },
    '234': { name: 'Elder Grove', need: 'sussuk', heal: 10, dmg: 1.8, desc: '+80% damage and heals 10 HP per cast.' },
    '244': { name: 'Storm Ring', need: 'mokki', dmg: 2, desc: 'The orbs deal double damage.' },
    '333': { name: 'World Crack', need: 'salabi', dmg: 1.9, desc: 'Earthquakes deal 90% more damage.' },
    '334': { name: 'Double Crush', need: 'tedong', multi: 2, delay: 0.75, desc: 'The hands clap twice.' },
    '344': { name: 'Twin Voids', need: 'lamban', multi: 2, scatter: 240, desc: 'Opens 2 black holes.' },
    '444': { name: 'Raging Storm', need: 'dadu', dmg: 1.9, desc: 'Lightning deals 90% more damage.' },
};

const PAMALI = {
    darah:  { name: 'Glass Cannon', good: '+45% damage', bad: '-25% max HP', mods: { dmg: 0.45, hp: -0.25 } },
    rakus:  { name: 'Greed', good: '+80% gold, +25% XP', bad: 'Enemies have +20% HP', mods: { gold: 0.8, xp: 0.25, enemyHp: 0.20 } },
    angin:  { name: 'Lightweight', good: '+20% speed, +1 jump', bad: 'Take 20% more damage', mods: { speed: 0.20, jump: 1, armor: -0.20 } },
    gelap:  { name: 'Overdrive', good: '-25% cooldowns', bad: '-30% mana regen', mods: { cd: -0.25, regen: -0.30 } },
    judi:   { name: 'Gambler', good: '+50 luck', bad: '-10% crit chance', mods: { luck: 50, crit: -0.10 } },
};

const RELIK = {
    tanduk:   { name: 'Buffalo Horn', r: 'langka', desc: 'Dashing into enemies deals 45 damage.' },
    bulu:     { name: 'Rooster Feather', r: 'langka', desc: '+1 air jump.' },
    magnet:   { name: 'Magnet Stone', r: 'biasa', desc: 'Pick up XP from further away.' },
    sarung:   { name: 'Woven Sarong', r: 'biasa', desc: 'Take 6% less damage.' },
    kopi:     { name: 'Toraja Coffee', r: 'biasa', desc: '+6% speed, +1.2 mana per second.' },
    lonceng:  { name: 'Fog Bell', r: 'langka', desc: 'Slows and soaks nearby enemies every 7 seconds.' },
    gong:     { name: 'War Gong', r: 'langka', desc: 'Landing from a jump damages nearby enemies.' },
    jimat:    { name: 'Ember Charm', r: 'langka', desc: 'Fire spreads to 2 nearby enemies.' },
    kendi:    { name: 'Clay Jug', r: 'biasa', desc: 'Heal 12 HP every 30 kills.' },
    parang:   { name: 'Old Machete', r: 'langka', desc: '+25% damage to elites and bosses.' },
    jampasir: { name: 'Hourglass', r: 'epik', desc: '-6% cooldowns.' },
    tombak:   { name: 'Spear Tip', r: 'epik', desc: 'Projectiles pierce 1 more enemy.' },
    kawat:    { name: 'Copper Wire', r: 'epik', desc: 'Projectiles chain to 1 more enemy.' },
    kandaure: { name: 'Bead Necklace', r: 'legenda', desc: '+10 luck. 12% chance to cast for free.' },
};

// ─── Undian kelangkaan (dipengaruhi hoki + jaminan) ──────────
let pity = 0;
function rollRarity(minIdx = 0) {
    const L = Math.max(-60, player.luck);
    const list = RARITY_KEYS.map((k, i) => ({ k, i, w: RARITY[k].w * (i ? 1 + (L / 100) * i * 1.1 : 1 / (1 + L / 140)) * (i >= 3 ? 1 + pity * 0.3 : 1) }))
        .filter(o => o.i >= minIdx);
    return weighted(list).k;
}

// ─── Penyusun kartu ──────────────────────────────────────────
const cardState = {};
function resetCards() {
    Object.assign(cardState, { mode: 'level', agung: false, cards: [], paid: 0, reroll: 3, banish: 2, banished: new Set(), baru: null, bonus: false });
    pity = 0; pendingLevelUps = 0;
}
function canCraft(k) { return k.split('').every(isElementUnlocked); }
const sisipVal = (id, r) => id === 'pantul' ? 1 + RARITY_KEYS.indexOf(r) + (r === 'biasa' ? 1 : 0) : Math.min(0.9, SISIPAN[id].base * Math.pow(RARITY[r].mult, 0.75));

function mkUkiran(id, minIdx = 0, boost = 1) {
    const r = rollRarity(minIdx), u = UKIRAN[id], cur = player.ukiran[id], v = u.base * RARITY[r].mult * boost;
    const evo = Object.keys(EVOLUSI).find(k => EVOLUSI[k].need === id && player.spellMods[k] && player.spellMods[k].lv >= 2 && !player.spellMods[k].evo);
    return { type: 'ukiran', id, r, warna: u.warna, title: u.name, kind: `${WARNA[u.warna].name} stat${cur ? `, level ${cur.lv + 1}` : ''}`,
        desc: u.desc + (evo && !cur ? ` Evolves ${RECIPES[evo].name}.` : ''), stat: u.stat, from: cur ? u.fmt(ukVal(id)) : null, to: u.fmt(ukVal(id) + v), motif: id, value: v };
}
function mkSisipan(k, id) {
    const r = rollRarity(), own = (player.sisip[k] || []).find(s => s.id === id), S = SISIPAN[id];
    let v = sisipVal(id, r), carry = null;
    if (own) v = id === 'pantul' ? Math.min(6, own.v + 1) : Math.min(1, own.v + v * 0.6);
    if (id === 'titip') {
        const opts = CARRY.filter(c => c !== k && canCraft(c));
        if (!opts.length) return null;
        carry = own ? own.carry : pick(opts);
    }
    return { type: 'sisipan', id: k + ':' + id, sid: id, r, recipe: k, carry, value: v, title: S.name, kind: `${RECIPES[k].name} upgrade`, desc: S.desc(RECIPES[k].name, carry, k), stat: S.stat, from: own ? S.fmt(own.v) : null, to: S.fmt(v), icon: id };
}
// Baris angka untuk kartu gerak & combo
function aktifStat(id, lv) {
    if (id === 'melayang' || id === 'magnet') { const f = l => '+' + pct((id === 'magnet' ? 1 : 0.35) * aktifMult(l)); return { stat: 'Damage', from: lv ? f(lv) : null, to: f(lv + 1) }; }
    return lv ? { stat: 'Strength', from: null, to: `+${Math.round((aktifMult(lv + 1) / aktifMult(lv) - 1) * 100)}%` } : {};
}
function mkAktif(type, id) {
    const D = { gerak: GERAK, reaksi: REAKSI }[type][id], lv = player[type][id] || 0;
    return { type, id, r: lv ? 'epik' : 'langka', title: D.name, kind: `${type === 'gerak' ? 'Movement' : 'Combo'}${lv ? `, level ${lv + 1}` : ''}`, desc: D.desc, ...aktifStat(id, lv), icon: id, el: D.el };
}
function mkSifat(id) {
    const S = SIFAT[id], lv = player.sifat[id] || 0;
    return { type: 'sifat', id, r: ['langka', 'epik', 'legenda'][lv], el: S.el, title: S.name, kind: `${ELEMENTS[S.el].name}${lv ? `, level ${lv + 1}` : ''}`, desc: S.desc, stat: S.stat, from: lv ? sifatText(id, lv) : null, to: sifatText(id, lv + 1), icon: id };
}
function mkAturan(id) { return { type: 'aturan', id, r: 'legenda', title: ATURAN[id].name, kind: 'Crafting', desc: ATURAN[id].desc, icon: id }; }
function mkEvo(k) { const e = EVOLUSI[k]; return { type: 'evolusi', id: k, r: 'legenda', title: e.name, kind: `${RECIPES[k].name} evolution`, desc: e.desc, recipe: k, motif: e.need }; }
function mkPamali(id) { const p = PAMALI[id]; return { type: 'pamali', id, r: 'epik', title: p.name, kind: 'Curse', good: p.good, bad: p.bad, motif: 'dadu' }; }

function readyEvolutions() {
    return Object.keys(EVOLUSI).filter(k => { const m = player.spellMods[k]; return m && !m.evo && m.lv >= EVO_SPELL_LV && player.ukiran[EVOLUSI[k].need]; });
}

// Racikan favorit: yang paling sering dipakai belakangan ini
function favoriteRecipes() {
    const u = player.spellUse;
    return Object.keys(u).filter(canCraft).sort((a, b) => u[b] - u[a]);
}

function rollCards(agung) {
    const p = player, out = [], used = new Set(), ban = cardState.banished;
    const count = hasSet('kuning', 2) ? 4 : 3;
    const has = t => out.some(c => c.type === t);
    const add = c => { if (!c || used.has(c.type + c.id)) return false; out.push(c); used.add(c.type + c.id); return true; };
    const free = (t, id) => !used.has(t + id) && !ban.has(t + id);

    for (const k of readyEvolutions()) if (!out.length) add(mkEvo(k));

    // Elemen yang baru terbuka langsung memperkenalkan satu kartunya
    if (cardState.baru && !agung) add(mkSifat(pick(Object.keys(SIFAT).filter(id => SIFAT[id].el === cardState.baru))));

    // Hitung kartu yang sudah dimiliki tiap elemen; yang paling tertinggal diberi satu tempat pasti
    const own = { 1: 0, 2: 0, 3: 0, 4: 0 }, open = Object.keys(ELEMENTS).filter(isElementUnlocked);
    for (const id in p.sifat) own[SIFAT[id].el] += p.sifat[id];
    for (const k in p.sisip) for (const c of new Set(k)) own[c] += p.sisip[k].length / new Set(k).size;
    const low = Math.min(...open.map(k => own[k])), lag = pick(open.filter(k => own[k] <= low + 0.4));
    if (!agung && !cardState.baru) add(mkSifat(pick(Object.keys(SIFAT).filter(id => SIFAT[id].el === lag && (p.sifat[id] || 0) < MAX_LV_AKTIF && free('sifat', id))) || pick(Object.keys(SIFAT).filter(id => SIFAT[id].el === lag))));

    // Upgrade mantra: tiga mantra andalan ditambah tiga mantra lain supaya ada alasan mencoba kombinasi baru
    const top = favoriteRecipes().slice(0, 3), rest = Object.keys(RECIPES).filter(k => canCraft(k) && !top.includes(k)).sort(() => Math.random() - 0.5);
    const cand = [...top, ...rest.slice(0, 3)];
    let guard = 0;
    while (out.length < count && guard++ < 60) {
        const pool = [];
        // Aturan racik hanya di kartu agung
        if (agung) for (const id in ATURAN) if (!p.aturan[id] && free('aturan', id) && (!ATURAN[id].need || Object.values(p.unlockedElements).filter(Boolean).length >= ATURAN[id].need)) pool.push({ w: 10, f: () => mkAturan(id) });
        for (const id in REAKSI) {
            const lv = p.reaksi[id] || 0;
            if (lv < MAX_LV_AKTIF && free('reaksi', id) && canCraft(REAKSI[id].el)) pool.push({ w: (lv ? 1.6 : 4.5) * (agung ? 0.8 : 1), f: () => mkAktif('reaksi', id) });
        }
        for (const id in GERAK) {
            const lv = p.gerak[id] || 0;
            if (lv < MAX_LV_AKTIF && free('gerak', id)) pool.push({ w: (lv ? 1.6 : 2.6) * (agung ? 0.8 : 1), f: () => mkAktif('gerak', id) });
        }
        if (!agung) {
            // Setiap tawaran berisi elemen yang berbeda-beda
            const seen = new Set(out.filter(c => c.type === 'sifat').map(c => c.el));
            if (seen.size < 2) for (const id in SIFAT) {
                const S = SIFAT[id], lv = p.sifat[id] || 0;
                if (lv < MAX_LV_AKTIF && free('sifat', id) && isElementUnlocked(S.el) && !seen.has(S.el)) pool.push({ w: 1.5 * (lv ? 0.8 : 1), f: () => mkSifat(id) });
            }
            cand.forEach((k, i) => {
                const own = p.sisip[k] || [];
                for (const id in SISIPAN) {
                    const mine = own.some(s => s.id === id);
                    if (!mine && own.length >= MAX_SISIP) continue;
                    if (SISIPAN[id].ok && !SISIPAN[id].ok(k)) continue;
                    if (free('sisipan', `${k}:${id}`)) if (!out.some(c => c.type === 'sisipan' && c.recipe === k)) pool.push({ w: (i < top.length ? [2.4, 1.9, 1.5][i] : 1.2) * (mine ? 0.7 : 1), f: () => mkSisipan(k, id) });
                }
            });
            // Paling banyak satu kartu angka per penawaran
            if (!has('ukiran')) for (const id in UKIRAN) if (free('ukiran', id) && (!p.ukiran[id] || p.ukiran[id].lv < MAX_UKIRAN_LV)) pool.push({ w: 0.85, f: () => mkUkiran(id) });
        }
        if (p.level >= 6 && p.pamali.length < 3 && !has('pamali')) for (const id in PAMALI) if (!p.pamali.includes(id) && free('pamali', id)) pool.push({ w: agung ? 1.2 : 0.7, f: () => mkPamali(id) });
        if (!pool.length) { for (const id in UKIRAN) if (free('ukiran', id)) pool.push({ w: 1, f: () => mkUkiran(id, 2) }); if (!pool.length) break; }
        add(weighted(pool).f());
    }
    return out;
}

const isAgung = lv => lv % 5 === 0;
function openLevelCards() {
    cardState.mode = 'level';
    cardState.forLevel = player.level - pendingLevelUps + 1;
    cardState.agung = isAgung(cardState.forLevel) || cardState.bonus; // Bos tanpa elemen baru memberi kartu Crafting
    cardState.cards = rollCards(cardState.agung);
    enterCardScreen();
}
function openBlessing() {
    cardState.mode = 'berkah'; cardState.agung = false;
    // Altar condong menawarkan pasangan evolusi racikan yang sudah mahir
    const want = Object.keys(EVOLUSI).filter(k => player.spellMods[k] && player.spellMods[k].lv >= 2 && !player.spellMods[k].evo && !player.ukiran[EVOLUSI[k].need]).map(k => EVOLUSI[k].need);
    const ids = [...new Set([...(want.length ? [pick(want)] : []), ...Object.keys(UKIRAN).filter(k => !player.ukiran[k] || player.ukiran[k].lv < MAX_UKIRAN_LV).sort(() => Math.random() - 0.5)])].slice(0, 3);
    cardState.cards = ids.sort(() => Math.random() - 0.5).map(id => mkUkiran(id, 1, 1.35));
    enterCardScreen();
}
function enterCardScreen() {
    gameState = 'upgrade';
    releaseKeys();
    if (document.exitPointerLock) document.exitPointerLock();
    UI.showCards();
}

function applyCard(c) {
    const p = player;
    if (c.type === 'ukiran') { const u = p.ukiran[c.id] || (p.ukiran[c.id] = { lv: 0, val: 0 }); u.lv++; u.val += c.value; }
    else if (c.type === 'sisipan') {
        const l = p.sisip[c.recipe] || (p.sisip[c.recipe] = []), own = l.find(s => s.id === c.sid);
        if (own) own.v = c.value; else l.push({ id: c.sid, v: c.value, carry: c.carry, r: c.r });
    } else if (c.type === 'aturan') p.aturan[c.id] = true;
    else if (c.type === 'gerak' || c.type === 'reaksi' || c.type === 'sifat') p[c.type][c.id] = (p[c.type][c.id] || 0) + 1;
    else if (c.type === 'evolusi') p.spellMods[c.id].evo = true;
    else if (c.type === 'pamali') p.pamali.push(c.id);
}

function chooseCard(i) {
    const c = cardState.cards[i];
    if (!c || gameState !== 'upgrade') return;
    const before = Object.keys(WARNA).map(w => [w, setLevel(w)]);
    applyCard(c);
    recomputeStats();
    SoundSystem.playUpgradeSelect(RARITY_KEYS.indexOf(c.r) >= 3);
    if (cardState.mode === 'level') {
        cardState.baru = null; if (cardState.agung) cardState.bonus = false;
        pity = cardState.cards.some(k => ['sisipan', 'ukiran'].includes(k.type) && RARITY_KEYS.indexOf(k.r) >= 3) ? 0 : pity + 1;
        pendingLevelUps--;
    }
    spawnBurst(player.x, player.y, RARITY[c.r].color, 34, 210, 6, 0.7);
    for (const [w, n] of before) SET_STEPS.forEach((s, t) => {
        if (n < s && setLevel(w) >= s) UI.banner(`${WARNA[w].name} set`, WARNA[w].set[t], WARNA[w].color, 3);
    });
    if (c.type === 'evolusi') UI.banner(c.title, c.desc, RARITY.legenda.color, 3);
    closeOrNext();
}
function closeOrNext() {
    if (pendingLevelUps > 0) { openLevelCards(); return; }
    UI.hideCards();
    gameState = 'playing';
    releaseKeys();
    lockPointer();
    player.invincible = Math.max(player.invincible, 0.8);
}
// Jatah gratis dulu; setelah habis bisa dibeli dengan koin yang makin mahal
function rerollPrice() { return Math.round(45 * Math.pow(1.35, cardState.paid)); }
function canReroll() { return cardState.reroll > 0 || player.gold >= rerollPrice(); }
function rerollCards() {
    if (cardState.mode !== 'level' || !canReroll()) { SoundSystem.playError(); return; }
    if (cardState.reroll > 0) cardState.reroll--;
    else { player.gold -= rerollPrice(); cardState.paid++; }
    cardState.cards = rollCards(cardState.agung);
    SoundSystem.playUiClick();
    UI.showCards();
}
function banishCard(i) {
    const c = cardState.cards[i];
    if (cardState.mode !== 'level' || cardState.banish <= 0 || !c || c.type === 'evolusi') { SoundSystem.playError(); return; }
    cardState.banish--;
    cardState.banished.add(c.type + c.id);
    cardState.cards = rollCards(cardState.agung);
    SoundSystem.playElementRemove();
    UI.showCards();
}
function skipReward() { return 25 + wave.number * 4; }
function skipCards() {
    if (cardState.mode === 'level') { pendingLevelUps--; player.gold += skipReward(); healPlayer(12, false); }
    SoundSystem.playUiClick();
    closeOrNext();
}

// ─── Relik ───────────────────────────────────────────────────
function rollRelic(minIdx = 0) {
    let r = rollRarity(minIdx);
    if (r === 'apik') r = minIdx ? 'langka' : 'biasa';
    const pool = Object.keys(RELIK).filter(k => RELIK[k].r === r);
    return pick(pool.length ? pool : Object.keys(RELIK));
}
function giveRelic(id) {
    player.relics[id] = relic(id) + 1;
    recomputeStats();
    UI.relicGet(id);
}
function updateRelics(dt) {
    if (!relic('lonceng')) return;
    player.relicClock += dt;
    if (player.relicClock < 7) return;
    player.relicClock = 0;
    const r = 190 + relic('lonceng') * 40;
    ringFx(player.x, player.y, r, '#cfe8f5', 0.7);
    for (const e of enemies) if (!e.dead && dist(e, player) < r) { e.wet = 5; e.slowTimer = 2.6; e.slowFactor = Math.min(e.slowFactor, e.isBoss ? 0.65 : 0.35); }
}
