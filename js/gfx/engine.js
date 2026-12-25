// ============================================================
//  PASSURA 3D — js/gfx/engine.js
//  Renderer, cahaya, langit, kamera, kualitas otomatis, dan
//  "kuas" serba-instan: bentuk, cahaya, pita, serta cap tanah
// ============================================================

const GFX = { t: 0, level: 2, ratio: 1 };
let renderer, scene, cam, sun, hemi, skyMat, TEX;
const uTime = { value: 0 }, uCull = { value: 7 }, uRim = { value: null };

const _col = new Map();
function rgb(hex) { // Warna linear, disimpan supaya tidak dihitung berulang
    let c = _col.get(hex);
    if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; _col.set(hex, c); }
    return c;
}

// ─── Material kayu ukir: Lambert + gerak kaki/sayap di GPU ───
const LIMB_GLSL = `
    attribute vec4 limb; attribute vec4 aAnim; varying float vFlash;
    vec3 moveLimb(vec3 p){
        if (limb.x == 0.0 || aAnim.y == 0.0) return p;
        float a = (limb.w > 0.5 ? sin(aAnim.x * 5.0) * 0.8 : sin(aAnim.x)) * limb.x * aAnim.y;
        float c = cos(a), s = sin(a);
        if (limb.w > 0.5) { vec2 d = p.yz - vec2(limb.z, 0.0); p.yz = vec2(limb.z, 0.0) + mat2(c, s, -s, c) * d; }
        else { vec2 d = p.xy - limb.yz; p.xy = limb.yz + mat2(c, s, -s, c) * d; }
        return p;
    }`;
function animify(mat, outline = 0) {
    mat.onBeforeCompile = sh => {
        sh.uniforms.uCull = uCull; sh.uniforms.uRim = uRim;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDz;\n' + (outline ? 'attribute vec3 hull;' : '') + LIMB_GLSL)
            .replace('#include <begin_vertex>', `vec3 transformed = moveLimb(position${outline ? ` + hull * ${outline.toFixed(3)}` : ''}); vFlash = aAnim.z;`)
            .replace('#include <project_vertex>', '#include <project_vertex>\nvDz = -mvPosition.z;');
        // Musuh yang berdiri di antara kamera dan penyihir dibuat tembus
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDz; uniform float uCull; uniform vec3 uRim;')
            .replace('void main() {', 'void main() {\nif (vDz < uCull - 1.6 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) + mod(floor(gl_FragCoord.y), 2.0) > 0.5) discard;');
        if (!outline) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlash;')
            .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.97, 0.9), clamp(vFlash, 0.0, 0.85));')
            // Cahaya tepi: siluet tokoh tetap terbaca di atas latar yang ramai
            .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.4); outgoingLight += uRim * rim * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.6, 0.0, 1.0));\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'anim' + outline;
    return mat;
}
// Daun/batang yang menghalangi kamera dibuat berlubang halus
function seeThrough(mat, sway) {
    mat.onBeforeCompile = sh => {
        sh.uniforms.uTime = uTime; sh.uniforms.uCull = uCull;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vVP;')
            .replace('#include <begin_vertex>', `vec3 transformed = position;
            #ifdef USE_INSTANCING
                float ph = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2];
                float k = max(0.0, position.y - ${sway > 0.1 ? '0.05' : sway ? '1.0' : '99.0'}) * ${(sway || 0).toFixed(3)};
                transformed.x += sin(uTime * 1.3 + ph) * k; transformed.z += cos(uTime * 1.05 + ph) * k * 0.7;
            #endif`)
            .replace('#include <project_vertex>', '#include <project_vertex>\nvVP = mvPosition.xyz;');
        if (sway > 0.1) return; // Rumput pendek tidak perlu dibuat tembus
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCull; varying vec3 vVP;')
            .replace('void main() {', `void main() {
            float dz = -vVP.z;
            if (dz < uCull) {
                float r = length(vVP.xy / dz);
                float hide = smoothstep(0.62, 0.3, r) * smoothstep(uCull, uCull - 1.2, dz);
                hide = max(hide, smoothstep(0.62 * uCull, 0.4 * uCull, dz)); // Daun yang menempel di depan kamera
                vec2 q = floor(mod(gl_FragCoord.xy, 4.0));
                float d = fract(dot(q, vec2(0.25, 0.4375)) + 0.5 * mod(q.x + q.y, 2.0));
                if (hide > d * 0.98 + 0.01) discard;
            }`);
    };
    mat.customProgramCacheKey = () => 'see' + (sway || 0);
    return mat;
}

