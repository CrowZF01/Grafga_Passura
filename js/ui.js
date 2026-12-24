// ============================================================
//  PASSURA: Arena Hutan Sihir — js/ui.js
//  Antarmuka HUD Hutan Sihir, Minimap Radar & Layar Menu
// ============================================================

const DF_FONT_DISPLAY = '"Cinzel Decorative", "Cinzel", "Palatino Linotype", Georgia, serif';
const DF_FONT_TITLE = '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const DF_FONT_BODY = '"Crimson Pro", "Palatino Linotype", Georgia, serif';
const DF_FONT_UI = '"Plus Jakarta Sans", "Cinzel", "Segoe UI", sans-serif';

const DF_PALETTE = {
    forestDeep: '#091f12',
    forestMid: '#123821',
    forestLight: '#1c5431',
    moss: '#2c7542',
    gold: '#e0b84c',
    goldBright: '#fef08a',
    goldDim: '#8f7228',
    leafBright: '#86efac',
    leafMid: '#4ade80',
    crimson: '#ef4444',
    crimsonDark: '#7f1d1d',
    parchment: '#f8f3e3',
    parchmentMuted: '#c5d6bf',
    parchmentDim: '#7fa382',
    manaDark: '#0c2747',
    manaBright: '#38bdf8',
    xpDark: '#064e3b',
    xpBright: '#4ade80'
};

// ─── Panel Berornamen Hutan Sihir & Elemen Dekorasi Botani ───
function drawOrnatePanel(x, y, w, h, radius = 8, opts = {}) {
    const {
        topColor = 'rgba(17, 48, 28, 0.92)',
        bottomColor = 'rgba(8, 25, 14, 0.96)',
        borderColor = DF_PALETTE.goldDim,
        innerBorderColor = 'rgba(134, 239, 172, 0.22)',
        borderWidth = 2,
        cornerSize = 8,
        cornerColor = DF_PALETTE.goldBright,
        drawCorners = true,
        shadow = true
    } = opts;

    ctx.save();
    if (shadow) {
        ctx.fillStyle = 'rgba(4, 16, 8, 0.5)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 4, w, h, radius);
        ctx.fill();
    }

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();

    // Bingkai luar bernuansa kayu-emas hutan
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();

    // Garis ukiran emas-daun halus di bagian dalam
    if (innerBorderColor && w > 16 && h > 16) {
        ctx.strokeStyle = innerBorderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 6, h - 6, Math.max(2, radius - 2));
        ctx.stroke();
    }

    if (drawCorners && cornerSize > 0) {
        drawForestCorners(x, y, w, h, cornerSize, cornerColor);
    }
    ctx.restore();
}

function drawForestCorners(x, y, w, h, size = 8, color = DF_PALETTE.goldBright) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = DF_PALETTE.leafMid;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';

    const corners = [
        [x + 1.5, y + 1.5, 1, 1],
        [x + w - 1.5, y + 1.5, -1, 1],
        [x + 1.5, y + h - 1.5, 1, -1],
        [x + w - 1.5, y + h - 1.5, -1, -1]
    ];

    for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * size, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * size);
        ctx.stroke();

        // Kuncup daun zamrud kecil bercahaya
        const lx = cx + dx * 4.2;
        const ly = cy + dy * 4.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 2.4, 1.4, (dx * dy > 0 ? Math.PI / 4 : -Math.PI / 4), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawRuneDivider(cx, y, halfW, color = DF_PALETTE.gold) {
    ctx.save();
    const grad = ctx.createLinearGradient(cx - halfW, y, cx + halfW, y);
    grad.addColorStop(0, 'rgba(134, 239, 172, 0)');
    grad.addColorStop(0.25, color);
    grad.addColorStop(0.5, DF_PALETTE.goldBright);
    grad.addColorStop(0.75, color);
    grad.addColorStop(1, 'rgba(134, 239, 172, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, y);
    ctx.lineTo(cx - 10, y);
    ctx.moveTo(cx + 10, y);
    ctx.lineTo(cx + halfW, y);
    ctx.stroke();

    // Permata daun emas-zamrud di bagian tengah pembatas
    ctx.fillStyle = DF_PALETTE.leafMid;
    ctx.strokeStyle = DF_PALETTE.goldBright;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, y - 5);
    ctx.lineTo(cx + 5, y);
    ctx.lineTo(cx, y + 5);
    ctx.lineTo(cx - 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawArcaneSigilCircle(cx, cy, radius, rotation, color = 'rgba(134, 239, 172, 0.22)') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    for (let s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 4);
        const side = radius * 0.86 * Math.SQRT1_2;
        ctx.strokeRect(-side, -side, side * 2, side * 2);
        ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * radius * 0.88, Math.sin(ang) * radius * 0.88);
        ctx.lineTo(Math.cos(ang) * radius * 0.98, Math.sin(ang) * radius * 0.98);
        ctx.stroke();
    }

    ctx.restore();
}

function drawEngravedText(text, x, y, fill, stroke = '#061a0e', lineWidth = 3) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
}

