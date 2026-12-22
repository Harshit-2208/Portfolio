'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    PORTFOLIO_DATA,
    getStatusBadgeClass,
    countMergedPRs,
    validateContactForm,
    validatePortfolioData,
    shouldDefaultToRecruiterView,
    buildPersonJsonLd
} = require('../assets/portfolio-data.js');

test('validatePortfolioData accepts the shipped single data source', () => {
    const result = validatePortfolioData(PORTFOLIO_DATA);
    assert.equal(result.valid, true, `Expected valid portfolio data, got: ${result.issues.join('; ')}`);
    assert.ok(PORTFOLIO_DATA.projects.length >= 5);
    assert.equal(PORTFOLIO_DATA.projects.filter((p) => p.flagship).length, 3);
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
    assert.equal(getStatusBadgeClass('[FILL: Merged|Open|Closed]'), 'badge-reviewed');
});

test('countMergedPRs dynamically counts only merged pull requests', () => {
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
});

test('shouldDefaultToRecruiterView respects reduced motion and narrow phones', () => {
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: true, viewportWidth: 1440 }), true);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 360 }), true);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 768 }), false);
    assert.equal(shouldDefaultToRecruiterView({ prefersReducedMotion: false, viewportWidth: 1440 }), false);
});

test('buildPersonJsonLd produces valid Schema.org Person metadata', () => {
    const schema = buildPersonJsonLd(PORTFOLIO_DATA.owner);
    assert.equal(schema['@type'], 'Person');
    assert.equal(schema.name, 'Harshit Kandpal');
    assert.equal(schema.alumniOf.name, 'Newton School of Technology');
    assert.ok(schema.sameAs.includes('https://github.com/Harshit-2208'));
});
