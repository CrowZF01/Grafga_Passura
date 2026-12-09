// ============================================================
//  PASSURA: Arena Hutan Sihir — js/map.js
//  Dunia Hutan Sihir, Tabrakan Dinding, Kamera, Flora & Atmosfer
// ============================================================

// ─── Sistem Kamera Mengikuti Pemain ──────────────────────────
const camera = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    update(dt) {
        if (typeof player !== 'undefined') {
            this.targetX = player.x - BASE_W / 2;
            this.targetY = player.y - BASE_H / 2;
        }
        this.targetX = clamp(this.targetX, 0, WORLD_W - BASE_W);
        this.targetY = clamp(this.targetY, 0, WORLD_H - BASE_H);

        // Gerak kamera halus (smooth lerp)
        const lerpFactor = Math.min(1, dt * 9);
        this.x += (this.targetX - this.x) * lerpFactor;
        this.y += (this.targetY - this.y) * lerpFactor;

        // Sinkronkan posisi mouse terhadap dunia game
        mouse.x = mouse.screenX + this.x;
        mouse.y = mouse.screenY + this.y;
    }
};

// ─── Grid Peta & Fungsi Hash Deterministik ───────────────────
// 0 = Lantai Padang Rumput Hutan, 1 = Penghalang Padat (Pohon / Batu Berlumut)
const MAP = [];
let miniMapCanvas = null;

function mapHash(a, b, seed = 1) {
    let n = Math.imul(a * 374761393 + b * 668265263 + seed * 1442695041, 1274126177);
    n = (n ^ (n >>> 16)) >>> 0;
    return n / 4294967296;
}

// ─── Cache Sprite Hutan & Potongan Medan Resolusi Tinggi ──────
const TERRAIN_CACHE_SCALE = 2;
const CHUNK_COLS = 2;
const CHUNK_ROWS = 2;
const CHUNK_W = WORLD_W / CHUNK_COLS; // 1000
const CHUNK_H = WORLD_H / CHUNK_ROWS; // 720
let terrainChunks = [];

const SPRITE_CACHE_SCALE = 3;
let treeSprites = [];
let boulderSprites = [];
let mapObstacles = []; // Daftar posisi pohon/batu yang sudah dihitung sebelumnya
let swayingTufts = []; // Daftar rumput & bunga bergoyang yang sudah dihitung sebelumnya

// ─── Atmosfer Hutan Hidup (Kunang-Kunang, Daun, Kupu-Kupu) ──
const forestFireflies = [];
const forestLeaves = [];
const forestButterflies = [];
let forestTime = 0;

function initForestAtmosphere() {
    forestFireflies.length = 0;
    forestLeaves.length = 0;
    forestButterflies.length = 0;

    // Kunang-kunang bercahaya & cahaya roh hutan zamrud
    for (let i = 0; i < 65; i++) {
        const isEmerald = i % 3 === 0;
        forestFireflies.push({
            x: rng(60, WORLD_W - 60),
            y: rng(60, WORLD_H - 60),
            vx: rng(-16, 16),
            vy: rng(-14, 14),
            phase: rng(0, Math.PI * 2),
            speed: rng(1.8, 3.6),
            radius: rng(1.8, 3.3),
            color: isEmerald ? '#7bed9f' : '#ffeaa7',
            glow: isEmerald ? 'rgba(123, 237, 159, 0.35)' : 'rgba(255, 234, 167, 0.38)'
        });
    }

    // Daun tersinari matahari & serbuk sari emas melayang lembut
    const leafColors = ['#6ab04c', '#badc58', '#82ccdd', '#a3cb38', '#f6e58d'];
    for (let i = 0; i < 42; i++) {
        forestLeaves.push({
            x: rng(0, WORLD_W),
            y: rng(0, WORLD_H),
            vx: rng(12, 28),
            vy: rng(8, 22),
            rot: rng(0, Math.PI * 2),
            rotSpeed: rng(-2.2, 2.2),
            swayPhase: rng(0, Math.PI * 2),
            size: rng(2.6, 4.8),
            isPollen: i % 3 === 0,
            color: leafColors[i % leafColors.length]
        });
    }

    // Kupu-kupu hutan terbang di atas padang rumput
    const wingColors = [
        { main: '#ffd32a', accent: '#fff200' },
        { main: '#70a1ff', accent: '#dfe4ea' },
        { main: '#ff9ff3', accent: '#ffffff' },
        { main: '#7bed9f', accent: '#eccc68' }
    ];
    for (let i = 0; i < 14; i++) {
        const bx = rng(140, WORLD_W - 140);
        const by = rng(140, WORLD_H - 140);
        const pal = wingColors[i % wingColors.length];
        forestButterflies.push({
            x: bx,
            y: by,
            homeX: bx,
            homeY: by,
            angle: rng(0, Math.PI * 2),
            turnTimer: rng(0.6, 2.2),
            flapPhase: rng(0, Math.PI * 2),
            color: pal.main,
            accent: pal.accent
        });
    }
}

