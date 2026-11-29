// ============================================================
//  PASSURA: Elemental Arena — js/ui.js
//  Dark Fantasy Heads-Up Display (HUD), Scrying Radar & Overlays
// ============================================================

const DF_FONT_DISPLAY = '"Cinzel Decorative", "Cinzel", "Palatino Linotype", Georgia, serif';
const DF_FONT_TITLE = '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const DF_FONT_BODY = '"Crimson Pro", "Palatino Linotype", Georgia, serif';
const DF_FONT_UI = '"Cinzel", "Segoe UI", sans-serif';

const DF_PALETTE = {
    obsidian: '#0c0a12',
    obsidianMid: '#15111d',
    obsidianLight: '#1f192b',
    iron: '#2d2638',
    gold: '#d4af37',
    goldBright: '#f5d97e',
    goldDim: '#7a6026',
    crimson: '#c0392b',
    crimsonBright: '#ef4444',
    crimsonDark: '#5c0f18',
    parchment: '#ede2cc',
    parchmentMuted: '#a6987e',
    parchmentDim: '#6c6150',
    manaDark: '#10244a',
    manaBright: '#3b82f6',
    xpDark: '#064e3b',
    xpBright: '#10b981'
};

// ─── Dark Fantasy Drawing Primitives ─────────────────────────
function drawOrnatePanel(x, y, w, h, radius = 8, opts = {}) {
    const {
        topColor = 'rgba(22, 18, 30, 0.95)',
        bottomColor = 'rgba(10, 8, 15, 0.97)',
        borderColor = DF_PALETTE.goldDim,
        innerBorderColor = 'rgba(212, 175, 55, 0.18)',
        borderWidth = 2,
        cornerSize = 8,
        cornerColor = DF_PALETTE.gold,
        drawCorners = true,
        shadow = true
    } = opts;

    ctx.save();
    if (shadow) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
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

    // Outer metallic border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();

    // Subtle recessed inner filigree line
    if (innerBorderColor && w > 16 && h > 16) {
        ctx.strokeStyle = innerBorderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 6, h - 6, Math.max(2, radius - 2));
        ctx.stroke();
    }

    if (drawCorners && cornerSize > 0) {
        drawGothicCorners(x, y, w, h, cornerSize, cornerColor);
    }
    ctx.restore();
}

function drawGothicCorners(x, y, w, h, size = 8, color = DF_PALETTE.gold) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'square';

    const corners = [
        [x + 1, y + 1, 1, 1],
        [x + w - 1, y + 1, -1, 1],
        [x + 1, y + h - 1, 1, -1],
        [x + w - 1, y + h - 1, -1, -1]
    ];

    for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * size, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * size);
        ctx.stroke();

        // Tiny diamond stud
        const sx = cx + dx * 3.5;
        const sy = cy + dy * 3.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 1.8);
        ctx.lineTo(sx + 1.8, sy);
        ctx.lineTo(sx, sy + 1.8);
        ctx.lineTo(sx - 1.8, sy);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

function drawRuneDivider(cx, y, halfW, color = DF_PALETTE.gold) {
    ctx.save();
    const grad = ctx.createLinearGradient(cx - halfW, y, cx + halfW, y);
    grad.addColorStop(0, 'rgba(212, 175, 55, 0)');
    grad.addColorStop(0.25, color);
    grad.addColorStop(0.5, DF_PALETTE.goldBright);
    grad.addColorStop(0.75, color);
    grad.addColorStop(1, 'rgba(212, 175, 55, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, y);
    ctx.lineTo(cx - 8, y);
    ctx.moveTo(cx + 8, y);
    ctx.lineTo(cx + halfW, y);
    ctx.stroke();

    // Central diamond rune
    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.strokeStyle = DF_PALETTE.obsidian;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, y - 4.5);
    ctx.lineTo(cx + 4.5, y);
    ctx.lineTo(cx, y + 4.5);
    ctx.lineTo(cx - 4.5, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawArcaneSigilCircle(cx, cy, radius, rotation, color = 'rgba(212, 175, 55, 0.16)') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;

    // Outer & inner concentric rings
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    // Octagram / twin rotated squares
    for (let s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 4);
        const side = radius * 0.86 * Math.SQRT1_2;
        ctx.strokeRect(-side, -side, side * 2, side * 2);
        ctx.restore();
    }

    // 12 rune ticks around perimeter
    for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * radius * 0.88, Math.sin(ang) * radius * 0.88);
        ctx.lineTo(Math.cos(ang) * radius * 0.98, Math.sin(ang) * radius * 0.98);
        ctx.stroke();
    }

    ctx.restore();
}

function drawEngravedText(text, x, y, fill, stroke = '#07050a', lineWidth = 3) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
}

