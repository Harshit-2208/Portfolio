#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TARGETS = [
    'index.html',
    'assets/portfolio-data.js',
    'assets/main.js'
];

const FILL_RE = /\[FILL:[^\]]*\]/g;
const findings = [];

for (const relPath of TARGETS) {
    const absPath = path.join(ROOT, relPath);
    if (!fs.existsSync(absPath)) continue;
    const lines = fs.readFileSync(absPath, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
        const matches = line.match(FILL_RE);
        if (matches) {
            matches.forEach((token) => {
                findings.push({ file: relPath, line: idx + 1, token });
            });
        }
    });
}

if (findings.length > 0) {
    console.error(`FAIL: Found ${findings.length} unfinished [FILL: ...] placeholder(s):`);
    findings.forEach((f) => {
        console.error(`  - ${f.file}:${f.line} -> ${f.token}`);
    });
    process.exit(1);
}

console.log('PASS: Zero [FILL: ...] placeholders remain in shipped site files.');