// Air sawah: memantulkan warna langit, berkilau searah matahari
let waterMat;
function makeWater() {
    waterMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uTime, top: skyMat.uniforms.top, low: skyMat.uniforms.low, sunC: skyMat.uniforms.sunC, sd: skyMat.uniforms.sd, fogC: { value: new THREE.Color() }, fogN: { value: 30 }, fogF: { value: 88 } },
        vertexShader: 'varying vec3 wp; varying float vd; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; vec4 mv = viewMatrix * w; vd = -mv.z; gl_Position = projectionMatrix * mv; }',
        fragmentShader: `varying vec3 wp; varying float vd; uniform float uTime, fogN, fogF; uniform vec3 top, low, sunC, sd, fogC;
            float w(vec2 p){ return sin(p.x * 1.7 + uTime * 0.9) * 0.5 + sin(p.y * 2.3 - uTime * 0.7 + p.x) * 0.35 + sin((p.x + p.y) * 4.1 + uTime * 1.6) * 0.18; }
            void main(){
                vec2 p = wp.xz; float e = 0.12; vec3 n = normalize(vec3(w(p) - w(p + vec2(e, 0.0)), 1.5, w(p) - w(p + vec2(0.0, e))));
                vec3 v = normalize(cameraPosition - wp), r = reflect(-v, n);
                float f = 0.25 + 0.75 * pow(1.0 - max(0.0, v.y), 2.5);
                vec3 c = mix(vec3(0.10, 0.24, 0.20), mix(low, top, clamp(r.y * 1.15, 0.0, 1.0)), f);
                c += sunC * pow(max(0.0, dot(r, sd)), 90.0) * 1.6;
                c += vec3(0.5) * smoothstep(0.93, 0.98, sin(p.x * 3.0 + w(p) * 3.0) * sin(p.y * 3.0 + uTime * 0.5)) * 0.35;
                c = mix(c, fogC, smoothstep(fogN, fogF, vd));
                gl_FragColor = vec4(c, 0.86); \n#include <colorspace_fragment>\n }`,
    });
}

// Lava: kerak gelap di atas aliran yang menyala
let lavaMat;
function makeLava() {
    lavaMat = new THREE.ShaderMaterial({
        uniforms: { uTime, fogC: waterMat.uniforms.fogC, fogN: waterMat.uniforms.fogN, fogF: waterMat.uniforms.fogF },
        vertexShader: waterMat.vertexShader,
        fragmentShader: `varying vec3 wp; varying float vd; uniform float uTime, fogN, fogF; uniform vec3 fogC;
            float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
            void main(){
                vec2 p = wp.xz + vec2(uTime * 0.12, uTime * 0.07); float a = n(p * 1.1 + n(p * 2.3 + uTime * 0.15) * 1.4), b = abs(a - 0.5) * 2.0;
                vec3 c = mix(vec3(1.0, 0.78, 0.25), vec3(0.93, 0.24, 0.05), smoothstep(0.0, 0.32, b)); c = mix(c, vec3(0.30, 0.05, 0.03), smoothstep(0.5, 0.75, b));
                gl_FragColor = vec4(mix(c, fogC, smoothstep(fogN, fogF, vd)), 1.0); \n#include <colorspace_fragment>\n }`,
    });
}

let MAT;
function makeMaterials() {
    const L = o => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
    MAT = {
        wood: animify(L()), player: animify(L()),
        outline: animify(new THREE.MeshBasicMaterial({ color: '#1a100c', side: THREE.BackSide }), 0.032),
        outlineBig: animify(new THREE.MeshBasicMaterial({ color: '#1a100c', side: THREE.BackSide }), 0.06),
        terrain: L(), tree: seeThrough(L(), 0.022), rock: L(), house: seeThrough(L({ side: THREE.DoubleSide }), 0),
        pillar: seeThrough(L(), 0.0001),
        lamp: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
        lit: new THREE.MeshLambertMaterial({ flatShading: true }), flat: new THREE.MeshBasicMaterial(),
        ghost: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    };
}

// Kirim hanya bagian buffer yang terpakai ke GPU
function pushRange(a, n) { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; }

// ─── Kuas 1: bentuk padat instan ─────────────────────────────
class Batch {
    constructor(geo, mat, cap, shadow) {
        this.m = new THREE.InstancedMesh(geo, mat, cap);
        this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        this.m.instanceColor.setUsage(THREE.DynamicDrawUsage);
        this.m.frustumCulled = false; this.m.castShadow = !!shadow;
        this.cap = cap; this.n = 0;
        scene.add(this.m);
    }
    flush() {
        this.m.count = this.n; this.m.visible = this.n > 0;
        if (this.n) { pushRange(this.m.instanceMatrix, this.n * 16); pushRange(this.m.instanceColor, this.n * 3); }
        this.n = 0;
    }
}

