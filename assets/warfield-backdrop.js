/* ============================================================================
   WARFIELD 16:9 PIXEL-ART BACKDROP ENGINE (320x180 • Locked 12 FPS • 96-Frame Seamless Loop)
   Strict pixel grid alignment • Zero camera shake • Zero anti-aliasing blur
   Balanced dark upper-center negative space for high-contrast web text overlay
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
    const LOOP_FRAMES = 96; // 8.0 seconds exact seamless cycle at 12 FPS

    // Deterministic seeded drops (exact periodic wrap across 96 frames -> zero seam!)
    const RAIN = Array.from({ length: 78 }, (_, i) => ({
        x0: (i * 41 + 13) % WIDTH,
        y0: (i * 29 + 7) % HEIGHT,
        len: 4 + (i % 3),
        bright: i % 4 === 0
    }));

    const CRATERS = [
        { cx: 102, cy: 162, w: 30, phase: 0.0 },
        { cx: 164, cy: 168, w: 34, phase: 0.33 },
        { cx: 224, cy: 160, w: 28, phase: 0.67 }
    ];

    const BEACONS = [22, 82, 134, 186, 238, 296];

    function wrap(v, max) {
        return ((v % max) + max) % max;
    }

    function px(ctx, x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
    }

    // Strict pixel-grid searchlight cone (horizontal scanline slices -> zero blurry edges)
    function drawPixelSearchlight(ctx, ox, oy, topCenterX, topHalfW, color) {
        for (let y = 0; y < oy; y += 2) {
            const t = 1 - y / oy; // 0 at origin, 1 at sky top
            const cx = ox + (topCenterX - ox) * t;
            const hw = Math.max(1, Math.floor(1 + topHalfW * t));
            px(ctx, Math.floor(cx - hw), y, hw * 2, 2, color);
        }
    }

    // Seamless rising pixel smoke column (repeats cleanly every 96 frames)
    function drawSmokeStream(ctx, baseX, baseY, riseH, count, phaseOffset, frame, darkTone, midTone) {
        const loopT = frame / LOOP_FRAMES;
        for (let i = 0; i < count; i++) {
            const p = (loopT * 2 + phaseOffset + i / count) % 1;
            const sy = Math.floor(baseY - p * riseH);
            const drift = Math.floor(p * 14 + Math.sin((p + phaseOffset) * Math.PI * 2) * 2);
            const sx = Math.floor(baseX + drift);
            const sw = 3 + Math.floor(p * 7);
            const sh = 2 + Math.floor(p * 4);
            px(ctx, sx, sy, sw, sh, p < 0.45 ? midTone : darkTone);
            if (p < 0.3) px(ctx, sx + 1, sy + 1, Math.max(1, sw - 2), 1, '#4b5563');
        }
    }

    // Distant burning refinery complex with towers, storage domes & flare stacks
    function drawRefinery(ctx, x0, flip, frame) {
        const flicker = (frame % 4 < 2);
        const dir = flip ? -1 : 1;
        const bx = (ox, w) => (flip ? x0 - ox - w : x0 + ox);

        // Main silhouette towers & cracking stacks
        px(ctx, bx(2, 16), 76, 16, 40, '#141920');
        px(ctx, bx(6, 6), 62, 6, 14, '#1a2028');
        px(ctx, bx(20, 24), 84, 24, 32, '#11161c');
        px(ctx, bx(24, 16), 78, 16, 6, '#1a2028');
        px(ctx, bx(46, 10), 68, 10, 48, '#171d25');
        px(ctx, bx(58, 22), 90, 22, 26, '#13181f');
        // Industrial pipe bridge
        px(ctx, bx(16, 44), 92, 44, 3, '#222a33');
        // Faint burning refinery furnace windows
        px(ctx, bx(24, 4), 98, 4, 2, flicker ? '#ea580c' : '#9a3412');
        px(ctx, bx(32, 4), 98, 4, 2, '#9a3412');
        px(ctx, bx(64, 5), 102, 5, 2, flicker ? '#f59e0b' : '#c2410c');

        // Flare stack flame + thick rising pixel smoke
        const flareX = bx(49, 4);
        px(ctx, flareX, 65, 4, 3, '#c2410c');
        px(ctx, flareX + 1, 63 - (flicker ? 1 : 0), 2, 3, flicker ? '#fde047' : '#f97316');
        drawSmokeStream(ctx, flareX + (dir > 0 ? 0 : -2), 62, 54, 7, flip ? 0.45 : 0.1, frame, '#171d24', '#26303a');
        drawSmokeStream(ctx, bx(7, 4), 60, 46, 6, flip ? 0.2 : 0.65, frame, '#141a21', '#222b35');
    }

    // Automated concrete bunker + turret firing occasional orange muzzle-flash bursts
    function drawBunker(ctx, x, y, facingRight, firing, frame) {
        // Reinforced pillbox silhouette (1px dark outline)
        px(ctx, x - 1, y + 3, 34, 15, '#0b0e12');
        px(ctx, x + 2, y, 28, 4, '#0b0e12');
        px(ctx, x + 3, y + 1, 26, 3, '#444e57');
        px(ctx, x, y + 4, 32, 13, '#2d343c');
        px(ctx, x + 1, y + 4, 30, 3, '#3f4852');
        // Vision slit & armored gun embrasure
        px(ctx, x + 6, y + 8, 20, 3, '#0b0e12');
        px(ctx, x + 9, y + 9, 3, 1, (frame % 12 < 6) ? '#ef4444' : '#7f1d1d');
        px(ctx, x + 20, y + 9, 3, 1, '#9a3412');

        // Automated twin-barrel roof turret
        const tx = x + 10;
        px(ctx, tx, y - 5, 12, 6, '#1f262d');
        px(ctx, tx + 1, y - 4, 10, 2, '#4f5a65');
        const barrelX = facingRight ? tx + 11 : tx - 9;
        px(ctx, barrelX, y - 4, 9, 2, '#3c464f');
        px(ctx, barrelX, y - 1, 8, 1, '#262d34');

        // Distant orange muzzle flash burst + tracer streak
        if (firing) {
            const mx = facingRight ? barrelX + 9 : barrelX - 7;
            px(ctx, mx, y - 6, 7, 5, '#c2410c');
            px(ctx, mx + (facingRight ? 1 : 2), y - 5, 4, 3, '#f97316');
            px(ctx, mx + (facingRight ? 1 : 3), y - 4, 2, 1, '#fef08a');
            // Distant pixel tracer round
            const trX = facingRight ? mx + 12 + (frame % 2) * 14 : mx - 22 - (frame % 2) * 14;
            px(ctx, trX, y - 4, 8, 1, '#fbbf24');
            px(ctx, trX + (facingRight ? 6 : 0), y - 4, 2, 1, '#ffffff');
        }
    }

    // Bubbling molten battlefield crater with flickering slag & rising pixel embers
    function drawMoltenCrater(ctx, c, frame) {
        const { cx, cy, w, phase } = c;
        const hw = Math.floor(w / 2);
        const pulse = Math.floor((frame + phase * 24) / 3) % 4;

        // Charred jagged crater rim
        px(ctx, cx - hw - 2, cy - 1, w + 4, 9, '#0b0e11');
        px(ctx, cx - hw, cy - 2, w, 3, '#2d2623');
        px(ctx, cx - hw + 2, cy + 6, w - 4, 2, '#3a2b25');

        // Molten slag core layers
        px(ctx, cx - hw + 2, cy, w - 4, 6, '#7c2d12');
        px(ctx, cx - hw + 4, cy + 1, w - 8, 4, '#c2410c');
        px(ctx, cx - hw + 7, cy + 2, w - 14, 2, pulse % 2 === 0 ? '#f97316' : '#ea580c');

        // Bubbling bright lava spots
        const b1 = cx - 5 + (pulse * 3);
        const b2 = cx + 4 - (pulse * 2);
        px(ctx, b1, cy + 1, 3, 2, '#fbbf24');
        px(ctx, b1 + 1, cy + 1, 1, 1, '#fef08a');
        px(ctx, b2, cy + 3, 2, 1, '#fde047');

        // Seamless rising furnace embers
        const loopT = frame / LOOP_FRAMES;
        for (let i = 0; i < 4; i++) {
            const p = (loopT * 3 + phase + i * 0.25) % 1;
            const ex = Math.floor(cx - 8 + ((i * 7) % 16) + Math.sin(p * Math.PI * 2) * 2);
            const ey = Math.floor(cy - 1 - p * 18);
            px(ctx, ex, ey, 1, 1, p < 0.45 ? '#fde047' : (p < 0.8 ? '#f97316' : '#9a3412'));
        }
    }

    // 32-bit Tactical Heavy Battle Mech with Shoulder Missile Pods, Pulsing Molten Reactor & Exhaust Smoke
    function drawHeavyMech(ctx, x, y, facingRight, frame, phaseShift, compact) {
        const f = (frame + phaseShift) % LOOP_FRAMES;
        // Subtle 1px idle breathing stance (feet stay 100% locked!)
        const bob = (Math.floor(f / 6) % 4 === 1 || Math.floor(f / 6) % 4 === 2) ? -1 : 0;
        const glowStep = Math.floor(f / 3) % 4;
        const coreColors = ['#c2410c', '#ea580c', '#fb923c', '#fde047'];
        const coreGlow = coreColors[glowStep];
        const coreRim = glowStep >= 2 ? '#ea580c' : '#7c2d12';

        const mx = Math.floor(x);
        const my = Math.floor(y);
        const ty = my + bob; // upper body Y with subtle idle breath
        const dir = facingRight ? 1 : -1;
        const ox = (localX, w) => (facingRight ? mx + localX : mx + (compact ? 44 : 52) - localX - w);

        // Ground contact shadow
        px(ctx, ox(4, 38), my + 56, 38, 4, '#080a0d');
        px(ctx, ox(8, 30), my + 55, 30, 6, 'rgba(8, 10, 13, 0.65)');

        // Exhaust smoke venting steadily from rear exhaust pipes
        const pipeX = ox(2, 4);
        drawSmokeStream(ctx, pipeX + (dir > 0 ? -2 : 0), ty + 10, 28, 5, phaseShift / 96, frame, '#1b2229', '#313a44');

        // Rear Twin Exhaust Pipes
        px(ctx, ox(1, 5), ty + 11, 5, 13, '#0a0d10');
        px(ctx, ox(2, 3), ty + 12, 3, 11, '#39424a');
        px(ctx, ox(3, 1), ty + 12, 1, 9, '#64727e');

        // Heavy Armored Legs (planted solidly, zero vertical bob)
        // Rear leg
        px(ctx, ox(9, 11), my + 34, 11, 22, '#0a0d10');
        px(ctx, ox(10, 9), my + 35, 9, 19, '#2b3136');
        px(ctx, ox(11, 4), my + 36, 4, 8, '#444c52');
        px(ctx, ox(8, 13), my + 52, 13, 5, '#0a0d10');
        px(ctx, ox(9, 11), my + 53, 11, 3, '#3c4349');

        // Front heavy armored leg + knee shield + rusted steel accents
        px(ctx, ox(24, 12), my + 34, 12, 23, '#0a0d10');
        px(ctx, ox(25, 10), my + 35, 10, 20, '#3a4249');
        px(ctx, ox(26, 7), my + 36, 7, 7, '#585c4f'); // Olive-steel thigh armor
        px(ctx, ox(26, 8), my + 43, 8, 4, '#6e4332'); // Weathered rust knee guard
        px(ctx, ox(27, 4), my + 44, 4, 1, '#e5a823'); // Caution stencil stripe
        px(ctx, ox(23, 15), my + 53, 15, 5, '#0a0d10');
        px(ctx, ox(24, 13), my + 54, 13, 3, '#4c565e');

        // Pelvis / Hydraulic Waist Block
        px(ctx, ox(13, 20), ty + 29, 20, 8, '#0a0d10');
        px(ctx, ox(14, 18), ty + 30, 18, 6, '#282e34');
        px(ctx, ox(18, 10), ty + 31, 10, 4, '#474c42');

        // Heavy Armored Torso Chassis
        px(ctx, ox(9, 28), ty + 12, 28, 19, '#0a0d10');
        px(ctx, ox(10, 26), ty + 13, 26, 17, '#3d454d');
        px(ctx, ox(11, 24), ty + 14, 24, 6, '#545b51');  // Olive-drab upper chest bevel
        px(ctx, ox(12, 18), ty + 14, 18, 2, '#6b7780');  // Steel top highlight
        px(ctx, ox(11, 24), ty + 24, 24, 5, '#5e3c2f');  // Rusted lower chest plate

        // Pulsing Molten Orange Chest Reactor Core
        px(ctx, ox(22, 10), ty + 18, 10, 8, '#0a0d10');
        px(ctx, ox(23, 8), ty + 19, 8, 6, coreRim);
        px(ctx, ox(24, 6), ty + 20, 6, 4, coreGlow);
        px(ctx, ox(25, 4), ty + 21, 4, 2, glowStep >= 2 ? '#fef08a' : '#fb923c');
        // Subtle warm orange bounce pixels on adjacent armor edge
        px(ctx, ox(21, 1), ty + 20, 1, 4, coreRim);
        px(ctx, ox(32, 1), ty + 20, 1, 4, coreRim);

        // Shoulder-Mounted Armored Missile Pods (Left & Right)
        // Rear Missile Pod (elevated behind torso)
        px(ctx, ox(6, 13), ty + 2, 13, 11, '#0a0d10');
        px(ctx, ox(7, 11), ty + 3, 11, 9, '#4c5448');
        px(ctx, ox(8, 9), ty + 4, 9, 7, '#1a1f24');
        // 6 missile warheads inside pod cells
        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 3; c++) {
                px(ctx, ox(9 + c * 3, 2), ty + 5 + r * 3, 2, 2, (r === 0 && c === 1) ? '#f97316' : '#c2410c');
            }
        }
        // Front Heavy Shoulder Pauldron + Secondary Pod Cap
        px(ctx, ox(11, 14), ty + 10, 14, 12, '#0a0d10');
        px(ctx, ox(12, 12), ty + 11, 12, 10, '#6e4332'); // Rusted furnace armor pauldron
        px(ctx, ox(13, 10), ty + 12, 10, 3, '#8c5840');
        px(ctx, ox(13, 4), ty + 18, 4, 2, '#e5a823');    // Yellow military stripe

        // Armored Head / Sensor Turret
        px(ctx, ox(19, 12), ty + 5, 12, 8, '#0a0d10');
        px(ctx, ox(20, 10), ty + 6, 10, 6, '#4d5863');
        px(ctx, ox(21, 8), ty + 6, 8, 2, '#6d7f8c');
        // Glowing orange optical visor slit
        px(ctx, ox(25, 5), ty + 9, 5, 2, '#0a0d10');
        px(ctx, ox(26, 3), ty + 9, 3, 2, glowStep % 2 === 0 ? '#fb923c' : '#f97316');
        // Radio whip antenna
        px(ctx, ox(21, 1), ty - 1, 1, 6, '#64727e');
        px(ctx, ox(21, 1), ty - 2, 1, 1, (frame % 16 < 4) ? '#ef4444' : '#7f1d1d');

        // Heavy Forearm & Autocannon Barrel
        px(ctx, ox(12, 9), ty + 22, 9, 14, '#0a0d10');
        px(ctx, ox(13, 7), ty + 23, 7, 12, '#3d454d');
        px(ctx, ox(14, 5), ty + 28, 5, 5, '#6e4332');
        // Forward weapon arm on far side
        px(ctx, ox(35, 11), ty + 19, 11, 6, '#0a0d10');
        px(ctx, ox(36, 9), ty + 20, 9, 4, '#444e57');
        px(ctx, ox(42, 6), ty + 21, 6, 2, '#22282e');
    }

    function renderFrame(ctx, frameIndex, opts) {
        const frame = wrap(Math.floor(frameIndex || 0), LOOP_FRAMES);
        const reducedMotion = Boolean(opts && opts.reducedMotion);
        const isMobile = Boolean(opts && opts.isMobile);
        const effectiveFrame = reducedMotion ? 0 : frame;
        const tau = (effectiveFrame / LOOP_FRAMES) * Math.PI * 2;

        ctx.imageSmoothingEnabled = false;

        // 1. Stormy Night Sky — Balanced Dark Upper-Center Negative Space for Text Overlay
        px(ctx, 0, 0, WIDTH, 36, '#090c10');
        px(ctx, 0, 36, WIDTH, 28, '#0e1319');
        px(ctx, 0, 64, WIDTH, 26, '#141b23');
        px(ctx, 0, 90, WIDTH, 26, '#1c242d');

        // Subtle pixel-dithered storm cloud horizon bands (stays dark & clean in upper-center)
        for (let x = 0; x < WIDTH; x += 4) {
            if ((x % 8) === 0) px(ctx, x, 35, 2, 2, '#0e1319');
            if ((x % 8) === 4) px(ctx, x, 63, 2, 2, '#141b23');
            if ((x % 8) === 0) px(ctx, x, 89, 2, 2, '#1c242d');
        }

        // Occasional Horizon Artillery Flashes (seamless periodic bursts)
        const leftArtillery = !reducedMotion && ((effectiveFrame >= 10 && effectiveFrame <= 14) || (effectiveFrame >= 72 && effectiveFrame <= 75));
        const rightArtillery = !reducedMotion && (effectiveFrame >= 42 && effectiveFrame <= 46);
        if (leftArtillery) {
            const bright = effectiveFrame === 11 || effectiveFrame === 73;
            px(ctx, 18, 66, 78, 48, bright ? 'rgba(234, 88, 12, 0.28)' : 'rgba(154, 52, 18, 0.18)');
            px(ctx, 34, 86, 42, 24, bright ? 'rgba(251, 191, 36, 0.3)' : 'rgba(234, 88, 12, 0.22)');
        }
        if (rightArtillery) {
            const bright = effectiveFrame === 43;
            px(ctx, 224, 66, 78, 48, bright ? 'rgba(234, 88, 12, 0.28)' : 'rgba(154, 52, 18, 0.18)');
            px(ctx, 242, 86, 42, 24, bright ? 'rgba(251, 191, 36, 0.3)' : 'rgba(234, 88, 12, 0.22)');
        }

        // 2. Sweeping Pixel Searchlights (slow seamless cosine pan across stormy sky)
        const leftTargetX = Math.floor(62 + Math.sin(tau) * 52);
        const rightTargetX = Math.floor(258 + Math.cos(tau) * 52);
        drawPixelSearchlight(ctx, 74, 114, leftTargetX, 16, 'rgba(158, 197, 219, 0.08)');
        drawPixelSearchlight(ctx, 246, 114, rightTargetX, 14, 'rgba(245, 184, 46, 0.065)');

        // 3. Distant Horizon Ridge & Burning Refineries (flanking left & right)
        px(ctx, 0, 102, WIDTH, 16, '#11161c');
        for (let x = 0; x < WIDTH; x += 18) {
            const h = 4 + ((x * 7) % 7);
            px(ctx, x, 104 - h, 18, h, '#141a21');
        }
        drawRefinery(ctx, 0, false, effectiveFrame);
        drawRefinery(ctx, WIDTH, true, effectiveFrame);

        // 4. Midground Battlefield Plain, Automated Bunkers & Distant Muzzle Flashes
        px(ctx, 0, 116, WIDTH, 18, '#1a2026');
        px(ctx, 0, 134, WIDTH, 14, '#21262b');
        const leftFiring = !reducedMotion && (effectiveFrame === 20 || effectiveFrame === 22 || effectiveFrame === 24);
        const rightFiring = !reducedMotion && (effectiveFrame === 60 || effectiveFrame === 62 || effectiveFrame === 64);
        drawBunker(ctx, 78, 114, true, leftFiring, effectiveFrame);
        drawBunker(ctx, 210, 114, false, rightFiring, effectiveFrame);

        // 5. Sandbagged Trenches, Zigzag Barbed Wire & Blinking Red Warning Beacons
        px(ctx, 0, 136, WIDTH, 4, '#0c0f12'); // Trench cut shadow
        for (let x = 0; x < WIDTH; x += 10) {
            const offset = (x % 20 === 0) ? 0 : 1;
            px(ctx, x, 132 + offset, 9, 4, '#474238');
            px(ctx, x + 1, 132 + offset, 7, 1, '#5e5749');
            px(ctx, x + 2, 135 + offset, 7, 3, '#36322a');
        }
        // Barbed wire posts & pixel wire strands
        for (let x = 6; x < WIDTH; x += 16) {
            px(ctx, x, 128, 1, 6, '#12161a');
            px(ctx, x + 2, 129, 4, 1, '#4b5563');
            px(ctx, x + 6, 130, 4, 1, '#374151');
            px(ctx, x + 10, 129, 4, 1, '#4b5563');
        }
        // Rhythmically blinking red warning beacons along the trench
        BEACONS.forEach((bx, i) => {
            const on = ((Math.floor(effectiveFrame / 4) + i) % 4) === 0;
            px(ctx, bx, 127, 2, 6, '#1b2025');
            if (on) {
                px(ctx, bx - 1, 125, 4, 3, 'rgba(239, 68, 68, 0.38)');
                px(ctx, bx, 126, 2, 2, '#ef4444');
                px(ctx, bx, 126, 1, 1, '#fecaca');
            } else {
                px(ctx, bx, 126, 2, 2, '#691818');
            }
        });

        // 6. Foreground Charred Battlefield, Rusted Plates & Bubbling Molten Craters
        px(ctx, 0, 144, WIDTH, 36, '#181c20');
        px(ctx, 0, 144, WIDTH, 2, '#2d3339');
        // Weathered rusted-steel debris plates in foreground
        for (let x = 4; x < WIDTH; x += 28) {
            px(ctx, x, 148 + (x % 5), 14, 4, '#24292e');
            px(ctx, x + 2, 149 + (x % 5), 6, 2, '#3d2c26');
        }
        CRATERS.forEach((c) => drawMoltenCrater(ctx, c, effectiveFrame));

        // 7. Foreground & Midground Weathered Heavy Battle Mechs (flanking left & right)
        drawHeavyMech(ctx, 14, 108, true, effectiveFrame, 0, false);
        drawHeavyMech(ctx, 258, 104, false, effectiveFrame, 48, true);

        // 8. Steady Diagonal Pixel Rain Across the Entire 16:9 Scene (exact 96-frame wrap)
        if (!reducedMotion) {
            const count = isMobile ? 38 : RAIN.length;
            for (let i = 0; i < count; i++) {
                const d = RAIN[i];
                const rx = Math.floor(wrap(d.x0 - (effectiveFrame * WIDTH) / LOOP_FRAMES, WIDTH));
                const ry = Math.floor(wrap(d.y0 + (effectiveFrame * HEIGHT * 4) / LOOP_FRAMES, HEIGHT));
                ctx.fillStyle = d.bright ? 'rgba(184, 208, 224, 0.42)' : 'rgba(124, 147, 166, 0.30)';
                for (let s = 0; s < d.len; s++) {
                    ctx.fillRect(rx - Math.floor(s / 2), ry + s, 1, 1);
                }
            }
        }
    }

    return {
        WIDTH,
        HEIGHT,
        FPS,
        LOOP_FRAMES,
        renderFrame
    };
}));
