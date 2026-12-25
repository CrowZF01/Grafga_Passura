// ============================================================
//  PASSURA 3D — js/gfx/scenery.js
//  Membangun tampilan dunia dari data world.js
// ============================================================

const Scn = { pots: null };
const MODEL = {}; // Model dirakit sekali lalu dipakai ulang di semua peta
const model = (k, fn) => { if (!MODEL[k]) { MODEL[k] = fn(); MODEL[k].userData.keep = true; } return MODEL[k]; };

function instanced(geo, mat, list, fn, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    m.count = list.length; m.castShadow = shadow; m.receiveShadow = false; m.frustumCulled = false;
    const o = new THREE.Object3D();
    list.forEach((it, i) => { fn(o, it, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    GFX.world.add(m);
    return m;
}

// Empat panel ukiran di sekeliling badan tongkonan
function wallPanels() {
    const pos = [], nor = [], uv = [];
    for (const [w, x, z, ry] of [[4.2, 0, 1.17, 0], [4.2, 0, -1.17, Math.PI], [2.2, 2.17, 0, Math.PI / 2], [2.2, -2.17, 0, -Math.PI / 2]]) {
        const g = new THREE.PlaneGeometry(w, 1.6).rotateY(ry).translate(x, 2.66, z).toNonIndexed();
        pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
}
// Benda di kawah bara digelapkan menjadi batu obsidian
const OBSIDIAN = new THREE.Color('#5a4650'), PUTIH = new THREE.Color('#ffffff');
const bara = it => it.bara ? OBSIDIAN : PUTIH;

function buildScenery() {
    if (GFX.world) {
        scene.remove(GFX.world);
        GFX.world.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    }
    Flock.all.length = 0; GFX.shadowNow = true;
    const W = GFX.world = new THREE.Group(); scene.add(W);
    Scn.grass = [];
    buildTerrain(W);
    buildFlora(W);
    buildBackdrop(W);

    // Pelataran matahari di tengah dunia
    const plaza = new THREE.Mesh(model('plaza', () => new THREE.CircleGeometry(6.4, 48)), Scn.plazaMat || (Scn.plazaMat = new THREE.MeshLambertMaterial({ map: TEX.plaza, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = groundH(WORLD_W / 2, WORLD_H / 2) + 0.05; plaza.receiveShadow = true; W.add(plaza);

    // Tongkonan: satu gambar untuk semua badan, satu untuk semua dinding ukir
    const hp = (o, h) => { o.position.set(toX(h.x), groundH(h.x, h.y) - 0.05, toZ(h.y)); o.rotation.set(0, -h.angle, 0); o.scale.setScalar(h.s); };
    const SOLID = { receive: true };
    new Flock(model('rumah', tongkonanModel), MAT.house, props.houses, hp, SOLID);
    new Flock(model('panel', wallPanels), Scn.wallMat || (Scn.wallMat = new THREE.MeshLambertMaterial({ map: TEX.wall })), props.houses, hp, { shadow: false });

    // Pijakan & pilar tebing, pagar, lampu, orang-orangan sawah
    const TU = TILE / U;
    for (let k = 0; k < 3; k++) new Flock(model('blok' + k, () => blockModel(k)), MAT.rock, props.blocks.filter(b => b.kind === k), (o, b) => { o.position.set(toX(b.x), groundH(b.x, b.y) - 0.3, toZ(b.y)); o.rotation.set(0, 0, 0); o.scale.set(b.w * TU, b.top + 0.3, b.h * TU); }, SOLID);
    new Flock(model('pilar', pillarModel), MAT.pillar, props.pillars, (o, p) => { o.position.set(toX(p.x), groundH(p.x, p.y) - 0.3, toZ(p.y)); o.rotation.set(0, p.rot, 0); o.scale.set(p.s, p.h, p.s); }, { receive: true, tint: bara });
    new Flock(model('pagar', fenceModel), MAT.rock, props.fences, (o, p) => { o.position.set(toX(p.x), groundH(p.x, p.y) - 0.04, toZ(p.y)); o.rotation.set(0, -p.rot, 0); o.scale.setScalar(1.02); }, SOLID);
    for (const l of props.lamps) l.h = groundH(l.x, l.y);
    new Flock(model('lampu', lampModel), MAT.lamp, props.lamps, (o, p, i) => { o.position.set(toX(p.x), p.h, toZ(p.y)); o.rotation.set(0, i * 1.7, 0); o.scale.setScalar(1); p.a = i * 1.7; });
    new Flock(model('orang', scareModel), MAT.lamp, props.scare, (o, p) => { o.position.set(toX(p.x), groundH(p.x, p.y) - 0.1, toZ(p.y)); o.rotation.set(0, p.rot, 0); o.scale.setScalar(1.05); });

    ROCK_MODELS.forEach((mk, k) => {
        new Flock(model('batu' + k, mk), MAT.rock, props.rocks.filter(r => r.kind === k), (o, r) => { o.position.set(toX(r.x), groundH(r.x, r.y) - 0.05, toZ(r.y)); o.rotation.set(0, k ? Math.round(r.rot) * 0.16 : r.rot, 0); o.scale.set(1, r.top, 1); }, { receive: true, tint: bara });
    });
    Scn.pots = new Flock(model('kendi', potModel), MAT.rock, props.pots, (o, p) => { o.position.set(toX(p.x), groundH(p.x, p.y), toZ(p.y)); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); }, { far: 62 });

    readView();
    syncScenery(0);
}

function buildTerrain(W) {
    let pos = [], col = []; const C = h => new THREE.Color(h), c = C('#fff'), t = C('#fff');
    const G1 = C('#79b347'), G2 = C('#4c9650'), G3 = C('#a7c552'), CLAY = C('#a4512f'), CLAY2 = C('#c9743f'), PATH = C('#d8ab6a'), ROCK = C('#6f6a62');
    const PADI = C('#6fbf3f'), PADI2 = C('#8fd04a'), EMAS = C('#e0b83f'), LUMPUR = C('#6a5638'), PEMATANG = C('#9a7a45');
    const KAMP = C('#b98d55'), KAMP2 = C('#9fa04c'), TB1 = C('#8d9a62'), TB2 = C('#a8a08f'), TB3 = C('#7a7469'), BATU = C('#c2b291');
    const BASAL = C('#4a3f45'), BASAL2 = C('#6a5757'), ABU = C('#8a7772'), PIJAR = C('#c2431c'), JALAN = C('#9a7f6c');

    // Bayangan halus: sudut cekung dan tanah di dekat benda tinggi lebih gelap
    const ao = new Float32Array(VN * VN).fill(1);
    for (let r = 1; r < VN - 1; r++) for (let k = 1; k < VN - 1; k++) {
        const i = r * VN + k;
        const cav = (heights[i - 1] + heights[i + 1] + heights[i - VN] + heights[i + VN]) / 4 - heights[i];
        let near = 0;
        for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) { const R = r + a, K2 = k + b; if (MAP[R] && MAP[R][K2]) near += Math.min(1, TOP[R][K2] / 2.5) * (a >= -1 && a < 1 && b >= -1 && b < 1 ? 1 : 0.35); }
        ao[i] = clamp(1 - Math.max(0, cav) * 0.75 + Math.max(0, -cav) * 0.22, 0.6, 1.12) * (1 - Math.min(0.36, near * 0.13));
    }
    const tri = (c0, r0, c1, r1, c2, r2) => {
        const I = [r0 * VN + c0, r1 * VN + c1, r2 * VN + c2], P = [[c0, r0], [c1, r1], [c2, r2]].map(([a, b], q) => [toX(a * TILE), heights[I[q]], toZ(b * TILE)]);
        const ys = P.map(p => p[1]), slope = (Math.max(...ys) - Math.min(...ys)) / 1.25;
        const mx = (c0 + c1 + c2) / 3, my = (r0 + r1 + r2) / 3, n = vnoise(mx * 0.16 + 90, my * 0.16), j = hash2(c0 * 3 + r1, r0 * 5 + c2), R = regionLook(mx, my);
        c.copy(G2).lerp(G1, smooth(n * 1.5 - 0.2)).lerp(G3, smooth(n * 2.4 - 1.35) * 0.85);
        if (R[1] > 0) c.lerp(t.copy(KAMP).lerp(KAMP2, smooth(n * 2.2 - 0.9)), R[1] * 0.85);
        if (R[2] > 0) c.lerp(t.copy(TB1).lerp(TB2, smooth(n * 1.9 - 0.45)), R[2] * 0.9);
        if (R[0] > 0) c.lerp(t.copy(G1).lerp(G3, 0.5), R[0] * 0.5);
        if (R[3] > 0) c.lerp(t.copy(BASAL).lerp(BASAL2, smooth(n * 1.8 - 0.3)).lerp(ABU, smooth(n * 2.6 - 1.7)), R[3] * 0.96);
        const f = I.map(q => field[q]), all = v => f[0] === v && f[1] === v && f[2] === v;
        if (all(1)) c.copy(LUMPUR); else if (all(2)) c.copy(PADI).lerp(PADI2, j); else if (all(3)) c.copy(EMAS).lerp(PADI2, j * 0.25); else if (f.includes(4)) c.lerp(PIJAR, 0.8); else if (f.some(Boolean)) c.lerp(PEMATANG, 0.55);
        if (slope > 0.3) c.lerp(R[3] > 0.5 ? t.copy(BASAL).multiplyScalar(0.75) : R[2] > 0.5 ? t.copy(TB3).lerp(TB2, j) : t.copy(CLAY).lerp(CLAY2, j), smooth((slope - 0.3) / 0.25));
        const p = (pathMask[I[0]] + pathMask[I[1]] + pathMask[I[2]]) / 3;
        if (p > 0.12) c.lerp(R[1] > 0.5 ? t.copy(BATU).multiplyScalar(0.86 + (Math.floor(mx) + Math.floor(my)) % 2 * 0.14 + j * 0.08) : R[3] > 0.5 ? JALAN : PATH, smooth((p - 0.1) * 1.8) * 0.92);
        const e = Math.min(mx, my, MAP_COLS - mx, MAP_ROWS - my);
        if (e < 5) c.lerp(ROCK, smooth((5 - e) / 5) * 0.6);
        const k = 0.94 + j * 0.12;
        P.forEach((q, z) => { const a = ao[I[z]] * k; pos.push(q[0], q[1], q[2]); col.push(c.r * a, c.g * a, c.b * lerp(1, a, 0.86)); }); // Bayangan sedikit kebiruan
    };
    // Tanah dipotong per petak besar: yang di belakang kamera tidak ikut digambar
    const S = 28;
    for (let R = 0; R < MAP_ROWS; R += S) for (let K = 0; K < MAP_COLS; K += S) {
        pos = []; col = [];
        for (let r = R; r < Math.min(R + S, MAP_ROWS); r++) for (let k = K; k < Math.min(K + S, MAP_COLS); k++) { tri(k, r, k, r + 1, k + 1, r); tri(k + 1, r, k, r + 1, k + 1, r + 1); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, MAT.terrain); m.receiveShadow = true; m.renderOrder = 20; W.add(m);
    }

    // Permukaan air sawah dan lava
    for (const [v, mat, up] of [[1, waterMat, 0.1], [4, lavaMat, 0.16]]) {
        const wp = [];
        for (let r = 1; r < MAP_ROWS - 1; r++) for (let k = 1; k < MAP_COLS - 1; k++) if (cellIs(k, r, v)) {
            const i = r * VN + k, a = heights[i] + up, b = heights[i + 1] + up, d = heights[i + VN] + up, e = heights[i + VN + 1] + up, x0 = toX(k * TILE), x1 = toX((k + 1) * TILE), z0 = toZ(r * TILE), z1 = toZ((r + 1) * TILE);
            wp.push(x0, a, z0, x0, d, z1, x1, b, z0, x1, b, z0, x0, d, z1, x1, e, z1);
        }
        if (!wp.length) continue;
        const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
        const wm = new THREE.Mesh(wg, mat); wm.renderOrder = 1; W.add(wm);
    }
}

function buildFlora(W) {
    TREE_MODELS.forEach((mk, k) => new Flock(model('pohon' + k, mk), MAT.tree, props.trees.filter(t => t.kind === k), (o, t) => { o.position.set(toX(t.x), groundH(t.x, t.y) - 0.15, toZ(t.y)); o.rotation.set(0, t.rot, 0); o.scale.set(t.s, t.s * (0.9 + (t.rot % 1) * 0.25), t.s); }));

    const up = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; };
    // Rumput dibagi per petak besar supaya yang jauh tidak digambar
    const bladeTri = (x, z, h, lean, a) => { const g = new THREE.BufferGeometry(), c = Math.cos(a) * 0.05, n = Math.sin(a) * 0.05; g.setAttribute('position', new THREE.Float32BufferAttribute([x - c, 0, z - n, x + c, 0, z + n, x + n * lean * 6, h, z - c * lean * 6], 3)); return g; };
    const blade = model('rumput', () => assemble([[bladeTri(0, 0, 0.52, 0.2, 0.3), '#a5d65a', { grad: '#4c9650' }], [bladeTri(0.11, 0.06, 0.4, 0.5, 1.4), '#8cc850', { grad: '#4c9650' }], [bladeTri(-0.09, -0.06, 0.38, -0.5, 2.5), '#bfe26a', { grad: '#4c9650' }], [bladeTri(0.02, -0.1, 0.32, 0.6, 0.9), '#9ad055', { grad: '#4c9650' }]]));
    up(blade); // Terangnya menyatu dengan tanah
    const flower = model('bunga', () => assemble([[cyl(0.018, 0.018, 0.4, 3), '#4c9650', { p: [0, 0.2, 0] }], [new THREE.OctahedronGeometry(0.1), '#ffffff', { p: [0, 0.44, 0], s: [1, 0.6, 1] }], [ico(0.045), '#f0b02c', { p: [0, 0.5, 0] }]]));
    const shroom = model('jamur', () => assemble([[cyl(0.05, 0.07, 0.24, 5), '#f7ecd2', { p: [0, 0.12, 0] }], [cone(0.18, 0.2, 7), '#d8402c', { p: [0, 0.3, 0] }], [ico(0.035), '#fff', { p: [0.08, 0.32, 0.05] }], [ico(0.03), '#fff', { p: [-0.05, 0.33, -0.08] }]]));
    const grassMat = Scn.grassMat || (Scn.grassMat = seeThrough(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.16));
    const total = Math.round([5500, 11000, 19000][GFX.level] * (MAP_COLS / 124) ** 2), N = Math.round(MAP_COLS / 18), cells = Array.from({ length: N * N }, () => ({ g: [], p: [], q: [] })), kembang = [], jamur = [];
    for (let i = 0; i < total; i++) {
        const x = rng(4 * TILE, WORLD_W - 4 * TILE), y = rng(4 * TILE, WORLD_H - 4 * TILE);
        const c = (x / TILE) | 0, r = (y / TILE) | 0;
        const RW = regionLook(c, r);
        if (field[r * VN + c] || (RW[1] > 0.5 && Math.random() < 0.72) || (RW[2] > 0.5 && Math.random() < 0.5) || (RW[3] > 0.4 && Math.random() < 0.97)) continue;
        if (MAP[r][c] || pathMask[r * VN + c] > 0.25 || Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 225) continue;
        const slope = Math.abs(groundH(x + 14, y) - groundH(x - 14, y)) + Math.abs(groundH(x, y + 14) - groundH(x, y - 14));
        if (slope > 0.4) continue;
        const cl = cells[Math.floor(y / WORLD_H * N) * N + Math.floor(x / WORLD_W * N)], k = Math.random();
        (k < 0.9 ? cl.g : k < 0.975 ? kembang : jamur).push([x, y]);
    }
    // Rumpun padi berbaris rapi mengikuti petaknya
    const padi = c1 => assemble([[bladeTri(0, 0, 0.62, 0.3, 0.3), c1, { grad: '#4f9a3a' }], [bladeTri(0.06, 0.05, 0.56, 0.5, 1.5), c1, { grad: '#4f9a3a' }], [bladeTri(-0.06, -0.04, 0.54, -0.5, 2.6), c1, { grad: '#4f9a3a' }]]);
    const hijau = model('padi', () => up(padi('#a5e05a'))), emas = model('emas', () => up(padi('#f2cf55'))), rows = [1, 2, 3][GFX.level];
    for (let r = 4; r < MAP_ROWS - 4; r++) for (let c = 4; c < MAP_COLS - 4; c++) {
        const i = r * VN + c, f = field[i]; if (f < 1 || f > 3 || MAP[r][c] || field[i + 1] !== f || field[i + VN] !== f || field[i + VN + 1] !== f) continue;
        const cl = cells[Math.floor(r / MAP_ROWS * N) * N + Math.floor(c / MAP_COLS * N)], n = f === 1 ? (hash2(c, r) < 0.4 ? 1 : 0) : rows;
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) (f === 3 ? cl.q : cl.p).push([(c + (a + 0.5) / n + rng(-0.05, 0.05)) * TILE, (r + (b + 0.5) / n + rng(-0.05, 0.05)) * TILE]);
    }
    const petal = ['#ffffff', '#ffd84a', '#ff8a6b', '#c9a2ff', '#ffb0cf'], cc = new THREE.Color();
    const tanam = (o, p, a, b) => { o.position.set(toX(p[0]), groundH(p[0], p[1]) - 0.02, toZ(p[1])); o.rotation.set(0, Math.random() * 6.28, 0); o.scale.setScalar(rng(a, b)); };
    for (const cl of cells) for (const [list, geo, lo, hi] of [[cl.g, blade, 0.75, 1.5], [cl.p, hijau, 0.95, 1.35], [cl.q, emas, 0.75, 1.5]]) {
        if (!list.length) continue;
        for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; } // Diacak supaya penipisan merata
        const m = instanced(geo, grassMat, list, (o, p) => tanam(o, p, lo, hi), false);
        m.computeBoundingSphere(); m.frustumCulled = true; m.userData.n = list.length; Scn.grass.push(m);
    }
    new Flock(flower, grassMat, kembang, (o, p) => tanam(o, p, 0.75, 1.5), { shadow: false, far: 46, tint: () => cc.set(pick(petal)) });
    new Flock(shroom, grassMat, jamur, (o, p) => tanam(o, p, 0.75, 1.5), { shadow: false, far: 46 });
}

function buildBackdrop(W) {
    // Pegunungan di kejauhan
    const parts = [];
    for (let i = 0; i < 26; i++) {
        const a = i / 26 * 6.283 + hash2(i, 3) * 0.2, d = MAP_COLS * 0.66 + 14 + hash2(i, 9) * 26, h = 24 + hash2(i, 5) * 30;
        parts.push([cone(17 + hash2(i, 7) * 14, h, 5), mapCfg.id === 'bara' ? '#5a3a44' : '#5f8f86', { p: [Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d], r: [0, i, 0], grad: mapCfg.id === 'bara' ? '#8a3a2c' : '#3f7a63' }]);
    }
    const m = new THREE.Mesh(assemble(parts, 0.05), Scn.hillMat || (Scn.hillMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, fog: false }))); m.renderOrder = -5; W.add(m);
    // Awan low-poly
    const cg = model('awan', () => assemble([[ico(1.6, 1), '#ffffff', { p: [0, 0, 0], s: [1.9, 0.6, 1], grad: '#c9dfe6' }], [ico(1.1, 1), '#ffffff', { p: [2.7, -0.3, 0.3], s: [1.7, 0.55, 1], grad: '#c9dfe6' }], [ico(1.0, 1), '#ffffff', { p: [-2.7, -0.3, -0.2], s: [1.8, 0.5, 1], grad: '#c9dfe6' }]]));
    const list = Array.from({ length: 22 }, (_, i) => ({ a: i / 22 * 6.28, d: 45 + hash2(i, 1) * 70, h: 34 + hash2(i, 2) * 18, s: 1.6 + hash2(i, 4) * 2.6 }));
    Scn.clouds = instanced(cg, Scn.cloudMat || (Scn.cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, fog: false })), list, (o, c) => { o.position.set(Math.cos(c.a) * c.d, c.h, Math.sin(c.a) * c.d); o.scale.setScalar(c.s); o.rotation.y = -c.a; }, false);
}

