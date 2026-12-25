// ============================================================
//  PASSURA 3D — js/gfx/models.js
//  Model low-poly bergaya kayu ukir, dirakit dari bentuk dasar.
//  Semua model menghadap ke +X. Atribut "limb" menggerakkan
//  kaki/sayap langsung di GPU sehingga ratusan musuh tetap ringan.
// ============================================================

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const sph = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const tor = (r, t, a = 5, b = 14) => new THREE.TorusGeometry(r, t, a, b);

// parts: [geo, warna, {p:[x,y,z], r:[x,y,z], s:[x,y,z]|n, limb:[amp, pivotX, pivotY, mode], grad:warnaBawah}]
function assemble(parts, jitter = 0) {
    const pos = [], col = [], limb = [], hull = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const c = new THREE.Color(), c2 = new THREE.Color();
    for (const [geo0, color, o = {}] of parts) {
        const geo = geo0.index ? geo0.toNonIndexed() : geo0;
        const P = o.p || [0, 0, 0], R = o.r || [0, 0, 0], S = Array.isArray(o.s) ? o.s : [o.s || 1, o.s || 1, o.s || 1];
        m.compose(v.set(...P), q.setFromEuler(e.set(...R)), s.set(...S));
        geo.applyMatrix4(m);
        const a = geo.attributes.position, n = a.count, L = o.limb || [0, 0, 0, 0];
        c.set(color); c2.set(o.grad || color);
        let y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < n; i++) { const y = a.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
        // Normal halus untuk garis tepi supaya tidak retak di sudut tajam
        const key = i => `${Math.round(a.getX(i) * 200)},${Math.round(a.getY(i) * 200)},${Math.round(a.getZ(i) * 200)}`;
        const acc = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
        for (let i = 0; i < n; i += 3) {
            A.fromBufferAttribute(a, i); B.fromBufferAttribute(a, i + 1).sub(A); C.fromBufferAttribute(a, i + 2).sub(A);
            B.cross(C).normalize();
            const shade = 1 + (jitter ? (Math.sin(i * 12.9 + pos.length) * jitter) : 0);
            for (let k = 0; k < 3; k++) {
                const kk = key(i + k), g = acc.get(kk);
                if (g) g.add(B); else acc.set(kk, B.clone());
                const t = y1 > y0 ? (a.getY(i + k) - y0) / (y1 - y0) : 1;
                pos.push(a.getX(i + k), a.getY(i + k), a.getZ(i + k));
                col.push(lerp(c2.r, c.r, t) * shade, lerp(c2.g, c.g, t) * shade, lerp(c2.b, c.b, t) * shade);
                limb.push(...L);
            }
        }
        for (let i = 0; i < n; i++) { const g = acc.get(key(i)).clone().normalize(); hull.push(g.x, g.y, g.z); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('limb', new THREE.Float32BufferAttribute(limb, 4));
    g.setAttribute('hull', new THREE.Float32BufferAttribute(hull, 3));
    g.computeVertexNormals();
    return g;
}

const K = { hitam: '#231713', merah: '#b8301f', putih: '#f7ecd2', kuning: '#f0b02c', kayu: '#8a5128', kayuTua: '#5a3118' };
const eyes = (x, y, z, r, c = '#ffe04a') => [[sph(r, 6, 4), c, { p: [x, y, z] }], [sph(r, 6, 4), c, { p: [x, y, -z] }]];
const legs = (y, z, w, h, c, amp = 0.75, x = 0) => [
    [box(w, h, w), c, { p: [x, y - h / 2, z], limb: [amp, x, y, 0] }],
    [box(w, h, w), c, { p: [x, y - h / 2, -z], limb: [-amp, x, y, 0] }]];

const ENEMY_MODELS = {
    // Goblin: topeng lebar bertelinga panjang, membawa tombak
    goblin: () => assemble([
        ...legs(0.42, 0.17, 0.17, 0.42, '#5c7a24'),
        [cyl(0.24, 0.34, 0.5, 7), K.merah, { p: [0, 0.62, 0], grad: K.hitam }],
        [cyl(0.35, 0.35, 0.07, 7), K.kuning, { p: [0, 0.46, 0] }],
        [ico(0.4, 1), '#93c93c', { p: [0.04, 1.13, 0], s: [0.9, 0.85, 1.12], grad: '#5f8f24' }],
        [cone(0.13, 0.62, 4), '#93c93c', { p: [-0.05, 1.22, 0.62], r: [1.25, 0, 0] }],
        [cone(0.13, 0.62, 4), '#93c93c', { p: [-0.05, 1.22, -0.62], r: [-1.25, 0, 0] }],
        ...eyes(0.36, 1.2, 0.17, 0.095), [box(0.06, 0.07, 0.34), K.hitam, { p: [0.39, 0.97, 0] }],
        [cone(0.045, 0.14, 4), K.putih, { p: [0.42, 1.03, 0.1] }], [cone(0.045, 0.14, 4), K.putih, { p: [0.42, 1.03, -0.1] }],
        [cyl(0.03, 0.03, 1.5, 5), K.kayu, { p: [0.32, 0.85, 0.42], r: [0, 0, -0.45], limb: [0.25, 0, 0.7, 0] }],
        [cone(0.1, 0.32, 4), '#dfe5ea', { p: [0.66, 1.56, 0.42], r: [0, 0, -0.45], limb: [0.25, 0, 0.7, 0] }],
    ]),
    // Tengkorak: rusuk kayu putih dengan ikat kepala merah
    skeleton: () => assemble([
        ...legs(0.5, 0.13, 0.1, 0.5, '#e6dcc0', 0.9),
        [box(0.16, 0.5, 0.12), '#e6dcc0', { p: [0, 0.75, 0] }],
        ...[0.66, 0.8, 0.94].map(y => [box(0.26, 0.06, 0.46), K.putih, { p: [0.02, y, 0] }]),
        [ico(0.33, 1), K.putih, { p: [0.03, 1.34, 0], s: [1, 0.95, 0.95], grad: '#cfc09a' }], [box(0.24, 0.12, 0.3), '#e6dcc0', { p: [0.1, 1.06, 0] }],
        [cyl(0.335, 0.335, 0.1, 8), K.merah, { p: [0.02, 1.5, 0] }], [box(0.04, 0.34, 0.12), K.merah, { p: [-0.38, 1.36, 0.06], r: [0, 0, -0.5] }],
        ...eyes(0.28, 1.34, 0.13, 0.1, K.hitam), ...eyes(0.34, 1.34, 0.13, 0.045, '#ff7a3d'),
        [box(0.1, 0.45, 0.1), '#e6dcc0', { p: [0.05, 0.78, 0.32], limb: [-0.8, 0, 1, 0] }],
        [box(0.62, 0.05, 0.14), '#c9d1d8', { p: [0.4, 0.62, 0.34], r: [0, 0, 0.7], limb: [-0.8, 0, 1, 0] }],
        [box(0.1, 0.45, 0.1), '#e6dcc0', { p: [0.05, 0.78, -0.32], limb: [0.8, 0, 1, 0] }],
    ]),
    // Golem: batu bertumpuk dengan pita ukiran
    golem: () => assemble([
        ...legs(0.62, 0.42, 0.42, 0.62, '#566069', 0.45),
        [ico(0.86, 0), '#8b949c', { p: [0, 1.3, 0], s: [0.85, 0.85, 1.1], grad: '#59636c' }],
        [cyl(0.8, 0.84, 0.2, 9), K.merah, { p: [0, 1.12, 0], s: [0.93, 1, 1.12] }], [cyl(0.81, 0.81, 0.06, 9), K.kuning, { p: [0, 1.26, 0], s: [0.93, 1, 1.12] }],
        [ico(0.42, 0), '#a4adb4', { p: [0.3, 2.08, 0] }], ...eyes(0.66, 2.12, 0.15, 0.09, '#ffb02e'),
        [ico(0.4, 0), '#6d7880', { p: [0.2, 1.1, 1.08], limb: [-0.5, 0, 1.8, 0] }], [ico(0.4, 0), '#6d7880', { p: [0.2, 1.1, -1.08], limb: [0.5, 0, 1.8, 0] }],
        [ico(0.36, 0), '#6d7880', { p: [0, 1.75, 0.86] }], [ico(0.36, 0), '#6d7880', { p: [0, 1.75, -0.86] }],
        [ico(0.4, 0), '#4f9a3a', { p: [-0.25, 2.0, 0.35], s: [1, 0.45, 1] }], [ico(0.3, 0), '#6cbb45', { p: [-0.1, 1.95, -0.6], s: [1, 0.5, 1] }],
    ], 0.05),
    // Dukun: jubah kerucut, topi runcing bergaris
    wizard: () => assemble([
        [cone(0.52, 1.25, 8), '#6b3fa0', { p: [0, 0.68, 0], grad: '#33184f' }], [cyl(0.5, 0.54, 0.12, 8), K.kuning, { p: [0, 0.12, 0] }],
        [ico(0.29, 1), '#d9b48a', { p: [0.06, 1.28, 0] }], ...eyes(0.31, 1.3, 0.11, 0.055, '#ff5af0'),
        [cyl(0.52, 0.56, 0.07, 9), '#33184f', { p: [0, 1.46, 0] }], [cone(0.36, 0.95, 7), '#6b3fa0', { p: [-0.08, 1.92, 0], r: [0, 0, 0.18] }], [cyl(0.36, 0.38, 0.1, 8), K.merah, { p: [0, 1.54, 0] }],
        [cone(0.14, 0.5, 5), K.putih, { p: [0.24, 1.02, 0], r: [0, 0, 3.14] }],
        [cyl(0.035, 0.045, 1.7, 5), K.kayuTua, { p: [0.34, 0.95, 0.5] }], [new THREE.OctahedronGeometry(0.17), '#e07bff', { p: [0.34, 1.9, 0.5] }],
    ]),
    // Arwah: kain melayang bertopeng
    wraith: () => assemble([
        [sph(0.42, 8, 6), '#bfeae4', { p: [0, 1.25, 0] }], [cyl(0.42, 0.16, 1.0, 8), '#9fd8d2', { p: [-0.1, 0.78, 0], r: [0, 0, -0.18], grad: '#3d7f86' }],
        [cone(0.16, 0.6, 5), '#3d7f86', { p: [-0.35, 0.25, 0], r: [0, 0, 2.6] }],
        [cyl(0.3, 0.24, 0.09, 6), K.putih, { p: [0.36, 1.27, 0], r: [0, 0, -1.45] }], ...eyes(0.42, 1.34, 0.11, 0.075, K.hitam), [box(0.04, 0.05, 0.16), K.merah, { p: [0.42, 1.14, 0] }], [box(0.04, 0.2, 0.05), K.merah, { p: [0.43, 1.4, 0] }],
        [cone(0.12, 0.6, 4), '#bfeae4', { p: [0.3, 0.95, 0.46], r: [0, 0, -1.2], limb: [0.5, 0, 1.1, 0] }], [cone(0.12, 0.6, 4), '#bfeae4', { p: [0.3, 0.95, -0.46], r: [0, 0, -1.2], limb: [-0.5, 0, 1.1, 0] }],
    ]),
    swarm: () => assemble([
        [sph(0.27, 7, 6), '#f4b92e', { p: [0, 1.1, 0], s: [1.25, 1, 1] }], [cyl(0.275, 0.275, 0.1, 8), K.hitam, { p: [-0.02, 1.1, 0], r: [0, 0, 1.57] }], [cyl(0.22, 0.22, 0.08, 8), K.hitam, { p: [-0.22, 1.1, 0], r: [0, 0, 1.57] }],
        [cone(0.08, 0.3, 5), K.merah, { p: [-0.46, 1.06, 0], r: [0, 0, 1.7] }], [sph(0.19, 6, 5), K.hitam, { p: [0.36, 1.14, 0] }], ...eyes(0.47, 1.18, 0.11, 0.085, '#ff5a36'),
        [box(0.3, 0.03, 0.62), '#f3fbff', { p: [-0.02, 1.38, 0.38], limb: [1, 0, 1.36, 1] }], [box(0.3, 0.03, 0.62), '#f3fbff', { p: [-0.02, 1.38, -0.38], limb: [-1, 0, 1.36, 1] }],
    ]),
    // Babi hutan berduri
    charger: () => assemble([
        ...legs(0.42, 0.26, 0.17, 0.42, K.hitam, 0.8, 0.42), ...legs(0.42, 0.26, 0.17, 0.42, K.hitam, -0.8, -0.42),
        [ico(0.6, 1), '#8a4a2b', { p: [0, 0.78, 0], s: [1.3, 0.85, 0.85], grad: '#5a2c17' }], [ico(0.36, 1), '#a35c36', { p: [0.78, 0.78, 0] }], [cyl(0.15, 0.17, 0.24, 6), '#d98e6a', { p: [1.12, 0.7, 0], r: [0, 0, 1.57] }],
        [cone(0.075, 0.42, 5), K.putih, { p: [1.06, 0.76, 0.24], r: [0.3, 0, -0.5] }], [cone(0.075, 0.42, 5), K.putih, { p: [1.06, 0.76, -0.24], r: [-0.3, 0, -0.5] }],
        ...eyes(1.02, 0.96, 0.17, 0.06), ...[-0.55, -0.25, 0.05, 0.35].flatMap((x, i) => [[cone(0.1, 0.5, 4), i % 2 ? K.kuning : K.merah, { p: [x, 1.32, 0.12], r: [0.25, 0, 0.4] }], [cone(0.1, 0.5, 4), i % 2 ? K.merah : K.kuning, { p: [x, 1.32, -0.12], r: [-0.25, 0, 0.4] }]]),
    ]),
    // Penjaga Segel: perisai kayu berukir besar
    shielded: () => assemble([
        ...legs(0.46, 0.18, 0.2, 0.46, K.hitam, 0.6),
        [cyl(0.32, 0.4, 0.72, 7), '#9c3b22', { p: [0, 0.82, 0], grad: '#4b1a10' }], [ico(0.3, 1), '#d9b48a', { p: [0.04, 1.4, 0] }], [cyl(0.18, 0.36, 0.3, 7), K.kuning, { p: [0, 1.62, 0] }], [cone(0.07, 0.4, 4), K.putih, { p: [0, 1.75, 0.3], r: [0.8, 0, 0] }], [cone(0.07, 0.4, 4), K.putih, { p: [0, 1.75, -0.3], r: [-0.8, 0, 0] }],
        ...eyes(0.29, 1.42, 0.12, 0.05, K.hitam),
        [box(0.1, 1.15, 0.86), K.hitam, { p: [0.52, 0.84, 0] }], [box(0.06, 1.0, 0.7), K.merah, { p: [0.57, 0.84, 0] }], [new THREE.OctahedronGeometry(0.26), K.kuning, { p: [0.59, 0.84, 0], s: [0.25, 1.4, 1] }], [new THREE.OctahedronGeometry(0.13), K.putih, { p: [0.62, 0.84, 0], s: [0.3, 1.4, 1] }],
    ]),
    // Kodok: badan bundar dengan mata menonjol
    toad: () => assemble([
        [ico(0.52, 1), '#4f9a6a', { p: [0, 0.5, 0], s: [1.15, 0.8, 1.15], grad: '#2a5f47' }], [ico(0.42, 1), '#d9e6a4', { p: [0.2, 0.4, 0], s: [1, 0.72, 1.05] }],
        ...eyes(0.22, 0.98, 0.26, 0.17, '#4f9a6a'), ...eyes(0.34, 1.0, 0.26, 0.11, K.kuning), ...eyes(0.43, 1.0, 0.26, 0.05, K.hitam), [box(0.05, 0.05, 0.6), K.hitam, { p: [0.6, 0.55, 0] }],
        ...[[-0.2, 0.9, 0.12], [-0.38, 0.72, -0.2], [-0.05, 0.92, -0.18]].map(p => [ico(0.1), K.merah, { p, s: [1, 0.5, 1] }]),
        [box(0.42, 0.16, 0.2), '#3c7f58', { p: [-0.1, 0.12, 0.56], limb: [0.5, 0, 0.4, 0] }], [box(0.42, 0.16, 0.2), '#3c7f58', { p: [-0.1, 0.12, -0.56], limb: [-0.5, 0, 0.4, 0] }], [box(0.26, 0.12, 0.16), '#4f9a6a', { p: [0.46, 0.08, 0.36] }], [box(0.26, 0.12, 0.16), '#4f9a6a', { p: [0.46, 0.08, -0.36] }],
    ]),
    // Imp: anak bara berkepala api
    imp: () => assemble([
        ...legs(0.34, 0.13, 0.12, 0.34, '#2b1a1c', 0.9), [ico(0.34, 0), '#4a2a28', { p: [0, 0.62, 0], s: [0.95, 1.1, 1], grad: '#241314' }], [ico(0.2, 0), '#ff8a2d', { p: [0.2, 0.6, 0] }],
        [ico(0.3, 0), '#5a302b', { p: [0.04, 1.08, 0] }], ...eyes(0.28, 1.12, 0.12, 0.075, '#ffe04a'), [box(0.05, 0.06, 0.24), '#ffb02e', { p: [0.31, 0.96, 0] }],
        ...[[0, 1.5, 0, 0.5], [-0.12, 1.38, 0.17, 0.36], [-0.12, 1.38, -0.17, 0.36]].map(([x, y, z, h]) => [cone(0.12, h, 5), '#ff7a2d', { p: [x, y, z], r: [z * 1.4, 0, 0.2], grad: '#e2391b' }]),
        [box(0.08, 0.38, 0.08), '#4a2a28', { p: [0.08, 0.66, 0.36], limb: [-0.9, 0, 0.8, 0] }], [box(0.08, 0.38, 0.08), '#4a2a28', { p: [0.08, 0.66, -0.36], limb: [0.9, 0, 0.8, 0] }],
    ]),
    // Bos Air: naga laut bermahkota
    boss_water: () => assemble([
        [cone(1.25, 2.4, 9), '#1f6fc4', { p: [0, 1.2, 0], grad: '#0c2f5e' }], [tor(1.05, 0.16, 5, 14), K.putih, { p: [0, 0.4, 0], r: [1.57, 0, 0] }], [tor(0.8, 0.12, 5, 14), K.kuning, { p: [0, 1.05, 0], r: [1.57, 0, 0] }],
        [ico(0.78, 1), '#3b9bef', { p: [0.1, 2.75, 0], grad: '#1b5ea8' }], [box(0.3, 0.55, 0.75), K.putih, { p: [0.68, 2.6, 0] }], [box(0.32, 0.1, 0.6), K.merah, { p: [0.7, 2.42, 0] }], ...eyes(0.86, 2.95, 0.3, 0.15),
        ...[-0.6, -0.3, 0, 0.3, 0.6].map((a, i) => [cone(0.15, 1.0 - Math.abs(a) * 0.5, 4), i % 2 ? K.kuning : '#8fd3ff', { p: [-0.05, 3.6 - Math.abs(a) * 0.45, a * 1.05], r: [a * 1.1, 0, 0.1] }]),
        [cone(0.4, 1.6, 4), '#2f86d8', { p: [-0.1, 2.0, 1.35], r: [1.9, 0, 0], limb: [0.35, 0, 2.2, 0] }], [cone(0.4, 1.6, 4), '#2f86d8', { p: [-0.1, 2.0, -1.35], r: [-1.9, 0, 0], limb: [-0.35, 0, 2.2, 0] }],
        [cyl(0.06, 0.06, 3.6, 5), K.kayuTua, { p: [0.9, 1.9, 1.5] }], ...[-0.28, 0, 0.28].map(z => [cone(0.1, 0.7, 4), K.kuning, { p: [0.9, 3.9, 1.5 + z] }]),
    ]),
    // Bos Tanah: raksasa granit bertanduk kerbau
    boss_earth: () => assemble([
        ...legs(1.05, 0.72, 0.72, 1.05, '#5d4a35', 0.4),
        [ico(1.5, 0), '#a07a4c', { p: [0, 2.35, 0], s: [0.85, 0.9, 1.1], grad: '#5d4327' }], [cyl(1.32, 1.36, 0.36, 10), K.merah, { p: [0, 2.0, 0], s: [0.92, 1, 1.15] }], [cyl(1.35, 1.35, 0.1, 10), K.kuning, { p: [0, 2.24, 0], s: [0.92, 1, 1.15] }], [cyl(1.35, 1.35, 0.1, 10), K.putih, { p: [0, 1.78, 0], s: [0.92, 1, 1.15] }],
        [ico(0.72, 0), '#6b4a2c', { p: [0.55, 3.75, 0], s: [1.1, 1, 0.9] }], ...eyes(1.18, 3.85, 0.27, 0.13, '#ff7a3d'), [box(0.35, 0.25, 0.5), '#caa27a', { p: [1.15, 3.42, 0] }],
        [cone(0.24, 1.5, 6), K.putih, { p: [0.4, 4.25, 1.05], r: [1.05, 0, 0] }], [cone(0.24, 1.5, 6), K.putih, { p: [0.4, 4.25, -1.05], r: [-1.05, 0, 0] }], [cone(0.15, 0.9, 6), K.putih, { p: [0.4, 4.85, 1.65], r: [0.15, 0, 0] }], [cone(0.15, 0.9, 6), K.putih, { p: [0.4, 4.85, -1.65], r: [-0.15, 0, 0] }],
        [ico(0.75, 0), '#86643c', { p: [0.35, 1.75, 1.95], limb: [-0.45, 0, 3.1, 0] }], [ico(0.75, 0), '#86643c', { p: [0.35, 1.75, -1.95], limb: [0.45, 0, 3.1, 0] }], [ico(0.6, 0), '#6b4a2c', { p: [0, 2.95, 1.55] }], [ico(0.6, 0), '#6b4a2c', { p: [0, 2.95, -1.55] }],
        [ico(0.7, 0), '#4f9a3a', { p: [-0.6, 3.3, 0.5], s: [1, 0.4, 1] }],
    ], 0.05),
    // Bos Petir: ayam jantan halilintar
    boss_lightning: () => assemble([
        ...legs(1.3, 0.42, 0.2, 1.3, K.kuning, 0.6), [box(0.7, 0.12, 0.4), K.kuning, { p: [0.15, 0.06, 0.42], limb: [0.6, 0, 1.3, 0] }], [box(0.7, 0.12, 0.4), K.kuning, { p: [0.15, 0.06, -0.42], limb: [-0.6, 0, 1.3, 0] }],
        [ico(1.05, 1), '#7a45d6', { p: [0, 2.0, 0], s: [1.15, 0.95, 0.9], grad: '#3a1a78' }], [cyl(0.45, 0.75, 1.1, 8), '#9a68ee', { p: [0.7, 2.9, 0], r: [0, 0, -0.35] }], [ico(0.5, 1), K.putih, { p: [0.95, 3.6, 0] }],
        [cone(0.2, 0.7, 5), K.kuning, { p: [1.55, 3.55, 0], r: [0, 0, -1.6] }], ...eyes(1.28, 3.75, 0.27, 0.12, '#e07bff'), ...[0, 1, 2].map(i => [cone(0.17, 0.6, 4), K.merah, { p: [1.15 - i * 0.28, 4.2 - i * 0.06, 0], r: [0, 0, 0.15 * i] }]), [cone(0.12, 0.4, 4), K.merah, { p: [1.25, 3.2, 0], r: [0, 0, 3.1] }],
        ...[-0.5, -0.17, 0.17, 0.5].map((a, i) => [cone(0.26, 2.2, 4), i % 2 ? K.kuning : '#a56bff', { p: [-1.5, 2.9, a * 0.9], r: [a * 0.6, 0, 0.85 + Math.abs(a) * 0.3] }]),
        [box(1.3, 0.1, 1.2), '#a56bff', { p: [-0.1, 2.35, 1.25], r: [0.25, 0, 0.15], limb: [0.3, 0, 2.4, 1] }], [box(1.3, 0.1, 1.2), '#a56bff', { p: [-0.1, 2.35, -1.25], r: [-0.25, 0, 0.15], limb: [-0.3, 0, 2.4, 1] }],
    ]),
    // Bos terakhir: papan ukir raksasa yang hidup
    boss_final: () => assemble([
        ...legs(1.3, 0.85, 0.75, 1.3, K.hitam, 0.35),
        [box(1.3, 2.9, 3.0), K.hitam, { p: [0, 2.75, 0] }], [box(0.1, 2.5, 2.6), K.merah, { p: [0.67, 2.75, 0] }], [cyl(0.95, 0.95, 0.1, 16), K.kuning, { p: [0.74, 2.85, 0], r: [0, 0, 1.57] }], [cyl(0.72, 0.72, 0.12, 12), K.putih, { p: [0.77, 2.85, 0], r: [0, 0, 1.57] }], [cyl(0.42, 0.42, 0.16, 8), K.merah, { p: [0.79, 2.85, 0], r: [0, 0, 1.57] }],
        ...[-1, 1].flatMap(z => [-1, 1].map(y => [new THREE.OctahedronGeometry(0.28), y > 0 ? K.putih : K.kuning, { p: [0.72, 2.75 + y * 1.0, z * 1.05], s: [0.3, 1, 1] }])),
        [box(1.0, 0.95, 1.3), K.merah, { p: [0.15, 4.7, 0] }], [box(0.1, 0.55, 0.9), K.putih, { p: [0.68, 4.55, 0] }], ...eyes(0.72, 4.95, 0.35, 0.16), [box(0.08, 0.12, 0.7), K.hitam, { p: [0.74, 4.5, 0] }],
        [cone(0.3, 2.0, 6), K.putih, { p: [0.1, 5.2, 1.4], r: [1.15, 0, 0] }], [cone(0.3, 2.0, 6), K.putih, { p: [0.1, 5.2, -1.4], r: [-1.15, 0, 0] }], [cone(0.18, 1.3, 6), K.putih, { p: [0.1, 5.95, 2.25], r: [0.1, 0, 0] }], [cone(0.18, 1.3, 6), K.putih, { p: [0.1, 5.95, -2.25], r: [-0.1, 0, 0] }], [cone(0.3, 1.1, 4), K.kuning, { p: [0.1, 5.7, 0] }],
        [box(0.75, 2.1, 0.75), K.hitam, { p: [0.2, 2.6, 2.1], limb: [-0.4, 0, 3.7, 0] }], [box(0.95, 0.75, 0.95), K.merah, { p: [0.25, 1.45, 2.1], limb: [-0.4, 0, 3.7, 0] }], [box(0.75, 2.1, 0.75), K.hitam, { p: [0.2, 2.6, -2.1], limb: [0.4, 0, 3.7, 0] }], [box(0.95, 0.75, 0.95), K.merah, { p: [0.25, 1.45, -2.1], limb: [0.4, 0, 3.7, 0] }],
    ]),
};

// ─── Pohon, batu, kendi ──────────────────────────────────────
const TREE_MODELS = [
    () => assemble([[cyl(0.2, 0.34, 2.6, 6), '#6b3f22', { p: [0, 1.3, 0], grad: '#432312' }], [ico(1.45, 1), '#4ea24a', { p: [0, 3.9, 0], s: [1, 0.85, 1], grad: '#1f6b45' }], [ico(0.95, 1), '#6fbe4c', { p: [0.8, 4.6, 0.4], grad: '#2f8448' }], [ico(0.8, 1), '#5bb04a', { p: [-0.8, 4.4, -0.5], grad: '#267746' }]], 0.07),
    () => assemble([[cyl(0.16, 0.3, 4.2, 6), '#7a4a28', { p: [0, 2.1, 0], grad: '#432312' }], ...[0, 1, 2].map(i => [cyl(0.25, 1.75 - i * 0.42, 0.95, 8), ['#2f8a5a', '#3f9f5c', '#5fb860'][i], { p: [0, 3.4 + i * 0.85, 0], grad: '#17553f' }])], 0.07),
    () => assemble([[cyl(0.18, 0.34, 2.8, 6), '#5a3118', { p: [0, 1.4, 0], grad: '#351a0c' }], [ico(1.5, 1), '#e8622c', { p: [0, 4.0, 0], s: [1.15, 0.6, 1.15], grad: '#a92a20' }], [ico(1.0, 1), '#f6a52c', { p: [0.3, 4.6, 0.2], s: [1.1, 0.6, 1.1], grad: '#d9481f' }]], 0.07),
    () => assemble([-0.45, -0.15, 0.2, 0.5].flatMap((x, i) => { const h = 4.6 + (i * 37 % 10) * 0.14, z = (i % 2 ? 0.3 : -0.25); return [[cyl(0.1, 0.12, h, 6), i % 2 ? '#a9c24a' : '#8fb03c', { p: [x, h / 2, z], r: [z * 0.18, 0, -x * 0.14] }], ...[0.72, 0.86, 1].map((t, j) => [cone(0.75 - j * 0.12, 0.42, 5), j % 2 ? '#8ccf5a' : '#5fae48', { p: [x * (1 + t * 0.6), h * t, z * (1 + t * 0.6)], s: [1, 1, 0.8] }])]; }), 0.06),
];
// Enau (4): batang ramping dengan pelepah menjuntai
TREE_MODELS.push(() => assemble([[cyl(0.14, 0.24, 4.6, 6), '#8a6238', { p: [0.1, 2.3, 0], r: [0, 0, -0.05], grad: '#4f3218' }], ...[0, 1, 2, 3].map(i => [cyl(0.2, 0.22, 0.1, 6), '#5d3d20', { p: [0.02 + i * 0.05, 1 + i, 0] }]),
    ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283, c = Math.cos(a), n = Math.sin(a); return [[box(1.5, 0.07, 0.4), i % 2 ? '#7cc04e' : '#5aa848', { p: [0.2 + c * 0.7, 4.85, n * 0.7], r: [0, -a, 0.18], grad: '#3f8a45' }], [box(1.2, 0.06, 0.3), i % 2 ? '#6cb348' : '#4c9a44', { p: [0.2 + c * 1.85, 4.55, n * 1.85], r: [0, -a, -0.62], grad: '#2f7a40' }]]; }).flat(),
    [ico(0.2), '#e8a92c', { p: [0.4, 4.55, 0.15] }], [ico(0.17), '#c9741f', { p: [0.1, 4.5, -0.22] }]], 0.06));