function updateForestAtmosphere(dt) {
    forestTime += dt;

    for (const f of forestFireflies) {
        f.phase += dt * f.speed;
        f.vx += rng(-20, 20) * dt;
        f.vy += rng(-20, 20) * dt;
        const sp = Math.hypot(f.vx, f.vy);
        if (sp > 24) {
            f.vx = (f.vx / sp) * 24;
            f.vy = (f.vy / sp) * 24;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < 40) { f.x = 40; f.vx = Math.abs(f.vx); }
        if (f.x > WORLD_W - 40) { f.x = WORLD_W - 40; f.vx = -Math.abs(f.vx); }
        if (f.y < 40) { f.y = 40; f.vy = Math.abs(f.vy); }
        if (f.y > WORLD_H - 40) { f.y = WORLD_H - 40; f.vy = -Math.abs(f.vy); }
    }

    for (const l of forestLeaves) {
        l.swayPhase += dt * 2.4;
        l.rot += l.rotSpeed * dt;
        l.x += (l.vx + Math.sin(l.swayPhase) * 14) * dt;
        l.y += (l.vy + Math.cos(l.swayPhase * 0.7) * 6) * dt;
        if (l.x > WORLD_W + 20) l.x = -20;
        if (l.y > WORLD_H + 20) l.y = -20;
    }

    for (const b of forestButterflies) {
        b.flapPhase += dt * 16;
        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
            b.turnTimer = rng(0.8, 2.0);
            const toHome = Math.atan2(b.homeY - b.y, b.homeX - b.x);
            const away = Math.hypot(b.x - b.homeX, b.y - b.homeY);
            b.angle = away > 110 ? toHome + rng(-0.6, 0.6) : b.angle + rng(-1.4, 1.4);
        }
        b.x += Math.cos(b.angle) * 26 * dt;
        b.y += Math.sin(b.angle) * 26 * dt;
    }
}

// ─── Pra-Render Sprite Pohon & Batu Berlumut 3x Resolusi ───────
function createTreeSprite(variant) {
    // Kanvas mencakup kanopi daun rimbun di sekitar petak 40x40
    const size = 96;
    const c = document.createElement('canvas');
    c.width = size * SPRITE_CACHE_SCALE;
    c.height = size * SPRITE_CACHE_SCALE;
    const tctx = c.getContext('2d');
    tctx.scale(SPRITE_CACHE_SCALE, SPRITE_CACHE_SCALE);

    const cx = size / 2;
    const cy = size / 2;

    const palettes = [
        // 0: Pohon Ek Zamrud Terkena Sinar Matahari
        { deep: '#144524', mid: '#1f6b32', bright: '#389e45', highlight: '#7bed65', blossom: null },
        // 1: Pohon Birch / Kanopi Ujung Emas
        { deep: '#1e5423', mid: '#2f822f', bright: '#57b33e', highlight: '#b8e94f', blossom: '#fff3a1' },
        // 2: Pohon Pinus Hutan Dalam
        { deep: '#0e3622', mid: '#185436', bright: '#267d4e', highlight: '#52c47d', blossom: '#9bf6ff' },
        // 3: Pohon Hutan Sihir Berbunga
        { deep: '#174d2c', mid: '#24753d', bright: '#3ca353', highlight: '#8ae673', blossom: '#ffb8df' }
    ];
    const pal = palettes[variant % palettes.length];

    if (variant === 2) {
        // Siluet pohon pinus berlapis
        const tiers = [
            { r: 30, y: cy + 2, col: pal.deep },
            { r: 24, y: cy - 3, col: pal.mid },
            { r: 17, y: cy - 8, col: pal.bright },
            { r: 10, y: cy - 12, col: pal.highlight }
        ];
        for (const tier of tiers) {
            tctx.fillStyle = tier.col;
            tctx.strokeStyle = '#092212';
            tctx.lineWidth = 1.6;
            tctx.beginPath();
            const spikes = 10;
            for (let i = 0; i < spikes * 2; i++) {
                const a = (i / (spikes * 2)) * Math.PI * 2 + tier.r * 0.1;
                const rad = (i % 2 === 0) ? tier.r : tier.r * 0.72;
                const px = cx + Math.cos(a) * rad;
                const py = tier.y + Math.sin(a) * rad;
                if (i === 0) tctx.moveTo(px, py);
                else tctx.lineTo(px, py);
            }
            tctx.closePath();
            tctx.fill();
            tctx.stroke();
        }
    } else {
        // Rumpun mahkota daun rimbun alami
        const lobes = [
            { dx: -11, dy: 8, r: 18, col: pal.deep },
            { dx: 12, dy: 9, r: 17, col: pal.deep },
            { dx: 0, dy: 12, r: 19, col: pal.deep },
            { dx: -13, dy: -4, r: 17, col: pal.mid },
            { dx: 13, dy: -3, r: 17, col: pal.mid },
            { dx: 0, dy: 2, r: 21, col: pal.mid },
            { dx: -7, dy: -11, r: 15, col: pal.bright },
            { dx: 7, dy: -10, r: 14, col: pal.bright },
            { dx: -2, dy: -3, r: 16, col: pal.bright },
            { dx: -6, dy: -13, r: 10, col: pal.highlight },
            { dx: 3, dy: -8, r: 9, col: pal.highlight }
        ];

        // Garis luar gelap tegas di belakang mahkota daun
        tctx.fillStyle = '#0b2613';
        for (const lb of lobes.slice(0, 6)) {
            tctx.beginPath();
            tctx.arc(cx + lb.dx, cy + lb.dy, lb.r + 1.8, 0, Math.PI * 2);
            tctx.fill();
        }

        // Gambar lapisan rumpun daun
        for (const lb of lobes) {
            tctx.fillStyle = lb.col;
            tctx.beginPath();
            tctx.arc(cx + lb.dx, cy + lb.dy, lb.r, 0, Math.PI * 2);
            tctx.fill();
        }

        // Titik-titik tekstur daun terkena cahaya matahari
        tctx.fillStyle = 'rgba(255, 255, 220, 0.22)';
        const leafSpecks = [[-8, -14], [-14, -5], [-2, -16], [6, -12], [11, -4], [-4, -4], [2, 2]];
        for (const [sx, sy] of leafSpecks) {
            tctx.beginPath();
            tctx.ellipse(cx + sx, cy + sy, 3.2, 1.8, sx * 0.1, 0, Math.PI * 2);
            tctx.fill();
        }
    }

    // Bunga mekar atau kuncup cahaya hutan pada mahkota pohon
    if (pal.blossom) {
        const spots = [[-10, -8], [9, -11], [-3, 3], [12, 4], [-13, 5], [2, -14]];
        for (const [bx, by] of spots) {
            tctx.fillStyle = pal.blossom;
            tctx.beginPath();
            tctx.arc(cx + bx, cy + by, 2.3, 0, Math.PI * 2);
            tctx.fill();
            tctx.fillStyle = '#ffffff';
            tctx.beginPath();
            tctx.arc(cx + bx - 0.5, cy + by - 0.5, 0.8, 0, Math.PI * 2);
            tctx.fill();
        }
    }

    return c;
}

