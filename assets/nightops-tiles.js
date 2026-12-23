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
       PATROL STRIP ABOVE #opensource (112px tall + Allied Repair Center Bay)
       Furnaceheart patrols left/right & docks inside the Repair Center for welding
       ----------------------------------------------------------------------- */
    function renderPatrolStrip(ctx, opts) {
        const {
            W, H, time, reducedMotion, img, mechX, mechImg, mechFrames, mechFps,
            isRepairing, hullPct
        } = opts;
        ctx.imageSmoothingEnabled = false;
        const px = (x, y, w, h, c) => {
            ctx.fillStyle = c;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        };

        const bayW = Math.min(208, Math.max(156, Math.floor(W * 0.24)));
        const bayX = Math.floor((W - bayW) / 2);
        const bayRight = bayX + bayW;
        const bayCenter = Math.floor(W / 2);
        const sidewalkY = H - 56;
        const roadY = H - 36;
        const f12 = reducedMotion ? 0 : Math.floor(time * 12);
        const hull = typeof hullPct === 'number' ? hullPct : 100;

        const useTiles = ASSET_LICENSE_CONFIRMED && Boolean(img);
        if (useTiles) {
            px(0, 0, W, sidewalkY, '#090d18');
            for (let x = 0; x < W + 64; x += 32) {
                drawNamedTile(ctx, img, 'sidewalk_clean', x, sidewalkY, 1);
                drawNamedTile(ctx, img, 'road_asphalt', x, roadY, 2);
            }
            const propStep = 192;
            const flicker = reducedMotion || Math.sin(time * 8.1) > -0.78;
            for (let x = 24; x < W + propStep; x += propStep) {
                if (x + 32 > bayX - 18 && x < bayRight + 18) continue;
                drawNamedTile(ctx, img, 'manhole_closed', x + 48, roadY + 6, 1);
                drawNamedTile(ctx, img, 'lamp_red', x, sidewalkY - 14, 1);
                drawLampHalo(ctx, x + 16, sidewalkY - 8, 26, 'rgba(255, 100, 100, 0.28)');
                drawNamedTile(ctx, img, 'lamp_green', x + 104, sidewalkY - 16, 1);
                drawLampHalo(ctx, x + 110, sidewalkY - 10, 24, 'rgba(193, 217, 242, 0.25)');
                if (flicker) drawNamedTile(ctx, img, 'sign_kanji', x + 132, sidewalkY - 12, 1);
            }
        } else {
            // Warfront night patrol tarmac (original pixel art — zero unlicensed tiles)
            px(0, 0, W, sidewalkY, '#0a0f18');
            px(0, sidewalkY, W, 20, '#303633');
            px(0, sidewalkY, W, 2, '#5c6662');
            px(0, roadY, W, H - roadY, '#121821');
            // Dashed tactical yellow road markings (leave clean apron in front of Repair Center)
            for (let x = 16; x < W; x += 56) {
                if (x + 22 > bayX + 14 && x < bayRight - 14) continue;
                px(x, roadY + 16, 22, 3, '#f5b82e');
            }
            // Street lamps along patrol road (kept clear of the central Repair Center garage)
            for (let x = 36; x < W; x += 180) {
                if (x < bayX - 24 || x > bayRight + 24) {
                    px(x, sidewalkY - 22, 3, 28, '#4a4d3f');
                    px(x - 5, sidewalkY - 24, 13, 4, '#c2410c');
                    drawLampHalo(ctx, x + 1, sidewalkY - 18, 24, 'rgba(245, 184, 46, 0.24)');
                }
                const lx2 = x + 92;
                if (lx2 < bayX - 24 || lx2 > bayRight + 24) {
                    px(lx2, sidewalkY - 20, 3, 26, '#33556b');
                    px(lx2 - 4, sidewalkY - 22, 11, 3, '#9ec5db');
                    drawLampHalo(ctx, lx2 + 1, sidewalkY - 16, 22, 'rgba(54, 173, 217, 0.22)');
                }
            }
        }

        // =====================================================================
        // ALLIED MECH REPAIR CENTER GARAGE & GANTRY (Center of Sector 03 Strip)
        // =====================================================================
        const wingW = 30;
        const archX = bayX + wingW;
        const archW = bayW - wingW * 2;
        const roofY = 8;
        const baseY = roadY + 12;

        // Twin roof comms antennae + blinking hazard beacons
        const beaconOn = (f12 % 12) < 5;
        px(bayX + 12, 0, 2, roofY + 2, '#2647AA');
        px(bayRight - 14, 0, 2, roofY + 2, '#2647AA');
        px(bayX + 11, 1, 4, 3, isRepairing ? '#4ade80' : (beaconOn ? '#ef4444' : '#5e1717'));
        px(bayRight - 15, 1, 4, 3, isRepairing ? '#4ade80' : (beaconOn ? '#36ADD9' : '#153a54'));

        // Main armored hangar shell & dark recessed service bay interior
        px(bayX - 2, roofY + 12, bayW + 4, baseY - roofY - 12, '#000102');
        px(bayX, roofY + 14, wingW, baseY - roofY - 16, '#102156');
        px(bayRight - wingW, roofY + 14, wingW, baseY - roofY - 16, '#102156');
        // Vertical armor trim ribs & coolant canisters on left/right service wings
        px(bayX + 2, roofY + 16, 3, baseY - roofY - 22, '#2647AA');
        px(bayRight - 5, roofY + 16, 3, baseY - roofY - 22, '#2647AA');
        px(bayX + 10, roofY + 34, 12, 24, '#071029');
        px(bayX + 12, roofY + 36, 8, 20, '#BB6C62'); // Molten reserve fuel cell
        px(bayX + 13, roofY + 38, 2, 16, '#e08e79');
        px(bayRight - 22, roofY + 34, 12, 24, '#071029');
        px(bayRight - 20, roofY + 36, 8, 20, '#36ADD9'); // Cryo-coolant cell
        px(bayRight - 19, roofY + 38, 2, 16, '#d6f7ff');

        // Open service bay interior wall + blueprint grid + back-wall diagnostic ECG screen
        px(archX, roofY + 18, archW, baseY - roofY - 20, '#050a18');
        for (let gx = archX + 12; gx < archX + archW - 6; gx += 14) {
            px(gx, roofY + 20, 1, baseY - roofY - 26, 'rgba(38, 71, 170, 0.26)');
        }
        // Back-wall diagnostic monitor
        const monW = Math.min(68, archW - 24);
        const monX = bayCenter - Math.floor(monW / 2);
        px(monX, roofY + 26, monW, 20, '#000102');
        px(monX, roofY + 26, monW, 1, isRepairing ? '#4ade80' : '#2647AA');
        px(monX, roofY + 45, monW, 1, isRepairing ? '#4ade80' : '#2647AA');
        for (let wx = monX + 4; wx < monX + monW - 4; wx += 4) {
            const wy = roofY + 35 + Math.round(Math.sin((wx + f12 * 4) * 0.24) * (isRepairing ? 5 : 2));
            px(wx, wy, 3, 2, isRepairing ? '#4ade80' : '#36ADD9');
        }
        px(monX + 4, roofY + 41, monW - 8, 2, '#102156');
        px(monX + 4, roofY + 41, Math.round(((monW - 8) * hull) / 100), 2, hull >= 100 ? '#4ade80' : '#f5b82e');

        // Illuminated Roof Signboard: "[+] REPAIR CENTER [+]"
        const signW = bayW - 16;
        const signX = bayX + 8;
        px(signX - 2, roofY, signW + 4, 18, '#000102');
        px(signX, roofY + 1, signW, 16, '#071029');
        const signRim = isRepairing ? '#4ade80' : '#36ADD9';
        px(signX, roofY + 1, signW, 2, signRim);
        px(signX, roofY + 15, signW, 2, signRim);
        px(signX, roofY + 1, 2, 16, signRim);
        px(signX + signW - 2, roofY + 1, 2, 16, signRim);
        // Glowing emerald '+' pixel crosses flanking roof sign
        [signX + 8, signX + signW - 14].forEach((cx) => {
            px(cx + 2, roofY + 5, 2, 8, '#4ade80');
            px(cx, roofY + 7, 6, 4, '#4ade80');
            px(cx + 2, roofY + 8, 2, 2, '#d6f7ff');
        });
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isRepairing ? '#dcfce7' : '#d6f7ff';
        ctx.fillText('REPAIR CENTER', bayCenter, roofY + 9.5);

        // Caution-striped hydraulic dock apron & glowing emerald/cyan dock pad
        px(archX - 6, baseY - 6, archW + 12, 10, '#091124');
        for (let sx = archX - 4; sx < archX + archW + 2; sx += 12) {
            px(sx, baseY + 1, 6, 3, '#f5b82e');
            px(sx + 6, baseY + 1, 6, 3, '#000102');
        }
        px(bayCenter - 38, baseY - 4, 76, 4, isRepairing ? '#4ade80' : '#36ADD9');
        px(bayCenter - 26, baseY - 3, 52, 2, '#d6f7ff');

        // Soft emerald/cyan interior bay lighting halo
        drawLampHalo(ctx, bayCenter, roofY + 38, isRepairing ? 68 : 48,
            isRepairing ? 'rgba(74, 222, 128, 0.26)' : 'rgba(54, 173, 217, 0.16)');

        // =====================================================================
        // FURNACEHEART PATROL SPRITE (exact 1:1 native 50x58 integer draw!)
        // =====================================================================
        const pw = 50;
        const ph = 58;
        const mx = Math.round(mechX);
        const my = H - ph - 14;
        // Contact shadow beneath boots
        px(mx + 10, my + ph - 4, 30, 5, 'rgba(8, 10, 24, 0.58)');

        if (mechImg) {
            const frameIdx = (reducedMotion || isRepairing)
                ? (isRepairing && !reducedMotion ? Math.floor(time * 4) % 2 : 0)
                : Math.floor(time * (mechFps || 11)) % (mechFrames || 9);
            ctx.drawImage(mechImg, frameIdx * pw, 0, pw, ph, mx, my, pw, ph);
        } else {
            px(mx + 14, my + 12, 22, 34, '#c91e28');
            px(mx + 20, my + 20, 10, 8, '#ffd3ad');
        }

        // =====================================================================
        // FOREGROUND OVERHEAD ROBOTIC WELDING ARMS, NANO-REPAIR BEAM & SPARKS
        // =====================================================================
        const armExtend = isRepairing ? 22 + Math.round(Math.sin(f12 * 0.85) * 4) : 4;
        const armDrop = isRepairing ? 26 + Math.round(Math.cos(f12 * 1.0) * 3) : 10;
        const railY = roofY + 18;

        // Left overhead robotic arm
        const lCarX = archX + 10 + Math.floor(armExtend * 0.55);
        px(lCarX, railY, 10, 5, '#2647AA');
        px(lCarX + 3, railY + 5, 4, armDrop, '#36ADD9');
        const lTipX = lCarX + 5 + Math.floor(armExtend * 0.55);
        const lTipY = railY + 4 + armDrop;
        px(lCarX + 5, lTipY, Math.max(6, lTipX - lCarX - 3), 4, '#2647AA');
        px(lTipX, lTipY, 4, 4, isRepairing ? '#f5b82e' : '#BB6C62');

        // Right overhead robotic arm
        const rCarX = archX + archW - 20 - Math.floor(armExtend * 0.55);
        px(rCarX, railY, 10, 5, '#2647AA');
        px(rCarX + 3, railY + 5, 4, armDrop, '#36ADD9');
        const rTipX = rCarX + 2 - Math.floor(armExtend * 0.55);
        const rTipY = railY + 4 + armDrop;
        px(rTipX + 2, rTipY, Math.max(6, rCarX - rTipX + 2), 4, '#2647AA');
        px(rTipX - 2, rTipY, 4, 4, isRepairing ? '#4ade80' : '#BB6C62');

        // Active Repair VFX: emerald nano-repair scan beam, welding sparks & floating '+' icons
        if (isRepairing && !reducedMotion) {
            // Translucent emerald repair field & vertical sweep bar over Furnaceheart
            px(bayCenter - 30, railY + 2, 60, baseY - railY - 6, 'rgba(74, 222, 128, 0.16)');
            const scanY = railY + 4 + ((f12 * 5) % Math.max(20, baseY - railY - 12));
            px(bayCenter - 32, scanY, 64, 3, '#4ade80');
            px(bayCenter - 26, scanY + 1, 52, 1, '#d6f7ff');

            // Welding arc flashes + cascading golden sparks
            const flash = (f12 % 2) === 0;
            px(lTipX + 3, lTipY - 1, 5, 5, flash ? '#fef9c3' : '#f5b82e');
            px(rTipX - 4, rTipY - 1, 5, 5, flash ? '#d6f7ff' : '#4ade80');
            for (let si = 0; si < 12; si++) {
                const t = ((time * 1.5) + si * 0.083) % 1;
                const leftSide = si % 2 === 0;
                const ox = leftSide ? lTipX + 5 : rTipX - 2;
                const oy = leftSide ? lTipY + 2 : rTipY + 2;
                const dir = leftSide ? -1 : 1;
                const sx = Math.round(ox + dir * (3 + t * 22 + (si % 4) * 2));
                const sy = Math.round(oy - 5 * t + 36 * t * t);
                if (sy < baseY + 2) {
                    px(sx, sy, 2, 2, t < 0.35 ? '#fef9c3' : (t < 0.7 ? '#f5b82e' : '#fb923c'));
                }
            }
            // Floating emerald '+' heal motes rising above Furnaceheart
            for (let hi = 0; hi < 3; hi++) {
                const hp = ((time * 0.9) + hi * 0.33) % 1;
                const hx = Math.round(bayCenter - 14 + hi * 14 + Math.sin(hp * Math.PI * 2) * 3);
                const hy = Math.round(baseY - 14 - hp * 48);
                px(hx - 2, hy, 5, 1, '#4ade80');
                px(hx, hy - 2, 1, 5, '#4ade80');
            }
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