// Batang hangus (5): ranting patah dengan bara di ujungnya
TREE_MODELS.push(() => assemble([[cyl(0.13, 0.36, 3.6, 6), '#4a3a3c', { p: [0, 1.8, 0], r: [0, 0, 0.05], grad: '#1f1618' }],
    ...[[0.5, 2.4, 0.9], [-0.55, 2.9, -1.0], [0.3, 3.4, 0.6]].map(([x, y, r], i) => [cyl(0.04, 0.11, 1.5, 5), '#3d2f32', { p: [x, y, i % 2 ? 0.3 : -0.2], r: [i % 2 ? 0.5 : -0.4, 0, -r], grad: '#241a1c' }]),
    ...[[1.05, 2.85, -0.45], [-1.15, 3.3, 0.6], [0.7, 3.95, -0.4]].map(p => [ico(0.09), '#ff7a2d', { p }])], 0.05));

// Pijakan batu tebing: 1x1x1, diskalakan sesuai ukuran dan tinggi
const blockModel = k => assemble([
    [box(1, 1, 1), ['#b3aa9c', '#a39b92', '#bdb09a'][k], { p: [0, 0.5, 0], grad: '#6a6158' }],
    [box(1.03, 0.09, 1.03), '#93a765', { p: [0, 0.97, 0], grad: '#6f8a4c' }],
    [box(0.7, 0.03, 0.55), '#a9b878', { p: [0.08, 1.015, -0.12] }], [box(0.32, 0.03, 0.3), '#c3bba9', { p: [-0.25, 1.016, 0.27] }],
    [box(1.02, 0.045, 1.02), k === 1 ? '#b8301f' : '#cfc3ae', { p: [0, 0.62, 0] }], [box(1.015, 0.035, 1.015), '#5c544c', { p: [0, 0.3, 0] }],
], 0.03);
// Pilar karst: batu kapur bertingkat dengan semak di puncak
const pillarModel = () => assemble([
    [cyl(0.72, 1.0, 0.34, 7), '#a7a196', { p: [0, 0.17, 0], grad: '#6c655c' }], [cyl(0.62, 0.8, 0.3, 6), '#bab3a5', { p: [0.06, 0.47, 0.04], grad: '#817a6f' }], [cyl(0.5, 0.68, 0.26, 7), '#c6bfb0', { p: [-0.03, 0.74, 0], grad: '#8e8679' }], [cyl(0.3, 0.52, 0.12, 6), '#d2cbbb', { p: [0, 0.92, 0] }],
    [ico(0.5, 1), '#5fae48', { p: [0.05, 0.985, 0], s: [1.15, 0.09, 1.1], grad: '#357a40' }], [ico(0.25, 0), '#4c9a44', { p: [0.68, 0.36, 0.2], s: [1, 0.12, 1] }],
], 0.05);
const fenceModel = () => assemble([[box(1.22, 0.42, 0.62), '#8f867a', { p: [0, 0.21, 0], grad: '#5f574d' }], [box(0.62, 0.36, 0.56), '#a59b8d', { p: [-0.3, 0.6, 0] }], [box(0.56, 0.36, 0.58), '#978d80', { p: [0.3, 0.6, 0.01] }], [box(1.26, 0.14, 0.68), '#b9ae9e', { p: [0, 0.86, 0] }], [box(0.3, 0.05, 0.3), '#8b9a62', { p: [0.3, 0.94, 0.05] }]], 0.05);
const lampModel = () => assemble([[cyl(0.06, 0.09, 2.7, 6), K.kayuTua, { p: [0, 1.35, 0] }], [box(0.9, 0.07, 0.07), K.kayuTua, { p: [0.3, 2.6, 0] }], [cyl(0.2, 0.2, 0.34, 6), '#ffcf6a', { p: [0.62, 2.25, 0] }], [cone(0.3, 0.2, 6), K.merah, { p: [0.62, 2.5, 0] }], [cyl(0.22, 0.16, 0.07, 6), K.merah, { p: [0.62, 2.05, 0] }]]);
const scareModel = () => assemble([[cyl(0.05, 0.06, 2.0, 5), K.kayu, { p: [0, 1, 0] }], [cyl(0.05, 0.05, 1.7, 5), K.kayu, { p: [0, 1.45, 0], r: [1.57, 0, 0] }], [box(0.3, 0.8, 0.95), K.merah, { p: [0, 1.25, 0], grad: '#7d1d16' }], [box(0.34, 0.1, 1.0), K.kuning, { p: [0, 1.0, 0] }], [ico(0.26, 1), '#e8cf94', { p: [0, 1.95, 0] }], [cone(0.55, 0.34, 9), '#d8b05a', { p: [0, 2.2, 0] }], ...eyes(0.22, 1.98, 0.09, 0.04, K.hitam)]);

