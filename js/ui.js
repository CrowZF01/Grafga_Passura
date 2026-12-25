// ============================================================
//  PASSURA 3D — js/ui.js
//  HUD, kartu, menu, buku racikan, minimap & teks melayang
// ============================================================

const UI = (() => {
    const $ = s => document.querySelector(s);
    const el = {}, cache = {};
    let octx, mctx, mapBase, dpr = 1, bannerT = 0, toastT = 0, cardsAt = 0, banishMode = false, last = 0;
    const V = () => UI._v || (UI._v = new THREE.Vector3());

    // Tulis ke DOM hanya bila isinya berubah
    const set = (node, key, val) => { if (cache[key] !== val) { cache[key] = val; node.innerHTML = val; } };
    const scaleX = (node, v) => { const k = Math.round(clamp(v, 0, 1) * 500) / 500; if (node._k !== k) { node._k = k; node.style.transform = `scaleX(${k})`; } };

    function init() {
        for (const id of ['hud', 'overlay', 'minimap', 'hurt', 'level', 'gold', 'banner', 'toast', 'prompt', 'menu', 'cards', 'pause', 'end', 'book', 'elements', 'queue', 'cds', 'bossbar']) el[id] = document.getElementById(id);
        el.xp = $('#xpbar i'); el.hp = $('.hp .meter i'); el.hpLag = $('.hp .meter u'); el.sh = $('.hp .meter s'); el.hpT = $('.hp span'); el.mp = $('.mp .meter i'); el.mpT = $('.mp span');
        el.waveT = $('#wave-title'); el.waveS = $('#wave-sub'); el.track = $('#track'); el.spell = $('#spell-name'); el.uk = $('#ukiran-row'); el.rl = $('#relic-row'); el.dash = $('#mv-dash'); el.skill = $('#mv-skill'); el.jump = $('#mv-jump');
        el.bossN = $('#bossbar strong'); el.bossI = $('#bossbar i'); el.bossU = $('#bossbar u');
        octx = el.overlay.getContext('2d'); mctx = el.minimap.getContext('2d');
        $('#btn-play').onclick = () => { SoundSystem.unlock(); SoundSystem.playUiClick(); startGame(); };
        $('#btn-resume').onclick = resumeGame;
        $('#btn-quit').onclick = endRun;
        $('#btn-book').onclick = $('#btn-book2').onclick = openBook;
        $('#btn-opts').onclick = () => { const s = $('.menu-side'); s.hidden = !s.hidden; };
        $('#btn-book-close').onclick = () => { el.book.hidden = true; };
        buildOptions(); showRecord(); showHeroes();
    }

    function resize() {
        if (!octx) return;
        dpr = Math.min(1.5, window.devicePixelRatio || 1);
        el.overlay.width = innerWidth * dpr; el.overlay.height = innerHeight * dpr;
    }

    // ── Pengaturan ──
    function buildOptions() {
        document.querySelectorAll('[data-opts]').forEach(box => {
            box.innerHTML = `<label>Graphics<select data-k="quality"><option value="auto">Auto</option><option value="tinggi">High</option><option value="sedang">Medium</option><option value="rendah">Low</option></select></label>
                <label>Mouse sensitivity<input data-k="sens" type="range" min="0.3" max="2.5" step="0.05"></label>
                <label class="cek"><input data-k="shake" type="checkbox"> Screen shake</label><label class="cek"><input data-k="sound" type="checkbox"> Sound (M)</label>`;
            box.oninput = e => {
                const k = e.target.dataset.k;
                if (k === 'sound') { if (SoundSystem.isMuted() === e.target.checked) SoundSystem.toggleMute(); }
                else { settings[k] = k === 'sens' ? +e.target.value : k === 'shake' ? e.target.checked : e.target.value; saveSettings(); }
                if (k === 'quality') { GFX.dyn = 1; GFX.autoLevel = 2; applyQuality(); }
                syncSettings();
            };
        });
        syncSettings();
    }
    function syncSettings() {
        document.querySelectorAll('[data-k]').forEach(i => {
            const k = i.dataset.k;
            if (i.type === 'checkbox') i.checked = k === 'sound' ? !SoundSystem.isMuted() : settings[k]; else i.value = settings[k];
        });
    }
    function showRecord() {
        const r = record[settings.diff];
        $('#record').textContent = r ? `Best on ${DIFF().name}: ${mmss(r.detik)}, ${r.gugur} kills${r.menang ? `, ${r.menang} ${r.menang > 1 ? 'wins' : 'win'}` : ''}` : '';
        const box = $('#diffs');
        box.innerHTML = Object.entries(DIFFS).map(([k, d]) => `<button role="radio" aria-checked="${k === settings.diff}" data-d="${k}">${d.name}</button>`).join('') + `<p>${DIFF().desc}</p>`;
        box.onclick = e => { const d = e.target.dataset.d; if (d) { settings.diff = d; saveSettings(); SoundSystem.playUiClick(); showRecord(); } };
    }

    // ── Pilihan penyihir ──
    let lihat = null; // Penyihir terkunci yang sedang dilihat syaratnya
    function showHeroes() {
        const cur = HERO(), h = HEROES[lihat] || cur, box = $('#heroes'), w = Object.keys(progress.menang[h.id] || {}).map(d => DIFFS[d].name);
        box.innerHTML = Object.values(HEROES).map(q => `<button role="radio" aria-checked="${q === cur}" class="${heroOpen(q.id) ? '' : 'kunci'}${q.id === lihat ? ' lihat' : ''}" data-h="${q.id}" style="--c:${ELEMENTS[q.el].color}">${elemSvg(q.el)}${q.name}</button>`).join('')
            + (heroOpen(h.id) ? `<p><b>${h.hp} HP.</b> ${h.note} Starts with ${ELEMENTS[h.el].name}.${w.length ? ` <i>Won on ${w.join(', ')}</i>` : ''}<br><kbd>F</kbd> <b>${h.skill}:</b> ${h.desc}</p>` : `<p>Defeat the ${ENEMY_TYPES[h.boss].name} to play as ${h.name}.<br><b>${h.skill}:</b> ${h.desc}</p>`);
        box.onclick = e => {
            const b = e.target.closest('[data-h]'); if (!b) return;
            SoundSystem.playUiClick();
            if (heroOpen(b.dataset.h)) { lihat = null; settings.hero = b.dataset.h; saveSettings(); buildHero(settings.hero); } else lihat = b.dataset.h;
            showHeroes();
        };
    }
    function heroGet(h) {
        const d = document.createElement('div'); d.className = 'pop'; d.style.setProperty('--c', ELEMENTS[h.el].color);
        d.innerHTML = `${elemSvg(h.el)}<div><b>${h.name} unlocked</b><p>Pick this wizard in the main menu.</p></div>`;
        $('#relic-pop').append(d); setTimeout(() => d.remove(), 7000);
    }

    // ── Pesan ──
    function banner(title, sub, color, sec = 3, big = false) {
        el.banner.children[0].textContent = title; el.banner.children[1].textContent = sub || '';
        el.banner.style.setProperty('--c', color); el.banner.className = 'on' + (big ? ' besar' : ''); bannerT = sec;
    }
    function toast(t) { el.toast.textContent = t; el.toast.className = 'on'; toastT = 1.6; }
    function hintQueue() { toast('Pick elements first with 1 to 4'); }
    function relicGet(id) {
        const r = RELIK[id], d = document.createElement('div');
        d.className = 'pop'; d.style.setProperty('--c', RARITY[r.r].color);
        d.innerHTML = `${relicSvg(id)}<div><b>${r.name}${relic(id) > 1 ? ` ×${relic(id)}` : ''}</b><p>${r.desc}</p></div>`;
        $('#relic-pop').append(d); setTimeout(() => d.remove(), 5500);
    }

    // Layar gelap saat berpindah peta
    function fade(to) {
        const f = $('#fade');
        if (to) { f.querySelector('b').textContent = to.name; f.style.setProperty('--c', to.color); }
        f.className = to ? 'on' : '';
    }

    // ── Kartu ──
    const roof = (c, name) => `<svg class="atap" viewBox="0 0 284 66" preserveAspectRatio="none"><path d="M0 2C44 40 96 46 142 46C188 46 240 40 284 2L268 66L16 66Z" fill="${INK.hitam}"/><path d="M6 12C48 46 98 51 142 51C186 51 236 46 278 12L267 62L17 62Z" fill="${c}"/><path d="M0 2C44 40 96 46 142 46C188 46 240 40 284 2" fill="none" stroke="${INK.kuning}" stroke-width="4"/></svg>`;
    function art(c) {
        if (c.type === 'sisipan') return `<div class="art">${cardSvg(c.icon)}<div class="mini">${c.recipe.split('').map(k => elemSvg(k)).join('')}</div></div>`;
        if (c.type === 'reaksi') return `<div class="art resep" style="--w:50px">${elemSvg(c.el[0])}<b class="plus">+</b>${elemSvg(c.el[1])}</div>`;
        if (c.type === 'sifat') return `<div class="art">${sifatSvg(c.icon)}</div>`;
        if (c.type === 'aturan' || c.type === 'gerak') return `<div class="art">${cardSvg(c.icon)}</div>`;
        if (c.type === 'evolusi') return `<div class="art">${motifSvg(c.motif)}<div class="mini">${c.recipe.split('').map(k => elemSvg(k)).join('')}</div></div>`;
        return `<div class="art">${motifSvg(c.motif)}</div>`;
    }
    function cardHtml(c, i) {
        const r = c.type === 'sifat' ? { color: ELEMENTS[c.el].color } : RARITY[c.r], w = c.warna ? WARNA[c.warna].color : '';
        const mid = c.type === 'pamali' ? `<p class="bagus">${c.good}</p><p class="buruk">${c.bad}</p>` : `<p class="desc">${c.desc}</p>`;
        const st = c.stat ? `<div class="stat">${c.stat}<b>${c.from ? `<em>${c.from} →</em> ` : ''}${c.to}</b></div>` : '';
        return `<button class="card ${c.r}" data-i="${i}" style="--i:${i};--r:${r.color};${w ? `--w:${c.warna === 'hitam' ? '#a5968a' : w}` : ''}">${roof(r.color)}<div class="badan"><span class="jenis" style="color:${r.color}">${c.kind}</span>${art(c)}<h3>${c.title}</h3>${mid}${st}</div><kbd class="tombol">${i + 1}</kbd></button>`;
    }
    function showCards() {
        cardsAt = performance.now(); banishMode = false;
        el.cards.hidden = false; el.cards.classList.remove('buang'); el.cards.classList.toggle('agung', cardState.agung);
        const lv = cardState.mode === 'level';
        el.cards.querySelector('h2').textContent = lv ? `Level ${cardState.forLevel}` : 'Shrine';
        el.cards.querySelector('header p').textContent = lv ? (pendingLevelUps > 1 ? `Pick a card. ${pendingLevelUps - 1} more after this.` : 'Pick a card.') : 'Pick a stat.';
        const list = $('#card-list');
        list.innerHTML = cardState.cards.map(cardHtml).join('');
        list.onclick = e => { const b = e.target.closest('.card'); if (b) pickCard(+b.dataset.i); };
        const act = $('#card-actions');
        act.innerHTML = lv ? `<button data-a="r" ${canReroll() ? '' : 'disabled'}><kbd>R</kbd> Reroll (${cardState.reroll || `${rerollPrice()} gold`})</button><button data-a="x" ${cardState.banish ? '' : 'disabled'}><kbd>X</kbd> Banish (${cardState.banish})</button><button data-a="f"><kbd>F</kbd> Skip for ${skipReward()} gold</button>` : '';
        $('#build-line').innerHTML = buildSummary();
        act.onclick = e => { const b = e.target.closest('button'); if (b) action(b.dataset.a); };
// Hanya tampilkan warna yang sudah dimiliki dan target berikutnya
        $('#sets').innerHTML = Object.entries(WARNA).filter(([k]) => setLevel(k)).map(([k, w]) => { const n = setLevel(k), t = SET_STEPS.findIndex(x => n < x); return `<span class="chip" style="--c:${w.color}"><b>${w.name} ${t < 0 ? n : `${n}/${SET_STEPS[t]}`}</b> ${t < 0 ? 'complete' : w.set[t]}</span>`; }).join('');
    }
    // Ringkasan kartu yang sudah dimiliki
    function buildSummary() {
        const p = player, chip = (a, b, c) => `<span class="chip" style="--c:${c}"><b>${a}</b>${b ? ` ${b}` : ''}</span>`, out = [];
        for (const k in p.sisip) out.push(chip(RECIPES[k].name, p.sisip[k].map(s => SISIPAN[s.id].name).join(' + '), ELEMENTS[k[0]].color));
        for (const k in p.sifat) out.push(chip(SIFAT[k].name, p.sifat[k] > 1 ? p.sifat[k] : '', ELEMENTS[SIFAT[k].el].color));
        for (const k in p.aturan) out.push(chip(ATURAN[k].name, '', RARITY.legenda.color));
        for (const k in p.reaksi) out.push(chip(REAKSI[k].name, p.reaksi[k] > 1 ? p.reaksi[k] : '', '#8fd3ff'));
        for (const k in p.gerak) out.push(chip(GERAK[k].name, p.gerak[k] > 1 ? p.gerak[k] : '', '#a9d87a'));
        return out.join('');
    }
    function action(a) {
        if (a === 'r') rerollCards();
        else if (a === 'f') skipCards();
        else if (a === 'x' && cardState.banish > 0) { banishMode = !banishMode; el.cards.classList.toggle('buang', banishMode); $('[data-a=x]').classList.toggle('aktif', banishMode); el.cards.querySelector('header p').textContent = banishMode ? 'Pick a card to remove from this run.' : 'Pick a card.'; }
    }
    function pickCard(i) {
        if (performance.now() - cardsAt < 380) return; // Cegah kartu terpilih karena masih menekan tombol racik
        banishMode ? banishCard(i) : chooseCard(i);
    }
    function cardKey(code) {
        const n = ELEMENT_KEYS[code];
        if (n) pickCard(+n - 1);
        else if (cardState.mode === 'level' && performance.now() - cardsAt > 380) { if (code === 'KeyR') action('r'); if (code === 'KeyX') action('x'); if (code === 'KeyF') action('f'); }
    }

    // ── Buku racikan & layar akhir ──
    function openBook() {
        const inRun = gameState !== 'start';
        $('#book-list').innerHTML = Object.keys(RECIPES).map(k => {
            const r = RECIPES[k], ok = !inRun || canCraft(k), ev = EVOLUSI[k], m = inRun && player.spellMods[k];
            return `<div class="resep-baris ${ok ? '' : 'redup'}"><div class="ic">${k.split('').map(c => elemSvg(c)).join('')}</div><div><b>${r.name}${m && m.lv ? ` Lv ${m.lv}` : ''}</b><p>${r.desc}.</p>${ev ? `<p class="evo">${m && m.evo ? 'Evolved: ' : ''}${ev.name}${m && m.evo ? '' : `: level ${EVO_SPELL_LV} + ${UKIRAN[ev.need].name}`}</p>` : ''}${inRun && (player.sisip[k] || []).length ? `<p class="sis">${player.sisip[k].map(q => SISIPAN[q.id].name + (q.carry ? ` (${RECIPES[q.carry].name})` : '')).join(', ')}</p>` : ''}</div></div>`;
        }).join('');
        el.book.hidden = false;
    }
    function buildList() {
        return `<div class="list">${Object.keys(player.ukiran).map(ukIcon).join('')}${Object.keys(player.relics).map(relIcon).join('') || ''}</div>`;
    }
    const ukIcon = id => `<div class="uk" title="${UKIRAN[id].name}" style="--c:${WARNA[UKIRAN[id].warna].color}">${motifSvg(id)}<b>${player.ukiran[id].lv}</b></div>`;
    const relIcon = id => `<div class="uk" title="${RELIK[id].name}">${relicSvg(id)}${player.relics[id] > 1 ? `<b style="--c:#f3e9d2">${player.relics[id]}</b>` : ''}</div>`;
    function showEnd(win) {
        const top = Object.entries(player.spellUse).sort((a, b) => b[1] - a[1])[0];
        const box = el.end.querySelector('.panel');
        box.innerHTML = `<h2>${win ? 'You win' : 'You died'}</h2><p>${win ? 'Keep going in endless mode, or stop here.' : top ? `Most used spell: ${RECIPES[top[0]].name}` : `Press ${HEROES[player.hero].el}, then left click to cast.`}</p>${newHeroes.length ? `<p class="baru">New wizard: ${newHeroes.map(h => h.name).join(', ')}</p>` : ''}
            <div class="stats"><div><b>${mmss(gameTime)}</b><span>${HEROES[player.hero].name}, ${DIFF().name}</span></div><div><b>${wave.totalKills}</b><span>Kills</span></div><div><b>${player.level}</b><span>Level</span></div><div><b>${player.chestsOpened}</b><span>Chests</span></div></div><div class="list">${buildSummary()}</div>${buildList()}
            <div class="menu-actions">${win ? '<button class="primary" data-e="endless">Endless mode</button>' : ''}<button class="${win ? '' : 'primary'}" data-e="again">Play again</button><button data-e="menu">Main menu</button></div>`;
        box.onclick = e => { const a = e.target.dataset.e; if (!a) return; SoundSystem.playUiClick(); el.end.hidden = true; if (a === 'endless') { lockPointer(); enterEndless(); } else if (a === 'again') startGame(); else toMenu(); };
        el.end.hidden = false;
    }

    // ── HUD tiap frame ──
    function screens() {
        el.hud.hidden = gameState === 'start'; el.menu.hidden = gameState !== 'start'; el.pause.hidden = gameState !== 'paused';
        if (gameState !== 'paused' && gameState !== 'start') el.book.hidden = true;
        if (gameState !== 'upgrade') el.cards.hidden = true;
        if (gameState === 'start') { showRecord(); showHeroes(); buildHero(HERO().id); }
        if (gameState !== 'dead' && gameState !== 'victory') el.end.hidden = true;
    }

    function draw(dt) {
        if (bannerT > 0 && (bannerT -= dt) <= 0) el.banner.className = el.banner.className.replace('on', '');
        if (toastT > 0 && (toastT -= dt) <= 0) el.toast.className = '';
        const ctx = octx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
        if (gameState === 'start') return;
        drawOverlay(ctx);

        const p = player;
        scaleX(el.xp, p.xp / p.nextXp); scaleX(el.hp, p.hp / p.maxHp); scaleX(el.hpLag, p.hp / p.maxHp); scaleX(el.mp, p.mana / p.maxMana); scaleX(el.sh, p.shieldMax ? p.shield / p.shieldMax : 0);
        el.hurt.style.opacity = Math.max(p.hurtFlash * 0.75, p.hp / p.maxHp < 0.28 ? 0.35 + Math.sin(GFX.t * 5) * 0.12 : 0).toFixed(2);
        last += dt; if (last < 0.05) return; last = 0;

        set(el.hpT, 'hp', `${Math.ceil(p.hp)} / ${p.maxHp}`); set(el.mpT, 'mp', `${Math.floor(p.mana)} / ${p.maxMana}`);
        set(el.level, 'lv', `Level ${p.level}`); set(el.gold, 'gold', `${p.gold} gold`);
        const slots = Object.keys(p.ukiran);
        set(el.uk, 'uk', slots.map(ukIcon).join('') );
        set(el.rl, 'rl', Object.keys(p.relics).map(relIcon).join(''));
        el.dash.className = p.dashCooldown > 0 ? 'off' : ''; el.jump.className = p.jumpsUsed >= p.maxJumps ? 'off' : '';

        set(el.skill, 'sk', `<kbd>F</kbd> ${HEROES[p.hero].skill}${p.skillCd > 0 ? ` ${Math.ceil(p.skillCd)}` : ''}`); el.skill.className = p.skillCd > 0 ? 'off' : 'siap';

        // Wave & bos
        const ev = nextEvent();
        set(el.waveT, 'wt', wave.endless ? `Endless ${mmss(wave.time - RUN_TIME)}` : mmss(Math.max(0, RUN_TIME - wave.time)));
        set(el.waveS, 'ws', wave.gate ? `${wave.gate.to.name} in ${mmss(wave.gate.t)}` : scrolls.length ? 'Grab the scroll!' : wave.calm ? '' : wave.rushT > 0 ? `${wave.rush.name}!` : enemies.some(e => e.isBoss && !e.dead) && !wave.endless ? 'Defeat the boss' : wave.won && !wave.endless ? '' : `${ev.kind === 'bos' ? 'Boss' : 'Rush'} in ${mmss(Math.max(0, ev.t - wave.time))}${wave.resist ? `<em style="color:${ELEMENTS[wave.resist].glow}">Enemies resist ${ELEMENTS[wave.resist].name}</em>` : ''}`);
        set(el.track, 'tr', wave.endless ? '' : SCHEDULE.map((e, i) => `<u class="${e.kind}${i < wave.next ? ' lewat' : ''}" style="left:${e.t / 6}%"></u>`).join('') + `<i style="width:${Math.min(100, Math.floor(wave.time / 6))}%"></i>`);
        const b = enemies.find(e => e.isBoss && !e.dead);
        el.bossbar.hidden = !b;
        if (b) { set(el.bossN, 'bn', b.name + (b.rage > 1 ? ', enraged' : '')); el.bossbar.style.setProperty('--bc', b.color); scaleX(el.bossI, b.hp / b.maxHp); scaleX(el.bossU, b.hp / b.maxHp); }

        // Racikan
        set(el.elements, 'els', Object.keys(ELEMENTS).map(k => `<div class="el ${isElementUnlocked(k) ? '' : 'lock'}" style="--c:${ELEMENTS[k].color}" data-lock="${p.buka[k] || ''}"><kbd>${k}</kbd>${elemSvg(k)}</div>`).join(''));
        set(el.queue, 'q', [0, 1, 2, 3].slice(0, p.maxQueue).map(i => p.queue[i] ? `<div class="slot isi" style="--c:${ELEMENTS[p.queue[i]].color}">${elemSvg(p.queue[i])}</div>` : `<div class="slot${i === 3 ? ' bumbu' : ''}"></div>`).join(''));
        const base = p.queue.slice(0, 3), key = getSpellKey(base), m = key && p.spellMods[key], cost = key ? spellCost(base) : 0, mahal = key && strainMult(key) > 1;
        const nm = key ? (m && m.evo ? EVOLUSI[key].name : RECIPES[key].name) : '';
        set(el.spell, 'sn', key ? `${nm}<small>${m && m.lv ? `Lv ${m.lv}, ` : ''}${p.mana < cost ? 'not enough mana' : mahal ? `<i>${cost} mana, repeated</i>` : `${cost} mana`}</small>` : p.lastRecipe ? `<small><kbd>R</kbd> repeat ${RECIPES[p.lastRecipe].name}</small>` : '');
        let cd = p.aturan.irama ? `<div class="cd irama">${'●'.repeat(p.irama.length)}${'○'.repeat(3 - p.irama.length)}</div>` : '';
        for (const [k, v] of spellCooldowns) { const mx = spellCooldownMax.get(k) || 1; if (mx > 0.8) cd += `<div class="cd" style="--p:${Math.round((1 - v / mx) * 20) * 5}%">${RECIPES[k].name} ${v.toFixed(1)}</div>`; }
        for (const [k] of recentReadySpells) if (!spellCooldowns.has(k)) cd += `<div class="cd siap">${RECIPES[k].name} ready</div>`;
        set(el.cds, 'cd', cd);

        // Petunjuk interaksi
        let pr = '';
        if (nearby) {
            if (nearby.type === 'gate') pr = `<kbd>E</kbd> Go to ${nearby.ref.to.name}`;
            else if (nearby.type === 'chest') { const c = nearby.ref.free ? 0 : chestPrice(); pr = `<kbd>E</kbd> ${c ? `Open chest, ${c} gold` : 'Open chest'}`; }
            else if (nearby.type === 'rakus') pr = '<kbd>E</kbd> Greed shrine: +12% enemies, +15% XP, +10 luck';
            else if (nearby.type === 'tantangan') pr = '<kbd>E</kbd> Challenge shrine: fight elites for a free chest';
            else pr = `Stay in the circle, ${Math.round(nearby.ref.charge * 100)}%`;
        }
        set(el.prompt, 'pr', pr);
        drawMinimap();
    }

    // ── Kanvas 2D: teks damage, bar HP elite, bidikan, penunjuk arah ──
    function project(x, y, z) {
        const v = V().set(x, y, z).project(cam);
        return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, front: v.z < 1, nx: v.x, ny: v.y };
    }
    function drawOverlay(ctx) {
        ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        for (const e of enemies) {
            if (e.dead || e.isBoss || e.hp >= e.maxHp) continue;
            const s = project(toX(e.x), e.h + e.tall + 0.35, toZ(e.y));
            if (!s.front || Math.abs(s.nx) > 1.1) continue;
            const d = Math.hypot(toX(e.x) - cam.position.x, toZ(e.y) - cam.position.z);
            if (d > 34) continue;
            const w = clamp((e.isElite ? 760 : 520) / d, 16, 74), h = clamp(90 / d, 3, 7);
            ctx.fillStyle = '#1d1410'; ctx.fillRect(s.x - w / 2 - 1.5, s.y - 1.5, w + 3, h + 3);
            ctx.fillStyle = e.isElite ? '#ffc83d' : '#e5563c'; ctx.fillRect(s.x - w / 2, s.y, w * clamp(e.hp / e.maxHp, 0, 1), h);
        }
        for (const f of floats) {
            const s = project(f.x, f.h, f.z);
            if (!s.front) continue;
            const t = f.t / f.life, pop = t < 0.14 ? 0.6 + t / 0.14 * 0.65 : 1.25 - Math.min(0.25, (t - 0.14) * 1.5);
            ctx.globalAlpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
            ctx.font = `400 ${Math.round(25 * f.size * pop)}px "Londrina Solid", Impact, sans-serif`;
            const x = s.x + f.dx * t, y = s.y - 64 * (1 - (1 - t) ** 2);
            ctx.lineWidth = 4.5; ctx.strokeStyle = '#1d1410'; ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
        }
        ctx.globalAlpha = 1;
        // Penunjuk ke gulungan, bos, dan peti gratis yang tidak terlihat
        const mark = (x, y, h, c) => {
            const s = project(toX(x), h, toZ(y));
            if (s.front && Math.abs(s.nx) < 0.92 && Math.abs(s.ny) < 0.88) return;
            const a = Math.atan2(y - player.y, x - player.x) - look.yaw, cx = innerWidth / 2 + Math.sin(a) * innerHeight * 0.33, cy = innerHeight / 2 - Math.cos(a) * innerHeight * 0.33;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(13, 13); ctx.lineTo(0, 6); ctx.lineTo(-13, 13); ctx.closePath(); ctx.fillStyle = c; ctx.strokeStyle = '#1d1410'; ctx.lineWidth = 4; ctx.stroke(); ctx.fill(); ctx.restore();
        };
        for (const s of scrolls) mark(s.x, s.y, groundH(s.x, s.y) + 1, s.color);
        if (wave.gate) mark(wave.gate.x, wave.gate.y, groundH(wave.gate.x, wave.gate.y) + 2, wave.gate.to.color);
        for (const e of enemies) if (e.isBoss && !e.dead) mark(e.x, e.y, e.h + 2, '#ff5a36');
        for (const c of props.chests) if (c.free && !c.opened) { if (dist(c, player) < 900 || c.boss) mark(c.x, c.y, groundH(c.x, c.y) + c.lift + 1, '#ffd84a'); }

        if (gameState !== 'playing') return;
        // Bidikan
        const cx = innerWidth / 2, cy = innerHeight / 2, q = player.queue, c = q.length ? ELEMENTS[q[q.length - 1]].glow : '#f3e9d2', r = aim.enemy ? 9 : 13;
        for (const [w, s] of [[6, '#1d1410'], [2.6, aim.enemy ? '#ff6a4a' : c]]) {
            ctx.lineWidth = w; ctx.strokeStyle = s; ctx.lineCap = 'round'; ctx.beginPath();
            for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (aim.enemy ? Math.PI / 4 : 0); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6)); }
            ctx.stroke();
        }
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, 7); ctx.fill();
    }

    // ── Minimap berputar mengikuti kamera ──
    function buildMinimap() {
        mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = MAP_COLS * 4;
        const c = mapBase.getContext('2d');
        for (let r = 0; r < MAP_ROWS; r++) for (let k = 0; k < MAP_COLS; k++) {
            const h = heights[r * VN + k], pm = pathMask[r * VN + k], w = MAP[r][k];
            const W = regionLook(k, r), f = field[r * VN + k];
            c.fillStyle = w && TOP[r][k] > 50 ? (W[3] > 0.5 ? '#1c1418' : W[2] > 0.5 ? '#3d4a52' : '#25402b') : w ? `hsl(35 10% ${48 + TOP[r][k] * 9}%)` : pm > 0.3 ? '#cfa365' : f === 1 ? '#6fb7d6' : f === 3 ? '#d8b94a' : f === 4 ? '#ff6a2d' : W[3] > 0.5 ? `hsl(345 9% ${22 + h * 4}%)` : W[2] > 0.5 ? `hsl(80 14% ${38 + h * 3}%)` : W[1] > 0.5 ? '#a98a55' : `hsl(${100 - h * 4} 38% ${34 + h * 3}%)`;
            c.fillRect(k * 4, r * 4, 4, 4);
        }
        c.fillStyle = '#b2301f'; for (const h of props.houses) { c.save(); c.translate(h.x / 10, h.y / 10); c.rotate(h.angle); c.fillRect(-14 * h.s, -9 * h.s, 28 * h.s, 18 * h.s); c.restore(); }
        c.fillStyle = '#eeb02f'; c.beginPath(); c.arc(MAP_COLS * 2, MAP_ROWS * 2, 20, 0, 7); c.fill();
    }
    function drawMinimap() {
        const c = mctx, S = 336, z = 0.14, p = player;
        c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1b2c1f'; c.fillRect(0, 0, S, S);
        c.translate(S / 2, S / 2); c.rotate(-look.yaw - Math.PI / 2); c.scale(z, z); c.translate(-p.x, -p.y);
        c.imageSmoothingEnabled = false; c.drawImage(mapBase, 0, 0, WORLD_W, WORLD_H);
        const dot = (x, y, r, col) => { c.fillStyle = '#1d1410'; c.beginPath(); c.arc(x, y, (r + 2) / z, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r / z, 0, 7); c.fill(); };
        for (const k of props.chests) if (!k.opened) dot(k.x, k.y, 5, k.free ? '#ffd84a' : '#ff9d4a');
        for (const a of props.altars) if (!a.used) dot(a.x, a.y, 7, { berkah: '#fff0c0', tantangan: '#ff5a36', rakus: '#ffb52e' }[a.kind]);
        c.fillStyle = '#ff3b22'; for (const e of enemies) if (!e.dead && !e.isBoss) { const r = (e.isElite ? 5.5 : 3.6) / z; c.fillRect(e.x - r, e.y - r, r * 2, r * 2); }
        for (const e of enemies) if (e.isBoss && !e.dead) dot(e.x, e.y, 11, e.color);
        if (wave.gate) dot(wave.gate.x, wave.gate.y, 11, wave.gate.to.color);
        for (const s of scrolls) dot(s.x, s.y, 9, s.color);
        c.setTransform(1, 0, 0, 1, S / 2, S / 2); c.fillStyle = '#fff'; c.strokeStyle = '#1d1410'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -13); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill();
    }

    return { init, resize, fade, draw, screens, banner, toast, hintQueue, relicGet, heroGet, showCards, hideCards: () => { el.cards.hidden = true; }, cardKey, showEnd, syncSettings, buildMinimap };
})();
