/* ============================================================================
   HARSHIT KANDPAL — INDUSTRIAL PIXEL-BLUEPRINT TECH-MANUAL PORTFOLIO ENGINE
   Vanilla JS • Offline file:// safe • Single data source (window.PortfolioCore)
   ============================================================================ */
(() => {
    const Core = window.PortfolioCore;
    if (!Core || !Core.PORTFOLIO_DATA) return;

    const {
        LANCER_CARD_ENABLED,
        LANCER_ATTRIBUTION,
        PORTFOLIO_DATA,
        getStatusBadgeClass,
        getOssHeadlineStats,
        validateContactForm,
        shouldDefaultToRecruiterView,
        buildPersonJsonLd
    } = Core;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const NightOps = window.NightOpsTiles || null;
    const Warfield = window.WarfieldBackdrop || null;
    const EMAIL = PORTFOLIO_DATA.owner.email;
    const FORM_ENDPOINT = PORTFOLIO_DATA.owner.formEndpoint || '';
    const RESUME_URL = PORTFOLIO_DATA.owner.resumeUrl || '';
    const THEME_STORAGE_KEY = 'hk-portfolio-theme';

    let sfxMuted = true; // OFF by default for accessibility
    let gridEnabled = !prefersReducedMotion;
    let nightMode = true; // NIGHT OPS is the default main theme (users can toggle to Daylight Blueprint)
    try {
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === 'day') nightMode = false;
        else if (savedTheme === 'night') nightMode = true;
    } catch (_) {
        nightMode = true;
    }
    let streetTilesImg = null;
    let recruiterMode = shouldDefaultToRecruiterView({
        prefersReducedMotion,
        viewportWidth: window.innerWidth
    });

    const viewModeListeners = [];
    const onViewModeChange = (fn) => viewModeListeners.push(fn);
    const themeListeners = [];
    const onThemeChange = (fn) => themeListeners.push(fn);

    /* -----------------------------------------------------------------------
       0. SHARED 8-DIRECTION FURNACEHEART SPRITE BANK & FLIGHT STATE
       Credit: Elie Automata (Furnaceheart Heavy Industrial Battle Mech)
       ----------------------------------------------------------------------- */
    const MECH_FRAME_W = 148;
    const MECH_FRAME_H = 172;
    const MECH_SHEETS = {
        'idle-s':  { src: './assets/mech/furnaceheart-idle-s.webp',  frames: 16, fps: 10, img: null, ready: false },
        'idle-sw': { src: './assets/mech/furnaceheart-idle-sw.webp', frames: 16, fps: 10, img: null, ready: false },
        'idle-se': { src: './assets/mech/furnaceheart-idle-se.webp', frames: 16, fps: 10, img: null, ready: false },
        'idle-e':  { src: './assets/mech/furnaceheart-idle-e.webp',  frames: 16, fps: 10, img: null, ready: false },
        'idle-w':  { src: './assets/mech/furnaceheart-idle-w.webp',  frames: 17, fps: 10, img: null, ready: false },
        'idle-n':  { src: './assets/mech/furnaceheart-idle-n.webp',  frames: 16, fps: 10, img: null, ready: false },
        'idle-ne': { src: './assets/mech/furnaceheart-idle-ne.webp', frames: 16, fps: 10, img: null, ready: false },
        'idle-nw': { src: './assets/mech/furnaceheart-idle-nw.webp', frames: 16, fps: 10, img: null, ready: false },
        'walk-s':  { src: './assets/mech/furnaceheart-walk-s.webp',  frames: 13, fps: 12, img: null, ready: false },
        'walk-sw': { src: './assets/mech/furnaceheart-walk-sw.webp', frames: 13, fps: 12, img: null, ready: false },
        'walk-se': { src: './assets/mech/furnaceheart-walk-se.webp', frames: 14, fps: 12, img: null, ready: false },
        'walk-e':  { src: './assets/mech/furnaceheart-walk-e.webp',  frames: 14, fps: 12, img: null, ready: false },
        'walk-w':  { src: './assets/mech/furnaceheart-walk-w.webp',  frames: 9,  fps: 11, img: null, ready: false },
        'walk-n':  { src: './assets/mech/furnaceheart-walk-n.webp',  frames: 14, fps: 12, img: null, ready: false },
        'walk-ne': { src: './assets/mech/furnaceheart-walk-ne.webp', frames: 11, fps: 12, img: null, ready: false },
        'walk-nw': { src: './assets/mech/furnaceheart-walk-nw.webp', frames: 14, fps: 12, img: null, ready: false }
    };

    const mechSheetCallbacks = [];
    function loadMechSheet(key) {
        const entry = MECH_SHEETS[key];
        if (!entry || entry.img) return entry;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            entry.ready = true;
            mechSheetCallbacks.forEach((fn) => fn(key, entry));
        };
        img.src = entry.src;
        entry.img = img;
        return entry;
    }

    function getReadyMechSheet(desiredKey, fallbackKey = 'idle-s') {
        const a = loadMechSheet(desiredKey);
        if (a && a.ready && a.img) return a;
        const b = loadMechSheet(fallbackKey);
        if (b && b.ready && b.img) return b;
        const c = loadMechSheet('idle-sw');
        if (c && c.ready && c.img) return c;
        return null;
    }

    function preloadAllMechDirections() {
        Object.keys(MECH_SHEETS).forEach(loadMechSheet);
        loadEmotionSheet();
    }

    /* -----------------------------------------------------------------------
       0B. FURNACEHEART 8-EMOTION SPRITE BANK & REACTIVE EXPRESSION ENGINE
       Poses: neutral, angry, smug, suspicious, surprised, afraid, pained, sad
       ----------------------------------------------------------------------- */
    const EMOTION_CELL_W = 180;
    const EMOTION_CELL_H = 210;
    const MECH_EMOTIONS = {
        neutral:    { idx: 0, label: 'NEUTRAL',    color: '#9ec5db', border: '#36ADD9' },
        angry:      { idx: 1, label: 'ANGRY',      color: '#fca5a5', border: '#ef4444' },
        smug:       { idx: 2, label: 'SMUG',       color: '#fef08a', border: '#f5b82e' },
        suspicious: { idx: 3, label: 'SUSPICIOUS', color: '#7ce0ff', border: '#36ADD9' },
        surprised:  { idx: 4, label: 'SURPRISED',  color: '#fef9c3', border: '#f5b82e' },
        afraid:     { idx: 5, label: 'AFRAID',     color: '#bae6fd', border: '#38bdf8' },
        pained:     { idx: 6, label: 'PAINED',     color: '#fecaca', border: '#ef4444' },
        sad:        { idx: 7, label: 'SAD',        color: '#cbd5e1', border: '#94a3b8' }
    };

    const emotionSheet = {
        src: './assets/mech/furnaceheart-emotions.webp',
        img: null,
        ready: false
    };

    const mechEmotionState = {
        mood: 'neutral',
        manual: false,
        until: 0,
        triggeredAt: 0,
        listeners: []
    };

    function loadEmotionSheet() {
        if (emotionSheet.img) return emotionSheet;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            emotionSheet.ready = true;
            mechEmotionState.listeners.forEach((fn) => fn(mechEmotionState));
            mechSheetCallbacks.forEach((fn) => fn('emotions', emotionSheet));
        };
        img.src = emotionSheet.src;
        emotionSheet.img = img;
        return emotionSheet;
    }

    function setMechEmotion(mood, opts = {}) {
        if (!MECH_EMOTIONS[mood]) mood = 'neutral';
        const now = performance.now();
        // Do not let brief passive triggers overwrite a deliberate manual click unless force=true
        if (mechEmotionState.manual && !opts.manual && !opts.force) return;
        loadEmotionSheet();
        mechEmotionState.mood = mood;
        mechEmotionState.manual = Boolean(opts.manual);
        mechEmotionState.triggeredAt = now;
        mechEmotionState.until = opts.duration > 0 ? now + opts.duration : 0;
        mechEmotionState.listeners.forEach((fn) => fn(mechEmotionState));
    }

    function getActiveMechEmotion() {
        if (!mechEmotionState.manual && mechEmotionState.until > 0 && performance.now() > mechEmotionState.until) {
            mechEmotionState.mood = mechFlightState.hull < 72 ? 'sad' : 'neutral';
            mechEmotionState.until = 0;
            mechEmotionState.listeners.forEach((fn) => fn(mechEmotionState));
        }
        return mechEmotionState.mood;
    }

    function drawPixelEmoteBubble(ctx, mood, cx, topY, time) {
        if (!mood || mood === 'neutral') return;
        const meta = MECH_EMOTIONS[mood];
        if (!meta) return;
        const bob = prefersReducedMotion ? 0 : Math.round(Math.sin(time * 6.5) * 2);
        const bx = Math.round(cx - 14);
        const by = Math.round(topY - 26 + bob);
        const bw = 28;
        const bh = 20;

        // Crisp 8-bit comic bubble box + pointer tail
        ctx.fillStyle = '#000102';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillRect(Math.round(cx) - 3, by + bh, 6, 4);
        ctx.fillStyle = meta.border;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#081022';
        ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
        ctx.fillStyle = '#081022';
        ctx.fillRect(Math.round(cx) - 1, by + bh - 2, 2, 4);

        const ix = bx + 14;
        const iy = by + 10;
        if (mood === 'angry') {
            // Pulsing crimson anger cross-vein mark
            const col = (!prefersReducedMotion && Math.floor(time * 10) % 2 === 0) ? '#fef08a' : '#ef4444';
            ctx.fillStyle = col;
            ctx.fillRect(ix - 6, iy - 5, 4, 2); ctx.fillRect(ix - 4, iy - 5, 2, 4);
            ctx.fillRect(ix + 2, iy - 5, 4, 2); ctx.fillRect(ix + 2, iy - 5, 2, 4);
            ctx.fillRect(ix - 6, iy + 3, 4, 2); ctx.fillRect(ix - 4, iy + 1, 2, 4);
            ctx.fillRect(ix + 2, iy + 3, 4, 2); ctx.fillRect(ix + 2, iy + 1, 2, 4);
        } else if (mood === 'smug') {
            // Gleaming golden 4-point pixel sparkle star
            const pulse = (!prefersReducedMotion && Math.floor(time * 8) % 2 === 0);
            ctx.fillStyle = '#f5b82e';
            ctx.fillRect(ix - 1, iy - 6, 2, 12);
            ctx.fillRect(ix - 6, iy - 1, 12, 2);
            ctx.fillStyle = pulse ? '#ffffff' : '#fef08a';
            ctx.fillRect(ix - 2, iy - 2, 4, 4);
        } else if (mood === 'suspicious') {
            // Electric cyan pixel '?'
            ctx.fillStyle = '#7ce0ff';
            ctx.fillRect(ix - 3, iy - 6, 6, 2);
            ctx.fillRect(ix + 1, iy - 4, 2, 3);
            ctx.fillRect(ix - 1, iy - 1, 3, 2);
            ctx.fillRect(ix - 1, iy + 1, 2, 2);
            ctx.fillRect(ix - 1, iy + 4, 2, 2);
        } else if (mood === 'surprised') {
            // Blazing yellow-white pixel '!'
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(ix - 1, iy - 6, 3, 8);
            ctx.fillRect(ix - 1, iy + 4, 3, 2);
        } else if (mood === 'afraid') {
            // Sliding bright-cyan pixel sweatdrop
            const drop = prefersReducedMotion ? 0 : Math.floor((time * 6) % 3);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ix - 1, iy - 5 + drop, 2, 2);
            ctx.fillRect(ix - 2, iy - 3 + drop, 4, 4);
            ctx.fillRect(ix - 3, iy - 1 + drop, 6, 3);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(ix - 1, iy - 2 + drop, 2, 2);
        } else if (mood === 'pained') {
            // Jagged crimson-yellow damage lightning bolt
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(ix, iy - 6, 4, 2);
            ctx.fillRect(ix - 2, iy - 4, 4, 2);
            ctx.fillRect(ix - 4, iy - 2, 8, 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(ix, iy, 4, 2);
            ctx.fillRect(ix - 2, iy + 2, 4, 2);
            ctx.fillRect(ix - 3, iy + 4, 3, 2);
        } else if (mood === 'sad') {
            // Soft slate-blue animated '...' dots
            const step = prefersReducedMotion ? 2 : Math.floor(time * 3) % 3;
            [-5, 0, 5].forEach((ox, di) => {
                ctx.fillStyle = di <= step ? '#cbd5e1' : '#475569';
                ctx.fillRect(ix + ox - 1, iy + 1, 2, 2);
            });
        }
    }

    function drawEmotionMechPose(ctx, mood, cx, footY, targetH, time, showBubble = true) {
        loadEmotionSheet();
        if (!emotionSheet.ready || !emotionSheet.img) return false;
        const meta = MECH_EMOTIONS[mood] || MECH_EMOTIONS.neutral;
        const aspect = EMOTION_CELL_W / EMOTION_CELL_H;
        const drawH = Math.round(targetH);
        const drawW = Math.round(drawH * aspect);

        // Live per-emotion micro-motion (zero motion under prefers-reduced-motion)
        let offX = 0;
        let offY = 0;
        if (!prefersReducedMotion) {
            if (mood === 'angry') {
                offX = Math.round(Math.sin(time * 32) * 1.6);
                offY = Math.round(Math.cos(time * 16) * 0.8);
            } else if (mood === 'smug') {
                offY = Math.round(Math.sin(time * 4.5) * 2.2);
            } else if (mood === 'suspicious') {
                offX = Math.round(Math.sin(time * 2.2) * 1.5);
            } else if (mood === 'surprised') {
                const age = Math.min(1, (performance.now() - mechEmotionState.triggeredAt) / 280);
                offY = Math.round(-Math.sin(age * Math.PI) * 7 + Math.sin(time * 9) * 1.2);
            } else if (mood === 'afraid') {
                offX = Math.round(Math.sin(time * 40) * 2.2);
            } else if (mood === 'pained') {
                offX = Math.round(Math.sin(time * 24) * 1.4);
                offY = Math.round(Math.abs(Math.sin(time * 7)) * 2.2);
            } else if (mood === 'sad') {
                offY = Math.round(Math.sin(time * 1.8) * 1.6 + 2);
            } else {
                offY = Math.round(Math.sin(time * 3.0) * 1.2);
            }
        }

        const dx = Math.round(cx - drawW / 2 + offX);
        const dy = Math.round(footY - drawH + offY);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            emotionSheet.img,
            meta.idx * EMOTION_CELL_W, 0, EMOTION_CELL_W, EMOTION_CELL_H,
            dx, dy, drawW, drawH
        );

        if (showBubble && mood !== 'neutral') {
            drawPixelEmoteBubble(ctx, mood, cx + offX, dy + 6, time);
        }
        return true;
    }

    // Shared singleton state coordinating Hero Bay, Missions, AI Upgrade (OP-03), Repair Forge (03), Auto-War (04) & Voltaic Rift (05)
    const mechFlightState = {
        location: prefersReducedMotion ? 'hero' : 'hero', // 'hero' | 'flying' | 'missions-hub'
        zone: 'hero', // 'hero' | 'missions' | 'forge' | 'battle' | 'portal' | 'warping'
        hull: 100,    // Shared live hull integrity (18..100) damaged in Sector 04 & healed in Sector 03 Forge
        aiUpgraded: false, // Upgraded from CHIP MK-I / AI v1.0 -> CHIP MK-II / AI v2.0 at OP-03 (LLM Pipeline Explorer)
        aiProgress: 0,     // 0..100 live neural chip flash percentage
        warpGuardUntil: 0, // Suppresses mid-scroll triggers while Voltaic Rift warps smoothly back to Home
        hitFlash: 0,
        warpBeam: 0,
        isTouring: false,
        isRepairing: false,
        isUpgrading: false,
        scanningCode: '',
        scanningTitle: '',
        listeners: []
    };

    function notifyMechFlightChange() {
        mechFlightState.listeners.forEach((fn) => fn(mechFlightState));
    }

    function setMechHull(next) {
        const clamped = Math.max(18, Math.min(100, next));
        if (Math.abs(clamped - mechFlightState.hull) < 0.01) return;
        mechFlightState.hull = clamped;
        notifyMechFlightChange();
    }

    function damageMechHull(amount) {
        mechFlightState.hitFlash = 0.28;
        setMechHull(mechFlightState.hull - Math.abs(amount));
    }

    function healMechHull(amount) {
        setMechHull(mechFlightState.hull + Math.abs(amount));
    }

    let flightControls = {
        startFullTour: () => {},
        stopAndDock: () => {},
        flyToCard: () => {},
        flyToRepairStation: () => {},
        flyToSectorForge: () => {},
        flyToSectorBattle: () => {},
        flyToSectorPortal: () => {},
        triggerWarpHome: () => {},
        returnToHub: () => {},
        flyDownFromHero: () => {},
        onFilterChanged: () => {}
    };

    let upgradeStationControls = {
        beginUpgrade: () => {},
        onMechDepart: () => {},
        getProgressPct: () => Math.round(mechFlightState.aiProgress)
    };

    let sectorBattleControls = {
        engageWave: () => {},
        fireCounterSalvo: () => {},
        setMechPresent: () => {},
        isActive: () => false,
        isCompleted: () => false
    };

    let sectorPortalControls = {
        setWarpOverdrive: () => {}
    };

    function ensureNightAssetsLoaded() {
        if (!nightMode || !NightOps || !NightOps.ASSET_LICENSE_CONFIRMED) return;
        document.documentElement.dataset.nightAssets = 'licensed';
        document.documentElement.style.setProperty('--night-tileset-url', NightOps.STREET_TILESET_CSS_URL);
        NightOps.getSharedStreetTileset((img) => {
            streetTilesImg = img;
            themeListeners.forEach((fn) => fn(nightMode, img));
        });
    }

    function syncStreetCredit() {
        const el = document.getElementById('street-tiles-credit');
        if (!el) return;
        if (NightOps && NightOps.ASSET_LICENSE_CONFIRMED && NightOps.STREET_TILESET_AUTHOR.trim()) {
            el.textContent = ` • STREET TILES: ${NightOps.STREET_TILESET_AUTHOR.trim()}`;
        } else {
            el.textContent = '';
        }
    }

    /* -----------------------------------------------------------------------
       1. RETRO CONSOLE WEB AUDIO SFX (Synthesized offline, off by default)
       ----------------------------------------------------------------------- */
    let audioCtx = null;
    function playConsoleSfx(kind) {
        if (prefersReducedMotion || sfxMuted || recruiterMode) return;
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!audioCtx) audioCtx = new AC();
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            const t = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            if (kind === 'lock') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(520, t);
                osc.frequency.setValueAtTime(780, t + 0.04);
                gain.gain.setValueAtTime(0.038, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(t);
                osc.stop(t + 0.095);
            } else if (kind === 'confirm') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(440, t);
                osc.frequency.setValueAtTime(660, t + 0.06);
                gain.gain.setValueAtTime(0.055, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(t);
                osc.stop(t + 0.15);
            } else if (kind === 'error') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(170, t);
                osc.frequency.linearRampToValueAtTime(110, t + 0.12);
                gain.gain.setValueAtTime(0.045, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(t);
                osc.stop(t + 0.15);
            }
        } catch (_) {}
    }

    /* -----------------------------------------------------------------------
       2. TOAST & CLIPBOARD HELPERS
       ----------------------------------------------------------------------- */
    let toastTimer = null;
    function showToast(msg, isError = false) {
        const el = document.getElementById('toast');
        const label = document.getElementById('toast-message');
        if (!el || !label) return;
        label.textContent = msg;
        el.classList.toggle('is-error', Boolean(isError));
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
    }

    let copyBtnTimer = null;
    function copyEmail(triggerBtn) {
        const done = () => {
            playConsoleSfx('confirm');
            showToast('EMAIL COPIED TO CLIPBOARD');
            if (triggerBtn) {
                triggerBtn.textContent = 'COPIED! ✓';
                clearTimeout(copyBtnTimer);
                copyBtnTimer = setTimeout(() => {
                    triggerBtn.textContent = 'COPY EMAIL';
                }, 2200);
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(EMAIL).then(done, () => {
                fallbackCopy(EMAIL);
                done();
            });
        } else {
            fallbackCopy(EMAIL);
            done();
        }
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
    }

    /* -----------------------------------------------------------------------
       3. VISIBILITY-AWARE CANVAS LOOP HELPER
       ----------------------------------------------------------------------- */
    function createVisibilityLoop(targetEl, onFrame) {
        let rafId = null;
        let isVisible = true;
        let lastTs = performance.now();

        function tick(now) {
            if (document.hidden || !isVisible || recruiterMode) {
                rafId = null;
                return;
            }
            const dt = Math.min((now - lastTs) / 1000, 0.05);
            lastTs = now;
            onFrame(dt, now);
            if (!prefersReducedMotion && !recruiterMode) {
                rafId = requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        function start() {
            if (rafId !== null || document.hidden || !isVisible || recruiterMode) return;
            lastTs = performance.now();
            rafId = requestAnimationFrame(tick);
        }

        function stop() {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        if ('IntersectionObserver' in window && targetEl) {
            const io = new IntersectionObserver((entries) => {
                isVisible = entries.some((e) => e.isIntersecting);
                if (isVisible && !recruiterMode) start();
                else stop();
            }, { threshold: 0.01 });
            io.observe(targetEl);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop();
            else if (isVisible && !recruiterMode) start();
        });

        onViewModeChange((isRecruiter) => {
            if (isRecruiter) stop();
            else if (prefersReducedMotion) onFrame(0, performance.now());
            else start();
        });

        return { start, stop, renderOnce: () => onFrame(0, performance.now()) };
    }

    /* -----------------------------------------------------------------------
       4. HERO BLUEPRINT SIGNAL ARCS & MOVEABLE FURNACEHEART HARBOR STAGE
       ----------------------------------------------------------------------- */
    function initRadarBackdrop() {
        const canvas = document.getElementById('radar-canvas');
        const section = document.getElementById('briefing');
        if (!canvas || !section) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const PIXEL = 8;
        let cols = 0;
        let rows = 0;
        let angle = 0;
        let wfElapsed = 0;
        let lastWfFrame = -1;

        function resize() {
            if (nightMode && Warfield) {
                canvas.width = Warfield.WIDTH;
                canvas.height = Warfield.HEIGHT;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.imageSmoothingEnabled = false;
                lastWfFrame = -1;
                return;
            }
            const rect = section.getBoundingClientRect();
            const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
            cols = Math.max(40, Math.ceil(rect.width / PIXEL));
            rows = Math.max(30, Math.ceil(rect.height / PIXEL));
            canvas.width = cols * dpr;
            canvas.height = rows * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });

        const beacons = [
            { rx: 0.12, ry: 0.18, p: 0.5 },
            { rx: 0.88, ry: 0.22, p: 1.8 },
            { rx: 0.92, ry: 0.78, p: 3.1 },
            { rx: 0.08, ry: 0.82, p: 4.3 }
        ];

        const loop = createVisibilityLoop(section, (dt) => {
            if (nightMode && Warfield) {
                if (!prefersReducedMotion) wfElapsed += dt;
                const frameIdx = prefersReducedMotion
                    ? 0
                    : Math.floor(wfElapsed * Warfield.FPS) % Warfield.LOOP_FRAMES;
                if (frameIdx === lastWfFrame && dt > 0) return;
                lastWfFrame = frameIdx;
                if (canvas.width !== Warfield.WIDTH || canvas.height !== Warfield.HEIGHT) {
                    canvas.width = Warfield.WIDTH;
                    canvas.height = Warfield.HEIGHT;
                    ctx.setTransform(1, 0, 0, 1, 0, 0);
                }
                Warfield.renderFrame(ctx, frameIdx, {
                    reducedMotion: prefersReducedMotion,
                    isMobile: window.innerWidth < 640
                });
                return;
            }

            if (!prefersReducedMotion) angle = (angle + dt * 0.48) % (Math.PI * 2);
            ctx.clearRect(0, 0, cols, rows);

            const cx = Math.floor(cols * 0.75);
            const cy = Math.floor(rows * 0.48);
            const maxR = Math.floor(Math.min(cols, rows) * 0.46);

            ctx.fillStyle = 'rgba(229, 168, 35, 0.20)';
            [0.34, 0.64, 0.96].forEach((f) => {
                const r = Math.max(5, Math.floor(maxR * f));
                for (let a = 0; a < 56; a++) {
                    const th = (a / 56) * Math.PI * 2;
                    ctx.fillRect(Math.floor(cx + Math.cos(th) * r), Math.floor(cy + Math.sin(th) * r), 1, 1);
                }
            });

            ctx.fillStyle = 'rgba(51, 85, 107, 0.16)';
            for (let x = 2; x < cols - 2; x += 4) ctx.fillRect(x, cy, 1, 1);
            for (let y = 2; y < rows - 2; y += 4) ctx.fillRect(cx, y, 1, 1);

            for (let trail = 0; trail < 4; trail++) {
                const a = angle - trail * 0.07;
                ctx.fillStyle = `rgba(194, 65, 12, ${0.22 - trail * 0.045})`;
                for (let r = 3; r < maxR; r += 2) {
                    ctx.fillRect(Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r), 1, 1);
                }
            }

            beacons.forEach((b, i) => {
                const bx = Math.floor(b.rx * cols);
                const by = Math.floor(b.ry * rows);
                const pulse = Math.sin(angle * 2 + b.p) > 0.15;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(194, 65, 12, 0.42)' : 'rgba(51, 85, 107, 0.42)';
                ctx.fillRect(bx - 1, by, 3, 1);
                ctx.fillRect(bx, by - 1, 1, 3);
                if (pulse || prefersReducedMotion) {
                    ctx.fillStyle = 'rgba(194, 65, 12, 0.8)';
                    ctx.fillRect(bx, by, 1, 1);
                }
            });
        });

        onThemeChange(() => {
            resize();
            if (!recruiterMode) loop.renderOnce();
        });
        window.addEventListener('orientationchange', resize, { passive: true });

        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    function initCombatMechCanvas() {
        const canvas = document.getElementById('mech-canvas');
        const bay = canvas ? canvas.closest('.mech-bay') : null;
        if (!canvas || !bay) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Logical 320x240 pixel scene scaled cleanly by integer DPR (capped at 2)
        const W = 320;
        const H = 240;
        function syncCanvasScale() {
            const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
        }
        syncCanvasScale();
        window.addEventListener('resize', syncCanvasScale, { passive: true });

        const FRAME_W = MECH_FRAME_W;
        const FRAME_H = MECH_FRAME_H;
        const SHEETS = MECH_SHEETS;

        let facing = 'sw';
        let streetFacing = 'e';
        let streetScrollX = 0;
        let streetVel = 0;
        let ctaHover = false;
        let marchLocked = false;
        let animTime = 0;
        let sceneTime = 0;
        let loopRef = null;

        // Deterministic rain drops & wet street ripples for Night Ops hero
        const raindrops = Array.from({ length: 110 }, (_, i) => ({
            x: (i * 37) % W,
            y: (i * 53) % H,
            vx: 28 + (i % 4) * 8,
            vy: 175 + (i % 5) * 26,
            len: 5 + (i % 3) * 2
        }));
        const ripples = Array.from({ length: 8 }, (_, i) => ({
            x: 24 + ((i * 41) % (W - 48)),
            y: 206 + (i % 4) * 8,
            phase: (i * 0.17) % 1
        }));

        ['idle-s', 'idle-sw', 'idle-se', 'idle-e', 'idle-w', 'walk-s', 'walk-sw', 'walk-se', 'walk-e', 'walk-w'].forEach(loadMechSheet);
        mechSheetCallbacks.push(() => {
            if (loopRef && (prefersReducedMotion || recruiterMode)) loopRef.renderOnce();
        });

        window.addEventListener('orientationchange', syncCanvasScale, { passive: true });
        onThemeChange((isNight) => {
            if (isNight) preloadAllMechDirections();
            syncModeLabel();
            if (loopRef && prefersReducedMotion && !recruiterMode) loopRef.renderOnce();
        });
        mechFlightState.listeners.push(() => {
            syncModeLabel();
            if (loopRef && prefersReducedMotion && !recruiterMode) loopRef.renderOnce();
        });

        const BARGE_W = 172;
        const BARGE_MIN_X = 8;
        const BARGE_MAX_X = W - BARGE_W - 8;
        const platform = {
            x: 126,
            vx: 0,
            steerDir: 0,
            autoDir: -1,
            userControlled: false,
            manualCooldown: 0
        };

        const ships = [
            // Heavy Olive-Drab Armored Dropship cruising overhead
            { id: 'dropship', x: 18, y: 118, w: 58, h: 18, vx: 14, baseSpeed: 14, dir: 1, boost: 0, kind: 'dropship' },
            // Steel-Blue Tactical Recon Gunship flying counter-patrol
            { id: 'gunship', x: 248, y: 142, w: 38, h: 12, vx: -19, baseSpeed: 19, dir: -1, boost: 0, kind: 'gunship' }
        ];

        const drag = {
            active: false,
            target: null,
            pointerId: null,
            startCanvasX: 0,
            startClientX: 0,
            startClientY: 0,
            gestureLocked: null, // 'h' | 'v' | null for mobile scroll safety
            offsetX: 0,
            moved: false,
            lastCanvasX: 0
        };

        const modeLabel = document.getElementById('mech-mode-label');
        const marchBtn = document.getElementById('barge-march-btn');
        function syncModeLabel() {
            if (!prefersReducedMotion && mechFlightState.location !== 'hero') {
                if (modeLabel) {
                    modeLabel.textContent = mechFlightState.location === 'flying' ? 'AIRBORNE // MISSIONS' : 'DEPLOYED // BAY 02';
                    modeLabel.style.color = nightMode ? '#7ce0ff' : '#c2410c';
                }
                return;
            }
            if (nightMode) {
                const walking = ctaHover || marchLocked || Math.abs(streetVel) > 6 || platform.steerDir !== 0 || (drag.active && drag.moved);
                if (modeLabel) {
                    modeLabel.textContent = walking ? 'STREET PATROL' : 'NIGHT WATCH';
                    modeLabel.style.color = walking ? '#ff7b82' : '#ffd3ad';
                }
                if (marchBtn) {
                    marchBtn.classList.toggle('active', marchLocked);
                    marchBtn.setAttribute('aria-pressed', String(marchLocked));
                }
                return;
            }
            const isMoving = Math.abs(platform.vx) > 6 || platform.steerDir !== 0 || (drag.active && drag.target === 'platform');
            const marching = ctaHover || marchLocked || isMoving;
            if (modeLabel) {
                modeLabel.textContent = isMoving ? 'CRAWLER TRANSIT' : (marching ? 'WEAPONS HOT' : 'FOB STANDBY');
                modeLabel.style.color = marching ? '#c2410c' : '#223b4d';
            }
            if (marchBtn) {
                marchBtn.classList.toggle('active', marchLocked);
                marchBtn.setAttribute('aria-pressed', String(marchLocked));
            }
        }

        const heroSec = document.getElementById('briefing');
        if (heroSec) {
            heroSec.addEventListener('pointermove', (e) => {
                if (drag.active || platform.steerDir !== 0) return;
                const r = heroSec.getBoundingClientRect();
                const nx = (e.clientX - r.left) / Math.max(1, r.width);
                const next = nx < 0.42 ? 'sw' : (nx > 0.72 ? 'se' : 's');
                if (next !== facing) {
                    facing = next;
                    if (loopRef && prefersReducedMotion) loopRef.renderOnce();
                }
            }, { passive: true });
        }

        const startBtn = document.getElementById('start-mission-cta');
        if (startBtn) {
            const setHover = (on) => {
                ctaHover = on;
                if (on) {
                    setMechEmotion('surprised', { duration: 1800 });
                    playConsoleSfx('lock');
                }
                syncModeLabel();
            };
            startBtn.addEventListener('mouseenter', () => setHover(true));
            startBtn.addEventListener('mouseleave', () => setHover(false));
            startBtn.addEventListener('focus', () => setHover(true));
            startBtn.addEventListener('blur', () => setHover(false));
        }

        const stageWrap = document.getElementById('mech-stage-trigger');
        function toCanvasCoords(e) {
            const r = canvas.getBoundingClientRect();
            return {
                x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
                y: ((e.clientY - r.top) / Math.max(1, r.height)) * H
            };
        }

        function nudgePlatform(deltaPx) {
            if (nightMode) {
                streetScrollX += deltaPx * 1.4;
                streetFacing = deltaPx < 0 ? 'w' : 'e';
                streetVel = deltaPx * 2.2;
                syncModeLabel();
                if (loopRef && prefersReducedMotion) loopRef.renderOnce();
                return;
            }
            platform.x = Math.max(BARGE_MIN_X, Math.min(BARGE_MAX_X, platform.x + deltaPx));
            platform.userControlled = true;
            platform.manualCooldown = 5;
            facing = deltaPx < 0 ? 'sw' : 'se';
            syncModeLabel();
            if (loopRef && prefersReducedMotion) loopRef.renderOnce();
        }

        if (stageWrap) {
            stageWrap.addEventListener('pointerdown', (e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                const pt = toCanvasCoords(e);
                drag.active = true;
                drag.pointerId = e.pointerId;
                drag.startCanvasX = pt.x;
                drag.startClientX = e.clientX;
                drag.startClientY = e.clientY;
                drag.gestureLocked = e.pointerType === 'mouse' ? 'h' : null;
                drag.lastCanvasX = pt.x;
                drag.moved = false;

                if (nightMode) {
                    drag.target = 'street';
                } else {
                    const hitShip = ships.find((s) =>
                        pt.x >= s.x - 10 && pt.x <= s.x + s.w + 10 &&
                        pt.y >= s.y - 16 && pt.y <= s.y + s.h + 10
                    );
                    if (hitShip && pt.y < 194) {
                        drag.target = hitShip;
                        drag.offsetX = pt.x - hitShip.x;
                    } else {
                        drag.target = 'platform';
                        drag.offsetX = pt.x - platform.x;
                        platform.userControlled = true;
                        platform.manualCooldown = 6;
                    }
                }

                stageWrap.classList.add('is-dragging');
                if (e.pointerType === 'mouse') {
                    try { stageWrap.setPointerCapture(e.pointerId); } catch (_) {}
                }
            });

            stageWrap.addEventListener('pointermove', (e) => {
                if (!drag.active || e.pointerId !== drag.pointerId) return;
                // Horizontal-only touch gesture handling so vertical page scroll is never blocked
                if (!drag.gestureLocked) {
                    const adx = Math.abs(e.clientX - drag.startClientX);
                    const ady = Math.abs(e.clientY - drag.startClientY);
                    if (adx < 5 && ady < 5) return;
                    if (ady > adx) {
                        drag.active = false;
                        drag.target = null;
                        stageWrap.classList.remove('is-dragging');
                        return;
                    }
                    drag.gestureLocked = 'h';
                    try { stageWrap.setPointerCapture(e.pointerId); } catch (_) {}
                }

                const pt = toCanvasCoords(e);
                const dxMove = pt.x - drag.lastCanvasX;
                if (Math.abs(pt.x - drag.startCanvasX) > 3) drag.moved = true;

                if (drag.target === 'street') {
                    // Dragging canvas horizontally scrolls the street and turns Furnaceheart in the walking direction
                    streetScrollX -= dxMove * 1.35;
                    streetVel = -dxMove * 16;
                    if (Math.abs(dxMove) > 0.35) streetFacing = dxMove > 0 ? 'w' : 'e';
                } else if (drag.target === 'platform') {
                    const nextX = Math.max(BARGE_MIN_X, Math.min(BARGE_MAX_X, pt.x - drag.offsetX));
                    platform.vx = (nextX - platform.x) * 14;
                    platform.x = nextX;
                    platform.manualCooldown = 6;
                    if (Math.abs(dxMove) > 0.4) facing = dxMove < 0 ? 'sw' : 'se';
                } else if (drag.target) {
                    drag.target.x = pt.x - drag.offsetX;
                    if (Math.abs(dxMove) > 0.4) {
                        drag.target.dir = dxMove >= 0 ? 1 : -1;
                        drag.target.boost = Math.min(36, Math.abs(dxMove) * 10);
                    }
                }
                drag.lastCanvasX = pt.x;
                syncModeLabel();
                if (loopRef && prefersReducedMotion) loopRef.renderOnce();
            });

            const finishDrag = (e) => {
                if (!drag.active) return;
                const wasClick = !drag.moved;
                const wasShip = drag.target && drag.target !== 'platform' && drag.target !== 'street';
                drag.active = false;
                drag.target = null;
                drag.gestureLocked = null;
                stageWrap.classList.remove('is-dragging');
                try { if (e && e.pointerId != null) stageWrap.releasePointerCapture(e.pointerId); } catch (_) {}

                if (wasClick) {
                    if (wasShip) {
                        ships.forEach((s) => { s.dir *= -1; s.boost = 28; });
                        setMechEmotion('suspicious', { duration: 2200, force: true });
                        playConsoleSfx('lock');
                    } else {
                        marchLocked = !marchLocked;
                        if (marchLocked) {
                            mechEmotionState.manual = false;
                            setMechEmotion('angry', { duration: 1500, force: true });
                        } else {
                            setMechEmotion('surprised', { duration: 1800, force: true });
                        }
                        playConsoleSfx(marchLocked ? 'confirm' : 'lock');
                    }
                }
                syncModeLabel();
            };

            stageWrap.addEventListener('pointerup', finishDrag);
            stageWrap.addEventListener('pointercancel', finishDrag);

            stageWrap.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    nudgePlatform(-18);
                    playConsoleSfx('lock');
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    nudgePlatform(18);
                    playConsoleSfx('lock');
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    marchLocked = !marchLocked;
                    syncModeLabel();
                    playConsoleSfx(marchLocked ? 'confirm' : 'lock');
                }
            });
        }

        function bindHoldSteer(btnId, dir) {
            const btn = document.getElementById(btnId);
            if (!btn) return;
            const startHold = (e) => {
                if (e) e.preventDefault();
                platform.steerDir = dir;
                platform.userControlled = true;
                platform.manualCooldown = 6;
                facing = dir < 0 ? 'sw' : 'se';
                mechEmotionState.manual = false;
                setMechEmotion(dir < 0 ? 'afraid' : 'angry', { duration: 1600, force: true });
                btn.classList.add('active');
                syncModeLabel();
                if (prefersReducedMotion) nudgePlatform(dir * 18);
                playConsoleSfx('lock');
            };
            const stopHold = () => {
                if (platform.steerDir === dir) platform.steerDir = 0;
                btn.classList.remove('active');
                syncModeLabel();
            };
            btn.addEventListener('pointerdown', startHold);
            btn.addEventListener('pointerup', stopHold);
            btn.addEventListener('pointerleave', stopHold);
            btn.addEventListener('pointercancel', stopHold);
            btn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    nudgePlatform(dir * 18);
                    playConsoleSfx('lock');
                }
            });
        }
        bindHoldSteer('barge-left-btn', -1);
        bindHoldSteer('barge-right-btn', 1);

        if (marchBtn) {
            marchBtn.addEventListener('click', () => {
                marchLocked = !marchLocked;
                if (marchLocked) mechEmotionState.manual = false;
                syncModeLabel();
                playConsoleSfx(marchLocked ? 'confirm' : 'lock');
            });
        }

        // Automatic Emotion Switcher + Neural Chip Telemetry Sync (zero manual buttons needed!)
        const moodPillEl = document.getElementById('mech-mood-pill');
        const chipPillEl = document.getElementById('mech-chip-pill');
        const emoHintEl = document.getElementById('mech-emotion-hint');
        const MOOD_HINTS = {
            neutral: 'Standby watch',
            smug: 'Confident · Systems optimal',
            suspicious: 'Scanning perimeter',
            surprised: 'Alert spike!',
            angry: 'Combat ready',
            afraid: 'Caution · Hazard near',
            pained: 'Armor impact!',
            sad: 'Needs forge repair'
        };
        function syncEmotionBarUI() {
            const activeMood = mechEmotionState.mood;
            const meta = MECH_EMOTIONS[activeMood] || MECH_EMOTIONS.neutral;
            if (moodPillEl) {
                moodPillEl.textContent = `MOOD: ${meta.label}`;
                moodPillEl.style.borderColor = meta.border;
                moodPillEl.style.color = meta.color;
            }
            if (chipPillEl) {
                chipPillEl.textContent = mechFlightState.aiUpgraded
                    ? 'CHIP: MK-II · AI v2.0 ✓'
                    : (mechFlightState.isUpgrading ? `FLASHING AI ${Math.round(mechFlightState.aiProgress)}%` : 'CHIP: MK-I · AI v1.0');
                chipPillEl.classList.toggle('is-upgraded', mechFlightState.aiUpgraded);
            }
            if (emoHintEl) {
                emoHintEl.textContent = MOOD_HINTS[activeMood] || 'Auto-cycling expressions';
            }
            if (prefersReducedMotion && loopRef) loopRef.renderOnce();
        }
        mechEmotionState.listeners.push(syncEmotionBarUI);
        mechFlightState.listeners.push(syncEmotionBarUI);
        syncEmotionBarUI();

        // Automatic idle emotion cycling (runs smoothly when Furnaceheart is resting in Hero or Mission Hub)
        const AUTO_MOOD_SEQ = ['smug', 'suspicious', 'surprised', 'angry', 'neutral', 'afraid', 'pained', 'sad'];
        let autoMoodCursor = 0;
        if (!prefersReducedMotion) {
            setInterval(() => {
                if (document.hidden || recruiterMode) return;
                // Let live combat, forge repair, upgrade station & warp events keep priority
                if (mechFlightState.location === 'flying') return;
                if (marchLocked || ctaHover || platform.steerDir !== 0) return;
                if (mechEmotionState.until > performance.now()) return;
                const nextMood = AUTO_MOOD_SEQ[autoMoodCursor % AUTO_MOOD_SEQ.length];
                autoMoodCursor++;
                setMechEmotion(nextMood, { duration: 0, manual: false, force: true });
            }, 2800);
        }

        const shipsBtn = document.getElementById('barge-ships-btn');
        if (shipsBtn) {
            shipsBtn.addEventListener('click', () => {
                if (nightMode) {
                    streetFacing = streetFacing === 'e' ? 'w' : 'e';
                    streetVel = streetFacing === 'e' ? 64 : -64;
                    syncModeLabel();
                    playConsoleSfx('confirm');
                    if (prefersReducedMotion && loopRef) loopRef.renderOnce();
                    return;
                }
                ships.forEach((s) => {
                    s.dir *= -1;
                    s.boost = 34;
                });
                playConsoleSfx('confirm');
                if (prefersReducedMotion && loopRef) {
                    ships.forEach((s) => { s.x = ((s.x + s.dir * 26 + 400) % 400) - 60; });
                    loopRef.renderOnce();
                }
            });
        }

        const px = (x, y, w, h, c) => {
            ctx.fillStyle = c;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        };

        function drawWarAirship(s, bobY, time) {
            const sx = Math.round(s.x);
            const sy = Math.round(s.y + bobY);
            const movingRight = s.dir >= 0;
            const flameOn = Math.floor(time * 8) % 2 === 0;

            if (s.kind === 'dropship') {
                // Heavy Olive-Drab Armored Dropship with twin thrust plumes & caution stripe
                const rearX = movingRight ? sx - 10 : sx + s.w;
                px(rearX, sy + 7, 10, 4, flameOn ? '#e5a823' : '#e05315');
                px(rearX + (movingRight ? -6 : 10), sy + 8, 6, 2, 'rgba(255,255,255,0.55)');
                // Tail fin & rotor nacelles
                px(sx + (movingRight ? 4 : s.w - 14), sy - 2, 10, 6, '#3b3e32');
                px(sx + 2, sy + 3, s.w - 4, 10, '#565848');
                px(sx + 6, sy + 5, s.w - 12, 3, '#6d705c');
                // Caution yellow military stencil stripe
                px(sx + 14, sy + 10, 18, 2, '#e5a823');
                // Armored cockpit visor + sensor pod
                const noseX = movingRight ? sx + s.w - 14 : sx + 4;
                px(noseX, sy + 5, 10, 5, '#14181c');
                px(noseX + (movingRight ? 4 : 2), sy + 6, 4, 2, '#6a8899');
                // Underslung tactical cargo pod
                px(sx + 16, sy + 13, 24, 4, '#2b3036');
            } else {
                // Steel-Blue Tactical Recon Gunship
                const rearX = movingRight ? sx - 8 : sx + s.w;
                px(rearX, sy + 4, 8, 3, flameOn ? '#e05315' : '#e5a823');
                px(sx + 2, sy + 2, s.w - 4, 7, '#4c6b7e');
                px(sx + 6, sy, s.w - 12, 3, '#6a8899');
                px(sx + (movingRight ? s.w - 10 : 4), sy + 3, 6, 3, '#14181c');
                // Safety-orange wingtip beacon
                px(sx + 16, sy + 5, 6, 2, '#e05315');
                px(sx + 10, sy + 9, 16, 2, '#223b4d');
            }
        }

        const embers = [
            { ox: 12, phase: 0.0 },
            { ox: 26, phase: 0.35 },
            { ox: 44, phase: 0.68 },
            { ox: 58, phase: 0.18 }
        ];

        loopRef = createVisibilityLoop(bay, (dt) => {
            if (!prefersReducedMotion) {
                sceneTime += dt;
                animTime += dt;
            }

            // NIGHT OPS MODE: 3-Layer Parallax Rainy Cyberpunk Street + Furnaceheart Walk
            if (nightMode && NightOps) {
                if (!prefersReducedMotion) {
                    if (platform.steerDir !== 0) {
                        streetVel = platform.steerDir * 78;
                        streetFacing = platform.steerDir < 0 ? 'w' : 'e';
                        streetScrollX += streetVel * dt;
                    } else if (marchLocked || ctaHover) {
                        const dir = streetFacing === 'w' ? -1 : 1;
                        streetVel = dir * 48;
                        streetScrollX += streetVel * dt;
                    } else if (!(drag.active && drag.target === 'street')) {
                        streetScrollX += streetVel * dt;
                        streetVel *= Math.pow(0.05, dt);
                        if (Math.abs(streetVel) < 0.8) streetVel = 0;
                    }
                }

                NightOps.renderNightStreetHero(ctx, {
                    W, H,
                    scrollX: streetScrollX,
                    time: sceneTime,
                    reducedMotion: prefersReducedMotion,
                    isMobile: window.innerWidth < 640,
                    img: streetTilesImg,
                    raindrops,
                    ripples
                });

                const walking = ctaHover || marchLocked || Math.abs(streetVel) > 6 || platform.steerDir !== 0;
                const dx = Math.round((W - FRAME_W) / 2 + 28);
                const dy = 52;
                const footY = dy + 166;
                const mechInHeroBay = prefersReducedMotion || mechFlightState.location === 'hero';
                if (mechInHeroBay) {
                    // Wet asphalt shadow under boots
                    px(dx + 32, footY - 3, 84, 8, 'rgba(8, 10, 26, 0.56)');
                    px(dx + 40, footY - 5, 68, 12, 'rgba(8, 10, 26, 0.34)');

                    const curMood = getActiveMechEmotion();
                    const showEmotionPose = !walking && (curMood !== 'neutral' || mechEmotionState.manual);
                    const drewEmotion = showEmotionPose
                        ? drawEmotionMechPose(ctx, curMood, dx + FRAME_W / 2, footY + 2, 162, sceneTime, true)
                        : false;

                    if (!drewEmotion) {
                        const desiredKey = `${walking ? 'walk' : 'idle'}-${streetFacing}`;
                        const fallbackKey = `${walking ? 'walk' : 'idle'}-${streetFacing === 'w' ? 'sw' : 'se'}`;
                        const sheet = getReadyMechSheet(desiredKey, fallbackKey);
                        if (sheet) {
                            const frameIdx = prefersReducedMotion
                                ? 0
                                : Math.floor(animTime * sheet.fps) % sheet.frames;
                            ctx.drawImage(sheet.img, frameIdx * FRAME_W, 0, FRAME_W, FRAME_H, dx, dy, FRAME_W, FRAME_H);
                        }
                        if (curMood !== 'neutral') {
                            drawPixelEmoteBubble(ctx, curMood, dx + FRAME_W / 2, dy + 12, sceneTime);
                        }
                    }
                } else {
                    // Glowing cyan holographic launch pad ring while Furnaceheart is airborne/in Missions
                    const pulse = Math.floor(sceneTime * 4) % 2 === 0;
                    px(dx + 34, footY - 4, 80, 6, pulse ? 'rgba(54, 173, 217, 0.42)' : 'rgba(38, 71, 170, 0.32)');
                    px(dx + 46, footY - 2, 56, 2, '#7ce0ff');
                    for (let ly = footY - 64; ly < footY - 4; ly += 8) {
                        px(dx + 52, ly, 2, 4, 'rgba(54, 173, 217, 0.25)');
                        px(dx + 94, ly, 2, 4, 'rgba(54, 173, 217, 0.25)');
                    }
                }
                return;
            }

            if (!prefersReducedMotion) {
                ships.forEach((s) => {
                    if (drag.active && drag.target === s) return;
                    s.boost = Math.max(0, s.boost - dt * 26);
                    const spd = (s.baseSpeed + s.boost) * s.dir;
                    s.x += spd * dt;
                    if (s.dir > 0 && s.x > W + 24) s.x = -s.w - 20;
                    if (s.dir < 0 && s.x < -s.w - 24) s.x = W + 20;
                });

                if (!(drag.active && drag.target === 'platform')) {
                    if (platform.steerDir !== 0) {
                        platform.vx = platform.steerDir * 82;
                        facing = platform.steerDir < 0 ? 'sw' : 'se';
                    } else if (platform.manualCooldown > 0) {
                        platform.manualCooldown = Math.max(0, platform.manualCooldown - dt);
                        platform.vx *= Math.pow(0.06, dt);
                        if (Math.abs(platform.vx) < 0.8) platform.vx = 0;
                    } else {
                        platform.vx = platform.autoDir * 10;
                        if (platform.x <= 84) platform.autoDir = 1;
                        if (platform.x >= 134) platform.autoDir = -1;
                    }
                    const nextX = platform.x + platform.vx * dt;
                    if (nextX <= BARGE_MIN_X || nextX >= BARGE_MAX_X) {
                        platform.x = Math.max(BARGE_MIN_X, Math.min(BARGE_MAX_X, nextX));
                        platform.vx = 0;
                    } else {
                        platform.x = nextX;
                    }
                }
            }

            const isMovingFast = Math.abs(platform.vx) > 16 || platform.steerDir !== 0 || (drag.active && drag.target === 'platform');
            const marching = ctaHover || marchLocked || isMovingFast;
            const mistShift = prefersReducedMotion ? 0 : Math.floor((sceneTime * 10) % 320);
            const beaconOn = Math.floor(sceneTime * (marching ? 5 : 2)) % 2 === 0;
            const crawlerVibY = (!prefersReducedMotion && isMovingFast) ? (beaconOn ? -1 : 0) : 0;

            // 1. Overcast Warfront Sky & Battlefield Smoke Plumes
            px(0, 0, W, 82, '#ced9e1');
            px(0, 82, W, 56, '#dce4ea');
            px(0, 138, W, 30, '#e5ebf0');
            for (let x = 0; x < W; x += 8) {
                if ((x + mistShift) % 32 < 16) px(x, 78, 4, 4, '#dce4ea');
                if ((x + mistShift) % 24 < 12) px(x, 134, 4, 4, '#e5ebf0');
            }

            // 2. Distant Fortified Ridge, Bunker Silos & Radar Dish
            px(0, 158, W, 24, '#9aa8b3');
            px(12, 146, 54, 20, '#808f99');
            px(24, 138, 20, 8, '#6e7c85');
            px(92, 126, 6, 44, '#6e7c85');
            px(78, 126, 36, 5, '#808f99');
            // Moving overhead ammo-crane trolley
            const trolleyX = 82 + Math.round((Math.sin(sceneTime * 0.9) * 0.5 + 0.5) * 24);
            px(trolleyX, 131, 8, 4, '#3b3e32');
            px(trolleyX + 3, 135, 2, 10, '#4d5863');
            px(trolleyX, 145, 8, 6, '#e5a823');
            // Distant rising warfront smoke plume on far left
            if (!prefersReducedMotion) {
                for (let i = 0; i < 4; i++) {
                    const p = (sceneTime * 0.35 + i * 0.25) % 1;
                    px(32 + Math.round(p * 18), 136 - Math.round(p * 42), 8 + i * 2, 4, `rgba(110, 124, 133, ${(1 - p) * 0.45})`);
                }
            }

            // 3. Armored Concrete FOB Ground & Heavy Steel Crawler Rail Track
            px(0, 178, W, 28, '#7a8790');
            px(0, 206, W, 34, '#4d575f');
            px(0, 218, W, 6, '#2a3137'); // Steel rail bed
            px(0, 224, W, 16, '#394148');
            for (let rx = 4; rx < W; rx += 20) {
                px(rx, 222, 10, 4, '#14181c'); // Rail ties
            }

            // 4. Patrolling Armored Dropship & Steel-Blue Recon Gunship
            ships.forEach((s, idx) => {
                const airBob = prefersReducedMotion ? 0 : Math.round(Math.sin(sceneTime * 2.6 + idx * 1.9) * 1.8);
                drawWarAirship(s, airBob, sceneTime);
            });

            // 5. Moveable Heavy Armored Rail-Crawler Platform (Olive Drab + Steel-Blue + Caution Stripes)
            const bx = Math.round(platform.x);
            const by = 188 + crawlerVibY;

            // Ground shadow & transit exhaust sparks
            px(bx + 4, 224, BARGE_W - 8, 5, 'rgba(20, 24, 28, 0.48)');
            if (isMovingFast) {
                const trailLeft = platform.vx > 0;
                px(trailLeft ? bx - 12 : bx + BARGE_W, by + 18, 12, 6, beaconOn ? '#e05315' : '#e5a823');
                px(trailLeft ? bx - 22 : bx + BARGE_W + 12, by + 20, 10, 4, 'rgba(255, 255, 255, 0.55)');
            }

            // Chamfered heavy olive-drab & steel-blue armored platform deck
            px(bx + 6, by, BARGE_W - 12, 4, '#7d9ab0');         // Top steel-blue trim
            px(bx + 2, by + 4, BARGE_W - 4, 8, '#565848');      // Olive-drab top armor deck
            px(bx, by + 12, BARGE_W, 4, '#14181c');             // Heavy ink seam
            px(bx + 2, by + 16, BARGE_W - 4, 12, '#3b3e32');    // Main olive armored hull
            // Military yellow/black caution stripe band along lower skirt
            for (let sx = 8; sx < BARGE_W - 14; sx += 16) {
                px(bx + sx, by + 18, 8, 4, '#e5a823');
                px(bx + sx + 8, by + 18, 8, 4, '#14181c');
            }
            // Armored steel-blue bumper blocks & red optical rivets
            px(bx, by + 12, 8, 14, '#33556b');
            px(bx + BARGE_W - 8, by + 12, 8, 14, '#33556b');
            px(bx + 2, by + 15, 3, 3, (marching && beaconOn) ? '#e5a823' : '#c2410c');
            px(bx + BARGE_W - 5, by + 15, 3, 3, (marching && beaconOn) ? '#e5a823' : '#c2410c');

            // Heavy armored crawler treads / rail bogie wheels
            px(bx + 8, by + 28, BARGE_W - 16, 8, '#14181c');
            for (let wx = 14; wx < BARGE_W - 18; wx += 22) {
                px(bx + wx, by + 29, 12, 6, '#4d5863');
                px(bx + wx + 4, by + 31, 4, 2, (isMovingFast && beaconOn) ? '#e5a823' : '#14181c');
            }
            // Deck armor tie-down bollards
            for (let ox = 10; ox < BARGE_W - 8; ox += 24) {
                px(bx + ox, by - 4, 4, 4, '#14181c');
            }

            const dx = bx + Math.floor((BARGE_W - FRAME_W) / 2);
            const dy = by - 157;
            const footY = dy + 166;
            const mechInHeroBay = prefersReducedMotion || mechFlightState.location === 'hero';
            if (mechInHeroBay) {
                const shadowW = marching && beaconOn ? 78 : 84;
                px(dx + Math.floor((FRAME_W - shadowW) / 2), footY - 2, shadowW, 6, 'rgba(20, 24, 28, 0.46)');
                px(dx + Math.floor((FRAME_W - shadowW + 16) / 2), footY - 4, shadowW - 16, 10, 'rgba(20, 24, 28, 0.3)');

                const curMood = getActiveMechEmotion();
                const showEmotionPose = !marching && (curMood !== 'neutral' || mechEmotionState.manual);
                const drewEmotion = showEmotionPose
                    ? drawEmotionMechPose(ctx, curMood, dx + FRAME_W / 2, footY + 2, 162, sceneTime, true)
                    : false;

                if (!drewEmotion) {
                    const key = `${marching ? 'walk' : 'idle'}-${facing}`;
                    const sheet = getReadyMechSheet(key, 'idle-sw');
                    if (sheet) {
                        const frameIdx = prefersReducedMotion
                            ? 0
                            : Math.floor(animTime * sheet.fps) % sheet.frames;
                        ctx.drawImage(
                            sheet.img,
                            frameIdx * FRAME_W, 0, FRAME_W, FRAME_H,
                            dx, dy, FRAME_W, FRAME_H
                        );
                    }
                    if (curMood !== 'neutral') {
                        drawPixelEmoteBubble(ctx, curMood, dx + FRAME_W / 2, dy + 12, sceneTime);
                    }
                }
            } else {
                px(dx + 38, footY - 3, 72, 4, beaconOn ? 'rgba(229, 168, 35, 0.65)' : 'rgba(194, 65, 12, 0.45)');
            }

            if (!prefersReducedMotion) {
                embers.forEach((em) => {
                    const prog = (sceneTime * (marching ? 0.9 : 0.45) + em.phase) % 1;
                    const ex = dx + 62 + em.ox + Math.round(Math.sin(prog * 6) * 4);
                    const ey = dy + 42 - Math.round(prog * 36);
                    if (marching) {
                        px(ex, ey, 4, 4, prog < 0.45 ? '#e5a823' : '#c2410c');
                    } else {
                        px(ex, ey, 4, 4, 'rgba(255, 255, 255, 0.65)');
                    }
                });
            }
        });

        syncModeLabel();
        if (prefersReducedMotion || recruiterMode) loopRef.renderOnce();
        else loopRef.start();
    }

    /* -----------------------------------------------------------------------
       4B. NIGHT OPS PATROL STRIP & SECTOR 03 PATROL REPAIR GARAGE ABOVE #opensource
       ----------------------------------------------------------------------- */
    function initPatrolStrip() {
        const strip = document.getElementById('night-patrol-strip');
        const canvas = document.getElementById('patrol-canvas');
        const recallBtn = document.getElementById('allied-repair-btn');
        if (!strip || !canvas || !NightOps) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const H = 112;
        let W = 960;
        let mechX = 160;
        let mechDir = 1;
        let patrolTime = 0;

        // Patrol strip garage state: 'patrol' | 'recalling' | 'repairing'
        let mode = 'patrol';
        let hullPct = 82;
        let repairTimer = 0;
        let cooldown = 0;
        let manualRecall = false;

        const patrolSprites = {
            e: { src: './assets/mech/furnaceheart-patrol-e.webp', frames: 14, fps: 12, img: null, ready: false },
            w: { src: './assets/mech/furnaceheart-patrol-w.webp', frames: 9,  fps: 11, img: null, ready: false }
        };

        let spritesRequested = false;
        function loadPatrolSprites() {
            if (spritesRequested) return;
            spritesRequested = true;
            Object.values(patrolSprites).forEach((sp) => {
                const im = new Image();
                im.decoding = 'async';
                im.onload = () => {
                    sp.ready = true;
                    if (nightMode && !recruiterMode) renderFrame(0);
                };
                im.src = sp.src;
                sp.img = im;
            });
        }

        function getBayStopX() {
            return Math.round(W / 2 - 25);
        }

        function syncPatrolButton() {
            if (!recallBtn) return;
            if (mode === 'repairing') recallBtn.textContent = 'WELDING PATROL MECH...';
            else if (mode === 'recalling') recallBtn.textContent = 'PATROL INBOUND...';
            else recallBtn.textContent = 'DOCK PATROL STRIP';
        }

        function resize() {
            const rect = strip.getBoundingClientRect();
            const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
            W = Math.max(320, Math.ceil(rect.width || window.innerWidth));
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
            if (prefersReducedMotion || mode === 'repairing') {
                mechX = getBayStopX();
            } else {
                mechX = Math.max(12, Math.min(W - 62, mechX));
            }
        }

        function renderFrame(dt) {
            if (!nightMode || recruiterMode) return;
            const bayX = getBayStopX();

            if (!prefersReducedMotion && dt > 0) {
                patrolTime += dt;
                if (cooldown > 0) cooldown = Math.max(0, cooldown - dt);

                if (mode === 'repairing') {
                    mechX = bayX;
                    repairTimer += dt;
                    hullPct = Math.min(100, hullPct + dt * 15);
                    if (repairTimer >= 2.5 && hullPct >= 100) {
                        mode = 'patrol';
                        repairTimer = 0;
                        cooldown = 7.0;
                        if (manualRecall) {
                            manualRecall = false;
                            playConsoleSfx('confirm');
                            showToast('SECTOR 03 PATROL GARAGE // MECH SERVICED 100%');
                        }
                    }
                    syncPatrolButton();
                } else if (mode === 'recalling') {
                    const diff = bayX - mechX;
                    if (Math.abs(diff) <= 4) {
                        mechX = bayX;
                        mode = 'repairing';
                        repairTimer = 0;
                        if (hullPct >= 98) hullPct = 74;
                        playConsoleSfx('confirm');
                    } else {
                        mechDir = diff > 0 ? 1 : -1;
                        mechX += mechDir * 112 * dt;
                    }
                    syncPatrolButton();
                } else {
                    mechX += mechDir * 48 * dt;
                    hullPct = Math.max(72, hullPct - dt * 1.15);
                    if (mechX >= W - 62) {
                        mechX = W - 62;
                        mechDir = -1;
                    } else if (mechX <= 12) {
                        mechX = 12;
                        mechDir = 1;
                    }
                    if (cooldown <= 0 && hullPct < 94 && Math.abs(mechX - bayX) <= 3.5) {
                        mechX = bayX;
                        mode = 'repairing';
                        repairTimer = 0;
                    }
                    syncPatrolButton();
                }
            }

            const sp = mechDir >= 0 ? patrolSprites.e : patrolSprites.w;
            NightOps.renderPatrolStrip(ctx, {
                W, H,
                time: patrolTime,
                reducedMotion: prefersReducedMotion,
                img: streetTilesImg,
                mechX,
                mechDir,
                mechImg: sp.ready ? sp.img : null,
                mechFrames: sp.frames,
                mechFps: sp.fps,
                isRepairing: mode === 'repairing',
                hullPct
            });
        }

        if (recallBtn) {
            recallBtn.addEventListener('click', () => {
                if (prefersReducedMotion) {
                    hullPct = 100;
                    mechX = getBayStopX();
                    syncPatrolButton();
                    renderFrame(0);
                    return;
                }
                if (mode === 'repairing') return;
                manualRecall = true;
                if (hullPct >= 96) hullPct = 74;
                mode = 'recalling';
                cooldown = 0;
                playConsoleSfx('lock');
                syncPatrolButton();
                if (nightMode && !recruiterMode) loop.start();
            });
        }

        const loop = createVisibilityLoop(strip, (dt) => {
            if (!nightMode) {
                loop.stop();
                return;
            }
            renderFrame(dt);
        });

        function syncPatrol() {
            if (nightMode && !recruiterMode) {
                loadPatrolSprites();
                resize();
                syncPatrolButton();
                if (prefersReducedMotion) renderFrame(0);
                else loop.start();
            } else {
                loop.stop();
            }
        }

        window.addEventListener('resize', () => {
            if (nightMode && !recruiterMode) {
                resize();
                if (prefersReducedMotion) renderFrame(0);
            }
        }, { passive: true });
        window.addEventListener('orientationchange', () => {
            if (nightMode && !recruiterMode) {
                resize();
                if (prefersReducedMotion) renderFrame(0);
            }
        }, { passive: true });

        onThemeChange(syncPatrol);
        onViewModeChange(syncPatrol);
        syncPatrol();
    }

    function initHorizonTrims() {
        if (!NightOps) return;
        const ossTrim = document.getElementById('oss-horizon-trim');
        const footerTrim = document.getElementById('footer-horizon-trim');
        const drawAll = () => {
            if (!nightMode || recruiterMode) return;
            if (ossTrim) NightOps.renderHorizonTrim(ossTrim, streetTilesImg);
            if (footerTrim) NightOps.renderHorizonTrim(footerTrim, streetTilesImg);
        };
        onThemeChange(drawAll);
        onViewModeChange(drawAll);
        window.addEventListener('resize', drawAll, { passive: true });
        window.addEventListener('orientationchange', drawAll, { passive: true });
        drawAll();
    }

    /* -----------------------------------------------------------------------
       5. HERO DIALOGUE TYPEWRITER (Click-to-reveal + Reduced-motion safe)
       ----------------------------------------------------------------------- */
    function initHeroTypewriter() {
        const el = document.getElementById('hero-typewriter');
        const box = document.getElementById('hero-dialogue-box');
        if (!el) return;
        const fullText = el.textContent.replace(/\s+/g, ' ').trim();
        el.setAttribute('aria-label', fullText);
        if (prefersReducedMotion || recruiterMode) {
            el.textContent = fullText;
            return;
        }

        let idx = 0;
        let timer = null;
        let done = false;

        function render(n, withCursor) {
            el.textContent = fullText.slice(0, n);
            if (withCursor) {
                const cur = document.createElement('span');
                cur.className = 'blink-cursor';
                cur.setAttribute('aria-hidden', 'true');
                el.appendChild(cur);
            }
        }

        function finish() {
            clearTimeout(timer);
            done = true;
            render(fullText.length, true);
        }

        function step() {
            if (done || recruiterMode) return;
            idx++;
            if (idx >= fullText.length) {
                finish();
                return;
            }
            render(idx, true);
            const ch = fullText[idx - 1];
            const delay = (ch === '.' || ch === '!') ? 180 : (ch === ',' ? 95 : 24);
            timer = setTimeout(step, delay);
        }

        render(0, true);
        timer = setTimeout(step, 260);

        onViewModeChange((isRecruiter) => {
            if (!done) finish();
        });

        if (box) {
            box.addEventListener('click', finish);
            box.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    finish();
                }
            });
        }
    }

    /* -----------------------------------------------------------------------
       6. DATA-DRIVEN RENDERERS (Single Source: PORTFOLIO_DATA)
       ----------------------------------------------------------------------- */
    function getVisibleProjects() {
        return PORTFOLIO_DATA.projects.filter((p) => !p.hidden);
    }

    function resolveLiveUrl(p) {
        if (p.liveUrlKey === 't3-nexora') {
            return PORTFOLIO_DATA.t3NexoraUrls.alias && PORTFOLIO_DATA.t3NexoraUrls.alias.startsWith('http')
                ? PORTFOLIO_DATA.t3NexoraUrls.alias
                : PORTFOLIO_DATA.t3NexoraUrls.current;
        }
        return p.liveUrl || '';
    }

    function syncPersonJsonLd() {
        const el = document.getElementById('person-jsonld');
        if (el) el.textContent = JSON.stringify(buildPersonJsonLd(PORTFOLIO_DATA.owner), null, 2);
    }

    function syncDossierLinks() {
        const heroBtn = document.getElementById('hero-dossier-cta');
        const commsBtn = document.getElementById('comms-dossier-btn');
        if (RESUME_URL) {
            if (heroBtn) {
                heroBtn.href = RESUME_URL;
                heroBtn.target = '_blank';
                heroBtn.rel = 'noopener noreferrer';
                heroBtn.textContent = 'RÉSUMÉ (PDF) ↗';
            }
            if (commsBtn) {
                commsBtn.href = RESUME_URL;
                commsBtn.textContent = 'RÉSUMÉ (PDF) ↗';
                commsBtn.classList.remove('hidden');
            }
        } else {
            if (heroBtn) {
                heroBtn.href = '#comms';
                heroBtn.removeAttribute('target');
                heroBtn.removeAttribute('rel');
                heroBtn.textContent = 'REQUEST RÉSUMÉ';
            }
            if (commsBtn) commsBtn.classList.add('hidden');
        }
    }

    function renderRecruiterSummary() {
        const host = document.getElementById('recruiter-summary-content');
        if (!host) return;
        const { owner, openSource } = PORTFOLIO_DATA;
        const flagships = getVisibleProjects().filter((p) => p.flagship).slice(0, 3);
        const ossStats = getOssHeadlineStats(openSource);
        const visiblePrs = openSource.pullRequests.filter((pr) => !pr.hidden);

        host.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:18px;border-bottom:2px solid var(--carbon);">
                <div>
                    <span class="section-tag">RECRUITER VIEW • PLAIN SUMMARY</span>
                    <h2 class="font-pixel" style="margin:12px 0 6px;font-size:18px;color:var(--ink);">${owner.name}</h2>
                    <p style="margin:0;font-size:16px;color:var(--ink);">${owner.valueProposition}</p>
                    <p style="margin:6px 0 0;font-size:14px;color:var(--ink-muted);">${owner.role} • ${owner.university} (${owner.cohort}) • ${owner.availability || ''}</p>
                </div>
                <button type="button" data-toggle-view-mode class="tac-btn tac-btn--amber tac-btn--sm">
                    SWITCH TO BLUEPRINT HUD
                </button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;">
                ${RESUME_URL ? `<a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">RÉSUMÉ (PDF) ↗</a>` : ''}
                <a href="mailto:${owner.email}" class="tac-btn tac-btn--steel tac-btn--sm">${owner.email}</a>
                <a href="${owner.github}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">GITHUB (${owner.githubHandle}) ↗</a>
                <a href="${owner.linkedin}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">LINKEDIN ↗</a>
            </div>
            <h3 class="oss-group-title" style="margin-top:24px;">&gt; FLAGSHIP PROJECTS (${flagships.length})</h3>
            <div class="missions-grid">
                ${flagships.map((p, idx) => {
                    const live = resolveLiveUrl(p);
                    const isOrphan = flagships.length % 2 === 1 && idx === flagships.length - 1;
                    return `
                        <article class="tac-panel${isOrphan ? ' mission-card--full' : ''}" style="padding:16px;">
                            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                                <strong style="font-family:var(--font-mono);font-size:16px;color:var(--ink);">${p.title}</strong>
                                <span class="status-pill status-pill--live">${p.status}</span>
                            </div>
                            <p style="margin:8px 0 0;font-size:16px;color:var(--ink-muted);">${p.summary}</p>
                            <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:12px;font-family:var(--font-mono);font-size:13px;font-weight:700;">
                                <a href="#project/${p.slug}" data-case-study="${p.slug}" style="color:var(--red-dark);text-decoration:underline;">DEBRIEF →</a>
                                ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" style="color:var(--cobalt-dark);text-decoration:underline;">LIVE DEMO ↗</a>` : ''}
                                ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--amber-dark);text-decoration:underline;">SOURCE ↗</a>` : ''}
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:24px;margin-bottom:10px;">
                <h3 class="oss-group-title" style="margin:0;">&gt; OPEN-SOURCE PULL REQUESTS</h3>
                <span class="status-pill ${ossStats.mergedCount > 0 ? 'badge-merged' : 'badge-open'}">${ossStats.badgeText}</span>
            </div>
            <div class="oss-list">
                ${visiblePrs.map((pr) => `
                    <div class="oss-row">
                        <div>
                            <a href="${pr.items[0].url}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${pr.repo} — ${pr.items[0].label}</a>
                            ${pr.summary ? `<p class="oss-summary">${pr.summary}</p>` : ''}
                        </div>
                        ${pr.status ? `<span class="status-pill ${getStatusBadgeClass(pr.status)}">${pr.status}</span>` : ''}
                    </div>
                `).join('')}
            </div>
            ${(LANCER_CARD_ENABLED && PORTFOLIO_DATA.lancerFrame) ? `
                <div class="tac-panel" style="padding:16px;margin-top:20px;">
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;">
                        <strong style="font-family:var(--font-mono);font-size:15px;color:var(--ink);">${PORTFOLIO_DATA.lancerFrame.header} (${PORTFOLIO_DATA.lancerFrame.manufacturer})</strong>
                        <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);">${PORTFOLIO_DATA.lancerFrame.tributeNote}</span>
                    </div>
                    <p style="margin:8px 0 0;font-size:15px;color:var(--ink-muted);">${PORTFOLIO_DATA.lancerFrame.metaphorDisclaimer} ${PORTFOLIO_DATA.lancerFrame.howIWork.map((h) => `${h.label} (${h.levelText}): ${h.note}`).join(' · ')}.</p>
                    ${PORTFOLIO_DATA.lancerFrame.coreHabit ? `<p style="margin:6px 0 0;font-size:14px;color:var(--ink);"><strong>${PORTFOLIO_DATA.lancerFrame.coreSystem}:</strong> ${PORTFOLIO_DATA.lancerFrame.coreHabit}</p>` : ''}
                    <p style="margin:10px 0 0;font-family:var(--font-mono);font-size:13px;font-weight:700;">
                        <a href="${PORTFOLIO_DATA.lancerFrame.compconUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--cobalt-dark);text-decoration:underline;">View frame on COMP/CON ↗</a>
                    </p>
                </div>
            ` : ''}
        `;
    }

    function buildBlueprintThumb(kind) {
        if (kind === 'ayu') {
            return `
                <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Architecture diagram of AYU Early Health-Risk Detection: Patient vitals, 7-day baseline, 3-hour trend, and PDF/photo reports flow into a transparent 0 to 100 risk engine generating English and Hindi clinical decision support alerts.">
                    <svg viewBox="0 0 340 190" fill="none">
                        <rect x="6" y="6" width="328" height="178" stroke="#c91e28" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="16" y="24" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">ARCHITECTURE // AYU HEALTH-RISK ENGINE</text>
                        <!-- Multi-Signal Patient Inputs -->
                        <rect x="16" y="38" width="96" height="44" fill="#e8eefc" stroke="#2f4eb3" stroke-width="2" />
                        <text x="64" y="56" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">VITALS + PDF</text>
                        <text x="64" y="70" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">7D BASE · 3H TREND</text>
                        <path d="M112 60 H128" stroke="#15181e" stroke-width="2" />
                        <!-- Transparent 0-100 Scoring Engine -->
                        <rect x="128" y="38" width="94" height="44" fill="#fdebec" stroke="#c91e28" stroke-width="2" />
                        <text x="175" y="56" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">0–100 ENGINE</text>
                        <text x="175" y="70" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">NEWS2 + qSOFA</text>
                        <path d="M222 60 H238" stroke="#15181e" stroke-width="2" />
                        <!-- Bilingual Decision Support Output -->
                        <rect x="238" y="38" width="86" height="44" fill="#dcfce7" stroke="#146c32" stroke-width="2" />
                        <text x="281" y="56" fill="#14532d" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">EN / HI AI</text>
                        <text x="281" y="70" fill="#14532d" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">SMART ALERTS</text>
                        <!-- Lead-time ECG waveform telemetry bar -->
                        <rect x="16" y="98" width="308" height="36" fill="#15181e" />
                        <polyline points="24,116 74,116 86,105 96,127 108,110 118,116 184,116 196,104 206,128 218,108 228,116 316,116"
                            stroke="#4ade80" stroke-width="2" fill="none" />
                        <text x="24" y="108" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">65 MIN MEDIAN HEAD START (55 SYNTHETIC RUNS)</text>
                        <!-- Clinical Disclaimer Bar -->
                        <rect x="16" y="144" width="308" height="26" fill="#fef5e1" stroke="#854d0e" stroke-width="1.5" />
                        <text x="170" y="160" fill="#854d0e" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700" text-anchor="middle">DECISION SUPPORT, NOT DIAGNOSIS · 43 APIs + WS</text>
                    </svg>
                </div>`;
        }
        if (kind === 'touchdown') {
            return `
                <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Physics schematic of the Spring-Damper Touchdown Simulator showing lander mass, gravity vector mg, spring force kx, and damper force cv.">
                    <svg viewBox="0 0 340 190" fill="none">
                        <rect x="6" y="6" width="328" height="178" stroke="#2f4eb3" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="16" y="24" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">SCHEMATIC // SPRING-DAMPER FBD SOLVER</text>
                        <!-- Lander Capsule -->
                        <rect x="52" y="42" width="76" height="40" fill="#fbf8f1" stroke="#15181e" stroke-width="2.5" />
                        <text x="90" y="66" fill="#15181e" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">MASS m</text>
                        <!-- Spring & Damper Struts -->
                        <path d="M72 82 L64 94 L80 104 L64 114 L80 124 L72 136" stroke="#c91e28" stroke-width="2.5" />
                        <line x1="108" y1="82" x2="108" y2="108" stroke="#2f4eb3" stroke-width="2.5" />
                        <rect x="98" y="102" width="20" height="14" stroke="#2f4eb3" stroke-width="2" fill="#e8eefc" />
                        <line x1="108" y1="116" x2="108" y2="136" stroke="#2f4eb3" stroke-width="2.5" />
                        <!-- Landing Ground -->
                        <line x1="28" y1="138" x2="152" y2="138" stroke="#15181e" stroke-width="3" />
                        <!-- Force Vector Readouts -->
                        <rect x="174" y="42" width="146" height="122" fill="#15181e" />
                        <text x="186" y="64" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">F_net = mg - kx - cv</text>
                        <text x="186" y="88" fill="#ff6b73" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">↓ EARTH  9.81 m/s²</text>
                        <text x="186" y="108" fill="#60a5fa" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">↓ MOON   1.62 m/s²</text>
                        <text x="186" y="128" fill="#fbbf24" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">↓ MARS   3.72 m/s²</text>
                        <text x="186" y="152" fill="#4ade80" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">FIXED-STEP · 60 FPS</text>
                    </svg>
                </div>`;
        }
        if (kind === 'llm-pipeline-explorer') {
            return `
                <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Pipeline diagram showing Prompt, Tokenization, Context Assembly, and Output stages.">
                    <svg viewBox="0 0 340 190" fill="none">
                        <rect x="6" y="6" width="328" height="178" stroke="#2f4eb3" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="16" y="24" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">SCHEMATIC // LLM PIPELINE STAGES</text>
                        <g stroke="#15181e" stroke-width="2">
                            <rect x="18" y="64" width="64" height="46" fill="#fbf8f1" />
                            <rect x="98" y="64" width="64" height="46" fill="#fdebec" stroke="#c91e28" />
                            <rect x="178" y="64" width="64" height="46" fill="#e8eefc" stroke="#2f4eb3" />
                            <rect x="258" y="64" width="64" height="46" fill="#fef5e1" stroke="#854d0e" />
                        </g>
                        <path d="M82 87 H96 M162 87 H176 M242 87 H256" stroke="#c91e28" stroke-width="2" />
                        <g font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" text-anchor="middle">
                            <text x="50" y="91" fill="#15181e">PROMPT</text>
                            <text x="130" y="91" fill="#99131c">TOKENS</text>
                            <text x="210" y="91" fill="#1f3685">CONTEXT</text>
                            <text x="290" y="91" fill="#854d0e">OUTPUT</text>
                        </g>
                        <rect x="18" y="136" width="304" height="26" fill="#15181e" />
                        <text x="28" y="153" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">&gt; STAGE_INSPECT: BROWSER // ZERO SETUP</text>
                    </svg>
                </div>`;
        }
        if (kind === 'llm-playground') {
            return `
                <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Console diagram of the Groq API LLM Playground with prompt stream and parameter sliders.">
                    <svg viewBox="0 0 340 190" fill="none">
                        <rect x="6" y="6" width="328" height="178" stroke="#c91e28" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="16" y="24" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">CONSOLE // GROQ API TEACHING DECK</text>
                        <rect x="18" y="40" width="190" height="122" fill="#15181e" stroke="#15181e" stroke-width="2" />
                        <text x="28" y="62" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">PROMPT_IN &gt;_</text>
                        <rect x="28" y="74" width="154" height="7" fill="#2f4eb3" />
                        <rect x="28" y="90" width="128" height="7" fill="#64748b" />
                        <rect x="28" y="106" width="164" height="7" fill="#c91e28" />
                        <rect x="28" y="124" width="98" height="24" fill="#1f242e" stroke="#f0a016" stroke-width="1.5" />
                        <text x="38" y="140" fill="#fbf8f1" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">GROQ STREAM</text>
                        <rect x="220" y="40" width="102" height="122" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                        <text x="230" y="62" fill="#15181e" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">PARAMETERS</text>
                        <rect x="230" y="76" width="80" height="9" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="230" y="76" width="52" height="9" fill="#c91e28" />
                        <rect x="230" y="100" width="80" height="9" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="230" y="100" width="64" height="9" fill="#2f4eb3" />
                        <rect x="230" y="124" width="80" height="9" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="230" y="124" width="42" height="9" fill="#f0a016" />
                    </svg>
                </div>`;
        }
        return `
            <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Dual-mode static site schematic showing Blueprint HUD and plain Recruiter View.">
                <svg viewBox="0 0 340 190" fill="none">
                    <rect x="6" y="6" width="328" height="178" stroke="#15181e" stroke-width="1.5" stroke-dasharray="4 3" />
                    <text x="16" y="24" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">UNIT SPEC // DUAL-MODE STATIC SITE</text>
                    <rect x="18" y="40" width="142" height="122" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                    <rect x="18" y="40" width="142" height="20" fill="#c91e28" />
                    <text x="28" y="54" fill="#fbf8f1" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">BLUEPRINT HUD</text>
                    <circle cx="89" cy="110" r="26" stroke="#2f4eb3" stroke-width="2" stroke-dasharray="3 2" />
                    <rect x="75" y="96" width="28" height="28" fill="#15181e" />
                    <rect x="82" y="103" width="14" height="9" fill="#f0a016" />
                    <rect x="180" y="40" width="142" height="122" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                    <rect x="180" y="40" width="142" height="20" fill="#15181e" />
                    <text x="190" y="54" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">RECRUITER VIEW</text>
                    <rect x="194" y="76" width="104" height="9" fill="#15181e" />
                    <rect x="194" y="96" width="114" height="7" fill="#4a5568" />
                    <rect x="194" y="112" width="90" height="7" fill="#4a5568" />
                    <rect x="194" y="132" width="72" height="16" fill="#2f4eb3" />
                </svg>
            </div>`;
    }

    let setMissionRoboTarget = () => {};

    function syncMissionGridSpan() {
        const grid = document.getElementById('missions-grid');
        const cards = Array.from(document.querySelectorAll('#missions-grid .mission-card'));
        const visible = cards.filter((c) => c.style.display !== 'none');
        const slotClasses = [
            'mission-card--full',
            'mission-slot--tl',
            'mission-slot--tr',
            'mission-slot--bl',
            'mission-slot--br',
            'mission-slot--bottom'
        ];
        cards.forEach((c) => {
            c.classList.remove(...slotClasses);
            c.removeAttribute('data-robo-slot');
        });

        const count = visible.length;
        const roboSpan = count >= 4 ? 2 : 1;
        if (grid) grid.style.setProperty('--robo-span', String(roboSpan));

        if (count === 1) {
            visible[0].classList.add('mission-slot--tl');
            visible[0].setAttribute('data-robo-slot', 'tl');
        } else if (count === 2) {
            visible[0].classList.add('mission-slot--tl');
            visible[0].setAttribute('data-robo-slot', 'tl');
            visible[1].classList.add('mission-slot--tr');
            visible[1].setAttribute('data-robo-slot', 'tr');
        } else if (count === 3) {
            visible[0].classList.add('mission-slot--tl');
            visible[0].setAttribute('data-robo-slot', 'tl');
            visible[1].classList.add('mission-slot--tr');
            visible[1].setAttribute('data-robo-slot', 'tr');
            visible[2].classList.add('mission-slot--bottom', 'mission-card--full');
            visible[2].setAttribute('data-robo-slot', 'bottom');
        } else if (count >= 4) {
            const four = ['tl', 'tr', 'bl', 'br'];
            four.forEach((slot, i) => {
                visible[i].classList.add(`mission-slot--${slot}`);
                visible[i].setAttribute('data-robo-slot', slot);
            });
            for (let i = 4; i < count; i++) {
                visible[i].classList.add('mission-slot--bottom', 'mission-card--full');
                visible[i].setAttribute('data-robo-slot', 'bottom');
            }
        }

        // Toggle lower conduit visibility & active count cleanly when filtered
        const hub = document.getElementById('missions-robo-hub');
        if (hub) {
            hub.querySelectorAll('.robo-conduit--bl, .robo-conduit--br').forEach((el) => {
                el.style.visibility = count >= 4 ? '' : 'hidden';
            });
            const bot = hub.querySelector('.robo-conduit--bottom');
            if (bot) bot.style.visibility = (count === 3 || count >= 5) ? '' : 'hidden';
            if (hub.getAttribute('data-lock') === 'idle') {
                const kickerEl = document.getElementById('missions-robo-kicker');
                if (kickerEl) kickerEl.textContent = `DEPLOYED ARRAY // ${count} UNIT${count === 1 ? '' : 'S'}`;
            }
        }
    }

    function renderMissionsGrid() {
        const grid = document.getElementById('missions-grid');
        if (!grid) return;
        const projects = getVisibleProjects();

        const roboHubMarkup = `
            <aside id="missions-robo-hub" class="missions-robo-hub interactive-only" data-lock="idle" aria-label="Central command mech bay surrounded by deployed projects">
                <span class="robo-conduit robo-conduit--tl" aria-hidden="true"></span>
                <span class="robo-conduit robo-conduit--tr" aria-hidden="true"></span>
                <span class="robo-conduit robo-conduit--bl" aria-hidden="true"></span>
                <span class="robo-conduit robo-conduit--br" aria-hidden="true"></span>
                <span class="robo-conduit robo-conduit--bottom" aria-hidden="true"></span>

                <div class="missions-robo-head">
                    <span style="white-space:nowrap;">FURNACEHEART</span>
                    <span id="missions-robo-badge" class="status-pill status-pill--live">ONLINE</span>
                </div>

                <div id="missions-robo-stage" class="missions-robo-stage" role="button" tabindex="0"
                    aria-label="Launch Furnaceheart aerial tour across all deployed missions">
                    <canvas id="missions-robo-canvas" width="180" height="240" aria-hidden="true"></canvas>
                </div>

                <div class="missions-robo-side">
                    <div class="missions-robo-readout" aria-live="polite">
                        <span id="missions-robo-kicker" class="missions-robo-kicker">DEPLOYED ARRAY // ${projects.length} UNITS</span>
                        <span id="missions-robo-target" class="missions-robo-target">Hover any mission card to fly Furnaceheart there</span>
                    </div>

                    <button id="missions-robo-pulse-btn" type="button" class="tac-btn tac-btn--cobalt tac-btn--sm">
                        FLY TO EVERY MISSION
                    </button>
                </div>
            </aside>
        `;

        const cardsMarkup = projects.map((p, idx) => {
            const live = resolveLiveUrl(p);
            const thumb = p.previewImage
                ? `<div class="mission-thumb"><img src="${p.previewImage}" width="800" height="450" alt="${p.previewAlt}" loading="lazy" decoding="async" /></div>`
                : buildBlueprintThumb(p.schematic || p.slug);

            const pbr = p.pbr
                ? `<div class="mission-pbr">
                        <p class="mission-pbr-row"><span class="mission-pbr-key">Problem:</span>${p.pbr.problem}</p>
                        <p class="mission-pbr-row"><span class="mission-pbr-key mission-pbr-key--built">Built:</span>${p.pbr.built}</p>
                        <p class="mission-pbr-row"><span class="mission-pbr-key mission-pbr-key--result">Result:</span>${p.pbr.result}</p>
                   </div>`
                : `<p class="mission-summary">${p.summary}</p>`;

            const metrics = (p.metrics || []).length
                ? `<div class="mission-metrics">${p.metrics.map((m) => `
                    <div class="mission-metric">
                        <strong>${m.value}</strong>
                        <span>${m.label}</span>
                    </div>`).join('')}</div>`
                : '';

            const simWidget = p.interactiveDemo === 'touchdown'
                ? `<div class="sim-widget interactive-only">
                        <div class="sim-widget-top">
                            <span>LIVE TELEMETRY // GRAVITY PRESETS</span>
                            <span id="gravity-readout">g = 9.81 m/s² • ζ = 0.42</span>
                        </div>
                        <canvas id="touchdown-wave" class="wave-canvas" width="240" height="46" aria-hidden="true"></canvas>
                        <div class="sim-presets">
                            <button type="button" data-gravity="earth" class="sim-btn selected">EARTH</button>
                            <button type="button" data-gravity="moon" class="sim-btn">MOON</button>
                            <button type="button" data-gravity="mars" class="sim-btn">MARS</button>
                        </div>
                   </div>`
                : (p.interactiveDemo === 'upgrade-station'
                    ? `<div id="upgrade-station-widget" class="upgrade-widget interactive-only">
                            <div class="upgrade-widget-top">
                                <span>AI &amp; CHIP UPGRADE // DOCK OP-03</span>
                                <span id="upgrade-status-readout" aria-live="polite">CHIP MK-I · AI v1.0</span>
                            </div>
                            <canvas id="upgrade-station-canvas" class="repair-canvas" width="260" height="96" aria-hidden="true"></canvas>
                            <div class="upgrade-chips-row">
                                <span id="upgrade-chip-tag" class="upgrade-chip-badge">CHIP: MK-I BASE</span>
                                <span id="upgrade-ai-tag" class="upgrade-chip-badge">AI CORE: v1.0</span>
                            </div>
                            <div class="repair-bar-row">
                                <div id="upgrade-hp-cells" class="repair-cells" role="img" aria-label="AI and neural chip firmware upgrade progress at 0 percent">
                                    ${Array.from({ length: 10 }, () => `<span class="repair-cell"></span>`).join('')}
                                </div>
                                <span id="upgrade-pct-label" class="repair-pct">0%</span>
                            </div>
                            <div class="repair-actions">
                                <button id="upgrade-dock-btn" type="button" class="tac-btn tac-btn--cobalt tac-btn--sm">
                                    UPGRADE CHIP &amp; AI CORE
                                </button>
                            </div>
                       </div>`
                    : '');

            return `
                <article class="mission-card" data-category="${p.category}" data-project-slug="${p.slug}" data-op-code="OP-0${idx + 1}" data-project-title="${p.title}" ${p.interactiveDemo === 'upgrade-station' ? 'data-upgrade-station="true"' : ''}>
                    <div>
                        <div class="mission-header">
                            <span class="mission-codename">OP-0${idx + 1} // ${p.categoryLabel.toUpperCase()}</span>
                            <span class="status-pill status-pill--live">${p.status}</span>
                        </div>
                        <div class="mission-card-body">
                            ${thumb}
                            <div>
                                <h3 class="mission-title">${p.title}</h3>
                                ${pbr}
                                ${metrics}
                                ${simWidget}
                            </div>
                        </div>
                    </div>
                    <div>
                        <div class="chip-row">
                            ${p.stack.map((s) => `<span class="tech-chip">${s}</span>`).join('')}
                        </div>
                        <div class="mission-actions">
                            <a href="#project/${p.slug}" data-case-study="${p.slug}" class="tac-btn tac-btn--amber tac-btn--sm">DEBRIEF &rarr;</a>
                            ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">LIVE DEMO ↗</a>` : ''}
                            ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">SOURCE ↗</a>` : ''}
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        grid.innerHTML = roboHubMarkup + cardsMarkup;

        syncMissionGridSpan();

        // Hover / focus target-lock links between surrounding project cards and Furnaceheart
        grid.querySelectorAll('.mission-card').forEach((card) => {
            const lockOn = () => {
                setMissionRoboTarget({
                    slot: card.getAttribute('data-robo-slot') || 'idle',
                    code: card.getAttribute('data-op-code') || '',
                    title: card.getAttribute('data-project-title') || ''
                });
                if (!prefersReducedMotion && !recruiterMode) {
                    flightControls.flyToCard(card);
                }
            };
            const release = () => {
                setMissionRoboTarget({ slot: 'idle', code: '', title: '' });
                if (!prefersReducedMotion && !recruiterMode && !mechFlightState.isTouring) {
                    flightControls.returnToHub();
                }
            };
            card.addEventListener('mouseenter', lockOn);
            card.addEventListener('mouseleave', release);
            card.addEventListener('focusin', lockOn);
            card.addEventListener('focusout', (e) => {
                if (!card.contains(e.relatedTarget)) release();
            });
        });

        const countEl = document.getElementById('hud-mission-count');
        if (countEl) countEl.textContent = String(projects.length);
    }

    /* -----------------------------------------------------------------------
       6B. REAL 8-DIRECTION FURNACEHEART IN CENTER OF 02 // MISSION LOGS
       ----------------------------------------------------------------------- */
    function initMissionRoboCanvas() {
        const hub = document.getElementById('missions-robo-hub');
        const canvas = document.getElementById('missions-robo-canvas');
        const stage = document.getElementById('missions-robo-stage');
        const pulseBtn = document.getElementById('missions-robo-pulse-btn');
        const kickerEl = document.getElementById('missions-robo-kicker');
        const targetEl = document.getElementById('missions-robo-target');
        const badgeEl = document.getElementById('missions-robo-badge');
        if (!hub || !canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const W = 180;
        const H = 240;
        const totalProjects = getVisibleProjects().length;

        let animTime = 0;
        let activeLock = { slot: 'idle', code: '', title: '' };
        let loop = null;

        // Preload Furnaceheart directional sheets for center bay & flight
        preloadAllMechDirections();
        mechSheetCallbacks.push(() => {
            if (loop && (prefersReducedMotion || recruiterMode)) loop.renderOnce();
        });

        function px(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        }

        function drawPixelEllipse(cx, cy, rx, ry, color, checker) {
            const icx = Math.round(cx);
            const icy = Math.round(cy);
            const irx = Math.max(1, Math.floor(rx));
            const iry = Math.max(1, Math.floor(ry));
            ctx.fillStyle = color;
            for (let dy = -iry; dy <= iry; dy++) {
                const ny = dy / (iry + 0.35);
                const span = Math.floor(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
                if (!checker) {
                    ctx.fillRect(icx - span, icy + dy, span * 2 + 1, 1);
                } else {
                    for (let dx = -span; dx <= span; dx++) {
                        if (((icx + dx + icy + dy) & 1) === 0) ctx.fillRect(icx + dx, icy + dy, 1, 1);
                    }
                }
            }
        }

        function drawPixelLine(x0, y0, x1, y1, color, stepMod) {
            let ix0 = Math.round(x0), iy0 = Math.round(y0);
            const ix1 = Math.round(x1), iy1 = Math.round(y1);
            const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
            const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
            let err = dx - dy, step = 0;
            ctx.fillStyle = color;
            while (true) {
                if (!stepMod || (step % stepMod) === 0) ctx.fillRect(ix0, iy0, 1, 1);
                if (ix0 === ix1 && iy0 === iy1) break;
                const e2 = err * 2;
                if (e2 > -dy) { err -= dy; ix0 += sx; }
                if (e2 < dx)  { err += dx; iy0 += sy; }
                step++;
            }
        }

        function syncBayReadout() {
            const visibleNow = Array.from(document.querySelectorAll('#missions-grid .mission-card'))
                .filter((c) => c.style.display !== 'none').length || totalProjects;

            if (pulseBtn) {
                pulseBtn.textContent = mechFlightState.isTouring ? 'STOP & DOCK IN BAY' : 'FLY TO EVERY MISSION';
            }

            if (mechFlightState.location === 'flying' && mechFlightState.isRepairing) {
                if (kickerEl) kickerEl.textContent = `REPAIRING // ${mechFlightState.scanningCode || 'OP-03'}`;
                if (targetEl) targetEl.textContent = `OP-03 Repair Bay · Hull ${repairStationControls.getHullPct()}%`;
                if (badgeEl) badgeEl.textContent = 'REPAIR';
                return;
            }
            if (mechFlightState.location === 'flying' && mechFlightState.scanningCode) {
                if (kickerEl) kickerEl.textContent = `SCANNING // ${mechFlightState.scanningCode}`;
                if (targetEl) targetEl.textContent = mechFlightState.scanningTitle || 'Airborne inspection active';
                if (badgeEl) badgeEl.textContent = 'AIRBORNE';
                return;
            }
            if (mechFlightState.location === 'flying') {
                if (kickerEl) kickerEl.textContent = 'FURNACEHEART // AIRBORNE';
                if (targetEl) targetEl.textContent = 'In transit between deployed missions...';
                if (badgeEl) badgeEl.textContent = 'AIRBORNE';
                return;
            }
            if (activeLock.slot !== 'idle') {
                if (kickerEl) kickerEl.textContent = `LOCKED // ${activeLock.code}`;
                if (targetEl) targetEl.textContent = activeLock.title;
                if (badgeEl) badgeEl.textContent = 'LOCKED';
                return;
            }
            if (kickerEl) kickerEl.textContent = `DEPLOYED ARRAY // ${visibleNow} UNIT${visibleNow === 1 ? '' : 'S'}`;
            if (targetEl) targetEl.textContent = 'Hover any mission card to fly Furnaceheart there';
            if (badgeEl) badgeEl.textContent = mechFlightState.location === 'missions-hub' ? 'DOCKED' : 'ONLINE';
        }

        function render() {
            const pal = nightMode
                ? {
                    bg: '#000102',
                    bayGrid: 'rgba(38, 71, 170, 0.24)',
                    gantry: '#0b173a',
                    gantryHi: '#172d6e',
                    padRim: '#36ADD9',
                    padFill: '#071029',
                    accent: '#BB6C62',
                    hot: '#d6f7ff',
                    scan: 'rgba(54, 173, 217, 0.14)',
                    beam: 'rgba(124, 224, 255, 0.72)'
                }
                : {
                    bg: '#161c22',
                    bayGrid: 'rgba(106, 136, 153, 0.22)',
                    gantry: '#232c34',
                    gantryHi: '#374552',
                    padRim: '#e5a823',
                    padFill: '#1c2329',
                    accent: '#c2410c',
                    hot: '#fef9c3',
                    scan: 'rgba(229, 168, 35, 0.12)',
                    beam: 'rgba(229, 168, 35, 0.74)'
                };

            ctx.imageSmoothingEnabled = false;
            px(0, 0, W, H, pal.bg);

            // Subtle isometric hangar blueprint grid
            for (let y = 16; y < H; y += 16) px(0, y, W, 1, pal.bayGrid);
            for (let x = 18; x < W; x += 18) px(x, 0, 1, H, pal.bayGrid);

            // Flanking vertical mech-bay gantry pillars & warning beacons
            const f12 = Math.floor(animTime * 12);
            px(6, 0, 12, H, pal.gantry);
            px(16, 0, 2, H, pal.gantryHi);
            px(W - 18, 0, 12, H, pal.gantry);
            px(W - 18, 0, 2, H, pal.gantryHi);
            for (let gy = 22; gy < 200; gy += 36) {
                const blink = ((Math.floor(f12 / 6) + Math.floor(gy / 36)) % 4) === 0;
                px(9, gy, 4, 2, blink ? pal.accent : pal.gantryHi);
                px(W - 13, gy, 4, 2, blink ? pal.padRim : pal.gantryHi);
            }

            // Glowing octagonal deployment pedestal platform
            drawPixelEllipse(90, 206, 66, 17, pal.padRim, true);
            drawPixelEllipse(90, 206, 60, 14, pal.padFill, false);
            drawPixelEllipse(90, 206, 46, 10, pal.padRim, true);

            // Dotted cyan target-lock sightline pointing toward the active surrounding project
            const isLocked = activeLock.slot !== 'idle';
            if (isLocked) {
                const targetCoords = {
                    tl: [6, 36],
                    tr: [W - 6, 36],
                    bl: [6, 178],
                    br: [W - 6, 178],
                    bottom: [90, H - 6]
                }[activeLock.slot];
                if (targetCoords) {
                    drawPixelLine(90, 110, targetCoords[0], targetCoords[1], pal.beam, 3);
                    px(targetCoords[0] - 3, targetCoords[1] - 3, 6, 6, pal.padRim);
                    px(targetCoords[0] - 1, targetCoords[1] - 1, 2, 2, pal.hot);
                }
            }

            // Determine whether Furnaceheart is currently standing inside this center bay
            const isDockedHere = prefersReducedMotion || mechFlightState.location === 'missions-hub';
            const isAirborne = !prefersReducedMotion && mechFlightState.location === 'flying';

            if (isDockedHere) {
                // Ground shadow on octagonal pad
                drawPixelEllipse(90, 208, 42, 8, 'rgba(0, 1, 2, 0.78)', false);

                const curMood = getActiveMechEmotion();
                const hubMood = isLocked ? 'suspicious' : curMood;
                const drewHubEmotion = (hubMood !== 'neutral' || mechEmotionState.manual)
                    ? drawEmotionMechPose(ctx, hubMood, 90, 208, 164, animTime, true)
                    : false;

                if (!drewHubEmotion) {
                    // Pick exact 8-direction Furnaceheart sprite facing any locked surrounding project
                    const slotToDir = {
                        tl: 'nw',
                        tr: 'ne',
                        bl: 'sw',
                        br: 'se',
                        bottom: 's',
                        idle: 's'
                    };
                    const dir = slotToDir[activeLock.slot] || 's';
                    const animPrefix = isLocked ? 'walk' : 'idle';
                    const sheet = getReadyMechSheet(`${animPrefix}-${dir}`, 'idle-s');
                    if (sheet) {
                        const frameIdx = prefersReducedMotion
                            ? 0
                            : Math.floor(animTime * sheet.fps) % sheet.frames;
                        // Draw full 148x172 Furnaceheart dead-center on the glowing octagonal pad
                        ctx.drawImage(
                            sheet.img,
                            frameIdx * MECH_FRAME_W, 0, MECH_FRAME_W, MECH_FRAME_H,
                            16, 34, MECH_FRAME_W, MECH_FRAME_H
                        );
                    }
                }

                // Subtle rising molten ember sparks from Furnaceheart's furnace vents
                if (!prefersReducedMotion) {
                    for (let i = 0; i < 5; i++) {
                        const p = ((animTime * 0.48) + i * 0.2) % 1;
                        const sx = Math.round(90 + Math.sin((p * 2 + i * 1.1) * Math.PI * 2) * 18);
                        const sy = Math.round(114 - p * 62);
                        px(sx, sy, 2, 2, p < 0.35 ? pal.hot : (p < 0.7 ? pal.accent : pal.padRim));
                    }
                }
            } else {
                // Holographic pad beacon + vertical launch columns while Furnaceheart is flying or up in Hero
                const pulseH = isAirborne ? 130 : 88;
                for (let y = 200 - pulseH; y < 200; y += 6) {
                    const alpha = isAirborne ? 0.30 : 0.16;
                    px(58, y, 2, 3, nightMode ? `rgba(54, 173, 217, ${alpha})` : `rgba(229, 168, 35, ${alpha})`);
                    px(120, y, 2, 3, nightMode ? `rgba(54, 173, 217, ${alpha})` : `rgba(229, 168, 35, ${alpha})`);
                }
                // Faint holographic standby projection of Furnaceheart awaiting landing
                const holoSheet = getReadyMechSheet('idle-s', 'idle-sw');
                if (holoSheet) {
                    ctx.save();
                    ctx.globalAlpha = isAirborne ? 0.20 : 0.34;
                    ctx.drawImage(
                        holoSheet.img,
                        0, 0, MECH_FRAME_W, MECH_FRAME_H,
                        16, 34, MECH_FRAME_W, MECH_FRAME_H
                    );
                    ctx.restore();
                }
                // Animated expanding holographic pad ping ring
                if (!prefersReducedMotion) {
                    const ringP = (animTime * 0.9) % 1;
                    const rr = Math.floor(16 + ringP * 44);
                    drawPixelEllipse(90, 206, rr, Math.max(4, Math.floor(rr * 0.26)), pal.hot, true);
                }
            }

            // Crisp horizontal holographic scanner bar sweeping the bay
            if (!prefersReducedMotion) {
                const scanY = Math.floor(((animTime * 0.14) % 1) * H);
                px(0, scanY, W, 6, pal.scan);
                px(0, scanY + 5, W, 1, pal.beam);
            }
        }

        setMissionRoboTarget = (info) => {
            activeLock = info || { slot: 'idle', code: '', title: '' };
            hub.setAttribute('data-lock', activeLock.slot);
            syncBayReadout();
            if (prefersReducedMotion) render();
        };

        const toggleFlightTour = () => {
            if (prefersReducedMotion || recruiterMode) {
                showToast('ENABLE INTERACTIVE MODE TO LAUNCH FLIGHT TOUR');
                return;
            }
            if (mechFlightState.isTouring) {
                flightControls.stopAndDock();
            } else {
                flightControls.startFullTour();
            }
        };

        if (pulseBtn) pulseBtn.addEventListener('click', toggleFlightTour);
        if (stage) {
            stage.addEventListener('click', toggleFlightTour);
            stage.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleFlightTour();
                }
            });
        }

        loop = createVisibilityLoop(hub, (dt) => {
            if (!prefersReducedMotion) animTime += dt;
            render();
        });

        onThemeChange(() => {
            if (!recruiterMode) loop.renderOnce();
        });
        mechFlightState.listeners.push(() => {
            syncBayReadout();
            if (!recruiterMode) loop.renderOnce();
        });
        mechEmotionState.listeners.push(() => {
            if (!recruiterMode) loop.renderOnce();
        });

        syncBayReadout();
        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    /* -----------------------------------------------------------------------
       6C. FLYING MAIN FURNACEHEART MECH — FLIES IN FRONT OF PORTFOLIO TO EVERY MISSION
       ----------------------------------------------------------------------- */
    function initFlyingMechMissionTour() {
        const canvas = document.getElementById('flying-mech-canvas');
        const missionsSec = document.getElementById('missions');
        const heroSec = document.getElementById('briefing');
        if (!canvas || !missionsSec || !heroSec) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let vw = window.innerWidth;
        let vh = window.innerHeight;
        function resize() {
            const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
            vw = window.innerWidth;
            vh = window.innerHeight;
            canvas.width = Math.ceil(vw * dpr);
            canvas.height = Math.ceil(vh * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });
        window.addEventListener('orientationchange', resize, { passive: true });

        // Flight physics & mission queue state
        let rafId = null;
        let lastTs = performance.now();
        let flightTime = 0;
        let x = vw * 0.65;
        let y = 260;
        let vx = 0;
        let vy = 0;
        let facing = 's';
        let activeGoal = null; // { kind: 'card' | 'hub' | 'hero', cardEl?, dwell?, elapsedDwell?, autoScroll? }
        let queue = [];
        let hoverCard = null;
        let userInterruptedScroll = false;
        let warpScrollGuardUntil = 0;
        let hasDeployedToMissions = false;
        const visitedSlugs = new Set();
        const particles = [];

        function getVisibleMissionCards() {
            return Array.from(document.querySelectorAll('#missions-grid .mission-card'))
                .filter((c) => c.style.display !== 'none');
        }

        function getHeroAnchor() {
            const el = document.getElementById('mech-canvas');
            if (!el) return { x: vw * 0.7, y: 240 };
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width * 0.56, y: r.top + r.height * 0.54 };
        }

        function getHubAnchor() {
            const el = document.getElementById('missions-robo-stage') || document.getElementById('missions-robo-hub');
            if (!el) return { x: vw * 0.5, y: vh * 0.45 };
            const r = el.getBoundingClientRect();
            return {
                x: Math.max(60, Math.min(vw - 60, r.left + r.width * 0.5)),
                y: Math.max(90, Math.min(vh - 70, r.top + r.height * 0.54))
            };
        }

        function getCardPerch(cardEl) {
            const r = cardEl.getBoundingClientRect();
            const isNarrow = vw < 640;
            // Perch near top-right corner of the card header so schematics, text & buttons stay unobstructed
            const targetX = isNarrow
                ? Math.min(vw - 48, r.right - 42)
                : Math.min(vw - 62, Math.max(62, r.right - 52));
            const targetY = Math.min(vh - 72, Math.max(106, r.top + 48));
            return { x: targetX, y: targetY };
        }

        function getForgeAnchor() {
            const el = document.getElementById('allied-forge-art') || document.getElementById('allied-repair-center');
            if (!el) return { x: vw * 0.25, y: vh * 0.42 };
            const r = el.getBoundingClientRect();
            return {
                x: Math.max(68, Math.min(vw - 68, r.right - 54)),
                y: Math.max(112, Math.min(vh - 82, r.top + r.height * 0.44))
            };
        }

        function getBattleAnchor() {
            const el = document.getElementById('battle-arena-canvas') || document.getElementById('armory-battle-arena');
            if (!el) return { x: vw * 0.24, y: vh * 0.52 };
            const r = el.getBoundingClientRect();
            return {
                x: Math.max(64, Math.min(vw - 64, r.left + Math.min(110, r.width * 0.22))),
                y: Math.max(116, Math.min(vh - 86, r.top + r.height * 0.54))
            };
        }

        function getPortalAnchor(intoCenter = false) {
            const el = document.getElementById('warp-portal-canvas') || document.getElementById('comms-warp-portal');
            if (!el) return { x: vw * 0.35, y: vh * 0.55 };
            const r = el.getBoundingClientRect();
            return {
                x: Math.max(64, Math.min(vw - 64, intoCenter ? r.left + r.width * 0.52 : r.left + Math.min(82, r.width * 0.14))),
                y: Math.max(116, Math.min(vh - 82, intoCenter ? r.top + r.height * 0.55 : r.top + r.height * 0.44))
            };
        }

        function pickDirection(dx, dy, hovering) {
            if (hovering) {
                if (dx < -30) return 'sw';
                if (dx > 30) return 'se';
                return 's';
            }
            const ang = Math.atan2(dy, dx); // -PI..PI, 0=east, PI/2=south
            const deg = (ang * 180) / Math.PI;
            if (deg >= -22.5 && deg < 22.5) return 'e';
            if (deg >= 22.5 && deg < 67.5) return 'se';
            if (deg >= 67.5 && deg < 112.5) return 's';
            if (deg >= 112.5 && deg < 157.5) return 'sw';
            if (deg >= 157.5 || deg < -157.5) return 'w';
            if (deg >= -157.5 && deg < -112.5) return 'nw';
            if (deg >= -112.5 && deg < -67.5) return 'n';
            return 'ne';
        }

        function setVisitingHighlight(cardEl) {
            document.querySelectorAll('#missions-grid .mission-card.is-mech-visiting, #missions-grid .mission-card.is-mech-repairing').forEach((c) => {
                if (c !== cardEl) {
                    c.classList.remove('is-mech-visiting', 'is-mech-repairing');
                }
            });
            if (cardEl) {
                const isUpgrade = cardEl.hasAttribute('data-upgrade-station');
                cardEl.classList.add('is-mech-visiting');
                cardEl.classList.toggle('is-mech-repairing', isUpgrade);
                const code = cardEl.getAttribute('data-op-code') || '';
                const title = cardEl.getAttribute('data-project-title') || '';
                const slot = cardEl.getAttribute('data-robo-slot') || 'idle';
                mechFlightState.isUpgrading = isUpgrade;
                mechFlightState.scanningCode = code;
                mechFlightState.scanningTitle = title;
                setMissionRoboTarget({ slot, code, title });
                if (isUpgrade) upgradeStationControls.beginUpgrade({ silentToast: false });
                else upgradeStationControls.onMechDepart();
            } else {
                mechFlightState.isUpgrading = false;
                mechFlightState.scanningCode = '';
                mechFlightState.scanningTitle = '';
                upgradeStationControls.onMechDepart();
                if (!hoverCard) setMissionRoboTarget({ slot: 'idle', code: '', title: '' });
            }
        }

        function setLocation(nextLoc) {
            if (mechFlightState.location === nextLoc) return;
            mechFlightState.location = nextLoc;
            notifyMechFlightChange();
        }

        function ensureOriginPosition() {
            if (mechFlightState.location === 'hero') {
                const a = getHeroAnchor();
                x = Math.max(60, Math.min(vw - 60, a.x));
                y = Math.max(84, Math.min(vh - 60, a.y));
            } else if (mechFlightState.location === 'missions-hub') {
                const a = getHubAnchor();
                x = a.x;
                y = a.y;
            }
        }

        function startLoop() {
            if (prefersReducedMotion || recruiterMode || document.hidden) return;
            if (rafId !== null) return;
            lastTs = performance.now();
            rafId = requestAnimationFrame(tick);
        }

        function stopLoop(clearCanvas = true) {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (clearCanvas) ctx.clearRect(0, 0, vw, vh);
        }

        function launchQueue(items, opts = {}) {
            if (prefersReducedMotion || recruiterMode) return;
            preloadAllMechDirections();
            ensureOriginPosition();
            queue = items.slice();
            activeGoal = queue.shift() || null;
            userInterruptedScroll = false;
            mechFlightState.isTouring = Boolean(opts.isTouring);
            setLocation('flying');
            notifyMechFlightChange();
            if (activeGoal && activeGoal.autoScroll && activeGoal.cardEl) {
                scrollCardComfortably(activeGoal.cardEl);
            }
            startLoop();
        }

        function scrollCardComfortably(el) {
            if (userInterruptedScroll || !el) return;
            const r = el.getBoundingClientRect();
            if (r.top < 110 || r.bottom > vh - 40) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        function spawnThrusterParticles(cx, cy, dt, boosting) {
            const count = boosting ? 2 : 1;
            if (Math.random() > Math.min(1, dt * (boosting ? 36 : 18))) return;
            for (let i = 0; i < count; i++) {
                particles.push({
                    x: cx + (Math.random() - 0.5) * 18,
                    y: cy + 28 + Math.random() * 8,
                    vx: (Math.random() - 0.5) * 24 - vx * 0.08,
                    vy: 52 + Math.random() * 44,
                    life: 0,
                    maxLife: 0.34 + Math.random() * 0.22,
                    size: boosting ? 4 : 3,
                    hot: Math.random() < 0.55
                });
            }
            if (particles.length > 48) particles.splice(0, particles.length - 48);
        }

        function drawAirborneMech(dt) {
            ctx.clearRect(0, 0, vw, vh);
            ctx.imageSmoothingEnabled = false;

            const isNarrow = vw < 640;
            const baseW = isNarrow ? 78 : 104;
            const baseH = isNarrow ? 91 : 121;
            const hoverBob = Math.round(Math.sin(flightTime * 7.5) * 3);
            const mx = Math.round(x);
            const my = Math.round(y + hoverBob);

            const goalKind = activeGoal ? activeGoal.kind : '';
            const arrived = Boolean(activeGoal && activeGoal.arrived);
            const isHoverScanning = arrived && goalKind === 'card';
            const isAtForge = arrived && goalKind === 'forge';
            const isAtBattle = arrived && goalKind === 'battle';
            const isAtPortal = arrived && goalKind === 'portal';
            const isWarping = goalKind === 'warp-jump' && arrived;
            const isRepairingHere = isAtForge && mechFlightState.hull < 99.5;
            const isUpgradingHere = isHoverScanning && mechFlightState.isUpgrading;
            const isDamaged = mechFlightState.hull < 70;

            // Warp shrink factor when teleporting through Sector 05 Quantum Portal
            let warpScale = 1;
            if (isWarping) {
                const wp = Math.min(1, (activeGoal.elapsedDwell || 0) / 0.72);
                warpScale = Math.max(0.08, 1 - wp);
            }
            const drawW = Math.max(10, Math.round(baseW * warpScale));
            const drawH = Math.max(12, Math.round(baseH * warpScale));

            if (mechFlightState.hitFlash > 0) {
                mechFlightState.hitFlash = Math.max(0, mechFlightState.hitFlash - dt);
            }

            // Emit dark damage smoke + electrical sparks whenever Furnaceheart is battle-damaged (< 70% hull)
            if (isDamaged && !isWarping && Math.random() < Math.min(1, dt * 16)) {
                particles.push({
                    x: mx + (Math.random() - 0.5) * 28,
                    y: my - 10 + (Math.random() - 0.5) * 20,
                    vx: (Math.random() - 0.5) * 18 - 10,
                    vy: -32 - Math.random() * 24,
                    life: 0,
                    maxLife: 0.45 + Math.random() * 0.25,
                    size: 4,
                    damageSmoke: true,
                    spark: Math.random() < 0.35
                });
            }

            // 1. Update & render crisp pixel thruster exhaust & damage smoke particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    particles.splice(i, 1);
                    continue;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                const t = p.life / p.maxLife;
                const s = Math.max(2, Math.round(p.size * (1 - t * 0.45)));
                if (p.damageSmoke) {
                    ctx.fillStyle = p.spark
                        ? (t < 0.5 ? '#ef4444' : '#f5b82e')
                        : `rgba(38, 44, 54, ${(1 - t) * 0.78})`;
                } else if (p.hot && t < 0.45) {
                    ctx.fillStyle = t < 0.2 ? '#fef9c3' : '#f5b82e';
                } else {
                    ctx.fillStyle = nightMode
                        ? `rgba(54, 173, 217, ${(1 - t) * 0.48})`
                        : `rgba(194, 65, 12, ${(1 - t) * 0.42})`;
                }
                ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
            }

            // 2. Downward scanning / emerald nano-repair cone
            if (isHoverScanning || isAtForge) {
                const scanPulse = Math.floor(flightTime * 10) % 2 === 0;
                ctx.fillStyle = isRepairingHere
                    ? (scanPulse ? 'rgba(74, 222, 128, 0.30)' : 'rgba(54, 173, 217, 0.22)')
                    : (isAtForge
                        ? 'rgba(245, 184, 46, 0.18)'
                        : (nightMode
                            ? (scanPulse ? 'rgba(54, 173, 217, 0.22)' : 'rgba(54, 173, 217, 0.14)')
                            : 'rgba(229, 168, 35, 0.18)'));
                for (let sy = 0; sy < 34; sy += 4) {
                    const hw = Math.round(12 + sy * 0.9);
                    ctx.fillRect(mx - hw, my + Math.round(drawH * 0.34) + sy, hw * 2, 2);
                }
            }

            // 3. Blazing twin pixel jetpack/foot thruster flames beneath Furnaceheart
            const flick = Math.floor(flightTime * 16) % 3;
            const flameH = Math.round(((arrived ? 12 : 20) + flick * 4) * warpScale);
            const footY = my + Math.round(drawH * 0.40);
            if (!isWarping) {
                [-14, 10].forEach((ox) => {
                    ctx.fillStyle = isRepairingHere ? '#4ade80' : (isAtBattle ? '#f5b82e' : (nightMode ? '#36ADD9' : '#c2410c'));
                    ctx.fillRect(mx + ox - 2, footY, 8, flameH);
                    ctx.fillStyle = '#f5b82e';
                    ctx.fillRect(mx + ox, footY, 4, Math.max(6, flameH - 4));
                    ctx.fillStyle = '#fef9c3';
                    ctx.fillRect(mx + ox + 1, footY, 2, Math.max(4, flameH - 9));
                });
            }

            // 4. Crisp Furnaceheart expressive emotion sprite (when hovering/acting) or 8-direction flight sprite
            const curMood = getActiveMechEmotion();
            const stationHovering = isHoverScanning || isAtForge || isAtBattle || isAtPortal || isWarping;
            const useEmotionSprite = stationHovering && curMood !== 'neutral';
            const drewFlyingEmotion = useEmotionSprite
                ? drawEmotionMechPose(ctx, curMood, mx, my + Math.round(drawH * 0.45), drawH * 0.96, flightTime, !isWarping)
                : false;

            if (!drewFlyingEmotion) {
                const animPrefix = stationHovering ? 'idle' : 'walk';
                const sheet = getReadyMechSheet(`${animPrefix}-${facing}`, 'idle-s');
                if (sheet) {
                    const frameIdx = Math.floor(flightTime * sheet.fps) % sheet.frames;
                    ctx.drawImage(
                        sheet.img,
                        frameIdx * MECH_FRAME_W, 0, MECH_FRAME_W, MECH_FRAME_H,
                        Math.round(mx - drawW / 2), Math.round(my - drawH / 2),
                        drawW, drawH
                    );
                }
                if (curMood !== 'neutral' && !isWarping) {
                    drawPixelEmoteBubble(ctx, curMood, mx, my - Math.round(drawH * 0.42), flightTime);
                }
            }

            // 4A. Crimson-amber hit impact flash when damaged by enemy fire in Sector 04 Mini Battle
            if (mechFlightState.hitFlash > 0) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.44)';
                ctx.fillRect(Math.round(mx - drawW * 0.34), Math.round(my - drawH * 0.36), Math.round(drawW * 0.68), Math.round(drawH * 0.68));
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(mx + 6, my - 10, 10, 10);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(mx - 14, my + 2, 8, 8);
            }

            // 4B. Emerald nano-repair rings at Sector 03 Forge OR Violet-Cyan neural chip upgrade rings at OP-03!
            if (isRepairingHere || isUpgradingHere) {
                const ringY = my - Math.round(drawH * 0.36) + Math.round(((flightTime * 1.5) % 1) * (drawH * 0.72));
                ctx.fillStyle = isUpgradingHere ? 'rgba(192, 132, 252, 0.88)' : 'rgba(74, 222, 128, 0.82)';
                ctx.fillRect(mx - Math.round(drawW * 0.44), ringY, Math.round(drawW * 0.88), 2);
                ctx.fillStyle = isUpgradingHere ? 'rgba(54, 173, 217, 0.75)' : 'rgba(124, 224, 255, 0.60)';
                ctx.fillRect(mx - Math.round(drawW * 0.36), ringY + 3, Math.round(drawW * 0.72), 1);

                for (let ri = 0; ri < 5; ri++) {
                    const rp = (flightTime * 1.15 + ri * 0.2) % 1;
                    const rx = Math.round(mx + Math.sin((rp * 2 + ri * 1.4) * Math.PI * 2) * 34);
                    const ry = Math.round(my + 18 - rp * 58);
                    if (isUpgradingHere) {
                        // Rising neural chip data blocks (violet / cyan / gold)
                        ctx.fillStyle = ri % 3 === 0 ? '#c084fc' : (ri % 3 === 1 ? '#7ce0ff' : '#f5b82e');
                        ctx.fillRect(rx - 2, ry - 2, 4, 4);
                    } else {
                        ctx.fillStyle = ri % 2 === 0 ? '#4ade80' : '#fef08a';
                        ctx.fillRect(rx - 2, ry, 5, 1);
                        ctx.fillRect(rx, ry - 2, 1, 5);
                    }
                }
            }

            // 4C. Voltaic Rift molten-orange & electric-cyan teleport surge during Warp Jump back to Home Page
            if (isWarping) {
                const wp = Math.min(1, (activeGoal.elapsedDwell || 0) / 0.72);
                const beamW = Math.max(6, Math.round(52 * (1 - wp * 0.45)));
                ctx.fillStyle = 'rgba(255, 102, 24, 0.46)';
                ctx.fillRect(mx - beamW, 0, beamW * 2, vh);
                ctx.fillStyle = 'rgba(124, 224, 255, 0.76)';
                ctx.fillRect(mx - Math.round(beamW * 0.42), 0, Math.round(beamW * 0.84), vh);
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(mx - 28, my - 3, 56, 6);
            }

            // 5. Compact tactical HUD tag pill below Furnaceheart across all stations
            let tagLabel = '';
            let tagBorder = nightMode ? '#36ADD9' : '#e5a823';
            let tagText = nightMode ? '#d6f7ff' : '#fef9c3';
            const hullNow = Math.round(mechFlightState.hull);

            if (isWarping) {
                tagLabel = 'RIFT WARPING...';
                tagBorder = '#ff6b1a';
                tagText = '#fef9c3';
            } else if (isAtForge) {
                tagLabel = hullNow < 100 ? `FORGE REPAIR ${hullNow}%` : 'FORGE // 100% ✓';
                tagBorder = '#4ade80';
                tagText = '#dcfce7';
            } else if (isAtBattle) {
                if (sectorBattleControls.isCompleted()) {
                    tagLabel = hullNow < 98 ? `VICTORY // ${hullNow}%` : 'SECTOR 04 // CLEAR ✓';
                    tagBorder = hullNow < 70 ? '#f5b82e' : '#4ade80';
                    tagText = hullNow < 70 ? '#fef3c7' : '#dcfce7';
                } else {
                    tagLabel = hullNow < 65 ? `DAMAGED // ${hullNow}%` : `COMBAT // ${hullNow}%`;
                    tagBorder = hullNow < 65 ? '#ef4444' : '#f5b82e';
                    tagText = hullNow < 65 ? '#fecaca' : '#fef3c7';
                }
            } else if (isAtPortal) {
                tagLabel = 'VOLTAIC RIFT // READY';
                tagBorder = '#f5b82e';
                tagText = '#fef08a';
            } else if (isHoverScanning && mechFlightState.scanningCode) {
                if (isUpgradingHere) {
                    const upgNow = Math.round(mechFlightState.aiProgress);
                    tagLabel = mechFlightState.aiUpgraded ? 'CHIP MK-II · AI v2.0 ✓' : `UPGRADING AI ${upgNow}%`;
                    tagBorder = '#c084fc';
                    tagText = '#f3e8ff';
                } else {
                    tagLabel = `SCAN // ${mechFlightState.scanningCode}`;
                }
            }

            if (tagLabel) {
                const boxW = Math.max(96, tagLabel.length * 7 + 16);
                const boxH = 18;
                const bx = Math.round(mx - boxW / 2);
                const by = footY + Math.max(8, flameH) + 4;
                ctx.fillStyle = '#000102';
                ctx.fillRect(bx, by, boxW, boxH);
                ctx.fillStyle = tagBorder;
                ctx.fillRect(bx, by, boxW, 2);
                ctx.fillRect(bx, by + boxH - 2, boxW, 2);
                ctx.fillRect(bx, by, 2, boxH);
                ctx.fillRect(bx + boxW - 2, by, 2, boxH);
                ctx.font = '700 10px "JetBrains Mono", monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = tagText;
                ctx.fillText(tagLabel, mx, by + boxH / 2 + 0.5);
            }
        }

        function tick(now) {
            if (document.hidden || recruiterMode || prefersReducedMotion || !activeGoal) {
                rafId = null;
                return;
            }
            const dt = Math.min((now - lastTs) / 1000, 0.05);
            lastTs = now;
            flightTime += dt;

            // Compute live screen destination for the active waypoint
            let target;
            if (activeGoal.kind === 'card' && activeGoal.cardEl && activeGoal.cardEl.style.display !== 'none') {
                target = getCardPerch(activeGoal.cardEl);
            } else if (activeGoal.kind === 'hero') {
                target = getHeroAnchor();
            } else if (activeGoal.kind === 'forge') {
                target = getForgeAnchor();
            } else if (activeGoal.kind === 'battle') {
                target = getBattleAnchor();
            } else if (activeGoal.kind === 'portal') {
                target = getPortalAnchor(false);
            } else if (activeGoal.kind === 'warp-jump') {
                target = getPortalAnchor(true);
            } else {
                target = getHubAnchor();
            }

            const dx = target.x - x;
            const dy = target.y - y;
            const dist = Math.hypot(dx, dy);

            if (dist > 14) {
                activeGoal.arrived = false;
                const maxSpeed = (activeGoal.kind === 'hero' || activeGoal.kind === 'warp-jump') ? 720 : 560;
                const speed = Math.max(160, Math.min(maxSpeed, dist * 4.5));
                vx = (dx / dist) * speed;
                vy = (dy / dist) * speed;
                x += vx * dt;
                y += vy * dt;
                facing = pickDirection(dx, dy, false);
                spawnThrusterParticles(x, y, dt, true);
            } else {
                x += dx * Math.min(1, dt * 14);
                y += dy * Math.min(1, dt * 14);
                vx = 0;
                vy = 0;
                if (!activeGoal.arrived) {
                    activeGoal.arrived = true;
                    activeGoal.elapsedDwell = 0;
                    if (activeGoal.kind === 'card' && activeGoal.cardEl) {
                        const slug = activeGoal.cardEl.getAttribute('data-project-slug');
                        if (slug) visitedSlugs.add(slug);
                        setVisitingHighlight(activeGoal.cardEl);
                        const isUpgradeCard = activeGoal.cardEl.hasAttribute('data-upgrade-station');
                        setMechEmotion(isUpgradeCard ? (mechFlightState.aiUpgraded ? 'smug' : 'suspicious') : 'suspicious', { duration: 2400, force: true });
                        playConsoleSfx('lock');
                    } else if (activeGoal.kind === 'forge') {
                        mechFlightState.zone = 'forge';
                        mechFlightState.isRepairing = mechFlightState.hull < 99.5;
                        setMechEmotion(mechFlightState.hull < 95 ? 'pained' : 'smug', { duration: 3500, force: true });
                        notifyMechFlightChange();
                        playConsoleSfx('confirm');
                    } else if (activeGoal.kind === 'battle') {
                        mechFlightState.zone = 'battle';
                        sectorBattleControls.setMechPresent(true);
                        if (sectorBattleControls.isCompleted()) {
                            setMechEmotion(mechFlightState.hull < 75 ? 'sad' : 'smug', { duration: 3500, force: true });
                        } else {
                            setMechEmotion(mechFlightState.hull <= 45 ? 'afraid' : 'angry', { duration: 3000, force: true });
                            if (activeGoal.autoEngage) sectorBattleControls.engageWave();
                        }
                        notifyMechFlightChange();
                        playConsoleSfx('lock');
                    } else if (activeGoal.kind === 'portal') {
                        mechFlightState.zone = 'portal';
                        setMechEmotion(mechFlightState.hull < 70 ? 'afraid' : 'suspicious', { duration: 4000, force: true });
                        notifyMechFlightChange();
                    } else if (activeGoal.kind === 'warp-jump') {
                        mechFlightState.zone = 'warping';
                        sectorPortalControls.setWarpOverdrive(true);
                        setMechEmotion('surprised', { duration: 1400, force: true });
                        playConsoleSfx('confirm');
                        showToast('QUANTUM WARP ENGAGED // JUMPING TO HOME PAGE');
                        notifyMechFlightChange();
                    }
                }

                // Orient sprite naturally at each station
                if (activeGoal.kind === 'battle') facing = 'e';
                else if (activeGoal.kind === 'forge') facing = 'w';
                else if (activeGoal.kind === 'portal' || activeGoal.kind === 'warp-jump') facing = 'e';
                else facing = pickDirection(0, 1, true);

                spawnThrusterParticles(x, y, dt, false);

                // Heal Furnaceheart smoothly while hovering beside the Sector 03 Repair Forge
                if (activeGoal.kind === 'forge' && mechFlightState.hull < 100) {
                    const prevHull = mechFlightState.hull;
                    healMechHull(dt * 20);
                    mechFlightState.isRepairing = mechFlightState.hull < 100;
                    if (prevHull < 100 && mechFlightState.hull >= 100) {
                        setMechEmotion('smug', { duration: 4500, force: true });
                        playConsoleSfx('confirm');
                        showToast('BAY 03 REPAIR FORGE // FURNACEHEART RESTORED 100%');
                    }
                }

                // Complete Quantum Warp Jump -> teleport straight back to Home Page (#briefing)
                if (activeGoal.kind === 'warp-jump') {
                    activeGoal.elapsedDwell = (activeGoal.elapsedDwell || 0) + dt;
                    if (activeGoal.elapsedDwell >= 0.72) {
                        sectorPortalControls.setWarpOverdrive(false);
                        sectorBattleControls.setMechPresent(false);
                        setVisitingHighlight(null);
                        activeGoal = null;
                        queue = [];
                        mechFlightState.isTouring = false;
                        mechFlightState.isRepairing = false;
                        mechFlightState.zone = 'hero';
                        setLocation('hero');
                        stopLoop(true);
                        setMechEmotion('smug', { duration: 3600, force: true });
                        warpScrollGuardUntil = performance.now() + 2800;
                        mechFlightState.warpGuardUntil = warpScrollGuardUntil;
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        showToast('WARP COMPLETE // FURNACEHEART BACK AT HOME BRIEFING');
                        return;
                    }
                }

                if (activeGoal.kind === 'hub') {
                    setVisitingHighlight(null);
                    sectorBattleControls.setMechPresent(false);
                    activeGoal = null;
                    queue = [];
                    mechFlightState.isTouring = false;
                    mechFlightState.zone = 'missions';
                    setLocation('missions-hub');
                    stopLoop(true);
                    return;
                }
                if (activeGoal.kind === 'hero') {
                    setVisitingHighlight(null);
                    sectorBattleControls.setMechPresent(false);
                    activeGoal = null;
                    queue = [];
                    mechFlightState.isTouring = false;
                    mechFlightState.zone = 'hero';
                    setLocation('hero');
                    stopLoop(true);
                    return;
                }

                // Hovering over a mission card (either finite tour dwell or indefinite hover lock)
                if (activeGoal.dwell > 0 && activeGoal.kind !== 'warp-jump') {
                    activeGoal.elapsedDwell = (activeGoal.elapsedDwell || 0) + dt;
                    if (activeGoal.elapsedDwell >= activeGoal.dwell) {
                        setVisitingHighlight(null);
                        activeGoal = queue.shift() || { kind: 'hub' };
                        if (activeGoal.autoScroll && activeGoal.cardEl) {
                            scrollCardComfortably(activeGoal.cardEl);
                        }
                        notifyMechFlightChange();
                    }
                }
            }

            drawAirborneMech(dt);
            rafId = requestAnimationFrame(tick);
        }

        // Cancel auto-scroll gracefully if user manually scrolls during a guided tour or warp scroll
        const onUserManualScroll = () => {
            userInterruptedScroll = true;
            warpScrollGuardUntil = 0;
            mechFlightState.warpGuardUntil = 0;
        };
        window.addEventListener('wheel', onUserManualScroll, { passive: true });
        window.addEventListener('touchstart', onUserManualScroll, { passive: true });

        // Full 5-Sector Scroll Coordinator: Hero (01) -> Missions (02) -> Repair Forge (03) -> Mini Battle (04) -> Warp Portal (05)
        const ossSec = document.getElementById('opensource');
        const armorySec = document.getElementById('armory');
        const commsSec = document.getElementById('comms');
        let battleAutoTriggered = false;
        let scrollCheckQueued = false;

        function handleScrollSync() {
            scrollCheckQueued = false;
            if (prefersReducedMotion || recruiterMode) return;
            if (activeGoal && activeGoal.kind === 'warp-jump') return;
            if (performance.now() < warpScrollGuardUntil) {
                if (window.scrollY <= 12) warpScrollGuardUntil = 0;
                return;
            }

            const heroR = heroSec.getBoundingClientRect();
            const missR = missionsSec.getBoundingClientRect();
            const ossR = ossSec ? ossSec.getBoundingClientRect() : null;
            const armR = armorySec ? armorySec.getBoundingClientRect() : null;
            const commsR = commsSec ? commsSec.getBoundingClientRect() : null;
            const arenaEl = document.getElementById('armory-battle-arena');
            const arenaR = arenaEl ? arenaEl.getBoundingClientRect() : null;
            const portalEl = document.getElementById('comms-warp-portal');
            const portalR = portalEl ? portalEl.getBoundingClientRect() : null;

            const heroDominant = heroR.bottom > vh * 0.62 && heroR.top >= -120;
            const inMissions = missR.top < vh * 0.72 && missR.bottom > 180;
            const inOss = Boolean(ossR && ossR.top < vh * 0.68 && ossR.bottom > 180);
            const inBattle = Boolean(arenaR && arenaR.top < vh * 0.85 && arenaR.bottom > 110);
            const inPortal = Boolean(portalR && portalR.top < vh * 0.92 && portalR.bottom > 80);
            const inComms = Boolean(commsR && commsR.top < vh * 0.62 && commsR.bottom > 100);

            // Sector 05: Comms Terminal -> fly Furnaceheart beside the Home Warp Portal
            if (inPortal || (inComms && !inBattle)) {
                sectorBattleControls.setMechPresent(false);
                if (!activeGoal || activeGoal.kind !== 'portal') {
                    hoverCard = null;
                    setVisitingHighlight(null);
                    mechFlightState.zone = 'portal';
                    launchQueue([{ kind: 'portal', dwell: 0 }], { isTouring: false });
                }
                return;
            }

            // Sector 04: Armory Mini Battle -> fly Furnaceheart into combat & engage hostiles so it takes damage!
            if (inBattle) {
                if (!activeGoal || activeGoal.kind !== 'battle') {
                    hoverCard = null;
                    setVisitingHighlight(null);
                    mechFlightState.zone = 'battle';
                    const shouldEngage = !battleAutoTriggered;
                    battleAutoTriggered = true;
                    launchQueue([{ kind: 'battle', dwell: 0, autoEngage: shouldEngage }], { isTouring: false });
                }
                return;
            }

            // Sector 03: Open-Source Contributions -> fly Furnaceheart near the Repair Forge (auto-heals damage!)
            if (inOss) {
                sectorBattleControls.setMechPresent(false);
                if (!activeGoal || activeGoal.kind !== 'forge') {
                    hoverCard = null;
                    setVisitingHighlight(null);
                    mechFlightState.zone = 'forge';
                    launchQueue([{ kind: 'forge', dwell: 0 }], { isTouring: false });
                }
                return;
            }

            // Sector 01: Hero -> fly Furnaceheart smoothly back into Hero bay
            if (heroDominant && mechFlightState.location !== 'hero' && !mechFlightState.isTouring) {
                sectorBattleControls.setMechPresent(false);
                hoverCard = null;
                setVisitingHighlight(null);
                mechFlightState.zone = 'hero';
                launchQueue([{ kind: 'hero' }], { isTouring: false });
                return;
            }

            // Sector 02: Mission Logs -> tour visible unvisited deployed missions & dock in center bay
            if (inMissions && !mechFlightState.isTouring && !hoverCard) {
                sectorBattleControls.setMechPresent(false);
                const cards = getVisibleMissionCards();
                const newlyVisible = cards.filter((c) => {
                    const slug = c.getAttribute('data-project-slug');
                    if (visitedSlugs.has(slug)) return false;
                    const r = c.getBoundingClientRect();
                    return r.top < vh * 0.88 && r.bottom > 110;
                });

                let interruptible = mechFlightState.location !== 'flying' || !activeGoal || activeGoal.kind === 'hub' || activeGoal.kind === 'forge' || activeGoal.kind === 'battle' || activeGoal.kind === 'portal';
                if (!interruptible && activeGoal.kind === 'card' && activeGoal.cardEl) {
                    const cr = activeGoal.cardEl.getBoundingClientRect();
                    interruptible = cr.bottom < 120 || cr.top > vh - 60;
                }

                if (newlyVisible.length > 0 && interruptible) {
                    hasDeployedToMissions = true;
                    mechFlightState.zone = 'missions';
                    const steps = newlyVisible.map((cardEl) => ({
                        kind: 'card',
                        cardEl,
                        dwell: cardEl.hasAttribute('data-upgrade-station') ? 2.6 : 1.1,
                        autoScroll: false
                    }));
                    steps.push({ kind: 'hub' });
                    launchQueue(steps, { isTouring: false });
                } else if (mechFlightState.location === 'hero' || (activeGoal && ['forge', 'battle', 'portal'].includes(activeGoal.kind))) {
                    hasDeployedToMissions = true;
                    mechFlightState.zone = 'missions';
                    launchQueue([{ kind: 'hub' }], { isTouring: false });
                }
                return;
            }

            // Between Armory upper dossier and battle arena: keep Furnaceheart perched smoothly without jumping
            if (armR && armR.top < vh * 0.8 && armR.bottom > 120) {
                return;
            }
        }

        window.addEventListener('scroll', () => {
            if (!scrollCheckQueued) {
                scrollCheckQueued = true;
                requestAnimationFrame(handleScrollSync);
            }
        }, { passive: true });

        // Wire Hero "START MISSION ↓" CTA so clicking launches Furnaceheart down to Missions!
        const startMissionBtn = document.getElementById('start-mission-cta');
        if (startMissionBtn) {
            startMissionBtn.addEventListener('click', () => {
                if (prefersReducedMotion || recruiterMode) return;
                visitedSlugs.clear();
                setTimeout(() => {
                    flightControls.flyDownFromHero();
                }, 260);
            });
        }

        // Public flight control hooks used across all 5 sectors
        flightControls = {
            startFullTour() {
                const cards = getVisibleMissionCards();
                if (!cards.length) return;
                hoverCard = null;
                visitedSlugs.clear();
                sectorBattleControls.setMechPresent(false);
                const steps = cards.map((cardEl) => ({
                    kind: 'card',
                    cardEl,
                    dwell: cardEl.hasAttribute('data-upgrade-station') ? 2.6 : 1.35,
                    autoScroll: true
                }));
                steps.push({ kind: 'hub' });
                playConsoleSfx('confirm');
                showToast(`FURNACEHEART LAUNCHED — TOURING ${cards.length} MISSIONS`);
                launchQueue(steps, { isTouring: true });
            },
            stopAndDock() {
                hoverCard = null;
                mechFlightState.isTouring = false;
                setVisitingHighlight(null);
                if (mechFlightState.location === 'flying') {
                    launchQueue([{ kind: 'hub' }], { isTouring: false });
                } else {
                    setLocation('missions-hub');
                }
                showToast('FURNACEHEART RETURNING TO CENTER BAY');
            },
            flyToCard(cardEl) {
                if (!cardEl || mechFlightState.isTouring) return;
                hoverCard = cardEl;
                launchQueue([{ kind: 'card', cardEl, dwell: 0, autoScroll: false }], { isTouring: false });
            },
            flyToRepairStation(cardEl) {
                if (!cardEl) return;
                hoverCard = null;
                launchQueue([
                    { kind: 'card', cardEl, dwell: 2.6, autoScroll: false },
                    { kind: 'hub' }
                ], { isTouring: false });
            },
            flyToSectorForge() {
                hoverCard = null;
                sectorBattleControls.setMechPresent(false);
                setVisitingHighlight(null);
                if (mechFlightState.hull >= 98) setMechHull(72);
                mechFlightState.zone = 'forge';
                launchQueue([{ kind: 'forge', dwell: 0 }], { isTouring: false });
            },
            flyToSectorBattle(autoEngage = true) {
                hoverCard = null;
                setVisitingHighlight(null);
                mechFlightState.zone = 'battle';
                launchQueue([{ kind: 'battle', dwell: 0, autoEngage }], { isTouring: false });
            },
            flyToSectorPortal() {
                hoverCard = null;
                sectorBattleControls.setMechPresent(false);
                setVisitingHighlight(null);
                mechFlightState.zone = 'portal';
                launchQueue([{ kind: 'portal', dwell: 0 }], { isTouring: false });
            },
            triggerWarpHome() {
                if (prefersReducedMotion || recruiterMode) {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                    return;
                }
                hoverCard = null;
                sectorBattleControls.setMechPresent(false);
                setVisitingHighlight(null);
                mechFlightState.zone = 'warping';
                launchQueue([{ kind: 'warp-jump', dwell: 0.72 }], { isTouring: false });
            },
            returnToHub() {
                hoverCard = null;
                if (mechFlightState.isTouring) return;
                if (mechFlightState.location === 'flying' && activeGoal && activeGoal.kind === 'card') {
                    setVisitingHighlight(null);
                    launchQueue([{ kind: 'hub' }], { isTouring: false });
                }
            },
            flyDownFromHero() {
                const cards = getVisibleMissionCards();
                if (!cards.length) return;
                const firstVisible = cards.filter((c) => {
                    const r = c.getBoundingClientRect();
                    return r.top < vh * 0.95 && r.bottom > 80;
                });
                const targets = firstVisible.length ? firstVisible : cards.slice(0, 2);
                const steps = targets.map((cardEl) => ({
                    kind: 'card',
                    cardEl,
                    dwell: cardEl.hasAttribute('data-upgrade-station') ? 2.6 : 1.25,
                    autoScroll: false
                }));
                steps.push({ kind: 'hub' });
                launchQueue(steps, { isTouring: false });
            },
            onFilterChanged() {
                visitedSlugs.clear();
                hoverCard = null;
                mechFlightState.isTouring = false;
                setVisitingHighlight(null);
                if (mechFlightState.location === 'flying' && activeGoal && activeGoal.kind === 'card') {
                    launchQueue([{ kind: 'hub' }], { isTouring: false });
                }
            }
        };

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopLoop(false);
            else if (activeGoal && !recruiterMode && !prefersReducedMotion) startLoop();
        });

        onViewModeChange((isRecruiter) => {
            if (isRecruiter) {
                activeGoal = null;
                queue = [];
                mechFlightState.isTouring = false;
                mechFlightState.isRepairing = false;
                mechFlightState.isUpgrading = false;
                mechFlightState.zone = 'hero';
                setVisitingHighlight(null);
                stopLoop(true);
                setLocation('hero');
            }
        });

        // If page opens directly at #missions, dock Furnaceheart in the middle bay immediately
        const missRect = missionsSec.getBoundingClientRect();
        if (missRect.top < vh * 0.65 && missRect.bottom > 120) {
            hasDeployedToMissions = true;
            setLocation('missions-hub');
        }
    }

    /* -----------------------------------------------------------------------
       6D. MISSION 3 (OP-03 — LLM PIPELINE EXPLORER) AI & NEURAL CHIP UPGRADE STATION
       Upgrades Furnaceheart from CHIP MK-I / AI v1.0 -> CHIP MK-II / AI v2.0 (+combat boost!)
       ----------------------------------------------------------------------- */
    function setupMission3UpgradeStation() {
        const widget = document.getElementById('upgrade-station-widget');
        const canvas = document.getElementById('upgrade-station-canvas');
        const readoutEl = document.getElementById('upgrade-status-readout');
        const chipTagEl = document.getElementById('upgrade-chip-tag');
        const aiTagEl = document.getElementById('upgrade-ai-tag');
        const cellsEl = document.getElementById('upgrade-hp-cells');
        const pctEl = document.getElementById('upgrade-pct-label');
        const dockBtn = document.getElementById('upgrade-dock-btn');
        if (!widget || !canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const W = 260;
        const H = 96;
        const FPS = 12;
        let elapsed = 0;
        let lastFrame = -1;
        let upgrading = false;
        let upgradeProgress = mechFlightState.aiProgress || 0;
        let completedToastFired = false;

        const dataPackets = Array.from({ length: 12 }, (_, i) => ({
            lane: i % 4,
            phase: (i * 0.17) % 1,
            dir: i % 2 === 0 ? 1 : -1
        }));

        function syncUpgradeUI() {
            const pct = Math.min(100, Math.round(upgradeProgress));
            const filled = Math.round(pct / 10);
            const maxed = pct >= 100;
            mechFlightState.aiProgress = pct;
            mechFlightState.aiUpgraded = maxed;

            if (pctEl) pctEl.textContent = `${pct}%`;
            if (cellsEl) {
                cellsEl.setAttribute('aria-label', `AI and neural chip firmware upgrade progress at ${pct} percent`);
                cellsEl.querySelectorAll('.repair-cell').forEach((cell, idx) => {
                    cell.classList.toggle('is-filled', idx < filled && !maxed);
                    cell.classList.toggle('is-upgraded', idx < filled && maxed);
                });
            }
            widget.classList.toggle('is-upgrading', upgrading);
            widget.classList.toggle('is-maxed', maxed);

            if (chipTagEl) {
                chipTagEl.textContent = maxed ? 'CHIP: MK-II OVERCLOCK ✓' : (upgrading ? 'CHIP: FLASHING DIE...' : 'CHIP: MK-I BASE');
                chipTagEl.classList.toggle('is-upgraded', maxed);
            }
            if (aiTagEl) {
                aiTagEl.textContent = maxed ? 'AI CORE: v2.0 ONLINE ✓' : (upgrading ? 'AI CORE: UPLOADING...' : 'AI CORE: v1.0');
                aiTagEl.classList.toggle('is-upgraded', maxed);
            }
            if (readoutEl) {
                if (upgrading) readoutEl.textContent = `FLASHING · ${pct}%`;
                else if (maxed) readoutEl.textContent = 'CHIP MK-II · AI v2.0 ✓';
                else readoutEl.textContent = 'CHIP MK-I · READY';
            }
            if (dockBtn) {
                if (upgrading) dockBtn.textContent = 'FLASHING CHIP & AI CORE...';
                else if (maxed) dockBtn.textContent = 'RE-CALIBRATE AI CORE v2.0';
                else dockBtn.textContent = 'UPGRADE CHIP & AI CORE';
            }
            notifyMechFlightChange();
        }

        function px(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        }

        function draw(frameIdx) {
            const maxed = upgradeProgress >= 100;
            const pal = {
                bg: '#040712',
                wall: '#091026',
                trace: '#1a2754',
                traceHot: upgrading ? '#c084fc' : (maxed ? '#36ADD9' : '#2647AA'),
                steel: '#131d3d',
                steelHi: '#2c4180',
                cyan: '#36ADD9',
                cyanHot: '#d6f7ff',
                violet: '#a855f7',
                violetHi: '#e9d5ff',
                gold: '#f5b82e',
                green: '#4ade80'
            };

            ctx.imageSmoothingEnabled = false;
            px(0, 0, W, H, pal.bg);

            // Neural PCB cleanroom backplate & copper/cyan circuit bus traces
            px(10, 8, W - 20, H - 16, pal.wall);
            for (let ty = 22; ty <= 72; ty += 16) {
                px(16, ty, W - 32, 2, pal.trace);
                px(24, ty, 34, 2, pal.traceHot);
                px(W - 58, ty, 34, 2, pal.traceHot);
            }
            // Diagonal / vertical bus branches feeding the center silicon chip socket
            [58, 76, 184, 202].forEach((tx) => {
                px(tx, 16, 2, H - 32, pal.trace);
            });

            // Animated data-bus pulses rushing along PCB traces into the central Neural Chip!
            if (!prefersReducedMotion) {
                dataPackets.forEach((dp) => {
                    const speed = upgrading ? 1.8 : (maxed ? 1.0 : 0.45);
                    const p = ((frameIdx / 12) * speed + dp.phase) % 1;
                    const yLane = 22 + dp.lane * 16;
                    const xPos = dp.dir > 0
                        ? Math.round(16 + p * 82)
                        : Math.round(W - 18 - p * 82);
                    const col = upgrading
                        ? (dp.lane % 2 === 0 ? pal.violetHi : pal.cyanHot)
                        : (maxed ? pal.cyan : pal.gold);
                    px(xPos, yLane - 1, 6, 4, col);
                });
            }

            // Gantry cleanroom corner pillars & status LEDs
            px(4, 4, 10, H - 8, pal.steel);
            px(W - 14, 4, 10, H - 8, pal.steel);
            px(4, 4, W - 8, 8, pal.steel);
            px(14, 10, W - 28, 2, pal.steelHi);
            const ledBlink = (frameIdx % 8) < 4;
            px(7, 6, 4, 4, upgrading ? pal.violet : (maxed ? pal.green : (ledBlink ? pal.cyan : pal.trace)));
            px(W - 11, 6, 4, 4, upgrading ? pal.cyanHot : (maxed ? pal.violet : (ledBlink ? pal.gold : pal.trace)));

            // CENTER SILICON NEURAL MICROCHIP SOCKET & DIE (CHIP MK-II)
            const cx = 130;
            const cy = 52;
            // Socket housing
            px(cx - 34, cy - 26, 68, 52, '#050816');
            px(cx - 34, cy - 26, 68, 2, upgrading ? pal.violet : (maxed ? pal.cyan : pal.steelHi));
            px(cx - 34, cy + 24, 68, 2, upgrading ? pal.violet : (maxed ? pal.cyan : pal.steelHi));
            // Gold IC chip pin legs (top, bottom, left, right)
            for (let pi = -22; pi <= 22; pi += 8) {
                px(cx + pi - 1, cy - 28, 3, 6, pal.gold);
                px(cx + pi - 1, cy + 22, 3, 6, pal.gold);
            }
            for (let pi = -14; pi <= 14; pi += 8) {
                px(cx - 36, cy + pi - 1, 6, 3, pal.gold);
                px(cx + 30, cy + pi - 1, 6, 3, pal.gold);
            }

            // Silicon die body
            px(cx - 26, cy - 18, 52, 36, '#0f172a');
            px(cx - 24, cy - 16, 48, 32, '#1e1b4b');
            // Inner glowing AI Neural Core grid inside the chip
            const coreCol = upgrading
                ? ((frameIdx % 2 === 0) ? pal.violetHi : pal.cyanHot)
                : (maxed ? pal.violet : pal.cyan);
            px(cx - 14, cy - 9, 28, 18, '#020617');
            px(cx - 12, cy - 7, 24, 14, coreCol);
            px(cx - 7, cy - 4, 14, 8, upgrading || maxed ? '#ffffff' : pal.cyanHot);
            // Tiny neural node traces radiating from core to chip corners
            px(cx - 20, cy - 12, 6, 2, coreCol);
            px(cx + 14, cy - 12, 6, 2, coreCol);
            px(cx - 20, cy + 10, 6, 2, coreCol);
            px(cx + 14, cy + 10, 6, 2, coreCol);

            // Vertical holographic AI Firmware Upload Field while flashing
            if (upgrading) {
                ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
                ctx.fillRect(cx - 38, 12, 76, H - 20);
                const sweepY = 14 + ((frameIdx * 6) % (H - 26));
                px(cx - 42, sweepY, 84, 2, pal.cyanHot);
                px(cx - 36, sweepY + 2, 72, 1, pal.violetHi);
            }

            // Twin Articulated Micro-Laser Chip Etcher & AI Flasher Arms
            const armIn = upgrading ? 18 + Math.round(Math.sin(frameIdx * 0.9) * 4) : 4;
            // Left arm
            px(30 + armIn, 12, 12, 6, pal.steelHi);
            px(34 + armIn, 18, 4, 14, pal.steel);
            px(34 + armIn, 30, 14, 4, pal.steelHi);
            px(48 + armIn, 30, 5, 4, upgrading ? pal.violetHi : pal.cyan);
            // Right arm
            px(W - 42 - armIn, 12, 12, 6, pal.steelHi);
            px(W - 38 - armIn, 18, 4, 14, pal.steel);
            px(W - 48 - armIn, 30, 14, 4, pal.steelHi);
            px(W - 53 - armIn, 30, 5, 4, upgrading ? pal.cyanHot : pal.violet);

            // Micro-laser flash beams converging directly onto the silicon chip core during upgrade!
            if (upgrading && !prefersReducedMotion) {
                ctx.strokeStyle = (frameIdx % 2 === 0) ? '#e9d5ff' : '#36ADD9';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(52 + armIn, 32);
                ctx.lineTo(cx - 6, cy - 2);
                ctx.moveTo(W - 52 - armIn, 32);
                ctx.lineTo(cx + 6, cy - 2);
                ctx.stroke();
            }

            // Bottom neural telemetry progress bar
            px(14, H - 10, W - 28, 4, '#020617');
            px(14, H - 10, Math.round(((W - 28) * upgradeProgress) / 100), 4, maxed ? pal.violet : pal.cyan);
        }

        function beginUpgrade(opts = {}) {
            if (upgradeProgress >= 100 && opts.resetIfFull) {
                upgradeProgress = 25;
                completedToastFired = false;
            }
            if (prefersReducedMotion) {
                upgradeProgress = 100;
                upgrading = false;
                syncUpgradeUI();
                draw(0);
                if (!opts.silentToast) showToast('OP-03 UPGRADE STATION // CHIP MK-II & AI v2.0 INSTALLED');
                return;
            }
            upgrading = true;
            syncUpgradeUI();
            playConsoleSfx('confirm');
        }

        upgradeStationControls = {
            beginUpgrade,
            onMechDepart() {
                if (upgrading) {
                    upgrading = false;
                    syncUpgradeUI();
                }
            },
            getProgressPct: () => Math.min(100, Math.round(upgradeProgress))
        };

        if (dockBtn) {
            dockBtn.addEventListener('click', () => {
                const op3Card = document.querySelector('#missions-grid .mission-card[data-upgrade-station="true"]');
                beginUpgrade({ resetIfFull: true, silentToast: false });
                if (op3Card && !prefersReducedMotion && !recruiterMode) {
                    flightControls.flyToRepairStation(op3Card);
                }
            });
        }

        const loop = createVisibilityLoop(widget, (dt) => {
            if (!prefersReducedMotion) elapsed += dt;
            if (upgrading && !prefersReducedMotion) {
                upgradeProgress = Math.min(100, upgradeProgress + dt * 42);
                syncUpgradeUI();
                if (upgradeProgress >= 100 && !completedToastFired) {
                    completedToastFired = true;
                    upgrading = false;
                    setMechEmotion('smug', { duration: 4200, force: true });
                    syncUpgradeUI();
                    playConsoleSfx('confirm');
                    showToast('OP-03 UPGRADE COMPLETE // CHIP MK-II & AI v2.0 ONLINE!');
                }
            }
            const frameIdx = prefersReducedMotion ? 0 : Math.floor(elapsed * FPS);
            if (frameIdx === lastFrame && dt > 0) return;
            lastFrame = frameIdx;
            draw(frameIdx);
        });

        onThemeChange(() => {
            lastFrame = -1;
            if (!recruiterMode) loop.renderOnce();
        });

        syncUpgradeUI();
        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    /* -----------------------------------------------------------------------
       6E. SECTOR 03 — FURNACEHEART REPAIR FORGE CONTROLLER (#opensource)
       Syncs live with shared mechFlightState.hull (heals Sector 04 damage!)
       ----------------------------------------------------------------------- */
    function setupSector03RepairForge() {
        const panel = document.getElementById('allied-repair-center');
        const badgeEl = document.getElementById('allied-repair-badge');
        const subEl = document.getElementById('allied-repair-sub');
        const cellsEl = document.getElementById('allied-repair-cells');
        const pctEl = document.getElementById('allied-repair-pct');
        const reactorChip = document.getElementById('allied-chip-reactor');
        const servosChip = document.getElementById('allied-chip-servos');
        const flyBtn = document.getElementById('allied-forge-fly-btn');
        if (!panel) return;

        function renderForgeUI() {
            const pct = Math.round(mechFlightState.hull);
            const filled = Math.round(pct / 10);
            const atForge = mechFlightState.zone === 'forge' && mechFlightState.location === 'flying';
            const welding = atForge && pct < 100;

            panel.classList.toggle('is-welding', welding);
            if (pctEl) pctEl.textContent = `${pct}%`;
            if (cellsEl) {
                cellsEl.setAttribute('aria-label', `Furnaceheart hull armor integrity at ${pct} percent`);
                cellsEl.querySelectorAll('.repair-cell').forEach((cell, idx) => {
                    cell.classList.toggle('is-critical', idx < filled && pct < 50);
                    cell.classList.toggle('is-filled', idx < filled && pct >= 50 && pct < 98);
                    cell.classList.toggle('is-restored', idx < filled && pct >= 98);
                });
            }
            if (badgeEl) {
                if (welding) {
                    badgeEl.textContent = `WELDING // ${pct}%`;
                    badgeEl.className = 'status-pill badge-merged';
                } else if (pct < 65) {
                    badgeEl.textContent = `DAMAGED // ${pct}%`;
                    badgeEl.className = 'status-pill badge-reviewed';
                } else if (atForge) {
                    badgeEl.textContent = 'MECH AT FORGE ✓';
                    badgeEl.className = 'status-pill badge-merged';
                } else {
                    badgeEl.textContent = 'FORGE READY';
                    badgeEl.className = 'status-pill badge-open';
                }
            }
            if (subEl) {
                if (welding) {
                    subEl.textContent = `Furnaceheart docked beside the Industrial Forge — molten hearth welding hull back to 100% (${pct}%).`;
                } else if (pct < 65) {
                    subEl.textContent = `Battle damage from Sector 04 detected (${pct}% hull). Click below or hover here to restore Furnaceheart!`;
                } else {
                    subEl.textContent = 'Fly Furnaceheart near the forge to weld armor damage taken in Sector 04 back to 100%.';
                }
            }
            if (reactorChip) reactorChip.textContent = welding ? 'FORGE HEARTH: WELDING' : 'FORGE HEARTH: HOT';
            if (servosChip) servosChip.textContent = pct < 65 ? 'ARMOR: NEEDS REPAIR' : 'BAY 03: OPTIMAL';
            if (flyBtn) {
                flyBtn.textContent = welding
                    ? 'WELDING FURNACEHEART...'
                    : (pct < 98 ? `REPAIR DAMAGE (${pct}%)` : 'FLY MECH TO FORGE & REPAIR');
            }
        }

        if (flyBtn) {
            flyBtn.addEventListener('click', () => {
                if (prefersReducedMotion || recruiterMode) {
                    setMechHull(100);
                    renderForgeUI();
                    showToast('BAY 03 REPAIR FORGE // FURNACEHEART RESTORED 100%');
                    return;
                }
                flightControls.flyToSectorForge();
            });
        }

        mechFlightState.listeners.push(renderForgeUI);
        renderForgeUI();
    }

    /* -----------------------------------------------------------------------
       6F. SECTOR 04 — AUTOMATIC ONE-SHOT WAR PROVING GROUNDS (#armory)
       Uses uploaded 41-frame pixel-art Assault Bot sprite sheet (enemy-bot-sheet.webp).
       Runs automatically start-to-finish once per visit — NEVER loops!
       ----------------------------------------------------------------------- */
    function setupSector04MiniBattle() {
        const panel = document.getElementById('armory-battle-arena');
        const canvas = document.getElementById('battle-arena-canvas');
        const badgeEl = document.getElementById('battle-status-badge');
        const hullCellsEl = document.getElementById('battle-hull-cells');
        const hullPctEl = document.getElementById('battle-hull-pct');
        const enemyCellsEl = document.getElementById('battle-enemy-cells');
        const enemyPctEl = document.getElementById('battle-enemy-pct');
        const logEl = document.getElementById('battle-log-line');
        const salvoBtn = document.getElementById('battle-salvo-btn');
        const repairJump = document.getElementById('battle-repair-jump');
        if (!panel || !canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const W = 560;
        const H = 184;
        const BOT_CELL_W = 56;
        const BOT_CELL_H = 48;
        const BOT_DRAW_W = 112; // Crisp 2x integer pixel scale
        const BOT_DRAW_H = 96;
        const DECK_Y = 136;

        // Exact 41-frame sprite sheet animations measured from uploaded enemy-bot-sheet.webp
        const BOT_ANIMS = {
            walk:   { start: 0,  end: 7,  fps: 10 },
            idle:   { start: 8,  end: 15, fps: 8  },
            chest:  { start: 16, end: 23, fps: 11, fireFrame: 16 },
            cannon: { start: 28, end: 39, fps: 12, fireFrame: 35 }
        };

        const botImg = new Image();
        let botReady = false;
        botImg.decoding = 'async';
        botImg.onload = () => {
            botReady = true;
            updateAndDraw(0);
        };
        botImg.src = './assets/mech/enemy-bot-sheet.webp';

        let time = 0;
        let phase = 'waiting'; // 'waiting' | 'running' | 'completed' — NEVER loops once 'completed'!
        let mechPresent = false;
        let underFireTimer = 0;
        let autoCounterTimer = 1.45;
        const shots = [];
        const bursts = [];
        const popups = [];

        // Two Heavy Assault Bots using the user's real sprite sheet (march in from right -> fight -> stay destroyed!)
        const bots = [
            {
                id: 'ASSAULT BOT-01',
                x: 590,
                targetX: 358,
                hp: 44,
                maxHp: 44,
                anim: 'walk',
                animTime: 0,
                firedThisAnim: false,
                fireCd: 0.45,
                nextAttack: 'chest',
                hitFlash: 0
            },
            {
                id: 'CANNON BOT-02',
                x: 660,
                targetX: 468,
                hp: 50,
                maxHp: 50,
                anim: 'walk',
                animTime: 0,
                firedThisAnim: false,
                fireCd: 1.10,
                nextAttack: 'cannon',
                hitFlash: 0
            }
        ];

        function getEnemyTotalPct() {
            const total = bots.reduce((s, e) => s + e.maxHp, 0) || 1;
            const alive = bots.reduce((s, e) => s + Math.max(0, e.hp), 0);
            return Math.round((alive / total) * 100);
        }

        function syncBattleUI(customMsg) {
            const hPct = Math.round(mechFlightState.hull);
            const hFill = Math.round(hPct / 10);
            const ePct = getEnemyTotalPct();
            const eFill = Math.round(ePct / 10);

            if (hullPctEl) hullPctEl.textContent = `${hPct}%`;
            if (hullCellsEl) {
                hullCellsEl.setAttribute('aria-label', `Furnaceheart battle hull integrity at ${hPct} percent`);
                hullCellsEl.querySelectorAll('.repair-cell').forEach((cell, idx) => {
                    cell.classList.toggle('is-critical', idx < hFill && hPct < 50);
                    cell.classList.toggle('is-filled', idx < hFill && hPct >= 50 && hPct < 98);
                    cell.classList.toggle('is-restored', idx < hFill && hPct >= 98);
                });
            }
            if (enemyPctEl) enemyPctEl.textContent = `${ePct}%`;
            if (enemyCellsEl) {
                enemyCellsEl.setAttribute('aria-label', `Hostile assault bots health at ${ePct} percent`);
                enemyCellsEl.querySelectorAll('.repair-cell').forEach((cell, idx) => {
                    cell.classList.toggle('is-hostile', idx < eFill);
                });
            }
            panel.classList.toggle('is-under-fire', underFireTimer > 0 && phase === 'running');
            if (badgeEl) {
                if (phase === 'completed') {
                    badgeEl.textContent = 'WAR CONCLUDED ✓';
                    badgeEl.className = 'status-pill badge-merged';
                } else if (phase === 'running' && hPct < 55) {
                    badgeEl.textContent = `HULL CRITICAL // ${hPct}%`;
                    badgeEl.className = 'status-pill badge-reviewed';
                } else if (phase === 'running') {
                    badgeEl.textContent = 'AUTO-WAR ACTIVE';
                    badgeEl.className = 'status-pill badge-reviewed';
                } else {
                    badgeEl.textContent = 'HOSTILE BOTS INBOUND';
                    badgeEl.className = 'status-pill badge-open';
                }
            }
            if (salvoBtn) {
                if (phase === 'completed') {
                    salvoBtn.disabled = true;
                    salvoBtn.textContent = 'WAR CONCLUDED ✓';
                } else {
                    salvoBtn.disabled = false;
                    salvoBtn.textContent = 'ASSIST COUNTER-SALVO';
                }
            }
            if (customMsg && logEl) logEl.textContent = customMsg;
        }

        function startAutoWarOnce() {
            // Strict one-shot guard: NEVER restart or loop once started or completed!
            if (phase !== 'waiting') return;
            if (prefersReducedMotion) {
                bots.forEach((b) => { b.x = b.targetX; b.hp = 0; });
                damageMechHull(32);
                phase = 'completed';
                syncBattleUI(`Automatic skirmish concluded — Furnaceheart armor at ${Math.round(mechFlightState.hull)}%. Visit Sector 03 Repair Forge to weld damage.`);
                updateAndDraw(0);
                return;
            }
            phase = 'running';
            autoCounterTimer = 1.15;
            setMechEmotion('angry', { duration: 2800, force: true });
            playConsoleSfx('lock');
            syncBattleUI('Hostile Assault Bots marching into Sector 04 — automatic battle engaged!');
        }

        function fireCounterSalvo(manualAssist = false) {
            if (phase === 'completed') return;
            if (phase === 'waiting') startAutoWarOnce();
            const targets = bots.filter((b) => b.hp > 0);
            if (!targets.length) return;
            // Focus fire on the frontmost surviving bot first
            const pick = targets[0];
            const aiBonus = mechFlightState.aiUpgraded ? 4 : 0;
            const boltKind = mechFlightState.aiUpgraded ? 'overclock' : 'cyan';
            shots.push({
                fromPlayer: true,
                kind: boltKind,
                x: 122,
                y: 84,
                vx: 375,
                vy: (92 - 84) * 0.4,
                dmg: (manualAssist ? 20 : 18) + aiBonus
            });
            shots.push({
                fromPlayer: true,
                kind: boltKind,
                x: 114,
                y: 96,
                vx: 345,
                vy: (96 - 96),
                dmg: (manualAssist ? 16 : 14) + aiBonus
            });
            playConsoleSfx('lock');
            setMechEmotion('angry', { duration: 1600, force: true });
            if (manualAssist) syncBattleUI(`Furnaceheart fired assisted twin cyan salvo at ${pick.id}!`);
        }

        function finishWarPermanently(reasonText) {
            if (phase === 'completed') return;
            phase = 'completed';
            shots.length = 0;
            underFireTimer = 0;
            panel.classList.remove('is-under-fire');
            playConsoleSfx('confirm');
            const hNow = Math.round(mechFlightState.hull);
            setMechEmotion(hNow <= 28 ? 'afraid' : 'smug', { duration: 4800, force: true });
            syncBattleUI(reasonText || `Hostile bots destroyed! Furnaceheart armor at ${hNow}% — fly up to Sector 03 Repair Forge to heal.`);
            showToast(`SECTOR 04 WAR COMPLETE (HULL ${hNow}%) — REPAIR AT SECTOR 03 FORGE`);
        }

        function px(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        }

        function updateAndDraw(dt) {
            if (!prefersReducedMotion && dt > 0) {
                time += dt;
                if (underFireTimer > 0) {
                    underFireTimer = Math.max(0, underFireTimer - dt);
                    if (underFireTimer === 0) panel.classList.remove('is-under-fire');
                }

                // Automatic one-shot war progression (never loops once completed!)
                if (phase === 'running') {
                    const aliveBots = bots.filter((b) => b.hp > 0);
                    if (aliveBots.length === 0) {
                        finishWarPermanently();
                    } else {
                        let anyPositioned = false;
                        aliveBots.forEach((b) => {
                            if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

                            // Stage 1: Bot marches in from right using its real 8-frame walk animation (F00..F07)
                            if (b.x > b.targetX) {
                                b.anim = 'walk';
                                b.animTime += dt;
                                b.x = Math.max(b.targetX, b.x - 165 * dt);
                                if (b.x <= b.targetX) {
                                    b.anim = 'idle';
                                    b.animTime = 0;
                                }
                                return;
                            }

                            anyPositioned = true;
                            b.animTime += dt;

                            // Stage 2: Execute attack animations (chest orange burst or top green plasma cannon!)
                            if (b.anim === 'chest' || b.anim === 'cannon') {
                                const cfg = BOT_ANIMS[b.anim];
                                const curFrame = cfg.start + Math.floor(b.animTime * cfg.fps);
                                if (!b.firedThisAnim && curFrame >= cfg.fireFrame) {
                                    b.firedThisAnim = true;
                                    if (b.anim === 'chest') {
                                        // Twin orange chest gun plasma bursts
                                        shots.push({ fromPlayer: false, kind: 'orange', x: b.x - 36, y: DECK_Y - 54, vx: -285, vy: 2, dmg: 7 });
                                        shots.push({ fromPlayer: false, kind: 'orange', x: b.x - 42, y: DECK_Y - 46, vx: -270, vy: -2, dmg: 5 });
                                    } else {
                                        // High-powered green shoulder cannon lance
                                        shots.push({ fromPlayer: false, kind: 'green', x: b.x - 44, y: DECK_Y - 82, vx: -335, vy: 12, dmg: 11 });
                                    }
                                }
                                if (curFrame > cfg.end) {
                                    b.anim = 'idle';
                                    b.animTime = 0;
                                    b.firedThisAnim = false;
                                    b.fireCd = 1.50 + (b.id.includes('02') ? 0.40 : 0);
                                    b.nextAttack = b.nextAttack === 'chest' ? 'cannon' : 'chest';
                                }
                            } else {
                                b.fireCd -= dt;
                                if (b.fireCd <= 0) {
                                    b.anim = b.nextAttack;
                                    b.animTime = 0;
                                    b.firedThisAnim = false;
                                }
                            }
                        });

                        // Automatic Furnaceheart return fire once bots are in range (ensures battle concludes automatically!)
                        if (anyPositioned) {
                            autoCounterTimer -= dt;
                            if (autoCounterTimer <= 0) {
                                autoCounterTimer = 1.05;
                                fireCounterSalvo(false);
                            }
                        }
                    }
                }

                // Step projectiles & resolve hits
                for (let i = shots.length - 1; i >= 0; i--) {
                    const s = shots[i];
                    s.x += s.vx * dt;
                    s.y += s.vy * dt;

                    if (s.fromPlayer) {
                        const hitBot = bots.find((b) => b.hp > 0 && Math.abs(s.x - b.x) < 34);
                        if (hitBot) {
                            hitBot.hp = Math.max(0, hitBot.hp - s.dmg);
                            hitBot.hitFlash = 0.16;
                            bursts.push({ x: hitBot.x - 16, y: s.y, life: 0, maxLife: 0.36, color: '#36ADD9' });
                            popups.push({ x: hitBot.x - 10, y: DECK_Y - 96, text: `-${s.dmg}`, life: 0, color: '#7ce0ff' });
                            shots.splice(i, 1);
                            if (hitBot.hp <= 0) {
                                // Big final bot destruction explosion burst
                                bursts.push({ x: hitBot.x - 8, y: DECK_Y - 46, life: 0, maxLife: 0.58, color: '#ff6b1a' });
                                bursts.push({ x: hitBot.x + 12, y: DECK_Y - 62, life: 0, maxLife: 0.48, color: '#fef08a' });
                                playConsoleSfx('confirm');
                                syncBattleUI(`${hitBot.id} destroyed!`);
                            } else {
                                syncBattleUI(`Furnaceheart counter-salvo hit ${hitBot.id} (-${s.dmg}).`);
                            }
                            continue;
                        }
                    } else if (s.x <= 122) {
                        // Enemy bot chest gun / green plasma lance strikes Furnaceheart -> real hull damage!
                        damageMechHull(s.dmg);
                        underFireTimer = 0.28;
                        const hitCol = s.kind === 'green' ? '#4ade80' : '#ef4444';
                        bursts.push({ x: 108, y: Math.max(46, Math.min(130, s.y)), life: 0, maxLife: 0.40, color: hitCol });
                        popups.push({ x: 118, y: Math.max(36, s.y - 14), text: `-${s.dmg} HULL`, life: 0, color: s.kind === 'green' ? '#86efac' : '#fca5a5' });
                        playConsoleSfx('error');
                        shots.splice(i, 1);
                        const hNow = Math.round(mechFlightState.hull);
                        if (hNow <= 26) {
                            bots.forEach((b) => { b.hp = 0; });
                            finishWarPermanently(`CRITICAL ARMOR (${hNow}%) — Furnaceheart overloaded the bots with an emergency pulse! Fly to Sector 03 Repair Forge.`);
                        } else {
                            setMechEmotion(hNow <= 48 ? 'afraid' : 'pained', { duration: 1500, force: true });
                            syncBattleUI(`Hostile ${s.kind === 'green' ? 'green plasma lance' : 'chest volley'} hit Furnaceheart (-${s.dmg})! Hull now ${hNow}%.`);
                        }
                        continue;
                    }

                    if (s.x < -20 || s.x > W + 40 || s.y < -20 || s.y > H + 20) shots.splice(i, 1);
                }

                for (let i = bursts.length - 1; i >= 0; i--) {
                    bursts[i].life += dt;
                    if (bursts[i].life >= bursts[i].maxLife) bursts.splice(i, 1);
                }
                for (let i = popups.length - 1; i >= 0; i--) {
                    popups[i].life += dt;
                    popups[i].y -= dt * 24;
                    if (popups[i].life >= 0.85) popups.splice(i, 1);
                }
            }

            // DRAW PROVING GROUNDS PIXEL SCENE (560x184)
            ctx.imageSmoothingEnabled = false;
            px(0, 0, W, H, '#050914');
            px(0, 0, W, 134, '#081022');
            for (let gx = 0; gx < W; gx += 28) px(gx, 0, 1, 134, 'rgba(38, 71, 170, 0.22)');
            for (let gy = 20; gy < 134; gy += 24) px(0, gy, W, 1, 'rgba(38, 71, 170, 0.20)');
            // Armored deck floor + caution hazard combat line
            px(0, 134, W, 50, '#101824');
            px(0, 134, W, 3, '#2647AA');
            for (let sx = 12; sx < W - 12; sx += 24) {
                px(sx, 140, 12, 4, '#f5b82e');
                px(sx + 12, 140, 12, 4, '#000102');
            }

            // Left Combat Zone Pad for Furnaceheart
            px(44, 132, 114, 6, mechFlightState.hull < 55 ? '#ef4444' : '#36ADD9');
            px(60, 134, 82, 2, '#d6f7ff');
            px(164, 116, 16, 22, '#1f2937');
            px(166, 118, 12, 4, '#f5b82e');

            // Standby Furnaceheart if not currently hovering via the fixed overlay
            if (!mechPresent || prefersReducedMotion) {
                const fSheet = getReadyMechSheet('idle-e', 'idle-se');
                if (fSheet) {
                    ctx.save();
                    ctx.globalAlpha = prefersReducedMotion ? 1 : 0.45;
                    ctx.drawImage(fSheet.img, 0, 0, MECH_FRAME_W, MECH_FRAME_H, 52, 24, 96, 112);
                    ctx.restore();
                }
            }

            // Draw the 2 Uploaded Pixel-Art Enemy Assault Bots (or their quiet smoking wreckage once defeated!)
            bots.forEach((b, idx) => {
                const bx = Math.round(b.x);
                if (b.hp <= 0) {
                    // Smoking destroyed bot wreckage (stays permanently — no respawn/loop!)
                    px(bx - 28, DECK_Y - 12, 48, 12, '#1e293b');
                    px(bx - 22, DECK_Y - 20, 28, 10, '#334155');
                    px(bx - 12, DECK_Y - 14, 10, 6, '#9a3412');
                    px(bx - 26, DECK_Y - 4, 52, 4, '#0f172a');
                    if (!prefersReducedMotion) {
                        for (let si = 0; si < 3; si++) {
                            const sp = ((time * 0.45) + si * 0.33 + idx * 0.2) % 1;
                            const sx = Math.round(bx - 10 + Math.sin(sp * 6 + idx) * 6);
                            const sy = Math.round(DECK_Y - 22 - sp * 34);
                            px(sx, sy, 6, 4, `rgba(100, 116, 139, ${(1 - sp) * 0.48})`);
                        }
                    }
                    return;
                }

                // Ground shadow under heavy steel feet
                px(bx - 28, DECK_Y - 2, 50, 6, 'rgba(0, 1, 2, 0.62)');

                if (botReady) {
                    const cfg = BOT_ANIMS[b.anim] || BOT_ANIMS.idle;
                    const span = cfg.end - cfg.start + 1;
                    const frameIdx = prefersReducedMotion
                        ? BOT_ANIMS.idle.start
                        : (b.anim === 'chest' || b.anim === 'cannon')
                            ? Math.min(cfg.end, cfg.start + Math.floor(b.animTime * cfg.fps))
                            : cfg.start + (Math.floor(b.animTime * cfg.fps) % span);

                    // Frame anchor sits at x=44 inside 56px cell -> align right-heavy body cleanly at bx
                    const drawX = Math.round(bx - 64);
                    const drawY = Math.round(DECK_Y - BOT_DRAW_H + 2);
                    ctx.drawImage(
                        botImg,
                        frameIdx * BOT_CELL_W, 0, BOT_CELL_W, BOT_CELL_H,
                        drawX, drawY, BOT_DRAW_W, BOT_DRAW_H
                    );
                    if (b.hitFlash > 0) {
                        ctx.fillStyle = 'rgba(124, 224, 255, 0.48)';
                        ctx.fillRect(bx - 24, DECK_Y - 82, 46, 72);
                    }
                }

                // Crisp pixel HP bar floating above each bot
                px(bx - 22, DECK_Y - 104, 44, 5, '#000102');
                px(bx - 21, DECK_Y - 103, Math.round((b.hp / b.maxHp) * 42), 3, '#fb7185');
            });

            // Draw Laser / Plasma Projectiles (Cyan/Overclocked-Violet Furnaceheart salvos, Orange bot chest bursts, Green bot lances!)
            shots.forEach((s) => {
                if (s.fromPlayer) {
                    if (s.kind === 'overclock') {
                        px(s.x - 12, s.y - 3, 22, 6, '#c084fc');
                        px(s.x - 6,  s.y - 1, 14, 2, '#f5d0fe');
                    } else {
                        px(s.x - 10, s.y - 2, 18, 4, '#36ADD9');
                        px(s.x - 4,  s.y - 1, 10, 2, '#d6f7ff');
                    }
                } else if (s.kind === 'green') {
                    px(s.x - 14, s.y - 3, 24, 6, '#22c55e');
                    px(s.x - 10, s.y - 1, 16, 2, '#dcfce7');
                } else {
                    px(s.x - 8, s.y - 2, 16, 5, '#ef4444');
                    px(s.x - 5, s.y - 1, 10, 3, '#fef08a');
                }
            });

            // Draw Pixel Explosion Bursts
            bursts.forEach((b) => {
                const r = Math.round(6 + (b.life / b.maxLife) * 20);
                px(b.x - r, b.y - Math.round(r * 0.5), r * 2, r, b.color);
                px(b.x - Math.round(r * 0.5), b.y - Math.round(r * 0.25), r, Math.round(r * 0.5), '#fef9c3');
            });

            // Draw Floating Damage Numbers
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            popups.forEach((p) => {
                ctx.fillStyle = '#000102';
                ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
            });
        }

        sectorBattleControls = {
            engageWave: startAutoWarOnce,
            fireCounterSalvo: () => fireCounterSalvo(true),
            setMechPresent(present) {
                mechPresent = Boolean(present);
                if (mechPresent && phase === 'waiting') startAutoWarOnce();
            },
            isActive: () => phase === 'running',
            isCompleted: () => phase === 'completed'
        };

        // Automatic one-shot trigger via IntersectionObserver as soon as Sector 04 Battle enters view
        if (typeof IntersectionObserver !== 'undefined') {
            const autoIo = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && !recruiterMode && phase === 'waiting' && performance.now() >= mechFlightState.warpGuardUntil) {
                        startAutoWarOnce();
                        if (!prefersReducedMotion) flightControls.flyToSectorBattle(true);
                        autoIo.disconnect();
                    }
                });
            }, { threshold: 0.35 });
            autoIo.observe(panel);
        }

        if (salvoBtn) {
            salvoBtn.addEventListener('click', () => {
                if (phase === 'completed') return;
                if (!mechPresent && !prefersReducedMotion && !recruiterMode) {
                    flightControls.flyToSectorBattle(true);
                }
                fireCounterSalvo(true);
            });
        }
        if (repairJump) {
            repairJump.addEventListener('click', () => {
                setTimeout(() => {
                    if (!prefersReducedMotion && !recruiterMode) flightControls.flyToSectorForge();
                }, 280);
            });
        }

        const loop = createVisibilityLoop(panel, (dt) => {
            updateAndDraw(dt);
        });

        mechFlightState.listeners.push(() => syncBattleUI());
        syncBattleUI();
        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    /* -----------------------------------------------------------------------
       6G. SECTOR 05 — QUANTUM HOME WARP PORTAL (#comms -> #briefing)
       ----------------------------------------------------------------------- */
    function setupSector05WarpPortal() {
        const panel = document.getElementById('comms-warp-portal');
        const stage = document.getElementById('warp-portal-stage');
        const canvas = document.getElementById('warp-portal-canvas');
        const statusEl = document.getElementById('warp-portal-status');
        const btn = document.getElementById('warp-portal-btn');
        if (!panel || !canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const W = 600;
        const H = 350;
        let time = 0;
        let overdrive = false;
        let hovered = false;

        // Load user's crisp pixel-art Voltaic Rift sprite (197x153 lossless transparent WebP)
        const riftImg = new Image();
        let riftReady = false;
        riftImg.decoding = 'async';
        riftImg.onload = () => {
            riftReady = true;
            draw();
        };
        riftImg.src = './assets/mech/voltaic-rift-portal.webp';

        // Deterministic PRNG for crackling pixel lightning bolts
        function hash01(n) {
            const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
            return x - Math.floor(x);
        }

        function px(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        }

        function drawDitherEllipse(cx, cy, rx, ry, color, stride = 2) {
            ctx.fillStyle = color;
            for (let dy = -ry; dy <= ry; dy += stride) {
                const ny = dy / (ry + 0.4);
                const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - ny * ny)));
                for (let dx = -span; dx <= span; dx += stride) {
                    if ((((dx + dy) / stride) & 1) === 0) {
                        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), stride, stride);
                    }
                }
            }
        }

        function drawPixelBolt(x0, y0, x1, y1, seed, jitter, glowCol, coreCol) {
            const segs = 7;
            let pxPrev = x0;
            let pyPrev = y0;
            const dx = x1 - x0;
            const dy = y1 - y0;
            const len = Math.max(1, Math.hypot(dx, dy));
            const nx = -dy / len;
            const ny = dx / len;

            for (let i = 1; i <= segs; i++) {
                const t = i / segs;
                const offset = i === segs ? 0 : (hash01(seed + i * 19.3) - 0.5) * 2 * jitter;
                const pxCur = Math.round(x0 + dx * t + nx * offset);
                const pyCur = Math.round(y0 + dy * t + ny * offset);
                const steps = Math.max(Math.abs(pxCur - pxPrev), Math.abs(pyCur - pyPrev), 1);
                for (let s = 0; s <= steps; s += 2) {
                    const bx = Math.round(pxPrev + ((pxCur - pxPrev) * s) / steps);
                    const by = Math.round(pyPrev + ((pyCur - pyPrev) * s) / steps);
                    px(bx - 2, by - 2, 5, 5, glowCol);
                    px(bx - 1, by - 1, 2, 2, coreCol);
                }
                pxPrev = pxCur;
                pyPrev = pyCur;
            }
        }

        function draw() {
            // 100% TRANSPARENT CANVAS — Voltaic Rift tears directly open on the webpage with zero enclosing box!
            ctx.clearRect(0, 0, W, H);
            ctx.imageSmoothingEnabled = false;
            const speed = overdrive ? 3.5 : (hovered ? 1.9 : 1.3);
            const f12 = Math.floor(time * 12);
            const boltTick = Math.floor(time * (overdrive ? 18 : 9));

            // 1. Massive Direct-on-Page Voltaic Rift geometry (2.06x pixel scale — floating freely!)
            const baseScale = 2.06;
            const pulseAmt = prefersReducedMotion ? 0 : Math.sin(time * speed * 2.4) * (overdrive ? 0.065 : 0.032);
            const riftScale = baseScale * (1 + pulseAmt);
            const drawW = Math.round(197 * riftScale);
            const drawH = Math.round(153 * riftScale);
            const tremorX = (!prefersReducedMotion && overdrive) ? Math.round((hash01(f12 * 3.1) - 0.5) * 7) : 0;
            const tremorY = (!prefersReducedMotion && overdrive) ? Math.round((hash01(f12 * 7.7) - 0.5) * 7) : Math.round(Math.sin(time * 2.2) * 3);
            const rx0 = Math.round(W / 2 - drawW / 2) + tremorX;
            const ry0 = Math.round(H / 2 - drawH / 2) + tremorY;

            // Exact normalized coordinates measured from voltaic-rift-portal.webp (197x153)
            const nexusX = Math.round(rx0 + drawW * 0.522);
            const nexusY = Math.round(ry0 + drawH * 0.576);
            const tipTR = { x: Math.round(rx0 + drawW * 0.883), y: Math.round(ry0 + drawH * 0.04) };
            const tipBL = { x: Math.round(rx0 + drawW * 0.05), y: Math.round(ry0 + drawH * 0.94) };
            const tipBR = { x: Math.round(rx0 + drawW * 0.95), y: Math.round(ry0 + drawH * 0.94) };
            const arms = [tipTR, tipBL, tipBR];

            // 2. Organic radial molten-ember & electric-cyan bleed glowing directly onto the webpage
            const glowPulse = prefersReducedMotion ? 0 : Math.round(Math.sin(time * speed * 2.8) * 14);
            const rad = ctx.createRadialGradient(nexusX, nexusY, 16, nexusX, nexusY, 195 + glowPulse);
            rad.addColorStop(0, overdrive ? 'rgba(124, 224, 255, 0.52)' : 'rgba(255, 130, 30, 0.42)');
            rad.addColorStop(0.42, 'rgba(194, 65, 12, 0.24)');
            rad.addColorStop(0.75, 'rgba(54, 173, 217, 0.10)');
            rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = rad;
            ctx.beginPath();
            ctx.arc(nexusX, nexusY, 198 + glowPulse, 0, Math.PI * 2);
            ctx.fill();

            // Subtle pixel-dithered heat halo right around the fissure arms (stays safely inside canvas edges)
            drawDitherEllipse(nexusX, nexusY, 152 + Math.round(glowPulse * 0.6), 98 + Math.round(glowPulse * 0.4), 'rgba(245, 184, 46, 0.16)', 4);

            // Expanding translucent dimensional shockwave rings fading to 0 well before canvas edges
            if (!prefersReducedMotion) {
                const ringCount = overdrive ? 3 : 2;
                for (let ri = 0; ri < ringCount; ri++) {
                    const rp = ((time * (overdrive ? 1.5 : 0.42)) + ri / ringCount) % 1;
                    const rrX = Math.round(32 + rp * 175);
                    const rrY = Math.round(20 + rp * 112);
                    ctx.strokeStyle = overdrive
                        ? `rgba(124, 224, 255, ${(1 - rp) * 0.72})`
                        : `rgba(245, 184, 46, ${(1 - rp) * 0.36})`;
                    ctx.lineWidth = overdrive ? 3 : 2;
                    ctx.beginPath();
                    ctx.ellipse(nexusX, nexusY, rrX, rrY, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }

            // 3. Draw the BIG Voltaic Rift pixel sprite directly on the webpage!
            if (riftReady) {
                ctx.drawImage(riftImg, rx0, ry0, drawW, drawH);
            } else {
                drawDitherEllipse(nexusX, nexusY, 118, 76, '#ff6b1a', 2);
                drawDitherEllipse(nexusX, nexusY, 48, 32, '#fef08a', 2);
            }

            // 4. Animated Molten Core Surge + Glowing Vortex Heart at the 3-way Nexus
            const coreR = (overdrive ? 28 : 17) + (prefersReducedMotion ? 0 : Math.round(Math.sin(time * speed * 5.0) * 5));
            drawDitherEllipse(nexusX, nexusY, coreR + 10, Math.round((coreR + 10) * 0.72), 'rgba(255, 118, 24, 0.45)', 2);
            drawDitherEllipse(nexusX, nexusY, coreR, Math.round(coreR * 0.72), overdrive ? 'rgba(214, 247, 255, 0.88)' : 'rgba(254, 240, 138, 0.74)', 2);
            px(nexusX - 5, nexusY - 4, 10, 8, overdrive ? '#ffffff' : '#fef9c3');

            // 5. Molten energy beads + High-Voltage Lightning Arcs crackling across the open Rift!
            if (!prefersReducedMotion) {
                arms.forEach((tip, ai) => {
                    for (let bi = 0; bi < 4; bi++) {
                        const p = ((time * speed * 0.65) + bi * 0.25 + ai * 0.11) % 1;
                        const bx = Math.round(tip.x + (nexusX - tip.x) * p);
                        const by = Math.round(tip.y + (nexusY - tip.y) * p);
                        const sz = p > 0.7 ? 5 : 4;
                        px(bx - 2, by - 2, sz + 2, sz + 2, 'rgba(255, 96, 20, 0.65)');
                        px(bx - 1, by - 1, sz, sz, bi % 2 === 0 ? '#fef9c3' : '#7ce0ff');
                    }

                    // Main electric surge crackling along each fissure channel
                    const midX = Math.round(tip.x + (nexusX - tip.x) * 0.48);
                    const midY = Math.round(tip.y + (nexusY - tip.y) * 0.48);
                    drawPixelBolt(
                        tip.x, tip.y,
                        overdrive ? nexusX : midX,
                        overdrive ? nexusY : midY,
                        boltTick * 17 + ai * 53,
                        overdrive ? 15 : 10,
                        'rgba(54, 173, 217, 0.72)',
                        '#ffffff'
                    );
                });

                // Occasional arc leaping across open page space between the fissure arms!
                if (overdrive || (boltTick % 3 === 0)) {
                    const aIdx = boltTick % 3;
                    const bIdx = (aIdx + 1) % 3;
                    drawPixelBolt(
                        arms[aIdx].x, arms[aIdx].y,
                        arms[bIdx].x, arms[bIdx].y,
                        boltTick * 31 + 7,
                        overdrive ? 22 : 14,
                        'rgba(124, 224, 255, 0.52)',
                        '#d6f7ff'
                    );
                }

                // Swirling molten sparks & cyan dimensional motes pulled directly off the page into the Rift
                for (let i = 0; i < 30; i++) {
                    const p = ((time * speed * 0.44) + i / 30) % 1;
                    const r = (1 - p) * (overdrive ? 205 : 172);
                    const ang = p * Math.PI * 3.4 + (i * Math.PI * 2) / 30;
                    const sx = Math.round(nexusX + Math.cos(ang) * r);
                    const sy = Math.round(nexusY + Math.sin(ang) * r * 0.64 - p * 18);
                    if (sx > 6 && sx < W - 6 && sy > 6 && sy < H - 6) {
                        const col = i % 4 === 0 ? '#7ce0ff' : (i % 3 === 0 ? '#ff6b1a' : '#fef08a');
                        px(sx, sy, i % 5 === 0 ? 4 : 3, i % 5 === 0 ? 4 : 3, col);
                    }
                }
            }
        }

        sectorPortalControls = {
            setWarpOverdrive(on) {
                overdrive = Boolean(on);
                panel.classList.toggle('is-warping', overdrive);
                if (statusEl) {
                    statusEl.textContent = overdrive
                        ? 'VOLTAIC RIFT SURGING — Teleporting Furnaceheart back to Sector 01 Home Briefing!'
                        : 'Voltaic Rift locked onto Sector 01 (Home Briefing). Click the Rift or the button below to send Furnaceheart through the fissure back to the top.';
                }
            }
        };

        const launchWarp = () => {
            flightControls.triggerWarpHome();
        };
        if (btn) btn.addEventListener('click', launchWarp);
        if (stage) {
            stage.addEventListener('click', launchWarp);
            stage.addEventListener('mouseenter', () => { hovered = true; });
            stage.addEventListener('mouseleave', () => { hovered = false; });
            stage.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    launchWarp();
                }
            });
        }

        const loop = createVisibilityLoop(panel, (dt) => {
            if (!prefersReducedMotion) time += dt;
            draw();
        });

        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    function setupTouchdownMiniWave() {
        const presets = {
            earth: { readout: 'g = 9.81 m/s² • ζ = 0.42', amp: 16, freq: 3.8, decay: 1.9, stroke: '#ff5a65' },
            moon: { readout: 'g = 1.62 m/s² • ζ = 0.42', amp: 9, freq: 1.7, decay: 0.9, stroke: '#60a5fa' },
            mars: { readout: 'g = 3.72 m/s² • ζ = 0.42', amp: 13, freq: 2.6, decay: 1.35, stroke: '#fbbf24' }
        };

        function draw(cfg) {
            const c = document.getElementById('touchdown-wave');
            if (!c) return;
            const ctx = c.getContext('2d');
            if (!ctx) return;
            const W = c.width;
            const H = c.height;
            const mid = Math.floor(H / 2);
            ctx.fillStyle = '#15181e';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#475569';
            for (let x = 0; x < W; x += 6) ctx.fillRect(x, mid, 3, 1);
            ctx.fillStyle = cfg.stroke;
            for (let x = 4; x < W - 4; x += 2) {
                const tn = (x - 4) / (W - 8);
                const y = mid - Math.round(cfg.amp * Math.exp(-cfg.decay * tn * 2.2) * Math.cos(cfg.freq * Math.PI * 2 * tn));
                ctx.fillRect(x, y, 2, 2);
            }
        }
        draw(presets.earth);

        document.querySelectorAll('[data-gravity]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cfg = presets[btn.getAttribute('data-gravity')];
                if (!cfg) return;
                document.querySelectorAll('[data-gravity]').forEach((b) => b.classList.remove('selected'));
                btn.classList.add('selected');
                const r = document.getElementById('gravity-readout');
                if (r) r.textContent = cfg.readout;
                draw(cfg);
                playConsoleSfx('lock');
            });
        });
    }

    function renderOpenSource() {
        const { pullRequests, triageAndIssues, coursework } = PORTFOLIO_DATA.openSource;
        const stats = getOssHeadlineStats(PORTFOLIO_DATA.openSource);

        const hudVal = document.getElementById('hud-oss-val');
        const hudLbl = document.getElementById('hud-oss-lbl');
        const ossBadge = document.getElementById('oss-summary-badge');
        if (hudVal) hudVal.textContent = stats.heroValue;
        if (hudLbl) hudLbl.textContent = stats.heroLabel;
        if (ossBadge) {
            ossBadge.textContent = stats.badgeText;
            ossBadge.className = `status-pill ${stats.mergedCount > 0 ? 'badge-merged' : 'badge-open'}`;
        }

        const rowHtml = (e) => `
            <div class="oss-row">
                <div>
                    <div class="oss-row-head">
                        <a href="${e.repoUrl}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${e.repo}</a>
                        ${e.items.map((it) => `<a href="${it.url}" target="_blank" rel="noopener noreferrer" class="oss-pr-chip">${it.label}</a>`).join('')}
                        ${e.date ? `<span class="oss-date">${e.date}</span>` : ''}
                    </div>
                    ${e.summary ? `<p class="oss-summary">${e.summary}</p>` : ''}
                </div>
                ${e.status ? `<span class="status-pill ${getStatusBadgeClass(e.status)}">${e.status}</span>` : ''}
            </div>
        `;

        const prsEl = document.getElementById('oss-prs-list');
        const triageEl = document.getElementById('oss-triage-list');
        const cwEl = document.getElementById('oss-coursework-row');
        if (prsEl) prsEl.innerHTML = pullRequests.filter((e) => !e.hidden).map(rowHtml).join('');
        if (triageEl) triageEl.innerHTML = triageAndIssues.filter((e) => !e.hidden).map(rowHtml).join('');
        if (cwEl && coursework) {
            const repoTag = coursework.repoUrl
                ? `<a href="${coursework.repoUrl}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${coursework.repo}</a>`
                : `<span class="oss-repo-link" style="text-decoration:none;">${coursework.repo}</span>`;
            const branchTag = coursework.branchUrl
                ? `<a href="${coursework.branchUrl}" target="_blank" rel="noopener noreferrer" class="oss-pr-chip">branch: ${coursework.branch} ↗</a>`
                : `<span class="oss-pr-chip">branch: ${coursework.branch}</span>`;
            cwEl.innerHTML = `
                <div class="oss-row-head">
                    <span class="section-tag section-tag--amber">COURSEWORK</span>
                    ${repoTag}
                    ${branchTag}
                    ${coursework.visibilityNote ? `<span class="oss-date">${coursework.visibilityNote}</span>` : ''}
                </div>
                ${coursework.tasks ? `<span class="oss-date">Tasks: ${coursework.tasks}</span>` : ''}
            `;
        }
    }

    function renderDossierAndArmory() {
        const copyEl = document.getElementById('about-human-copy');
        if (copyEl && PORTFOLIO_DATA.aboutDraft) {
            copyEl.innerHTML = PORTFOLIO_DATA.aboutDraft.paragraphs.map((p) => `<p>${p}</p>`).join('');
        }

        const proofEl = document.getElementById('proof-grid');
        if (proofEl && PORTFOLIO_DATA.proof) {
            proofEl.innerHTML = PORTFOLIO_DATA.proof.map((item) => `
                <article class="tac-panel proof-card">
                    <div>
                        <span class="section-tag section-tag--cobalt">${item.kind}</span>
                        <h4>${item.title}</h4>
                        <p>${item.detail}</p>
                    </div>
                    <a href="${item.linkUrl}" target="_blank" rel="noopener noreferrer" class="proof-link">
                        ${item.linkLabel}
                    </a>
                </article>
            `).join('');
        }

        const levelClass = (lvl) => {
            const s = String(lvl || '').toLowerCase();
            if (s.includes('daily')) return 'skill-level--daily';
            if (s.includes('comfort')) return 'skill-level--comfortable';
            return 'skill-level--learning';
        };

        const armoryEl = document.getElementById('armory-grid');
        if (armoryEl && Array.isArray(PORTFOLIO_DATA.skills)) {
            armoryEl.innerHTML = PORTFOLIO_DATA.skills.map((group) => `
                <div class="tac-panel armory-card">
                    <h3>${group.title}</h3>
                    ${group.items.map((sk) => `
                        <div class="skill-item">
                            <div class="skill-item-top">
                                <span class="skill-name">${sk.name}</span>
                                <span class="skill-level ${levelClass(sk.level)}">${sk.level}</span>
                            </div>
                            <p class="skill-used-in">${sk.detail ? sk.detail : `Used in: ${sk.usedIn}`}</p>
                        </div>
                    `).join('')}
                </div>
            `).join('');
        }

        renderLancerFrameCard();
        syncLancerAttribution();
    }

    function renderLancerFrameCard() {
        const slot = document.getElementById('lancer-frame-slot');
        if (!slot) return;
        const f = PORTFOLIO_DATA.lancerFrame;
        if (!LANCER_CARD_ENABLED || !f) {
            slot.innerHTML = '';
            return;
        }

        // Neutral abstract 16x16 pixel targeting-reticle placeholder (original SVG, 1px dark outline)
        const emblemMarkup = f.artUrl
            ? `<img src="${f.artUrl}" width="48" height="48" alt="${f.artAlt || ''}" loading="lazy" decoding="async" />`
            : `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
                    <rect x="0" y="0" width="16" height="16" fill="none" />
                    <g class="lancer-reticle-corner lancer-reticle-tl">
                        <rect class="lancer-reticle-frame" x="1" y="1" width="4" height="1" />
                        <rect class="lancer-reticle-frame" x="1" y="1" width="1" height="4" />
                        <rect x="2" y="2" width="2" height="1" fill="#c2410c" />
                    </g>
                    <g class="lancer-reticle-corner lancer-reticle-tr">
                        <rect class="lancer-reticle-frame" x="11" y="1" width="4" height="1" />
                        <rect class="lancer-reticle-frame" x="14" y="1" width="1" height="4" />
                        <rect x="12" y="2" width="2" height="1" fill="#c2410c" />
                    </g>
                    <g class="lancer-reticle-corner lancer-reticle-bl">
                        <rect class="lancer-reticle-frame" x="1" y="14" width="4" height="1" />
                        <rect class="lancer-reticle-frame" x="1" y="11" width="1" height="4" />
                        <rect x="2" y="13" width="2" height="1" fill="#4c6b7e" />
                    </g>
                    <g class="lancer-reticle-corner lancer-reticle-br">
                        <rect class="lancer-reticle-frame" x="11" y="14" width="4" height="1" />
                        <rect class="lancer-reticle-frame" x="14" y="11" width="1" height="4" />
                        <rect x="12" y="13" width="2" height="1" fill="#4c6b7e" />
                    </g>
                    <rect x="7" y="3" width="2" height="3" fill="#4c6b7e" />
                    <rect x="7" y="10" width="2" height="3" fill="#4c6b7e" />
                    <rect x="3" y="7" width="3" height="2" fill="#4c6b7e" />
                    <rect x="10" y="7" width="3" height="2" fill="#4c6b7e" />
                    <rect class="lancer-reticle-frame" x="6" y="6" width="4" height="4" />
                    <rect class="lancer-reticle-core" x="7" y="7" width="2" height="2" fill="#c2410c" />
               </svg>`;

        slot.innerHTML = `
            <article id="lancer-frame-card" class="tac-panel tac-panel--cobalt lancer-card">
                <div class="lancer-head">
                    <div class="lancer-title-group">
                        <h3 class="lancer-title">${f.header}</h3>
                        <span class="lancer-ssc-tag">${f.manufacturer}</span>
                    </div>
                    <button id="lancer-view-toggle" type="button" aria-pressed="false"
                        aria-label="Toggle between Frame view and Plain view for Pilot Frame card"
                        class="tac-btn tac-btn--steel tac-btn--sm interactive-only">
                        Plain view
                    </button>
                </div>

                <div class="lancer-body">
                    <div class="lancer-intro-row">
                        <div class="lancer-emblem lancer-decorative" aria-hidden="true">${emblemMarkup}</div>
                        <div>
                            <p class="lancer-tagline">${f.tagline}</p>
                            <p class="lancer-paraphrase">${f.paraphrase}</p>
                        </div>
                    </div>

                    <div class="lancer-metaphor-box">
                        <div class="lancer-metaphor-head">
                            <span class="lancer-metaphor-title">How I Work</span>
                            <span class="lancer-metaphor-disclaimer">${f.metaphorDisclaimer}</span>
                        </div>
                        <div class="lancer-bars">
                            ${f.howIWork.map((item) => `
                                <div class="lancer-bar-item">
                                    <div class="lancer-bar-top">
                                        <span>${item.label}</span>
                                        <span class="lancer-bar-level">${item.levelText}</span>
                                    </div>
                                    <div class="lancer-bar-track lancer-decorative" role="img"
                                        aria-label="${item.label}: ${item.levelText} (${item.note})">
                                        <span class="lancer-bar-fill ${item.tone === 'amber' ? 'lancer-bar-fill--amber' : (item.tone === 'red' ? 'lancer-bar-fill--red' : '')}"
                                            style="width:${item.pct}%;"></span>
                                    </div>
                                    <p class="lancer-bar-note">${item.note}</p>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <p class="lancer-core-line">
                        <strong>${f.coreSystem}</strong>${f.coreHabit ? ` — ${f.coreHabit}` : ''}
                    </p>

                    <div class="lancer-actions">
                        <a href="${f.compconUrl}" target="_blank" rel="noopener noreferrer"
                            class="tac-btn tac-btn--cobalt tac-btn--sm">
                            View frame on COMP/CON ↗
                        </a>
                        <span class="lancer-tribute-note">${f.tributeNote}</span>
                    </div>
                </div>
            </article>
        `;

        const card = document.getElementById('lancer-frame-card');
        const toggleBtn = document.getElementById('lancer-view-toggle');
        if (card && toggleBtn) {
            let plainMode = false;
            toggleBtn.addEventListener('click', () => {
                plainMode = !plainMode;
                card.classList.toggle('lancer-card--plain', plainMode);
                toggleBtn.setAttribute('aria-pressed', String(plainMode));
                toggleBtn.textContent = plainMode ? 'Frame view' : 'Plain view';
                playConsoleSfx('lock');
            });
        }
    }

    function syncLancerAttribution() {
        const el = document.getElementById('lancer-tribute-credit');
        if (!el) return;
        if (LANCER_CARD_ENABLED && LANCER_ATTRIBUTION) {
            el.textContent = LANCER_ATTRIBUTION;
            el.classList.remove('hidden');
        } else {
            el.textContent = '';
            el.classList.add('hidden');
        }
    }

    /* -----------------------------------------------------------------------
       7. ACCESSIBLE MISSION DEBRIEF MODAL (Focus Trap + Esc + Hash Route)
       ----------------------------------------------------------------------- */
    function setupDebriefModal() {
        const modal = document.getElementById('case-study-modal');
        const closeBtn = document.getElementById('cs-modal-close');
        if (!modal) return;
        let lastTrigger = null;

        const safeHash = (h) => { try { history.replaceState(null, '', h); } catch (_) {} };
        const setField = (wrapId, textId, value) => {
            const wrap = document.getElementById(wrapId);
            const el = document.getElementById(textId);
            const clean = String(value || '').trim();
            if (wrap) wrap.style.display = clean ? '' : 'none';
            if (el) el.textContent = clean;
        };

        function open(slug, trigger) {
            const p = getVisibleProjects().find((item) => item.slug === slug);
            if (!p) return;
            lastTrigger = trigger || document.activeElement;
            document.getElementById('cs-modal-kicker').textContent = `DEBRIEF // ${p.categoryLabel.toUpperCase()}`;
            document.getElementById('cs-modal-title').textContent = p.title;
            setField('cs-wrap-problem', 'cs-modal-problem', p.problem);
            setField('cs-wrap-role', 'cs-modal-role', p.role);
            setField('cs-wrap-built', 'cs-modal-built', p.whatIBuilt);
            setField('cs-wrap-measured', 'cs-modal-measured', p.howIMeasured);
            setField('cs-wrap-outcome', 'cs-modal-outcome', p.outcome);
            setField('cs-wrap-differently', 'cs-modal-differently', p.whatIdDoDifferently);

            const live = resolveLiveUrl(p);
            const links = [];
            if (live) links.push(`<a href="${live}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">LIVE DEMO ↗</a>`);
            if (p.repoUrl) links.push(`<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">SOURCE CODE ↗</a>`);
            document.getElementById('cs-modal-links').innerHTML = links.join('');

            modal.classList.add('open');
            if (closeBtn) closeBtn.focus();
            playConsoleSfx('confirm');
        }

        function close() {
            if (!modal.classList.contains('open')) return;
            modal.classList.remove('open');
            if (window.location.hash.startsWith('#project/')) {
                safeHash(recruiterMode ? '#recruiter-summary' : '#missions');
            }
            if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
            lastTrigger = null;
        }

        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-case-study]');
            if (!btn) return;
            e.preventDefault();
            const slug = btn.getAttribute('data-case-study');
            safeHash(`#project/${slug}`);
            open(slug, btn);
        });

        if (closeBtn) closeBtn.addEventListener('click', close);
        modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

        window.addEventListener('keydown', (e) => {
            if (!modal.classList.contains('open')) return;
            if (e.key === 'Escape') {
                e.preventDefault();
                close();
                return;
            }
            if (e.key === 'Tab') {
                const focusables = Array.from(modal.querySelectorAll('a[href], button:not([disabled])')).filter((el) => el.offsetParent !== null);
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });

        const checkHash = () => {
            const m = window.location.hash.match(/^#project\/([a-z0-9-]+)$/i);
            if (m) open(m[1], null);
        };
        window.addEventListener('hashchange', checkHash);
        checkHash();
    }

    /* -----------------------------------------------------------------------
       8. HUD CONTROLS, FILTERS, SCROLL-SPY & FORMSPREE-READY COMMS FORM
       ----------------------------------------------------------------------- */
    function setupControls() {
        const modeBtn = document.getElementById('view-mode-btn');
        function syncMode(announce = false) {
            document.body.classList.toggle('recruiter-mode', recruiterMode);
            if (modeBtn) {
                modeBtn.textContent = recruiterMode ? 'Blueprint HUD' : 'Recruiter view';
                modeBtn.setAttribute('aria-pressed', String(recruiterMode));
            }
            viewModeListeners.forEach((fn) => fn(recruiterMode));
            if (!recruiterMode) window.dispatchEvent(new Event('resize'));
            if (announce) showToast(recruiterMode ? 'RECRUITER VIEW ACTIVE' : 'BLUEPRINT HUD ONLINE');
        }
        const toggleMode = () => {
            recruiterMode = !recruiterMode;
            syncMode(true);
        };
        syncMode(false);
        if (modeBtn) modeBtn.addEventListener('click', toggleMode);
        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-toggle-view-mode]')) toggleMode();
        });

        // NIGHT OPS dark cyberpunk theme toggle (default ALWAYS light, persists in localStorage)
        const themeBtn = document.getElementById('theme-toggle-btn');
        const mobileThemeBtn = document.getElementById('mobile-theme-btn');
        const stageCaption = document.getElementById('mech-stage-caption');
        const themeMeta = document.querySelector('meta[name="theme-color"]');

        function syncTheme(announce = false) {
            if (nightMode) {
                document.documentElement.setAttribute('data-theme', 'night');
                ensureNightAssetsLoaded();
            } else {
                document.documentElement.removeAttribute('data-theme');
            }
            if (themeMeta) themeMeta.setAttribute('content', nightMode ? '#121619' : '#e9eef2');
            if (themeBtn) {
                themeBtn.setAttribute('aria-pressed', String(nightMode));
                themeBtn.classList.toggle('tac-btn--night-active', nightMode);
            }
            if (mobileThemeBtn) {
                mobileThemeBtn.setAttribute('aria-pressed', String(nightMode));
                mobileThemeBtn.classList.toggle('tac-btn--night-active', nightMode);
                mobileThemeBtn.textContent = nightMode ? 'DAY OPS' : 'NIGHT OPS';
            }
            if (stageCaption) {
                stageCaption.textContent = nightMode
                    ? 'Drag or ← / → keys to patrol warfront · click toggles march'
                    : 'Drag armored crawler or gunships · ← / → maneuver · click toggles march';
            }
            const deckShipsBtn = document.getElementById('barge-ships-btn');
            if (deckShipsBtn) deckShipsBtn.textContent = nightMode ? 'TURN ⇄' : 'AIR ⇄';
            syncStreetCredit();
            themeListeners.forEach((fn) => fn(nightMode, streetTilesImg));
            if (announce) {
                playConsoleSfx('confirm');
                showToast(nightMode ? 'NIGHT OPS ENGAGED' : 'DAYLIGHT BLUEPRINT RESTORED');
            }
        }

        const toggleTheme = () => {
            nightMode = !nightMode;
            try {
                window.localStorage.setItem(THEME_STORAGE_KEY, nightMode ? 'night' : 'day');
            } catch (_) {}
            syncTheme(true);
        };
        syncTheme(false);
        if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
        if (mobileThemeBtn) mobileThemeBtn.addEventListener('click', toggleTheme);

        // Halftone Grid toggle (desktop + mobile drawer synced)
        const crtBtn = document.getElementById('crt-toggle-btn');
        const gridLabel = document.getElementById('grid-label');
        const mobileGridBtn = document.getElementById('mobile-grid-btn');
        function syncGrid() {
            document.body.classList.toggle('crt-off', !gridEnabled);
            const txt = gridEnabled ? 'GRID:ON' : 'GRID:OFF';
            if (crtBtn) crtBtn.setAttribute('aria-pressed', String(gridEnabled));
            if (gridLabel) gridLabel.textContent = txt;
            if (mobileGridBtn) {
                mobileGridBtn.textContent = txt;
                mobileGridBtn.setAttribute('aria-pressed', String(gridEnabled));
            }
        }
        const toggleGrid = () => {
            gridEnabled = !gridEnabled;
            syncGrid();
            showToast(gridEnabled ? 'PAPER GRID ON' : 'PAPER GRID OFF');
        };
        syncGrid();
        if (crtBtn) crtBtn.addEventListener('click', toggleGrid);
        if (mobileGridBtn) mobileGridBtn.addEventListener('click', toggleGrid);

        // SFX Mute toggle (desktop + mobile drawer synced, OFF by default)
        const sfxBtn = document.getElementById('sfx-mute-btn');
        const sfxLabel = document.getElementById('sfx-label');
        const mobileSfxBtn = document.getElementById('mobile-sfx-btn');
        function syncSfx() {
            const txt = sfxMuted ? 'SFX:OFF' : 'SFX:ON';
            const aria = sfxMuted ? 'Unmute console sound effects' : 'Mute console sound effects';
            if (sfxBtn) {
                sfxBtn.setAttribute('aria-pressed', String(sfxMuted));
                sfxBtn.setAttribute('aria-label', aria);
            }
            if (sfxLabel) sfxLabel.textContent = txt;
            if (mobileSfxBtn) {
                mobileSfxBtn.textContent = txt;
                mobileSfxBtn.setAttribute('aria-pressed', String(sfxMuted));
                mobileSfxBtn.setAttribute('aria-label', aria);
            }
        }
        const toggleSfx = () => {
            sfxMuted = !sfxMuted;
            syncSfx();
            if (!sfxMuted) playConsoleSfx('confirm');
            showToast(sfxMuted ? 'CONSOLE SFX MUTED' : 'CONSOLE SFX ONLINE');
        };
        syncSfx();
        if (sfxBtn) sfxBtn.addEventListener('click', toggleSfx);
        if (mobileSfxBtn) mobileSfxBtn.addEventListener('click', toggleSfx);

        // Mobile drawer
        const menuBtn = document.getElementById('mobile-menu-btn');
        const menu = document.getElementById('mobile-nav-menu');
        if (menuBtn && menu) {
            const closeMenu = () => {
                menu.classList.add('hidden');
                menuBtn.setAttribute('aria-expanded', 'false');
            };
            menuBtn.addEventListener('click', () => {
                const willOpen = menu.classList.contains('hidden');
                menu.classList.toggle('hidden', !willOpen);
                menuBtn.setAttribute('aria-expanded', String(willOpen));
            });
            menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
            window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
        }

        // Auto-hide top HUD taskbar while Furnaceheart is flying; reveal whenever cursor moves near the top
        const hudHeader = document.querySelector('.hud-header');
        if (hudHeader) {
            let cursorNearTop = false;
            let hideDelayTimer = null;

            const syncHeaderVisibility = () => {
                const menuOpen = Boolean(menu && !menu.classList.contains('hidden'));
                const isDesktop = window.innerWidth >= 1024;
                const scrolledDown = window.scrollY > 120;
                const isFlying = mechFlightState.location === 'flying';
                const shouldHide = isDesktop && scrolledDown && mechFlightState.zone !== 'hero' && isFlying && !cursorNearTop && !menuOpen && !recruiterMode && !prefersReducedMotion;
                hudHeader.classList.toggle('is-flight-hidden', shouldHide);
            };

            window.addEventListener('scroll', syncHeaderVisibility, { passive: true });
            window.addEventListener('resize', syncHeaderVisibility, { passive: true });

            window.addEventListener('pointermove', (e) => {
                const threshold = cursorNearTop ? 92 : 76;
                const near = e.clientY <= threshold;
                if (near) {
                    clearTimeout(hideDelayTimer);
                    if (!cursorNearTop) {
                        cursorNearTop = true;
                        syncHeaderVisibility();
                    }
                } else if (cursorNearTop) {
                    clearTimeout(hideDelayTimer);
                    hideDelayTimer = setTimeout(() => {
                        cursorNearTop = false;
                        syncHeaderVisibility();
                    }, 160);
                }
            }, { passive: true });

            window.addEventListener('pointerdown', (e) => {
                if (e.clientY <= 76) {
                    clearTimeout(hideDelayTimer);
                    cursorNearTop = true;
                    syncHeaderVisibility();
                } else if (e.pointerType === 'touch' && cursorNearTop) {
                    cursorNearTop = false;
                    syncHeaderVisibility();
                }
            }, { passive: true });

            document.addEventListener('mouseleave', () => {
                if (cursorNearTop) {
                    cursorNearTop = false;
                    syncHeaderVisibility();
                }
            });

            hudHeader.addEventListener('focusin', syncHeaderVisibility);
            hudHeader.addEventListener('focusout', () => setTimeout(syncHeaderVisibility, 40));

            mechFlightState.listeners.push(syncHeaderVisibility);
            onViewModeChange(syncHeaderVisibility);
            syncHeaderVisibility();
        }

        // Mission filter tabs with automatic orphan full-width reflow
        const tabs = document.querySelectorAll('[data-filter]');
        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const filter = tab.getAttribute('data-filter');
                tabs.forEach((t) => {
                    t.classList.toggle('active', t === tab);
                    t.setAttribute('aria-selected', String(t === tab));
                });
                document.querySelectorAll('#missions-grid .mission-card').forEach((card) => {
                    const cat = card.getAttribute('data-category');
                    card.style.display = (filter === 'all' || cat === filter) ? 'flex' : 'none';
                });
                syncMissionGridSpan();
                flightControls.onFilterChanged();
                playConsoleSfx('lock');
            });
        });

        // Scroll-spy active nav
        function updateNav() {
            const sections = document.querySelectorAll('section[data-section]');
            const mid = window.innerHeight * 0.4;
            let activeId = 'briefing';
            sections.forEach((sec) => {
                if (sec.getBoundingClientRect().top <= mid) activeId = sec.getAttribute('data-section');
            });
            document.querySelectorAll('[data-nav]').forEach((link) => {
                const match = link.getAttribute('data-nav') === activeId;
                link.classList.toggle('active', match);
                if (match) link.setAttribute('aria-current', 'page');
                else link.removeAttribute('aria-current');
            });
        }
        window.addEventListener('scroll', updateNav, { passive: true });
        updateNav();

        // Copy Email + Comms Form (Formspree + honeypot + loading + accessible status)
        const copyBtn = document.getElementById('copy-email-btn');
        if (copyBtn) copyBtn.addEventListener('click', () => copyEmail(copyBtn));

        const form = document.getElementById('contact-form');
        if (form) {
            const nameIn = document.getElementById('sender-name');
            const emailIn = document.getElementById('sender-email');
            const msgIn = document.getElementById('sender-msg');
            const gotchaIn = document.getElementById('sender-website');
            const nameErr = document.getElementById('name-error');
            const emailErr = document.getElementById('email-error');
            const msgErr = document.getElementById('msg-error');
            const statusBox = document.getElementById('form-status');
            const submitBtn = document.getElementById('contact-submit-btn');

            const setErr = (inp, errEl, show) => {
                if (inp) {
                    inp.classList.toggle('invalid', show);
                    inp.setAttribute('aria-invalid', String(show));
                }
                if (errEl) errEl.classList.toggle('show', show);
            };

            const setStatus = (type, text) => {
                if (!statusBox) return;
                statusBox.className = `form-status show ${type === 'ok' ? 'form-status--ok' : 'form-status--err'}`;
                statusBox.textContent = text;
            };

            const setLoading = (loading) => {
                if (!submitBtn) return;
                submitBtn.disabled = loading;
                submitBtn.setAttribute('aria-busy', String(loading));
                submitBtn.textContent = loading ? 'TRANSMITTING...' : 'TRANSMIT MESSAGE →';
            };

            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                // Silent spam honeypot check
                if (gotchaIn && gotchaIn.value.trim() !== '') {
                    form.reset();
                    return;
                }

                const payload = {
                    name: nameIn ? nameIn.value.trim() : '',
                    email: emailIn ? emailIn.value.trim() : '',
                    message: msgIn ? msgIn.value.trim() : ''
                };
                const res = validateContactForm(payload);
                setErr(nameIn, nameErr, Boolean(res.errors.name));
                setErr(emailIn, emailErr, Boolean(res.errors.email));
                setErr(msgIn, msgErr, Boolean(res.errors.message));

                if (!res.valid) {
                    playConsoleSfx('error');
                    setMechEmotion('afraid', { duration: 2400, force: true });
                    setStatus('err', 'Please fix the highlighted fields before sending.');
                    showToast('CHECK HIGHLIGHTED FIELDS', true);
                    return;
                }

                const hasEndpoint = FORM_ENDPOINT.startsWith('https://');
                if (hasEndpoint && window.location.protocol !== 'file:') {
                    setLoading(true);
                    try {
                        const r = await fetch(FORM_ENDPOINT, {
                            method: 'POST',
                            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });
                        if (!r.ok) throw new Error(`HTTP ${r.status}`);
                        playConsoleSfx('confirm');
                        setMechEmotion('smug', { duration: 3500, force: true });
                        setStatus('ok', 'Message sent! Thanks for reaching out — I will reply by email soon.');
                        showToast('MESSAGE DELIVERED');
                        form.reset();
                    } catch (_) {
                        playConsoleSfx('error');
                        setMechEmotion('sad', { duration: 3000, force: true });
                        setStatus('err', `Could not reach the form server. Please email ${EMAIL} directly or click Copy Email above.`);
                        showToast('DELIVERY FAILED — USE DIRECT EMAIL', true);
                    } finally {
                        setLoading(false);
                    }
                    return;
                }

                playConsoleSfx('confirm');
                setMechEmotion('smug', { duration: 3200, force: true });
                setStatus('ok', `Opening your email client to send directly to ${EMAIL} (direct web-form submission activates once Formspree is configured).`);
                showToast('OPENING EMAIL CLIENT...');
                const subject = encodeURIComponent(`Portfolio Inquiry from ${payload.name}`);
                const body = encodeURIComponent(`From: ${payload.name} (${payload.email})\n\n${payload.message}`);
                window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
            });
        }
    }

    /* -----------------------------------------------------------------------
       9. INIT
       ----------------------------------------------------------------------- */
    window.addEventListener('DOMContentLoaded', () => {
        loadEmotionSheet();
        syncPersonJsonLd();
        syncDossierLinks();
        renderRecruiterSummary();
        renderMissionsGrid();
        initMissionRoboCanvas();
        setupMission3UpgradeStation();
        setupSector03RepairForge();
        setupSector04MiniBattle();
        setupSector05WarpPortal();
        initFlyingMechMissionTour();
        setupTouchdownMiniWave();
        renderOpenSource();
        renderDossierAndArmory();
        setupDebriefModal();
        setupControls();
        initRadarBackdrop();
        initCombatMechCanvas();
        initPatrolStrip();
        initHorizonTrims();
        initHeroTypewriter();
    });
})();