const ROCK_MODELS = [
    () => assemble([[ico(0.82, 0), '#a49c90', { p: [0, 0.42, 0], s: [1, 0.72, 1], grad: '#6d655b' }], [cyl(0.55, 0.62, 0.16, 7), '#7cb347', { p: [0, 0.94, 0] }]], 0.05),
    () => assemble([[box(1.25, 0.95, 1.2), '#968d80', { p: [0, 0.47, 0], grad: '#5f574d' }], [box(1.28, 0.12, 1.23), '#b8301f', { p: [0, 0.62, 0] }], [box(1.1, 0.12, 1.05), '#c9beac', { p: [0, 0.98, 0] }]], 0.04),
];
const potModel = () => { const pts = [[0, 0], [0.26, 0.02], [0.4, 0.28], [0.38, 0.5], [0.17, 0.7], [0.17, 0.8], [0.25, 0.86]].map(p => new THREE.Vector2(...p));
    return assemble([[new THREE.LatheGeometry(pts, 9), '#c4623a', { grad: '#7d3219' }], [cyl(0.405, 0.405, 0.07, 9), K.putih, { p: [0, 0.42, 0] }], [cyl(0.41, 0.4, 0.05, 9), K.hitam, { p: [0, 0.34, 0] }]], 0.05); };