// ─── Kumpulan benda diam ─────────────────────────────────────
// Satu gambar untuk semua benda sejenis. Tiap frame hanya benda yang masuk
// pandangan kamera (atau cukup dekat untuk menjatuhkan bayangan) yang dikirim.
class Flock {
    constructor(geo, mat, list, fn, { shadow = true, receive = false, far = 98, tint = null } = {}) {
        const n = list.length, o = new THREE.Object3D(), c = new THREE.Vector3();
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const bs = geo.boundingSphere;
        this.n = n; this.far = far; this.all = new Float32Array(n * 16); this.ball = new Float32Array(n * 4); this.tint = tint && new Float32Array(n * 3);
        const m = this.m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = receive;
        if (tint) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
        list.forEach((it, i) => {
            fn(o, it, i); o.updateMatrix(); o.matrix.toArray(this.all, i * 16);
            c.copy(bs.center).applyMatrix4(o.matrix);
            this.ball.set([c.x, c.y, c.z, bs.radius * Math.max(o.scale.x, o.scale.y, o.scale.z)], i * 4);
            if (tint) { const k = tint(it, i); this.tint.set([k.r, k.g, k.b], i * 3); }
        });
        // Bayangan cukup digambar dari benda di sekitar pemain; mereka ditaruh paling depan
        m.onBeforeShadow = () => { m.count = this.cast; }; m.onAfterShadow = () => { m.count = this.total; };
        this.cast = this.total = 0; Flock.all.push(this); GFX.world.add(m);
    }
    hide(i) { this.ball[i * 4 + 3] = -1; }
    cull() {
        const { all, ball, n, m } = this, out = m.instanceMatrix.array, col = this.tint && m.instanceColor.array, sh = m.castShadow && sun.castShadow;
        let k = 0;
        for (let pass = sh ? 0 : 1; pass < 2; pass++) {
            for (let i = 0; i < n; i++) {
                const q = i * 4, r = ball[q + 3]; if (r < 0) continue;
                const x = ball[q], z = ball[q + 2], dekat = sh && near(x, z, 32 + r);
                if (pass ? dekat || !seen(x, ball[q + 1], z, r, this.far) : !dekat) continue;
                const a = i * 16, b = k * 16; for (let j = 0; j < 16; j++) out[b + j] = all[a + j];
                if (col) { col[k * 3] = this.tint[i * 3]; col[k * 3 + 1] = this.tint[i * 3 + 1]; col[k * 3 + 2] = this.tint[i * 3 + 2]; }
                k++;
            }
            if (!pass) this.cast = k;
        }
        this.total = m.count = k; m.visible = k > 0;
        if (k) { pushRange(m.instanceMatrix, k * 16); if (col) pushRange(m.instanceColor, k * 3); }
    }
}
Flock.all = [];

// Enam bidang pandangan kamera, dihitung sekali tiap frame
const VIEW = new Float32Array(24);
function readView() {
    cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const e = GFX.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    for (let i = 0; i < 6; i++) {
        const k = i >> 1, s = i & 1 ? -1 : 1, j = i * 4;
        let l = 0; for (let c = 0; c < 4; c++) { VIEW[j + c] = e[c * 4 + 3] + s * e[c * 4 + k]; if (c < 3) l += VIEW[j + c] ** 2; }
        l = Math.sqrt(l) || 1; for (let c = 0; c < 4; c++) VIEW[j + c] /= l;
    }
}
function seen(x, y, z, r, far = 98) { // Apakah bola ini masuk pandangan dan belum tertelan kabut?
    const dx = x - cam.position.x, dz = z - cam.position.z, f = far + r; if (dx * dx + dz * dz > f * f) return false;
    for (let j = 0; j < 20; j += 4) if (VIEW[j] * x + VIEW[j + 1] * y + VIEW[j + 2] * z + VIEW[j + 3] < -r) return false;
    return true;
}
function near(x, z, r) { const dx = x - sun.target.position.x, dz = z - sun.target.position.z; return dx * dx + dz * dz < r * r; }