function syncScenery(dt) {
    // Rumput menipis makin jauh, lalu hilang sebelum tertelan kabut
    for (const m of Scn.grass) {
        const b = m.boundingSphere, d = Math.hypot(b.center.x - cam.position.x, b.center.z - cam.position.z) - b.radius;
        m.visible = d < 52; m.count = Math.ceil(m.userData.n * clamp(1.15 - d / 60, 0.3, 1));
    }
    if (Scn.clouds) Scn.clouds.rotation.y += dt * 0.004;
    for (let i = 0; i < props.pots.length; i++) if (props.pots[i].broken) Scn.pots.hide(i);
    for (const f of Flock.all) f.cull();
    drawChests(); drawAltars();
}

// Peti dan altar digambar lewat kuas instan: satu gambar untuk semuanya
function initProps() {
    const white = (k, geo, mat, cap, shadow) => { SHAPES[k] = new Batch(geo, mat, cap, shadow); };
    white('peti', chestBody(), MAT.rock, 80, true); white('tutup', chestLid(), MAT.rock, 80, true);
    white('pita', new THREE.PlaneGeometry(1.06, 0.42).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: TEX.chest }), 80);
    for (const k of ['berkah', 'rakus', 'tantangan']) {
        const t = k === 'berkah', gd = k === 'rakus';
        white('altar_' + k, assemble([[box(1.0, 0.35, 1.7), '#5f574d', { p: [0, 0.15, 0] }], [box(0.55, 2.7, 1.3), t ? '#4a423b' : gd ? '#8a5a12' : '#5b1d15', { p: [0, 1.6, 0], grad: '#2b2420' }], [cone(0.7, 0.6, 4), t ? '#e8a92c' : '#231713', { p: [0, 3.2, 0], r: [0, 0.785, 0], s: [0.6, 1, 1.3] }],
            ...(t ? [] : [[cone(0.14, 1.2, 5), '#f7ecd2', { p: [0, 3.1, 0.95], r: [1.0, 0, 0] }], [cone(0.14, 1.2, 5), '#f7ecd2', { p: [0, 3.1, -0.95], r: [-1.0, 0, 0] }]])]), MAT.rock, 24, true);
        SHAPES['altar_' + k].m.receiveShadow = true;
        white('ukir_' + k, new THREE.PlaneGeometry(1.1, 2.2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: t ? TEX.altar : gd ? TEX.greed : TEX.trial }), 48);
    }
}
function drawChests() {
    for (let i = 0; i < props.chests.length; i++) {
        const c = props.chests[i], x = toX(c.x), z = toZ(c.y), y = groundH(c.x, c.y) + c.lift;
        if (!near(x, z, 34) && !seen(x, y + 0.6, z, 1.3)) continue;
        const k = Math.max(0.01, smooth(c.born) * 1.25 * (c.opened ? 1 : 1 + Math.sin(GFX.t * 3 + i) * 0.015)), cs = Math.cos(c.rot), sn = Math.sin(c.rot), o = smooth(c.openT) * 1.9;
        put('peti', x, y, z, k, k, k, '#ffffff', c.rot);
        put('pita', x + cs * 0.405 * k, y + 0.26 * k, z - sn * 0.405 * k, k, k, k, '#ffffff', c.rot);
        const lx = (Math.cos(o) - 1) * 0.4 * k, ly = (0.54 + Math.sin(o) * 0.4) * k; // Tutup berputar di engsel belakang
        put('tutup', x + cs * lx, y + ly, z - sn * lx, k, k, k, '#ffffff', c.rot, 0, o);
    }
}
function drawAltars() {
    for (const a of props.altars) {
        const x = toX(a.x), z = toZ(a.y), y = groundH(a.x, a.y);
        if (!near(x, z, 36) && !seen(x, y + 1.7, z, 2.4)) continue;
        const f = -Math.atan2(WORLD_H / 2 - a.y, WORLD_W / 2 - a.x), cs = Math.cos(f) * 0.285, sn = Math.sin(f) * 0.285, col = a.used ? '#a0a0a0' : '#ffffff';
        put('altar_' + a.kind, x, y, z, 1, 1, 1, '#ffffff', f);
        put('ukir_' + a.kind, x + cs, y + 1.62, z - sn, 1, 1, 1, col, f); put('ukir_' + a.kind, x - cs, y + 1.62, z + sn, 1, 1, 1, col, f + Math.PI);
    }
}

