// ============================================================
//  PASSURA: Arena Hutan Sihir — js/config.js
//  Pengaturan Kanvas, Resolusi HD, Konstanta, Input & Matematika
// ============================================================

// ─── Pengaturan Kanvas & Layar (Full HD + HiDPI Tajam) ──────
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const BASE_W = 960;
const BASE_H = 540;
let scale = 1;
let RENDER_SCALE = 2; // Minimal resolusi internal Full HD 1920x1080

function resizeCanvas() {
    const sw = window.innerWidth / BASE_W;
    const sh = window.innerHeight / BASE_H;
    scale = Math.min(sw, sh);

    const cssW = Math.max(320, Math.floor(BASE_W * scale));
    const cssH = Math.max(180, Math.floor(BASE_H * scale));
    const dpr = window.devicePixelRatio || 1;

    // Menjamin buffer internal minimal Full HD (1920x1080) dan mengikuti layar HiDPI
    const targetW = Math.max(1920, Math.min(2560, Math.round(cssW * dpr)));
    const targetH = Math.round(targetW * (BASE_H / BASE_W));

    canvas.width = targetW;
    canvas.height = targetH;
    RENDER_SCALE = targetW / BASE_W;

    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ─── Konstanta Dunia & Ukuran Petak (Tile) ───────────────────
const TILE = 40;
const MAP_COLS = 50; // Lebar dunia 2000 px
const MAP_ROWS = 36; // Tinggi dunia 1440 px
const WORLD_W = MAP_COLS * TILE;
const WORLD_H = MAP_ROWS * TILE;

// ─── Status Permainan (Game State) ───────────────────────────
let gameState = 'start'; // 'start' | 'playing' | 'paused' | 'dead' | 'upgrade' | 'victory'

// ─── Definisi 4 Elemen Utama (Tombol 1, 2, 3, 4) ─────────────
const ELEMENTS = {
    '1': { id: '1', name: 'Api', color: '#ff3838', darkColor: '#c0392b', glow: '#ff7675', icon: 'triangle', key: '1' },
    '2': { id: '2', name: 'Air', color: '#0984e3', darkColor: '#0c2461', glow: '#74b9ff', icon: 'drop', key: '2' },
    '3': { id: '3', name: 'Tanah', color: '#b7791f', darkColor: '#78350f', glow: '#d69e2e', icon: 'square', key: '3' },
    '4': { id: '4', name: 'Petir', color: '#9b59b6', darkColor: '#6c5ce7', glow: '#a29bfe', icon: 'bolt', key: '4' },
};

// ─── Penanganan Input Keyboard & Mouse ───────────────────────
const SOUND_BTN = { x: BASE_W - 116, y: 128, w: 96, h: 22 };
function isInSoundBtn(mx, my) {
    return mx >= SOUND_BTN.x && mx <= SOUND_BTN.x + SOUND_BTN.w &&
           my >= SOUND_BTN.y && my <= SOUND_BTN.y + SOUND_BTN.h;
}

const VICTORY_BTN_ENDLESS = { x: BASE_W / 2 - 210, y: BASE_H / 2 + 52, w: 200, h: 44 };
const VICTORY_BTN_RESTART = { x: BASE_W / 2 + 10, y: BASE_H / 2 + 52, w: 200, h: 44 };
function isInRect(mx, my, r) {
    return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

const keys = {};
const mouse = {
    screenX: BASE_W / 2,
    screenY: BASE_H / 2,
    x: BASE_W / 2,
    y: BASE_H / 2,
    leftPending: false,
    rightPending: false
};

window.addEventListener('keydown', e => {
    if (typeof SoundSystem !== 'undefined') SoundSystem.unlock();

    if (e.code === 'KeyM' && typeof SoundSystem !== 'undefined') {
        SoundSystem.toggleMute();
        e.preventDefault();
        return;
    }

    // Nonaktifkan input keyboard saat layar pemilihan 3 Kartu Upgrade (harus diklik mouse)
    if (gameState === 'upgrade') {
        e.preventDefault();
        return;
    }

    keys[e.code] = true;

    // Pilihan elemen hanya tombol 1, 2, 3, 4
    const map = {
        Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4',
        Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4',
        '1': '1', '2': '2', '3': '3', '4': '4',
    };
    const elKey = map[e.code] || map[e.key];
    if (elKey && gameState === 'playing' && typeof player !== 'undefined') {
        if (typeof isElementUnlocked === 'function' && !isElementUnlocked(elKey)) {
            const reqWave = elKey === '2' ? 5 : elKey === '3' ? 10 : 15;
            if (typeof spawnFloat === 'function') {
                spawnFloat(player.x, player.y - player.bodyRadius - 15, `Elemen ${ELEMENTS[elKey].name} Terkunci (Wave ${reqWave})!`, '#a4b0be', 0.9);
            }
            if (typeof doShake === 'function') doShake(1.5, 0.05);
            if (typeof SoundSystem !== 'undefined') SoundSystem.playError();
            e.preventDefault();
            return;
        }
        if (player.queue.length < 3) {
            player.queue.push(elKey);
            if (typeof SoundSystem !== 'undefined') SoundSystem.playElementSelect(elKey, player.queue.length);
            if (typeof spawnBurst === 'function') {
                spawnBurst(player.x, player.y - player.bodyRadius - 20, ELEMENTS[elKey].color, 5, 50, 3, 0.25);
            }
        }
        e.preventDefault();
    }
    if (e.code === 'Space' && (gameState === 'start' || gameState === 'dead') && typeof startGame === 'function') {
        if (typeof SoundSystem !== 'undefined') SoundSystem.playUiClick();
        startGame();
        e.preventDefault();
        return;
    }
    if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && gameState === 'playing' && typeof triggerDash === 'function') {
        triggerDash();
        e.preventDefault();
        return;
    }
    if (e.code === 'Escape') {
        if (gameState === 'playing') {
            gameState = 'paused';
            if (typeof SoundSystem !== 'undefined') SoundSystem.playUiClick();
        } else if (gameState === 'paused') {
            gameState = 'playing';
            if (typeof SoundSystem !== 'undefined') SoundSystem.playUiClick();
        }
    }
    if (e.code === 'Backspace' && gameState === 'playing' && typeof player !== 'undefined') {
        if (player.queue.length > 0) {
            player.queue.pop();
            if (typeof SoundSystem !== 'undefined') SoundSystem.playElementRemove();
        }
        e.preventDefault();
    }
});

window.addEventListener('keyup', e => { keys[e.code] = false; });

function syncMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        mouse.screenX = ((e.clientX - rect.left) / rect.width) * BASE_W;
        mouse.screenY = ((e.clientY - rect.top) / rect.height) * BASE_H;
    }
    if (typeof camera !== 'undefined') {
        mouse.x = mouse.screenX + camera.x;
        mouse.y = mouse.screenY + camera.y;
    }
}

