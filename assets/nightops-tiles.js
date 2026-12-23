/* ============================================================================
   NIGHT OPS — CYBERPUNK STREET TILESET MODULE & LICENSING GATE
   Single 5.9 KB 16x16 sheet (128x256) • Integer scaling only • Offline file:// safe
   UMD export: window.NightOpsTiles (browser) + module.exports (Node tests)
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.NightOpsTiles = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // =========================================================================
    // LICENSING GATE (Flip to `true` ONLY after confirming the tileset license)
    // While false: zero tileset images are fetched or drawn; Night Ops runs in
    // palette-only cyberpunk mode with crisp CSS & canvas fallbacks.
    // =========================================================================
    const ASSET_LICENSE_CONFIRMED = false;

    // TODO: Fill with confirmed author name / credit link once license is verified
    // Example: 'Author Name (https://example.itch.io)'
    const STREET_TILESET_AUTHOR = '';

    const STREET_TILESET_PATH = './assets/nightops/streetstilesetDEMO.png';
    const STREET_TILESET_CSS_URL = 'url("./nightops/streetstilesetDEMO.png")';

    // Exact pixel-mapped coordinates on the 128x256 (16x16 base grid) sheet
    const STREET_TILE_MAP = {
        sidewalk_cracked:    { x: 16,  y: 0,   w: 32, h: 32 },
        sidewalk_clean:      { x: 48,  y: 0,   w: 32, h: 32 },
        sidewalk_corner:     { x: 80,  y: 0,   w: 32, h: 32 },
        crosswalk_h:         { x: 16,  y: 32,  w: 32, h: 16 },
        crosswalk_v:         { x: 48,  y: 32,  w: 32, h: 16 },
        sidewalk_weeds:      { x: 80,  y: 32,  w: 32, h: 16 },
        road_asphalt:        { x: 0,   y: 64,  w: 16, h: 16 },
        glyph_wall_left:     { x: 16,  y: 48,  w: 64, h: 32 },
        glyph_wall_sq:       { x: 80,  y: 48,  w: 32, h: 32 },
        facade_window:       { x: 16,  y: 80,  w: 48, h: 38 },
        facade_rust:         { x: 64,  y: 80,  w: 48, h: 38 },
        facade_brick:        { x: 16,  y: 118, w: 48, h: 42 },
        facade_shutter:      { x: 64,  y: 118, w: 48, h: 42 },
        door_double:         { x: 2,   y: 161, w: 28, h: 31 },
        hvac_unit:           { x: 35,  y: 161, w: 26, h: 28 },
        sign_dream:          { x: 64,  y: 162, w: 31, h: 32 },
        tire_stack:          { x: 96,  y: 167, w: 16, h: 23 },
        purple_terminal:     { x: 114, y: 164, w: 12, h: 24 },
        shop_window_grid:    { x: 0,   y: 192, w: 16, h: 18 },
        shop_window_glass:   { x: 16,  y: 192, w: 16, h: 18 },
        shop_window_shutter: { x: 32,  y: 192, w: 16, h: 18 },
        alert_icon:          { x: 50,  y: 194, w: 12, h: 11 },
        manhole_closed:      { x: 16,  y: 208, w: 16, h: 16 },
        manhole_open:        { x: 32,  y: 208, w: 16, h: 16 },
        lamp_green:          { x: 2,   y: 214, w: 12, h: 40 },
        trash_bin:           { x: 16,  y: 238, w: 16, h: 18 },
        lamp_red:            { x: 56,  y: 216, w: 32, h: 38 },
        sign_kanji:          { x: 96,  y: 193, w: 32, h: 17 },
        sign_noodle:         { x: 100, y: 210, w: 25, h: 16 },
        sign_dollar:         { x: 106, y: 225, w: 22, h: 14 },
        sign_target:         { x: 96,  y: 238, w: 32, h: 17 }
    };

    // Single cached tileset image shared across all Night Ops canvas features
    let cachedImg = null;
    let cachedReady = false;
    const readyListeners = [];

    function getSharedStreetTileset(onReady) {
        if (!ASSET_LICENSE_CONFIRMED) return null;
        if (cachedReady && cachedImg) {
            if (typeof onReady === 'function') onReady(cachedImg);
            return cachedImg;
        }
        if (typeof onReady === 'function') readyListeners.push(onReady);
        if (!cachedImg && typeof Image !== 'undefined') {
            cachedImg = new Image();
            cachedImg.decoding = 'async';
            cachedImg.onload = () => {
                cachedReady = true;
                while (readyListeners.length) {
                    const fn = readyListeners.shift();
                    try { fn(cachedImg); } catch (_) {}
                }
            };
            cachedImg.src = STREET_TILESET_PATH;
        }
        return null;
    }

    function drawNamedTile(ctx, img, name, dx, dy, intScale) {
        const t = STREET_TILE_MAP[name];
        if (!t || !img) return;
        const s = Math.max(1, Math.round(intScale || 1));
        ctx.drawImage(
            img,
            t.x, t.y, t.w, t.h,
            Math.round(dx), Math.round(dy), t.w * s, t.h * s
        );
    }

    function drawLampHalo(ctx, cx, cy, radius, innerColor) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
        g.addColorStop(0, innerColor);
        g.addColorStop(1, 'rgba(18, 23, 61, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(Math.round(cx - radius), Math.round(cy - radius), Math.round(radius * 2), Math.round(radius * 2));
        ctx.restore();
    }

    function wrapMod(val, period) {
        return ((val % period) + period) % period;
    }

    /* -----------------------------------------------------------------------
       HERO RAINY CYBERPUNK STREET SCENE (320x240 logical pixel canvas)
       Uses strictly integer scales (1x far, 2x mid, 3x foreground street)
       when ASSET_LICENSE_CONFIRMED is true; crisp palette-only city when false.
       ----------------------------------------------------------------------- */
    function renderNightStreetHero(ctx, opts) {
        const {
            W, H, scrollX, time, reducedMotion, isMobile,
            img, raindrops, ripples
        } = opts;

        const px = (x, y, w, h, c) => {
            ctx.fillStyle = c;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        };

        // Deep smoked gunmetal warfront night sky
        px(0, 0, W, 62, '#101417');
        px(0, 62, W, 56, '#171d22');
        px(0, 118, W, 68, '#1f262c');

        // Distant amber/orange artillery horizon glow
        px(0, 144, W, 30, 'rgba(194, 65, 12, 0.24)');

        const useTiles = ASSET_LICENSE_CONFIRMED && Boolean(img);

        if (useTiles) {
            // LAYER 1: Far Skyline Silhouette (1x integer scale, 0.2x parallax, darkened)
            const farPeriod = 288;
            const farOffset = -Math.round(wrapMod(scrollX * 0.2, farPeriod));
            ctx.save();
            ctx.globalAlpha = 0.5;
            for (let repeat = -1; repeat <= 2; repeat++) {
                const bx = farOffset + repeat * farPeriod;
                drawNamedTile(ctx, img, 'facade_window', bx + 0, 56, 1);
                drawNamedTile(ctx, img, 'facade_brick', bx + 0, 94, 1);
                drawNamedTile(ctx, img, 'facade_rust', bx + 52, 42, 1);
                drawNamedTile(ctx, img, 'facade_shutter', bx + 52, 80, 1);
                drawNamedTile(ctx, img, 'facade_window', bx + 106, 62, 1);
                drawNamedTile(ctx, img, 'facade_brick', bx + 106, 100, 1);
                drawNamedTile(ctx, img, 'facade_rust', bx + 164, 48, 1);
                drawNamedTile(ctx, img, 'facade_shutter', bx + 164, 86, 1);
                drawNamedTile(ctx, img, 'facade_window', bx + 220, 58, 1);
                drawNamedTile(ctx, img, 'facade_brick', bx + 220, 96, 1);
            }
            ctx.restore();
            // Tint far skyline into deep navy atmosphere
            px(0, 38, W, 110, 'rgba(18, 23, 61, 0.45)');

            // LAYER 2: Mid Buildings, Neon Glyph Walls, Doors, HVAC & Flickering Signs (2x integer scale, 0.55x parallax)
            const midPeriod = 384;
            const midOffset = -Math.round(wrapMod(scrollX * 0.55, midPeriod));
            const flickerA = reducedMotion || Math.sin(time * 7.3) > -0.82;
            const flickerB = reducedMotion || Math.sin(time * 11.1 + 1.4) > -0.78;

            for (let repeat = -1; repeat <= 1; repeat++) {
                const mx = midOffset + repeat * midPeriod;
                // Building A: Slate Window upper + Brick lower + Double Security Door + Noodle Sign
                drawNamedTile(ctx, img, 'facade_window', mx, 20, 2);
                drawNamedTile(ctx, img, 'facade_brick', mx, 96, 2);
                drawNamedTile(ctx, img, 'door_double', mx + 12, 118, 2);
                if (flickerA) drawNamedTile(ctx, img, 'sign_noodle', mx + 72, 74, 2);

                // Building B: Rust upper + Corrugated Shutter + HVAC + DREAM Billboard
                drawNamedTile(ctx, img, 'facade_rust', mx + 96, 20, 2);
                drawNamedTile(ctx, img, 'facade_shutter', mx + 96, 96, 2);
                drawNamedTile(ctx, img, 'hvac_unit', mx + 104, 122, 2);
                if (flickerB) drawNamedTile(ctx, img, 'sign_dream', mx + 122, 34, 2);

                // Building C: Neon Glyph Wall + Brick lower + Shop Windows + Kanji & Target Signs
                drawNamedTile(ctx, img, 'glyph_wall_left', mx + 192, 32, 2);
                drawNamedTile(ctx, img, 'facade_brick', mx + 192, 96, 2);
                drawNamedTile(ctx, img, 'shop_window_glass', mx + 204, 134, 2);
                drawNamedTile(ctx, img, 'shop_window_grid', mx + 236, 134, 2);
                if (flickerA) drawNamedTile(ctx, img, 'sign_kanji', mx + 258, 66, 2);

                // Building D: Corrugated Shutter + Tire Stack + Purple Comms Terminal + $ Sign
                drawNamedTile(ctx, img, 'facade_window', mx + 288, 20, 2);
                drawNamedTile(ctx, img, 'facade_shutter', mx + 288, 96, 2);
                drawNamedTile(ctx, img, 'tire_stack', mx + 296, 134, 2);
                drawNamedTile(ctx, img, 'purple_terminal', mx + 346, 132, 2);
                if (flickerB) drawNamedTile(ctx, img, 'sign_dollar', mx + 324, 72, 2);
            }

            // Slight dusk shading over mid facades so Furnaceheart pops cleanly in front
            px(0, 16, W, 166, 'rgba(18, 23, 61, 0.24)');

            // LAYER 3: Foreground Sidewalk + Wet Asphalt Street + Manholes + Streetlamps (3x / 2x integer scale, 1.0x parallax)
            const fgPeriod = 288;
            const fgOffset = -Math.round(wrapMod(scrollX, fgPeriod));
            for (let repeat = -1; repeat <= 2; repeat++) {
                const fx = fgOffset + repeat * fgPeriod;
                // Sidewalk curb band (3x integer scale: 32*3 = 96px wide)
                drawNamedTile(ctx, img, 'sidewalk_cracked', fx, 164, 3);
                drawNamedTile(ctx, img, 'sidewalk_clean', fx + 96, 164, 3);
                drawNamedTile(ctx, img, 'sidewalk_corner', fx + 192, 164, 3);
                drawNamedTile(ctx, img, 'sidewalk_weeds', fx + 210, 164, 2);

                // Wet Asphalt road strip along bottom (3x integer scale: 16*3 = 48px tiles)
                for (let rx = 0; rx < fgPeriod; rx += 48) {
                    drawNamedTile(ctx, img, 'road_asphalt', fx + rx, 198, 3);
                }
                // Crosswalk & manhole accents at crisp 2x
                drawNamedTile(ctx, img, 'crosswalk_h', fx + 24, 202, 2);
                drawNamedTile(ctx, img, 'manhole_closed', fx + 150, 204, 2);
                drawNamedTile(ctx, img, 'trash_bin', fx + 104, 152, 2);

                // Glowing Cyberpunk Streetlamps (2x integer scale, sitting cleanly on curb)
                drawNamedTile(ctx, img, 'lamp_red', fx + 16, 108, 2);
                drawNamedTile(ctx, img, 'lamp_green', fx + 196, 104, 2);

                // Additive radial lamp halos
                drawLampHalo(ctx, fx + 48, 118, 44, 'rgba(255, 110, 100, 0.28)');
                drawLampHalo(ctx, fx + 208, 112, 38, 'rgba(144, 158, 221, 0.26)');
            }
        } else {
            // PALETTE-ONLY WARFRONT NIGHT BATTLEFIELD (ASSET_LICENSE_CONFIRMED === false)
            // Smoked gunmetal sky, searchlights, armored olive bunkers & caution-striped tarmac
            // Sweeping anti-air searchlight beams
            if (!reducedMotion) {
                const beamX = 54 + Math.round(Math.sin(time * 0.7) * 44);
                ctx.save();
                ctx.fillStyle = 'rgba(158, 197, 219, 0.10)';
                ctx.beginPath();
                ctx.moveTo(beamX, 174);
                ctx.lineTo(beamX - 38, 0);
                ctx.lineTo(beamX + 12, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            const farPeriod = 240;
            const farOff = -Math.round(wrapMod(scrollX * 0.25, farPeriod));
            for (let rep = -1; rep <= 2; rep++) {
                const bx = farOff + rep * farPeriod;
                px(bx + 0, 74, 52, 100, '#192025');
                px(bx + 56, 48, 46, 126, '#21292f');
                px(bx + 108, 80, 48, 94, '#1b201b');
                px(bx + 162, 56, 58, 118, '#232c33');
                // Distant radar mast + red obstruction beacon
                px(bx + 78, 30, 2, 18, '#4d5863');
                if (reducedMotion || Math.floor(time * 3) % 2 === 0) {
                    px(bx + 77, 28, 4, 4, '#fb923c');
                }
                // Warm bunker slit windows
                for (let wy = 66; wy < 140; wy += 18) {
                    px(bx + 66, wy, 10, 3, '#f5b82e');
                    px(bx + 174, wy + 6, 12, 3, '#9ec5db');
                }
            }

            // Mid armored olive-drab & steel-blue warfront bunkers (0.55x parallax)
            const midPeriod = 240;
            const midOff = -Math.round(wrapMod(scrollX * 0.55, midPeriod));
            for (let rep = -1; rep <= 2; rep++) {
                const mx = midOff + rep * midPeriod;
                // Olive-drab forward bunker
                px(mx + 6, 108, 96, 70, '#3a3d31');
                px(mx + 10, 112, 88, 4, '#565848');
                px(mx + 18, 124, 34, 8, '#121619');
                px(mx + 22, 126, 26, 4, '#f5b82e');
                // Steel-blue mech hangar bay
                px(mx + 114, 92, 112, 86, '#263845');
                px(mx + 118, 96, 104, 4, '#4c6b7e');
                px(mx + 132, 118, 44, 60, '#14181c');
                px(mx + 188, 110, 26, 10, '#c2410c');
                px(mx + 192, 113, 18, 4, '#f5b82e');
            }

            // Foreground armored staging tarmac + hazard curb + searchlight pylons
            px(0, 174, W, 22, '#3c434a');
            px(0, 174, W, 4, '#6b7782');
            px(0, 194, W, 4, '#14181c');
            px(0, 198, W, 42, '#15191d');

            const fgPeriod = 160;
            const fgOff = -Math.round(wrapMod(scrollX, fgPeriod));
            for (let rep = -1; rep <= 2; rep++) {
                const fx = fgOff + rep * fgPeriod;
                // Caution yellow tarmac chevron stripes
                px(fx + 14, 218, 28, 4, '#f5b82e');
                px(fx + 94, 218, 28, 4, '#9ec5db');
                // Armored floodlight pylons
                px(fx + 44, 110, 4, 68, '#4a4d3f');
                px(fx + 36, 108, 20, 6, '#c2410c');
                px(fx + 38, 112, 16, 2, '#f5b82e');
                drawLampHalo(ctx, fx + 46, 118, 44, 'rgba(245, 184, 46, 0.24)');

                px(fx + 132, 116, 4, 62, '#33556b');
                px(fx + 126, 112, 16, 4, '#9ec5db');
                drawLampHalo(ctx, fx + 134, 120, 36, 'rgba(158, 197, 219, 0.22)');
            }
        }

        // Wet road neon reflections + rain puddle ripples (on top of road, behind mech)
        px(0, 224, W, 16, 'rgba(18, 23, 61, 0.28)');
        if (!reducedMotion && Array.isArray(ripples)) {
            ripples.forEach((rp) => {
                const prog = (time * 0.9 + rp.phase) % 1;
                const rw = 4 + Math.round(prog * 14);
                ctx.fillStyle = `rgba(193, 217, 242, ${(1 - prog) * 0.5})`;
                ctx.fillRect(Math.round(rp.x - rw / 2), Math.round(rp.y), rw, 2);
            });
        }

        // Lightweight slanted rain drops (capped at 110 desktop / 45 mobile; static off in reduced motion)
        if (!reducedMotion && Array.isArray(raindrops)) {
            const limit = isMobile ? Math.min(45, raindrops.length) : Math.min(110, raindrops.length);
            ctx.fillStyle = 'rgba(193, 217, 242, 0.48)';
            for (let i = 0; i < limit; i++) {
                const d = raindrops[i];
                const rx = wrapMod(d.x - time * d.vx, W);
                const ry = wrapMod(d.y + time * d.vy, H);
                ctx.fillRect(Math.floor(rx), Math.floor(ry), 1, d.len);
            }
        }
    }

    /* -----------------------------------------------------------------------
       PATROL STRIP ABOVE #opensource (76px tall, integer scale, night mode only)
       ----------------------------------------------------------------------- */
    function renderPatrolStrip(ctx, opts) {
        const { W, H, time, reducedMotion, img, mechX, mechDir, mechImg, mechFrames, mechFps } = opts;
        const px = (x, y, w, h, c) => {
            ctx.fillStyle = c;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        };

        // Dark cyberpunk night backdrop
        px(0, 0, W, H, '#12173d');
        px(0, 0, W, 38, '#1b204d');

        const useTiles = ASSET_LICENSE_CONFIRMED && Boolean(img);
        if (useTiles) {
            // Tile sidewalk (1x = 32px) + wet asphalt (2x = 32px) + lamps & neon signs (1x)
            for (let x = 0; x < W + 64; x += 32) {
                drawNamedTile(ctx, img, 'sidewalk_clean', x, 24, 1);
                drawNamedTile(ctx, img, 'road_asphalt', x, 46, 2);
            }
            const propStep = 192;
            const flicker = reducedMotion || Math.sin(time * 8.1) > -0.78;
            for (let x = 24; x < W + propStep; x += propStep) {
                drawNamedTile(ctx, img, 'manhole_closed', x + 48, 52, 1);
                drawNamedTile(ctx, img, 'lamp_red', x, 10, 1);
                drawLampHalo(ctx, x + 16, 16, 26, 'rgba(255, 100, 100, 0.28)');
                drawNamedTile(ctx, img, 'lamp_green', x + 104, 8, 1);
                drawLampHalo(ctx, x + 110, 14, 24, 'rgba(193, 217, 242, 0.25)');
                if (flicker) drawNamedTile(ctx, img, 'sign_kanji', x + 132, 12, 1);
            }
        } else {
            // Palette-only warfront patrol tarmac (ASSET_LICENSE_CONFIRMED === false)
            px(0, 0, W, H, '#101417');
            px(0, 30, W, 16, '#3b3e32');
            px(0, 30, W, 2, '#6c705d');
            px(0, 46, W, 30, '#14191e');
            for (let x = 16; x < W; x += 56) {
                px(x, 60, 22, 3, '#f5b82e');
            }
            for (let x = 36; x < W; x += 180) {
                px(x, 10, 3, 26, '#4a4d3f');
                px(x - 5, 8, 13, 4, '#c2410c');
                drawLampHalo(ctx, x + 1, 14, 24, 'rgba(245, 184, 46, 0.25)');
                px(x + 92, 12, 3, 24, '#33556b');
                px(x + 88, 10, 11, 3, '#9ec5db');
                drawLampHalo(ctx, x + 93, 14, 22, 'rgba(158, 197, 219, 0.22)');
            }
        }

        // Furnaceheart Patrol Sprite (exact 1:1 native 50x58 integer draw — zero fractional scale!)
        const pw = 50;
        const ph = 58;
        const mx = Math.round(mechX);
        const my = H - ph - 8;
        // Contact shadow beneath boots
        px(mx + 10, my + ph - 4, 30, 5, 'rgba(8, 10, 24, 0.55)');

        if (mechImg) {
            const frameIdx = reducedMotion
                ? 0
                : Math.floor(time * (mechFps || 11)) % (mechFrames || 9);
            ctx.drawImage(mechImg, frameIdx * pw, 0, pw, ph, mx, my, pw, ph);
        } else {
            // Crisp placeholder silhouette while sprite decodes
            px(mx + 14, my + 12, 22, 34, '#c91e28');
            px(mx + 20, my + 20, 10, 8, '#ffd3ad');
        }
    }

    /* -----------------------------------------------------------------------
       LOW-CONTRAST HORIZON TRIM (Top of #opensource and <footer>)
       ----------------------------------------------------------------------- */
    function renderHorizonTrim(canvas, img) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
        const W = Math.max(320, Math.ceil(rect.width || window.innerWidth));
        const H = 40;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, W, H);

        const useTiles = ASSET_LICENSE_CONFIRMED && Boolean(img);
        if (useTiles) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            for (let x = 0; x < W + 96; x += 96) {
                drawNamedTile(ctx, img, 'facade_brick', x, 4, 1);
                drawNamedTile(ctx, img, 'facade_shutter', x + 48, 2, 1);
                drawNamedTile(ctx, img, 'lamp_red', x + 28, 4, 1);
                drawNamedTile(ctx, img, 'lamp_green', x + 80, 2, 1);
            }
            ctx.restore();
            // Dark navy atmospheric glaze so trim stays subtle and never competes with text
            ctx.fillStyle = 'rgba(18, 23, 61, 0.52)';
            ctx.fillRect(0, 0, W, H);
            // Tiny glowing lamp tips
            for (let x = 28; x < W; x += 96) {
                drawLampHalo(ctx, x + 16, 10, 16, 'rgba(255, 110, 100, 0.3)');
                drawLampHalo(ctx, x + 58, 8, 14, 'rgba(193, 217, 242, 0.25)');
            }
        } else {
            // Plain warfront bunker silhouette trim (no tileset art)
            for (let x = 0; x < W; x += 72) {
                ctx.fillStyle = '#1b201b';
                ctx.fillRect(x, 12, 34, 28);
                ctx.fillStyle = '#202a31';
                ctx.fillRect(x + 36, 6, 32, 34);
                ctx.fillStyle = 'rgba(245, 184, 46, 0.42)';
                ctx.fillRect(x + 10, 18, 6, 3);
                ctx.fillRect(x + 48, 14, 6, 3);
            }
            ctx.fillStyle = 'rgba(16, 20, 23, 0.46)';
            ctx.fillRect(0, 0, W, H);
        }
    }

    return {
        ASSET_LICENSE_CONFIRMED,
        STREET_TILESET_AUTHOR,
        STREET_TILESET_PATH,
        STREET_TILESET_CSS_URL,
        STREET_TILE_MAP,
        getSharedStreetTileset,
        drawNamedTile,
        renderNightStreetHero,
        renderPatrolStrip,
        renderHorizonTrim
    };
}));