// ─── Tombol Toggle Suara / Mute (Kanan Atas di Bawah Radar) ──
function drawSoundButton() {
    if (typeof SOUND_BTN === 'undefined') return;
    const isMuted = (typeof SoundSystem !== 'undefined' && SoundSystem.isMuted());
    const hovered = (typeof isInSoundBtn === 'function' && isInSoundBtn(mouse.screenX, mouse.screenY));

    drawOrnatePanel(SOUND_BTN.x, SOUND_BTN.y, SOUND_BTN.w, SOUND_BTN.h, 5, {
        topColor: isMuted ? 'rgba(46, 18, 22, 0.92)' : (hovered ? 'rgba(28, 76, 44, 0.96)' : 'rgba(15, 44, 26, 0.92)'),
        bottomColor: isMuted ? 'rgba(20, 8, 12, 0.96)' : 'rgba(8, 24, 14, 0.96)',
        borderColor: isMuted ? '#ef4444' : (hovered ? DF_PALETTE.goldBright : DF_PALETTE.goldDim),
        innerBorderColor: null,
        drawCorners: false,
        shadow: false
    });

    ctx.save();
    ctx.font = `800 9.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isMuted ? '#fca5a5' : DF_PALETTE.goldBright;
    ctx.fillText(isMuted ? '🔇 BISU [M]' : '🔊 SUARA [M]', SOUND_BTN.x + SOUND_BTN.w / 2, SOUND_BTN.y + 14.5);
    ctx.restore();
}

// ─── Antarmuka Utama Saat Bermain (HUD) ───────────────────────
function drawHUD() {
    ctx.save();

    // Efek pinggiran kanopi hutan tipis agar arena tetap cerah dan hidup
    const vig = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, BASE_H * 0.55,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(6, 26, 13, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // ── 0. Bar Energi Jiwa Alam / XP di Paling Atas Layar ──
    const topXpPct = clamp((player.xp || 0) / (player.nextXp || 20), 0, 1);
    ctx.fillStyle = 'rgba(7, 24, 14, 0.92)';
    ctx.fillRect(0, 0, BASE_W, 8);

    if (topXpPct > 0) {
        const xpGrad = ctx.createLinearGradient(0, 0, BASE_W * topXpPct, 0);
        xpGrad.addColorStop(0, '#16a34a');
        xpGrad.addColorStop(0.7, '#4ade80');
        xpGrad.addColorStop(1, '#bef264');
        ctx.fillStyle = xpGrad;
        ctx.fillRect(0, 1, BASE_W * topXpPct, 5);
    }

    if (topXpPct > 0 && topXpPct < 1) {
        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.fillRect(BASE_W * topXpPct - 2, 0, 3, 7);
    }
    ctx.fillStyle = 'rgba(134, 239, 172, 0.35)';
    ctx.fillRect(0, 7, BASE_W, 1);

    // ── 1. Kiri Atas: Potret Penyihir & Bar Status (HP, Mana, XP) ──
    const avatarX = 40, avatarY = 40, avatarR = 24;

    // Bar Darah / HP (Merah Delima Cerah)
    const hpX = avatarX + avatarR + 10, hpY = avatarY - avatarR + 4, hpW = 160, hpH = 18;
    ctx.fillStyle = 'rgba(12, 28, 18, 0.92)';
    ctx.beginPath();
    ctx.roundRect(hpX, hpY, hpW, hpH, 5);
    ctx.fill();

    const hpPct = clamp(player.hp / player.maxHp, 0, 1);
    if (hpPct > 0) {
        const hpGrad = ctx.createLinearGradient(hpX, hpY, hpX, hpY + hpH);
        hpGrad.addColorStop(0, '#f87171');
        hpGrad.addColorStop(0.45, '#dc2626');
        hpGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = hpGrad;
        ctx.beginPath();
        ctx.roundRect(hpX + 1, hpY + 1, Math.max(0, (hpW - 2) * hpPct), hpH - 2, 4);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(hpX + 4, hpY + 2, Math.max(0, (hpW - 8) * hpPct), 3);
    }

    ctx.strokeStyle = DF_PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(hpX, hpY, hpW, hpH, 5);
    ctx.stroke();

    ctx.font = `800 9.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    drawEngravedText(`${Math.ceil(player.hp)} / ${player.maxHp}`, hpX + hpW / 2 + 4, hpY + 12.5, '#ffffff', '#081b0f', 2.4);

    // Bar Mana (Biru Mata Air Hutan)
    const manaX = hpX, manaY = hpY + hpH + 6, manaW = 145, manaH = 14;
    ctx.fillStyle = 'rgba(10, 24, 28, 0.92)';
    ctx.beginPath();
    ctx.roundRect(manaX, manaY, manaW, manaH, 4);
    ctx.fill();

    const manaPct = clamp(player.mana / player.maxMana, 0, 1);
    if (manaPct > 0) {
        const manaGrad = ctx.createLinearGradient(manaX, manaY, manaX, manaY + manaH);
        manaGrad.addColorStop(0, '#38bdf8');
        manaGrad.addColorStop(0.5, '#0284c7');
        manaGrad.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = manaGrad;
        ctx.beginPath();
        ctx.roundRect(manaX + 1, manaY + 1, Math.max(0, (manaW - 2) * manaPct), manaH - 2, 3);
        ctx.fill();
    }

    ctx.strokeStyle = '#8f7228';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(manaX, manaY, manaW, manaH, 4);
    ctx.stroke();

    // Bar Mini XP di Bawah Mana (Hijau Zamrud)
    const xpX = manaX, xpY = manaY + manaH + 5, xpW = 125, xpH = 8;
    ctx.fillStyle = 'rgba(8, 22, 14, 0.92)';
    ctx.beginPath();
    ctx.roundRect(xpX, xpY, xpW, xpH, 3);
    ctx.fill();

    const xpPct = clamp((player.xp || 0) / (player.nextXp || 20), 0, 1);
    if (xpPct > 0) {
        const miniXpGrad = ctx.createLinearGradient(xpX, xpY, xpX + xpW * xpPct, xpY);
        miniXpGrad.addColorStop(0, '#16a34a');
        miniXpGrad.addColorStop(1, '#a3e635');
        ctx.fillStyle = miniXpGrad;
        ctx.beginPath();
        ctx.roundRect(xpX + 1, xpY + 1, Math.max(0, (xpW - 2) * xpPct), xpH - 2, 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#6c7a48';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(xpX, xpY, xpW, xpH, 3);
    ctx.stroke();

    // Bingkai Medali Bulat Emas Hutan dengan Potret Penyihir
    ctx.save();
    ctx.fillStyle = 'rgba(4, 18, 8, 0.45)';
    ctx.beginPath();
    ctx.arc(avatarX + 1, avatarY + 3, avatarR + 3, 0, Math.PI * 2);
    ctx.fill();

    const medGrad = ctx.createRadialGradient(avatarX - 6, avatarY - 6, 3, avatarX, avatarY, avatarR);
    medGrad.addColorStop(0, '#225934');
    medGrad.addColorStop(1, '#0b2415');
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = DF_PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR + 2.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR - 3, 0, Math.PI * 2);
    ctx.clip();

    // Bahu jubah zamrud
    ctx.fillStyle = '#1b6b3a';
    ctx.beginPath();
    ctx.arc(avatarX, avatarY + 14, 18, 0, Math.PI * 2);
    ctx.fill();

    // Tudung merah tua
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(avatarX, avatarY + 1, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bayangan wajah di dalam tudung
    ctx.fillStyle = '#140f14';
    ctx.beginPath();
    ctx.arc(avatarX, avatarY + 2, 9, 0, Math.PI * 2);
    ctx.fill();

    // Mata emas amber menyala
    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(avatarX - 3.2, avatarY + 1, 2.1, 0, Math.PI * 2);
    ctx.arc(avatarX + 3.2, avatarY + 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lencana Level Emas di Bawah Potret Penyihir
    const badgeW = 48, badgeH = 16;
    const badgeX = avatarX - badgeW / 2;
    const badgeY = avatarY + avatarR - 5;

    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
    badgeGrad.addColorStop(0, '#fef08a');
    badgeGrad.addColorStop(0.5, '#d4af37');
    badgeGrad.addColorStop(1, '#856015');
    ctx.fillStyle = badgeGrad;
    ctx.strokeStyle = '#091f12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0b1e10';
    ctx.font = `800 9.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(`LV.${player.level || 1}`, avatarX, badgeY + 11.5);

    // ── Bar Darah Boss (Di Tengah Atas Layar) ──
    const activeBoss = enemies.find(e => !e.dead && e.isBoss);
    if (activeBoss) {
        const barW = 400;
        const barH = 14;
        const barX = (BASE_W - barW) / 2;
        const barY = 24;

        drawOrnatePanel(barX - 18, barY - 16, barW + 36, 44, 6, {
            topColor: 'rgba(18, 44, 26, 0.95)',
            bottomColor: 'rgba(8, 22, 13, 0.97)',
            borderColor: activeBoss.color,
            innerBorderColor: 'rgba(254, 240, 138, 0.25)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 8
        });

        ctx.font = `800 12px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        const titleText = `👑 ${activeBoss.name.toUpperCase()}  •  ${(activeBoss.title || 'BOSS').toUpperCase()}`;
        drawEngravedText(titleText, BASE_W / 2, barY - 2, DF_PALETTE.parchment, '#061a0e', 3);

        ctx.fillStyle = '#091a10';
        ctx.beginPath();
        ctx.roundRect(barX, barY + 4, barW, barH, 4);
        ctx.fill();

        const bossHpPct = clamp(activeBoss.hp / activeBoss.maxHp, 0, 1);
        if (bossHpPct > 0) {
            const bossGrad = ctx.createLinearGradient(barX, barY + 4, barX, barY + 4 + barH);
            bossGrad.addColorStop(0, activeBoss.color);
            bossGrad.addColorStop(1, activeBoss.darkColor || '#1e293b');
            ctx.fillStyle = bossGrad;
            ctx.beginPath();
            ctx.roundRect(barX + 1, barY + 5, Math.max(0, (barW - 2) * bossHpPct), barH - 2, 3);
            ctx.fill();
        }

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 1.2;
        for (let q = 1; q <= 3; q++) {
            const qx = barX + (barW * q) / 4;
            ctx.beginPath();
            ctx.moveTo(qx, barY + 5);
            ctx.lineTo(qx, barY + 4 + barH - 1);
            ctx.stroke();
        }

        ctx.strokeStyle = DF_PALETTE.gold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(barX, barY + 4, barW, barH, 4);
        ctx.stroke();

        ctx.font = `800 9.5px ${DF_FONT_UI}`;
        const hpStr = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp} HP`;
        drawEngravedText(hpStr, BASE_W / 2, barY + 14.5, '#ffffff', '#061a0e', 2.8);

        if (activeBoss.hp < activeBoss.maxHp * 0.35) {
            const pulse = 0.72 + 0.28 * Math.sin(Date.now() * 0.012);
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = `900 11px ${DF_FONT_TITLE}`;
            ctx.textAlign = 'left';
            drawEngravedText('🔥 ENRAGED', barX + barW + 24, barY + 12, '#fb7185', '#061a0e', 3);
            ctx.restore();
        }
    }

    // ── 2. Kanan Atas: Radar Minimap Hutan (Scrying Radar) ──
    const mmW = 148, mmH = 106;
    const mmX = BASE_W - mmW - 20;
    const mmY = 16;

    drawOrnatePanel(mmX - 2, mmY - 2, mmW + 4, mmH + 4, 6, {
        topColor: 'rgba(17, 48, 28, 0.94)',
        bottomColor: 'rgba(8, 25, 14, 0.98)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(134, 239, 172, 0.25)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 7
    });

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mmX + 1, mmY + 1, mmW - 2, mmH - 2, 4);
    ctx.clip();

    if (miniMapCanvas) {
        ctx.drawImage(miniMapCanvas, mmX, mmY, mmW, mmH);
    }

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mmX + mmW / 2, mmY);
    ctx.lineTo(mmX + mmW / 2, mmY + mmH);
    ctx.moveTo(mmX, mmY + mmH / 2);
    ctx.lineTo(mmX + mmW, mmY + mmH / 2);
    ctx.stroke();

    // Kotak Jangkauan Kamera pada Minimap
    const camVX = mmX + (camera.x / WORLD_W) * mmW;
    const camVY = mmY + (camera.y / WORLD_H) * mmH;
    const camVW = (BASE_W / WORLD_W) * mmW;
    const camVH = (BASE_H / WORLD_H) * mmH;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(camVX, camVY, camVW, camVH);

    // Titik Musuh pada Minimap
    for (const e of enemies) {
        if (e.dead) continue;
        const ex = mmX + (e.x / WORLD_W) * mmW;
        const ey = mmY + (e.y / WORLD_H) * mmH;
        const dotR = e.isBoss ? 5.5 : e.type === 'golem' ? 3.5 : 2.5;
        const dotColor = e.isBoss ? DF_PALETTE.goldBright : e.type === 'wraith' ? '#c084fc' : e.type === 'golem' ? '#fbbf24' : '#fb7185';

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(ex, ey, dotR, 0, Math.PI * 2);
        ctx.fill();
    }

    // Titik Gulungan Elemen pada Minimap
    if (typeof scrolls !== 'undefined') {
        for (const s of scrolls) {
            const sx = mmX + (s.x / WORLD_W) * mmW;
            const sy = mmY + (s.y / WORLD_H) * mmH;
            const pulse = 3.5 + Math.sin(Date.now() * 0.01) * 1.5;

            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = DF_PALETTE.goldBright;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
    }

    // Titik Kristal XP pada Minimap
    if (typeof xpGems !== 'undefined') {
        ctx.fillStyle = '#bef264';
        for (const g of xpGems) {
            const gx = mmX + (g.x / WORLD_W) * mmW;
            const gy = mmY + (g.y / WORLD_H) * mmH;
            ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
    }

    // Simbol Posisi Pemain pada Minimap
    const px = mmX + (player.x / WORLD_W) * mmW;
    const py = mmY + (player.y / WORLD_H) * mmH;

    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#071a0e';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.strokeStyle = DF_PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(player.angle) * 6.5, py + Math.sin(player.angle) * 6.5);
    ctx.stroke();

    ctx.restore();

    // Papan Nama RADAR Terukir
    ctx.save();
    ctx.fillStyle = 'rgba(9, 28, 16, 0.88)';
    ctx.strokeStyle = DF_PALETTE.goldDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mmX + 4, mmY + 4, 48, 13, 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.font = `800 8px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('RADAR', mmX + 28, mmY + 13.5);
    ctx.restore();

    // ── Penghitung Wave, Total Kill & Sisa Musuh ──
    const textRightX = mmX - 18;
    ctx.textAlign = 'right';
    ctx.font = `900 20px ${DF_FONT_TITLE}`;
    const waveLabel = (typeof wave !== 'undefined' && wave.endlessMode)
        ? `WAVE ${String(wave.number).padStart(2, '0')} ∞`
        : `WAVE ${String(wave.number).padStart(2, '0')}`;
    drawEngravedText(waveLabel, textRightX, 37, (typeof wave !== 'undefined' && wave.endlessMode) ? '#86efac' : DF_PALETTE.goldBright, '#061a0e', 3.5);

    ctx.font = `700 12.5px ${DF_FONT_UI}`;
    drawEngravedText(`KILLS: ${wave.kills}`, textRightX, 57, DF_PALETTE.parchment, '#061a0e', 3);

    const aliveCount = enemies.filter(e => !e.dead).length;
    const enemyColor = aliveCount > 0 ? '#fca5a5' : '#86efac';
    ctx.font = `700 12px ${DF_FONT_UI}`;
    drawEngravedText(`MUSUH: ${aliveCount}`, textRightX, 75, enemyColor, '#061a0e', 3);

    // ── Panah Penunjuk Musuh di Luar Layar ──
    for (const e of enemies) {
        if (e.dead) continue;
        const isOffScreen = e.x < camera.x || e.x > camera.x + BASE_W || e.y < camera.y || e.y > camera.y + BASE_H;
        if (!isOffScreen) continue;

        const screenCenterX = BASE_W / 2;
        const screenCenterY = BASE_H / 2;
        const dx = e.x - (camera.x + screenCenterX);
        const dy = e.y - (camera.y + screenCenterY);
        const ang = Math.atan2(dy, dx);

        const pad = 24;
        const halfW = (BASE_W / 2) - pad;
        const halfH = (BASE_H / 2) - pad;
        const rayScale = Math.min(
            Math.abs(halfW / Math.cos(ang)),
            Math.abs(halfH / Math.sin(ang))
        );

        const arrowX = screenCenterX + Math.cos(ang) * rayScale;
        const arrowY = screenCenterY + Math.sin(ang) * rayScale;

        ctx.save();
        ctx.translate(arrowX, arrowY);
        ctx.rotate(ang);
        ctx.fillStyle = e.isBoss ? DF_PALETTE.goldBright : '#ef4444';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // ── Panah Penunjuk Gulungan Elemen di Luar Layar ──
    if (typeof scrolls !== 'undefined') {
        for (const s of scrolls) {
            const isOffScreen = s.x < camera.x || s.x > camera.x + BASE_W || s.y < camera.y || s.y > camera.y + BASE_H;
            if (!isOffScreen) continue;

            const screenCenterX = BASE_W / 2;
            const screenCenterY = BASE_H / 2;
            const dx = s.x - (camera.x + screenCenterX);
            const dy = s.y - (camera.y + screenCenterY);
            const ang = Math.atan2(dy, dx);

            const pad = 34;
            const halfW = (BASE_W / 2) - pad;
            const halfH = (BASE_H / 2) - pad;
            const rayScale = Math.min(
                Math.abs(halfW / Math.cos(ang)),
                Math.abs(halfH / Math.sin(ang))
            );

            const arrowX = screenCenterX + Math.cos(ang) * rayScale;
            const arrowY = screenCenterY + Math.sin(ang) * rayScale;

            ctx.save();
            ctx.translate(arrowX, arrowY);
            ctx.rotate(ang);
            ctx.fillStyle = s.color;
            ctx.strokeStyle = DF_PALETTE.goldBright;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-7, -8);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-7, 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.font = `800 10px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            const label = `📜 GULUNGAN ${s.name.toUpperCase()}`;
            drawEngravedText(label, arrowX, arrowY + 17, DF_PALETTE.goldBright, '#061a0e', 3.2);
            ctx.restore();
        }
    }

    // ── 3. Tengah Bawah: Hotbar Elemen & Antrean Racikan Mantra ──
    // (Menjaga koordinat tepat yang dipakai hitbox mouse di js/config.js)
    const btnSize = 48, btnGap = 8;
    const totalEl = 4;
    const totalQueueSlots = 3;

    const elBarW = totalEl * (btnSize + btnGap) - btnGap;
    const qBarW = totalQueueSlots * (btnSize + btnGap) - btnGap;
    const barTotalW = elBarW + 20 + qBarW;

    const startBarX = (BASE_W - barTotalW) / 2;
    const barY = BASE_H - btnSize - 32;
    const queueStartX = startBarX + elBarW + 26;

    // Jembatan penghubung sulur-emas antara kotak Elemen & Antrean
    ctx.save();
    ctx.strokeStyle = DF_PALETTE.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(startBarX + elBarW + 10, barY + btnSize / 2);
    ctx.lineTo(queueStartX - 10, barY + btnSize / 2);
    ctx.stroke();
    ctx.restore();

    // Wadah Panel Grimoire Hutan
    drawOrnatePanel(startBarX - 12, barY - 10, elBarW + 24, btnSize + 20, 8, {
        borderColor: DF_PALETTE.goldDim,
        cornerSize: 7
    });
    drawOrnatePanel(startBarX + elBarW + 14, barY - 10, qBarW + 24, btnSize + 20, 8, {
        borderColor: DF_PALETTE.goldDim,
        cornerSize: 7
    });

    // ── Slot Tombol Elemen [1], [2], [3], [4] ──
    const elementKeys = ['1', '2', '3', '4'];
    for (let i = 0; i < 4; i++) {
        const k = elementKeys[i];
        const el = ELEMENTS[k];
        const bx = startBarX + i * (btnSize + btnGap);
        const by = barY;
        const unlocked = isElementUnlocked(k);

        if (unlocked) {
            const slotGrad = ctx.createRadialGradient(
                bx + btnSize / 2, by + btnSize / 2, 4,
                bx + btnSize / 2, by + btnSize / 2, btnSize * 0.72
            );
            slotGrad.addColorStop(0, el.color + '48');
            slotGrad.addColorStop(1, 'rgba(10, 29, 17, 0.94)');

            ctx.fillStyle = slotGrad;
            ctx.strokeStyle = el.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(bx, by, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(254, 240, 138, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bx + 3, by + 3, btnSize - 6, btnSize - 6, 4);
            ctx.stroke();

            if (elementUnlockFlash[k] > 0) {
                const flashAlpha = clamp(elementUnlockFlash[k] / 2.5, 0, 1);
                ctx.save();
                ctx.strokeStyle = DF_PALETTE.goldBright;
                ctx.lineWidth = 3.5;
                ctx.globalAlpha = flashAlpha;
                ctx.strokeRect(bx - 2, by - 2, btnSize + 4, btnSize + 4);
                ctx.restore();
            }

            drawElementIcon(bx + btnSize / 2, by + btnSize / 2, 13, el);

            ctx.fillStyle = '#0d2917';
            ctx.strokeStyle = DF_PALETTE.gold;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(bx + btnSize / 2 - 11, by - 16, 22, 15, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = DF_PALETTE.goldBright;
            ctx.font = `800 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(el.key, bx + btnSize / 2, by - 5);
        } else {
            ctx.fillStyle = 'rgba(10, 25, 16, 0.9)';
            ctx.strokeStyle = '#274d33';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(bx, by, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(134, 239, 172, 0.16)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(bx + 5, by + 5);
            ctx.lineTo(bx + btnSize - 5, by + btnSize - 5);
            ctx.moveTo(bx + btnSize - 5, by + 5);
            ctx.lineTo(bx + 5, by + btnSize - 5);
            ctx.stroke();

            drawElementIcon(bx + btnSize / 2, by + btnSize / 2 - 2, 12, el, 0.16, '#86efac');

            const lockCX = bx + btnSize / 2;
            const lockCY = by + btnSize / 2 + 1;

            ctx.strokeStyle = '#b6c9b4';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(lockCX, lockCY - 4, 6, Math.PI, 0);
            ctx.stroke();

            ctx.fillStyle = '#5c6b58';
            ctx.strokeStyle = '#091f12';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(lockCX - 7.5, lockCY - 4, 15, 13, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#091f12';
            ctx.beginPath();
            ctx.arc(lockCX, lockCY + 1.5, 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#0b2214';
            ctx.strokeStyle = '#2a5237';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(bx + btnSize / 2 - 11, by - 16, 22, 15, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#7fa382';
            ctx.font = `700 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(el.key, bx + btnSize / 2, by - 5);

            const reqWave = k === '2' ? 5 : k === '3' ? 10 : 15;
            ctx.fillStyle = '#fca5a5';
            ctx.font = `800 8.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`W-${reqWave}`, bx + btnSize / 2, by + btnSize + 12);
        }
    }

    // ── Slot Antrean (Rune Elemen yang Sedang Diracik) ──
    const spellKey = typeof getSpellKey === 'function' ? getSpellKey(player.queue) : null;
    const spell = spellKey && typeof RECIPES !== 'undefined' ? RECIPES[spellKey] : (typeof getSpell === 'function' ? getSpell(player.queue) : null);
    const currentCd = (spellKey && typeof getSpellCooldown === 'function') ? getSpellCooldown(spellKey) : 0;
    const maxCd = (spellKey && typeof getSpellMaxCooldown === 'function') ? getSpellMaxCooldown(spellKey) : 4.0;

    for (let i = 0; i < totalQueueSlots; i++) {
        const qx = queueStartX + i * (btnSize + btnGap);
        const qy = barY;
        const queuedKey = player.queue[i];

        if (queuedKey) {
            const el = ELEMENTS[queuedKey];
            const isRecipeOnCd = currentCd > 0;

            const qGrad = ctx.createRadialGradient(
                qx + btnSize / 2, qy + btnSize / 2, 3,
                qx + btnSize / 2, qy + btnSize / 2, btnSize * 0.7
            );
            qGrad.addColorStop(0, isRecipeOnCd ? 'rgba(185, 28, 28, 0.48)' : el.color + '48');
            qGrad.addColorStop(1, 'rgba(10, 27, 16, 0.94)');

            ctx.fillStyle = qGrad;
            ctx.strokeStyle = isRecipeOnCd ? '#ef4444' : el.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(qx, qy, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = isRecipeOnCd ? 'rgba(239, 68, 68, 0.35)' : 'rgba(254, 240, 138, 0.32)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(qx + 3, qy + 3, btnSize - 6, btnSize - 6, 4);
            ctx.stroke();

            drawElementIcon(qx + btnSize / 2, qy + btnSize / 2 - 2, 11, el, isRecipeOnCd ? 0.55 : 0.95);

            ctx.font = `800 9.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            drawEngravedText(el.key, qx + btnSize / 2, qy + btnSize - 5, isRecipeOnCd ? '#fca5a5' : DF_PALETTE.parchment, '#061a0e', 2.4);
        } else {
            ctx.fillStyle = 'rgba(8, 23, 14, 0.85)';
            ctx.strokeStyle = '#295236';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(qx, qy, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(134, 239, 172, 0.16)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(qx + btnSize / 2, qy + btnSize / 2, 11, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // ── Tooltip Pratinjau Mantra Aktif & Indikator Cooldown ──
    if (spell) {
        const tipW = 450, tipH = 29;
        const tipX = (BASE_W - tipW) / 2;
        const tipY = barY - 45;

        if (currentCd > 0) {
            drawOrnatePanel(tipX, tipY, tipW, tipH, 6, {
                topColor: 'rgba(42, 15, 20, 0.94)',
                bottomColor: 'rgba(20, 8, 12, 0.96)',
                borderColor: '#ef4444',
                innerBorderColor: 'rgba(252, 165, 165, 0.2)',
                cornerColor: '#fca5a5',
                cornerSize: 5,
                shadow: false
            });

            const cdPct = clamp(currentCd / maxCd, 0, 1);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(tipX + 6, tipY + tipH - 4.5, tipW - 12, 2.5);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(tipX + 6, tipY + tipH - 4.5, (tipW - 12) * cdPct, 2.5);

            ctx.fillStyle = '#fecaca';
            ctx.font = `800 11px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`⏳ [COOLDOWN ${currentCd.toFixed(1)}s]  ${spell.name}  —  Rotasi ke mantra lain!`, BASE_W / 2, tipY + 17);
        } else {
            drawOrnatePanel(tipX, tipY, tipW, tipH, 6, {
                topColor: 'rgba(18, 52, 30, 0.94)',
                bottomColor: 'rgba(10, 30, 17, 0.96)',
                borderColor: '#4ade80',
                innerBorderColor: 'rgba(254, 240, 138, 0.25)',
                cornerColor: DF_PALETTE.goldBright,
                cornerSize: 5,
                shadow: false
            });

            ctx.fillStyle = '#bbf7d0';
            ctx.font = `800 11px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`✦ [SIAP] ${spell.name}  —  ${spell.desc}`, BASE_W / 2, tipY + 18);
        }
    }

    // ── Lencana Pelacak Rotasi Cooldown Resep Aktif ──
    drawSpellCooldownHUD(barY, !!spell);

    // ── Indikator Siap / Cooldown Dash (Di Kiri Hotbar) ──
    {
        const dashX = startBarX - 76;
        const dashY = barY;
        const dashSz = btnSize;
        const maxDashCd = Math.max(1.2, (player.dashCooldownMax || 3.0) - (player.dashLevel || 0) * 0.45);
        const curDashCd = player.dashCooldown || 0;
        const dashReady = curDashCd <= 0.01;

        drawOrnatePanel(dashX - 6, dashY - 10, dashSz + 12, dashSz + 20, 8, {
            borderColor: dashReady ? '#4ade80' : '#64748b',
            cornerSize: 5
        });

        ctx.save();
        ctx.fillStyle = dashReady ? 'rgba(22, 101, 52, 0.85)' : 'rgba(15, 32, 22, 0.9)';
        ctx.strokeStyle = dashReady ? '#86efac' : '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(dashX, dashY, dashSz, dashSz, 6);
        ctx.fill(); ctx.stroke();

        if (!dashReady) {
            const pct = clamp(curDashCd / maxDashCd, 0, 1);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
            ctx.beginPath();
            ctx.roundRect(dashX, dashY + dashSz * (1 - pct), dashSz, dashSz * pct, 4);
            ctx.fill();
        }

        ctx.font = `800 10px ${DF_FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = dashReady ? '#bbf7d0' : '#fca5a5';
        ctx.fillText(dashReady ? 'DASH' : `${curDashCd.toFixed(1)}s`, dashX + dashSz / 2, dashY + dashSz / 2 + 4);

        ctx.fillStyle = '#0d2917';
        ctx.strokeStyle = DF_PALETTE.gold;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(dashX + dashSz / 2 - 20, dashY - 16, 40, 15, 3);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.font = `800 8.5px ${DF_FONT_UI}`;
        ctx.fillText('SPACE', dashX + dashSz / 2, dashY - 5);
        ctx.restore();
    }

    // ── Teks Petunjuk Kontrol (Paling Bawah) ──
    ctx.font = `700 10.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    drawEngravedText(
        'WASD: Gerak  •  Space/Shift: Dash  •  1-4: Elemen  •  Klik Kiri: Tembak  •  Klik Kanan: Area  •  Backspace: Hapus',
        BASE_W / 2, BASE_H - 9, 'rgba(248, 243, 227, 0.85)', '#061a0e', 2.6
    );

    // ── Spanduk Pengumuman di Tengah Layar ──

    // 1. Spanduk Peringatan Boss Muncul
    if (wave.bossAlertTimer > 0) {
        drawOrnatePanel(BASE_W / 2 - 210, 74, 420, 48, 8, {
            topColor: 'rgba(46, 16, 20, 0.95)',
            bottomColor: 'rgba(20, 8, 12, 0.97)',
            borderColor: '#ef4444',
            innerBorderColor: 'rgba(254, 240, 138, 0.28)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 9
        });

        ctx.font = `900 15px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`☠ PERINGATAN: BOSS BANGKIT! (WAVE ${wave.number}) ☠`, BASE_W / 2, 96, '#fecaca', '#090406', 3);

        ctx.font = `600 12px ${DF_FONT_BODY}`;
        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.fillText('Tumbangkan Penguasa Rimba untuk Merebut Gulungan Elemen!', BASE_W / 2, 114);
    }

    // 2. Spanduk Selebrasi Elemen Baru Terbuka
    if (activeUnlockBanner && activeUnlockBanner.timer > 0) {
        const b = activeUnlockBanner;
        drawOrnatePanel(BASE_W / 2 - 215, 74, 430, 52, 8, {
            topColor: 'rgba(18, 52, 30, 0.96)',
            bottomColor: 'rgba(8, 26, 15, 0.98)',
            borderColor: b.color,
            innerBorderColor: 'rgba(254, 240, 138, 0.35)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 9
        });

        ctx.font = `900 16px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`✦ SEGEL ELEMEN [${b.name.toUpperCase()}] TERBUKA! ✦`, BASE_W / 2, 97, b.color, '#061a0e', 3);

        ctx.font = `600 12.5px ${DF_FONT_BODY}`;
        ctx.fillStyle = DF_PALETTE.parchment;
        ctx.fillText(`Tekan tombol [${b.key}] untuk meracik mantra alam baru!`, BASE_W / 2, 116);
    }

    // 3. Spanduk Menunggu Pemain Mengambil Gulungan Elemen
    if (wave.waitingForScroll) {
        const pulse = Math.sin(Date.now() * 0.008) * 3.5;
        drawOrnatePanel(BASE_W / 2 - 195, 78 + pulse, 390, 42, 7, {
            topColor: 'rgba(28, 48, 20, 0.95)',
            bottomColor: 'rgba(12, 26, 10, 0.98)',
            borderColor: DF_PALETTE.gold,
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 8
        });

        ctx.font = `800 13.5px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText('📜 Ambil Gulungan Elemen untuk Melanjutkan!', BASE_W / 2, 104 + pulse, DF_PALETTE.goldBright, '#061a0e', 3);
    }

    // 4. Spanduk Jeda Antar-Wave
    if (!wave.active && wave.betweenWaveTimer > 0 && !wave.waitingForScroll) {
        drawOrnatePanel(BASE_W / 2 - 170, 78, 340, 40, 7, {
            topColor: 'rgba(16, 48, 28, 0.92)',
            bottomColor: 'rgba(8, 26, 15, 0.95)',
            borderColor: '#4ade80',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 7
        });

        ctx.font = `800 14px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`Wave ${wave.number + 1} dimulai dalam ${Math.ceil(wave.betweenWaveTimer)}s...`, BASE_W / 2, 103, '#bbf7d0', '#061a0e', 3);
    }

    drawSoundButton();

    ctx.restore();
}

// ─── Indikator HUD Cooldown Mantra (Pelacak Rotasi Resep) ────
function drawSpellCooldownHUD(barY, hasQueueTooltip) {
    if (typeof spellCooldowns === 'undefined') return;

    const items = [];

    for (const [key, timer] of spellCooldowns) {
        if (timer <= 0.05) continue;
        const spell = typeof RECIPES !== 'undefined' ? RECIPES[key] : null;
        const maxCd = typeof getSpellMaxCooldown === 'function' ? getSpellMaxCooldown(key) : 4.0;
        if (spell && maxCd >= 1.0) {
            items.push({
                key,
                name: spell.name,
                color: spell.color || '#ef4444',
                timer,
                maxCd,
                isReady: false
            });
        }
    }

    if (typeof recentReadySpells !== 'undefined') {
        for (const [key, f] of recentReadySpells) {
            if (items.some(it => it.key === key)) continue;
            const spell = typeof RECIPES !== 'undefined' ? RECIPES[key] : null;
            if (spell) {
                items.push({
                    key,
                    name: spell.name,
                    color: spell.color || '#4ade80',
                    timer: 0,
                    maxCd: 1,
                    flashTimer: f,
                    isReady: true
                });
            }
        }
    }

    if (!items.length) return;

    const displayItems = items.slice(0, 4);
    const badgeW = 128;
    const badgeH = 26;
    const badgeGap = 8;
    const totalW = displayItems.length * (badgeW + badgeGap) - badgeGap;
    const startX = (BASE_W - totalW) / 2;
    const badgeY = hasQueueTooltip ? (barY - 79) : (barY - 45);

    for (let i = 0; i < displayItems.length; i++) {
        const item = displayItems[i];
        const bx = startX + i * (badgeW + badgeGap);
        const by = badgeY;

        ctx.save();
        if (item.isReady) {
            drawOrnatePanel(bx, by, badgeW, badgeH, 5, {
                topColor: 'rgba(16, 52, 30, 0.94)',
                bottomColor: 'rgba(8, 28, 16, 0.96)',
                borderColor: '#4ade80',
                drawCorners: false,
                shadow: false
            });

            ctx.fillStyle = '#bbf7d0';
            ctx.font = `800 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`✦ ${item.name} SIAP`, bx + badgeW / 2, by + 16.5);
        } else {
            drawOrnatePanel(bx, by, badgeW, badgeH, 5, {
                topColor: 'rgba(17, 42, 26, 0.94)',
                bottomColor: 'rgba(8, 22, 13, 0.96)',
                borderColor: item.color,
                drawCorners: false,
                shadow: false
            });

            const pct = clamp(item.timer / item.maxCd, 0, 1);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(bx + 5, by + badgeH - 4, badgeW - 10, 2);
            ctx.fillStyle = item.color;
            ctx.fillRect(bx + 5, by + badgeH - 4, (badgeW - 10) * pct, 2);

            ctx.fillStyle = item.color;
            ctx.beginPath();
            ctx.arc(bx + 11, by + 11, 3.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = DF_PALETTE.parchment;
            ctx.font = `700 10px ${DF_FONT_UI}`;
            ctx.textAlign = 'left';
            const shortName = item.name.length > 9 ? item.name.slice(0, 9) + '..' : item.name;
            ctx.fillText(shortName, bx + 19, by + 14.5);

            ctx.fillStyle = DF_PALETTE.goldBright;
            ctx.font = `800 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'right';
            ctx.fillText(`${item.timer.toFixed(1)}s`, bx + badgeW - 6, by + 14.5);
        }
        ctx.restore();
    }
}

// ─── Layar Overlay Menu (Mulai, Game Over, Jeda/Pause) ───────
function drawStartScreen() {
    const now = Date.now();
    const t = now * 0.001;
    ctx.save();

    // 1. Latar Belakang Padang Hutan Sihir Tersinari Matahari
    const bgGrad = ctx.createRadialGradient(
        BASE_W / 2, BASE_H * 0.25, 30,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.72
    );
    bgGrad.addColorStop(0, '#3e8e41');
    bgGrad.addColorStop(0.45, '#1b5329');
    bgGrad.addColorStop(1, '#092111');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // 2. Berkas Cahaya Matahari dari Kanopi Hutan Kejauhan
    for (let i = 0; i < 4; i++) {
        const bx = 130 + i * 210 + Math.sin(t * 0.4 + i) * 28;
        const beam = ctx.createLinearGradient(bx, 0, bx + 140, BASE_H);
        beam.addColorStop(0, 'rgba(254, 249, 195, 0.16)');
        beam.addColorStop(0.7, 'rgba(163, 230, 53, 0.06)');
        beam.addColorStop(1, 'rgba(163, 230, 53, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 75, 0);
        ctx.lineTo(bx + 220, BASE_H);
        ctx.lineTo(bx + 100, BASE_H);
        ctx.closePath();
        ctx.fill();
    }

    // 3. Siluet Pohon Pinus & Ek Berlapis di Kiri & Kanan
    const drawTreeSilhouette = (tx, baseY, h, col) => {
        const sway = Math.sin(t * 1.1 + tx * 0.02) * 3;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(tx + sway, baseY - h);
        ctx.lineTo(tx + h * 0.32, baseY);
        ctx.lineTo(tx - h * 0.32, baseY);
        ctx.closePath();
        ctx.fill();
    };

    for (let i = 0; i < 15; i++) {
        drawTreeSilhouette(i * 72 + 12, BASE_H, 160 + (i % 3) * 45, 'rgba(13, 46, 22, 0.55)');
    }
    for (let i = 0; i < 11; i++) {
        drawTreeSilhouette(i * 96 - 10, BASE_H + 10, 210 + (i % 4) * 40, 'rgba(8, 30, 14, 0.85)');
    }

    // 4. Rumput & Pakis Latar Depan Bergoyang Lembut di Bawah
    ctx.strokeStyle = '#2d7a3a';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let gx = 10; gx < BASE_W; gx += 22) {
        const sway = Math.sin(t * 2 + gx * 0.05) * 5;
        const gh = 18 + (gx % 16);
        ctx.beginPath();
        ctx.moveTo(gx, BASE_H);
        ctx.quadraticCurveTo(gx + sway * 0.5, BASE_H - gh * 0.5, gx + sway, BASE_H - gh);
        ctx.stroke();
    }

    // 5. Kunang-Kunang Hutan Bercahaya Melayang di Layar Awal
    for (let i = 0; i < 28; i++) {
        const fx = ((i * 97 + t * (12 + (i % 5) * 4)) % (BASE_W + 40)) - 20;
        const fy = 60 + ((i * 73) % (BASE_H - 120)) + Math.sin(t * 1.6 + i) * 18;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.3));
        ctx.globalAlpha = pulse * 0.5;
        ctx.fillStyle = i % 2 === 0 ? '#bef264' : '#fef08a';
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Lingkaran sihir rune alam berputar pelan di belakang kartu judul
    drawArcaneSigilCircle(BASE_W / 2, BASE_H / 2 - 20, 215, now * 0.00018, 'rgba(254, 240, 138, 0.16)');
    drawArcaneSigilCircle(BASE_W / 2, BASE_H / 2 - 20, 155, -now * 0.00025, 'rgba(134, 239, 172, 0.22)');

    // Panel utama buku grimoire hutan berornamen
    const panelW = 680, panelH = 390;
    const panelX = (BASE_W - panelW) / 2;
    const panelY = (BASE_H - panelH) / 2;

    drawOrnatePanel(panelX, panelY, panelW, panelH, 12, {
        topColor: 'rgba(16, 48, 28, 0.86)',
        bottomColor: 'rgba(7, 24, 14, 0.93)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(134, 239, 172, 0.28)',
        borderWidth: 2.5,
        cornerSize: 16,
        cornerColor: DF_PALETTE.goldBright
    });

    // Judul Timbul: PASSURA
    ctx.textAlign = 'center';
    ctx.font = `900 56px ${DF_FONT_DISPLAY}`;
    const titleGrad = ctx.createLinearGradient(0, BASE_H / 2 - 140, 0, BASE_H / 2 - 75);
    titleGrad.addColorStop(0, '#fef9c3');
    titleGrad.addColorStop(0.5, '#facc15');
    titleGrad.addColorStop(1, '#4ade80');

    ctx.save();
    ctx.shadowColor = 'rgba(74, 222, 128, 0.45)';
    ctx.shadowBlur = 18;
    drawEngravedText('PASSURA', BASE_W / 2, BASE_H / 2 - 86, titleGrad, '#061a0e', 5);
    ctx.restore();

    // Subjudul game
    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('ENCHANTED FOREST ARENA', BASE_W / 2, BASE_H / 2 - 56, DF_PALETTE.parchment, '#061a0e', 3);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 - 36, 190, DF_PALETTE.leafMid);

    // Papan petunjuk kontrol bermain
    drawOrnatePanel(BASE_W / 2 - 285, BASE_H / 2 - 20, 570, 34, 6, {
        topColor: 'rgba(22, 62, 36, 0.88)',
        bottomColor: 'rgba(11, 34, 19, 0.92)',
        borderColor: '#4ade80',
        drawCorners: false,
        shadow: false
    });

    ctx.fillStyle = DF_PALETTE.parchment;
    ctx.font = `700 11px ${DF_FONT_UI}`;
    ctx.fillText('WASD: Gerak  •  Space: Dash  •  1-4: Elemen  •  Klik Kiri: Tembak  •  Klik Kanan: Area', BASE_W / 2, BASE_H / 2 + 1);

    // Catatan mekanik racikan mantra elemen
    ctx.fillStyle = '#dcfce7';
    ctx.font = `600 15.5px ${DF_FONT_BODY}`;
    ctx.fillText('Gabungkan 1, 2, hingga 3 elemen rimba untuk merapal 34 mantra magis.', BASE_W / 2, BASE_H / 2 + 38);

    // Spanduk informasi pembukaan elemen bertahap dari Boss
    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.font = `700 12.5px ${DF_FONT_UI}`;
    ctx.fillText('✦ Kalahkan Boss di Wave 5, 10, 15 untuk Membuka Segel Air, Tanah, dan Petir ✦', BASE_W / 2, BASE_H / 2 + 68);

    // Tombol ajakan mulai bermain berkedip lembut
    const ctaPulse = 0.78 + 0.22 * Math.sin(now * 0.005);
    ctx.save();
    ctx.globalAlpha = ctaPulse;
    drawOrnatePanel(BASE_W / 2 - 210, BASE_H / 2 + 92, 420, 42, 8, {
        topColor: 'rgba(42, 96, 48, 0.94)',
        bottomColor: 'rgba(18, 52, 26, 0.98)',
        borderColor: DF_PALETTE.goldBright,
        cornerColor: DF_PALETTE.leafBright,
        cornerSize: 8
    });

    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('TEKAN [SPACE] UNTUK MEMULAI', BASE_W / 2, BASE_H / 2 + 118, DF_PALETTE.goldBright, '#061a0e', 3);
    ctx.restore();

    drawSoundButton();

    ctx.restore();
}

function drawDeadScreen() {
    const now = Date.now();
    ctx.save();

    const deadBg = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, 30,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.65
    );
    deadBg.addColorStop(0, 'rgba(45, 18, 22, 0.76)');
    deadBg.addColorStop(1, 'rgba(6, 18, 11, 0.92)');
    ctx.fillStyle = deadBg;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawOrnatePanel(BASE_W / 2 - 230, BASE_H / 2 - 115, 460, 230, 10, {
        topColor: 'rgba(28, 36, 26, 0.94)',
        bottomColor: 'rgba(10, 20, 14, 0.97)',
        borderColor: '#ef4444',
        innerBorderColor: 'rgba(254, 240, 138, 0.22)',
        cornerColor: DF_PALETTE.gold,
        cornerSize: 14
    });

    ctx.textAlign = 'center';
    ctx.font = `900 54px ${DF_FONT_DISPLAY}`;
    const crimsonGrad = ctx.createLinearGradient(0, BASE_H / 2 - 80, 0, BASE_H / 2 - 20);
    crimsonGrad.addColorStop(0, '#fecaca');
    crimsonGrad.addColorStop(0.5, '#ef4444');
    crimsonGrad.addColorStop(1, '#991b1b');
    drawEngravedText('GUGUR', BASE_W / 2, BASE_H / 2 - 36, crimsonGrad, '#080305', 5);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 - 14, 150, '#ef4444');

    ctx.font = `700 17px ${DF_FONT_TITLE}`;
    drawEngravedText(`Mencapai Wave ${wave.number}  •  Total Kills: ${wave.totalKills || wave.kills}`, BASE_W / 2, BASE_H / 2 + 20, DF_PALETTE.parchment, '#061a0e', 3);

    const pulse = 0.72 + 0.28 * Math.sin(now * 0.005);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('TEKAN [SPACE] UNTUK BANGKIT KEMBALI', BASE_W / 2, BASE_H / 2 + 72, DF_PALETTE.goldBright, '#061a0e', 3);
    ctx.restore();

    drawSoundButton();

    ctx.restore();
}

function drawPauseScreen() {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 22, 12, 0.72)';
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawOrnatePanel(BASE_W / 2 - 190, BASE_H / 2 - 75, 380, 150, 9, {
        topColor: 'rgba(18, 52, 30, 0.95)',
        bottomColor: 'rgba(8, 25, 14, 0.98)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(134, 239, 172, 0.25)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 12
    });

    ctx.textAlign = 'center';
    ctx.font = `900 38px ${DF_FONT_DISPLAY}`;
    drawEngravedText('PAUSED', BASE_W / 2, BASE_H / 2 - 12, DF_PALETTE.goldBright, '#061a0e', 4);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 + 6, 120, DF_PALETTE.leafMid);

    ctx.font = `600 15px ${DF_FONT_BODY}`;
    ctx.fillStyle = DF_PALETTE.parchmentMuted;
    ctx.fillText('Tekan ESC untuk Melanjutkan Pertarungan', BASE_W / 2, BASE_H / 2 + 36);

    drawSoundButton();

    ctx.restore();
}

// ─── Layar Kemenangan Wave 15 (Dengan Opsi Endless Mode) ─────
function drawVictoryScreen() {
    ctx.save();
    const vicBg = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, 40,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.7
    );
    vicBg.addColorStop(0, 'rgba(20, 74, 38, 0.82)');
    vicBg.addColorStop(1, 'rgba(5, 20, 10, 0.94)');
    ctx.fillStyle = vicBg;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawOrnatePanel(BASE_W / 2 - 260, BASE_H / 2 - 140, 520, 270, 12, {
        topColor: 'rgba(18, 56, 32, 0.96)',
        bottomColor: 'rgba(8, 26, 15, 0.98)',
        borderColor: DF_PALETTE.goldBright,
        innerBorderColor: 'rgba(134, 239, 172, 0.35)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 16
    });

    ctx.textAlign = 'center';
    ctx.font = `900 44px ${DF_FONT_DISPLAY}`;
    const vicGrad = ctx.createLinearGradient(0, BASE_H / 2 - 115, 0, BASE_H / 2 - 60);
    vicGrad.addColorStop(0, '#fef9c3');
    vicGrad.addColorStop(0.5, '#facc15');
    vicGrad.addColorStop(1, '#4ade80');
    drawEngravedText('KEMENANGAN!', BASE_W / 2, BASE_H / 2 - 68, vicGrad, '#061a0e', 5);

    ctx.font = `800 13.5px ${DF_FONT_TITLE}`;
    drawEngravedText('PENGUASA BADAI WAVE 15 TELAH DITUMBANGKAN', BASE_W / 2, BASE_H / 2 - 40, '#dcfce7', '#061a0e', 3);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 - 22, 180, DF_PALETTE.gold);

    ctx.font = `700 15px ${DF_FONT_TITLE}`;
    drawEngravedText(`Level ${player.level}  •  Total Kills: ${wave.totalKills || wave.kills}  •  Semua 4 Elemen Terbuka`, BASE_W / 2, BASE_H / 2 + 12, DF_PALETTE.parchment, '#061a0e', 3);

    ctx.font = `600 13.5px ${DF_FONT_BODY}`;
    ctx.fillStyle = DF_PALETTE.parchmentMuted;
    ctx.fillText('Lanjutkan ke Endless Mode dengan monster dan boss yang terus menguat?', BASE_W / 2, BASE_H / 2 + 34);

    // Tombol Endless Mode & Main Ulang
    const hoverEnd = typeof isInRect === 'function' && isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_ENDLESS);
    const hoverRes = typeof isInRect === 'function' && isInRect(mouse.screenX, mouse.screenY, VICTORY_BTN_RESTART);

    drawOrnatePanel(VICTORY_BTN_ENDLESS.x, VICTORY_BTN_ENDLESS.y, VICTORY_BTN_ENDLESS.w, VICTORY_BTN_ENDLESS.h, 8, {
        topColor: hoverEnd ? 'rgba(34, 197, 94, 0.95)' : 'rgba(22, 101, 52, 0.95)',
        bottomColor: hoverEnd ? 'rgba(21, 128, 61, 0.98)' : 'rgba(11, 56, 28, 0.98)',
        borderColor: hoverEnd ? '#ffffff' : DF_PALETTE.goldBright,
        cornerSize: 6
    });
    ctx.font = `800 11.5px ${DF_FONT_TITLE}`;
    ctx.fillStyle = hoverEnd ? '#052e16' : DF_PALETTE.goldBright;
    ctx.fillText('✦ ENDLESS MODE ✦', VICTORY_BTN_ENDLESS.x + VICTORY_BTN_ENDLESS.w / 2, VICTORY_BTN_ENDLESS.y + 27);

    drawOrnatePanel(VICTORY_BTN_RESTART.x, VICTORY_BTN_RESTART.y, VICTORY_BTN_RESTART.w, VICTORY_BTN_RESTART.h, 8, {
        topColor: hoverRes ? 'rgba(212, 175, 55, 0.9)' : 'rgba(30, 58, 38, 0.92)',
        bottomColor: hoverRes ? 'rgba(146, 108, 22, 0.95)' : 'rgba(13, 30, 19, 0.96)',
        borderColor: hoverRes ? '#ffffff' : DF_PALETTE.goldDim,
        cornerSize: 6
    });
    ctx.fillStyle = hoverRes ? '#161006' : DF_PALETTE.parchment;
    ctx.fillText('MAIN ULANG', VICTORY_BTN_RESTART.x + VICTORY_BTN_RESTART.w / 2, VICTORY_BTN_RESTART.y + 27);

    drawSoundButton();
    ctx.restore();
}

// ─── Layar Pemilihan 3 Kartu Upgrade Roguelike ────────────────
function drawUpgradeScreen() {
    const now = Date.now();
    ctx.save();

    // 1. Latar Vignet Senja Hutan Terang
    const upgBg = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, 60,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.72
    );
    upgBg.addColorStop(0, 'rgba(18, 52, 28, 0.78)');
    upgBg.addColorStop(1, 'rgba(5, 18, 10, 0.92)');
    ctx.fillStyle = upgBg;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // 2. Spanduk Judul Naik Level Relik Hutan
    const headW = 370, headH = 48;
    const headX = (BASE_W - headW) / 2;
    const headY = 20;

    drawOrnatePanel(headX, headY, headW, headH, 8, {
        topColor: 'rgba(20, 58, 33, 0.96)',
        bottomColor: 'rgba(9, 28, 16, 0.98)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(134, 239, 172, 0.32)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 9
    });

    ctx.font = `900 19px ${DF_FONT_TITLE}`;
    ctx.textAlign = 'center';
    drawEngravedText(`✦ LEVEL UP  •  LV. ${player.level} ✦`, BASE_W / 2, headY + 30, DF_PALETTE.goldBright, '#061a0e', 3);

    ctx.font = `600 14px ${DF_FONT_BODY}`;
    ctx.fillStyle = '#dcfce7';
    ctx.fillText('Pilih satu relik rimba untuk memperkuat sihir dan ragamu', BASE_W / 2, headY + 64);

    if (pendingLevelUps > 1) {
        ctx.fillStyle = '#86efac';
        ctx.font = `700 11px ${DF_FONT_UI}`;
        ctx.fillText(`(+${pendingLevelUps} Pilihan Takdir Tersisa)`, BASE_W / 2, headY + 80);
    }

    // 3. Gambar 3 Kartu Relik (Menjaga hitbox tepat dari js/xp.js)
    const cardW = 220;
    const cardH = 320;
    const cardGap = 26;
    const totalW = 3 * cardW + 2 * cardGap;
    const startX = (BASE_W - totalW) / 2;
    const baseY = 110;

    for (let i = 0; i < currentUpgradeCards.length; i++) {
        const c = currentUpgradeCards[i];
        const cardX = startX + i * (cardW + cardGap);
        const isHovered = (hoveredUpgradeCard === i);
        const drawY = isHovered ? baseY - 8 : baseY;

        ctx.save();

        if (c.isRare) {
            const pulse = 0.25 + 0.14 * Math.sin(now * 0.008);
            ctx.fillStyle = DF_PALETTE.gold;
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.roundRect(cardX - 6, drawY - 6, cardW + 12, cardH + 12, 14);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        if (isHovered) {
            ctx.save();
            ctx.shadowColor = c.isRare ? DF_PALETTE.goldBright : c.color;
            ctx.shadowBlur = 22;
            ctx.strokeStyle = c.isRare ? DF_PALETTE.goldBright : c.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cardX, drawY, cardW, cardH, 10);
            ctx.stroke();
            ctx.restore();
        }

        drawOrnatePanel(cardX, drawY, cardW, cardH, 10, {
            topColor: isHovered ? 'rgba(26, 68, 40, 0.98)' : 'rgba(15, 44, 25, 0.96)',
            bottomColor: 'rgba(7, 22, 13, 0.99)',
            borderColor: isHovered ? DF_PALETTE.goldBright : (c.isRare ? DF_PALETTE.gold : c.color),
            innerBorderColor: c.isRare ? 'rgba(254, 240, 138, 0.35)' : 'rgba(134, 239, 172, 0.22)',
            borderWidth: isHovered ? 3 : 2.2,
            cornerSize: 10,
            cornerColor: isHovered ? '#ffffff' : (c.isRare ? DF_PALETTE.goldBright : DF_PALETTE.gold)
        });

        const pillW = c.isRare ? 124 : 96;
        const pillH = 20;
        const pillX = cardX + (cardW - pillW) / 2;
        const pillY = drawY + 13;

        ctx.fillStyle = c.isRare ? DF_PALETTE.gold : 'rgba(9, 28, 16, 0.92)';
        ctx.strokeStyle = c.isRare ? DF_PALETTE.goldBright : c.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 4);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 9.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? '#161006' : c.color;
        ctx.textAlign = 'center';
        ctx.fillText(c.isRare ? '✦ LANGKA • RARE ✦' : `${c.category}`, cardX + cardW / 2, pillY + 13.5);

        const curLvl = player.upgradeLevels?.[c.id] || 0;
        ctx.font = `700 9.5px ${DF_FONT_UI}`;
        ctx.fillStyle = DF_PALETTE.parchmentMuted;
        ctx.textAlign = 'right';
        const lvlLabel = c.maxLevel ? `LV.${curLvl + 1}/${c.maxLevel}` : `LV.${curLvl + 1}`;
        ctx.fillText(lvlLabel, cardX + cardW - 14, drawY + 26);

        drawArcaneSigilCircle(cardX + cardW / 2, drawY + 76, 37, (now * 0.0004) + i, c.isRare ? 'rgba(254, 240, 138, 0.3)' : c.color + '55');
        drawUpgradeCardIcon(cardX + cardW / 2, drawY + 76, c.id, c.color, c.isRare);

        ctx.font = `900 15.5px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(c.name, cardX + cardW / 2, drawY + 135, DF_PALETTE.parchment, '#061a0e', 3);

        ctx.font = `700 10.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? DF_PALETTE.goldBright : c.color;
        ctx.fillText(c.sub, cardX + cardW / 2, drawY + 153);

        drawRuneDivider(cardX + cardW / 2, drawY + 165, cardW / 2 - 20, c.isRare ? DF_PALETTE.gold : DF_PALETTE.leafMid);

        ctx.font = `600 13px ${DF_FONT_BODY}`;
        ctx.fillStyle = '#e2f2df';
        wrapText(ctx, c.desc, cardX + cardW / 2, drawY + 183, cardW - 30, 16);

        const statBoxY = drawY + 224;
        ctx.fillStyle = 'rgba(7, 22, 13, 0.88)';
        ctx.strokeStyle = c.isRare ? 'rgba(254, 240, 138, 0.45)' : c.color + '66';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cardX + 14, statBoxY, cardW - 28, 28, 5);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 10.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? DF_PALETTE.goldBright : '#86efac';
        ctx.textAlign = 'center';
        ctx.fillText(c.statPreview(), cardX + cardW / 2, statBoxY + 18);

        const btnY = drawY + 264;
        const btnW = cardW - 28;
        const btnH = 38;
        const btnX = cardX + 14;

        if (isHovered) {
            const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
            btnGrad.addColorStop(0, c.isRare ? '#fef08a' : c.color);
            btnGrad.addColorStop(1, c.isRare ? '#ca8a04' : c.color);
            ctx.fillStyle = btnGrad;
        } else {
            ctx.fillStyle = 'rgba(20, 56, 33, 0.92)';
        }
        ctx.strokeStyle = isHovered ? DF_PALETTE.goldBright : (c.isRare ? DF_PALETTE.gold : c.color);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnW, btnH, 6);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 11px ${DF_FONT_TITLE}`;
        ctx.fillStyle = isHovered ? '#0a1c0e' : DF_PALETTE.parchment;
        ctx.textAlign = 'center';
        ctx.fillText(isHovered ? '✦ PILIH RELIK INI ✦' : 'KLIK UNTUK MEMILIH', cardX + cardW / 2, btnY + 23.5);

        ctx.restore();
    }

    drawSoundButton();

    ctx.restore();
}

// ─── Penggambar Ikon Vektor Khusus untuk Kartu Upgrade ────────
function drawUpgradeCardIcon(cx, cy, type, color, isRare) {
    ctx.save();
    ctx.translate(cx, cy);

    const iconBg = ctx.createRadialGradient(0, 0, 4, 0, 0, 29);
    iconBg.addColorStop(0, color + '44');
    iconBg.addColorStop(1, 'rgba(8, 25, 14, 0.94)');

    ctx.fillStyle = iconBg;
    ctx.strokeStyle = isRare ? DF_PALETTE.goldBright : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#071a0e';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'strength') {
        ctx.save();
        for (const angle of [-Math.PI / 4, Math.PI / 4]) {
            ctx.save();
            ctx.rotate(angle);
            ctx.fillStyle = '#e5e7eb';
            ctx.strokeStyle = '#1f2937';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, -22);
            ctx.lineTo(4, -14);
            ctx.lineTo(3, 8);
            ctx.lineTo(-3, 8);
            ctx.lineTo(-4, -14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = DF_PALETTE.gold;
            ctx.beginPath();
            ctx.roundRect(-9, 8, 18, 4, 1.5);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(-2, 12, 4, 8);
            ctx.strokeRect(-2, 12, 4, 8);

            ctx.fillStyle = DF_PALETTE.goldBright;
            ctx.beginPath();
            ctx.arc(0, 21, 2.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else if (type === 'speed') {
        ctx.save();
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-18, -10); ctx.lineTo(-4, -10);
        ctx.moveTo(-22, 0); ctx.lineTo(-2, 0);
        ctx.moveTo(-16, 10); ctx.lineTo(-6, 10);
        ctx.stroke();

        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-4, -12);
        ctx.lineTo(4, -12);
        ctx.lineTo(5, 5);
        ctx.lineTo(16, 8);
        ctx.lineTo(16, 14);
        ctx.lineTo(-4, 14);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(-14, -16);
        ctx.lineTo(-6, -8);
        ctx.lineTo(-12, -4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    } else if (type === 'hp') {
        ctx.save();
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2.2;

        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.bezierCurveTo(-18, 5, -20, -14, -7, -15);
        ctx.bezierCurveTo(-1, -15, 0, -8, 0, -8);
        ctx.bezierCurveTo(0, -8, 1, -15, 7, -15);
        ctx.bezierCurveTo(20, -14, 18, 5, 0, 16);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.fillRect(-2.2, -4, 4.4, 11);
        ctx.fillRect(-5.5, -0.5, 11, 4.4);
        ctx.restore();
    } else if (type === 'mana') {
        ctx.save();
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2.2;

        ctx.beginPath();
        ctx.arc(0, 5, 15, Math.PI * 0.25, Math.PI * 0.75, true);
        ctx.lineTo(4, -8);
        ctx.lineTo(-4, -8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(0, 7, 10, 0, Math.PI);
        ctx.fill();

        ctx.fillStyle = DF_PALETTE.gold;
        ctx.beginPath();
        ctx.roundRect(-5, -13, 10, 5, 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4, 3, 2, 0, Math.PI * 2);
        ctx.arc(4, 8, 1.8, 0, Math.PI * 2);
        ctx.arc(-2, 10, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else if (type === 'magnet') {
        ctx.save();
        ctx.lineWidth = 7;
        ctx.lineCap = 'butt';

        ctx.strokeStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 14, Math.PI * 0.75, Math.PI * 1.5);
        ctx.stroke();

        ctx.strokeStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(0, 0, 14, Math.PI * 1.5, Math.PI * 2.25);
        ctx.stroke();

        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-16, 7, 6, 7, 1.5);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(10, 7, 6, 7, 1.5);
        ctx.fill(); ctx.stroke();

        ctx.strokeStyle = DF_PALETTE.gold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 11, 7, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();

        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(4, 9);
        ctx.lineTo(0, 14);
        ctx.lineTo(-4, 9);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    } else if (type === 'cdr') {
        // Jam Pasir Sihir / Tempo (CDR)
        ctx.save();
        ctx.strokeStyle = '#bae6fd';
        ctx.fillStyle = '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -9);
        ctx.moveTo(0, 0); ctx.lineTo(7, 4);
        ctx.stroke();
        ctx.restore();
    } else if (type === 'aoe') {
        // Cincin Gelombang Ledakan Area (AoE)
        ctx.save();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    } else if (type === 'crit') {
        // Bintang Critical 4-Sudut Bercahaya
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(5, -5);
        ctx.lineTo(18, 0); ctx.lineTo(5, 5);
        ctx.lineTo(0, 18); ctx.lineTo(-5, 5);
        ctx.lineTo(-18, 0); ctx.lineTo(-5, -5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    } else if (type === 'dash_mastery') {
        // Pusaran Angin & Panah Daun (Dash)
        ctx.save();
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-2, 0, 12, Math.PI * 0.4, Math.PI * 1.6);
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(16, 0); ctx.lineTo(2, -10); ctx.lineTo(5, 0); ctx.lineTo(2, 10);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    } else if (type && type.startsWith('mastery_')) {
        const keyMap = { mastery_fire: '1', mastery_water: '2', mastery_earth: '3', mastery_bolt: '4' };
        const elObj = (typeof ELEMENTS !== 'undefined') ? ELEMENTS[keyMap[type]] : null;
        if (elObj && typeof drawElementIcon === 'function') {
            drawElementIcon(0, 0, 15, elObj);
        }
    } else if (type === 'pierce_plus') {
        // Ujung Tombak Emas Penembus (Pierce)
        ctx.save();
        ctx.rotate(-Math.PI / 4);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -19); ctx.lineTo(7, 2); ctx.lineTo(2, 2); ctx.lineTo(2, 16);
        ctx.lineTo(-2, 16); ctx.lineTo(-2, 2); ctx.lineTo(-7, 2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    } else if (type === 'chain_plus') {
        // Simbol Petir Bercabang (Chain)
        ctx.save();
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-12, -12); ctx.lineTo(-2, -2); ctx.lineTo(-6, 4); ctx.lineTo(12, 13);
        ctx.moveTo(-2, -2); ctx.lineTo(10, -11);
        ctx.stroke();
        ctx.restore();
    } else if (type === 'burn_spread') {
        // Tiga Nyala Api Liar (Wildfire)
        ctx.save();
        ctx.fillStyle = '#fb7185';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 1.6;
        for (const [fx, fy, fr] of [[-8, 4, 7], [8, 4, 7], [0, -4, 10]]) {
            ctx.beginPath();
            ctx.moveTo(fx, fy - fr);
            ctx.lineTo(fx + fr * 0.75, fy + fr * 0.7);
            ctx.lineTo(fx - fr * 0.75, fy + fr * 0.7);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    } else {
        // Kristal Daun Bercahaya (Overcharge / Cadangan)
        ctx.save();
        ctx.fillStyle = '#86efac';
        ctx.strokeStyle = '#071a0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -16); ctx.lineTo(12, 0); ctx.lineTo(0, 16); ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = context.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            context.fillText(line, x, curY);
            line = words[n] + ' ';
            curY += lineHeight;
        } else {
            line = testLine;
        }
    }
    context.fillText(line, x, curY);
}