canvas.addEventListener('mousemove', e => {
    syncMousePos(e);
    if (isInSoundBtn(mouse.screenX, mouse.screenY)) {
        canvas.style.cursor = 'pointer';
        return;
    }
    if (gameState === 'victory') {
        const hoverAny = isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_ENDLESS) ||
                         isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_RESTART);
        canvas.style.cursor = hoverAny ? 'pointer' : 'default';
        return;
    }
    if (gameState === 'upgrade' && typeof getUpgradeCardAtPos === 'function') {
        hoveredUpgradeCard = getUpgradeCardAtPos(mouse.screenX, mouse.screenY);
        canvas.style.cursor = (hoveredUpgradeCard >= 0) ? 'pointer' : 'default';
    } else {
        canvas.style.cursor = 'crosshair';
    }
});

canvas.addEventListener('mousedown', e => {
    e.preventDefault();
    if (typeof SoundSystem !== 'undefined') SoundSystem.unlock();
    syncMousePos(e);
    if (e.button === 0) {
        if (isInSoundBtn(mouse.screenX, mouse.screenY) && typeof SoundSystem !== 'undefined') {
            SoundSystem.toggleMute();
            return;
        }

        if (gameState === 'victory') {
            if (isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_ENDLESS)) {
                if (typeof SoundSystem !== 'undefined') SoundSystem.playUiClick();
                if (typeof enterEndlessMode === 'function') enterEndlessMode();
            } else if (isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_RESTART)) {
                if (typeof SoundSystem !== 'undefined') SoundSystem.playUiClick();
                if (typeof startGame === 'function') startGame();
            }
            return;
        }

        // Cek apakah klik mengenai layar pilihan 3 Kartu Upgrade
        if (gameState === 'upgrade' && typeof getUpgradeCardAtPos === 'function' && typeof selectUpgradeCard === 'function') {
            const idx = getUpgradeCardAtPos(mouse.screenX, mouse.screenY);
            if (idx >= 0) {
                selectUpgradeCard(idx);
            }
            return;
        }

        // Cek apakah klik mengenai tombol hotbar elemen di HUD bawah
        if (gameState === 'playing' && typeof player !== 'undefined') {
            const btnSize = 48, btnGap = 8;
            const elBarW = 4 * (btnSize + btnGap) - btnGap;
            const qBarW = 3 * (btnSize + btnGap) - btnGap;
            const barTotalW = elBarW + 20 + qBarW;
            const startBarX = (BASE_W - barTotalW) / 2;
            const barY = BASE_H - btnSize - 32;

            const mx = mouse.screenX;
            const my = mouse.screenY;

            // 1. Cek tombol elemen (1-4)
            for (let i = 0; i < 4; i++) {
                const bx = startBarX + i * (btnSize + btnGap);
                const by = barY;
                if (mx >= bx && mx <= bx + btnSize && my >= by && my <= by + btnSize) {
                    const k = String(i + 1);
                    if (typeof isElementUnlocked === 'function' && !isElementUnlocked(k)) {
                        const reqWave = k === '2' ? 5 : k === '3' ? 10 : 15;
                        if (typeof spawnFloat === 'function') {
                            spawnFloat(player.x, player.y - player.bodyRadius - 15, `Elemen ${ELEMENTS[k].name} Terkunci (Wave ${reqWave})!`, '#a4b0be', 0.9);
                        }
                        if (typeof doShake === 'function') doShake(1.5, 0.05);
                        if (typeof SoundSystem !== 'undefined') SoundSystem.playError();
                    } else if (player.queue.length < 3) {
                        player.queue.push(k);
                        if (typeof SoundSystem !== 'undefined') SoundSystem.playElementSelect(k, player.queue.length);
                        if (typeof spawnBurst === 'function') {
                            spawnBurst(player.x, player.y - player.bodyRadius - 20, ELEMENTS[k].color, 5, 50, 3, 0.25);
                        }
                    }
                    return; // Klik sudah dipakai oleh hotbar elemen
                }
            }

            // 2. Cek slot antrean elemen (klik untuk menghapus)
            const queueStartX = startBarX + elBarW + 26;
            for (let i = 0; i < 3; i++) {
                const qx = queueStartX + i * (btnSize + btnGap);
                const qy = barY;
                if (mx >= qx && mx <= qx + btnSize && my >= qy && my <= qy + btnSize) {
                    if (player.queue.length > i) {
                        player.queue.splice(i, 1);
                        if (typeof SoundSystem !== 'undefined') SoundSystem.playElementRemove();
                    }
                    return; // Klik sudah dipakai oleh slot antrean
                }
            }
        }

        mouse.leftPending = true;
    }
    if (e.button === 2) mouse.rightPending = true;
});

canvas.addEventListener('contextmenu', e => e.preventDefault());

// ─── Fungsi Utilitas Matematika ──────────────────────────────
function rng(a, b) { return a + Math.random() * (b - a); }
function rngI(a, b) { return Math.floor(rng(a, b + 1)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }
function distToSegment(p, v, w) {
    const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
    if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