// Tongkonan: atap melengkung seperti perahu di atas rumah panggung
function tongkonanModel() {
    const parts = [];
    for (const x of [-1.9, -0.65, 0.65, 1.9]) for (const z of [-1.0, 0, 1.0]) parts.push([cyl(0.13, 0.16, 1.7, 6), K.kayuTua, { p: [x, 0.85, z] }]);
    parts.push([box(4.7, 0.2, 2.7), K.kayu, { p: [0, 1.75, 0] }], [box(4.3, 1.7, 2.3), '#3a1d12', { p: [0, 2.65, 0] }], [box(4.75, 0.18, 2.75), K.kuning, { p: [0, 3.5, 0] }]);
    for (const s of [-1, 1]) {
        parts.push([cyl(0.13, 0.17, 5.4, 6), K.merah, { p: [s * 3.9, 2.7, 0] }]);
        for (let i = 0; i < 5; i++) parts.push([cone(0.07, 0.75, 5), K.putih, { p: [s * 4.08, 2.0 + i * 0.5, 0.34], r: [1.1, 0, 0] }], [cone(0.07, 0.75, 5), K.putih, { p: [s * 4.08, 2.0 + i * 0.5, -0.34], r: [-1.1, 0, 0] }]);
    }
    // Atap: penampang segitiga yang ditarik sepanjang lengkungan
    const N = 16, L = 5.6, tri = [], under = [];
    const sec = i => { const t = i / N * 2 - 1, a = Math.abs(t); return { x: t * L, ridge: 5.0 + a ** 2.2 * 2.7, eave: 3.45 + a ** 2 * 2.45, w: 2.05 * (1 - a ** 3 * 0.72) }; };
    const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < N; i++) {
        const p = sec(i), q = sec(i + 1);
        for (const s of [1, -1]) {
            const a = [p.x, p.ridge, 0], b = [q.x, q.ridge, 0], c = [q.x, q.eave, s * q.w], d = [p.x, p.eave, s * p.w];
            s > 0 ? quad(tri, a, d, c, b) : quad(tri, a, b, c, d);
            const a2 = [p.x, p.ridge - 0.35, 0], b2 = [q.x, q.ridge - 0.35, 0];
            s > 0 ? quad(under, a2, b2, c, d) : quad(under, a2, d, c, b2);
        }
    }
    const mk = arr => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return g; };
    parts.push([mk(tri), '#6b4528', { grad: '#3b2415' }], [mk(under), '#a92a20', {}]);
    for (const i of [0, N]) { const p = sec(i), s = Math.sign(p.x); parts.push([box(0.12, 0.22, p.w * 2), K.kuning, { p: [p.x, p.eave + 0.05, 0] }], [new THREE.OctahedronGeometry(0.32), K.kuning, { p: [p.x - s * 0.1, p.ridge, 0], s: [0.5, 1.2, 1] }]); }
    return assemble(parts, 0.04);
}

