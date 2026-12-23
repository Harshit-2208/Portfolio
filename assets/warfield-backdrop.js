/* ============================================================================
   ISOMETRIC 3D CYBERPUNK TACTICAL CITY MAP BACKDROP (320x180 • 12 FPS • 96-Frame Loop)
   Crisp 32-bit tactical pixel art • Strict 2:1 isometric pixel grid • Static locked camera
   Zero camera movement • Zero anti-aliasing blur • Zero text labels
   Color palette:
   - Void Black (#000102) & Deep Midnight Navy (#102156) terrain + generous outer negative space
   - Electric Blue (#2647AA) & Neon Cyan (#36ADD9) district borders, conduits & radar sweeps
   - Molten Ember (#BB6C62) central energy hub, mech cores & industrial refinery furnaces
   UMD export: window.WarfieldBackdrop (browser) + module.exports (Node tests)
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.WarfieldBackdrop = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const WIDTH = 320;
    const HEIGHT = 180;
    const FPS = 12;
    const LOOP_FRAMES = 96; // Exact 8.0-second seamless cycle at 12 FPS

    // Palette constants anchored directly to the tactical cyberpunk spec
    const COL = {
        VOID:       '#000102',
        VOID_NAVY:  '#040917',
        TERRAIN_DK: '#071029',
        TERRAIN:    '#0b173a',
        NAVY:       '#102156',
        NAVY_MID:   '#172d6e',
        NAVY_HI:    '#1e3987',
        BLUE:       '#2647AA',
        BLUE_BRIGHT:'#3660cc',
        CYAN:       '#36ADD9',
        CYAN_BRIGHT:'#7ce0ff',
        CYAN_WHITE: '#d6f7ff',
        EMBER_DARK: '#5c2b27',
        EMBER_MID:  '#8f4942',
        EMBER:      '#BB6C62',
        EMBER_HI:   '#e08e79',
        EMBER_CORE: '#f8cbb4',
        SMOKE_DARK: '#091124',
        SMOKE_MID:  '#152344',
        SMOKE_HI:   '#243866'
    };

    // High-angle locked isometric origin (shifted slightly down for generous top void negative space)
    const ORIGIN_X = 160;
    const ORIGIN_Y = 112;
    const TILE_X = 9;    // 2:1 pixel-art isometric ratio (dx = 9, dy = 4.5 -> clean crisp diagonals)
    const TILE_Y = 4.5;
    const MAP_R = 7;     // Tactical city spans u,v in [-7, +7]

    const PULSE_WAVE = [0, 1, 2, 3, 4, 3, 2, 1];
    const EMBER_RAMP = [COL.EMBER_DARK, COL.EMBER_MID, COL.EMBER, COL.EMBER_HI, COL.EMBER_CORE];
    const CYAN_RAMP  = ['#174a66', '#21789c', COL.CYAN, COL.CYAN_BRIGHT, COL.CYAN_WHITE];

    // Faint diagonal pixel rain (strictly wraps over 96 frames -> 0 seam)
    const RAIN = Array.from({ length: 48 }, (_, i) => ({
        x0: (i * 47 + 17) % WIDTH,
        y0: (i * 31 + 9) % HEIGHT,
        len: 4 + (i % 3),
        bright: i % 4 === 0
    }));

    // Glowing arterial transit routes (extending into outer highway approaches)
    const TRANSIT_ROUTES = [
        // Main cross-axes linking outer metropolis approaches through the central energy hub
        { a: [-8.4, 0], b: [-1.8, 0], kind: 'highway', convoy: true,  phase: 0.05, cycles: 1 },
        { a: [1.8, 0],  b: [8.4, 0],  kind: 'highway', convoy: true,  phase: 0.55, cycles: 1 },
        { a: [0, -8.2], b: [0, -1.8], kind: 'rail',    convoy: true,  phase: 0.25, cycles: 1 },
        { a: [0, 1.8],  b: [0, 8.2],  kind: 'rail',    convoy: true,  phase: 0.75, cycles: 1 },
        // Mid-ring data conduits connecting all four tactical districts
        { a: [-4, -4], b: [4, -4],  kind: 'conduit', convoy: false, phase: 0.12, cycles: 2 },
        { a: [4, -4],  b: [4, 4],   kind: 'conduit', convoy: false, phase: 0.37, cycles: 2 },
        { a: [4, 4],   b: [-4, 4],  kind: 'conduit', convoy: false, phase: 0.62, cycles: 2 },
        { a: [-4, 4],  b: [-4, -4], kind: 'conduit', convoy: false, phase: 0.87, cycles: 2 },
        // Outer perimeter supply beltways
        { a: [-6.5, -2.5], b: [-6.5, 2.5], kind: 'highway', convoy: true, phase: 0.40, cycles: 1 },
        { a: [6.5, 2.5],   b: [6.5, -2.5], kind: 'highway', convoy: true, phase: 0.90, cycles: 1 }
    ];

    // Perimeter defense turrets blinking with rhythmic radar pings
    const TURRETS = [
        { u: -6.4, v: -6.4, offset: 0 },
        { u:  6.4, v: -6.4, offset: 8 },
        { u: -6.4, v:  6.4, offset: 16 },
        { u:  6.4, v:  6.4, offset: 4 },
        { u: -6.4, v:  0.8, offset: 12 },
        { u:  6.4, v: -0.8, offset: 20 }
    ];

    // Stationed miniature heavy battle mechs at key tactical sector checkpoints
    const MECHS = [
        { u: -2.7, v:  2.4, facingRight: true,  phase: 0 },   // SW fortified checkpoint
        { u:  2.7, v: -2.4, facingRight: false, phase: 24 },  // NE mech bay pad
        { u: -3.2, v: -2.6, facingRight: true,  phase: 48 },  // NW refinery security gate
        { u:  2.8, v:  2.9, facingRight: false, phase: 72 }   // SE data conduit bastion
    ];

    // Depth-sorted 3D isometric city structures (refineries, mech bays, bunkers, data monoliths)
    const STRUCTURES = [
        // NW SECTOR: Industrial Refineries & Furnace Stacks (u < 0, v < 0)
        { kind: 'refinery', u: -5.8, v: -5.4, du: 1.4, dv: 1.2, h: 15, smoke: true,  phase: 0.1 },
        { kind: 'refinery', u: -5.6, v: -3.4, du: 1.5, dv: 1.4, h: 11, smoke: true,  phase: 0.55 },
        { kind: 'block',    u: -3.6, v: -5.6, du: 1.6, dv: 1.3, h: 9,  accent: 'ember' },
        { kind: 'silo',     u: -2.2, v: -5.2, du: 1.0, dv: 1.0, h: 12, accent: 'ember' },
        { kind: 'block',    u: -5.5, v: -1.6, du: 1.2, dv: 1.0, h: 7,  accent: 'blue' },

        // NE SECTOR: Mech Bays & Hangar Platforms (u > 0, v < 0)
        { kind: 'hangar',   u:  4.2, v: -5.6, du: 1.8, dv: 1.4, h: 11, accent: 'cyan' },
        { kind: 'baypad',   u:  1.9, v: -3.3, du: 1.6, dv: 1.6, h: 2,  accent: 'cyan' },
        { kind: 'block',    u:  4.6, v: -3.2, du: 1.3, dv: 1.5, h: 14, accent: 'cyan' },
        { kind: 'block',    u:  1.6, v: -5.6, du: 1.6, dv: 1.1, h: 8,  accent: 'blue' },
        { kind: 'block',    u:  4.8, v: -1.3, du: 1.1, dv: 0.9, h: 7,  accent: 'cyan' },

        // SW SECTOR: Fortified Bunkers & Armored Bastions (u < 0, v > 0)
        { kind: 'bunker',   u: -5.6, v:  4.2, du: 1.6, dv: 1.6, h: 8,  accent: 'ember' },
        { kind: 'bunker',   u: -5.6, v:  1.6, du: 1.4, dv: 1.4, h: 7,  accent: 'blue' },
        { kind: 'block',    u: -3.4, v:  4.5, du: 1.5, dv: 1.3, h: 9,  accent: 'cyan' },
        { kind: 'bunker',   u: -1.5, v:  4.8, du: 1.1, dv: 1.2, h: 6,  accent: 'ember' },

        // SE SECTOR: Data Conduits, Relay Monoliths & Logistics Yard (u > 0, v > 0)
        { kind: 'monolith', u:  4.5, v:  4.3, du: 1.3, dv: 1.3, h: 16, accent: 'cyan' },
        { kind: 'monolith', u:  4.6, v:  1.8, du: 1.2, dv: 1.4, h: 12, accent: 'blue' },
        { kind: 'block',    u:  1.8, v:  4.6, du: 1.7, dv: 1.2, h: 8,  accent: 'cyan' },
        { kind: 'baypad',   u:  2.0, v:  2.1, du: 1.5, dv: 1.5, h: 2,  accent: 'blue' }
    ];

    function wrap(v, max) {
        return ((v % max) + max) % max;
    }

    function iso(u, v, z) {
        return {
            x: Math.round(ORIGIN_X + (u - v) * TILE_X),
            y: Math.round(ORIGIN_Y + (u + v) * TILE_Y - (z || 0))
        };
    }

    function px(ctx, x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
    }

    // Crisp Bresenham integer pixel line (zero anti-aliasing blur; optional dither skip)
    function drawPixelLine(ctx, x0, y0, x1, y1, color, stepMod) {
        let ix0 = Math.round(x0);
        let iy0 = Math.round(y0);
        const ix1 = Math.round(x1);
        const iy1 = Math.round(y1);
        const dx = Math.abs(ix1 - ix0);
        const dy = Math.abs(iy1 - iy0);
        const sx = ix0 < ix1 ? 1 : -1;
        const sy = iy0 < iy1 ? 1 : -1;
        let err = dx - dy;
        let step = 0;
        ctx.fillStyle = color;
        while (true) {
            if (!stepMod || (step % stepMod) === 0) {
                ctx.fillRect(ix0, iy0, 1, 1);
            }
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) { err -= dy; ix0 += sx; }
            if (e2 < dx)  { err += dx; iy0 += sy; }
            step++;
        }
    }

    // Exact scanline integer polygon rasterizer (fillRect only -> 100% crisp, zero blur)
    function fillPixelPoly(ctx, pts, color, ditherMode) {
        let minY = Infinity;
        let maxY = -Infinity;
        for (let i = 0; i < pts.length; i++) {
            const y = Math.round(pts[i].y);
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        minY = Math.max(0, minY);
        maxY = Math.min(HEIGHT - 1, maxY);
        ctx.fillStyle = color;

        for (let y = minY; y <= maxY; y++) {
            const xs = [];
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                const yi = pts[i].y;
                const yj = pts[j].y;
                if ((yi <= y && yj > y) || (yj <= y && yi > y)) {
                    const t = (y - yi) / (yj - yi);
                    xs.push(pts[i].x + t * (pts[j].x - pts[i].x));
                }
            }
            if (xs.length < 2) continue;
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
                const xStart = Math.max(0, Math.floor(xs[k]));
                const xEnd = Math.min(WIDTH - 1, Math.ceil(xs[k + 1]));
                if (xEnd < xStart) continue;
                if (!ditherMode) {
                    ctx.fillRect(xStart, y, xEnd - xStart + 1, 1);
                } else if (ditherMode === 'checker') {
                    for (let x = xStart; x <= xEnd; x++) {
                        if (((x + y) & 1) === 0) ctx.fillRect(x, y, 1, 1);
                    }
                } else if (ditherMode === 'sparse') {
                    for (let x = xStart; x <= xEnd; x++) {
                        if (((x & 1) === 0) && (((y + (x >> 1)) & 1) === 0)) ctx.fillRect(x, y, 1, 1);
                    }
                }
            }
        }
    }

    // Crisp isometric diamond fill in grid coordinates
    function fillIsoRect(ctx, u0, v0, du, dv, z, color, ditherMode) {
        const pts = [
            iso(u0,      v0,      z),
            iso(u0 + du, v0,      z),
            iso(u0 + du, v0 + dv, z),
            iso(u0,      v0 + dv, z)
        ];
        fillPixelPoly(ctx, pts, color, ditherMode);
    }

    // Crisp isometric diamond outline in grid coordinates
    function strokeIsoRect(ctx, u0, v0, du, dv, z, color, stepMod) {
        const n = iso(u0,      v0,      z);
        const e = iso(u0 + du, v0,      z);
        const s = iso(u0 + du, v0 + dv, z);
        const w = iso(u0,      v0 + dv, z);
        drawPixelLine(ctx, n.x, n.y, e.x, e.y, color, stepMod);
        drawPixelLine(ctx, e.x, e.y, s.x, s.y, color, stepMod);
        drawPixelLine(ctx, s.x, s.y, w.x, w.y, color, stepMod);
        drawPixelLine(ctx, w.x, w.y, n.x, n.y, color, stepMod);
    }

    // Crisp pixel ellipse for miniature smoke puffs & hub glow cores
    function drawPixelEllipse(ctx, cx, cy, rx, ry, color, checker) {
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

    // Crisp 3D isometric matte prism (exact top, left-wall & right-wall faces + optional glowing edge)
    function drawIsoPrism(ctx, u, v, du, dv, h, opts) {
        const z0 = (opts && opts.z) || 0;
        const topCol   = (opts && opts.top)   || COL.NAVY_MID;
        const leftCol  = (opts && opts.left)  || COL.NAVY;
        const rightCol = (opts && opts.right) || COL.TERRAIN_DK;
        const rimCol   = (opts && opts.rim)   || null;

        const bE = iso(u + du, v,      z0);
        const bS = iso(u + du, v + dv, z0);
        const bW = iso(u,      v + dv, z0);

        const tN = iso(u,      v,      z0 + h);
        const tE = iso(u + du, v,      z0 + h);
        const tS = iso(u + du, v + dv, z0 + h);
        const tW = iso(u,      v + dv, z0 + h);

        // Left face (SW facing)
        fillPixelPoly(ctx, [tW, tS, bS, bW], leftCol);
        // Right face (SE facing, deeper shadow)
        fillPixelPoly(ctx, [tS, tE, bE, bS], rightCol);
        // Roof face
        fillPixelPoly(ctx, [tN, tE, tS, tW], topCol);

        // Crisp 1px void silhouette edges for razor-sharp architectural clarity
        drawPixelLine(ctx, tW.x, tW.y, bW.x, bW.y, COL.VOID);
        drawPixelLine(ctx, tE.x, tE.y, bE.x, bE.y, COL.VOID);
        drawPixelLine(ctx, bW.x, bW.y, bS.x, bS.y, COL.VOID);
        drawPixelLine(ctx, bS.x, bS.y, bE.x, bE.y, COL.VOID);

        // Illuminated tactical roof bevel edge
        if (rimCol) {
            drawPixelLine(ctx, tN.x, tN.y, tE.x, tE.y, rimCol);
            drawPixelLine(ctx, tW.x, tW.y, tN.x, tN.y, rimCol);
            drawPixelLine(ctx, tW.x, tW.y, tS.x, tS.y, COL.BLUE);
            drawPixelLine(ctx, tS.x, tS.y, tE.x, tE.y, COL.NAVY_HI);
        }
        return { tN, tE, tS, tW, bS };
    }

    // Seamless rising pixel exhaust smoke (refineries & stationed battle mechs)
    function drawPixelSmoke(ctx, baseX, baseY, riseH, count, cycles, phaseOffset, frame, scale) {
        const loopT = frame / LOOP_FRAMES;
        const sc = scale || 1;
        for (let i = 0; i < count; i++) {
            const p = (loopT * cycles + phaseOffset + i / count) % 1;
            const sy = Math.round(baseY - p * riseH);
            const sx = Math.round(baseX - p * 8 + Math.sin((p * 2 + phaseOffset) * Math.PI * 2) * 1.5);
            const rx = Math.max(1, Math.floor((1.8 + p * 3.2) * sc));
            const ry = Math.max(1, Math.floor((1.4 + p * 2.1) * sc));
            drawPixelEllipse(ctx, sx, sy, rx, ry, p < 0.48 ? COL.SMOKE_MID : COL.SMOKE_DARK, p > 0.62);
            if (p < 0.55 && rx >= 2) {
                px(ctx, sx - 1, sy - ry + 1, Math.max(2, rx), 1, '#2f4980');
            }
        }
    }

    // Glowing isometric transport network with animated cyan light pulses & miniature armored convoys
    function drawTransportNetwork(ctx, frame, reducedMotion) {
        const loopT = frame / LOOP_FRAMES;

        TRANSIT_ROUTES.forEach((r) => {
            const pA = iso(r.a[0], r.a[1], 0);
            const pB = iso(r.b[0], r.b[1], 0);

            if (r.kind === 'highway') {
                // Dark roadbed + electric-blue guide rails
                drawPixelLine(ctx, pA.x, pA.y - 1, pB.x, pB.y - 1, COL.BLUE);
                drawPixelLine(ctx, pA.x, pA.y,     pB.x, pB.y,     COL.VOID_NAVY);
                drawPixelLine(ctx, pA.x, pA.y + 1, pB.x, pB.y + 1, COL.BLUE);
                // Dithered center cyan lane dashes
                drawPixelLine(ctx, pA.x, pA.y, pB.x, pB.y, COL.CYAN, 4);
            } else if (r.kind === 'rail') {
                drawPixelLine(ctx, pA.x, pA.y - 1, pB.x, pB.y - 1, COL.NAVY_HI);
                drawPixelLine(ctx, pA.x, pA.y,     pB.x, pB.y,     COL.CYAN, 2);
                drawPixelLine(ctx, pA.x, pA.y + 1, pB.x, pB.y + 1, COL.BLUE);
            } else {
                // Luminous neon-cyan data conduit line
                drawPixelLine(ctx, pA.x, pA.y, pB.x, pB.y, COL.BLUE);
                drawPixelLine(ctx, pA.x, pA.y, pB.x, pB.y, COL.CYAN, 3);
            }

            if (reducedMotion) return;

            // Animated tiny cyan light-pulses racing along conduits & rails
            const pulseCount = r.kind === 'conduit' ? 3 : 2;
            for (let k = 0; k < pulseCount; k++) {
                const t = (loopT * (r.cycles * 2) + r.phase + k / pulseCount) % 1;
                const pu = r.a[0] + (r.b[0] - r.a[0]) * t;
                const pv = r.a[1] + (r.b[1] - r.a[1]) * t;
                const pt = iso(pu, pv, 0);
                px(ctx, pt.x, pt.y, 1, 1, COL.CYAN_WHITE);
                px(ctx, pt.x - 1, pt.y, 1, 1, COL.CYAN);
            }

            // Miniature armored supply convoys traveling smoothly along main highways/rails
            if (r.convoy) {
                for (let c = 0; c < 3; c++) {
                    const t = (loopT * r.cycles + r.phase - c * 0.085 + 1) % 1;
                    const cu = r.a[0] + (r.b[0] - r.a[0]) * t;
                    const cv = r.a[1] + (r.b[1] - r.a[1]) * t;
                    const pt = iso(cu, cv, 1);
                    // Crisp 4x2 armored transport with shadow, bright cyan headlight & ember taillight
                    px(ctx, pt.x - 2, pt.y + 1, 4, 1, COL.VOID);
                    px(ctx, pt.x - 2, pt.y - 1, 4, 2, COL.NAVY_HI);
                    px(ctx, pt.x + 1, pt.y - 1, 1, 1, c === 0 ? COL.CYAN_WHITE : COL.CYAN_BRIGHT);
                    px(ctx, pt.x - 2, pt.y,     1, 1, COL.EMBER_HI);
                }
            }
        });
    }

    // Ground pass: expanding concentric cyan isometric scan diamond (every 48 frames)
    function drawIsometricRadarGround(ctx, frame, reducedMotion) {
        if (reducedMotion) return;
        const ringT = (frame % 48) / 48;
        const r = 1.6 + ringT * (MAP_R - 1.7);
        const col = ringT < 0.55 ? 'rgba(54, 173, 217, 0.52)' : 'rgba(38, 71, 170, 0.34)';
        strokeIsoRect(ctx, -r, -r, r * 2, r * 2, 0, col, ringT > 0.65 ? 2 : 1);
    }

    // Skyline overlay pass: sweeping translucent cyan radar wedge scanning smoothly across the metropolis
    function drawIsometricRadarSweepOverlay(ctx, frame) {
        const tau = (frame / LOOP_FRAMES) * Math.PI * 2;
        const center = iso(0, 0, 12);

        const sweepWidth = 0.52;
        const steps = 6;
        const pts = [center];
        for (let i = 0; i <= steps; i++) {
            const a = tau - sweepWidth * (i / steps);
            const u = Math.cos(a) * (MAP_R + 0.35);
            const v = Math.sin(a) * (MAP_R + 0.35);
            pts.push(iso(u, v, 0));
        }
        fillPixelPoly(ctx, pts, 'rgba(54, 173, 217, 0.16)', 'checker');

        // Crisp leading translucent cyan sweep vector + outer contact glint
        const tip = iso(Math.cos(tau) * (MAP_R + 0.25), Math.sin(tau) * (MAP_R + 0.25), 0);
        drawPixelLine(ctx, center.x, center.y, tip.x, tip.y, 'rgba(124, 224, 255, 0.58)');
        px(ctx, tip.x - 1, tip.y - 1, 2, 2, 'rgba(214, 247, 255, 0.72)');
    }

    // Massive Central Pulsing Energy Hub & Reactor Core (Cyan #36ADD9 + Molten Ember #BB6C62)
    function drawCentralEnergyHub(ctx, frame, reducedMotion) {
        const pulseIdx = PULSE_WAVE[Math.floor(frame / 3) % 8];
        const cyanGlow  = CYAN_RAMP[pulseIdx];
        const emberGlow = EMBER_RAMP[pulseIdx];

        // Wide dithered cyan + warm ember ambient radiation spilling onto surrounding central plaza tiles
        fillIsoRect(ctx, -2.5, -2.5, 5.0, 5.0, 0, 'rgba(54, 173, 217, 0.16)', 'sparse');
        fillIsoRect(ctx, -1.9, -1.9, 3.8, 3.8, 0, 'rgba(54, 173, 217, 0.22)', 'checker');
        strokeIsoRect(ctx, -1.9, -1.9, 3.8, 3.8, 0, COL.CYAN);

        // Stepped armored foundation citadel
        drawIsoPrism(ctx, -1.55, -1.55, 3.1, 3.1, 5, {
            top: COL.NAVY,
            left: COL.TERRAIN,
            right: COL.VOID_NAVY,
            rim: COL.CYAN
        });

        // Inner reactor collar ring
        drawIsoPrism(ctx, -1.05, -1.05, 2.1, 2.1, 4, {
            z: 5,
            top: COL.TERRAIN_DK,
            left: COL.NAVY,
            right: COL.TERRAIN_DK,
            rim: cyanGlow
        });

        // Rear armored cooling pylons (placed wide so the glowing central core rises unobstructed!)
        drawIsoPrism(ctx, -1.50, -1.50, 0.48, 0.48, 12, { z: 4, top: COL.NAVY_HI, left: COL.NAVY, right: COL.TERRAIN_DK, rim: COL.CYAN });
        drawIsoPrism(ctx,  1.02, -1.50, 0.48, 0.48, 12, { z: 4, top: COL.NAVY_HI, left: COL.NAVY, right: COL.TERRAIN_DK, rim: COL.CYAN });

        // Recessed Molten Ember & Cyan Energy Core at center of hub
        const coreCenter = iso(0, 0, 10);
        // Radiating dithered cyan plasma outer halo + molten ember inner glow
        drawPixelEllipse(ctx, coreCenter.x, coreCenter.y - 4, 14 + (pulseIdx >= 3 ? 2 : 0), 8 + (pulseIdx >= 3 ? 1 : 0), 'rgba(54, 173, 217, 0.28)', true);
        drawPixelEllipse(ctx, coreCenter.x, coreCenter.y - 2, 9 + (pulseIdx >= 3 ? 1 : 0),  5, 'rgba(187, 108, 98, 0.42)', true);
        // Glowing central reactor pit & towering energy column
        fillIsoRect(ctx, -0.65, -0.65, 1.30, 1.30, 9, cyanGlow);
        fillIsoRect(ctx, -0.44, -0.44, 0.88, 0.88, 10, emberGlow);
        px(ctx, coreCenter.x - 4, coreCenter.y - 14, 9, 14, COL.BLUE);
        px(ctx, coreCenter.x - 3, coreCenter.y - 16, 7, 15, cyanGlow);
        px(ctx, coreCenter.x - 2, coreCenter.y - 13, 5, 11, emberGlow);
        px(ctx, coreCenter.x - 1, coreCenter.y - 11, 3, 7,  pulseIdx >= 3 ? COL.EMBER_CORE : COL.EMBER_HI);
        px(ctx, coreCenter.x,     coreCenter.y - 15, 1, 4,  COL.CYAN_WHITE);
        // Luminous cyan containment halo rings orbiting the reactor column
        px(ctx, coreCenter.x - 5, coreCenter.y - 7,  11, 1, COL.CYAN_BRIGHT);
        px(ctx, coreCenter.x - 4, coreCenter.y - 12, 9,  1, COL.CYAN_BRIGHT);
        px(ctx, coreCenter.x - 2, coreCenter.y - 17, 5,  1, COL.CYAN_WHITE);

        // Front armored cooling pylons (flanking foreground)
        drawIsoPrism(ctx, -1.50, 1.02, 0.48, 0.48, 11, { z: 4, top: COL.NAVY_HI, left: COL.NAVY, right: COL.TERRAIN_DK, rim: COL.CYAN });
        drawIsoPrism(ctx,  1.02, 1.02, 0.48, 0.48, 11, { z: 4, top: COL.NAVY_HI, left: COL.NAVY, right: COL.TERRAIN_DK, rim: COL.CYAN });

        // Tiny rising cyan & ember energy motes above the central reactor spire
        if (!reducedMotion) {
            const loopT = frame / LOOP_FRAMES;
            for (let i = 0; i < 8; i++) {
                const p = (loopT * 3 + i / 8) % 1;
                const mx = Math.round(coreCenter.x + Math.sin((p * 2 + i * 0.7) * Math.PI * 2) * 5);
                const my = Math.round(coreCenter.y - 16 - p * 20);
                px(ctx, mx, my, 1, 1, i % 2 === 0 ? COL.CYAN_WHITE : COL.EMBER_CORE);
            }
        }
    }

    // Draw individual matte cyberpunk industrial structures (refinery, hangar, baypad, bunker, monolith)
    function drawStructure(ctx, s, frame, reducedMotion) {
        const pulse = (frame % 12 < 6);
        const rim = s.accent === 'cyan' ? COL.CYAN : (s.accent === 'ember' ? COL.EMBER : COL.BLUE_BRIGHT);

        if (s.kind === 'baypad') {
            // Flat illuminated Mech Bay launch deck
            fillIsoRect(ctx, s.u, s.v, s.du, s.dv, 1, COL.TERRAIN);
            strokeIsoRect(ctx, s.u, s.v, s.du, s.dv, 1, rim);
            strokeIsoRect(ctx, s.u + 0.25, s.v + 0.25, s.du - 0.5, s.dv - 0.5, 1, COL.BLUE, 2);
            const c = iso(s.u + s.du * 0.5, s.v + s.dv * 0.5, 1);
            px(ctx, c.x - 1, c.y, 3, 1, rim);
            px(ctx, c.x, c.y - 1, 1, 3, rim);
            return;
        }

        const corners = drawIsoPrism(ctx, s.u, s.v, s.du, s.dv, s.h, {
            top: s.kind === 'bunker' ? COL.NAVY : COL.NAVY_MID,
            left: COL.NAVY,
            right: COL.TERRAIN_DK,
            rim
        });

        if (s.kind === 'refinery') {
            // Smokestack chimney + molten ember furnace vents + rising exhaust smoke
            const stackU = s.u + 0.25;
            const stackV = s.v + 0.25;
            const stack = drawIsoPrism(ctx, stackU, stackV, 0.45, 0.45, 7, {
                z: s.h,
                top: COL.EMBER_DARK,
                left: COL.NAVY_MID,
                right: COL.TERRAIN_DK,
                rim: COL.EMBER
            });
            // Glowing ember vents on refinery side
            px(ctx, corners.tS.x - 4, corners.tS.y + 4, 2, 1, pulse ? COL.EMBER_HI : COL.EMBER);
            px(ctx, corners.tS.x - 4, corners.tS.y + 7, 2, 1, COL.EMBER);
            // Tiny ember glow at chimney lip
            px(ctx, stack.tN.x, stack.tN.y + 1, 2, 1, pulse ? COL.EMBER_CORE : COL.EMBER);
            if (s.smoke) {
                drawPixelSmoke(ctx, stack.tN.x + 1, stack.tN.y - 1, 22, 6, 2, s.phase || 0, frame, 0.85);
            }
        } else if (s.kind === 'monolith') {
            // Luminous vertical cyan data-conduit strip on monolith facade
            const mx = corners.tS.x - 2;
            px(ctx, mx, corners.tS.y + 2, 1, s.h - 4, COL.BLUE);
            px(ctx, mx, corners.tS.y + 3 + (frame % 6), 1, 2, COL.CYAN_BRIGHT);
            px(ctx, corners.tS.x + 2, corners.tS.y + 3, 1, s.h - 6, COL.CYAN);
        } else if (s.kind === 'hangar') {
            // Armored hangar bay doorway glow
            px(ctx, corners.tS.x - 5, corners.bS.y - 5, 4, 4, COL.VOID);
            px(ctx, corners.tS.x - 4, corners.bS.y - 4, 3, 3, COL.CYAN);
            px(ctx, corners.tS.x - 3, corners.bS.y - 3, 1, 2, COL.CYAN_WHITE);
        } else if (s.kind === 'bunker') {
            // Fortified armored embrasure slit
            px(ctx, corners.tS.x - 5, corners.tS.y + 3, 4, 1, COL.VOID);
            px(ctx, corners.tS.x - 4, corners.tS.y + 3, 2, 1, pulse ? COL.EMBER_HI : COL.EMBER_DARK);
        } else {
            // Matte industrial structure subtle cyan/ember window pixels
            px(ctx, corners.tS.x - 3, corners.tS.y + 3, 1, 1, rim);
            px(ctx, corners.tS.x + 2, corners.tS.y + 4, 1, 1, COL.BLUE_BRIGHT);
        }
    }

    // Stationed miniature detailed 32-bit battle mech (subtle idle settle, pulsing ember core, exhaust smoke)
    function drawMiniatureMech(ctx, m, frame, reducedMotion) {
        const base = iso(m.u, m.v, 1);
        const f = wrap(frame + m.phase, LOOP_FRAMES);
        // Subtle 48-frame mechanical idle settle (feet stay 100% locked!)
        const idleDrop = (!reducedMotion && (f % 48) >= 16 && (f % 48) < 38) ? 1 : 0;
        const pulseIdx = PULSE_WAVE[Math.floor(f / 3) % 8];
        const coreCol = EMBER_RAMP[pulseIdx];
        const dir = m.facingRight ? 1 : -1;
        const mx = base.x;
        const my = base.y;
        const ty = my + idleDrop;

        // Checkpoint tactical pad glow ring under mech
        strokeIsoRect(ctx, m.u - 0.55, m.v - 0.55, 1.1, 1.1, 0, COL.CYAN, 2);
        // Ground contact shadow
        drawPixelEllipse(ctx, mx, my + 1, 5, 2, 'rgba(0, 1, 2, 0.82)');

        // Rising thin pixel exhaust smoke from mech back vent
        drawPixelSmoke(ctx, mx - dir * 4, ty - 12, 16, 4, 3, m.phase / 96, frame, 0.55);

        // Planted armored mech legs (zero sway/drift)
        px(ctx, mx - 4, my - 6, 3, 6, COL.VOID);
        px(ctx, mx + 1, my - 6, 3, 6, COL.VOID);
        px(ctx, mx - 3, my - 5, 2, 4, COL.NAVY_MID);
        px(ctx, mx + 1, my - 5, 2, 4, COL.NAVY_HI);
        // Heavy feet
        px(ctx, mx - 5, my - 1, 4, 2, COL.BLUE);
        px(ctx, mx + 1, my - 1, 4, 2, COL.BLUE);

        // Heavy armored torso & shoulder pods (subtle 1px idle settle)
        px(ctx, mx - 5, ty - 13, 10, 8, COL.VOID);
        px(ctx, mx - 4, ty - 12, 8,  6, COL.NAVY_MID);
        px(ctx, mx - 4, ty - 12, 8,  2, COL.BLUE);       // Matte blue top armor bevel
        // Shoulder missile pod
        px(ctx, mx - dir * 5 - 1, ty - 15, 4, 4, COL.VOID);
        px(ctx, mx - dir * 5,     ty - 14, 2, 2, COL.EMBER);
        // Forward weapon cannon
        px(ctx, mx + dir * 4, ty - 10, 3, 2, COL.NAVY_HI);

        // Armored sensor head + glowing cyan optic pixel
        px(ctx, mx - 2, ty - 16, 5, 4, COL.VOID);
        px(ctx, mx - 1, ty - 15, 3, 2, COL.BLUE_BRIGHT);
        px(ctx, mx + (dir > 0 ? 1 : -1), ty - 14, 1, 1, COL.CYAN_BRIGHT);

        // Pulsing molten ember chest reactor core (#BB6C62 -> #f8cbb4)
        px(ctx, mx - 1, ty - 10, 3, 3, COL.VOID);
        px(ctx, mx - 1, ty - 10, 3, 2, coreCol);
        px(ctx, mx,     ty - 10, 1, 1, pulseIdx >= 3 ? COL.EMBER_CORE : COL.EMBER_HI);
    }

    // Perimeter defense turret with blinking beacon & expanding isometric radar ping
    function drawPerimeterTurret(ctx, t, frame, reducedMotion) {
        const age = wrap(frame + t.offset, 24);
        const pos = iso(t.u, t.v, 0);

        // Expanding tiny cyan radar ping diamond when turret pings
        if (!reducedMotion && age < 10) {
            const rad = 0.35 + (age / 10) * 1.15;
            const col = age < 5 ? COL.CYAN : COL.BLUE;
            strokeIsoRect(ctx, t.u - rad, t.v - rad, rad * 2, rad * 2, 0, col, age > 5 ? 2 : 1);
        }

        // Compact armored perimeter turret block
        drawIsoPrism(ctx, t.u - 0.35, t.v - 0.35, 0.7, 0.7, 4, {
            top: COL.NAVY_HI,
            left: COL.NAVY,
            right: COL.TERRAIN_DK,
            rim: COL.BLUE_BRIGHT
        });

        // Blinking tactical ping beacon atop turret
        const blinkOn = age < 4;
        px(ctx, pos.x, pos.y - 6, 1, 2, COL.NAVY_HI);
        if (blinkOn) {
            px(ctx, pos.x - 1, pos.y - 7, 3, 1, 'rgba(54, 173, 217, 0.48)');
            px(ctx, pos.x,     pos.y - 7, 1, 1, COL.CYAN_WHITE);
        } else {
            px(ctx, pos.x, pos.y - 7, 1, 1, COL.EMBER);
        }
    }

    // Deep atmospheric pixel vignette ensuring clean dark #000102 void around upper & outer edges
    function drawAtmosphericVignette(ctx) {
        // Upper void band (guarantees generous dark negative space for portfolio typography)
        px(ctx, 0, 0,  WIDTH, 20, COL.VOID);
        px(ctx, 0, 20, WIDTH, 10, 'rgba(0, 1, 2, 0.82)');
        px(ctx, 0, 30, WIDTH, 10, 'rgba(0, 1, 2, 0.56)');
        px(ctx, 0, 40, WIDTH, 10, 'rgba(0, 1, 2, 0.30)');

        // Outer left & right void vignette
        px(ctx, 0,          0, 14, HEIGHT, COL.VOID);
        px(ctx, 14,         0, 14, HEIGHT, 'rgba(0, 1, 2, 0.68)');
        px(ctx, 28,         0, 14, HEIGHT, 'rgba(0, 1, 2, 0.34)');
        px(ctx, WIDTH - 14, 0, 14, HEIGHT, COL.VOID);
        px(ctx, WIDTH - 28, 0, 14, HEIGHT, 'rgba(0, 1, 2, 0.68)');
        px(ctx, WIDTH - 42, 0, 14, HEIGHT, 'rgba(0, 1, 2, 0.34)');

        // Subtle bottom corner anchoring vignette
        px(ctx, 0, HEIGHT - 6, WIDTH, 6, 'rgba(0, 1, 2, 0.72)');
    }

    function renderFrame(ctx, frameIndex, opts) {
        const frame = wrap(Math.floor(frameIndex || 0), LOOP_FRAMES);
        const reducedMotion = Boolean(opts && opts.reducedMotion);
        const isMobile = Boolean(opts && opts.isMobile);
        const effectiveFrame = reducedMotion ? 0 : frame;

        ctx.imageSmoothingEnabled = false;

        // 1. Deep Void-Black (#000102) Backdrop & Subtle Dithered Midnight-Navy Horizon Aura
        px(ctx, 0, 0, WIDTH, HEIGHT, COL.VOID);
        drawPixelEllipse(ctx, ORIGIN_X, ORIGIN_Y + 4, 138, 66, 'rgba(16, 33, 86, 0.22)', true);
        drawPixelEllipse(ctx, ORIGIN_X, ORIGIN_Y + 2, 104, 50, 'rgba(38, 71, 170, 0.14)', true);

        // 2. Isometric City Base Slab (Obsidian #000102 -> Midnight Navy #102156)
        // Outer recessed cliff rim for crisp 3D tactical table slab silhouette
        drawIsoPrism(ctx, -MAP_R, -MAP_R, MAP_R * 2, MAP_R * 2, 4, {
            z: -4,
            top: COL.TERRAIN_DK,
            left: COL.NAVY,
            right: COL.VOID_NAVY,
            rim: null
        });

        // Subtle tactical sector tinting on the 4 quadrant surfaces
        fillIsoRect(ctx, -6.6, -6.6, 5.8, 5.8, 0, COL.TERRAIN, 'checker'); // NW Refinery district
        fillIsoRect(ctx,  0.8, -6.6, 5.8, 5.8, 0, COL.TERRAIN, 'checker'); // NE Mech Bay district
        fillIsoRect(ctx, -6.6,  0.8, 5.8, 5.8, 0, COL.TERRAIN, 'checker'); // SW Bunker district
        fillIsoRect(ctx,  0.8,  0.8, 5.8, 5.8, 0, COL.TERRAIN, 'checker'); // SE Logistics/Data district

        // Subtle electric-blue (#2647AA) coordinate sub-grid lines across metropolis floor
        for (let g = -6; g <= 6; g += 2) {
            const a1 = iso(g, -MAP_R, 0), b1 = iso(g, MAP_R, 0);
            const a2 = iso(-MAP_R, g, 0), b2 = iso(MAP_R, g, 0);
            drawPixelLine(ctx, a1.x, a1.y, b1.x, b1.y, 'rgba(38, 71, 170, 0.34)', 2);
            drawPixelLine(ctx, a2.x, a2.y, b2.x, b2.y, 'rgba(38, 71, 170, 0.34)', 2);
        }

        // 3. Glowing Tactical District Boundary Lines (Electric Blue #2647AA + Neon Cyan #36ADD9)
        // Outer perimeter luminous cyan border + electric-blue outer halo
        strokeIsoRect(ctx, -MAP_R - 0.12, -MAP_R - 0.12, (MAP_R + 0.12) * 2, (MAP_R + 0.12) * 2, 0, COL.BLUE);
        strokeIsoRect(ctx, -MAP_R, -MAP_R, MAP_R * 2, MAP_R * 2, 0, COL.CYAN);

        // Four inner tactical district outlines
        strokeIsoRect(ctx, -6.6, -6.6, 5.8, 5.8, 0, COL.BLUE);
        strokeIsoRect(ctx,  0.8, -6.6, 5.8, 5.8, 0, COL.CYAN);
        strokeIsoRect(ctx, -6.6,  0.8, 5.8, 5.8, 0, COL.BLUE);
        strokeIsoRect(ctx,  0.8,  0.8, 5.8, 5.8, 0, COL.CYAN);

        // 4. Animated Interconnected Transport Highways, Rail Lines, Data Conduits & Convoys
        drawTransportNetwork(ctx, effectiveFrame, reducedMotion);

        // 5. Ground Radar Pulse Ring (under 3D structures)
        drawIsometricRadarGround(ctx, effectiveFrame, reducedMotion);

        // 6. Strict Back-to-Front Painter's Sort of All 3D City Entities
        const entities = [];
        STRUCTURES.forEach((s) => {
            entities.push({
                depth: (s.u + s.du * 0.5) + (s.v + s.dv * 0.5),
                draw: () => drawStructure(ctx, s, effectiveFrame, reducedMotion)
            });
        });
        entities.push({
            depth: 0,
            draw: () => drawCentralEnergyHub(ctx, effectiveFrame, reducedMotion)
        });
        MECHS.forEach((m) => {
            entities.push({
                depth: m.u + m.v + 0.2,
                draw: () => drawMiniatureMech(ctx, m, effectiveFrame, reducedMotion)
            });
        });
        TURRETS.forEach((t) => {
            entities.push({
                depth: t.u + t.v + 0.1,
                draw: () => drawPerimeterTurret(ctx, t, effectiveFrame, reducedMotion)
            });
        });

        entities.sort((a, b) => a.depth - b.depth);
        for (let i = 0; i < entities.length; i++) {
            entities[i].draw();
        }

        // 7. Holographic Sweeping Translucent Cyan Radar Overlay across Skyline
        drawIsometricRadarSweepOverlay(ctx, effectiveFrame);

        // 8. Faint Diagonal Pixel Rain Drifting Softly Across the Dark Skyline
        if (!reducedMotion) {
            const count = isMobile ? 22 : RAIN.length;
            for (let i = 0; i < count; i++) {
                const d = RAIN[i];
                const rx = Math.floor(wrap(d.x0 - (effectiveFrame * WIDTH) / LOOP_FRAMES, WIDTH));
                const ry = Math.floor(wrap(d.y0 + (effectiveFrame * HEIGHT * 3) / LOOP_FRAMES, HEIGHT));
                ctx.fillStyle = d.bright ? 'rgba(54, 173, 217, 0.30)' : 'rgba(38, 71, 170, 0.24)';
                for (let s = 0; s < d.len; s++) {
                    ctx.fillRect(rx - Math.floor(s / 2), ry + s, 1, 1);
                }
            }
        }

        // 9. Deep Atmospheric Void Vignette (generous dark negative space around top & outer edges)
        drawAtmosphericVignette(ctx);
    }

    return {
        WIDTH,
        HEIGHT,
        FPS,
        LOOP_FRAMES,
        renderFrame
    };
}));