const _o = { m: null, p: null, q: null, s: null, e: null };
const SHAPES = {};
function initShapes() {
    _o.m = new THREE.Matrix4(); _o.p = new THREE.Vector3(); _o.q = new THREE.Quaternion(); _o.s = new THREE.Vector3(); _o.e = new THREE.Euler(0, 0, 0, 'YXZ');
    const g = {
        ico: () => new THREE.IcosahedronGeometry(1, 0), ball: () => new THREE.IcosahedronGeometry(1, 2), box: () => new THREE.BoxGeometry(1, 1, 1), cone: () => new THREE.ConeGeometry(1, 1, 6),
        cyl: () => new THREE.CylinderGeometry(1, 1, 1, 10), oct: () => new THREE.OctahedronGeometry(1), ring: () => new THREE.TorusGeometry(1, 0.09, 5, 28), tube: () => new THREE.CylinderGeometry(1, 0.35, 1, 14, 1, true), arch: () => new THREE.CylinderGeometry(1, 1, 1, 12, 1, true, -0.95, 1.9),
    };
    SHAPES.chip = new Batch(new THREE.TetrahedronGeometry(1), MAT.flat, 1600);
    for (const k of ['ico', 'box', 'cone', 'oct', 'cyl']) SHAPES[k] = new Batch(g[k](), MAT.lit, 420, true);
    for (const k of ['ico', 'ball', 'oct', 'box', 'cone', 'ring', 'cyl']) SHAPES[k + '*'] = new Batch(g[k](), MAT.flat, 420);
    for (const k of ['ball', 'tube', 'arch', 'cyl', 'cone', 'box']) SHAPES[k + '~'] = new Batch(g[k](), MAT.ghost, 120);
}
// shape: 'ico' = kena cahaya, 'ico*' = menyala, 'ball~' = tembus pandang
function put(shape, x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) {
    const b = SHAPES[shape];
    if (b.n >= b.cap) return;
    _o.m.compose(_o.p.set(x, y, z), _o.q.setFromEuler(_o.e.set(rx, ry, rz)), _o.s.set(sx, sy, sz));
    _o.m.toArray(b.m.instanceMatrix.array, b.n * 16);
    const c = rgb(color), a = b.m.instanceColor.array, i = b.n * 3;
    a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2];
    b.n++;
}

// ─── Kuas 2: titik cahaya aditif ─────────────────────────────
const Glow = { cap: 3000, n: 0 };
function initGlow() {
    const g = new THREE.BufferGeometry();
    Glow.p = new THREE.BufferAttribute(new Float32Array(Glow.cap * 3), 3); Glow.c = new THREE.BufferAttribute(new Float32Array(Glow.cap * 4), 4);
    for (const a of [Glow.p, Glow.c]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', Glow.p); g.setAttribute('gc', Glow.c);
    Glow.scale = { value: 600 };
    const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: Glow.scale },
        vertexShader: 'attribute vec4 gc; varying vec3 vC; uniform float uS; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = gc.rgb * smoothstep(1.2, 4.5, -mv.z); gl_PointSize = min(420.0, gc.a * uS / max(0.6, -mv.z)); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); a = a * a * 0.75 + smoothstep(0.35, 0.0, d) * 0.6; gl_FragColor = vec4(vC * a, 1.0); \n#include <colorspace_fragment>\n }',
    });
    Glow.m = new THREE.Points(g, m); Glow.m.frustumCulled = false; Glow.m.renderOrder = 6; scene.add(Glow.m);
}
function glow(x, y, z, size, color, a = 1) {
    if (Glow.n >= Glow.cap || a <= 0.01) return;
    const c = rgb(color), i = Glow.n++, p = Glow.p.array, q = Glow.c.array, j = i * 3, k = i * 4;
    p[j] = x; p[j + 1] = y; p[j + 2] = z; q[k] = c[0] * a; q[k + 1] = c[1] * a; q[k + 2] = c[2] * a; q[k + 3] = size;
}

