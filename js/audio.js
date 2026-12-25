// ============================================================
//  PASSURA 3D — js/audio.js
//  Mesin Audio Prosedural Web Audio: Musik Latar Adaptif & Efek Suara
// ============================================================

const SoundSystem = (() => {
    let ac = null;
    let masterGain = null;
    let compressor = null;
    let sfxGain = null;
    let bgmGain = null;
    let bgmDry = null;
    let bgmDelayL = null;
    let bgmDelayR = null;
    let noiseBuffer = null;

    let muted = false;
    try {
        muted = localStorage.getItem('passura_muted') === '1';
    } catch (_) {
        muted = false;
    }

    // Pembatas jeda suara agar hit beruntun tidak pecah atau menumpuk
    const lastPlayed = new Map();

    // Status pengatur ritme musik latar (BGM)
    let nextStepTime = 0;
    let stepIndex = 0;
    let currentMood = 'menu'; // 'menu' | 'forest' | 'boss'
    let currentDuck = 1.0;

    // ─── Pengubah Nada MIDI ke Frekuensi Hz ──────────────────
    function mtof(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // ─── Inisialisasi Audio & Buka Kunci Autoplay Browser ────
    function ensureContext() {
        if (!ac) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            ac = new AudioCtx();

            compressor = ac.createDynamicsCompressor();
            compressor.threshold.value = -14;
            compressor.knee.value = 18;
            compressor.ratio.value = 4;
            compressor.attack.value = 0.004;
            compressor.release.value = 0.18;

            masterGain = ac.createGain();
            masterGain.gain.value = muted ? 0 : 0.85;

            sfxGain = ac.createGain();
            sfxGain.gain.value = 0.78;

            bgmGain = ac.createGain();
            bgmGain.gain.value = 0.36;

            // Jalur gema (echo) hutan hangat untuk instrumen musik latar
            bgmDry = ac.createGain();
            bgmDry.gain.value = 1.0;

            bgmDelayL = ac.createDelay(1.0);
            bgmDelayR = ac.createDelay(1.0);
            bgmDelayL.delayTime.value = 0.24;
            bgmDelayR.delayTime.value = 0.36;

            const delayFilter = ac.createBiquadFilter();
            delayFilter.type = 'lowpass';
            delayFilter.frequency.value = 1800;

            const delayFb = ac.createGain();
            delayFb.gain.value = 0.26;

            const delayWet = ac.createGain();
            delayWet.gain.value = 0.24;

            bgmDry.connect(bgmGain);
            bgmDry.connect(bgmDelayL);
            bgmDelayL.connect(delayFilter);
            delayFilter.connect(bgmDelayR);
            bgmDelayR.connect(delayFb);
            delayFb.connect(bgmDelayL);
            delayFilter.connect(delayWet);
            delayWet.connect(bgmGain);

            sfxGain.connect(compressor);
            bgmGain.connect(compressor);
            compressor.connect(masterGain);
            masterGain.connect(ac.destination);

            // Buat buffer noise siap pakai (1.5 detik) untuk efek angin/ledakan
            const len = Math.floor(ac.sampleRate * 1.5);
            noiseBuffer = ac.createBuffer(1, len, ac.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.997 * b0 + white * 0.029;
                b1 = 0.985 * b1 + white * 0.032;
                b2 = 0.950 * b2 + white * 0.048;
                data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.22) * 0.65));
            }

            nextStepTime = ac.currentTime + 0.06;
        }

        if (ac.state === 'suspended') {
            ac.resume().catch(() => {});
        }
        return ac;
    }

    function unlock() {
        ensureContext();
    }

    function isMuted() {
        return muted;
    }

    function toggleMute() {
        muted = !muted;
        try {
            localStorage.setItem('passura_muted', muted ? '1' : '0');
        } catch (_) {}
        const ctxAudio = ensureContext();
        if (ctxAudio && masterGain) {
            masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctxAudio.currentTime, 0.03);
        }
        if (!muted) playUiClick();
        return muted;
    }

    function canPlay(tag, minIntervalSec = 0.05) {
        const ctxAudio = ensureContext();
        if (!ctxAudio || muted || ctxAudio.state !== 'running') return false;
        const now = ctxAudio.currentTime;
        const prev = lastPlayed.has(tag) ? lastPlayed.get(tag) : -1;
        if (now - prev < minIntervalSec) return false;
        lastPlayed.set(tag, now);
        return true;
    }

    // ─── Fungsi Dasar Pembentuk Gelombang Suara ──────────────
    function playTone(freqStart, freqEnd, dur, type = 'sine', vol = 0.2, attack = 0.01, filterHz = 4500, dest = null, startOffset = 0) {
        if (!ac || muted) return;
        const t = ac.currentTime + startOffset;
        const osc = ac.createOscillator();
        const filt = ac.createBiquadFilter();
        const gain = ac.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
        if (freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + Math.max(0.02, dur));
        }

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(filterHz, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(filt);
        filt.connect(gain);
        gain.connect(dest || sfxGain);

        osc.start(t);
        osc.stop(t + dur + 0.03);
    }

    function playNoise(dur, filterType = 'bandpass', freqStart = 1200, freqEnd = 600, q = 1.5, vol = 0.18, startOffset = 0) {
        if (!ac || muted || !noiseBuffer) return;
        const t = ac.currentTime + startOffset;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;

        const filt = ac.createBiquadFilter();
        filt.type = filterType;
        filt.Q.value = q;
        filt.frequency.setValueAtTime(Math.max(40, freqStart), t);
        if (freqEnd !== freqStart) {
            filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
        }

        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        src.connect(filt);
        filt.connect(gain);
        gain.connect(sfxGain);

        src.start(t, Math.random() * 0.4, dur + 0.05);
    }

    // ─── Instrumen Musik Latar (Dijadwalkan pada waktu audio `t`) ─
    function bgmFlute(midi, t, dur, vol = 0.11) {
        const freq = mtof(midi);
        const osc = ac.createOscillator();
        const sub = ac.createOscillator();
        const lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        const filt = ac.createBiquadFilter();
        const gain = ac.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        sub.type = 'sine';
        sub.frequency.setValueAtTime(freq * 2, t);

        // Vibrato lembut ala seruling kayu hutan
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(5.2, t);
        lfoGain.gain.setValueAtTime(freq * 0.008, t);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const subGain = ac.createGain();
        subGain.gain.value = 0.22;

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(2200, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.045);
        gain.gain.setValueAtTime(vol * 0.88, t + dur * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(filt);
        sub.connect(subGain);
        subGain.connect(filt);
        filt.connect(gain);
        gain.connect(bgmDry);

        osc.start(t);
        sub.start(t);
        lfo.start(t);
        osc.stop(t + dur + 0.04);
        sub.stop(t + dur + 0.04);
        lfo.stop(t + dur + 0.04);
    }

    function bgmHarp(midi, t, dur = 0.55, vol = 0.09) {
        const freq = mtof(midi);
        const osc = ac.createOscillator();
        const filt = ac.createBiquadFilter();
        const gain = ac.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(3400, t);
        filt.frequency.exponentialRampToValueAtTime(700, t + dur);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(filt);
        filt.connect(gain);
        gain.connect(bgmDry);

        osc.start(t);
        osc.stop(t + dur + 0.03);
    }

    function bgmBass(midi, t, dur = 0.36, vol = 0.14, bright = false) {
        const freq = mtof(midi);
        const osc = ac.createOscillator();
        const filt = ac.createBiquadFilter();
        const gain = ac.createGain();

        osc.type = bright ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, t);

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(bright ? 520 : 320, t);
        filt.frequency.exponentialRampToValueAtTime(140, t + dur);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(filt);
        filt.connect(gain);
        gain.connect(bgmGain);

        osc.start(t);
        osc.stop(t + dur + 0.03);
    }

    function bgmPad(chordMidis, t, dur = 1.6, vol = 0.045) {
        for (const m of chordMidis) {
            const osc = ac.createOscillator();
            const filt = ac.createBiquadFilter();
            const gain = ac.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(mtof(m), t);

            filt.type = 'lowpass';
            filt.frequency.setValueAtTime(680, t);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(vol, t + 0.28);
            gain.gain.setValueAtTime(vol * 0.8, t + dur * 0.65);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

            osc.connect(filt);
            filt.connect(gain);
            gain.connect(bgmDry);

            osc.start(t);
            osc.stop(t + dur + 0.04);
        }
    }

    function bgmDrum(kind, t, vol = 0.12) {
        if (kind === 'kick') {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(118, t);
            osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(vol, t + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            osc.connect(gain);
            gain.connect(bgmGain);
            osc.start(t);
            osc.stop(t + 0.18);
        } else if (noiseBuffer) {
            const src = ac.createBufferSource();
            src.buffer = noiseBuffer;
            const filt = ac.createBiquadFilter();
            filt.type = 'highpass';
            filt.frequency.setValueAtTime(kind === 'rim' ? 2400 : 4800, t);
            const gain = ac.createGain();
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(vol * 0.45, t + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
            src.connect(filt);
            filt.connect(gain);
            gain.connect(bgmGain);
            src.start(t, 0.1, 0.08);
        }
    }

    // ─── Pola Melodi Musik (Tangga Nada D Dorian Hutan Sihir) ─
    // 32-ketukan melodi menu tenang (~88 BPM)
    const MENU_ARP = [
        62, 69, 72, 76, 74, 72, 69, 65,
        58, 65, 69, 74, 72, 69, 65, 62,
        60, 67, 72, 76, 74, 72, 67, 64,
        57, 64, 69, 72, 74, 72, 69, 64
    ];
    const MENU_CHORDS = [
        [50, 57, 60, 65], // Dm7
        [46, 53, 57, 62], // Bbmaj7
        [48, 55, 60, 64], // C
        [45, 52, 57, 60]  // Am7
    ];

    // 32-ketukan petualangan hutan aktif (~114 BPM)
    const FOREST_LEAD = [
        74, 0, 77, 79, 81, 0, 79, 77,
        76, 0, 74, 72, 74, 0, 69, 0,
        70, 0, 74, 77, 79, 0, 77, 74,
        72, 74, 76, 0, 74, 0, 0, 0
    ];
    const FOREST_ARP = [
        62, 69, 74, 69, 62, 69, 72, 69,
        60, 67, 72, 67, 62, 69, 74, 69,
        58, 65, 70, 65, 60, 67, 72, 67,
        57, 64, 69, 72, 62, 69, 74, 69
    ];
    const FOREST_BASS = [
        38, 0, 45, 0, 38, 0, 45, 0,
        36, 0, 43, 0, 38, 0, 45, 0,
        34, 0, 41, 0, 36, 0, 43, 0,
        33, 0, 40, 0, 38, 0, 45, 0
    ];

    // 32-ketukan pertarungan boss menegangkan (~132 BPM)
    const BOSS_LEAD = [
        74, 0, 74, 77, 76, 0, 74, 72,
        74, 0, 79, 77, 76, 74, 72, 69,
        70, 0, 74, 77, 81, 0, 79, 77,
        76, 79, 77, 76, 74, 0, 72, 0
    ];
    const BOSS_BASS = [
        38, 38, 45, 38, 38, 38, 45, 38,
        36, 36, 43, 36, 38, 38, 45, 38,
        34, 34, 41, 34, 36, 36, 43, 36,
        33, 33, 40, 33, 38, 45, 50, 45
    ];

    function scheduleBgmStep(step, t) {
        if (currentMood === 'menu') {
            if (step % 8 === 0) {
                bgmPad(MENU_CHORDS[Math.floor(step / 8) % MENU_CHORDS.length], t, 2.5, 0.042);
            }
            const note = MENU_ARP[step % MENU_ARP.length];
            if (note) bgmHarp(note, t, 0.72, 0.085);
            if (step % 16 === 0) bgmFlute(note + 12, t, 1.1, 0.06);
        } else if (currentMood === 'boss') {
            const s = step % 32;
            if (s % 8 === 0) {
                const chord = s < 16 ? [50, 53, 57] : [46, 50, 53];
                bgmPad(chord, t, 1.6, 0.05);
            }
            if (BOSS_BASS[s]) bgmBass(BOSS_BASS[s], t, 0.21, 0.17, true);
            if (s % 2 === 0) bgmHarp(FOREST_ARP[s], t, 0.26, 0.065);
            if (BOSS_LEAD[s]) bgmFlute(BOSS_LEAD[s], t, 0.34, 0.105);
            if (s % 4 === 0) bgmDrum('kick', t, 0.16);
            if (s % 4 === 2) bgmDrum('rim', t, 0.10);
            if (s % 2 === 1) bgmDrum('shaker', t, 0.07);
        } else {
            const s = step % 32;
            if (s % 8 === 0) {
                bgmPad(MENU_CHORDS[Math.floor(s / 8) % MENU_CHORDS.length], t, 1.85, 0.038);
            }
            if (FOREST_BASS[s]) bgmBass(FOREST_BASS[s], t, 0.34, 0.13, false);
            bgmHarp(FOREST_ARP[s], t, 0.42, 0.068);
            if (FOREST_LEAD[s]) {
                const dur = FOREST_LEAD[(s + 1) % 32] === 0 ? 0.44 : 0.24;
                bgmFlute(FOREST_LEAD[s], t, dur, 0.095);
            }
            if (s % 4 === 0) bgmDrum('kick', t, 0.11);
            if (s % 4 === 2) bgmDrum('shaker', t, 0.08);
        }
    }

    function update() {
        if (!ac || ac.state !== 'running') return;

        // Tentukan suasana musik & pelankan volume saat menu pause/upgrade
        let desiredMood = 'forest';
        let desiredDuck = 1.0;

        if (typeof gameState !== 'undefined') {
            if (gameState === 'start') {
                desiredMood = 'menu';
                desiredDuck = 0.92;
            } else if (gameState === 'paused' || gameState === 'upgrade') {
                desiredMood = (typeof wave !== 'undefined' && wave.bossWave && enemies.some(e => !e.dead && e.isBoss)) ? 'boss' : 'forest';
                desiredDuck = 0.32;
            } else if (gameState === 'dead' || gameState === 'victory') {
                desiredMood = 'menu';
                desiredDuck = 0.22;
            } else {
                const hasBoss = typeof enemies !== 'undefined' && enemies.some(e => !e.dead && e.isBoss);
                desiredMood = (hasBoss || (typeof wave !== 'undefined' && wave.bossWave)) ? 'boss' : 'forest';
                desiredDuck = 1.0;
            }
        }

        if (desiredMood !== currentMood) {
            currentMood = desiredMood;
            stepIndex = 0;
        }

        if (Math.abs(desiredDuck - currentDuck) > 0.01) {
            currentDuck = desiredDuck;
            bgmGain.gain.setTargetAtTime(0.36 * currentDuck, ac.currentTime, 0.18);
        }

        const stepSec = currentMood === 'menu' ? 0.32 : (currentMood === 'boss' ? 0.225 : 0.265);
        const horizon = ac.currentTime + 0.14;

        if (nextStepTime < ac.currentTime - 0.5) {
            nextStepTime = ac.currentTime + 0.02;
        }

        while (nextStepTime < horizon) {
            if (!muted) {
                scheduleBgmStep(stepIndex, nextStepTime);
            }
            nextStepTime += stepSec;
            stepIndex = (stepIndex + 1) % 64;
        }
    }

    // ─── Efek Suara Permainan & Antarmuka (SFX) ──────────────
    function playUiClick() {
        if (!canPlay('uiClick', 0.04)) return;
        playTone(620, 880, 0.07, 'triangle', 0.14, 0.005, 3200);
    }

    function playError() {
        if (!canPlay('error', 0.12)) return;
        playTone(190, 115, 0.14, 'triangle', 0.16, 0.006, 900);
    }

    function playElementSelect(elKey, queueLength = 1) {
        if (!canPlay('elemSel', 0.035)) return;
        const baseNotes = { '1': 523.25, '2': 587.33, '3': 440.0, '4': 698.46 };
        const mult = 1 + (Math.max(1, queueLength) - 1) * 0.12;
        const f = (baseNotes[elKey] || 523.25) * mult;

        if (elKey === '1') {
            playTone(f, f * 1.15, 0.12, 'triangle', 0.15, 0.006, 3200);
        } else if (elKey === '2') {
            playTone(f * 0.85, f * 1.25, 0.14, 'sine', 0.16, 0.006, 2800);
        } else if (elKey === '3') {
            playTone(f * 0.72, f * 0.68, 0.12, 'triangle', 0.17, 0.005, 1400);
        } else {
            playTone(f, f * 1.32, 0.11, 'sine', 0.15, 0.004, 4800);
        }
    }

    function playElementRemove() {
        if (!canPlay('elemRem', 0.04)) return;
        playTone(520, 310, 0.09, 'sine', 0.12, 0.005, 2200);
    }

    function playSpellCast(spellKey, spell) {
        if (!canPlay('cast', 0.04)) return;
        const tier = spellKey ? spellKey.length : 1;
        const hasFire = spellKey && spellKey.includes('1');
        const hasWater = spellKey && spellKey.includes('2');
        const hasEarth = spellKey && spellKey.includes('3');
        const hasBolt = spellKey && spellKey.includes('4');
        const gainBoost = tier === 3 ? 1.25 : tier === 2 ? 1.1 : 1.0;

        if (hasFire) {
            playNoise(0.22 * gainBoost, 'bandpass', 1400, 380, 1.3, 0.20 * gainBoost);
            playTone(340, 120, 0.18, 'sawtooth', 0.11 * gainBoost, 0.01, 1400);
        }
        if (hasWater) {
            playNoise(0.20 * gainBoost, 'bandpass', 2200, 750, 2.2, 0.16 * gainBoost);
            playTone(380, 760, 0.16, 'sine', 0.13 * gainBoost, 0.008, 3200);
        }
        if (hasEarth) {
            playTone(150, 52, 0.24 * gainBoost, 'triangle', 0.22 * gainBoost, 0.006, 650);
            playNoise(0.16, 'lowpass', 620, 180, 1.0, 0.16);
        }
        if (hasBolt) {
            playTone(1180, 320, 0.13, 'sawtooth', 0.13 * gainBoost, 0.004, 4200);
            playTone(1760, 620, 0.09, 'sine', 0.11, 0.003, 5200);
        }

        // Tambahan kilau akor dramatis untuk mantra Tier-3 (kombinasi 3 elemen)
        if (tier >= 3) {
            const notes = [587.33, 880, 1174.66];
            notes.forEach((n, idx) => {
                playTone(n, n * 1.03, 0.26, 'triangle', 0.07, 0.015, 3600, null, idx * 0.03);
            });
        }
    }

    function playExplosion(big = false) {
        if (!canPlay(big ? 'bigExplode' : 'explode', 0.06)) return;
        const dur = big ? 0.45 : 0.26;
        playNoise(dur, 'lowpass', big ? 1100 : 880, 120, 0.9, big ? 0.28 : 0.20);
        playTone(big ? 130 : 160, 36, dur * 0.9, 'sine', big ? 0.28 : 0.20, 0.008, 480);
    }

    function playLightning() {
        if (!canPlay('lightning', 0.06)) return;
        playNoise(0.11, 'highpass', 2400, 1200, 1.2, 0.14);
        playTone(1350, 290, 0.12, 'sawtooth', 0.12, 0.003, 4600);
    }

    function playEnemyHit(isHeavy = false) {
        if (!canPlay('hit', 0.055)) return;
        playTone(isHeavy ? 260 : 340, isHeavy ? 110 : 160, 0.075, 'triangle', 0.12, 0.004, 1800);
    }

    function playEnemyKill(isBoss = false) {
        if (isBoss) {
            if (!canPlay('bossKill', 0.3)) return;
            playExplosion(true);
            [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
                playTone(f, f, 0.48, 'triangle', 0.16, 0.015, 3800, null, i * 0.08);
            });
            return;
        }
        if (!canPlay('kill', 0.05)) return;
        playTone(320, 620, 0.11, 'sine', 0.13, 0.005, 3200);
        playNoise(0.08, 'bandpass', 1500, 600, 1.5, 0.09);
    }

    function playPlayerHit() {
        if (!canPlay('playerHit', 0.18)) return;
        playTone(190, 65, 0.22, 'sawtooth', 0.22, 0.005, 850);
        playNoise(0.16, 'lowpass', 950, 220, 1.0, 0.18);
    }

    function playXpPickup(value = 5) {
        if (!canPlay('xp', 0.05)) return;
        const base = value >= 20 ? 987.77 : value >= 10 ? 880 : 739.99;
        playTone(base, base * 1.25, 0.11, 'sine', 0.11, 0.004, 4200);
    }

    function playLevelUp() {
        if (!canPlay('levelUp', 0.25)) return;
        const fanfare = [587.33, 739.99, 880, 1174.66];
        fanfare.forEach((f, i) => {
            playTone(f, f * 1.01, 0.36, 'triangle', 0.14, 0.01, 3600, null, i * 0.075);
        });
    }

    function playUpgradeSelect(isRare = false) {
        if (!canPlay('upgrade', 0.1)) return;
        const notes = isRare ? [659.25, 880, 1174.66, 1479.98] : [587.33, 880, 1174.66];
        notes.forEach((f, i) => {
            playTone(f, f, 0.26, 'sine', 0.14, 0.008, 4200, null, i * 0.055);
        });
    }

    function playScrollDrop() {
        if (!canPlay('scrollDrop', 0.2)) return;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            playTone(f, f, 0.32, 'sine', 0.13, 0.01, 3800, null, i * 0.06);
        });
    }

    function playScrollUnlock() {
        if (!canPlay('scrollUnlock', 0.25)) return;
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
            playTone(f, f, 0.42, 'triangle', 0.15, 0.01, 4200, null, i * 0.07);
        });
    }

    function playWaveStart(isBoss = false) {
        if (!canPlay('waveStart', 0.3)) return;
        if (isBoss) {
            playTone(110, 82.41, 0.55, 'sawtooth', 0.18, 0.04, 620);
            playTone(164.81, 123.47, 0.55, 'sawtooth', 0.14, 0.04, 780, null, 0.08);
            playNoise(0.45, 'lowpass', 700, 180, 1.0, 0.16);
        } else {
            playTone(440, 587.33, 0.26, 'triangle', 0.13, 0.015, 2400);
            playTone(587.33, 880, 0.32, 'sine', 0.11, 0.02, 2800, null, 0.1);
        }
    }

    function playBossSkill(bossType) {
        if (!canPlay('bossSkill', 0.2)) return;
        if (bossType === 'boss_water') {
            playNoise(0.28, 'bandpass', 1800, 550, 1.8, 0.18);
            playTone(260, 480, 0.22, 'sine', 0.14, 0.01, 2200);
        } else if (bossType === 'boss_earth') {
            playTone(120, 42, 0.32, 'triangle', 0.24, 0.008, 480);
            playNoise(0.25, 'lowpass', 540, 140, 1.0, 0.18);
        } else {
            playLightning();
        }
    }

    function playGameOver() {
        if (!canPlay('gameOver', 0.4)) return;
        [440, 392, 349.23, 293.66].forEach((f, i) => {
            playTone(f, f * 0.98, 0.45, 'triangle', 0.14, 0.02, 1600, null, i * 0.14);
        });
    }

    function playDash() {
        if (!canPlay('dash', 0.12)) return;
        playNoise(0.16, 'bandpass', 1800, 480, 1.4, 0.18);
        playTone(480, 210, 0.14, 'sine', 0.14, 0.005, 2400);
    }

    function playHealPickup() {
        if (!canPlay('heal', 0.08)) return;
        playTone(587.33, 783.99, 0.14, 'sine', 0.14, 0.006, 3600);
        playTone(880, 1174.66, 0.16, 'triangle', 0.11, 0.01, 4200, null, 0.05);
    }

    function playJump() {
        if (!canPlay('jump', 0.08)) return;
        playTone(260, 520, 0.13, 'sine', 0.13, 0.005, 2600);
        playNoise(0.08, 'bandpass', 900, 1500, 1.2, 0.07);
    }

    function playPot() {
        if (!canPlay('pot', 0.05)) return;
        playNoise(0.12, 'highpass', 2600, 1400, 1.1, 0.16);
        playTone(980, 420, 0.08, 'triangle', 0.12, 0.003, 3600);
    }

    return {
        playJump,
        playPot,
        unlock,
        update,
        isMuted,
        toggleMute,
        playUiClick,
        playError,
        playElementSelect,
        playElementRemove,
        playSpellCast,
        playExplosion,
        playLightning,
        playEnemyHit,
        playEnemyKill,
        playPlayerHit,
        playXpPickup,
        playLevelUp,
        playUpgradeSelect,
        playScrollDrop,
        playScrollUnlock,
        playWaveStart,
        playBossSkill,
        playGameOver,
        playDash,
        playHealPickup
    };
})();
