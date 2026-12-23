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
    let nightMode = false; // Default ALWAYS light theme (never auto-switch on OS preference)
    try {
        nightMode = window.localStorage.getItem(THEME_STORAGE_KEY) === 'night';
    } catch (_) {
        nightMode = false;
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

        const FRAME_W = 148;
        const FRAME_H = 172;
        const SHEETS = {
            'idle-sw': { src: './assets/mech/furnaceheart-idle-sw.webp', frames: 16, fps: 10, img: null, ready: false, lazy: false },
            'idle-s':  { src: './assets/mech/furnaceheart-idle-s.webp',  frames: 16, fps: 10, img: null, ready: false, lazy: false },
            'idle-se': { src: './assets/mech/furnaceheart-idle-se.webp', frames: 16, fps: 10, img: null, ready: false, lazy: false },
            'walk-sw': { src: './assets/mech/furnaceheart-walk-sw.webp', frames: 13, fps: 12, img: null, ready: false, lazy: false },
            'walk-s':  { src: './assets/mech/furnaceheart-walk-s.webp',  frames: 13, fps: 12, img: null, ready: false, lazy: false },
            'walk-se': { src: './assets/mech/furnaceheart-walk-se.webp', frames: 14, fps: 12, img: null, ready: false, lazy: false },
            'idle-e':  { src: './assets/mech/furnaceheart-idle-e.webp',  frames: 16, fps: 10, img: null, ready: false, lazy: true },
            'idle-w':  { src: './assets/mech/furnaceheart-idle-w.webp',  frames: 17, fps: 10, img: null, ready: false, lazy: true },
            'walk-e':  { src: './assets/mech/furnaceheart-walk-e.webp',  frames: 14, fps: 12, img: null, ready: false, lazy: true },
            'walk-w':  { src: './assets/mech/furnaceheart-walk-w.webp',  frames: 9,  fps: 11, img: null, ready: false, lazy: true }
        };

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

        function loadSheet(entry) {
            if (entry.img) return;
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
                entry.ready = true;
                if (loopRef && (prefersReducedMotion || recruiterMode)) loopRef.renderOnce();
            };
            img.src = entry.src;
            entry.img = img;
        }

        Object.values(SHEETS).forEach((entry) => {
            if (!entry.lazy || nightMode) loadSheet(entry);
        });

        window.addEventListener('orientationchange', syncCanvasScale, { passive: true });
        onThemeChange((isNight) => {
            if (isNight) {
                Object.values(SHEETS).forEach(loadSheet);
            }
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
                syncModeLabel();
                if (on) playConsoleSfx('lock');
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
                        playConsoleSfx('lock');
                    } else {
                        marchLocked = !marchLocked;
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
                syncModeLabel();
                playConsoleSfx(marchLocked ? 'confirm' : 'lock');
            });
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
                // Wet asphalt shadow under boots
                px(dx + 32, footY - 3, 84, 8, 'rgba(8, 10, 26, 0.56)');
                px(dx + 40, footY - 5, 68, 12, 'rgba(8, 10, 26, 0.34)');

                const desiredKey = `${walking ? 'walk' : 'idle'}-${streetFacing}`;
                const fallbackKey = `${walking ? 'walk' : 'idle'}-${streetFacing === 'w' ? 'sw' : 'se'}`;
                const sheet = (SHEETS[desiredKey] && SHEETS[desiredKey].ready)
                    ? SHEETS[desiredKey]
                    : ((SHEETS[fallbackKey] && SHEETS[fallbackKey].ready) ? SHEETS[fallbackKey] : SHEETS['idle-sw']);
                if (sheet && sheet.ready && sheet.img) {
                    const frameIdx = prefersReducedMotion
                        ? 0
                        : Math.floor(animTime * sheet.fps) % sheet.frames;
                    ctx.drawImage(sheet.img, frameIdx * FRAME_W, 0, FRAME_W, FRAME_H, dx, dy, FRAME_W, FRAME_H);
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
            const shadowW = marching && beaconOn ? 78 : 84;
            px(dx + Math.floor((FRAME_W - shadowW) / 2), footY - 2, shadowW, 6, 'rgba(20, 24, 28, 0.46)');
            px(dx + Math.floor((FRAME_W - shadowW + 16) / 2), footY - 4, shadowW - 16, 10, 'rgba(20, 24, 28, 0.3)');

            const key = `${marching ? 'walk' : 'idle'}-${facing}`;
            const sheet = (SHEETS[key] && SHEETS[key].ready) ? SHEETS[key] : SHEETS['idle-sw'];
            if (sheet && sheet.ready && sheet.img) {
                const frameIdx = prefersReducedMotion
                    ? 0
                    : Math.floor(animTime * sheet.fps) % sheet.frames;
                ctx.drawImage(
                    sheet.img,
                    frameIdx * FRAME_W, 0, FRAME_W, FRAME_H,
                    dx, dy, FRAME_W, FRAME_H
                );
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

        if (prefersReducedMotion || recruiterMode) loopRef.renderOnce();
        else loopRef.start();
    }

    /* -----------------------------------------------------------------------
       4B. NIGHT OPS PATROL STRIP ABOVE #opensource & HORIZON TRIMS
       ----------------------------------------------------------------------- */
    function initPatrolStrip() {
        const strip = document.getElementById('night-patrol-strip');
        const canvas = document.getElementById('patrol-canvas');
        if (!strip || !canvas || !NightOps) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const H = 76;
        let W = 960;
        let mechX = 64;
        let mechDir = 1;
        let patrolTime = 0;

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

        function resize() {
            const rect = strip.getBoundingClientRect();
            const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
            W = Math.max(320, Math.ceil(rect.width || window.innerWidth));
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
            mechX = Math.max(12, Math.min(W - 62, mechX));
        }

        function renderFrame(dt) {
            if (!nightMode || recruiterMode) return;
            if (!prefersReducedMotion) {
                patrolTime += dt;
                mechX += mechDir * 44 * dt;
                if (mechX >= W - 62) {
                    mechX = W - 62;
                    mechDir = -1;
                } else if (mechX <= 12) {
                    mechX = 12;
                    mechDir = 1;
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
                mechFps: sp.fps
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
                heroBtn.textContent = 'DOSSIER (PDF) ↗';
            }
            if (commsBtn) {
                commsBtn.href = RESUME_URL;
                commsBtn.classList.remove('hidden');
            }
        } else {
            if (heroBtn) {
                heroBtn.href = '#comms';
                heroBtn.removeAttribute('target');
                heroBtn.removeAttribute('rel');
                heroBtn.textContent = 'REQUEST DOSSIER';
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
                ${RESUME_URL ? `<a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">RESUME (PDF) ↗</a>` : ''}
                <a href="mailto:${owner.email}" class="tac-btn tac-btn--steel tac-btn--sm">${owner.email}</a>
                <a href="${owner.github}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">GITHUB (${owner.githubHandle}) ↗</a>
                <a href="${owner.linkedin}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">LINKEDIN ↗</a>
            </div>
            <h3 class="oss-group-title" style="margin-top:24px;">&gt; FLAGSHIP PROJECTS (${flagships.length})</h3>
            <div class="missions-grid">
                ${flagships.map((p) => {
                    const live = resolveLiveUrl(p);
                    return `
                        <article class="tac-panel" style="padding:16px;">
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
        if (kind === 'camelguard') {
            return `
                <div class="mission-thumb mission-thumb--schematic" role="img" aria-label="Architecture diagram of CaMeLGuard: Trusted prompt feeds planner control flow through a capability gate with provenance tags, isolating untrusted MCP tool output from control flow.">
                    <svg viewBox="0 0 340 190" fill="none">
                        <rect x="6" y="6" width="328" height="178" stroke="#c91e28" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="16" y="24" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">ARCHITECTURE // CAMELGUARD CAPABILITY BOUNDARY</text>
                        <!-- Trusted Control Plane -->
                        <rect x="16" y="38" width="90" height="42" fill="#dcfce7" stroke="#146c32" stroke-width="2" />
                        <text x="61" y="56" fill="#14532d" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">USER PROMPT</text>
                        <text x="61" y="70" fill="#14532d" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">[TRUSTED]</text>
                        <path d="M106 59 H124" stroke="#15181e" stroke-width="2" />
                        <rect x="124" y="38" width="94" height="42" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                        <text x="171" y="56" fill="#15181e" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">PLANNER</text>
                        <text x="171" y="70" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">CONTROL FLOW</text>
                        <path d="M218 59 H236" stroke="#15181e" stroke-width="2" />
                        <rect x="236" y="38" width="88" height="42" fill="#e8eefc" stroke="#2f4eb3" stroke-width="2" />
                        <text x="280" y="55" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">CAPABILITY</text>
                        <text x="280" y="69" fill="#1f3685" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">GATE + TAGS</text>
                        <!-- Provenance Firewall Divider -->
                        <line x1="16" y1="98" x2="324" y2="98" stroke="#c91e28" stroke-width="2" stroke-dasharray="5 3" />
                        <rect x="92" y="89" width="156" height="18" fill="#c91e28" />
                        <text x="170" y="101" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700" text-anchor="middle">PROVENANCE ISOLATION</text>
                        <!-- Untrusted MCP Tool Output -->
                        <rect x="16" y="118" width="144" height="48" fill="#fdebec" stroke="#c91e28" stroke-width="2" />
                        <text x="88" y="138" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">MCP TOOL OUTPUT</text>
                        <text x="88" y="153" fill="#99131c" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">[UNTRUSTED DATA]</text>
                        <path d="M160 142 H184" stroke="#c91e28" stroke-width="2" />
                        <rect x="184" y="118" width="140" height="48" fill="#15181e" stroke="#15181e" stroke-width="2" />
                        <text x="254" y="138" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">DATA-SCOPED ONLY</text>
                        <text x="254" y="153" fill="#fbf8f1" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" text-anchor="middle">✕ CANNOT STEER PLAN</text>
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

    function syncMissionGridSpan() {
        const cards = Array.from(document.querySelectorAll('#missions-grid .mission-card'));
        const visible = cards.filter((c) => c.style.display !== 'none');
        cards.forEach((c) => c.classList.remove('mission-card--full'));
        if (visible.length > 0 && visible.length % 2 === 1) {
            visible[visible.length - 1].classList.add('mission-card--full');
        }
    }

    function renderMissionsGrid() {
        const grid = document.getElementById('missions-grid');
        if (!grid) return;
        const projects = getVisibleProjects();

        grid.innerHTML = projects.map((p, idx) => {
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
                : '';

            return `
                <article class="mission-card" data-category="${p.category}" data-project-slug="${p.slug}">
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

        syncMissionGridSpan();

        const countEl = document.getElementById('hud-mission-count');
        if (countEl) countEl.textContent = String(projects.length);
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
                            <p class="skill-used-in">Used in: ${sk.usedIn}</p>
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
            if (window.location.hash.startsWith('#project/')) safeHash('#missions');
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
                        setStatus('ok', 'Message sent! Thanks for reaching out — I will reply by email soon.');
                        showToast('MESSAGE DELIVERED');
                        form.reset();
                    } catch (_) {
                        playConsoleSfx('error');
                        setStatus('err', `Could not reach the form server. Please email ${EMAIL} directly or click Copy Email above.`);
                        showToast('DELIVERY FAILED — USE DIRECT EMAIL', true);
                    } finally {
                        setLoading(false);
                    }
                    return;
                }

                playConsoleSfx('confirm');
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
        syncPersonJsonLd();
        syncDossierLinks();
        renderRecruiterSummary();
        renderMissionsGrid();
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