function createBoulderSprite(variant) {
    const size = 60;
    const c = document.createElement('canvas');
    c.width = size * SPRITE_CACHE_SCALE;
    c.height = size * SPRITE_CACHE_SCALE;
    const bctx = c.getContext('2d');
    bctx.scale(SPRITE_CACHE_SCALE, SPRITE_CACHE_SCALE);

    const cx = size / 2;
    const cy = size / 2;

    if (variant === 0 || variant === 1) {
        // Batu Besar Hutan Kuno Berlumut
        bctx.fillStyle = '#5c6b5e';
        bctx.strokeStyle = '#19291e';
        bctx.lineWidth = 2;
        bctx.beginPath();
        const pts = variant === 0
            ? [[-17, 6], [-15, -10], [-3, -17], [13, -13], [18, 2], [12, 15], [-7, 16]]
            : [[-18, 2], [-12, -14], [4, -17], [17, -8], [16, 10], [2, 17], [-14, 13]];
        bctx.moveTo(cx + pts[0][0], cy + pts[0][1]);
        for (let i = 1; i < pts.length; i++) bctx.lineTo(cx + pts[i][0], cy + pts[i][1]);
        bctx.closePath();
        bctx.fill();
        bctx.stroke();

        // Pantulan sinar matahari di sisi kiri-atas batu
        bctx.fillStyle = '#7f9180';
        bctx.beginPath();
        bctx.moveTo(cx - 13, cy - 8);
        bctx.lineTo(cx - 2, cy - 15);
        bctx.lineTo(cx + 10, cy - 10);
        bctx.lineTo(cx + 2, cy - 1);
        bctx.lineTo(cx - 10, cy - 1);
        bctx.closePath();
        bctx.fill();

        // Lapisan lumut zamrud tebal & sulur tanaman di atas batu
        bctx.fillStyle = '#389e45';
        bctx.strokeStyle = '#154721';
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        bctx.ellipse(cx - 3, cy - 7, 11, 6.5, -0.25, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = '#6ee360';
        bctx.beginPath();
        bctx.ellipse(cx - 5, cy - 9, 6, 3.2, -0.25, 0, Math.PI * 2);
        bctx.fill();

        // Jamur kecil bercahaya atau bunga liar di atas batu
        bctx.fillStyle = variant === 0 ? '#ffd32a' : '#ff6b81';
        bctx.beginPath();
        bctx.arc(cx + 7, cy - 4, 2.5, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = '#ffffff';
        bctx.beginPath();
        bctx.arc(cx + 6.4, cy - 4.6, 0.9, 0, Math.PI * 2);
        bctx.fill();
    } else {
        // Batu Penunjuk Rune Hutan Kuno Berlumut
        bctx.fillStyle = '#4e5d52';
        bctx.strokeStyle = '#16241b';
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.roundRect(cx - 14, cy - 16, 28, 32, 7);
        bctx.fill();
        bctx.stroke();

        // Sorotan cahaya bagian atas batu
        bctx.fillStyle = '#738577';
        bctx.beginPath();
        bctx.roundRect(cx - 11, cy - 13, 22, 10, 4);
        bctx.fill();

        // Ukiran simbol rune alam bercahaya pada batu
        bctx.strokeStyle = '#4ade80';
        bctx.lineWidth = 2;
        bctx.lineCap = 'round';
        bctx.beginPath();
        bctx.moveTo(cx, cy - 6);
        bctx.lineTo(cx, cy + 7);
        bctx.moveTo(cx - 6, cy);
        bctx.lineTo(cx, cy - 6);
        bctx.lineTo(cx + 6, cy);
        bctx.stroke();

        // Lumut melilit di sudut-sudut batu
        bctx.fillStyle = '#2d8a3e';
        bctx.beginPath();
        bctx.arc(cx - 10, cy + 10, 6, 0, Math.PI * 2);
        bctx.arc(cx + 10, cy - 11, 5, 0, Math.PI * 2);
        bctx.fill();
    }

    return c;
}

function ensureForestSpriteCache() {
    if (treeSprites.length === 0) {
        for (let i = 0; i < 4; i++) treeSprites.push(createTreeSprite(i));
    }
    if (boulderSprites.length === 0) {
        for (let i = 0; i < 3; i++) boulderSprites.push(createBoulderSprite(i));
    }
}

// ─── Pra-Render Potongan Medan Hutan Resolusi Tinggi ──────────
function buildTerrainChunks() {
    ensureForestSpriteCache();
    terrainChunks = [];
    mapObstacles = [];
    swayingTufts = [];

    // Hitung lebih dulu metadata penghalang & rumpun rumput bergoyang
    for (let r = 0; r < MAP_ROWS; r++) {
        for (let c = 0; c < MAP_COLS; c++) {
            const cx = c * TILE + TILE / 2;
            const cy = r * TILE + TILE / 2;
            if (MAP[r][c] === 1) {
                const isPerimeter = (r <= 1 || r >= MAP_ROWS - 2 || c <= 1 || c >= MAP_COLS - 2);
                const h = mapHash(c, r, 7);
                const kind = isPerimeter
                    ? (h < 0.85 ? 'tree' : 'boulder')
                    : (h < 0.65 ? 'tree' : 'boulder');
                mapObstacles.push({
                    r, c,
                    x: cx, y: cy,
                    kind,
                    variant: Math.floor(mapHash(c, r, 13) * (kind === 'tree' ? 4 : 3)),
                    scale: isPerimeter ? (0.98 + mapHash(c, r, 21) * 0.22) : (0.88 + mapHash(c, r, 21) * 0.18),
                    swayOffset: mapHash(c, r, 31) * Math.PI * 2
                });
            } else {
                // Sebar rumpun rumput hidup & bunga liar kecil di lantai terbuka
                const h = mapHash(c, r, 41);
                if (h < 0.42) {
                    const tx = c * TILE + 8 + mapHash(c, r, 43) * (TILE - 16);
                    const ty = r * TILE + 8 + mapHash(c, r, 47) * (TILE - 16);
                    const hasFlower = mapHash(c, r, 53) < 0.28;
                    const flowerPal = ['#ffd32a', '#ff9ff3', '#70a1ff', '#ffffff'];
                    swayingTufts.push({
                        x: tx,
                        y: ty,
                        blades: 3 + Math.floor(mapHash(c, r, 59) * 2),
                        height: 6 + mapHash(c, r, 61) * 5,
                        phase: mapHash(c, r, 67) * Math.PI * 2,
                        color: mapHash(c, r, 71) < 0.5 ? '#55b848' : '#7bed65',
                        flowerColor: hasFlower ? flowerPal[Math.floor(mapHash(c, r, 73) * flowerPal.length)] : null
                    });
                }
            }
        }
    }

    const centerX = WORLD_W / 2;
    const centerY = WORLD_H / 2;

    // Bangun 4 potongan (chunk) medan mulus beresolusi tinggi
    for (let cy = 0; cy < CHUNK_ROWS; cy++) {
        for (let cx = 0; cx < CHUNK_COLS; cx++) {
            const ox = cx * CHUNK_W;
            const oy = cy * CHUNK_H;

            const chunk = document.createElement('canvas');
            chunk.width = CHUNK_W * TERRAIN_CACHE_SCALE;
            chunk.height = CHUNK_H * TERRAIN_CACHE_SCALE;
            const g = chunk.getContext('2d');
            g.scale(TERRAIN_CACHE_SCALE, TERRAIN_CACHE_SCALE);
            g.translate(-ox, -oy);

            // 1. Dasar Padang Rumput Hijau Zamrud Cerah
            const baseGrad = g.createRadialGradient(centerX, centerY, 80, centerX, centerY, WORLD_W * 0.65);
            baseGrad.addColorStop(0, '#367c39');
            baseGrad.addColorStop(0.55, '#29632e');
            baseGrad.addColorStop(1, '#1c4723');
            g.fillStyle = baseGrad;
            g.fillRect(ox, oy, CHUNK_W, CHUNK_H);

            // 2. Bercak Padang Rumput Terang & Lumut Dalam (tanpa kotak kaku!)
            for (let i = 0; i < 220; i++) {
                const px = mapHash(i, 1, 101) * WORLD_W;
                const py = mapHash(i, 2, 103) * WORLD_H;
                const pr = 45 + mapHash(i, 3, 107) * 110;
                if (px + pr < ox || px - pr > ox + CHUNK_W || py + pr < oy || py - pr > oy + CHUNK_H) continue;

                const tone = mapHash(i, 4, 109);
                const patchGrad = g.createRadialGradient(px, py, 0, px, py, pr);
                if (tone < 0.45) {
                    patchGrad.addColorStop(0, 'rgba(92, 184, 72, 0.24)');
                    patchGrad.addColorStop(1, 'rgba(92, 184, 72, 0)');
                } else if (tone < 0.78) {
                    patchGrad.addColorStop(0, 'rgba(163, 230, 53, 0.12)');
                    patchGrad.addColorStop(1, 'rgba(163, 230, 53, 0)');
                } else {
                    patchGrad.addColorStop(0, 'rgba(16, 48, 26, 0.28)');
                    patchGrad.addColorStop(1, 'rgba(16, 48, 26, 0)');
                }
                g.fillStyle = patchGrad;
                g.beginPath();
                g.arc(px, py, pr, 0, Math.PI * 2);
                g.fill();
            }

            // 3. Jalan Setapak Tanah Hutan Berkelok dari Altar Tengah
            g.save();
            g.lineCap = 'round';
            const pathArms = [
                [centerX, centerY, centerX - 520, centerY - 220, centerX - 820, centerY - 380],
                [centerX, centerY, centerX + 490, centerY - 210, centerX + 820, centerY - 360],
                [centerX, centerY, centerX - 460, centerY + 240, centerX - 820, centerY + 380],
                [centerX, centerY, centerX + 480, centerY + 230, centerX + 820, centerY + 370]
            ];
            for (const [x0, y0, mx, my, x1, y1] of pathArms) {
                // Pinggiran tanah berlumut lembut
                g.strokeStyle = 'rgba(72, 92, 46, 0.45)';
                g.lineWidth = 54;
                g.beginPath();
                g.moveTo(x0, y0);
                g.quadraticCurveTo(mx, my, x1, y1);
                g.stroke();

                // Tanah jalan setapak hutan hangat terkena matahari
                g.strokeStyle = 'rgba(128, 108, 72, 0.58)';
                g.lineWidth = 34;
                g.beginPath();
                g.moveTo(x0, y0);
                g.quadraticCurveTo(mx, my, x1, y1);
                g.stroke();
            }
            g.restore();

            // 4. Lingkaran Altar Suci Hutan Kuno di Tengah Arena
            if (centerX + 200 >= ox && centerX - 200 <= ox + CHUNK_W &&
                centerY + 200 >= oy && centerY - 200 <= oy + CHUNK_H) {
                const sanGrad = g.createRadialGradient(centerX, centerY, 20, centerX, centerY, 175);
                sanGrad.addColorStop(0, 'rgba(195, 224, 130, 0.25)');
                sanGrad.addColorStop(0.65, 'rgba(100, 145, 76, 0.22)');
                sanGrad.addColorStop(1, 'rgba(54, 124, 57, 0)');
                g.fillStyle = sanGrad;
                g.beginPath();
                g.arc(centerX, centerY, 175, 0, Math.PI * 2);
                g.fill();

                // Lingkaran batu ubin altar berlumut
                for (let k = 0; k < 12; k++) {
                    const a = (k / 12) * Math.PI * 2;
                    const sx = centerX + Math.cos(a) * 112;
                    const sy = centerY + Math.sin(a) * 112;
                    g.save();
                    g.translate(sx, sy);
                    g.rotate(a);
                    g.fillStyle = 'rgba(148, 163, 138, 0.55)';
                    g.strokeStyle = 'rgba(34, 68, 36, 0.55)';
                    g.lineWidth = 1.6;
                    g.beginPath();
                    g.roundRect(-14, -18, 28, 36, 6);
                    g.fill();
                    g.stroke();
                    g.restore();
                }

                // Lingkaran altar batu suci bagian dalam
                g.strokeStyle = 'rgba(163, 230, 53, 0.35)';
                g.lineWidth = 2.5;
                g.beginPath();
                g.arc(centerX, centerY, 72, 0, Math.PI * 2);
                g.stroke();

                g.strokeStyle = 'rgba(255, 234, 167, 0.28)';
                g.lineWidth = 1.4;
                g.beginPath();
                g.arc(centerX, centerY, 54, 0, Math.PI * 2);
                g.stroke();
            }

            // 5. Flora Lantai Hutan: Semanggi, Pakis, Kerikil, Bunga Liar & Jamur
            for (let r = 0; r < MAP_ROWS; r++) {
                for (let c = 0; c < MAP_COLS; c++) {
                    const tx = c * TILE;
                    const ty = r * TILE;
                    if (tx + TILE + 20 < ox || tx - 20 > ox + CHUNK_W ||
                        ty + TILE + 20 < oy || ty - 20 > oy + CHUNK_H) continue;

                    if (MAP[r][c] === 0) {
                        const h1 = mapHash(c, r, 201);
                        const h2 = mapHash(c, r, 207);
                        const px = tx + 6 + h1 * (TILE - 12);
                        const py = ty + 6 + h2 * (TILE - 12);

                        // Goresan helai rumput halus & daun semanggi
                        if (h1 < 0.72) {
                            g.fillStyle = h2 < 0.5 ? 'rgba(116, 208, 86, 0.38)' : 'rgba(30, 82, 36, 0.42)';
                            g.beginPath();
                            g.arc(px - 2, py, 2.6, 0, Math.PI * 2);
                            g.arc(px + 2.2, py + 0.5, 2.4, 0, Math.PI * 2);
                            g.arc(px, py - 2.2, 2.4, 0, Math.PI * 2);
                            g.fill();
                        }

                        // Rumpun bunga liar warna-warni
                        if (mapHash(c, r, 211) < 0.22) {
                            const fColors = ['#ffd32a', '#ff9ff3', '#70a1ff', '#f8fafc', '#ff6b81'];
                            const fc = fColors[Math.floor(mapHash(c, r, 219) * fColors.length)];
                            for (let k = 0; k < 3; k++) {
                                const fx = px + (mapHash(c + k, r, 223) - 0.5) * 14;
                                const fy = py + (mapHash(c, r + k, 227) - 0.5) * 14;
                                g.fillStyle = fc;
                                g.beginPath();
                                g.arc(fx, fy, 2.1, 0, Math.PI * 2);
                                g.fill();
                                g.fillStyle = '#fff9c4';
                                g.beginPath();
                                g.arc(fx, fy, 0.8, 0, Math.PI * 2);
                                g.fill();
                            }
                        }

                        // Kerikil hutan kecil atau jamur topi merah
                        if (mapHash(c, r, 233) < 0.10) {
                            g.fillStyle = '#8b998c';
                            g.beginPath();
                            g.ellipse(px + 4, py + 4, 3.2, 2.1, h1, 0, Math.PI * 2);
                            g.fill();
                        } else if (mapHash(c, r, 239) < 0.05) {
                            // Jamur hutan kecil menggemaskan
                            g.fillStyle = '#fef3c7';
                            g.fillRect(px - 1, py, 2, 3.5);
                            g.fillStyle = '#ef4444';
                            g.beginPath();
                            g.arc(px, py, 3.2, Math.PI, 0);
                            g.fill();
                            g.fillStyle = '#ffffff';
                            g.beginPath();
                            g.arc(px - 1, py - 1.2, 0.7, 0, Math.PI * 2);
                            g.arc(px + 1.1, py - 1, 0.6, 0, Math.PI * 2);
                            g.fill();
                        }
                    }
                }
            }

            // 6. Bayangan Lembut & Akar/Lumut di Bawah Setiap Penghalang
            for (const ob of mapObstacles) {
                if (ob.x + 50 < ox || ob.x - 50 > ox + CHUNK_W ||
                    ob.y + 50 < oy || ob.y - 50 > oy + CHUNK_H) continue;

                // Bayangan matahari terarah lembut (matahari kiri-atas -> bayangan kanan-bawah)
                g.save();
                g.fillStyle = 'rgba(7, 24, 12, 0.42)';
                g.beginPath();
                g.ellipse(ob.x + 7, ob.y + 11, 22 * ob.scale, 16 * ob.scale, 0.2, 0, Math.PI * 2);
                g.fill();

                if (ob.kind === 'tree') {
                    // Lingkaran tanah berlumut & akar pohon menyebar
                    g.fillStyle = '#1c4521';
                    g.beginPath();
                    g.ellipse(ob.x, ob.y + 8, 17, 11, 0, 0, Math.PI * 2);
                    g.fill();

                    // Batang pohon kayu bertekstur hangat
                    g.fillStyle = '#6d4528';
                    g.strokeStyle = '#2d1a0d';
                    g.lineWidth = 1.8;
                    g.beginPath();
                    g.moveTo(ob.x - 10, ob.y + 12);
                    g.quadraticCurveTo(ob.x - 6, ob.y + 2, ob.x - 6, ob.y - 4);
                    g.lineTo(ob.x + 6, ob.y - 4);
                    g.quadraticCurveTo(ob.x + 6, ob.y + 2, ob.x + 10, ob.y + 12);
                    g.closePath();
                    g.fill();
                    g.stroke();

                    // Sorotan cahaya pada kulit kayu
                    g.fillStyle = '#8d5b37';
                    g.fillRect(ob.x - 4, ob.y - 2, 3, 12);
                }
                g.restore();
            }

            terrainChunks.push({ canvas: chunk, ox, oy });
        }
    }
}

// ─── Cache Gambar Minimap Hutan Resolusi Tinggi 3x ────────────
function updateMiniMapCache() {
    const MM_SCALE = 3;
    const w = 148, h = 106;
    miniMapCanvas = document.createElement('canvas');
    miniMapCanvas.width = w * MM_SCALE;
    miniMapCanvas.height = h * MM_SCALE;
    const mctx = miniMapCanvas.getContext('2d');
    mctx.scale(MM_SCALE, MM_SCALE);

    // Lantai hutan zamrud cerah pada minimap
    const bg = mctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.7);
    bg.addColorStop(0, '#2a6633');
    bg.addColorStop(1, '#153b1d');
    mctx.fillStyle = bg;
    mctx.fillRect(0, 0, w, h);

    // Garis jalan setapak & altar tengah pada radar minimap
    mctx.strokeStyle = 'rgba(138, 118, 78, 0.35)';
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(w * 0.1, h * 0.18);
    mctx.lineTo(w * 0.9, h * 0.82);
    mctx.moveTo(w * 0.9, h * 0.18);
    mctx.lineTo(w * 0.1, h * 0.82);
    mctx.stroke();

    mctx.fillStyle = 'rgba(176, 204, 120, 0.25)';
    mctx.beginPath();
    mctx.arc(w / 2, h / 2, 9, 0, Math.PI * 2);
    mctx.fill();

    const tw = w / MAP_COLS;
    const th = h / MAP_ROWS;

    // Gambar posisi pohon & batu hutan dengan jelas di radar
    for (let r = 0; r < MAP_ROWS; r++) {
        for (let c = 0; c < MAP_COLS; c++) {
            if (MAP[r][c] === 1) {
                const cx = (c + 0.5) * tw;
                const cy = (r + 0.5) * th;
                mctx.fillStyle = '#0d2914';
                mctx.beginPath();
                mctx.arc(cx, cy, Math.max(tw, th) * 0.65, 0, Math.PI * 2);
                mctx.fill();

                mctx.fillStyle = '#388e3c';
                mctx.beginPath();
                mctx.arc(cx - 0.3, cy - 0.3, Math.max(tw, th) * 0.42, 0, Math.PI * 2);
                mctx.fill();
            }
        }
    }
}

function generateMap() {
    MAP.length = 0;
    for (let r = 0; r < MAP_ROWS; r++) {
        MAP[r] = [];
        for (let c = 0; c < MAP_COLS; c++) {
            if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) {
                MAP[r][c] = 1;
            } else {
                MAP[r][c] = 0;
            }
        }
    }

    // Pepohonan & ceruk batas pinggir arena hutan
    for (let c = 12; c < MAP_COLS - 12; c += 14) {
        MAP[1][c] = 1;
        MAP[MAP_ROWS - 2][c] = 1;
    }
    for (let r = 8; r < MAP_ROWS - 8; r += 10) {
        MAP[r][1] = 1;
        MAP[r][MAP_COLS - 2] = 1;
    }

    // Gugusan pohon & batu berlumut tersebar di dalam arena
    const spacingX = 8, spacingY = 7;
    for (let r = 4; r < MAP_ROWS - 4; r += spacingY) {
        for (let c = 5; c < MAP_COLS - 5; c += spacingX) {
            const distFromCenter = Math.hypot(c - MAP_COLS / 2, r - MAP_ROWS / 2);
            if (distFromCenter > 4) {
                MAP[r][c] = 1;
                if ((r + c) % 3 === 0) MAP[r][c + 1] = 1;
                else if ((r + c) % 5 === 0) MAP[r + 1][c] = 1;
            }
        }
    }

    buildTerrainChunks();
    updateMiniMapCache();
    initForestAtmosphere();
}