// ─── Main HUD ────────────────────────────────────────────────
function drawHUD() {
    ctx.save();

    // Subtle atmospheric dungeon edge vignette (keeps center crisp & bright)
    const vig = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, BASE_H * 0.42,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.65
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 3, 8, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // ── 0. Top-Screen Soul / XP Conduit Bar ──
    const topXpPct = clamp((player.xp || 0) / (player.nextXp || 20), 0, 1);
    ctx.fillStyle = 'rgba(10, 8, 15, 0.95)';
    ctx.fillRect(0, 0, BASE_W, 8);

    if (topXpPct > 0) {
        const xpGrad = ctx.createLinearGradient(0, 0, BASE_W * topXpPct, 0);
        xpGrad.addColorStop(0, '#065f46');
        xpGrad.addColorStop(0.7, '#10b981');
        xpGrad.addColorStop(1, '#6ee7b7');
        ctx.fillStyle = xpGrad;
        ctx.fillRect(0, 1, BASE_W * topXpPct, 5);
    }

    if (topXpPct > 0 && topXpPct < 1) {
        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.fillRect(BASE_W * topXpPct - 2, 0, 3, 7);
    }
    ctx.fillStyle = 'rgba(212, 175, 55, 0.38)';
    ctx.fillRect(0, 7, BASE_W, 1);

    // ── 1. Top-Left: Gothic Medallion Portrait & Vitals ──
    const avatarX = 40, avatarY = 40, avatarR = 24;

    // HP Bar (Blood Crimson)
    const hpX = avatarX + avatarR + 10, hpY = avatarY - avatarR + 4, hpW = 160, hpH = 18;
    ctx.fillStyle = '#120b12';
    ctx.beginPath();
    ctx.roundRect(hpX, hpY, hpW, hpH, 5);
    ctx.fill();

    const hpPct = clamp(player.hp / player.maxHp, 0, 1);
    if (hpPct > 0) {
        const hpGrad = ctx.createLinearGradient(hpX, hpY, hpX, hpY + hpH);
        hpGrad.addColorStop(0, '#ef4444');
        hpGrad.addColorStop(0.45, '#b91c1c');
        hpGrad.addColorStop(1, '#680912');
        ctx.fillStyle = hpGrad;
        ctx.beginPath();
        ctx.roundRect(hpX + 1, hpY + 1, Math.max(0, (hpW - 2) * hpPct), hpH - 2, 4);
        ctx.fill();

        // Top blood-glass sheen
        ctx.fillStyle = 'rgba(255, 220, 220, 0.16)';
        ctx.fillRect(hpX + 4, hpY + 2, Math.max(0, (hpW - 8) * hpPct), 3);
    }

    ctx.strokeStyle = DF_PALETTE.goldDim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(hpX, hpY, hpW, hpH, 5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 217, 126, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(hpX + 1.5, hpY + 1.5, hpW - 3, hpH - 3, 4);
    ctx.stroke();

    ctx.font = `700 9.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    drawEngravedText(`${Math.ceil(player.hp)} / ${player.maxHp}`, hpX + hpW / 2 + 4, hpY + 12.5, DF_PALETTE.parchment, '#09060c', 2.4);

    // Mana Bar (Eldritch Sapphire)
    const manaX = hpX, manaY = hpY + hpH + 6, manaW = 145, manaH = 14;
    ctx.fillStyle = '#0c0f1b';
    ctx.beginPath();
    ctx.roundRect(manaX, manaY, manaW, manaH, 4);
    ctx.fill();

    const manaPct = clamp(player.mana / player.maxMana, 0, 1);
    if (manaPct > 0) {
        const manaGrad = ctx.createLinearGradient(manaX, manaY, manaX, manaY + manaH);
        manaGrad.addColorStop(0, '#60a5fa');
        manaGrad.addColorStop(0.45, '#2563eb');
        manaGrad.addColorStop(1, '#172554');
        ctx.fillStyle = manaGrad;
        ctx.beginPath();
        ctx.roundRect(manaX + 1, manaY + 1, Math.max(0, (manaW - 2) * manaPct), manaH - 2, 3);
        ctx.fill();
    }

    ctx.strokeStyle = '#6c5a37';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(manaX, manaY, manaW, manaH, 4);
    ctx.stroke();

    // XP Mini-Bar under Mana (Soul Emerald)
    const xpX = manaX, xpY = manaY + manaH + 5, xpW = 125, xpH = 8;
    ctx.fillStyle = '#091112';
    ctx.beginPath();
    ctx.roundRect(xpX, xpY, xpW, xpH, 3);
    ctx.fill();

    const xpPct = clamp((player.xp || 0) / (player.nextXp || 20), 0, 1);
    if (xpPct > 0) {
        const miniXpGrad = ctx.createLinearGradient(xpX, xpY, xpX + xpW * xpPct, xpY);
        miniXpGrad.addColorStop(0, '#047857');
        miniXpGrad.addColorStop(1, '#34d399');
        ctx.fillStyle = miniXpGrad;
        ctx.beginPath();
        ctx.roundRect(xpX + 1, xpY + 1, Math.max(0, (xpW - 2) * xpPct), xpH - 2, 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#5c4d30';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(xpX, xpY, xpW, xpH, 3);
    ctx.stroke();

    // Circular Ornate Medallion Frame with Dark Hooded Mage
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(avatarX + 1, avatarY + 3, avatarR + 3, 0, Math.PI * 2);
    ctx.fill();

    const medGrad = ctx.createRadialGradient(avatarX - 6, avatarY - 6, 3, avatarX, avatarY, avatarR);
    medGrad.addColorStop(0, '#271e30');
    medGrad.addColorStop(1, '#0d0a12');
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.fill();

    // Outer tarnished gold & inner bevel ring
    ctx.strokeStyle = DF_PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#3b2c1a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR + 2.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR - 3, 0, Math.PI * 2);
    ctx.clip();
    // Crimson-blood velvet hood
    ctx.fillStyle = '#9b1c24';
    ctx.beginPath();
    ctx.arc(avatarX, avatarY + 2, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#580d13';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shadowed cowl interior
    ctx.fillStyle = '#09070d';
    ctx.beginPath();
    ctx.arc(avatarX, avatarY + 2.5, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing amber eyes
    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(avatarX - 3.2, avatarY + 1, 2.1, 0, Math.PI * 2);
    ctx.arc(avatarX + 3.2, avatarY + 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Antique Gold Level Crest at Avatar Bottom
    const badgeW = 48, badgeH = 16;
    const badgeX = avatarX - badgeW / 2;
    const badgeY = avatarY + avatarR - 5;

    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
    badgeGrad.addColorStop(0, '#f3d97d');
    badgeGrad.addColorStop(0.5, '#c99b2e');
    badgeGrad.addColorStop(1, '#7c5c19');
    ctx.fillStyle = badgeGrad;
    ctx.strokeStyle = '#0c0910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#120d08';
    ctx.font = `900 9.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(`LV.${player.level || 1}`, avatarX, badgeY + 11.5);

    // ── Boss Health Bar (Centered at Top) ──
    const activeBoss = enemies.find(e => !e.dead && e.isBoss);
    if (activeBoss) {
        const barW = 400;
        const barH = 14;
        const barX = (BASE_W - barW) / 2;
        const barY = 24;

        drawOrnatePanel(barX - 18, barY - 16, barW + 36, 44, 6, {
            topColor: 'rgba(26, 12, 18, 0.96)',
            bottomColor: 'rgba(10, 6, 12, 0.98)',
            borderColor: activeBoss.color,
            innerBorderColor: 'rgba(212, 175, 55, 0.28)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 8
        });

        // Boss Title
        ctx.font = `800 12px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        const titleText = `👑 ${activeBoss.name.toUpperCase()}  •  ${(activeBoss.title || 'BOSS').toUpperCase()}`;
        drawEngravedText(titleText, BASE_W / 2, barY - 2, DF_PALETTE.parchment, '#08050a', 3);

        // HP Background
        ctx.fillStyle = '#120a0e';
        ctx.beginPath();
        ctx.roundRect(barX, barY + 4, barW, barH, 4);
        ctx.fill();

        // HP Fill
        const bossHpPct = clamp(activeBoss.hp / activeBoss.maxHp, 0, 1);
        if (bossHpPct > 0) {
            const bossGrad = ctx.createLinearGradient(barX, barY + 4, barX, barY + 4 + barH);
            bossGrad.addColorStop(0, activeBoss.color);
            bossGrad.addColorStop(1, '#4a0810');
            ctx.fillStyle = bossGrad;
            ctx.beginPath();
            ctx.roundRect(barX + 1, barY + 5, Math.max(0, (barW - 2) * bossHpPct), barH - 2, 3);
            ctx.fill();
        }

        // Subtle gothic segment ticks (quarters)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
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

        // HP Text
        ctx.font = `800 9.5px ${DF_FONT_UI}`;
        const hpStr = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp} HP`;
        drawEngravedText(hpStr, BASE_W / 2, barY + 14.5, '#ffffff', '#09060a', 2.8);

        if (activeBoss.hp < activeBoss.maxHp * 0.35) {
            const pulse = 0.72 + 0.28 * Math.sin(Date.now() * 0.012);
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = `900 11px ${DF_FONT_TITLE}`;
            ctx.textAlign = 'left';
            drawEngravedText('🔥 ENRAGED', barX + barW + 24, barY + 12, '#ff4d4d', '#09060a', 3);
            ctx.restore();
        }
    }

    // ── 2. Top-Right: Tactical Scrying Radar (Minimap) ──
    const mmW = 148, mmH = 106;
    const mmX = BASE_W - mmW - 20;
    const mmY = 16;

    drawOrnatePanel(mmX - 2, mmY - 2, mmW + 4, mmH + 4, 6, {
        topColor: 'rgba(18, 15, 25, 0.96)',
        bottomColor: 'rgba(10, 8, 14, 0.98)',
        borderColor: DF_PALETTE.goldDim,
        innerBorderColor: 'rgba(212, 175, 55, 0.22)',
        cornerColor: DF_PALETTE.gold,
        cornerSize: 7
    });

    // Clip to minimap interior
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mmX + 1, mmY + 1, mmW - 2, mmH - 2, 4);
    ctx.clip();

    if (miniMapCanvas) {
        ctx.drawImage(miniMapCanvas, mmX, mmY, mmW, mmH);
    }

    // Subtle dark sepia/obsidian tint & arcane grid lines on radar
    ctx.fillStyle = 'rgba(12, 8, 18, 0.22)';
    ctx.fillRect(mmX, mmY, mmW, mmH);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mmX + mmW / 2, mmY);
    ctx.lineTo(mmX + mmW / 2, mmY + mmH);
    ctx.moveTo(mmX, mmY + mmH / 2);
    ctx.lineTo(mmX + mmW, mmY + mmH / 2);
    ctx.stroke();

    // Camera Viewport Box
    const camVX = mmX + (camera.x / WORLD_W) * mmW;
    const camVY = mmY + (camera.y / WORLD_H) * mmH;
    const camVW = (BASE_W / WORLD_W) * mmW;
    const camVH = (BASE_H / WORLD_H) * mmH;
    ctx.strokeStyle = 'rgba(237, 226, 204, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(camVX, camVY, camVW, camVH);

    // Enemies on Minimap
    for (const e of enemies) {
        if (e.dead) continue;
        const ex = mmX + (e.x / WORLD_W) * mmW;
        const ey = mmY + (e.y / WORLD_H) * mmH;
        const dotR = e.isBoss ? 5.5 : e.type === 'golem' ? 3.5 : 2.5;
        const dotColor = e.isBoss ? DF_PALETTE.goldBright : e.type === 'wraith' ? '#a78bfa' : e.type === 'golem' ? '#f59e0b' : '#ef4444';

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(ex, ey, dotR, 0, Math.PI * 2);
        ctx.fill();
    }

    // Elemental Scrolls on Minimap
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

    // XP Gems on Minimap
    if (typeof xpGems !== 'undefined') {
        ctx.fillStyle = '#34d399';
        for (const g of xpGems) {
            const gx = mmX + (g.x / WORLD_W) * mmW;
            const gy = mmY + (g.y / WORLD_H) * mmH;
            ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
    }

    // Player Sigil on Minimap
    const px = mmX + (player.x / WORLD_W) * mmW;
    const py = mmY + (player.y / WORLD_H) * mmH;

    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c0a12';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.strokeStyle = DF_PALETTE.goldBright;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(player.angle) * 6.5, py + Math.sin(player.angle) * 6.5);
    ctx.stroke();

    ctx.restore(); // end clip

    // Engraved RADAR nameplate
    ctx.save();
    ctx.fillStyle = 'rgba(12, 10, 18, 0.85)';
    ctx.strokeStyle = DF_PALETTE.goldDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mmX + 4, mmY + 4, 48, 13, 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = DF_PALETTE.gold;
    ctx.font = `800 8px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('RADAR', mmX + 28, mmY + 13.5);
    ctx.restore();

    // ── Wave, Kills, and Remaining Enemy Counters ──
    const textRightX = mmX - 18;
    ctx.textAlign = 'right';
    ctx.font = `900 20px ${DF_FONT_TITLE}`;
    drawEngravedText(`WAVE ${String(wave.number).padStart(2, '0')}`, textRightX, 37, DF_PALETTE.goldBright, '#07050a', 3.5);

    ctx.font = `700 12.5px ${DF_FONT_UI}`;
    drawEngravedText(`KILLS: ${wave.kills}`, textRightX, 57, DF_PALETTE.parchment, '#07050a', 3);

    const aliveCount = enemies.filter(e => !e.dead).length;
    const enemyColor = aliveCount > 0 ? '#f87171' : '#34d399';
    ctx.font = `700 12px ${DF_FONT_UI}`;
    drawEngravedText(`MUSUH: ${aliveCount}`, textRightX, 75, enemyColor, '#07050a', 3);

    // ── Off-screen Enemy Pointers ──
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
        ctx.fillStyle = e.isBoss ? DF_PALETTE.goldBright : '#dc2626';
        ctx.strokeStyle = '#09070c';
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

    // ── Off-screen Scroll Pointers ──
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
            drawEngravedText(label, arrowX, arrowY + 17, DF_PALETTE.goldBright, '#07050a', 3.2);
            ctx.restore();
        }
    }

    // ── 3. Bottom-Center: Elemental Grimoire Hotbar & Spell Queue ──
    // (Preserves exact coordinates used by js/config.js mouse hitboxes)
    const btnSize = 48, btnGap = 8;
    const totalEl = 4;
    const totalQueueSlots = 3;

    const elBarW = totalEl * (btnSize + btnGap) - btnGap;
    const qBarW = totalQueueSlots * (btnSize + btnGap) - btnGap;
    const barTotalW = elBarW + 20 + qBarW;

    const startBarX = (BASE_W - barTotalW) / 2;
    const barY = BASE_H - btnSize - 32;
    const queueStartX = startBarX + elBarW + 26;

    // Arcane bridge rune connector between Elements & Queue trays
    ctx.save();
    ctx.strokeStyle = DF_PALETTE.goldDim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startBarX + elBarW + 10, barY + btnSize / 2);
    ctx.lineTo(queueStartX - 10, barY + btnSize / 2);
    ctx.stroke();
    ctx.restore();

    // Grimoire Trays
    drawOrnatePanel(startBarX - 12, barY - 10, elBarW + 24, btnSize + 20, 8, {
        borderColor: DF_PALETTE.goldDim,
        cornerSize: 7
    });
    drawOrnatePanel(startBarX + elBarW + 14, barY - 10, qBarW + 24, btnSize + 20, 8, {
        borderColor: DF_PALETTE.goldDim,
        cornerSize: 7
    });

    // ── Element Slots [1], [2], [3], [4] ──
    const elementKeys = ['1', '2', '3', '4'];
    for (let i = 0; i < 4; i++) {
        const k = elementKeys[i];
        const el = ELEMENTS[k];
        const bx = startBarX + i * (btnSize + btnGap);
        const by = barY;
        const unlocked = isElementUnlocked(k);

        if (unlocked) {
            // Obsidian rune stone with radial elemental aura
            const slotGrad = ctx.createRadialGradient(
                bx + btnSize / 2, by + btnSize / 2, 4,
                bx + btnSize / 2, by + btnSize / 2, btnSize * 0.72
            );
            slotGrad.addColorStop(0, el.color + '40');
            slotGrad.addColorStop(1, 'rgba(13, 10, 19, 0.96)');

            ctx.fillStyle = slotGrad;
            ctx.strokeStyle = el.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(bx, by, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            // Inner antique gold rim
            ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bx + 3, by + 3, btnSize - 6, btnSize - 6, 4);
            ctx.stroke();

            // Unlock flash pulse
            if (elementUnlockFlash[k] > 0) {
                const flashAlpha = clamp(elementUnlockFlash[k] / 2.5, 0, 1);
                ctx.save();
                ctx.strokeStyle = DF_PALETTE.goldBright;
                ctx.lineWidth = 3.5;
                ctx.globalAlpha = flashAlpha;
                ctx.strokeRect(bx - 2, by - 2, btnSize + 4, btnSize + 4);
                ctx.restore();
            }

            // Elemental glyph icon
            drawElementIcon(bx + btnSize / 2, by + btnSize / 2, 13, el);

            // Keycap sigil pill on top
            ctx.fillStyle = '#14101d';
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
            // Locked iron-sealed rune tile
            ctx.fillStyle = 'rgba(12, 10, 17, 0.94)';
            ctx.strokeStyle = '#332b3e';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(bx, by, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            // Faint iron chain diagonal seal
            ctx.strokeStyle = 'rgba(90, 78, 106, 0.25)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(bx + 5, by + 5);
            ctx.lineTo(bx + btnSize - 5, by + btnSize - 5);
            ctx.moveTo(bx + btnSize - 5, by + 5);
            ctx.lineTo(bx + 5, by + btnSize - 5);
            ctx.stroke();

            drawElementIcon(bx + btnSize / 2, by + btnSize / 2 - 2, 12, el, 0.14, '#5a4e6a');

            // Iron Padlock
            const lockCX = bx + btnSize / 2;
            const lockCY = by + btnSize / 2 + 1;

            ctx.strokeStyle = '#9e9181';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(lockCX, lockCY - 4, 6, Math.PI, 0);
            ctx.stroke();

            ctx.fillStyle = '#5c524a';
            ctx.strokeStyle = '#0c0910';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(lockCX - 7.5, lockCY - 4, 15, 13, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#0c0910';
            ctx.beginPath();
            ctx.arc(lockCX, lockCY + 1.5, 1.8, 0, Math.PI * 2);
            ctx.fill();

            // Dimmed keycap pill
            ctx.fillStyle = '#0e0b14';
            ctx.strokeStyle = '#2d2638';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(bx + btnSize / 2 - 11, by - 16, 22, 15, 3);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#5a5066';
            ctx.font = `700 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(el.key, bx + btnSize / 2, by - 5);

            // Unlock Wave Seal Label
            const reqWave = k === '2' ? 5 : k === '3' ? 10 : 15;
            ctx.fillStyle = '#e05353';
            ctx.font = `800 8.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`W-${reqWave}`, bx + btnSize / 2, by + btnSize + 12);
        }
    }

    // ── Queue Slots (Crafted Elemental Runes) ──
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
            qGrad.addColorStop(0, isRecipeOnCd ? 'rgba(185, 28, 28, 0.42)' : el.color + '44');
            qGrad.addColorStop(1, 'rgba(12, 9, 18, 0.96)');

            ctx.fillStyle = qGrad;
            ctx.strokeStyle = isRecipeOnCd ? '#ef4444' : el.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(qx, qy, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            ctx.strokeStyle = isRecipeOnCd ? 'rgba(239, 68, 68, 0.35)' : 'rgba(212, 175, 55, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(qx + 3, qy + 3, btnSize - 6, btnSize - 6, 4);
            ctx.stroke();

            // Draw elemental rune icon + small key index
            drawElementIcon(qx + btnSize / 2, qy + btnSize / 2 - 2, 11, el, isRecipeOnCd ? 0.55 : 0.95);

            ctx.font = `800 9.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            drawEngravedText(el.key, qx + btnSize / 2, qy + btnSize - 5, isRecipeOnCd ? '#fca5a5' : DF_PALETTE.parchment, '#09070c', 2.4);
        } else {
            // Empty arcane rune socket
            ctx.fillStyle = 'rgba(10, 8, 15, 0.85)';
            ctx.strokeStyle = '#2d2638';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(qx, qy, btnSize, btnSize, 6);
            ctx.fill(); ctx.stroke();

            // Subtle engraved rune ring inside socket
            ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(qx + btnSize / 2, qy + btnSize / 2, 11, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // ── Active Spell Preview Tooltip & Cooldown Indicator ──
    if (spell) {
        const tipW = 450, tipH = 29;
        const tipX = (BASE_W - tipW) / 2;
        const tipY = barY - 45;

        if (currentCd > 0) {
            drawOrnatePanel(tipX, tipY, tipW, tipH, 6, {
                topColor: 'rgba(36, 12, 18, 0.96)',
                bottomColor: 'rgba(16, 7, 11, 0.98)',
                borderColor: '#dc2626',
                innerBorderColor: 'rgba(239, 68, 68, 0.2)',
                cornerColor: '#f87171',
                cornerSize: 5,
                shadow: false
            });

            const cdPct = clamp(currentCd / maxCd, 0, 1);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(tipX + 6, tipY + tipH - 4.5, tipW - 12, 2.5);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(tipX + 6, tipY + tipH - 4.5, (tipW - 12) * cdPct, 2.5);

            ctx.fillStyle = '#fca5a5';
            ctx.font = `800 11px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`⏳ [COOLDOWN ${currentCd.toFixed(1)}s]  ${spell.name}  —  Rotasi ke mantra lain!`, BASE_W / 2, tipY + 17);
        } else {
            drawOrnatePanel(tipX, tipY, tipW, tipH, 6, {
                topColor: 'rgba(16, 26, 22, 0.96)',
                bottomColor: 'rgba(9, 14, 13, 0.98)',
                borderColor: '#10b981',
                innerBorderColor: 'rgba(212, 175, 55, 0.22)',
                cornerColor: DF_PALETTE.goldBright,
                cornerSize: 5,
                shadow: false
            });

            ctx.fillStyle = '#6ee7b7';
            ctx.font = `800 11px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`✦ [SIAP] ${spell.name}  —  ${spell.desc}`, BASE_W / 2, tipY + 18);
        }
    }

    // ── Active Recipe Cooldown Rotation Tracker Badges ──
    drawSpellCooldownHUD(barY, !!spell);

    // ── Controls Hint Text (Bottom-most) ──
    ctx.font = `600 10.5px ${DF_FONT_UI}`;
    ctx.textAlign = 'center';
    drawEngravedText(
        'WASD: Gerak  •  1-4: Racik Elemen  •  Klik Kiri: Tembak  •  Klik Kanan: Area  •  Backspace: Hapus',
        BASE_W / 2, BASE_H - 9, 'rgba(237, 226, 204, 0.72)', '#07050a', 2.5
    );

    // ── Screen Banners ──

    // 1. Boss Alert Banner
    if (wave.bossAlertTimer > 0) {
        drawOrnatePanel(BASE_W / 2 - 210, 74, 420, 48, 8, {
            topColor: 'rgba(42, 11, 16, 0.96)',
            bottomColor: 'rgba(16, 6, 10, 0.98)',
            borderColor: '#ef4444',
            innerBorderColor: 'rgba(212, 175, 55, 0.25)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 9
        });

        ctx.font = `900 15px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`☠ PERINGATAN: BOSS BANGKIT! (WAVE ${wave.number}) ☠`, BASE_W / 2, 96, '#fca5a5', '#090406', 3);

        ctx.font = `600 12px ${DF_FONT_BODY}`;
        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.fillText('Tumbangkan Penguasa Kegelapan untuk Merebut Gulungan Elemen!', BASE_W / 2, 114);
    }

    // 2. Element Unlock Celebration Banner
    if (activeUnlockBanner && activeUnlockBanner.timer > 0) {
        const b = activeUnlockBanner;
        drawOrnatePanel(BASE_W / 2 - 215, 74, 430, 52, 8, {
            topColor: 'rgba(22, 18, 32, 0.97)',
            bottomColor: 'rgba(10, 8, 16, 0.98)',
            borderColor: b.color,
            innerBorderColor: 'rgba(212, 175, 55, 0.35)',
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 9
        });

        ctx.font = `900 16px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`✦ SEGEL ELEMEN [${b.name.toUpperCase()}] TERBUKA! ✦`, BASE_W / 2, 97, b.color, '#07050a', 3);

        ctx.font = `600 12.5px ${DF_FONT_BODY}`;
        ctx.fillStyle = DF_PALETTE.parchment;
        ctx.fillText(`Tekan tombol [${b.key}] untuk meracik mantra terlarang baru!`, BASE_W / 2, 116);
    }

    // 3. Waiting for Scroll Collection Banner
    if (wave.waitingForScroll) {
        const pulse = Math.sin(Date.now() * 0.008) * 3.5;
        drawOrnatePanel(BASE_W / 2 - 195, 78 + pulse, 390, 42, 7, {
            topColor: 'rgba(28, 22, 14, 0.96)',
            bottomColor: 'rgba(14, 10, 8, 0.98)',
            borderColor: DF_PALETTE.gold,
            cornerColor: DF_PALETTE.goldBright,
            cornerSize: 8
        });

        ctx.font = `800 13.5px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText('📜 Ambil Gulungan Elemen untuk Melanjutkan!', BASE_W / 2, 104 + pulse, DF_PALETTE.goldBright, '#07050a', 3);
    }

    // 4. Between Waves Banner
    if (!wave.active && wave.betweenWaveTimer > 0 && !wave.waitingForScroll) {
        drawOrnatePanel(BASE_W / 2 - 170, 78, 340, 40, 7, {
            topColor: 'rgba(16, 22, 20, 0.92)',
            bottomColor: 'rgba(9, 12, 12, 0.95)',
            borderColor: '#10b981',
            cornerColor: DF_PALETTE.gold,
            cornerSize: 7
        });

        ctx.font = `800 14px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(`Wave ${wave.number + 1} dimulai dalam ${Math.ceil(wave.betweenWaveTimer)}s...`, BASE_W / 2, 103, '#6ee7b7', '#07050a', 3);
    }

    ctx.restore();
}

