// ============================================================
//  PASSURA 3D — js/gfx/actors.js
//  Menggambar musuh (instancing) dan penyihir
// ============================================================

const Actors = {};
const TINT = { normal: [1, 1, 1], wet: [0.72, 0.92, 1.25], burn: [1.5, 0.75, 0.5], slow: [0.6, 0.85, 1.5], stun: [1.25, 1.2, 0.6] };

function initActors() {
    for (const type in ENEMY_MODELS) {
        const big = type.startsWith('boss'), cap = big ? 4 : 150, geo = ENEMY_MODELS[type]();
        const im = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); im.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aAnim', im);
        const m = new THREE.InstancedMesh(geo, MAT.wood, cap), o = new THREE.InstancedMesh(geo, big ? MAT.outlineBig : MAT.outline, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceMatrix = m.instanceMatrix;
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = o.frustumCulled = false; m.castShadow = true;
        scene.add(m, o);
        Actors[type] = { m, o, anim: im, cap, n: 0 };
    }
}

// Pajangan di menu utama: penyihir dikepung ukiran hidup
let menuCast = null;
function menuActors() {
    if (!menuCast) menuCast = [['boss_final', -5.4, -1.2], ['goblin', -2.2, 3.2], ['skeleton', -0.4, -5.2], ['wizard', -4.6, -4.4], ['charger', 4.4, -1.4], ['swarm', 1.6, -2.4], ['golem', -4.8, 3.4], ['wraith', 2.6, -4.6]].map(([type, x, z], i) => {
        const t = ENEMY_TYPES[type];
        return { ...t, type, id: i, x: x * U + WORLD_W / 2, y: z * U + WORLD_H / 2, h: 0, angle: Math.atan2(-z, -x), size: 1, born: 1, flash: 0, phase: i, hp: 1, maxHp: 1, stunTimer: 0, burnTimer: 0, slowTimer: 0, chargePrep: 0, chargeActive: 0 };
    });
    for (const e of menuCast) { e.h = groundH(e.x, e.y); e.phase = GFX.t * 4 + e.id * 2; }
    return menuCast;
}