// ─── Kuas 3 & 4: pita menghadap kamera, dan cap yang menempel di tanah ─
class Soup {
    constructor(cap, mat, order) {
        this.cap = cap; this.n = 0;
        const g = new THREE.BufferGeometry();
        this.p = new THREE.BufferAttribute(new Float32Array(cap * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(cap * 4), 4);
        for (const a of [this.p, this.c]) a.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('position', this.p); g.setAttribute('color', this.c);
        this.g = g; this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.renderOrder = order; scene.add(this.m);
    }
    v(x, y, z, c, a) { const i = this.n++; const p = this.p.array, k = this.c.array; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; k[i * 4] = c[0]; k[i * 4 + 1] = c[1]; k[i * 4 + 2] = c[2]; k[i * 4 + 3] = a; }
    flush() {
        this.g.setDrawRange(0, this.n); this.m.visible = this.n > 0;
        if (this.n) { pushRange(this.p, this.n * 3); pushRange(this.c, this.n * 4); }
        this.n = 0;
    }
}
let Ribbons, Decals;
// pts: [x,y,z, x,y,z, ...]
function ribbon(pts, w0, w1, color, a0 = 1, a1 = 1) {
    const c = rgb(color), n = pts.length / 3, cp = cam.position;
    if (n < 2 || Ribbons.n + n * 6 > Ribbons.cap) return;
    let px, py, pz, qx, qy, qz, pa;
    for (let i = 0; i < n; i++) {
        const j = Math.min(i, n - 2) * 3, k = i * 3;
        const dx = pts[j + 3] - pts[j], dy = pts[j + 4] - pts[j + 1], dz = pts[j + 5] - pts[j + 2];
        const ex = cp.x - pts[k], ey = cp.y - pts[k + 1], ez = cp.z - pts[k + 2];
        let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex;
        const l = Math.hypot(sx, sy, sz) || 1, t = i / (n - 1), w = lerp(w0, w1, t) * 0.5, a = lerp(a0, a1, t) * clamp((Math.hypot(ex, ey, ez) - 1.8) / 4, 0, 1);
        sx *= w / l; sy *= w / l; sz *= w / l;
        const ax = pts[k] + sx, ay = pts[k + 1] + sy, az = pts[k + 2] + sz, bx = pts[k] - sx, by = pts[k + 1] - sy, bz = pts[k + 2] - sz;
        if (i) { const R = Ribbons; R.v(px, py, pz, c, pa); R.v(qx, qy, qz, c, pa); R.v(ax, ay, az, c, a); R.v(ax, ay, az, c, a); R.v(qx, qy, qz, c, pa); R.v(bx, by, bz, c, a); }
        px = ax; py = ay; pz = az; qx = bx; qy = by; qz = bz; pa = a;
    }
}
const ARC = {}; // Tabel lingkaran supaya sin/cos tidak dihitung berulang
function lingkar(n) { let t = ARC[n]; if (!t) { t = ARC[n] = new Float32Array(n * 2 + 2); for (let i = 0; i <= n; i++) { t[i * 2] = Math.cos(i / n * Math.PI * 2); t[i * 2 + 1] = Math.sin(i / n * Math.PI * 2); } } return t; }
// Cincin/cakram yang mengikuti lekuk tanah. x,y,r dalam px game.
function decal(x, y, r0, r1, color, a0, a1, seg = 28, lift = 0.07) {
    if (Decals.n + seg * 6 > Decals.cap || r1 <= 0) return;
    if (!seen(toX(x), groundH(x, y), toZ(y), r1 / U + 1.5)) return;
    const c = rgb(color), D = Decals, T = lingkar(seg);
    let ax, ay, az, bx, by, bz;
    for (let i = 0; i <= seg; i++) {
        const cs = T[i * 2], sn = T[i * 2 + 1], x0 = x + cs * r0, y0 = y + sn * r0, x1 = x + cs * r1, y1 = y + sn * r1;
        const px = toX(x0), py = groundH(x0, y0) + lift, pz = toZ(y0), qx = toX(x1), qy = groundH(x1, y1) + lift, qz = toZ(y1);
        if (i) { D.v(ax, ay, az, c, a0); D.v(px, py, pz, c, a0); D.v(bx, by, bz, c, a1); D.v(bx, by, bz, c, a1); D.v(px, py, pz, c, a0); D.v(qx, qy, qz, c, a1); }
        ax = px; ay = py; az = pz; bx = qx; by = qy; bz = qz;
    }
}
function decalDisc(x, y, r, color, a0, a1, seg = 28) { // Berlapis agar tetap menempel di tanah berundak
    const k = r > 60 ? 4 : 2;
    for (let i = 0; i < k; i++) decal(x, y, r * i / k, r * (i + 1) / k, color, lerp(a0, a1, i / k), lerp(a0, a1, (i + 1) / k), seg);
}
function decalLine(x0, y0, x1, y1, w, color, a0, a1) {
    const c = rgb(color), D = Decals, len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.ceil(len / 26));
    if (D.n + n * 6 > D.cap) return;
    const nx = -(y1 - y0) / len * w / 2, ny = (x1 - x0) / len * w / 2;
    let o = null;
    for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), a = lerp(a0, a1, t);
        const k = [toX(x + nx), groundH(x + nx, y + ny) + 0.08, toZ(y + ny), toX(x - nx), groundH(x - nx, y - ny) + 0.08, toZ(y - ny), a];
        if (o) { D.v(o[0], o[1], o[2], c, o[6]); D.v(k[0], k[1], k[2], c, a); D.v(o[3], o[4], o[5], c, o[6]); D.v(o[3], o[4], o[5], c, o[6]); D.v(k[0], k[1], k[2], c, a); D.v(k[3], k[4], k[5], c, a); }
        o = k;
    }
}

