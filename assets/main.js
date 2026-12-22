/* ============================================================================
   HARSHIT KANDPAL — INDUSTRIAL PIXEL-BLUEPRINT TECH-MANUAL PORTFOLIO ENGINE
   Vanilla JS • Offline file:// safe • Single data source (window.PortfolioCore)
   ============================================================================ */
(() => {
    const Core = window.PortfolioCore;
    if (!Core || !Core.PORTFOLIO_DATA) return;

    const {
        PORTFOLIO_DATA,
        getStatusBadgeClass,
        countMergedPRs,
        validateContactForm,
        shouldDefaultToRecruiterView,
        buildPersonJsonLd
    } = Core;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EMAIL = PORTFOLIO_DATA.owner.email;
    const FORM_ENDPOINT = PORTFOLIO_DATA.owner.formEndpoint;

    let sfxMuted = true; // OFF by default for accessibility
    let gridEnabled = !prefersReducedMotion;
    let recruiterMode = shouldDefaultToRecruiterView({
        prefersReducedMotion,
        viewportWidth: window.innerWidth
    });

    const viewModeListeners = [];
    const onViewModeChange = (fn) => viewModeListeners.push(fn);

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
    function showToast(msg) {
        const el = document.getElementById('toast');
        const label = document.getElementById('toast-message');
        if (!el || !label) return;
        label.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
    }

    function copyEmail() {
        const done = () => {
            playConsoleSfx('confirm');
            showToast('COMMS ADDRESS COPIED TO CLIPBOARD');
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
       4. HERO BLUEPRINT SIGNAL ARCS & ORIGINAL INDUSTRIAL WALKER CANVAS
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

        function resize() {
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
            if (!prefersReducedMotion) angle = (angle + dt * 0.48) % (Math.PI * 2);
            ctx.clearRect(0, 0, cols, rows);

            const cx = Math.floor(cols * 0.75);
            const cy = Math.floor(rows * 0.48);
            const maxR = Math.floor(Math.min(cols, rows) * 0.46);

            // Subtle concentric golden radio-signal arcs on ice-mist blueprint paper
            ctx.fillStyle = 'rgba(240, 160, 22, 0.20)';
            [0.34, 0.64, 0.96].forEach((f) => {
                const r = Math.max(5, Math.floor(maxR * f));
                for (let a = 0; a < 56; a++) {
                    const th = (a / 56) * Math.PI * 2;
                    ctx.fillRect(Math.floor(cx + Math.cos(th) * r), Math.floor(cy + Math.sin(th) * r), 1, 1);
                }
            });

            // Faint cobalt orthographic crosshair axis ticks
            ctx.fillStyle = 'rgba(60, 94, 194, 0.16)';
            for (let x = 2; x < cols - 2; x += 4) ctx.fillRect(x, cy, 1, 1);
            for (let y = 2; y < rows - 2; y += 4) ctx.fillRect(cx, y, 1, 1);

            // Subtle vermilion telemetry sweep ray
            for (let trail = 0; trail < 4; trail++) {
                const a = angle - trail * 0.07;
                ctx.fillStyle = `rgba(217, 35, 46, ${0.22 - trail * 0.045})`;
                for (let r = 3; r < maxR; r += 2) {
                    ctx.fillRect(Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r), 1, 1);
                }
            }

            // Corner blueprint registration crosshairs + pulsing red/cobalt markers
            beacons.forEach((b, i) => {
                const bx = Math.floor(b.rx * cols);
                const by = Math.floor(b.ry * rows);
                const pulse = Math.sin(angle * 2 + b.p) > 0.15;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 35, 46, 0.42)' : 'rgba(60, 94, 194, 0.42)';
                ctx.fillRect(bx - 1, by, 3, 1);
                ctx.fillRect(bx, by - 1, 1, 3);
                if (pulse || prefersReducedMotion) {
                    ctx.fillStyle = 'rgba(217, 35, 46, 0.8)';
                    ctx.fillRect(bx, by, 1, 1);
                }
            });
        });

        if (prefersReducedMotion || recruiterMode) loop.renderOnce();
        else loop.start();
    }

    function initCombatMechCanvas() {
        const canvas = document.getElementById('mech-canvas');
        const bay = canvas ? canvas.closest('.mech-bay') : null;
        if (!canvas || !bay) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 320x240 pixel canvas so Furnaceheart's native 148x172 sprite renders at crisp 1:1 (zero fractional scaling!)
        const W = 320;
        const H = 240;
        canvas.width = W;
        canvas.height = H;
        ctx.imageSmoothingEnabled = false;

        const FRAME_W = 148;
        const FRAME_H = 172;
        const SHEETS = {
            'idle-sw': { src: './assets/mech/furnaceheart-idle-sw.webp', frames: 16, fps: 10, img: null, ready: false },
            'idle-s':  { src: './assets/mech/furnaceheart-idle-s.webp',  frames: 16, fps: 10, img: null, ready: false },
            'idle-se': { src: './assets/mech/furnaceheart-idle-se.webp', frames: 16, fps: 10, img: null, ready: false },
            'walk-sw': { src: './assets/mech/furnaceheart-walk-sw.webp', frames: 13, fps: 12, img: null, ready: false },
            'walk-s':  { src: './assets/mech/furnaceheart-walk-s.webp',  frames: 13, fps: 12, img: null, ready: false },
            'walk-se': { src: './assets/mech/furnaceheart-walk-se.webp', frames: 14, fps: 12, img: null, ready: false }
        };

        let facing = 'sw'; // Default 3/4 view looking left toward headline & CTAs
        let ctaHover = false;
        let marchLocked = false;
        let animTime = 0;
        let sceneTime = 0;
        let loopRef = null;

        // Moveable Floating Launch Platform (Barge) & Harbor Ships state
        const BARGE_W = 172;
        const BARGE_MIN_X = 8;
        const BARGE_MAX_X = W - BARGE_W - 8; // 140
        const platform = {
            x: 126,
            vx: 0,
            steerDir: 0, // -1 left, 0 idle, +1 right
            autoDir: -1,
            userControlled: false,
            manualCooldown: 0
        };

        const ships = [
            // Cargo Freighter (mid-distant harbor)
            { id: 'freighter', x: 18, y: 168, w: 66, h: 18, vx: 11, baseSpeed: 11, dir: 1, boost: 0, kind: 'freighter' },
            // Escort Harbor Tug (near-mid harbor, cruises opposite direction)
            { id: 'tug', x: 256, y: 181, w: 38, h: 13, vx: -15, baseSpeed: 15, dir: -1, boost: 0, kind: 'tug' }
        ];

        // Direct pointer drag state (lets user drag either the launch barge OR either harbor ship!)
        const drag = {
            active: false,
            target: null, // 'platform' | ship object
            pointerId: null,
            startCanvasX: 0,
            offsetX: 0,
            moved: false,
            lastCanvasX: 0
        };

        Object.values(SHEETS).forEach((entry) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
                entry.ready = true;
                if (loopRef && (prefersReducedMotion || recruiterMode)) loopRef.renderOnce();
            };
            img.src = entry.src;
            entry.img = img;
        });

        const modeLabel = document.getElementById('mech-mode-label');
        const marchBtn = document.getElementById('barge-march-btn');
        function syncModeLabel() {
            const isMoving = Math.abs(platform.vx) > 6 || platform.steerDir !== 0 || (drag.active && drag.target === 'platform');
            const marching = ctaHover || marchLocked || isMoving;
            if (modeLabel) {
                modeLabel.textContent = isMoving ? 'BARGE TRANSIT' : (marching ? 'DEPLOY READY' : 'IDLE SCAN');
                modeLabel.style.color = marching ? '#d9232e' : '#253d88';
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
                drag.lastCanvasX = pt.x;
                drag.moved = false;

                // Hit-test ships first if pointer is in harbor band, otherwise grab launch barge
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

                stageWrap.classList.add('is-dragging');
                try { stageWrap.setPointerCapture(e.pointerId); } catch (_) {}
            });

            stageWrap.addEventListener('pointermove', (e) => {
                if (!drag.active || e.pointerId !== drag.pointerId) return;
                const pt = toCanvasCoords(e);
                const dxMove = pt.x - drag.lastCanvasX;
                if (Math.abs(pt.x - drag.startCanvasX) > 3) drag.moved = true;

                if (drag.target === 'platform') {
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
                const wasShip = drag.target && drag.target !== 'platform';
                drag.active = false;
                drag.target = null;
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

        // Deck Control Strip Buttons (Hold or Tap to steer launch barge & ships)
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

        function drawHarborShip(s, bobY, time) {
            const sx = Math.round(s.x);
            const sy = Math.round(s.y + bobY);
            const movingRight = s.dir >= 0;

            if (s.kind === 'freighter') {
                // Pixel wake trail behind stern
                const wakeX = movingRight ? sx - 18 : sx + s.w + 2;
                px(wakeX, sy + 15, 16, 2, 'rgba(255, 255, 255, 0.72)');
                px(movingRight ? wakeX - 10 : wakeX + 12, sy + 16, 10, 2, 'rgba(255, 255, 255, 0.45)');
                // Cargo containers (vermilion & cobalt accents)
                px(sx + (movingRight ? 10 : 28), sy + 2, 12, 6, '#b84a39');
                px(sx + (movingRight ? 24 : 14), sy + 3, 12, 5, '#59749c');
                // Bridge superstructure + funnel
                const bx = movingRight ? sx + 40 : sx + 8;
                px(bx, sy - 4, 16, 12, '#aeb5ae');
                px(bx + 3, sy - 2, 10, 3, '#3b4a56');
                const fx = bx + (movingRight ? 4 : 8);
                px(fx, sy - 9, 4, 5, '#6c3832');
                // Drifting pixel smoke from ship funnel
                const smokeStep = Math.floor(time * 3) % 12;
                px(fx - s.dir * (4 + smokeStep), sy - 13 - Math.floor(smokeStep / 3), 4, 3, 'rgba(255,255,255,0.68)');
                px(fx - s.dir * (10 + smokeStep), sy - 16 - Math.floor(smokeStep / 3), 5, 3, 'rgba(255,255,255,0.42)');
                // Freighter hull & waterline
                px(sx + 2, sy + 8, s.w - 4, 7, '#798587');
                px(sx, sy + 13, s.w, 3, '#58676e');
                px(sx + 4, sy + 15, s.w - 8, 2, '#9e3e33');
            } else {
                // Escort Harbor Tugboat
                const wakeX = movingRight ? sx - 12 : sx + s.w + 2;
                px(wakeX, sy + 10, 10, 2, 'rgba(255, 255, 255, 0.75)');
                // Cabin & masthead light
                const cx = movingRight ? sx + 10 : sx + 14;
                px(cx, sy - 2, 12, 7, '#d8d1be');
                px(cx + 2, sy, 8, 2, '#2d3748');
                px(cx + 5, sy - 6, 2, 4, '#334155');
                px(cx + 5, sy - 7, 2, 2, (Math.floor(time * 4) % 2 === 0) ? '#f0a016' : '#d9232e');
                // Tug hull
                px(sx + 2, sy + 5, s.w - 4, 6, '#394652');
                px(sx, sy + 9, s.w, 3, '#a6412f');
            }
        }

        // Rising furnace embers / exhaust steam puffs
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

                // Update harbor ships (continuous patrol + smooth decay from boost)
                ships.forEach((s) => {
                    if (drag.active && drag.target === s) return;
                    s.boost = Math.max(0, s.boost - dt * 26);
                    const spd = (s.baseSpeed + s.boost) * s.dir;
                    s.x += spd * dt;
                    if (s.dir > 0 && s.x > W + 24) s.x = -s.w - 20;
                    if (s.dir < 0 && s.x < -s.w - 24) s.x = W + 20;
                });

                // Update floating launch barge platform physics
                if (!(drag.active && drag.target === 'platform')) {
                    if (platform.steerDir !== 0) {
                        platform.vx = platform.steerDir * 82;
                        facing = platform.steerDir < 0 ? 'sw' : 'se';
                    } else if (platform.manualCooldown > 0) {
                        platform.manualCooldown = Math.max(0, platform.manualCooldown - dt);
                        platform.vx *= Math.pow(0.06, dt); // smooth water drag
                        if (Math.abs(platform.vx) < 0.8) platform.vx = 0;
                    } else {
                        // Gentle autonomous harbor patrol drift when user isn't steering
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
            const waveShift = prefersReducedMotion ? 0 : Math.floor((sceneTime * 18) % 320);
            const beaconOn = Math.floor(sceneTime * (marching ? 5 : 2)) % 2 === 0;
            const bargeBobY = prefersReducedMotion ? 0 : Math.round(Math.sin(sceneTime * 2.3) * 1.6);

            // 1. Ice-Mist Industrial Sky & Stepped Dither Bands
            px(0, 0, W, 82, '#dbeeed');
            px(0, 82, W, 56, '#e6f3f1');
            px(0, 138, W, 24, '#eef6f4');
            for (let x = 0; x < W; x += 8) {
                if ((x + mistShift) % 32 < 16) px(x, 78, 4, 4, '#e6f3f1');
                if ((x + mistShift) % 24 < 12) px(x, 134, 4, 4, '#eef6f4');
            }

            // 2. Distant Harbor Pier & Moving Gantry Crane Trolley
            px(92, 124, 6, 46, '#8ea4ae');
            px(76, 124, 42, 6, '#9cb1ba');
            const trolleyX = 80 + Math.round((Math.sin(sceneTime * 0.9) * 0.5 + 0.5) * 28);
            px(trolleyX, 130, 8, 4, '#5a6e78');
            px(trolleyX + 3, 134, 2, 12, '#6f8490');
            px(trolleyX, 146, 8, 6, '#b85b46');

            // 3. Layered Harbor Water + Moving Shimmer Reflections
            px(0, 162, W, 24, '#c4dfe3');
            px(0, 186, W, 24, '#aecfd6');
            px(0, 210, W, 30, '#96bec7');
            for (let x = 0; x < W; x += 34) {
                px((x + Math.floor(waveShift * 0.5)) % W, 174, 14, 2, '#dff1f2');
                px((x + 14 + waveShift) % W, 198, 18, 2, '#cde6ea');
                px((x + 6 + Math.floor(waveShift * 1.2)) % W, 226, 20, 3, '#b9dce3');
            }

            // 4. Moveable Harbor Ships (Patrolling Freighter & Tugboat)
            ships.forEach((s, idx) => {
                const shipBob = prefersReducedMotion ? 0 : Math.round(Math.sin(sceneTime * 2.8 + idx * 1.9) * 1.2);
                drawHarborShip(s, shipBob, sceneTime);
            });

            // 5. Moveable Floating Heavy Industrial Launch Platform / Barge
            const bx = Math.round(platform.x);
            const by = 188 + bargeBobY;

            // Hull underwater reflection & bow/stern wake foam
            px(bx + 6, by + 35, BARGE_W - 12, 4, 'rgba(30, 48, 56, 0.28)');
            px(bx - 6, by + 32, BARGE_W + 12, 3, 'rgba(255, 255, 255, 0.72)');
            if (isMovingFast) {
                const trailLeft = platform.vx > 0;
                const wakeStart = trailLeft ? bx - 24 : bx + BARGE_W + 2;
                px(wakeStart, by + 30, 22, 4, 'rgba(255, 255, 255, 0.85)');
                // Active thruster jet flare on trailing hull edge
                px(trailLeft ? bx - 8 : bx + BARGE_W, by + 20, 8, 6, beaconOn ? '#d9232e' : '#f0a016');
            }

            // Self-contained armored barge hull with angled bow & stern
            px(bx + 4, by, BARGE_W - 8, 4, '#efe1bf');         // Top cream rim
            px(bx, by + 4, BARGE_W, 8, '#d8b473');              // Ochre landing deck
            px(bx + 2, by + 12, BARGE_W - 4, 4, '#4a1e19');     // Recessed shadow seam
            px(bx + 4, by + 16, BARGE_W - 8, 14, '#6a2e25');    // Main rust-armored hull
            px(bx + 8, by + 30, BARGE_W - 16, 4, '#3b1815');    // Deep waterline keel
            // Diagonal bumper corner plates
            px(bx, by + 12, 4, 10, '#2a2224');
            px(bx + BARGE_W - 4, by + 12, 4, 10, '#2a2224');

            // Deck hazard beacons & industrial portholes moving WITH the barge
            for (let ox = 16; ox < BARGE_W - 18; ox += 24) {
                px(bx + ox, by + 20, 10, 5, (marching && beaconOn) ? '#d9232e' : '#f0a016');
                px(bx + ox + 12, by + 26, 6, 3, '#984632');
            }
            // Deck perimeter bollards moving WITH the barge
            for (let ox = 10; ox < BARGE_W - 8; ox += 22) {
                px(bx + ox, by - 4, 4, 4, '#241c1e');
            }

            // 6. Stepped Pixel Contact Shadow Under Furnaceheart's Boots (rides barge!)
            const dx = bx + Math.floor((BARGE_W - FRAME_W) / 2);
            const dy = by - 157; // boots rest squarely at by + 9 on ochre deck!
            const footY = dy + 166;
            const shadowW = marching && beaconOn ? 78 : 84;
            px(dx + Math.floor((FRAME_W - shadowW) / 2), footY - 2, shadowW, 6, 'rgba(21, 24, 30, 0.42)');
            px(dx + Math.floor((FRAME_W - shadowW + 16) / 2), footY - 4, shadowW - 16, 10, 'rgba(21, 24, 30, 0.28)');

            // 7. Furnaceheart Animated Sprite Sheet (Exact 1:1 Crisp Native Pixels riding the platform)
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

            // 8. Subtle Steam Puffs & Glowing Furnace Embers from Exhaust Stacks
            if (!prefersReducedMotion) {
                embers.forEach((em) => {
                    const prog = (sceneTime * (marching ? 0.9 : 0.45) + em.phase) % 1;
                    const ex = dx + 62 + em.ox + Math.round(Math.sin(prog * 6) * 4);
                    const ey = dy + 42 - Math.round(prog * 36);
                    if (marching) {
                        px(ex, ey, 4, 4, prog < 0.45 ? '#f0a016' : '#d9232e');
                    } else {
                        px(ex, ey, 4, 4, 'rgba(255, 255, 255, 0.72)');
                    }
                });
            }
        });

        if (prefersReducedMotion || recruiterMode) loopRef.renderOnce();
        else loopRef.start();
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
            const delay = (ch === '.' || ch === '!') ? 180 : (ch === ',' ? 95 : 28);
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
    function resolveLiveUrl(p) {
        if (p.liveUrlKey === 't3-nexora') {
            return PORTFOLIO_DATA.t3NexoraUrls.alias.startsWith('http')
                ? PORTFOLIO_DATA.t3NexoraUrls.alias
                : PORTFOLIO_DATA.t3NexoraUrls.current;
        }
        return p.liveUrl || '';
    }

    function syncPersonJsonLd() {
        const el = document.getElementById('person-jsonld');
        if (el) el.textContent = JSON.stringify(buildPersonJsonLd(PORTFOLIO_DATA.owner), null, 2);
    }

    function renderRecruiterSummary() {
        const host = document.getElementById('recruiter-summary-content');
        if (!host) return;
        const { owner, projects, openSource } = PORTFOLIO_DATA;
        const flagships = projects.filter((p) => p.flagship).slice(0, 3);
        const mergedCount = countMergedPRs(openSource);

        host.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:18px;border-bottom:2px solid var(--carbon);">
                <div>
                    <span class="section-tag">RECRUITER VIEW • PLAIN SUMMARY</span>
                    <h2 class="font-pixel" style="margin:12px 0 6px;font-size:20px;color:var(--carbon);">${owner.name}</h2>
                    <p style="margin:0;font-size:14px;color:var(--ink);">${owner.valueProposition}</p>
                    <p style="margin:6px 0 0;font-size:12px;color:var(--ink-muted);">${owner.role} • ${owner.university} (${owner.cohort}) • ${owner.availability || ''}</p>
                </div>
                <button type="button" data-toggle-view-mode class="tac-btn tac-btn--amber tac-btn--sm">
                    SWITCH TO BLUEPRINT HUD
                </button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;">
                <a href="${owner.resumeUrl}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">RESUME (PDF) ↗</a>
                <a href="mailto:${owner.email}" class="tac-btn tac-btn--steel tac-btn--sm">${owner.email}</a>
                <a href="${owner.github}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">GITHUB (${owner.githubHandle}) ↗</a>
                <a href="${owner.linkedin}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">LINKEDIN ↗</a>
            </div>
            <h3 class="oss-group-title font-pixel" style="margin-top:24px;">&gt; FLAGSHIP PROJECTS (${flagships.length})</h3>
            <div class="missions-grid">
                ${flagships.map((p) => {
                    const live = resolveLiveUrl(p);
                    return `
                        <article class="tac-panel" style="padding:16px;">
                            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                                <strong style="font-size:15px;color:var(--carbon);">${p.title}</strong>
                                <span class="status-pill status-pill--live">${p.status}</span>
                            </div>
                            <p style="margin:8px 0 0;font-size:13px;color:var(--ink-muted);">${p.summary}</p>
                            <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;font-size:12px;font-weight:700;">
                                <a href="#project/${p.slug}" data-case-study="${p.slug}" style="color:var(--red-dark);text-decoration:underline;">DEBRIEF →</a>
                                ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" style="color:var(--cobalt-dark);text-decoration:underline;">LIVE DEMO ↗</a>` : ''}
                                ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--amber-dark);text-decoration:underline;">SOURCE ↗</a>` : ''}
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:24px;margin-bottom:10px;">
                <h3 class="oss-group-title font-pixel" style="margin:0;">&gt; OPEN-SOURCE PULL REQUESTS</h3>
                <span class="status-pill badge-merged">${mergedCount} MERGED PR${mergedCount === 1 ? '' : 'S'}</span>
            </div>
            <div class="oss-list">
                ${openSource.pullRequests.map((pr) => `
                    <div class="oss-row">
                        <div>
                            <a href="${pr.items[0].url}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${pr.repo} — ${pr.items[0].label}</a>
                            <p class="oss-summary">${pr.summary}</p>
                        </div>
                        <span class="status-pill ${getStatusBadgeClass(pr.status)}">${pr.status}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function buildBlueprintThumb(slug) {
        if (slug === 'llm-pipeline-explorer') {
            return `
                <div class="mission-thumb mission-thumb--schematic" aria-hidden="true">
                    <svg viewBox="0 0 320 180" fill="none">
                        <rect x="8" y="8" width="304" height="164" stroke="#3c5ec2" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="18" y="26" fill="#d9232e" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">SCHEMATIC // LLM PIPELINE STAGES</text>
                        <g stroke="#15181e" stroke-width="2">
                            <rect x="20" y="64" width="58" height="44" fill="#fbf8f1" />
                            <rect x="96" y="64" width="58" height="44" fill="#fdebec" stroke="#d9232e" />
                            <rect x="172" y="64" width="58" height="44" fill="#ebf0fc" stroke="#3c5ec2" />
                            <rect x="248" y="64" width="52" height="44" fill="#fef5e1" stroke="#995f04" />
                        </g>
                        <path d="M78 86 H94 M154 86 H170 M230 86 H246" stroke="#d9232e" stroke-width="2" />
                        <g font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">
                            <text x="49" y="90" fill="#15181e">PROMPT</text>
                            <text x="125" y="90" fill="#9e151e">TOKENS</text>
                            <text x="201" y="90" fill="#253d88">CONTEXT</text>
                            <text x="274" y="90" fill="#995f04">OUTPUT</text>
                        </g>
                        <rect x="20" y="132" width="280" height="22" fill="#15181e" />
                        <text x="30" y="147" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">&gt; STAGE_INSPECT: BROWSER // VERCEL</text>
                    </svg>
                </div>`;
        }
        if (slug === 'llm-playground') {
            return `
                <div class="mission-thumb mission-thumb--schematic" aria-hidden="true">
                    <svg viewBox="0 0 320 180" fill="none">
                        <rect x="8" y="8" width="304" height="164" stroke="#d9232e" stroke-width="1.5" stroke-dasharray="4 3" />
                        <text x="18" y="26" fill="#253d88" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">CONSOLE // GROQ API TEACHING DECK</text>
                        <rect x="20" y="40" width="176" height="114" fill="#15181e" stroke="#15181e" stroke-width="2" />
                        <text x="30" y="60" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">PROMPT_IN &gt;_</text>
                        <rect x="30" y="70" width="144" height="6" fill="#3c5ec2" />
                        <rect x="30" y="84" width="118" height="6" fill="#4a5568" />
                        <rect x="30" y="98" width="152" height="6" fill="#d9232e" />
                        <rect x="30" y="114" width="90" height="24" fill="#222731" stroke="#f0a016" stroke-width="1.5" />
                        <text x="40" y="130" fill="#fbf8f1" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">STREAM OK</text>
                        <rect x="210" y="40" width="90" height="114" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                        <text x="220" y="60" fill="#15181e" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">PARAMS</text>
                        <rect x="220" y="72" width="68" height="8" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="220" y="72" width="44" height="8" fill="#d9232e" />
                        <rect x="220" y="94" width="68" height="8" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="220" y="94" width="54" height="8" fill="#3c5ec2" />
                        <rect x="220" y="116" width="68" height="8" fill="#e4f1ef" stroke="#15181e" />
                        <rect x="220" y="116" width="36" height="8" fill="#f0a016" />
                    </svg>
                </div>`;
        }
        return `
            <div class="mission-thumb mission-thumb--schematic" aria-hidden="true">
                <svg viewBox="0 0 320 180" fill="none">
                    <rect x="8" y="8" width="304" height="164" stroke="#15181e" stroke-width="1.5" stroke-dasharray="4 3" />
                    <text x="18" y="26" fill="#d9232e" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">UNIT SPEC // DUAL-MODE STATIC SITE</text>
                    <rect x="20" y="42" width="132" height="112" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                    <rect x="20" y="42" width="132" height="18" fill="#d9232e" />
                    <text x="28" y="54" fill="#fbf8f1" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">BLUEPRINT HUD</text>
                    <circle cx="86" cy="106" r="24" stroke="#3c5ec2" stroke-width="2" stroke-dasharray="3 2" />
                    <rect x="74" y="94" width="24" height="24" fill="#15181e" />
                    <rect x="80" y="100" width="12" height="8" fill="#f0a016" />
                    <rect x="168" y="42" width="132" height="112" fill="#fbf8f1" stroke="#15181e" stroke-width="2" />
                    <rect x="168" y="42" width="132" height="18" fill="#15181e" />
                    <text x="176" y="54" fill="#f0a016" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">RECRUITER VIEW</text>
                    <rect x="180" y="74" width="96" height="8" fill="#15181e" />
                    <rect x="180" y="92" width="108" height="6" fill="#5a6577" />
                    <rect x="180" y="106" width="84" height="6" fill="#5a6577" />
                    <rect x="180" y="124" width="64" height="16" fill="#3c5ec2" />
                </svg>
            </div>`;
    }

    function renderMissionsGrid() {
        const grid = document.getElementById('missions-grid');
        if (!grid) return;

        grid.innerHTML = PORTFOLIO_DATA.projects.map((p, idx) => {
            const live = resolveLiveUrl(p);
            const thumb = p.previewImage
                ? `<div class="mission-thumb"><img src="${p.previewImage}" width="800" height="450" alt="${p.previewAlt}" loading="lazy" decoding="async" /></div>`
                : buildBlueprintThumb(p.slug);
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
                        ${thumb}
                        <h3 class="mission-title font-pixel">${p.title}</h3>
                        <p class="mission-summary">${p.summary}</p>
                        ${metrics}
                        ${simWidget}
                    </div>
                    <div>
                        <div class="chip-row">
                            ${p.stack.map((s) => `<span class="tech-chip">${s}</span>`).join('')}
                        </div>
                        <div class="mission-actions">
                            <a href="#project/${p.slug}" data-case-study="${p.slug}" class="tac-btn tac-btn--amber tac-btn--sm">DEBRIEF &rarr;</a>
                            ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">DEPLOY ↗</a>` : ''}
                            ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--steel tac-btn--sm">SOURCE ↗</a>` : ''}
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        const countEl = document.getElementById('hud-mission-count');
        if (countEl) countEl.textContent = String(PORTFOLIO_DATA.projects.length);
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
        const merged = countMergedPRs(PORTFOLIO_DATA.openSource);
        const hudMerged = document.getElementById('hud-merged-prs');
        const ossBadge = document.getElementById('oss-merged-badge');
        if (hudMerged) hudMerged.textContent = String(merged);
        if (ossBadge) ossBadge.textContent = `${merged} MERGED PR${merged === 1 ? '' : 'S'}`;

        const rowHtml = (e) => `
            <div class="oss-row">
                <div>
                    <div class="oss-row-head">
                        <a href="${e.repoUrl}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${e.repo}</a>
                        ${e.items.map((it) => `<a href="${it.url}" target="_blank" rel="noopener noreferrer" class="oss-pr-chip">${it.label}</a>`).join('')}
                        ${e.date ? `<span class="oss-date">${e.date}</span>` : ''}
                    </div>
                    <p class="oss-summary">${e.summary}</p>
                </div>
                <span class="status-pill ${getStatusBadgeClass(e.status)}">${e.status}</span>
            </div>
        `;

        const prsEl = document.getElementById('oss-prs-list');
        const triageEl = document.getElementById('oss-triage-list');
        const cwEl = document.getElementById('oss-coursework-row');
        if (prsEl) prsEl.innerHTML = pullRequests.map(rowHtml).join('');
        if (triageEl) triageEl.innerHTML = triageAndIssues.map(rowHtml).join('');
        if (cwEl && coursework) {
            cwEl.innerHTML = `
                <div class="oss-row-head">
                    <span class="section-tag section-tag--amber">COURSEWORK</span>
                    <a href="${coursework.repoUrl}" target="_blank" rel="noopener noreferrer" class="oss-repo-link">${coursework.repo}</a>
                    <a href="${coursework.branchUrl}" target="_blank" rel="noopener noreferrer" class="oss-pr-chip">branch: ${coursework.branch} ↗</a>
                </div>
                <span class="oss-date">Tasks ${coursework.tasks}</span>
            `;
        }
    }

    function renderDossierAndArmory() {
        const copyEl = document.getElementById('about-human-copy');
        if (copyEl && PORTFOLIO_DATA.aboutDraft) {
            copyEl.innerHTML = PORTFOLIO_DATA.aboutDraft.paragraphs.map((p) => `<p style="margin:0;">${p}</p>`).join('');
        }

        const proofEl = document.getElementById('proof-grid');
        if (proofEl && PORTFOLIO_DATA.proof) {
            proofEl.innerHTML = PORTFOLIO_DATA.proof.map((item) => `
                <article class="tac-panel proof-card">
                    <div>
                        <span class="section-tag section-tag--cobalt" style="margin-bottom:8px;">${item.kind}</span>
                        <h4 style="margin:4px 0;font-size:14px;color:var(--carbon);">${item.title}</h4>
                        <p style="margin:6px 0 0;font-size:13px;color:var(--ink-muted);">${item.detail}</p>
                    </div>
                    <a href="${item.linkUrl}" target="_blank" rel="noopener noreferrer" class="proof-link">
                        ${item.linkLabel}
                    </a>
                </article>
            `).join('');
        }

        const ARMORY = [
            {
                title: 'PRIMARY WEAPONS // LANGUAGES',
                colorClass: 'on',
                skills: [
                    { name: 'Python', level: 5 },
                    { name: 'C++', level: 4 },
                    { name: 'JavaScript', level: 5 },
                    { name: 'HTML5', level: 5 },
                    { name: 'CSS3', level: 5 }
                ]
            },
            {
                title: 'ARMOR & CHASSIS // FRAMEWORKS & AI',
                colorClass: 'on on--amber',
                skills: [
                    { name: 'React / TS', level: 4 },
                    { name: 'FastAPI', level: 4 },
                    { name: 'Scikit-learn', level: 4 },
                    { name: 'HTML5 Canvas', level: 5 },
                    { name: 'LLM Tooling', level: 4 }
                ]
            },
            {
                title: 'TARGETING SYSTEMS // TOOLS & CLOUD',
                colorClass: 'on on--cobalt',
                skills: [
                    { name: 'Git & GitHub', level: 5 },
                    { name: 'CMake / CLI', level: 4 },
                    { name: 'Vercel', level: 5 },
                    { name: 'Groq API', level: 4 },
                    { name: 'Ollama', level: 4 }
                ]
            }
        ];

        const armoryEl = document.getElementById('armory-grid');
        if (armoryEl) {
            armoryEl.innerHTML = ARMORY.map((group) => `
                <div class="tac-panel armory-card">
                    <h3 class="font-pixel">${group.title}</h3>
                    ${group.skills.map((sk) => `
                        <div class="skill-row">
                            <span>${sk.name}</span>
                            <span class="power-cells" role="img" aria-label="${sk.name} level ${sk.level} of 5">
                                ${[1, 2, 3, 4, 5].map((n) => `<span class="power-cell ${n <= sk.level ? group.colorClass : ''}"></span>`).join('')}
                            </span>
                        </div>
                    `).join('')}
                </div>
            `).join('');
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

        function open(slug, trigger) {
            const p = PORTFOLIO_DATA.projects.find((item) => item.slug === slug);
            if (!p) return;
            lastTrigger = trigger || document.activeElement;
            document.getElementById('cs-modal-kicker').textContent = `DEBRIEF // ${p.categoryLabel.toUpperCase()}`;
            document.getElementById('cs-modal-title').textContent = p.title;
            document.getElementById('cs-modal-problem').textContent = p.problem;
            document.getElementById('cs-modal-role').textContent = p.role;
            document.getElementById('cs-modal-built').textContent = p.whatIBuilt;
            document.getElementById('cs-modal-measured').textContent = p.howIMeasured;
            document.getElementById('cs-modal-outcome').textContent = p.outcome;
            document.getElementById('cs-modal-differently').textContent = p.whatIdDoDifferently;

            const live = resolveLiveUrl(p);
            const links = [];
            if (live) links.push(`<a href="${live}" target="_blank" rel="noopener noreferrer" class="tac-btn tac-btn--red tac-btn--sm">DEPLOY / LIVE DEMO ↗</a>`);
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
       8. HUD CONTROLS, FILTERS, SCROLL-SPY & COMMS FORM
       ----------------------------------------------------------------------- */
    function setupControls() {
        // Recruiter / Blueprint HUD view toggle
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

        // Blueprint Halftone Grid toggle
        const crtBtn = document.getElementById('crt-toggle-btn');
        if (crtBtn) {
            const syncGrid = () => {
                document.body.classList.toggle('crt-off', !gridEnabled);
                crtBtn.setAttribute('aria-pressed', String(gridEnabled));
            };
            syncGrid();
            crtBtn.addEventListener('click', () => {
                gridEnabled = !gridEnabled;
                syncGrid();
                showToast(gridEnabled ? 'BLUEPRINT GRID ON' : 'BLUEPRINT GRID OFF');
            });
        }

        // SFX Mute toggle (OFF by default)
        const sfxBtn = document.getElementById('sfx-mute-btn');
        const sfxLabel = document.getElementById('sfx-label');
        if (sfxBtn) {
            const syncSfx = () => {
                sfxBtn.setAttribute('aria-pressed', String(sfxMuted));
                sfxBtn.setAttribute('aria-label', sfxMuted ? 'Unmute console sound effects' : 'Mute console sound effects');
                if (sfxLabel) sfxLabel.textContent = sfxMuted ? 'SFX:OFF' : 'SFX:ON';
            };
            syncSfx();
            sfxBtn.addEventListener('click', () => {
                sfxMuted = !sfxMuted;
                syncSfx();
                if (!sfxMuted) playConsoleSfx('confirm');
                showToast(sfxMuted ? 'CONSOLE SFX MUTED' : 'CONSOLE SFX ONLINE');
            });
        }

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

        // Mission filter tabs
        const tabs = document.querySelectorAll('[data-filter]');
        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const filter = tab.getAttribute('data-filter');
                tabs.forEach((t) => {
                    t.classList.toggle('active', t === tab);
                    t.setAttribute('aria-selected', String(t === tab));
                });
                document.querySelectorAll('.mission-card').forEach((card) => {
                    const cat = card.getAttribute('data-category');
                    card.style.display = (filter === 'all' || cat === filter) ? 'flex' : 'none';
                });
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

        // Copy Email + Comms Form validation (using unit-tested validateContactForm)
        const copyBtn = document.getElementById('copy-email-btn');
        if (copyBtn) copyBtn.addEventListener('click', copyEmail);

        const form = document.getElementById('contact-form');
        if (form) {
            const nameIn = document.getElementById('sender-name');
            const emailIn = document.getElementById('sender-email');
            const msgIn = document.getElementById('sender-msg');
            const nameErr = document.getElementById('name-error');
            const emailErr = document.getElementById('email-error');
            const msgErr = document.getElementById('msg-error');

            const setErr = (inp, errEl, show) => {
                if (inp) {
                    inp.classList.toggle('invalid', show);
                    inp.setAttribute('aria-invalid', String(show));
                }
                if (errEl) errEl.classList.toggle('show', show);
            };

            form.addEventListener('submit', async (e) => {
                e.preventDefault();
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
                    showToast('TRANSMISSION BLOCKED — FIX HIGHLIGHTED FIELDS');
                    return;
                }

                const hasEndpoint = FORM_ENDPOINT.startsWith('https://');
                if (hasEndpoint && window.location.protocol !== 'file:') {
                    try {
                        const r = await fetch(FORM_ENDPOINT, {
                            method: 'POST',
                            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                        });
                        if (!r.ok) throw new Error(`HTTP ${r.status}`);
                        playConsoleSfx('confirm');
                        showToast('TRANSMISSION DELIVERED!');
                        form.reset();
                        return;
                    } catch (_) {}
                }

                playConsoleSfx('confirm');
                showToast('OPENING DIRECT EMAIL TRANSMISSION...');
                const subject = encodeURIComponent(`Portfolio Comms from ${payload.name}`);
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
        renderRecruiterSummary();
        renderMissionsGrid();
        setupTouchdownMiniWave();
        renderOpenSource();
        renderDossierAndArmory();
        setupDebriefModal();
        setupControls();
        initRadarBackdrop();
        initCombatMechCanvas();
        initHeroTypewriter();
    });
})();
