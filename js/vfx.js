// ============================================================
//  PASSURA: Arena Hutan Sihir — js/vfx.js
//  Getar Layar, Efek Partikel, Teks Damage Melayang & Kilat Petir
// ============================================================

// ─── Getar Layar (Screen Shake) ──────────────────────────────
const shake = { x: 0, y: 0, dur: 0, max: 0, t: 0 };

function doShake(intensity, duration) {
    shake.max = intensity;
    shake.dur = duration;
    shake.t = duration;
}

function updateShake(dt) {
    if (shake.dur <= 0) { shake.x = shake.y = 0; return; }
    shake.dur -= dt;
    const t = shake.dur / shake.t;
    shake.x = rng(-shake.max, shake.max) * t;
    shake.y = rng(-shake.max, shake.max) * t;
}

// ─── Sistem Partikel Visual ──────────────────────────────────
const particles = [];

function spawnParticle(x, y, vx, vy, color, life, radius, gravity = 0, fade = true, shape = 'circle') {
    particles.push({
        x, y, vx, vy, color,
        life, maxLife: life,
        radius, gravity, fade, shape,
        rot: rng(0, Math.PI * 2),
        rotSpeed: rng(-6, 6)
    });
}

function spawnBurst(x, y, color, count, speed, radius, life, shape = 'circle') {
    for (let i = 0; i < count; i++) {
        const a = rng(0, Math.PI * 2);
        const s = rng(speed * 0.3, speed);
        const pShape = (shape === 'circle' && i % 4 === 0) ? 'star' : shape;
        spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, life, rng(radius * 0.45, radius), 0, true, pShape);
    }
}

function spawnFire(x, y, count, color = '#ff4757') {
    for (let i = 0; i < count; i++) {
        const a = rng(-Math.PI * 0.85, -Math.PI * 0.15);
        spawnParticle(x + rng(-6, 6), y + rng(-4, 4),
            Math.cos(a) * rng(22, 75), Math.sin(a) * rng(32, 95),
            i % 2 === 0 ? color : '#ffd32a', rng(0.2, 0.45), rng(2.8, 6.5), -40, true, 'circle');
    }
}

function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.rot += p.rotSpeed * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    for (const p of particles) {
        const lifeRatio = clamp(p.life / p.maxLife, 0, 1);
        const alpha = p.fade ? lifeRatio : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'square') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
        } else if (p.shape === 'leaf') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radius * 1.35, p.radius * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (p.shape === 'star') {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            const r = p.radius * 1.25;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.3, -r * 0.3);
            ctx.lineTo(r, 0);
            ctx.lineTo(r * 0.3, r * 0.3);
            ctx.lineTo(0, r);
            ctx.lineTo(-r * 0.3, r * 0.3);
            ctx.lineTo(-r, 0);
            ctx.lineTo(-r * 0.3, -r * 0.3);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.globalAlpha = 1;
}

// ─── Teks Damage & Notifikasi Melayang ───────────────────────
const floats = [];

function spawnFloat(x, y, text, color = '#ff4757', scalePop = 1.0) {
    floats.push({ x, y: y - 10, text, color, life: 1.0, maxLife: 1.0, vy: -58, scalePop });
}

function updateFloats(dt) {
    for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.y += f.vy * dt;
        f.vy *= 0.91;
        f.life -= dt;
        if (f.life <= 0) floats.splice(i, 1);
    }
}

function drawFloats() {
    for (const f of floats) {
        const alpha = Math.min(1, f.life * 2.2);
        const age = 1 - f.life / f.maxLife;
        const pop = age < 0.14 ? (0.85 + (age / 0.14) * 0.25) : 1.0;
        const szScale = Math.min(1.35, 0.92 + (f.scalePop - 1) * 0.22) * pop;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(szScale, szScale);
        ctx.globalAlpha = alpha;
        ctx.font = '800 17px "Plus Jakarta Sans", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';

        ctx.strokeStyle = '#091a0e';
        ctx.lineWidth = 4.2;
        ctx.lineJoin = 'round';
        ctx.strokeText(f.text, 0, 0);

        ctx.fillStyle = f.color;
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
    }
}

// ─── Efek Sambaran Kilat Petir ────────────────────────────────
const lightningFlashes = [];

function drawLightning(x1, y1, x2, y2, color, width = 3, segments = 8, spread = 20) {
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const mx = x1 + (x2 - x1) * t;
        const my = y1 + (y2 - y1) * t;
        const dx = -(y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1);
        const dy = (x2 - x1) / (Math.hypot(x2 - x1, y2 - y1) || 1);
        const off = rng(-spread, spread);
        pts.push({ x: mx + dx * off, y: my + dy * off });
    }
    pts.push({ x: x2, y: y2 });

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Aura listrik luar yang lebar dan lembut
    ctx.globalAlpha *= 0.35;
    ctx.strokeStyle = color;
    ctx.lineWidth = width + 8;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // Garis kilat utama yang tajam
    ctx.globalAlpha = Math.min(1, ctx.globalAlpha / 0.35);
    ctx.strokeStyle = color;
    ctx.lineWidth = width + 2.5;
    ctx.stroke();

    // Inti kilat putih terang di tengah
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = width * 0.72;
    ctx.stroke();

    ctx.restore();
}

function updateLightningFlashes(dt) {
    for (let i = lightningFlashes.length - 1; i >= 0; i--) {
        lightningFlashes[i].life -= dt;
        if (lightningFlashes[i].life <= 0) lightningFlashes.splice(i, 1);
    }
}

function drawLightningFlashes() {
    for (const lf of lightningFlashes) {
        const alpha = lf.life / lf.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        drawLightning(lf.x1, lf.y1, lf.x2, lf.y2, lf.color, 3.5, 10, 18);
        ctx.restore();
    }
}