// ─── Suasana langit berubah sepanjang permainan ──────────────
const MOODS = {
    pagi:   { top: '#3f9fc4', mid: '#a9dcd2', low: '#ffe2ae', sun: '#fff0cc', sunI: 3.3, sky: '#d4f0ff', gnd: '#7d8f4e', hemiI: 1.75 },
    siang:  { top: '#2b86c9', mid: '#8fd0e6', low: '#e4f3d8', sun: '#fff6e0', sunI: 3.6, sky: '#d8f1ff', gnd: '#86994f', hemiI: 1.8 },
    senja:  { top: '#4a3f87', mid: '#d8708a', low: '#ffb25e', sun: '#ffb877', sunI: 3.3, sky: '#e6c2e0', gnd: '#8a6a45', hemiI: 1.55 },
    malam:  { top: '#0f1537', mid: '#27407a', low: '#5b7fb0', sun: '#b9ccff', sunI: 2.1, sky: '#8fa8ea', gnd: '#3c4f58', hemiI: 1.6 },
    kabut:  { top: '#4b86ad', mid: '#a5c3d2', low: '#dfe9e6', sun: '#f4f3ea', sunI: 3.0, sky: '#dbeaf5', gnd: '#7f8a7a', hemiI: 1.85 },
    bara:   { top: '#22131f', mid: '#6e2f33', low: '#e8794a', sun: '#ffb68c', sunI: 2.9, sky: '#f2bfb0', gnd: '#6a4640', hemiI: 1.65 },
    bos:    { top: '#2a0d1c', mid: '#8a2430', low: '#ff7a45', sun: '#ffb08a', sunI: 3.0, sky: '#ffbfae', gnd: '#6b3a35', hemiI: 1.5 },
    abadi:  { top: '#0d2a3f', mid: '#2a7f86', low: '#c9f0a0', sun: '#e6ffd0', sunI: 2.7, sky: '#aef0e0', gnd: '#4a6a50', hemiI: 1.6 },
};
const mood = {};
// Saat bos muncul langit memerah, tetapi warna khas petanya tetap terasa
const mixMoods = (a, b, k) => { const o = {}; for (const f in a) o[f] = typeof a[f] === 'number' ? lerp(a[f], b[f], k) : '#' + new THREE.Color(a[f]).lerp(new THREE.Color(b[f]), k).getHexString(); return o; };
const bossMoods = new Map();
function moodFor() {
    const m = baseMood();
    if (gameState === 'start' || !enemies.some(e => e.isBoss && !e.dead)) return m;
    if (!bossMoods.has(m)) bossMoods.set(m, mixMoods(m, MOODS.bos, 0.45));
    return bossMoods.get(m);
}
function baseMood() {
    if (gameState === 'start') return MOODS.pagi;
    // Endless: hari berputar cepat supaya langitnya tidak pernah lama sama
    if (wave.endless) return [MOODS.abadi, MOODS.malam, MOODS.siang, MOODS.senja][Math.floor((wave.time - RUN_TIME) / 90) % 4];
    return MOODS[STAGES[wave.stage].mood];
}
function updateMood(dt, snap) {
    const m = moodFor(), k = snap ? 1 : 1 - Math.exp(-dt * 0.9);
    for (const f of ['top', 'mid', 'low', 'sun', 'sky', 'gnd']) {
        if (!mood[f]) mood[f] = new THREE.Color(m[f]);
        mood[f].lerp(GFX.tmpC.set(m[f]), k);
    }
    mood.sunI = lerp(mood.sunI ?? m.sunI, m.sunI, k); mood.hemiI = lerp(mood.hemiI ?? m.hemiI, m.hemiI, k);
    skyMat.uniforms.top.value.copy(mood.top); skyMat.uniforms.mid.value.copy(mood.mid); skyMat.uniforms.low.value.copy(mood.low); skyMat.uniforms.sunC.value.copy(mood.sun);
    scene.fog.color.copy(mood.low).lerp(mood.mid, 0.45);
    // Tiap wilayah memberi warna kabut dan jarak pandang sendiri
    const w = gameState === 'start' ? [0, 0, 0, 0] : regionLook(player.x / TILE, player.y / TILE);
    GFX.reg = GFX.reg || [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) GFX.reg[i] = lerp(GFX.reg[i], w[i], snap ? 1 : 1 - Math.exp(-dt * 1.2));
    const R = GFX.reg, tint = [['#d6f0b0', 0.22], ['#ffd2a0', 0.26], ['#a9c6e6', 0.4], ['#d9653c', 0.4]];
    for (let i = 0; i < 4; i++) scene.fog.color.lerp(GFX.tmpC.set(tint[i][0]).multiplyScalar(Math.max(0.35, mood.sunI / 3.4)), tint[i][1] * R[i]);
    scene.fog.near = 30 - R[2] * 12 - R[1] * 3 + R[0] * 6 - R[3] * 10; scene.fog.far = 90 - R[2] * 16 + R[0] * 12 - R[3] * 10;
    waterMat.uniforms.fogC.value.copy(scene.fog.color); waterMat.uniforms.fogN.value = scene.fog.near; waterMat.uniforms.fogF.value = scene.fog.far;
    uRim.value.copy(mood.sun).multiplyScalar(0.42).lerp(GFX.tmpC.copy(mood.sky).multiplyScalar(0.5), 0.35);
    sun.color.copy(mood.sun); sun.intensity = mood.sunI;
    hemi.color.copy(mood.sky); hemi.groundColor.copy(mood.gnd); hemi.intensity = mood.hemiI;
}