function drawEnemies() {
    for (const k in Actors) Actors[k].n = 0;
    const t = GFX.t, dt = Math.min(0.1, t - gaitT); gaitT = t;
    if (gameState === 'start') { for (const e of menuActors()) drawEnemy(e, t); }
    else {
        const jalan = gameState === 'playing' && dt > 0;
        for (const e of enemies) if (!e.dead) { if (jalan) gait(e, dt); drawEnemy(e, t); }
        for (const s of spells) if (s.kind === 'golem') { if (jalan) gait(s.body, dt); drawEnemy(s.body, t); }
    }
    for (const k in Actors) {
        const A = Actors[k], on = A.n > 0;
        A.m.count = A.o.count = A.n; A.m.visible = on; A.o.visible = on && GFX.level > 0;
        if (!on) continue;
        pushRange(A.m.instanceMatrix, A.n * 16); pushRange(A.m.instanceColor, A.n * 3); pushRange(A.anim, A.n * 4);
    }
}
// Seberapa besar ayunan kaki: mengikuti kecepatan yang sebenarnya, jadi musuh yang diam tidak berjalan di tempat
let gaitT = 0;
const FLYERS = { swarm: 1, wraith: 1 };
function gait(e, dt) {
    const tilt = e.airT > 0 ? 0 : e.chargePrep > 0 ? 0.16 : e.chargeActive > 0 ? -0.18 : e.climbT > 0.2 ? 0.42 : 0; // Ancang-ancang, menerjang, memanjat
    e.tilt = lerp(e.tilt || 0, tilt, 1 - Math.exp(-dt * 16));
    const v = e.gx === undefined ? 0 : Math.hypot(e.x - e.gx, e.y - e.gy) / dt; e.gx = e.x; e.gy = e.y;
    e.gait = lerp(e.gait || 0, FLYERS[e.type] || e.climbT > 0.2 || e.chargePrep > 0 ? 1 : clamp(v / (e.speed * 0.55), 0, 1), 1 - Math.exp(-dt * 9));
}
function drawEnemy(e, t) {
    const A = Actors[e.type];
    if (A.n >= A.cap || !(near(toX(e.x), toZ(e.y), 16) || seen(toX(e.x), e.h + e.tall * 0.5, toZ(e.y), e.tall + 1.5))) return; // Di belakang kamera tidak digambar
    const i = A.n++;
    const ph = e.phase, still = e.stunTimer > 0 || e.fuse > 0, beku = e.frozen > 0, G = e.gait ?? 1;
    const b = e.born < 1 ? 1 + Math.sin(e.born * Math.PI) * 0.25 : 1, grow = smooth(e.born * 1.4) * b;
    let hop = still ? 0 : Math.abs(Math.sin(ph)) * 0.13 * G, lean = (e.tilt || 0) - e.flash * 0.22, roll = beku ? 0 : still ? Math.sin(t * 40) * 0.05 : Math.sin(ph) * 0.09 * G, sy = still ? 1 : 1 + Math.sin(t * 2.6 + e.id) * 0.018 * (1 - G), flip = 0;
    if (e.type === 'swarm') { hop = 0.25 + Math.sin(e.phase * 0.6) * 0.22; roll = 0; }
    else if (e.type === 'wraith') { hop = 0.2 + Math.sin(t * 2.6 + e.id) * 0.13; roll = Math.sin(t * 1.7 + e.id) * 0.08; }
    else if (e.type === 'toad') hop *= 3;
    else if (e.type === 'golem' || e.isBoss) { roll *= 0.5; hop *= 0.8; }
    if (e.chargePrep > 0) { hop = 0; roll = Math.sin(t * 50) * 0.06; }
    if (e.climbT > 0.2) { roll = Math.sin(t * 14 + e.id) * 0.16; hop = 0; } // Merayap di dinding batu
    if (e.castT > 0) { lean += Math.sin(e.castT * Math.PI) * 0.2; sy += Math.sin(e.castT * Math.PI) * 0.1; }
    if (e.airT > 0) { flip = smooth(1 - e.airT / e.airMax) * 6.2832 * (e.id % 2 ? 1 : -1); roll = flip; lean = 0; hop = 0; } // Satu putaran penuh, tepat tegak saat mendarat
    const s = e.size * grow * (e.isBoss ? 1 : 1.14);
    let X = toX(e.x), Y = e.h + hop * e.size - (1 - smooth(e.born * 1.4)) * 0.6, Z = toZ(e.y);
    if (flip) { const H = e.tall * 0.5, side = Math.sin(flip) * H; Y += H * (1 - Math.cos(flip)); X -= Math.sin(-e.angle) * side; Z -= Math.cos(-e.angle) * side; } // Berputar di pinggang, bukan di kaki
    _o.m.compose(_o.p.set(X, Y, Z), _o.q.setFromEuler(_o.e.set(roll, -e.angle, lean)), _o.s.set(s, s * sy, s));
    _o.m.toArray(A.m.instanceMatrix.array, i * 16);
    const an = A.anim.array, q4 = i * 4; an[q4] = ph; an[q4 + 1] = still ? 0 : G; an[q4 + 2] = e.flash * 0.85; an[q4 + 3] = 0;
    const c = e.frozen > 0 ? TINT.slow : still ? TINT.stun : e.slowTimer > 0 && e.slowFactor < 0.95 ? TINT.slow : e.burnTimer > 0 ? TINT.burn : e.wet > 0 ? TINT.wet : TINT.normal;
    const ic = A.m.instanceColor.array, q3 = i * 3; ic[q3] = c[0]; ic[q3 + 1] = c[1]; ic[q3 + 2] = c[2];
    drawEnemyExtras(e, t);
}