// ─── Spell Cooldowns HUD Indicator (Recipe Rotation Tracker) ─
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
                    color: spell.color || '#10b981',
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
                topColor: 'rgba(14, 34, 24, 0.96)',
                bottomColor: 'rgba(8, 18, 14, 0.98)',
                borderColor: '#10b981',
                drawCorners: false,
                shadow: false
            });

            ctx.fillStyle = '#6ee7b7';
            ctx.font = `800 10.5px ${DF_FONT_UI}`;
            ctx.textAlign = 'center';
            ctx.fillText(`✦ ${item.name} SIAP`, bx + badgeW / 2, by + 16.5);
        } else {
            drawOrnatePanel(bx, by, badgeW, badgeH, 5, {
                topColor: 'rgba(20, 16, 28, 0.95)',
                bottomColor: 'rgba(10, 8, 15, 0.98)',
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

// ─── Screen Overlays (Start, Dead, Pause) ─────────────────────
function drawStartScreen() {
    const now = Date.now();
    ctx.save();

    // Abyssal radial dark fantasy backdrop
    const bgGrad = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2 - 20, 40,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.65
    );
    bgGrad.addColorStop(0, '#1c1020');
    bgGrad.addColorStop(0.55, '#0d0914');
    bgGrad.addColorStop(1, '#050408');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // Slowly rotating arcane summoning sigil behind title
    drawArcaneSigilCircle(BASE_W / 2, BASE_H / 2 - 20, 215, now * 0.00018, 'rgba(212, 175, 55, 0.11)');
    drawArcaneSigilCircle(BASE_W / 2, BASE_H / 2 - 20, 155, -now * 0.00025, 'rgba(192, 57, 43, 0.14)');

    // Main ornate grimoire panel
    const panelW = 680, panelH = 390;
    const panelX = (BASE_W - panelW) / 2;
    const panelY = (BASE_H - panelH) / 2;

    drawOrnatePanel(panelX, panelY, panelW, panelH, 10, {
        topColor: 'rgba(20, 15, 28, 0.88)',
        bottomColor: 'rgba(9, 7, 14, 0.94)',
        borderColor: DF_PALETTE.goldDim,
        innerBorderColor: 'rgba(212, 175, 55, 0.25)',
        borderWidth: 2.5,
        cornerSize: 16,
        cornerColor: DF_PALETTE.goldBright
    });

    // Embossed Title: PASSURA
    ctx.textAlign = 'center';
    ctx.font = `900 56px ${DF_FONT_DISPLAY}`;
    const titleGrad = ctx.createLinearGradient(0, BASE_H / 2 - 140, 0, BASE_H / 2 - 75);
    titleGrad.addColorStop(0, '#f7e19c');
    titleGrad.addColorStop(0.45, '#d4af37');
    titleGrad.addColorStop(1, '#a93226');

    ctx.save();
    ctx.shadowColor = 'rgba(185, 28, 28, 0.55)';
    ctx.shadowBlur = 18;
    drawEngravedText('PASSURA', BASE_W / 2, BASE_H / 2 - 86, titleGrad, '#070408', 5);
    ctx.restore();

    // Subtitle
    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('ELEMENTAL ARENA', BASE_W / 2, BASE_H / 2 - 56, DF_PALETTE.parchment, '#070408', 3);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 - 36, 190, DF_PALETTE.goldDim);

    // Controls Tablet
    drawOrnatePanel(BASE_W / 2 - 285, BASE_H / 2 - 20, 570, 34, 6, {
        topColor: 'rgba(28, 22, 38, 0.85)',
        bottomColor: 'rgba(14, 11, 20, 0.9)',
        borderColor: '#3f3450',
        drawCorners: false,
        shadow: false
    });

    ctx.fillStyle = DF_PALETTE.parchment;
    ctx.font = `700 12px ${DF_FONT_UI}`;
    ctx.fillText('WASD: Gerak   •   1-4: Pilih Elemen   •   Klik Kiri: Tembak   •   Klik Kanan: Area', BASE_W / 2, BASE_H / 2 + 1);

    // Lore & Spell Alchemy Note
    ctx.fillStyle = DF_PALETTE.parchmentMuted;
    ctx.font = `600 15px ${DF_FONT_BODY}`;
    ctx.fillText('Gabungkan 1, 2, hingga 3 elemen terlarang untuk merapal 34 mantra mematikan.', BASE_W / 2, BASE_H / 2 + 38);

    // Progressive Unlock Seal Banner
    ctx.fillStyle = DF_PALETTE.goldBright;
    ctx.font = `700 12.5px ${DF_FONT_UI}`;
    ctx.fillText('✦ Kalahkan Boss di Wave 5, 10, 15 untuk Membuka Segel Air, Tanah, dan Petir ✦', BASE_W / 2, BASE_H / 2 + 68);

    // Pulsing Start CTA
    const ctaPulse = 0.72 + 0.28 * Math.sin(now * 0.005);
    ctx.save();
    ctx.globalAlpha = ctaPulse;
    drawOrnatePanel(BASE_W / 2 - 210, BASE_H / 2 + 92, 420, 42, 6, {
        topColor: 'rgba(54, 38, 16, 0.9)',
        bottomColor: 'rgba(26, 18, 9, 0.95)',
        borderColor: DF_PALETTE.gold,
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 8
    });

    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('TEKAN [SPACE] UNTUK MEMULAI', BASE_W / 2, BASE_H / 2 + 118, DF_PALETTE.goldBright, '#090604', 3);
    ctx.restore();

    ctx.restore();
}

function drawDeadScreen() {
    const now = Date.now();
    ctx.save();

    // Blood-moon abyssal overlay
    const deadBg = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, 30,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.65
    );
    deadBg.addColorStop(0, 'rgba(65, 12, 18, 0.78)');
    deadBg.addColorStop(1, 'rgba(5, 3, 7, 0.95)');
    ctx.fillStyle = deadBg;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawOrnatePanel(BASE_W / 2 - 230, BASE_H / 2 - 115, 460, 230, 10, {
        topColor: 'rgba(26, 12, 16, 0.95)',
        bottomColor: 'rgba(10, 6, 10, 0.98)',
        borderColor: '#991b1b',
        innerBorderColor: 'rgba(212, 175, 55, 0.22)',
        cornerColor: DF_PALETTE.gold,
        cornerSize: 14
    });

    ctx.textAlign = 'center';
    ctx.font = `900 54px ${DF_FONT_DISPLAY}`;
    const crimsonGrad = ctx.createLinearGradient(0, BASE_H / 2 - 80, 0, BASE_H / 2 - 20);
    crimsonGrad.addColorStop(0, '#fca5a5');
    crimsonGrad.addColorStop(0.45, '#dc2626');
    crimsonGrad.addColorStop(1, '#7f1d1d');
    drawEngravedText('GUGUR', BASE_W / 2, BASE_H / 2 - 36, crimsonGrad, '#080305', 5);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 - 14, 150, '#991b1b');

    ctx.font = `700 17px ${DF_FONT_TITLE}`;
    drawEngravedText(`Mencapai Wave ${wave.number}  •  Kills: ${wave.kills}`, BASE_W / 2, BASE_H / 2 + 20, DF_PALETTE.parchment, '#070408', 3);

    const pulse = 0.72 + 0.28 * Math.sin(now * 0.005);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.font = `800 15px ${DF_FONT_TITLE}`;
    drawEngravedText('TEKAN [SPACE] UNTUK BANGKIT KEMBALI', BASE_W / 2, BASE_H / 2 + 72, DF_PALETTE.goldBright, '#070408', 3);
    ctx.restore();

    ctx.restore();
}