const SUN_DIR = [0.52, 0.72, 0.38];
function initEngine() {
    const canvas = document.getElementById('game');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // Lihat render()
    scene = new THREE.Scene(); scene.fog = new THREE.Fog('#cfe8d0', 30, 88);
    cam = new THREE.PerspectiveCamera(62, 1, 0.1, 380);
    GFX.tmpC = new THREE.Color(); GFX.vp = new THREE.Matrix4();
    hemi = new THREE.HemisphereLight('#fff', '#888', 1.7); scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff', 3.2); sun.castShadow = true; scene.add(sun, sun.target);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 120;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;

    skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sd: { value: new THREE.Vector3(...SUN_DIR).normalize() }, uTime },
        vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        // Matahari bersinar memakai siluet Pa'Barre Allo
        fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sunC, sd; uniform float uTime;
            void main(){ vec3 n = normalize(d); float h = n.y;
                vec3 c = mix(low, mid, smoothstep(-0.02, 0.2, h)); c = mix(c, top, smoothstep(0.16, 0.75, h));
                vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), sd)), u = cross(sd, r);
                vec2 q = vec2(dot(n, r), dot(n, u)) / max(0.05, dot(n, sd)); float l = length(q), a = atan(q.y, q.x) + uTime * 0.02;
                float front = step(0.0, dot(n, sd));
                float ray = abs(fract(a / 6.28318 * 16.0) - 0.5) * 2.0;
                float tri = step(l, 0.105 + 0.07 * ray) * step(0.112, l);
                c = mix(c, sunC, front * (tri * 0.75 + smoothstep(0.1, 0.094, l)));
                c += sunC * front * 0.28 * exp(-l * 3.2);
                gl_FragColor = vec4(c, 1.0); \n#include <colorspace_fragment>\n }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), skyMat); sky.renderOrder = 30; /* Paling akhir: piksel yang sudah tertutup tidak dihitung lagi */ sky.frustumCulled = false; GFX.sky = sky; scene.add(sky);

    uRim.value = new THREE.Color();
    makeWater(); makeLava(); makeMaterials(); TEX = makeTextures(); initShapes(); initGlow();
    Ribbons = new Soup(9000, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), 5);
    Decals = new Soup(30000, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 2);
    window.addEventListener('resize', resizeEngine);
    applyQuality();
    updateMood(0, true);
}

