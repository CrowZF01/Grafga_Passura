// ============================================================
//  PASSURA 3D — js/config.js
//  Konstanta, status game, elemen, input & matematika
//
//  Logika game berjalan di bidang datar (x, y) dalam satuan "px"
//  persis seperti versi 2D. Dunia 3D hanya menerjemahkannya:
//  1 satuan 3D = 32 px, x -> X, y -> Z, dan tinggi -> Y.
// ============================================================

const U = 32;
const TILE = 40;
// Ukuran peta berbeda tiap wilayah, diatur setMapSize() di world.js
let MAP_COLS = 108, MAP_ROWS = 108;
let WORLD_W = MAP_COLS * TILE, WORLD_H = MAP_ROWS * TILE;
const BASE_W = 960; // Dipakai logika mantra untuk area di sekitar pemain
const BASE_H = 540;

const toX = x => (x - WORLD_W / 2) / U;
const toZ = y => (y - WORLD_H / 2) / U;

// 'start' | 'playing' | 'paused' | 'upgrade' | 'dead' | 'victory'
let gameState = 'start';

const ELEMENTS = {
    '1': { id: '1', name: 'Fire', color: '#ff5a36', glow: '#ffb02e' },
    '2': { id: '2', name: 'Water', color: '#2f9bff', glow: '#8fd3ff' },
    '3': { id: '3', name: 'Earth', color: '#c98a35', glow: '#f0c069' },
    '4': { id: '4', name: 'Lightning', color: '#a56bff', glow: '#d9bcff' },
};

// ─── Pengaturan (tersimpan di browser pemain) ────────────────
const settings = { quality: 'auto', sens: 1, shake: true, keys: true, diff: 'normal', hero: 'ember', second: '2' };
try { Object.assign(settings, JSON.parse(localStorage.getItem('passura3d_set') || '{}')); } catch (_) {}
function saveSettings() {
    try { localStorage.setItem('passura3d_set', JSON.stringify(settings)); } catch (_) {}
}
const record = {}; // per tingkat kesulitan: { detik, gugur, menang }
try { Object.assign(record, JSON.parse(localStorage.getItem('passura3d_rec2') || '{}')); } catch (_) {}

// ─── Matematika ──────────────────────────────────────────────
function rng(a, b) { return a + Math.random() * (b - a); }
function rngI(a, b) { return Math.floor(rng(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function angleDiff(a, b) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}
function distToSegment(p, v, w) {
    const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
    if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
    const t = clamp(((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2, 0, 1);
    return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}
// Bobot acak: [{w: 3, ...}, ...]
function weighted(list, key = 'w') {
    let r = Math.random() * list.reduce((s, o) => s + o[key], 0);
    for (const o of list) { r -= o[key]; if (r <= 0) return o; }
    return list[list.length - 1];
}

// ─── Penunda berbasis waktu game (ikut berhenti saat pause) ───
const delayed = [];
function later(sec, fn) { delayed.push({ t: sec, fn }); }
function updateDelayed(dt) {
    for (let i = delayed.length - 1; i >= 0; i--) {
        delayed[i].t -= dt;
        if (delayed[i].t <= 0) delayed.splice(i, 1)[0].fn();
    }
}

// ─── Input ───────────────────────────────────────────────────
const keys = {};
// mouse.x/y = titik bidik di dunia (diisi tiap frame oleh updateAim)
const mouse = { x: 0, y: 0, leftPending: false, rightPending: false };
const look = { yaw: -Math.PI / 2, pitch: 0.24, dist: 8.4 };

const isLocked = () => document.pointerLockElement === document.getElementById('game');
function lockPointer() {
    const c = document.getElementById('game');
    if (!c.requestPointerLock) return;
    try {
        const p = c.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
    } catch (_) {}
}
function releaseKeys() {
    for (const k in keys) keys[k] = false;
    mouse.leftPending = mouse.rightPending = false;
}

const ELEMENT_KEYS = { Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4' };

window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    SoundSystem.unlock();
    if (e.code === 'KeyM' && !e.repeat) { SoundSystem.toggleMute(); UI.syncSettings(); return; }

    if (gameState === 'upgrade') {
        if (!e.repeat) UI.cardKey(e.code);
        if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
        return;
    }
    if (gameState === 'paused') {
        if (e.code === 'Escape' && !e.repeat) resumeGame();
        return;
    }
    if (gameState !== 'playing') return;

    if (e.code !== 'F5' && e.code !== 'F11' && e.code !== 'F12') e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;

    const el = ELEMENT_KEYS[e.code];
    if (el) queueElement(el);
    else if (e.code === 'Space') playerJump();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
    else if (e.code === 'KeyR') repeatRecipe();
    else if (e.code === 'KeyE') interact();
    else if (e.code === 'KeyF') heroSkill();
    else if (e.code === 'KeyH') { settings.keys = !settings.keys; saveSettings(); UI.syncSettings(); }
    else if (e.code === 'Backspace' || e.code === 'KeyQ') {
        dropElement();
    } else if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { releaseKeys(); if (gameState === 'playing') pauseGame(); });

document.addEventListener('pointerlockchange', () => {
    if (!isLocked() && gameState === 'playing') pauseGame();
});
window.addEventListener('mousemove', e => {
    if (gameState !== 'playing') return;
    // Buang lonjakan palsu yang kadang dikirim browser saat pointer baru terkunci
    if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
    look.yaw += e.movementX * 0.0024 * settings.sens;
    look.pitch = clamp(look.pitch + e.movementY * 0.0021 * settings.sens, -0.42, 1.25);
});
window.addEventListener('mousedown', e => {
    SoundSystem.unlock();
    if (gameState !== 'playing') return;
    if (!isLocked()) lockPointer();
    if (e.button === 0) mouse.leftPending = true;
    if (e.button === 2) mouse.rightPending = true;
});
window.addEventListener('wheel', e => {
    if (gameState === 'playing') look.dist = clamp(look.dist + Math.sign(e.deltaY) * 0.7, 5, 13);
}, { passive: true });
window.addEventListener('contextmenu', e => e.preventDefault());