function drawEnemyExtras(e, t) {
    const x = toX(e.x), z = toZ(e.y), r = e.radius;
    if (!GFX.level) decalDisc(e.x, e.y, r * 1.05, '#000000', 0.35, 0, 10);
    if (e.isElite) {
        decal(e.x, e.y, r * 1.35, r * 1.6, '#ffc83d', 0.85, 0.2, 18);
        glow(x, e.h + e.tall * 0.6, z, 2.4, '#ffb52e', 0.16);
        put('oct*', x, e.h + e.tall + 0.35 + Math.sin(t * 4 + e.id) * 0.07, z, 0.12, 0.2, 0.12, '#ffd84a', t * 2);
    }
    if (e.shieldElement) {
        const c = ELEMENTS[e.shieldElement].color;
        const q = e.isBoss ? 3.4 : 1, n = e.isBoss ? 5 : 3;
        for (let k = 0; k < n; k++) { const a = t * 2.2 / q ** 0.5 + k / n * 6.283; put('oct*', x + Math.cos(a) * 0.95 * q, e.h + q + Math.sin(t * 3 + k) * 0.15, z + Math.sin(a) * 0.95 * q, 0.12 * q, 0.2 * q, 0.12 * q, c, a); }
        glow(x, e.h + q, z, 2.4 * q, c, 0.2);
    }
    if (e.frozen > 0) put('box~', x, e.h + e.tall * 0.5, z, e.radius / U * 2.3, e.tall * 1.1, e.radius / U * 2.3, '#bfeaff', e.id);
    else if (e.stunTimer > 0) for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.094; put('oct*', x + Math.cos(a) * 0.4 * e.size, e.h + e.tall + 0.15, z + Math.sin(a) * 0.4 * e.size, 0.08, 0.08, 0.08, '#ffe77a', a); }
    if (e.burnTimer > 0) glow(x + Math.sin(t * 13 + e.id) * 0.15, e.h + e.tall * 0.6, z, 1.7, '#ff7a2d', 0.3);
    if (e.wet > 0) for (let k = 0; k < 2; k++) { const q = (t * 1.1 + k * 0.5 + e.id * 0.37) % 1, a = e.id + k * 3.1; put('oct*', x + Math.cos(a) * 0.4 * e.size, e.h + e.tall * (1 - q), z + Math.sin(a) * 0.4 * e.size, 0.05, 0.11, 0.05, '#8fd3ff'); }
    if (e.chargePrep > 0) { const L = e.isBoss ? 480 : 300; decalLine(e.x, e.y, e.x + Math.cos(e.chargeAngle) * L, e.y + Math.sin(e.chargeAngle) * L, e.isBoss ? 92 : 40, '#ff3b22', 0.75 * (1 - e.chargePrep), e.isBoss ? 0.35 : 0.05); }
    if (e.fuse > 0) { decal(e.x, e.y, 88, 95, '#ff3b22', 0.9, 0.9, 26); decalDisc(e.x, e.y, 95 * (1 - e.fuse / 0.6), '#ff5a36', 0.2, 0.5, 22); }
    if (e.type === 'imp') glow(x, e.h + 1.3, z, 1.8, '#ff7a2d', 0.4);
    if (e.type === 'wizard') glow(x + Math.cos(e.angle + 0.96) * 0.6, e.h + 1.9, z + Math.sin(e.angle + 0.96) * 0.6, 1.1 + (e.castT || 0), '#d77bff', 0.55);
    if (e.isBoss) {
        glow(x, e.h + e.tall * 0.55, z, 7, e.color, 0.16 + Math.sin(t * 3) * 0.04);
        decal(e.x, e.y, r * 1.25, r * 1.5, e.color, 0.6, 0, 26);
        if (e.phaseB > 1) { decal(e.x, e.y, r * 1.5, r * (1.9 + Math.sin(t * 9) * 0.12), '#ff3b22', 0.3 * e.phaseB - 0.2, 0, 26); if (Math.random() < 0.2 * (e.phaseB - 1)) spawnFire(e.x + rng(-r, r), e.y + rng(-r, r), 1); }
        // Zirah granit terlihat mengitari badan selama belum basah
        if (e.type === 'boss_earth' && !(e.wet > 0)) for (let k = 0; k < 7; k++) { const a = t * 0.9 + k * 0.898; put('ico', x + Math.cos(a) * 2.6, e.h + 1.6 + (k % 3) * 1.1, z + Math.sin(a) * 2.6, 0.5, 0.62, 0.34, '#8a7a68', -a); }
        if (e.pull > 0) for (let k = 0; k < 4; k++) { const q = 1 - (t * 0.9 + k * 0.25) % 1; decal(e.x, e.y, 560 * q * 0.95, 560 * q, '#7cc4ff', 0, (1 - q) * 0.8, 44); }
    }
}