// ─── Kualitas: 0 ringan, 1 sedang, 2 tinggi. "auto" menyesuaikan sendiri ─
function applyQuality() {
    GFX.level = settings.quality === 'auto' ? (GFX.autoLevel ?? 2) : { rendah: 0, sedang: 1, tinggi: 2 }[settings.quality] ?? 2;
    const s = [0, 1024, 2048][GFX.level];
    renderer.shadowMap.enabled = s > 0; sun.castShadow = s > 0;
    if (s && sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    GFX.ratio = [0.8, 1, 1.5][GFX.level]; GFX.slow = 0;
    if (GFX.world) GFX.world.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    for (const k in MAT) MAT[k].needsUpdate = true;
    for (const k in SHAPES) SHAPES[k].m.material.needsUpdate = true;
    GFX.shadowNow = true;
    resizeEngine();
}
function resizeEngine() {
    const w = window.innerWidth, h = window.innerHeight;
    const r = Math.min(window.devicePixelRatio || 1, GFX.ratio) * (GFX.dyn || 1);
    renderer.setPixelRatio(r); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w / h < 1.4 ? 72 : 62; cam.updateProjectionMatrix();
    Glow.scale.value = h * r / (2 * Math.tan(cam.fov * Math.PI / 360));
    UI.resize();
}
// Pantau waktu frame. Turunkan resolusi dulu, baru matikan efek berat.
const perf = { acc: 0, n: 0, fps: 60 };
function watchPerf(rawDt) {
    if (rawDt > 0.25) return;
    perf.acc += rawDt; perf.n++;
    if (perf.acc < 1.2) return;
    perf.fps = perf.n / perf.acc; perf.acc = perf.n = 0;
    if (settings.quality !== 'auto' || gameState !== 'playing') return;
    GFX.dyn = GFX.dyn || 1;
    if (perf.fps < 48) {
        if (GFX.dyn > 0.72) { GFX.dyn = Math.max(0.7, GFX.dyn - 0.1); resizeEngine(); }
        else if (GFX.level > 0) { GFX.autoLevel = GFX.level - 1; GFX.dyn = 1; applyQuality(); }
    } else if (perf.fps > 57 && GFX.dyn < 1) { GFX.dyn = Math.min(1, GFX.dyn + 0.05); resizeEngine(); }
}

// ─── Kamera orang ketiga ─────────────────────────────────────
const camS = { x: 0, y: 0, z: 0, dist: 8 };
function updateCamera(dt) {
    const p = player, k = 1 - Math.exp(-dt * 16), kz = 1 - Math.exp(-dt * 9);
    if (gameState === 'start') { // Kamera mengelilingi pelataran di menu utama
        const a = Math.sin(GFX.t * 0.07) * 0.5 + 1.1, d = 10.5;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        cam.position.set(x, 3.1, z);
        cam.lookAt(-Math.sin(a) * 2.6, 2.5, Math.cos(a) * 2.6); uCull.value = 7.5; GFX.sky.position.copy(cam.position);
        return;
    }
    camS.x = lerp(camS.x, toX(p.x), k); camS.z = lerp(camS.z, toZ(p.y), k); camS.y = lerp(camS.y, p.z, kz);
    const cp = Math.cos(look.pitch), sp = Math.sin(look.pitch), cy = Math.cos(look.yaw), sy = Math.sin(look.yaw);
    const rx = -sy * 1.35, rz = cy * 1.35, tx = camS.x + rx, ty = camS.y + 2.5, tz = camS.z + rz;
    // Pendekkan jarak bila kamera menembus bukit
    let d = look.dist;
    for (let s = 1; s <= look.dist; s += 0.5) {
        const x = tx - cy * cp * s, y = ty + sp * s, z = tz - sy * cp * s;
        const px = x * U + WORLD_W / 2, py = z * U + WORLD_H / 2, tc = Math.floor(px / TILE), tr = Math.floor(py / TILE);
        const solid = MAP[tr] && MAP[tr][tc] && TOP[tr][tc] < 50 ? TOP[tr][tc] : 0;
        if (y < groundH(px, py) + solid + 0.35) { d = Math.max(1.6, s - 0.6); break; }
    }
    camS.dist = lerp(camS.dist, d, 1 - Math.exp(-dt * (d < camS.dist ? 22 : 5)));
    const s = settings.shake ? 0.035 : 0;
    cam.position.set(tx - cy * cp * camS.dist + shake.x * s, ty + sp * camS.dist + shake.y * s, tz - sy * cp * camS.dist);
    cam.lookAt(tx + cy * cp * 10, ty - sp * 10, tz + sy * cp * 10);
    uCull.value = camS.dist - 0.7;
    GFX.sky.position.copy(cam.position);
}
function updateSun() {
    const f = gameState === 'start' ? { x: 0, y: 0, z: 0 } : camS, step = 60 / 1024 * 2;
    const x = Math.round(f.x / step) * step, z = Math.round(f.z / step) * step;
    sun.target.position.set(x, f.y, z); sun.position.set(x + SUN_DIR[0] * 55, f.y + SUN_DIR[1] * 55, z + SUN_DIR[2] * 55);
}

// ─── Titik bidik dari tengah layar ───────────────────────────
const AIM_MAX = 760;
const aim = { enemy: null };
function updateAim() {
    const p = player;
    const dir = GFX.dir || (GFX.dir = new THREE.Vector3());
    cam.getWorldDirection(dir);
    const o = cam.position;
    let hit = null, best = 0.05, tgt = null;
    // Bantuan bidik: musuh yang sangat dekat dengan garis bidik
    for (const e of enemies) {
        if (e.dead) continue;
        const ex = toX(e.x) - o.x, ey = e.h + e.tall * 0.55 - o.y, ez = toZ(e.y) - o.z;
        const l = Math.hypot(ex, ey, ez), dot = (ex * dir.x + ey * dir.y + ez * dir.z) / l;
        if (dot < 0.9 || dist(e, p) > AIM_MAX) continue;
        const off = Math.acos(Math.min(1, dot)) - (e.radius / U * 1.1) / l;
        if (off < best && l > camS.dist * 0.7) { best = off; tgt = e; }
    }
    aim.enemy = tgt;
    if (tgt) { mouse.x = tgt.x; mouse.y = tgt.y; return; }
    for (let s = camS.dist * 0.9; s < 48; s += 0.4) {
        const x = (o.x + dir.x * s) * U + WORLD_W / 2, y = (o.z + dir.z * s) * U + WORLD_H / 2;
        if (o.y + dir.y * s <= groundH(x, y)) { hit = { x, y }; break; }
    }
    if (!hit) hit = { x: p.x + Math.cos(look.yaw) * AIM_MAX, y: p.y + Math.sin(look.yaw) * AIM_MAX };
    const dx = hit.x - p.x, dy = hit.y - p.y, d = Math.hypot(dx, dy) || 1, k = d > AIM_MAX ? AIM_MAX / d : 1;
    mouse.x = p.x + dx * k; mouse.y = p.y + dy * k;
}