function drawPauseScreen() {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 5, 10, 0.78)';
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawOrnatePanel(BASE_W / 2 - 190, BASE_H / 2 - 75, 380, 150, 9, {
        topColor: 'rgba(24, 18, 32, 0.96)',
        bottomColor: 'rgba(10, 8, 16, 0.98)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(212, 175, 55, 0.24)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 12
    });

    ctx.textAlign = 'center';
    ctx.font = `900 38px ${DF_FONT_DISPLAY}`;
    drawEngravedText('PAUSED', BASE_W / 2, BASE_H / 2 - 12, DF_PALETTE.goldBright, '#07050a', 4);

    drawRuneDivider(BASE_W / 2, BASE_H / 2 + 6, 120, DF_PALETTE.goldDim);

    ctx.font = `600 15px ${DF_FONT_BODY}`;
    ctx.fillStyle = DF_PALETTE.parchmentMuted;
    ctx.fillText('Tekan ESC untuk Melanjutkan Pertarungan', BASE_W / 2, BASE_H / 2 + 36);

    ctx.restore();
}

// ─── 3-Card Roguelike Upgrade Screen (Dark Tarot Relics) ──────
function drawUpgradeScreen() {
    const now = Date.now();
    ctx.save();

    // 1. Dark Abyssal Vignette Backdrop
    const upgBg = ctx.createRadialGradient(
        BASE_W / 2, BASE_H / 2, 60,
        BASE_W / 2, BASE_H / 2, BASE_W * 0.7
    );
    upgBg.addColorStop(0, 'rgba(22, 14, 34, 0.84)');
    upgBg.addColorStop(1, 'rgba(4, 3, 8, 0.94)');
    ctx.fillStyle = upgBg;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    // 2. Level Up Relic Header Banner
    const headW = 370, headH = 48;
    const headX = (BASE_W - headW) / 2;
    const headY = 20;

    drawOrnatePanel(headX, headY, headW, headH, 8, {
        topColor: 'rgba(32, 24, 42, 0.96)',
        bottomColor: 'rgba(13, 10, 20, 0.98)',
        borderColor: DF_PALETTE.gold,
        innerBorderColor: 'rgba(212, 175, 55, 0.32)',
        cornerColor: DF_PALETTE.goldBright,
        cornerSize: 9
    });

    ctx.font = `900 19px ${DF_FONT_TITLE}`;
    ctx.textAlign = 'center';
    drawEngravedText(`✦ LEVEL UP  •  LV. ${player.level} ✦`, BASE_W / 2, headY + 30, DF_PALETTE.goldBright, '#07050a', 3);

    ctx.font = `600 13.5px ${DF_FONT_BODY}`;
    ctx.fillStyle = DF_PALETTE.parchmentMuted;
    ctx.fillText('Pilih satu relik takdir untuk memperkuat sihir dan ragamu', BASE_W / 2, headY + 64);

    if (pendingLevelUps > 1) {
        ctx.fillStyle = '#6ee7b7';
        ctx.font = `700 11px ${DF_FONT_UI}`;
        ctx.fillText(`(+${pendingLevelUps} Pilihan Takdir Tersisa)`, BASE_W / 2, headY + 80);
    }

    // 3. Draw The 3 Relic Tarot Cards (Preserves exact hitboxes from js/xp.js)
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

        // Rare Pulsing Celestial Aura
        if (c.isRare) {
            const pulse = 0.22 + 0.14 * Math.sin(now * 0.008);
            ctx.fillStyle = DF_PALETTE.gold;
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.roundRect(cardX - 6, drawY - 6, cardW + 12, cardH + 12, 14);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        // Hover glow aura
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

        // Card Body (Obsidian Velvet Relic Card)
        drawOrnatePanel(cardX, drawY, cardW, cardH, 10, {
            topColor: isHovered ? 'rgba(34, 26, 48, 0.98)' : 'rgba(21, 16, 30, 0.97)',
            bottomColor: 'rgba(9, 7, 14, 0.99)',
            borderColor: isHovered ? DF_PALETTE.goldBright : (c.isRare ? DF_PALETTE.gold : c.color),
            innerBorderColor: c.isRare ? 'rgba(245, 217, 126, 0.32)' : 'rgba(212, 175, 55, 0.2)',
            borderWidth: isHovered ? 3 : 2.2,
            cornerSize: 10,
            cornerColor: isHovered ? '#ffffff' : (c.isRare ? DF_PALETTE.goldBright : DF_PALETTE.gold)
        });

        // Category / Rarity Ribbon at Top
        const pillW = c.isRare ? 124 : 96;
        const pillH = 20;
        const pillX = cardX + (cardW - pillW) / 2;
        const pillY = drawY + 13;

        ctx.fillStyle = c.isRare ? DF_PALETTE.gold : 'rgba(12, 9, 18, 0.9)';
        ctx.strokeStyle = c.isRare ? DF_PALETTE.goldBright : c.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 4);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 9.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? '#161006' : c.color;
        ctx.textAlign = 'center';
        ctx.fillText(c.isRare ? '✦ LANGKA • RARE ✦' : `${c.category}`, cardX + cardW / 2, pillY + 13.5);

        // Current level counter at top-right
        const curLvl = player.upgradeLevels?.[c.id] || 0;
        ctx.font = `700 9.5px ${DF_FONT_UI}`;
        ctx.fillStyle = DF_PALETTE.parchmentMuted;
        ctx.textAlign = 'right';
        ctx.fillText(`LV.${curLvl + 1}`, cardX + cardW - 14, drawY + 26);

        // Arcane sigil halo behind Vector Icon
        drawArcaneSigilCircle(cardX + cardW / 2, drawY + 76, 37, (now * 0.0004) + i, c.isRare ? 'rgba(245, 217, 126, 0.26)' : c.color + '44');
        drawUpgradeCardIcon(cardX + cardW / 2, drawY + 76, c.id, c.color, c.isRare);

        // Title
        ctx.font = `900 15.5px ${DF_FONT_TITLE}`;
        ctx.textAlign = 'center';
        drawEngravedText(c.name, cardX + cardW / 2, drawY + 135, DF_PALETTE.parchment, '#07050a', 3);

        // Subtitle
        ctx.font = `700 10.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? DF_PALETTE.goldBright : c.color;
        ctx.fillText(c.sub, cardX + cardW / 2, drawY + 153);

        // Ornate Rune Divider
        drawRuneDivider(cardX + cardW / 2, drawY + 165, cardW / 2 - 20, c.isRare ? DF_PALETTE.gold : DF_PALETTE.goldDim);

        // Multi-line Description
        ctx.font = `600 13px ${DF_FONT_BODY}`;
        ctx.fillStyle = '#d6cab4';
        wrapText(ctx, c.desc, cardX + cardW / 2, drawY + 183, cardW - 30, 16);

        // Etched Stat Change Preview Tablet
        const statBoxY = drawY + 224;
        ctx.fillStyle = 'rgba(8, 6, 12, 0.85)';
        ctx.strokeStyle = c.isRare ? 'rgba(212, 175, 55, 0.45)' : c.color + '55';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(cardX + 14, statBoxY, cardW - 28, 28, 5);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 10.5px ${DF_FONT_UI}`;
        ctx.fillStyle = c.isRare ? DF_PALETTE.goldBright : '#6ee7b7';
        ctx.textAlign = 'center';
        ctx.fillText(c.statPreview(), cardX + cardW / 2, statBoxY + 18);

        // Ornate Action Button at Bottom
        const btnY = drawY + 264;
        const btnW = cardW - 28;
        const btnH = 38;
        const btnX = cardX + 14;

        if (isHovered) {
            const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
            btnGrad.addColorStop(0, c.isRare ? '#f5d97e' : c.color);
            btnGrad.addColorStop(1, c.isRare ? '#b8860b' : c.color);
            ctx.fillStyle = btnGrad;
        } else {
            ctx.fillStyle = 'rgba(28, 22, 38, 0.9)';
        }
        ctx.strokeStyle = isHovered ? DF_PALETTE.goldBright : (c.isRare ? DF_PALETTE.gold : c.color);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(btnX, btnY, btnW, btnH, 6);
        ctx.fill(); ctx.stroke();

        ctx.font = `800 11px ${DF_FONT_TITLE}`;
        ctx.fillStyle = isHovered ? '#100b06' : DF_PALETTE.parchment;
        ctx.textAlign = 'center';
        ctx.fillText(isHovered ? '✦ PILIH RELIK INI ✦' : 'KLIK UNTUK MEMILIH', cardX + cardW / 2, btnY + 23.5);

        ctx.restore();
    }

    ctx.restore();
}