// ─── Penyihir ────────────────────────────────────────────────
const Hero = {};
function initHero() { Hero.v = new THREE.Vector3(); Hero.lag = 0; buildHero(HERO().id); }
function buildHero(id) {
    if (Hero.id === id) return;
    if (Hero.g) { scene.remove(Hero.g); Hero.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    Hero.id = id;
    const c = HEROES[id].look, g = Hero.g = new THREE.Group(), body = Hero.body = new THREE.Group();
    Hero.wide = { terra: 1.16, volt: 0.93 }[id] || 1;
    const part = (geo, parent, x, y, z) => {
        const pv = new THREE.Group(); pv.position.set(x, y, z);
        const m = new THREE.Mesh(geo, MAT.player), o = new THREE.Mesh(geo, MAT.outline); m.castShadow = true;
        pv.add(m, o); parent.add(pv); return pv;
    };
    part(WITCH.body(c), body, 0, 0, 0);
    Hero.head = part(WITCH.head(c, id), body, 0, 1.24, 0);
    Hero.l1 = part(WITCH.leg(), g, 0, 0.46, 0.15); Hero.l2 = part(WITCH.leg(), g, 0, 0.46, -0.15);
    Hero.aR = part(WITCH.arm(c), body, 0.02, 1.12, 0.34); Hero.aL = part(WITCH.arm(c), body, 0.02, 1.12, -0.34);
    Hero.staff = part(WITCH.staff(), Hero.aR, 0.02, -0.5, 0.02);
    Hero.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); Hero.orb.position.y = 1.15; Hero.staff.add(Hero.orb);
    // Jubah bermotif matahari, melambai mengikuti gerak
    Hero.capeG = new THREE.PlaneGeometry(0.95, 1.12, 5, 7);
    const cm = new THREE.MeshLambertMaterial({ map: TEX.capes[id], side: THREE.DoubleSide });
    Hero.cape = new THREE.Mesh(Hero.capeG, cm); Hero.cape.castShadow = true; body.add(Hero.cape);
    g.add(body); scene.add(g);
}