const chestBody = () => assemble([[box(0.8, 0.5, 1.15), '#7a431f', { p: [0, 0.27, 0], grad: '#4a2510' }], ...[-0.5, 0.5].map(z => [box(0.86, 0.56, 0.1), K.kuning, { p: [0, 0.28, z] }])]);
const chestLid = () => assemble([[cyl(0.42, 0.42, 1.18, 8), '#8f5226', { r: [1.57, 0, 0], s: [1, 1, 0.65] }], ...[-0.5, 0.5].map(z => [cyl(0.45, 0.45, 0.1, 8), K.kuning, { p: [0, 0, z], r: [1.57, 0, 0], s: [1, 1, 0.68] }]), [box(0.1, 0.24, 0.2), K.kuning, { p: [0.42, -0.02, 0] }]]);

// ─── Penyihir ────────────────────────────────────────────────
const wajah = () => [[sph(0.27, 8, 6), '#1a1013', { p: [0.15, 0.17, 0] }], ...eyes(0.37, 0.2, 0.1, 0.055, '#ffe77a')];
// Tutup kepala membedakan siluet tiap penyihir
const HERO_HEAD = {
    ember: c => [[ico(0.38, 1), c.main, { p: [-0.03, 0.2, 0], grad: c.dark }], [cone(0.3, 0.75, 7), c.main, { p: [-0.32, 0.5, 0], r: [0, 0, 0.95], grad: c.dark }], [sph(0.09, 6, 5), K.kuning, { p: [-0.62, 0.7, 0] }], [tor(0.27, 0.05, 5, 12), K.kuning, { p: [0.2, 0.18, 0], r: [0, 1.57, 0] }]],
    // Caping lebar
    marina: c => [[ico(0.36, 1), c.main, { p: [-0.04, 0.16, 0], grad: c.dark }], [cone(0.82, 0.42, 14), '#e3c078', { p: [0.02, 0.56, 0], grad: '#b98a45' }], [cyl(0.4, 0.44, 0.07, 14), c.main, { p: [0.02, 0.5, 0] }], [sph(0.07, 6, 5), K.merah, { p: [0.02, 0.79, 0] }]],
    // Tudung batu bertanduk kerbau
    terra: c => [[ico(0.42, 0), '#9a9184', { p: [-0.05, 0.24, 0], grad: '#645c50' }], [cyl(0.42, 0.44, 0.1, 9), c.sash, { p: [-0.03, 0.34, 0] }], ...[1, -1].flatMap(z => [[cone(0.11, 0.55, 6), K.putih, { p: [0, 0.5, z * 0.46], r: [z * 1.1, 0, 0] }], [cone(0.075, 0.4, 6), K.putih, { p: [0, 0.74, z * 0.7], r: [z * 0.2, 0, 0] }]])],
    // Jambul petir
    volt: c => [[ico(0.36, 1), c.main, { p: [-0.05, 0.19, 0], grad: c.dark }], ...[[0.12, 0.58, 0.5, -0.35], [-0.1, 0.66, 0.62, 0.05], [-0.33, 0.56, 0.6, 0.55], [-0.48, 0.32, 0.5, 1.1]].map(([x, y, h, r], i) => [cone(0.13, h, 4), i % 2 ? '#ffe27a' : K.kuning, { p: [x, y, 0], r: [0, 0, r], grad: '#d9861f' }]), [box(0.06, 0.1, 0.62), K.kuning, { p: [0.3, 0.37, 0] }]],
};
const WITCH = {
    body: c => assemble([[cyl(0.26, 0.47, 0.82, 8), c.main, { p: [0, 0.78, 0], grad: c.dark }], [cyl(0.48, 0.5, 0.1, 8), K.kuning, { p: [0, 0.42, 0] }], [cyl(0.33, 0.35, 0.1, 8), K.hitam, { p: [0, 0.86, 0] }], [box(0.1, 0.14, 0.16), K.kuning, { p: [0.33, 0.86, 0] }], [cyl(0.31, 0.4, 0.16, 8), c.sash, { p: [0, 1.15, 0] }]]),
    head: (c, id) => assemble([...HERO_HEAD[id](c), ...wajah()]),
    leg: () => assemble([[box(0.18, 0.42, 0.18), '#3a2016', { p: [0, -0.2, 0] }], [box(0.3, 0.12, 0.2), K.hitam, { p: [0.05, -0.4, 0] }]]),
    arm: c => assemble([[cyl(0.09, 0.13, 0.5, 6), c.main, { p: [0, -0.22, 0], grad: c.dark }], [cyl(0.14, 0.14, 0.06, 6), K.kuning, { p: [0, -0.44, 0] }], [sph(0.1, 6, 5), '#ffd3a6', { p: [0, -0.52, 0] }]]),
    staff: () => assemble([[cyl(0.045, 0.06, 1.75, 6), '#7a4a28', { p: [0, 0.1, 0], grad: '#432312' }], [tor(0.17, 0.045, 5, 10), K.kuning, { p: [0, 1.15, 0] }], ...[0.15, 0.4, 0.65].map((y, i) => [cyl(0.065, 0.065, 0.06, 6), i % 2 ? K.putih : K.merah, { p: [0, y, 0] }])]),
};