// ─── Custom Vector Icon Renderer for Cards ───────────────────
function drawUpgradeCardIcon(cx, cy, type, color, isRare) {
    ctx.save();
    ctx.translate(cx, cy);

    const iconBg = ctx.createRadialGradient(0, 0, 4, 0, 0, 29);
    iconBg.addColorStop(0, color + '38');
    iconBg.addColorStop(1, 'rgba(12, 9, 18, 0.92)');

    ctx.fillStyle = iconBg;
    ctx.strokeStyle = isRare ? DF_PALETTE.goldBright : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = '#0c0910';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'strength') {
        // Crossed greatswords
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
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else if (type === 'speed') {
        // Winged boot & arcane wind streaks
        ctx.save();
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-18, -10); ctx.lineTo(-4, -10);
        ctx.moveTo(-22, 0); ctx.lineTo(-2, 0);
        ctx.moveTo(-16, 10); ctx.lineTo(-6, 10);
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#0c0910';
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
        // Blood crystal heart with golden cross
        ctx.save();
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#0c0910';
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
        // Arcane Mana Potion Flask
        ctx.save();
        ctx.fillStyle = '#2563eb';
        ctx.strokeStyle = '#0c0910';
        ctx.lineWidth = 2.2;

        ctx.beginPath();
        ctx.arc(0, 5, 15, Math.PI * 0.25, Math.PI * 0.75, true);
        ctx.lineTo(4, -8);
        ctx.lineTo(-4, -8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#60a5fa';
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
        // Arcane Relic Magnet
        ctx.save();
        ctx.lineWidth = 7;
        ctx.lineCap = 'butt';

        ctx.strokeStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0, 0, 14, Math.PI * 0.75, Math.PI * 1.5);
        ctx.stroke();

        ctx.strokeStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(0, 0, 14, Math.PI * 1.5, Math.PI * 2.25);
        ctx.stroke();

        ctx.fillStyle = DF_PALETTE.goldBright;
        ctx.strokeStyle = '#0c0910';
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

        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#0c0910';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(4, 9);
        ctx.lineTo(0, 14);
        ctx.lineTo(-4, 9);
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