function drawHero(dt) {
    const p = player, t = GFX.t, H = Hero, menu = gameState === 'start';
    if (menu) { Object.assign(p, { x: WORLD_W / 2, y: WORLD_H / 2, z: groundH(WORLD_W / 2, WORLD_H / 2) + 0.05, face: 1.1 + Math.sin(t * 0.5) * 0.25, grounded: true, moveBlend: 0, vx: 0, vy: 0 }); const k = HERO().el; p.queue = [k, k, k]; }
    const blink = p.invincible > 0 && p.dashTimer <= 0 && p.hurtFlash > 0 && Math.floor(t * 18) % 2;
    const w = Math.sin(p.walkPhase), mv = p.moveBlend, air = !p.grounded, spd = Math.hypot(p.vx, p.vy) / p.speed;
    H.g.position.set(toX(p.x), p.z + Math.abs(w) * 0.07 * mv, toZ(p.y));
    H.g.rotation.y = -p.face;
    const sq = p.landT || 0, st = air ? clamp(p.vz * 0.012, -0.08, 0.12) : 0;
    H.g.scale.set(1.12 * H.wide * (1 + sq * 0.16 - st), 1.12 * (1 - sq * 0.2 + st), 1.12 * H.wide * (1 + sq * 0.16 - st));
    const lean = p.dashTimer > 0 ? 0.6 : 0.16 * Math.min(1, spd) * (p.castAnim > 0.05 ? 0.3 : 1);
    H.body.rotation.z = lerp(H.body.rotation.z, -lean, 1 - Math.exp(-dt * 14));
    H.body.rotation.x = w * 0.05 * mv;
    const lunak = 1 - Math.exp(-dt * 17), pose = (o, f, v) => { o.rotation[f] = lerp(o.rotation[f], v, lunak); }; // Peralihan lari, lompat, dan mendarat tidak menyentak
    const dash = p.dashTimer > 0, miring = -H.body.rotation.z; // Pinggul ikut condong supaya kaki tidak lepas dari badan
    for (const l of [H.l1, H.l2]) l.position.set(Math.sin(miring) * 0.46, Math.cos(miring) * 0.46, l.position.z);
    pose(H.l1, 'z', dash ? -0.45 : air ? 0.7 : w * 0.85 * mv); pose(H.l2, 'z', dash ? -0.95 : air ? -0.45 : -w * 0.85 * mv);
    const c = p.castAnim, thrust = Math.sin(Math.min(1, c * 1.15) * Math.PI) * 1.0;
    pose(H.aR, 'z', 0.55 + thrust * 1.15 - (air ? 0.2 : 0) + w * 0.18 * mv); H.aR.rotation.x = -0.12;
    pose(H.staff, 'z', -0.55 - thrust * 0.75);
    pose(H.aL, 'z', air ? 1.7 : -w * 0.7 * mv); pose(H.aL, 'x', air ? -0.9 : 0.12);
    H.head.rotation.x = Math.sin(t * 1.7) * 0.03; H.head.rotation.z = lean * 0.6 + Math.sin(t * 2.1) * 0.02;
    MAT.player.emissive.setRGB(blink ? 0.7 : 0, blink ? 0.15 : 0, blink ? 0.1 : 0);

    // Jubah
    const a = H.capeG.attributes.position, flow = clamp(spd * 0.75 + (p.dashTimer > 0 ? 0.7 : 0) + (air ? clamp(-p.vz * 0.05, -0.1, 0.5) : 0), 0, 1.4);
    H.lag = lerp(H.lag, flow, 1 - Math.exp(-dt * 7));
    for (let i = 0; i < a.count; i++) {
        const u = (i % 6) / 5 - 0.5, v = Math.floor(i / 6) / 7;
        const out = 0.3 + v * 0.16 + H.lag * v * 0.95 + Math.sin(t * 7 - v * 4 + u * 2.4) * (0.03 + H.lag * 0.07) * v;
        a.setXYZ(i, -out + Math.abs(u) * 0.16 * (1 - v * 0.5), 1.2 - v * (1.0 - H.lag * 0.42), u * (0.58 + v * 0.62));
    }
    a.needsUpdate = true; H.capeG.computeVertexNormals();

    // Kristal tongkat memancarkan warna elemen terakhir
    const q = p.queue, col = q.length ? ELEMENTS[q[q.length - 1]].color : '#ffd84a';
    H.orb.material.color.set(col);
    H.g.updateMatrixWorld(true); H.orb.getWorldPosition(H.v);
    glow(H.v.x, H.v.y, H.v.z, 1.2 + q.length * 0.45 + thrust * 1.6, col, 0.6);
    // Elemen racikan mengorbit di atas kepala
    q.forEach((k, i) => {
        const an = t * 2.4 + i * 2.094, x = toX(p.x) + Math.cos(an) * 0.62, z = toZ(p.y) + Math.sin(an) * 0.62, y = p.z + 2.35 + Math.sin(t * 3 + i) * 0.06;
        put('oct*', x, y, z, 0.13, 0.18, 0.13, ELEMENTS[k].glow, an); glow(x, y, z, 1.15, ELEMENTS[k].color, 0.7);
    });
    if (p.guardT > 0) for (let i = 0; i < 6; i++) { const a = t * 1.6 + i * 1.047; put('ico', toX(p.x) + Math.cos(a) * 1.15, p.z + 0.9 + (i % 2) * 0.5, toZ(p.y) + Math.sin(a) * 1.15, 0.24, 0.32, 0.18, '#a58a62', -a); }
    if (p.shield > 0) put('ball~', toX(p.x), p.z + 0.95, toZ(p.y), 1.05, 1.2, 1.05, '#f3e9d2');
    if (!GFX.level || air) decalDisc(p.x, p.y, 17, '#000000', 0.4, 0, 14);
    if (p.dashTimer > 0) { const X = toX(p.x), Z = toZ(p.y); for (const h of [0.5, 1.0, 1.5]) ribbon([X, p.z + h, Z, X - p.dashDirX * 2.6, p.z + h, Z - p.dashDirY * 2.6], 0.34, 0, '#ffd98a', 0.5, 0); }
}