function isWall(x, y) {
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) return true;
    return MAP[r] && MAP[r][c] === 1;
}

function isWallBox(x, y, radius = 14) {
    const m = radius;
    return isWall(x - m, y - m) || isWall(x + m, y - m) ||
           isWall(x - m, y + m) || isWall(x + m, y + m) ||
           isWall(x, y - m) || isWall(x, y + m) ||
           isWall(x - m, y) || isWall(x + m, y);
}

function wallSlide(obj, nx, ny, radius = 14) {
    const m = radius;
    if (!isWallBox(nx, ny, m)) {
        obj.x = nx; obj.y = ny; return true;
    }
    if (!isWallBox(nx, obj.y, m)) {
        obj.x = nx; return true;
    }
    if (!isWallBox(obj.x, ny, m)) {
        obj.y = ny; return true;
    }
    const step = 4;
    if (!isWallBox(obj.x + step, obj.y, m)) { obj.x += step; return true; }
    if (!isWallBox(obj.x - step, obj.y, m)) { obj.x -= step; return true; }
    if (!isWallBox(obj.x, obj.y + step, m)) { obj.y += step; return true; }
    if (!isWallBox(obj.x, obj.y - step, m)) { obj.y -= step; return true; }
    return false;
}

function drawMap() {
    const viewL = camera.x - 60;
    const viewR = camera.x + BASE_W + 60;
    const viewT = camera.y - 60;
    const viewB = camera.y + BASE_H + 60;

    // 1. Tempelkan potongan medan hutan yang sudah di-render sebelumnya
    for (const ch of terrainChunks) {
        if (ch.ox + CHUNK_W < viewL || ch.ox > viewR || ch.oy + CHUNK_H < viewT || ch.oy > viewB) continue;
        ctx.drawImage(ch.canvas, ch.ox, ch.oy, CHUNK_W, CHUNK_H);
    }

    // 2. Animasi rumpun rumput bergoyang lembut & bunga padang rumput
    const windTime = forestTime * 2.2;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.6;
    for (const t of swayingTufts) {
        if (t.x < viewL || t.x > viewR || t.y < viewT || t.y > viewB) continue;
        const sway = Math.sin(windTime + t.phase) * 2.4;
        ctx.strokeStyle = t.color;
        for (let b = 0; b < t.blades; b++) {
            const spread = (b - (t.blades - 1) / 2) * 3.2;
            ctx.beginPath();
            ctx.moveTo(t.x + spread * 0.45, t.y);
            ctx.quadraticCurveTo(
                t.x + spread * 0.7 + sway * 0.4,
                t.y - t.height * 0.55,
                t.x + spread + sway,
                t.y - t.height
            );
            ctx.stroke();
        }
        if (t.flowerColor) {
            ctx.fillStyle = t.flowerColor;
            ctx.beginPath();
            ctx.arc(t.x + sway * 0.9, t.y - t.height - 1, 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffde7';
            ctx.beginPath();
            ctx.arc(t.x + sway * 0.9, t.y - t.height - 1, 0.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 3. Gambar penghalang hutan 2.5D (batu berlumut & mahkota pohon bergoyang)
    for (const ob of mapObstacles) {
        if (ob.x < viewL || ob.x > viewR || ob.y < viewT || ob.y > viewB) continue;

        if (ob.kind === 'boulder') {
            const sp = boulderSprites[ob.variant % boulderSprites.length];
            const sz = 60 * ob.scale;
            ctx.drawImage(sp, ob.x - sz / 2, ob.y - sz / 2, sz, sz);
        } else {
            const sp = treeSprites[ob.variant % treeSprites.length];
            const sz = 92 * ob.scale;
            const swayX = Math.sin(forestTime * 1.6 + ob.swayOffset) * 1.8;
            const swayY = Math.cos(forestTime * 1.1 + ob.swayOffset) * 0.7;
            ctx.drawImage(sp, ob.x - sz / 2 + swayX, ob.y - sz / 2 - 8 + swayY, sz, sz);
        }
    }
}

// ─── Gambar Sinar Matahari, Kunang-Kunang, Daun & Kupu-Kupu ───
function drawForestAtmosphere() {
    const viewL = camera.x - 40;
    const viewR = camera.x + BASE_W + 40;
    const viewT = camera.y - 40;
    const viewB = camera.y + BASE_H + 40;

    ctx.save();

    // 1. Berkas Sinar Matahari Miring Menembus Kanopi Pohon
    for (let i = 0; i < 4; i++) {
        const beamX = camera.x + ((i * 270 + Math.sin(forestTime * 0.35 + i) * 45) % (BASE_W + 180)) - 90;
        const beamTopY = camera.y - 20;
        const beamBotY = camera.y + BASE_H + 20;
        const beamGrad = ctx.createLinearGradient(beamX, beamTopY, beamX + 160, beamBotY);
        beamGrad.addColorStop(0, 'rgba(255, 250, 195, 0.085)');
        beamGrad.addColorStop(0.65, 'rgba(186, 245, 130, 0.035)');
        beamGrad.addColorStop(1, 'rgba(186, 245, 130, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(beamX, beamTopY);
        ctx.lineTo(beamX + 85, beamTopY);
        ctx.lineTo(beamX + 250, beamBotY);
        ctx.lineTo(beamX + 125, beamBotY);
        ctx.closePath();
        ctx.fill();
    }

    // 2. Daun Hutan & Serbuk Sari Emas Melayang
    for (const l of forestLeaves) {
        if (l.x < viewL || l.x > viewR || l.y < viewT || l.y > viewB) continue;
        ctx.save();
        ctx.translate(l.x, l.y);
        if (l.isPollen) {
            ctx.globalAlpha = 0.45 + 0.3 * Math.sin(l.swayPhase * 1.5);
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, l.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.rotate(l.rot);
            ctx.globalAlpha = 0.78;
            ctx.fillStyle = l.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, l.size, l.size * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(20, 60, 20, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(-l.size * 0.7, 0);
            ctx.lineTo(l.size * 0.7, 0);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 3. Kupu-Kupu Hutan Berterbangan
    for (const b of forestButterflies) {
        if (b.x < viewL || b.x > viewR || b.y < viewT || b.y > viewB) continue;
        const wingOpen = 0.25 + 0.75 * Math.abs(Math.sin(b.flapPhase));
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle + Math.PI / 2);

        // Sayap kiri dan kanan kupu-kupu
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#1b2e1b';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(-3.5 * wingOpen, 0, 3.6 * wingOpen, 4.6, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(3.5 * wingOpen, 0, 3.6 * wingOpen, 4.6, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bintik terang pada sayap kupu-kupu
        ctx.fillStyle = b.accent;
        ctx.beginPath();
        ctx.arc(-3.5 * wingOpen, -1, 1.1 * wingOpen, 0, Math.PI * 2);
        ctx.arc(3.5 * wingOpen, -1, 1.1 * wingOpen, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 4. Kunang-Kunang Hutan & Cahaya Roh Bercahaya
    for (const f of forestFireflies) {
        if (f.x < viewL || f.x > viewR || f.y < viewT || f.y > viewB) continue;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
        ctx.globalAlpha = pulse * 0.65;
        ctx.fillStyle = f.glow;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.min(1, pulse * 1.1);
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}
