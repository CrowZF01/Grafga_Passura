// ============================================================
//  PASSURA 3D — js/heroes.js
//  Empat penyihir: elemen awal, status, dan satu kemampuan (F).
//  Tiga di antaranya terbuka dengan mengalahkan bos.
// ============================================================

const HEROES = {
    ember:  { name: 'Ember',  el: '1', hp: 120, speed: 1,    note: 'Balanced.', skill: 'Firestorm', cd: 22, desc: 'Set every nearby enemy on fire.',
        look: { main: '#c23525', dark: '#7d1712', sash: '#1f6b45', cape: '#a92a20' } },
    marina: { name: 'Marina', el: '2', hp: 110, speed: 1.04, note: 'A little faster.', skill: 'Tidal Guard', cd: 22, desc: 'Push enemies away and gain a 40 HP shield.', boss: 'boss_water',
        look: { main: '#2a76b8', dark: '#143f70', sash: '#e8a92c', cape: '#1f5c96' } },
    terra:  { name: 'Terra',  el: '3', hp: 150, speed: 0.92, note: 'Tough but slow.', skill: 'Earthbind', cd: 26, desc: 'Stun nearby enemies and take half damage for 4 seconds.', boss: 'boss_earth',
        look: { main: '#7a5a34', dark: '#46311b', sash: '#a92a20', cape: '#5f6b32' } },
    volt:   { name: 'Volt',   el: '4', hp: 95,  speed: 1.12, note: 'Fast but fragile.', skill: 'Blink', cd: 13, desc: 'Teleport forward and strike where you land.', boss: 'boss_lightning',
        look: { main: '#6a42b8', dark: '#352063', sash: '#f0b02c', cape: '#4a2c8c' } },
};
for (const k in HEROES) HEROES[k].id = k;

// ─── Kemajuan yang tersimpan antar permainan ─────────────────
const progress = { bos: {}, menang: {} };
try { Object.assign(progress, JSON.parse(localStorage.getItem('passura3d_prog') || '{}')); } catch (_) {}
function saveProgress() { try { localStorage.setItem('passura3d_prog', JSON.stringify(progress)); } catch (_) {} }
const heroOpen = id => !HEROES[id].boss || !!progress.bos[HEROES[id].boss];
const HERO = () => HEROES[HEROES[settings.hero] && heroOpen(settings.hero) ? settings.hero : 'ember'];

let newHeroes = []; // Yang terbuka di permainan ini, untuk layar akhir
function bossDefeated(type) {
    if (progress.bos[type]) return;
    progress.bos[type] = true; saveProgress();
    for (const h of Object.values(HEROES)) if (h.boss === type) { newHeroes.push(h); UI.heroGet(h); }
}
function heroWon() {
    const w = progress.menang[player.hero] || (progress.menang[player.hero] = {});
    w[settings.diff] = true; saveProgress();
}

// ─── Bos memberi elemennya, atau elemen lain bila sudah dimiliki ─
function bossGift(type) {
    const b = ENEMY_TYPES[type].bossElement;
    return !b ? null : !isElementUnlocked(b) ? b : Object.keys(ELEMENTS).find(k => !isElementUnlocked(k)) || null;
}
// Kapan tiap elemen terbuka, untuk label di HUD
function unlockTimes(first) {
    const out = {}, own = new Set([first]);
    for (const e of SCHEDULE) if (e.boss && ENEMY_TYPES[e.boss].bossElement) {
        const b = ENEMY_TYPES[e.boss].bossElement, k = !own.has(b) ? b : Object.keys(ELEMENTS).find(q => !own.has(q));
        if (k) { own.add(k); out[k] = mmss(e.t); }
    }
    return out;
}

// ─── Kemampuan ───────────────────────────────────────────────
const SKILLS = {
    ember(p, lv) {
        const r = 300;
        ringFx(p.x, p.y, r, '#ff7a2d', 0.6); spawnBurst(p.x, p.y, '#ffb02e', 40, 330, 8, 0.7);
        hurtAround(p.x, p.y, r, 40 + lv * 6, '#ff7a2d', null, { el: '1' });
        for (const e of enemies) if (!e.dead && dist(e, p) < r + e.radius) { e.burnTimer = Math.max(e.burnTimer, 5); spawnFire(e.x, e.y, 4); }
    },
    marina(p) {
        const r = 300;
        ringFx(p.x, p.y, r, '#8fd3ff', 0.6); spawnBurst(p.x, p.y, '#cdeeff', 36, 320, 7, 0.7);
        for (const e of enemies) if (!e.dead && dist(e, p) < r + e.radius) { e.wet = 5; pushAway(e, p.x, p.y, 950); }
        p.shield = Math.max(p.shield, Math.min(p.shieldMax + 40, p.shield + 40));
    },
    terra(p) {
        const r = 280;
        ringFx(p.x, p.y, r, '#f0c069', 0.6); spawnBurst(p.x, p.y, '#a9763d', 36, 280, 8, 0.7, 'square');
        for (const e of enemies) if (!e.dead && dist(e, p) < r + e.radius) { applyStun(e, 2.2); spawnBurst(e.x, e.y, '#d6a052', 6, 110, 5, 0.4, 'square'); }
        p.guardT = 4;
    },
    volt(p, lv) {
        const strike = (x, y) => { lightningFlashes.push({ x1: x, y1: y, sky: true, x2: x, y2: y, color: '#c9a2ff', life: 0.25, maxLife: 0.25 }); ringFx(x, y, 135, '#d9bcff', 0.45); hurtAround(x, y, 135, 55 + lv * 7, '#d9bcff', null, { el: '4' }); for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 135 + e.radius) applyStun(e, 0.6); };
        const m = moveInput() || { x: Math.cos(look.yaw), y: Math.sin(look.yaw) }, x0 = p.x, y0 = p.y;
        // Mundur sedikit demi sedikit sampai menemukan titik yang kosong
        for (let d = 330; d >= 40; d -= 15) { const x = p.x + m.x * d, y = p.y + m.y * d; if (!isWallBox(x, y, p.bodyRadius) && !isLava(x, y)) { p.x = x; p.y = y; break; } }
        p.z = floorH(p.x, p.y, Math.max(p.z, groundH(p.x, p.y))); p.vz = 0; p.fallFrom = p.z; p.grounded = true; p.jumpsUsed = 0;
        p.invincible = Math.max(p.invincible, 0.5);
        lightningFlashes.push({ x1: x0, y1: y0, x2: p.x, y2: p.y, color: '#e2cfff', life: 0.25, maxLife: 0.25 });
        strike(p.x, p.y);
    },
};
function heroSkill() {
    const p = player, h = HEROES[p.hero];
    if (p.skillCd > 0) { SoundSystem.playError(); return; }
    p.skillMax = p.skillCd = h.cd * p.cdrMult;
    p.castAnim = 1;
    doShake(6, 0.3); SoundSystem.playSpellCast(h.el.repeat(3), RECIPES[h.el.repeat(3)]);
    SKILLS[p.hero](p, wave.number);
}