// Penanda cahaya pada peti & altar supaya terlihat dari jauh
function drawPoi() {
    const t = GFX.t;
    for (const l of props.lamps) { if (!seen(toX(l.x), l.h + 2, toZ(l.y), 2, 60)) continue; const x = toX(l.x) + Math.cos(l.a) * 0.62, z = toZ(l.y) - Math.sin(l.a) * 0.62; glow(x, l.h + 2.25, z, 2.6 + Math.sin(t * 7 + l.a) * 0.15, '#ffb04a', 0.5); }
    for (const c of props.chests) {
        if (c.opened || dist(c, player) > 2000 || !seen(toX(c.x), groundH(c.x, c.y) + 4, toZ(c.y), 6)) continue;
        const x = toX(c.x), z = toZ(c.y), g = groundH(c.x, c.y) + c.lift, col = c.boss ? '#ff6ad5' : c.free ? '#ffd84a' : '#ff9d4a';
        glow(x, g + 0.8, z, 2.2, col, 0.22 + Math.sin(t * 3 + x) * 0.06);
        ribbon([x, g + 0.8, z, x, g + (c.free ? 9 : 5), z], 0.5, 0.15, col, 0.2, 0);
    }
    for (const al of props.altars) {
        const x = toX(al.x), z = toZ(al.y), g = groundH(al.x, al.y);
        if (!seen(x, g + 6, z, 8)) continue;
        if (al.kind === 'berkah' && !al.used) {
            decal(al.x, al.y, 100, 107, '#ffe2a0', 0.55, 0.55, 40);
            if (al.charge > 0) { decalDisc(al.x, al.y, 100 * al.charge, '#ffc83d', 0.12, 0.5, 40); glow(x, g + 2 + al.charge * 1.5, z, 3 + al.charge * 4, '#ffd66b', 0.3 + al.charge * 0.4); }
            ribbon([x, g + 3, z, x, g + 13, z], 0.7, 0.2, '#ffe2a0', 0.28, 0);
        } else if (al.kind === 'rakus' && !al.used) {
            decal(al.x, al.y, 62, 69, '#ffb52e', 0.7, 0.7, 32);
            ribbon([x, g + 3, z, x, g + 11, z], 0.7, 0.2, '#ffb52e', 0.28, 0); glow(x, g + 3.4, z, 1.4, '#ffd84a', 0.45);
            for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.094; put('cyl', x + Math.cos(a) * 1.3, g + 1.8 + Math.sin(t * 2 + i) * 0.2, z + Math.sin(a) * 1.3, 0.2, 0.05, 0.2, '#ffc83d', a, 1.57); }
        } else if (al.kind === 'tantangan' && (!al.used || al.active)) {
            decal(al.x, al.y, 62, 69, '#ff5a36', 0.6, 0.6, 32);
            ribbon([x, g + 3, z, x, g + 11, z], 0.7, 0.2, '#ff5a36', al.active ? 0.6 : 0.28, 0);
            for (const s of [1, -1]) glow(x, g + 3.4, z, 1.3, '#ff7a3d', 0.4 + Math.sin(t * 9 + s) * 0.1);
        }
    }
}
