'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    LANCER_CARD_ENABLED,
    LANCER_ATTRIBUTION,
    PORTFOLIO_DATA,
    getStatusBadgeClass,
    countMergedPRs,
    getOssHeadlineStats,
    validateContactForm,
    validatePortfolioData,
    shouldDefaultToRecruiterView,
    buildPersonJsonLd
} = require('../assets/portfolio-data.js');

test('validatePortfolioData accepts the shipped single data source', () => {
    const result = validatePortfolioData(PORTFOLIO_DATA);
    assert.equal(result.valid, true, `Expected valid portfolio data, got: ${result.issues.join('; ')}`);
    const visible = PORTFOLIO_DATA.projects.filter((p) => !p.hidden);
    assert.ok(visible.length >= 5);
    assert.equal(visible.filter((p) => p.flagship).length, 3);
    assert.equal(visible[0].slug, 'ayu');
    assert.equal(visible[0].liveUrl, 'https://asdj31p2238y98.vercel.app/');
    assert.equal(PORTFOLIO_DATA.owner.resumeUrl, './assets/Harshit_Kandpal_Resume.pdf');
    assert.equal(visible[visible.length - 1].slug, 'portfolio');
});

test('validatePortfolioData flags missing required fields and duplicate slugs', () => {
    const bad = validatePortfolioData({
        owner: { name: 'Test', email: 'a@b.com' },
        projects: [
            { slug: 'dup', title: 'A' },
            { slug: 'dup', title: 'B' }
        ],
        openSource: { pullRequests: [] }
    });
    assert.equal(bad.valid, false);
    assert.ok(bad.issues.some((i) => i.includes('Duplicate project slug: dup')));
});

test('validateContactForm validates name, email, and message', () => {
    const ok = validateContactForm({
        name: 'Alex Rivera',
        email: 'alex@company.com',
        message: 'Interested in discussing a summer CS internship.'
    });
    assert.equal(ok.valid, true);
    assert.deepEqual(ok.errors, {});

    const bad = validateContactForm({
        name: 'A',
        email: 'not-an-email',
        message: 'Hi'
    });
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.name);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.message);
});

test('getStatusBadgeClass maps Merged, Open, Closed, and unknown statuses', () => {
    assert.equal(getStatusBadgeClass('Merged'), 'badge-merged');
    assert.equal(getStatusBadgeClass('merged'), 'badge-merged');
    assert.equal(getStatusBadgeClass('Open'), 'badge-open');
    assert.equal(getStatusBadgeClass('Closed'), 'badge-closed');
    assert.equal(getStatusBadgeClass('Reviewed'), 'badge-reviewed');
});

test('countMergedPRs and getOssHeadlineStats avoid showing 0 Merged PRs', () => {
    assert.equal(countMergedPRs({ pullRequests: [] }), 0);
    assert.equal(
        countMergedPRs({
            pullRequests: [
                { status: 'Merged' },
                { status: 'Open' },
                { status: 'merged' },
                { status: 'Closed' }
            ]
        }),
        2
    );

    const zeroMerged = getOssHeadlineStats({
        pullRequests: [{ repo: 'org/a', status: '' }],
        triageAndIssues: [{ repo: 'org/b', status: '' }, { repo: 'org/c', hidden: true }],
        coursework: { repo: 'org/d' }
    });
    assert.equal(zeroMerged.mergedCount, 0);
    assert.equal(zeroMerged.repoCount, 3);
    assert.match(zeroMerged.badgeText, /3 REPOS/);
    assert.doesNotMatch(zeroMerged.badgeText, /0 MERGED/);

    const hasMerged = getOssHeadlineStats({
        pullRequests: [{ repo: 'org/a', status: 'Merged' }],
        triageAndIssues: []
    });
    assert.equal(hasMerged.mergedCount, 1);
    assert.equal(hasMerged.badgeText, '1 MERGED PR');
});

test('shouldDefaultToRecruiterView respects reduced motion and narrow phones', () => {
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: true, viewportWidth: 1440 }), true);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 360 }), true);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 768 }), false);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 1440 }), false);
});

const NightOpsTiles = require('../assets/nightops-tiles.js');
const WarfieldBackdrop = require('../assets/warfield-backdrop.js');

test('buildPersonJsonLd produces valid Schema.org Person metadata', () => {
    const schema = buildPersonJsonLd(PORTFOLIO_DATA.owner);
    assert.equal(schema['@type'], 'Person');
    assert.equal(schema.name, 'Harshit Kandpal');
    assert.equal(schema.alumniOf.name, 'Newton School of Technology');
    assert.equal(schema.url, 'https://portfolio-harshit-2208.vercel.app/');
    assert.ok(schema.sameAs.includes('https://github.com/Harshit-2208'));
});

test('Lancer fan-tribute card is gated off by default and follows attribution & word-limit rules', () => {
    assert.equal(LANCER_CARD_ENABLED, false);
    assert.match(LANCER_ATTRIBUTION, /Massif Press/);
    const f = PORTFOLIO_DATA.lancerFrame;
    assert.ok(f);
    assert.equal(f.compconUrl, 'https://compcon.app/link/Lancer%20Core%20Book/frame/mf_deaths_head');
    const words = f.paraphrase.trim().split(/\s+/).length;
    assert.ok(words <= 45, `Expected paraphrase <= 45 words, got ${words}`);
    assert.equal(f.howIWork.length, 3);
    assert.equal(f.coreHabit, '');
});

test('NightOpsTiles licensing gate defaults to false and tile map stays inside 128x256 bounds', () => {
    assert.equal(NightOpsTiles.ASSET_LICENSE_CONFIRMED, false);
    assert.equal(NightOpsTiles.getSharedStreetTileset(), null);
    const requiredTiles = [
        'road_asphalt', 'sidewalk_cracked', 'facade_brick', 'facade_shutter',
        'facade_window', 'door_double', 'hvac_unit', 'tire_stack',
        'lamp_red', 'lamp_green', 'manhole_closed', 'purple_terminal',
        'alert_icon', 'glyph_wall_left', 'sign_kanji'
    ];
    requiredTiles.forEach((name) => {
        const t = NightOpsTiles.STREET_TILE_MAP[name];
        assert.ok(t, `Missing tile: ${name}`);
        assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= 128 && t.y + t.h <= 256, `Tile ${name} out of bounds`);
    });
});

test('WarfieldBackdrop maintains exact 16:9 grid, 12fps cadence, and 96-frame seamless wrap', () => {
    assert.equal(WarfieldBackdrop.WIDTH, 320);
    assert.equal(WarfieldBackdrop.HEIGHT, 180);
    assert.equal(WarfieldBackdrop.WIDTH / WarfieldBackdrop.HEIGHT, 16 / 9);
    assert.equal(WarfieldBackdrop.FPS, 12);
    assert.equal(WarfieldBackdrop.LOOP_FRAMES, 96);
    // Verify frame 0 and frame 96 emit identical draw calls (exact seamless loop!)
    const record = (frame) => {
        const calls = [];
        const mockCtx = {
            fillStyle: '',
            imageSmoothingEnabled: true,
            fillRect(x, y, w, h) { calls.push([this.fillStyle, x, y, w, h]); }
        };
        WarfieldBackdrop.renderFrame(mockCtx, frame, { reducedMotion: false, isMobile: false });
        return calls;
    };
    assert.deepEqual(record(0), record(96));
    assert.notDeepEqual(record(0), record(22));
});
