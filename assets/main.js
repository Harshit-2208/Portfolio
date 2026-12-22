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
            let sfxMuted = true; // SFX OFF by default (Task 9b; session-only state)
            let recruiterMode = shouldDefaultToRecruiterView({
                prefersReducedMotion,
                viewportWidth: window.innerWidth
            });
            const localHour = new Date().getHours();
            // 3-way sky cycle: 'day' (06-16) -> 'sunset' (17-19) -> 'night' (20-05)
            let heroSkyMode = (prefersReducedMotion || recruiterMode)
                ? 'day'
                : (localHour >= 20 || localHour < 6 ? 'night' : (localHour >= 17 ? 'sunset' : 'day'));

            const unlockedAchievements = new Set();
            function unlockAchievement(id, message) {
                if (unlockedAchievements.has(id)) return;
                unlockedAchievements.add(id);
                showToast(message);
            }

            let sharedAudioCtx = null;
            let lastVillagerTapAt = 0;

            /**
             * Synthesizes lightweight retro Minecraft-style villager work sounds via Web Audio API
             * (offline file:// safe, respects sfxMuted, recruiterMode, and prefersReducedMotion).
             * kinds: 'tap' (woody typing/hammer), 'finish' (emerald chime), 'hmm' (villager murmur)
             */
            function playVillagerWorkSfx(kind, workerId = 0) {
                if (prefersReducedMotion || sfxMuted || recruiterMode) return;
                const nowMs = performance.now();
                // Throttle rapid parallel worker taps so 4 workers sound cozy, never noisy
                if (kind === 'tap') {
                    if (nowMs - lastVillagerTapAt < 110) return;
                    lastVillagerTapAt = nowMs;
                }
                try {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    if (!sharedAudioCtx) sharedAudioCtx = new AC();
                    if (sharedAudioCtx.state === 'suspended') {
                        sharedAudioCtx.resume().catch(() => {});
                    }
                    const t = sharedAudioCtx.currentTime;

                    if (kind === 'tap') {
                        const osc = sharedAudioCtx.createOscillator();
                        const gain = sharedAudioCtx.createGain();
                        osc.type = 'triangle';
                        const baseFreq = 210 + (workerId % 6) * 24 + Math.random() * 20;
                        osc.frequency.setValueAtTime(baseFreq, t);
                        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, t + 0.045);
                        gain.gain.setValueAtTime(0.055, t);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
                        osc.connect(gain);
                        gain.connect(sharedAudioCtx.destination);
                        osc.start(t);
                        osc.stop(t + 0.055);
                    } else if (kind === 'finish') {
                        [523.25, 783.99].forEach((freq, idx) => {
                            const osc = sharedAudioCtx.createOscillator();
                            const gain = sharedAudioCtx.createGain();
                            const start = t + idx * 0.07;
                            osc.type = 'triangle';
                            osc.frequency.setValueAtTime(freq, start);
                            gain.gain.setValueAtTime(0.07, start);
                            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
                            osc.connect(gain);
                            gain.connect(sharedAudioCtx.destination);
                            osc.start(start);
                            osc.stop(start + 0.15);
                        });
                    } else if (kind === 'hmm') {
                        const osc = sharedAudioCtx.createOscillator();
                        const filter = sharedAudioCtx.createBiquadFilter();
                        const gain = sharedAudioCtx.createGain();
                        osc.type = 'sawtooth';
                        filter.type = 'lowpass';
                        filter.frequency.setValueAtTime(580, t);
                        osc.frequency.setValueAtTime(168, t);
                        osc.frequency.linearRampToValueAtTime(142, t + 0.14);
                        gain.gain.setValueAtTime(0.001, t);
                        gain.gain.linearRampToValueAtTime(0.06, t + 0.025);
                        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
                        osc.connect(filter);
                        filter.connect(gain);
                        gain.connect(sharedAudioCtx.destination);
                        osc.start(t);
                        osc.stop(t + 0.18);
                    }
                } catch (_) {
                    // AudioContext may be blocked before user gesture
                }
            }

            function setupSfxMuteToggle() {
                const btn = document.getElementById('sfx-mute-btn');
                const iconOn = document.getElementById('sfx-icon-on');
                const iconOff = document.getElementById('sfx-icon-off');
                if (!btn) return;
                function syncSfxUi() {
                    const effectiveMuted = sfxMuted || recruiterMode;
                    btn.setAttribute('aria-pressed', String(effectiveMuted));
                    btn.setAttribute('aria-label', effectiveMuted ? 'Unmute block sound effects' : 'Mute block sound effects');
                    btn.classList.toggle('sfx-live', !effectiveMuted);
                    if (iconOn) iconOn.classList.toggle('hidden', effectiveMuted);
                    if (iconOff) iconOff.classList.toggle('hidden', !effectiveMuted);
                }
                syncSfxUi();
                btn.addEventListener('click', () => {
                    sfxMuted = !sfxMuted;
                    syncSfxUi();
                    if (!sfxMuted) playVillagerWorkSfx('finish');
                    showToast(sfxMuted ? 'BLOCK SFX MUTED' : 'VILLAGER & BLOCK SFX ON');
                });
            }

            const viewModeListeners = [];
            function onViewModeChange(fn) {
                viewModeListeners.push(fn);
            }

            /**
             * Integer DPR-aware canvas controller helper: pauses rAF when offscreen,
             * when document is hidden, or in Recruiter View, and resumes cleanly.
             */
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
                    if (isRecruiter) {
                        stop();
                    } else if (prefersReducedMotion) {
                        onFrame(0, performance.now());
                    } else {
                        start();
                    }
                });

                return { start, stop, renderOnce: () => onFrame(0, performance.now()) };
            }

            const T3_NEXORA_DEMO_URL = PORTFOLIO_DATA.t3NexoraUrls.alias;
            const T3_NEXORA_CURRENT_URL = PORTFOLIO_DATA.t3NexoraUrls.current;
            const FORM_ENDPOINT = PORTFOLIO_DATA.owner.formEndpoint;
            const OSS_CONTRIBUTIONS = PORTFOLIO_DATA.openSource;

            function getT3NexoraDemoUrl() {
                return T3_NEXORA_DEMO_URL.startsWith('http') ? T3_NEXORA_DEMO_URL : T3_NEXORA_CURRENT_URL;
            }

            function resolveProjectLiveUrl(project) {
                if (project.liveUrlKey === 't3-nexora') return getT3NexoraDemoUrl();
                return project.liveUrl || '';
            }

            function syncPersonJsonLd() {
                const el = document.getElementById('person-jsonld');
                if (!el) return;
                el.textContent = JSON.stringify(buildPersonJsonLd(PORTFOLIO_DATA.owner), null, 2);
            }

            function renderRecruiterSummary() {
                const host = document.getElementById('recruiter-summary-content');
                if (!host) return;
                const { owner, projects, openSource } = PORTFOLIO_DATA;
                const flagships = projects.filter((p) => p.flagship).slice(0, 3);
                const mergedCount = countMergedPRs(openSource);

                const flagshipHtml = flagships.map((p) => {
                    const live = resolveProjectLiveUrl(p);
                    return `
                        <article class="border-2 border-[#222924] bg-[#fffdf8] p-4">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <h3 class="font-bold text-base text-[#1e2420]">${p.title}</h3>
                                <span class="font-mono-meta border border-[#222924] bg-[#ece5d5] px-2 py-0.5 text-xs font-bold">${p.status}</span>
                            </div>
                            <p class="mt-1.5 text-sm text-[#2d3530]">${p.summary}</p>
                            <p class="mt-1.5 text-xs font-semibold text-[#455049]">Outcome: ${p.outcome}</p>
                            <div class="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold">
                                <a href="#project/${p.slug}" data-case-study="${p.slug}" class="underline underline-offset-4 text-[#3f7e2a]">Read Case Study →</a>
                                ${live ? `<a href="${live}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 text-[#075985]">Live Demo ↗</a>` : ''}
                                ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 text-[#1e2420]">Repo ↗</a>` : ''}
                            </div>
                        </article>
                    `;
                }).join('');

                const prHtml = openSource.pullRequests.map((pr) => `
                    <li class="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[#222924]/20 last:border-b-0">
                        <div>
                            <a href="${pr.items[0].url}" target="_blank" rel="noopener noreferrer" class="font-bold text-sm text-[#1e2420] underline underline-offset-4">${pr.repo} — ${pr.items[0].label}</a>
                            <p class="text-xs text-[#455049] mt-0.5">${pr.summary}</p>
                        </div>
                        <span class="${getStatusBadgeClass(pr.status)} px-2.5 py-0.5 text-xs font-bold uppercase">${pr.status}</span>
                    </li>
                `).join('');

                host.innerHTML = `
                    <div class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#222924] pb-5">
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="font-mono-meta inline-block border-2 border-[#222924] bg-[#ffd84d] px-2.5 py-0.5 text-xs font-bold uppercase">Recruiter View • Fast Text Summary</span>
                                <span class="font-mono-meta inline-block border border-[#222924] bg-[#dcfce7] px-2 py-0.5 text-xs font-bold text-[#14532d]">Last updated: ${owner.lastUpdated || 'Dec 2026'}</span>
                            </div>
                            <h2 class="mt-2 text-2xl sm:text-3xl font-bold text-[#1e2420]">${owner.name}</h2>
                            <p class="mt-1 text-sm sm:text-base text-[#2d3530]">${owner.valueProposition}</p>
                            <p class="mt-1 text-xs font-semibold text-[#556058]">${owner.role} • ${owner.university} (${owner.cohort}) • ${owner.availability || ''}</p>
                        </div>
                        <button type="button" data-toggle-view-mode class="btn-wood px-4 py-2 text-xs uppercase tracking-wider">
                            Switch to Interactive View
                        </button>
                    </div>

                    <div class="mt-5 flex flex-wrap items-center gap-3 text-xs font-bold">
                        <a href="${owner.resumeUrl}" target="_blank" rel="noopener noreferrer" class="btn-grass px-4 py-2 uppercase">Resume (PDF) ↗</a>
                        <a href="mailto:${owner.email}" class="btn-stone px-4 py-2">${owner.email}</a>
                        <a href="${owner.github}" target="_blank" rel="noopener noreferrer" class="btn-stone px-4 py-2">GitHub (${owner.githubHandle}) ↗</a>
                        <a href="${owner.linkedin}" target="_blank" rel="noopener noreferrer" class="btn-stone px-4 py-2">LinkedIn ↗</a>
                    </div>

                    <div class="mt-7">
                        <h2 class="font-mono-meta text-xs font-bold uppercase tracking-widest text-[#556058] mb-3">Flagship Projects (3)</h2>
                        <div class="grid gap-4 md:grid-cols-3">${flagshipHtml}</div>
                    </div>

                    <div class="mt-7">
                        <div class="flex items-center justify-between mb-2">
                            <h2 class="font-mono-meta text-xs font-bold uppercase tracking-widest text-[#556058]">Open-Source Pull Requests</h2>
                            <span class="badge-merged px-2.5 py-0.5 text-xs font-bold">${mergedCount} Merged PR${mergedCount === 1 ? '' : 's'}</span>
                        </div>
                        <ul class="border-2 border-[#222924] bg-[#f6f2e8] px-4 py-2">${prHtml}</ul>
                    </div>
                `;
            }

            function setupViewModeToggle() {
                const navBtn = document.getElementById('view-mode-btn');

                function syncViewMode(announce = false) {
                    document.body.classList.toggle('recruiter-mode', recruiterMode);
                    document.body.classList.toggle('recruiter-view', recruiterMode);
                    const nextLabel = recruiterMode ? 'Interactive view' : 'Recruiter view';
                    if (navBtn) {
                        navBtn.textContent = nextLabel;
                        navBtn.setAttribute('aria-pressed', String(recruiterMode));
                    }
                    viewModeListeners.forEach((fn) => fn(recruiterMode));
                    if (!recruiterMode) {
                        // Re-measure canvases that were hidden during Recruiter mode
                        window.dispatchEvent(new Event('resize'));
                    }
                    if (announce) {
                        showToast(recruiterMode ? 'RECRUITER VIEW ENABLED' : 'INTERACTIVE PIXEL VIEW ENABLED');
                    }
                }

                function toggleMode() {
                    recruiterMode = !recruiterMode;
                    syncViewMode(true);
                }

                renderRecruiterSummary();
                syncViewMode(false);

                if (navBtn) navBtn.addEventListener('click', toggleMode);
                document.addEventListener('click', (e) => {
                    const t = e.target.closest('[data-toggle-view-mode]');
                    if (t) toggleMode();
                });
            }

            function renderProjectsGrid() {
                const grid = document.getElementById('projects-grid');
                if (!grid) return;

                const themeStyles = {
                    purple: { bg: '#f3e8ff', text: '#581c87', border: '#6b21a8' },
                    sky: { bg: '#e0f2fe', text: '#0c4a6e', border: '#075985' },
                    amber: { bg: '#fef3c7', text: '#92400e', border: '#92400e' },
                    green: { bg: '#dcfce7', text: '#14532d', border: '#166534' }
                };

                function interactiveDemoMarkup(kind) {
                    if (kind === 'spamguard') {
                        return `
                            <div class="mt-4 border-2 border-[#222924] bg-[#f6f2e8] p-3 interactive-only">
                                <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase text-[#556058]">
                                    <span>Interactive Preview // Try a Sample Email</span>
                                    <span id="spam-verdict" class="border border-[#222924] bg-[#fee2e2] px-2 py-0.5 text-[#991b1b]">96% PHISHING RISK</span>
                                </div>
                                <div class="risk-meter-track" aria-hidden="true">
                                    <div id="spam-meter-fill" class="risk-meter-fill" style="width:96%;background-color:#dc2626;"></div>
                                </div>
                                <div class="mt-2 flex flex-wrap gap-1.5 text-xs">
                                    <button type="button" data-spam-sample="phish" class="spam-sample-btn slot-btn selected px-2.5 py-1 font-bold">Urgent Bank Verify</button>
                                    <button type="button" data-spam-sample="promo" class="spam-sample-btn slot-btn px-2.5 py-1 font-bold">Free Crypto Drop</button>
                                    <button type="button" data-spam-sample="safe" class="spam-sample-btn slot-btn px-2.5 py-1 font-bold">PR Review Note</button>
                                </div>
                                <p id="spam-reason" class="mt-2 text-xs text-[#2d3530]">Flags: urgency trigger ("24 hours"), mismatched reply-to domain, credential lure.</p>
                            </div>
                        `;
                    }
                    if (kind === 'touchdown') {
                        return `
                            <div class="mt-4 border-2 border-[#222924] bg-[#f6f2e8] p-3 interactive-only">
                                <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#556058]">
                                    <span class="uppercase">Interactive Preview // Gravity Presets</span>
                                    <span id="gravity-readout" class="font-mono-meta border border-[#222924] bg-[#e0f2fe] px-2 py-0.5 text-[#0c4a6e]">g = 9.81 m/s² • ζ = 0.42</span>
                                </div>
                                <canvas id="touchdown-wave" class="wave-canvas" width="240" height="44" aria-hidden="true"></canvas>
                                <div class="mt-2 flex flex-wrap gap-1.5 text-xs">
                                    <button type="button" data-gravity="earth" class="gravity-btn slot-btn selected px-2.5 py-1 font-bold">Earth</button>
                                    <button type="button" data-gravity="moon" class="gravity-btn slot-btn px-2.5 py-1 font-bold">Moon</button>
                                    <button type="button" data-gravity="mars" class="gravity-btn slot-btn px-2.5 py-1 font-bold">Mars</button>
                                </div>
                                <p id="gravity-note" class="mt-2 text-xs text-[#2d3530]">Fast compression, damped bounce</p>
                            </div>
                        `;
                    }
                    return '';
                }

                function cartridgeSpriteSvg(slug) {
                    const vehicleMap = {
                        touchdown: 'lander',
                        'llm-pipeline-explorer': 'datatrain',
                        'llm-playground': 'mailtruck',
                        't3-nexora': 'lander',
                        portfolio: 'cart'
                    };
                    const vehicle = vehicleMap[slug] || 'cart';
                    return `<span class="card-hover-vehicle" data-vehicle="${vehicle}" aria-hidden="true"></span>`;
                }

                grid.innerHTML = PORTFOLIO_DATA.projects.map((p, idx) => {
                    const th = themeStyles[p.bannerTheme] || themeStyles.sky;
                    const liveUrl = resolveProjectLiveUrl(p);
                    const thumbHtml = p.previewImage
                        ? `<div class="project-thumb mb-4">
                               <img src="${p.previewImage}" width="800" height="450" alt="${p.previewAlt}" loading="lazy" decoding="async" />
                               ${p.previewNote ? `<span class="sr-only">${p.previewNote}</span>` : ''}
                           </div>`
                        : '';
                    const metricsHtml = p.metrics && p.metrics.length
                        ? `<div class="metric-strip">${p.metrics.map((m) => `
                            <div class="metric-cell">
                                <span class="font-pixel text-base font-bold" style="color:${m.color}">${m.value}</span>
                                <span class="font-mono-meta block text-xs font-semibold text-[#556058]">${m.label}</span>
                            </div>`).join('')}</div>`
                        : '';
                    const stackHtml = p.stack.map((tech) =>
                        `<span class="border-2 border-[#222924] bg-[#ece5d5] px-2 py-0.5">${tech}</span>`
                    ).join('');

                    return `
                        <article id="project-card-${p.slug}" class="pixel-card cartridge-card project-card flex flex-col justify-between p-5 sm:p-6"
                            data-category="${p.category}" data-project-slug="${p.slug}">
                            <div>
                                <div class="cartridge-grip">
                                    <span class="inline-flex items-center gap-2">${cartridgeSpriteSvg(p.slug)}<span>CART // 0${idx + 1} • ${p.categoryLabel}</span></span>
                                    <span class="border border-[#222924] bg-[#fffdf8] px-2 py-0.5 uppercase">${p.status}</span>
                                </div>

                                <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-2 border-[#222924] px-3 py-2 text-xs font-bold"
                                    style="background-color:${th.bg};color:${th.text}">
                                    <span>★ ${p.bannerText}</span>
                                </div>

                                ${thumbHtml}

                                <h3 class="font-pixel text-xl font-bold text-[#1e2420]">${p.title}</h3>
                                <p class="body-prose mt-2 text-sm leading-relaxed">${p.summary}</p>
                                ${metricsHtml}
                                ${interactiveDemoMarkup(p.interactiveDemo)}
                            </div>

                            <div class="mt-5 space-y-3">
                                <div class="font-mono-meta flex flex-wrap gap-1.5 text-xs font-bold">${stackHtml}</div>
                                <div class="flex flex-wrap items-center gap-2.5 border-t-2 border-dashed border-[#222924]/30 pt-3 text-xs font-bold">
                                    <a href="#project/${p.slug}" data-case-study="${p.slug}" class="btn-wood px-3 py-1.5 text-xs">
                                        Read Case Study &rarr;
                                    </a>
                                    ${liveUrl ? `<a href="${liveUrl}" ${p.liveUrlKey ? `data-demo-key="${p.liveUrlKey}"` : ''} target="_blank" rel="noopener noreferrer" class="btn-grass px-3 py-1.5 text-xs">Live Demo ↗</a>` : ''}
                                    ${p.repoUrl ? `<a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="btn-stone px-3 py-1.5 text-xs">View Code ↗</a>` : ''}
                                </div>
                            </div>
                        </article>
                    `;
                }).join('');

                const countEl = document.getElementById('hero-project-count');
                if (countEl) countEl.textContent = String(PORTFOLIO_DATA.projects.length);
            }

            function renderOssRow(entry) {
                const linksHtml = entry.items.map((item) => {
                    const cls = item.primary
                        ? 'border-2 border-[#222924] bg-[#e0f2fe] px-2 py-0.5 text-xs font-bold text-[#0c4a6e] hover:bg-[#bae6fd]'
                        : 'border-2 border-[#222924] bg-[#f6f2e8] px-2 py-0.5 text-xs font-bold text-[#455049] hover:bg-[#fef3c7]';
                    return `<a href="${item.url}" target="_blank" rel="noopener noreferrer" class="${cls}">${item.label}</a>`;
                }).join('');

                return `
                    <div class="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center hover:bg-[#fef9e7] transition-colors">
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <a href="${entry.repoUrl}" target="_blank" rel="noopener noreferrer"
                                    class="font-bold text-sm text-[#1e2420] hover:text-[#3f7e2a] underline decoration-2 underline-offset-4">
                                    ${entry.repo}
                                </a>
                                ${linksHtml}
                                ${entry.date ? `<span class="font-mono-meta text-xs font-semibold text-[#556058]">${entry.date}</span>` : ''}
                            </div>
                            ${entry.title ? `<p class="mt-1 text-xs font-bold text-[#1e2420]">${entry.title}</p>` : ''}
                            <p class="mt-1 text-xs text-[#455049]">${entry.summary}</p>
                        </div>
                        <span class="${getStatusBadgeClass(entry.status)} px-2.5 py-1 text-xs font-bold uppercase tracking-wider w-fit shrink-0">
                            ${entry.status}
                        </span>
                    </div>
                `;
            }

            function renderOpenSourceSection() {
                const prsEl = document.getElementById('oss-prs-list');
                const triageEl = document.getElementById('oss-triage-list');
                const courseworkEl = document.getElementById('oss-coursework-row');
                const timelineEl = document.getElementById('oss-timeline');

                if (prsEl) prsEl.innerHTML = OSS_CONTRIBUTIONS.pullRequests.map(renderOssRow).join('');
                if (triageEl) triageEl.innerHTML = OSS_CONTRIBUTIONS.triageAndIssues.map(renderOssRow).join('');

                // Computed Merged PRs counter (never hardcoded)
                const mergedCount = countMergedPRs(OSS_CONTRIBUTIONS);
                const heroMerged = document.getElementById('hero-merged-prs');
                const ossBadge = document.getElementById('oss-merged-badge');
                if (heroMerged) heroMerged.textContent = String(mergedCount);
                if (ossBadge) ossBadge.textContent = `${mergedCount} Merged PR${mergedCount === 1 ? '' : 's'}`;

                if (courseworkEl && OSS_CONTRIBUTIONS.coursework) {
                    const cw = OSS_CONTRIBUTIONS.coursework;
                    courseworkEl.innerHTML = `
                        <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
                            <span class="border-2 border-[#222924] bg-[#ffd84d] px-2 py-0.5 uppercase">Coursework</span>
                            <a href="${cw.repoUrl}" target="_blank" rel="noopener noreferrer"
                                class="text-[#1e2420] hover:text-[#3f7e2a] underline underline-offset-4">${cw.repo}</a>
                            <a href="${cw.branchUrl}" target="_blank" rel="noopener noreferrer"
                                class="border-2 border-[#222924] bg-white px-2 py-0.5">branch: ${cw.branch} ↗</a>
                        </div>
                        <span class="text-xs font-semibold text-[#556058]">Tasks ${cw.tasks}</span>
                    `;
                }

                // Pixel contribution timeline built from the same OSS data
                if (timelineEl) {
                    const allEntries = [
                        ...OSS_CONTRIBUTIONS.pullRequests.map((e) => ({ ...e, kind: 'PR' })),
                        ...OSS_CONTRIBUTIONS.triageAndIssues.map((e) => ({ ...e, kind: 'Issue' }))
                    ];
                    timelineEl.innerHTML = allEntries.map((e) => {
                        const s = String(e.status || '').toLowerCase();
                        const fillColor = s === 'merged' ? '#7e22ce' : (s === 'open' ? '#3f7e2a' : '#64748b');
                        const barWidth = e.kind === 'PR' ? '85%' : '52%';
                        return `
                            <div class="oss-timeline-row">
                                <span class="font-bold text-[#556058]">${e.date || 'TBD'}</span>
                                <div>
                                    <div class="flex items-center justify-between gap-2 mb-1">
                                        <span class="font-bold text-[#1e2420]">${e.repo} (${e.kind})</span>
                                        <span class="text-[#556058]">${e.status}</span>
                                    </div>
                                    <div class="oss-timeline-bar" aria-hidden="true">
                                        <span class="oss-timeline-fill" style="width:${barWidth};background-color:${fillColor}"></span>
                                    </div>
                                </div>
                                <a href="${e.items[0].url}" target="_blank" rel="noopener noreferrer"
                                    class="underline underline-offset-4 font-bold text-[#075985] whitespace-nowrap">
                                    ${e.items[0].label}
                                </a>
                            </div>
                        `;
                    }).join('');
                }
            }

            function renderProofAndAbout() {
                const badgeEl = document.getElementById('about-draft-badge');
                const copyEl = document.getElementById('about-human-copy');
                const proofEl = document.getElementById('proof-grid');

                if (badgeEl && PORTFOLIO_DATA.aboutDraft) {
                    badgeEl.textContent = PORTFOLIO_DATA.aboutDraft.badge;
                }
                if (copyEl && PORTFOLIO_DATA.aboutDraft) {
                    copyEl.innerHTML = PORTFOLIO_DATA.aboutDraft.paragraphs
                        .map((para) => `<p>${para}</p>`)
                        .join('');
                }
                if (proofEl && Array.isArray(PORTFOLIO_DATA.proof)) {
                    proofEl.innerHTML = PORTFOLIO_DATA.proof.map((item) => `
                        <div class="pixel-card p-4 flex flex-col justify-between">
                            <div>
                                <span class="font-mono-meta inline-block border-2 border-[#222924] bg-[#ffd84d] px-2 py-0.5 text-xs font-bold uppercase">${item.kind}</span>
                                <h4 class="mt-2 font-bold text-sm text-[#1e2420]">${item.title}</h4>
                                <p class="mt-1 text-xs leading-relaxed text-[#455049]">${item.detail}</p>
                            </div>
                            <a href="${item.linkUrl}" target="_blank" rel="noopener noreferrer"
                                class="mt-3 inline-block text-xs font-bold text-[#3f7e2a] underline underline-offset-4">
                                ${item.linkLabel}
                            </a>
                        </div>
                    `).join('');
                }
            }

            function hydrateDemoLinks() {
                const url = getT3NexoraDemoUrl();
                document.querySelectorAll('[data-demo-key="t3-nexora"]').forEach((a) => {
                    a.setAttribute('href', url);
                });
            }

            /* -----------------------------------------------------------------------
               1. TOAST & CLIPBOARD HELPERS
               ----------------------------------------------------------------------- */
            let toastTimer;
            function showToast(msg) {
                const toast = document.getElementById('toast');
                const label = document.getElementById('toast-message');
                if (!toast || !label) return;
                label.textContent = msg;
                toast.classList.add('show');
                clearTimeout(toastTimer);
                toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
            }

            function copyText(text, successMsg) {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(
                        () => showToast(successMsg),
                        () => fallbackCopy(text, successMsg)
                    );
                } else {
                    fallbackCopy(text, successMsg);
                }
            }

            function fallbackCopy(text, successMsg) {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'absolute';
                ta.style.left = '-9999px';
                document.body.appendChild(ta);
                ta.select();
                try {
                    document.execCommand('copy');
                    showToast(successMsg);
                } catch (e) {
                    showToast('Copy failed — please select manually.');
                } finally {
                    document.body.removeChild(ta);
                }
            }

            /* -----------------------------------------------------------------------
               2. ANIMATED SUNLIT / STARRY NIGHT PIXEL VALLEY HERO CANVAS
               ----------------------------------------------------------------------- */
            function initHeroValley() {
                const canvas = document.getElementById('valley-canvas');
                const container = document.getElementById('hero-valley');
                if (!canvas || !container) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const PIXEL = 4; // Unified 4px logical pixel grid across hero scene
                let cols = 0;
                let rows = 0;
                let intScale = 2;

                // Subtle pointer tracking & CTA hover-wave state for Pixel Harshit
                let pointerNormX = 0.5;
                let pointerNormY = 0.5;
                let isContactHovered = false;

                container.addEventListener('pointermove', (e) => {
                    const rect = container.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0) {
                        pointerNormX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        pointerNormY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                    }
                }, { passive: true });

                const contactCta = document.getElementById('hero-contact-cta');
                if (contactCta) {
                    const startWave = () => { isContactHovered = true; };
                    const stopWave = () => { isContactHovered = false; };
                    contactCta.addEventListener('mouseenter', startWave);
                    contactCta.addEventListener('mouseleave', stopWave);
                    contactCta.addEventListener('focus', startWave);
                    contactCta.addEventListener('blur', stopWave);
                }

                // Multi-speed clouds across 2 depth layers (far slower, near faster)
                const clouds = [
                    { x: 18, y: 14, w: 22, speed: 0.7, far: true },
                    { x: 96, y: 22, w: 28, speed: 0.55, far: true },
                    { x: 185, y: 12, w: 20, speed: 0.85, far: true },
                    { x: 48, y: 28, w: 30, speed: 1.45, far: false },
                    { x: 150, y: 20, w: 26, speed: 1.2, far: false }
                ];

                // Deterministic starry night sky stars, 2-frame pixel birds & breeze leaves
                const stars = Array.from({ length: 42 }, (_, i) => ({
                    rx: ((i * 73 + 19) % 100) / 100,
                    ry: ((i * 41 + 7) % 52) / 100,
                    phase: i * 0.7,
                    big: i % 5 === 0
                }));

                const birds = [
                    { x: 24, y: 20, speed: 5.5, phase: 0 },
                    { x: 34, y: 24, speed: 5.2, phase: 1.4 },
                    { x: 112, y: 15, speed: 4.4, phase: 2.8 }
                ];

                const leaves = Array.from({ length: 12 }, (_, i) => ({
                    x: (i * 23) % 180,
                    y: (i * 11) % 60,
                    vx: 3.2 + (i % 3) * 1.1,
                    vy: 1.4 + (i % 2) * 0.7,
                    phase: i * 0.9
                }));

                function resize() {
                    const rect = container.getBoundingClientRect();
                    intScale = Math.max(2, Math.min(3, Math.round(window.devicePixelRatio || 2)));
                    cols = Math.max(96, Math.ceil(rect.width / PIXEL));
                    rows = Math.max(76, Math.ceil(rect.height / PIXEL));
                    canvas.width = cols * intScale;
                    canvas.height = rows * intScale;
                    ctx.setTransform(intScale, 0, 0, intScale, 0, 0);
                    ctx.imageSmoothingEnabled = false;
                }
                resize();
                window.addEventListener('resize', () => {
                    resize();
                    if (prefersReducedMotion) valleyLoop.renderOnce();
                }, { passive: true });

                function px(x, y, w, h, color) {
                    ctx.fillStyle = color;
                    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
                }

                // Deterministic integer hash for zero-flicker pixel textures (grass, pebbles, flowers)
                function hash2(a, b) {
                    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
                    return n - Math.floor(n);
                }

                // Stepped, hard-edged pixel octagon / ring (strictly on-grid, no soft blur)
                function drawSteppedCircle(cx, cy, r, color) {
                    ctx.fillStyle = color;
                    const r2 = r * r;
                    for (let dy = -r; dy <= r; dy++) {
                        for (let dx = -r; dx <= r; dx++) {
                            if (dx * dx + dy * dy <= r2 + r * 0.45) {
                                ctx.fillRect(Math.floor(cx + dx), Math.floor(cy + dy), 1, 1);
                            }
                        }
                    }
                }

                function drawSkyDither(night) {
                    const band1 = Math.floor(rows * 0.28);
                    const band2 = Math.floor(rows * 0.56);
                    const c1 = night ? 'rgba(23, 37, 84, 0.45)' : 'rgba(147, 212, 238, 0.35)';
                    const c2 = night ? 'rgba(46, 42, 110, 0.4)' : 'rgba(216, 241, 250, 0.4)';
                    for (let x = 0; x < cols; x += 2) {
                        px(x, band1, 1, 1, c1);
                        px(x + 1, band1 + 1, 1, 1, c1);
                        px(x, band1 + 2, 1, 1, c1);
                        px(x, band2, 1, 1, c2);
                        px(x + 1, band2 + 1, 1, 1, c2);
                    }
                }

                function drawCloud(cx, cy, w, night, far) {
                    const topCol = night
                        ? (far ? '#1e293b' : '#334155')
                        : (far ? 'rgba(255, 255, 255, 0.72)' : '#ffffff');
                    const midCol = night
                        ? (far ? '#172033' : '#263449')
                        : (far ? 'rgba(232, 246, 252, 0.72)' : '#f2fafe');
                    const shadeCol = night ? '#0f172a' : '#c9e6f5';

                    px(cx, cy, w, 3, topCol);
                    px(cx + 3, cy - 2, w - 6, 2, topCol);
                    px(cx + 6, cy - 4, Math.max(6, w - 12), 2, topCol);
                    px(cx + 1, cy + 3, w - 2, 1, midCol);
                    // Pixel-dithered cloud underside
                    for (let i = 2; i < w - 2; i += 2) {
                        px(cx + i, cy + 4, 1, 1, shadeCol);
                    }
                }

                function drawTree(tx, groundY, tall, night) {
                    const h = tall ? 16 : 12;
                    const trunk = night ? '#3b2416' : '#7d491c';
                    const trunkHi = night ? '#523421' : '#9c5f29';
                    const leafDark = night ? '#143326' : '#3f7e2a';
                    const leafMid = night ? '#1e4d38' : '#5aa83c';
                    const leafHi = night ? '#2e6b4f' : '#78c850';

                    px(tx, groundY - 6, 3, 6, trunk);
                    px(tx, groundY - 6, 1, 6, trunkHi);
                    px(tx - 5, groundY - h + 4, 13, 5, leafDark);
                    px(tx - 4, groundY - h + 1, 11, 4, leafMid);
                    px(tx - 2, groundY - h - 1, 7, 3, leafHi);
                    // Pixel leaf texture accents
                    px(tx - 3, groundY - h + 5, 1, 1, leafMid);
                    px(tx + 4, groundY - h + 6, 1, 1, leafMid);
                    px(tx + 1, groundY - h + 2, 1, 1, leafHi);
                }

                function drawWindmill(wx, groundY, angle, night) {
                    const wall = night ? '#94a3b8' : '#f6f2e8';
                    const wallShade = night ? '#64748b' : '#e2d9c5';
                    const outline = night ? '#0f172a' : '#222924';
                    const roof = night ? '#5c3419' : '#b87634';
                    const roofTop = night ? '#3d210e' : '#7d491c';
                    const sail = night ? '#cbd5e1' : '#fffdf8';

                    // Tower body
                    px(wx - 6, groundY - 21, 13, 21, wall);
                    px(wx - 5, groundY - 28, 11, 7, wallShade);
                    px(wx - 6, groundY - 21, 1, 21, outline);
                    px(wx + 7, groundY - 21, 1, 21, outline);
                    // Roof
                    px(wx - 6, groundY - 31, 13, 3, roof);
                    px(wx - 3, groundY - 34, 7, 3, roofTop);
                    // Door
                    px(wx - 2, groundY - 8, 5, 8, roofTop);
                    px(wx - 1, groundY - 7, 3, 7, roof);
                    // Window (lit warm amber at night, sky blue in daytime)
                    if (night) {
                        px(wx - 3, groundY - 19, 7, 7, 'rgba(251, 191, 36, 0.25)');
                        px(wx - 2, groundY - 18, 5, 5, '#fbbf24');
                        px(wx - 1, groundY - 17, 3, 3, '#fef08a');
                    } else {
                        px(wx - 2, groundY - 18, 5, 5, '#7ec8e3');
                        px(wx - 2, groundY - 18, 2, 2, '#bae6fd');
                    }
                    px(wx, groundY - 18, 1, 5, outline);
                    px(wx - 2, groundY - 16, 5, 1, outline);

                    // Rotating pixel blades
                    const hubX = wx + 0.5;
                    const hubY = groundY - 25;
                    for (let b = 0; b < 4; b++) {
                        const a = angle + (b * Math.PI) / 2;
                        for (let r = 2; r <= 18; r++) {
                            const bx = hubX + Math.cos(a) * r;
                            const by = hubY + Math.sin(a) * r;
                            px(bx, by, 1, 1, '#4a290f');
                            if (r >= 5) {
                                const sx = bx - Math.sin(a) * 2.1;
                                const sy = by + Math.cos(a) * 2.1;
                                px(sx, sy, 2, 2, sail);
                            }
                        }
                    }
                    px(hubX - 1, hubY - 1, 3, 3, '#4a290f');
                }

                function drawMobileWindmill(wx, groundY, angle, night) {
                    const wall = night ? '#94a3b8' : '#f6f2e8';
                    const roof = night ? '#5c3419' : '#b87634';
                    const sail = night ? '#cbd5e1' : '#fffdf8';

                    px(wx - 4, groundY - 15, 9, 15, wall);
                    px(wx - 3, groundY - 19, 7, 4, night ? '#64748b' : '#ece5d5');
                    px(wx - 4, groundY - 21, 9, 2, roof);
                    px(wx - 1, groundY - 6, 3, 6, '#7d491c');
                    px(wx - 1, groundY - 13, 3, 3, night ? '#fbbf24' : '#7ec8e3');
                    const hubX = wx + 0.5;
                    const hubY = groundY - 16;
                    for (let b = 0; b < 4; b++) {
                        const a = angle + (b * Math.PI) / 2;
                        for (let r = 2; r <= 11; r++) {
                            const bx = hubX + Math.cos(a) * r;
                            const by = hubY + Math.sin(a) * r;
                            px(bx, by, 1, 1, '#4a290f');
                            if (r >= 4) {
                                px(bx - Math.sin(a) * 1.6, by + Math.cos(a) * 1.6, 2, 2, sail);
                            }
                        }
                    }
                    px(hubX - 1, hubY - 1, 2, 2, '#4a290f');
                }

                function drawPixelHarshit(hx, groundY, t, night) {
                    const bob = isContactHovered
                        ? (Math.sin(t * 10) > 0 ? -1 : 0)
                        : (Math.sin(t * 3.2) > 0.45 ? -1 : 0);
                    const y = groundY + bob;

                    // Idle blink every ~3.4s for 140ms
                    const blinkCycle = t % 3.4;
                    const isBlinking = !prefersReducedMotion && blinkCycle > 3.26;

                    // Subtle cursor gaze offset (-1, 0, or +1 logical pixel)
                    const charNormX = hx / Math.max(1, cols);
                    const dx = pointerNormX - charNormX;
                    const gazeX = dx < -0.1 ? -1 : (dx > 0.1 ? 1 : 0);

                    const hoodie = night ? '#275c38' : '#3f7e2a';
                    const hoodieHi = night ? '#489962' : '#78c850';

                    // Shadow
                    px(hx - 3, groundY, 9, 1, 'rgba(15,23,42,0.38)');
                    // Boots & pants
                    px(hx - 2, y - 3, 3, 3, '#222924');
                    px(hx + 2, y - 3, 3, 3, '#222924');
                    px(hx - 2, y - 7, 7, 4, '#334155');
                    // Hoodie (forest green)
                    px(hx - 2, y - 13, 7, 6, hoodie);
                    px(hx, y - 12, 3, 3, hoodieHi);
                    // Left idle arm
                    px(hx - 4, y - 12, 2, 4, hoodie);
                    px(hx - 4, y - 8, 2, 2, '#f5c6a5');
                    // Right arm: waves energetically when hovering "GET IN TOUCH"
                    if (isContactHovered && !prefersReducedMotion) {
                        const waveUp = Math.sin(t * 12) > 0;
                        px(hx + 5, waveUp ? y - 16 : y - 14, 2, 4, hoodie);
                        px(hx + 5, waveUp ? y - 18 : y - 15, 2, 2, '#f5c6a5');
                        // Tiny pixel emerald greeting sparkle
                        px(hx + 8, waveUp ? y - 20 : y - 18, 2, 2, '#ffd84d');
                        px(hx + 8, waveUp ? y - 19 : y - 17, 1, 1, '#fffdf8');
                    } else {
                        const idleWave = Math.sin(t * 4) > 0.55 ? y - 14 : y - 12;
                        px(hx + 5, idleWave, 2, 3, hoodie);
                        px(hx + 5, idleWave + 2, 2, 2, '#f5c6a5');
                    }
                    // Head & hair
                    px(hx - 2, y - 19, 7, 6, '#f5c6a5');
                    px(hx - 2, y - 22, 7, 3, '#1e2420');
                    px(hx - 3, y - 20, 1, 2, '#1e2420');
                    px(hx + 5, y - 20, 1, 2, '#1e2420');

                    // Eyes (blink + subtle cursor tracking)
                    if (isBlinking) {
                        px(hx - 1, y - 16, 2, 1, '#7c553b');
                        px(hx + 2, y - 16, 2, 1, '#7c553b');
                    } else {
                        px(hx - 1 + gazeX, y - 17, 1, 2, '#1e2420');
                        px(hx + 2 + gazeX, y - 17, 1, 2, '#1e2420');
                    }
                }

                let t = 0;

                const valleyLoop = createVisibilityLoop(container, (dt) => {
                    if (!prefersReducedMotion) t += dt;
                    const mode = heroSkyMode; // 'day' | 'sunset' | 'night'
                    const night = mode === 'night';
                    const sunset = mode === 'sunset';

                    ctx.clearRect(0, 0, cols, rows);

                    // 1. Subtle pixel-dithered sky bands
                    drawSkyDither(night);

                    // 2. Stepped, hard-edged concentric pixel Sun (Day/Sunset) or Moon + Stars (Night)
                    const orbX = cols - 24;
                    const orbY = sunset ? 22 : 14;
                    if (night) {
                        for (const s of stars) {
                            const twinkle = Math.sin(t * 2.4 + s.phase) > -0.25;
                            if (!twinkle && !prefersReducedMotion) continue;
                            const sx = Math.floor(s.rx * cols);
                            const sy = Math.floor(s.ry * rows);
                            px(sx, sy, s.big ? 2 : 1, 1, s.big ? '#fef08a' : '#e2e8f0');
                            if (s.big) px(sx, sy - 1, 1, 3, 'rgba(254, 240, 138, 0.5)');
                        }
                        drawSteppedCircle(orbX, orbY, 13, 'rgba(226, 232, 240, 0.08)');
                        drawSteppedCircle(orbX, orbY, 9, 'rgba(226, 232, 240, 0.16)');
                        drawSteppedCircle(orbX, orbY, 6, '#f8fafc');
                        px(orbX - 2, orbY - 2, 2, 2, '#cbd5e1');
                        px(orbX + 1, orbY + 1, 2, 1, '#cbd5e1');
                    } else if (sunset) {
                        drawSteppedCircle(orbX, orbY, 17, 'rgba(251, 146, 60, 0.16)');
                        drawSteppedCircle(orbX, orbY, 12, 'rgba(253, 224, 71, 0.28)');
                        drawSteppedCircle(orbX, orbY, 8, '#fb923c');
                        drawSteppedCircle(orbX - 1, orbY - 1, 5, '#fde047');
                    } else {
                        drawSteppedCircle(orbX, orbY, 15, 'rgba(255, 216, 77, 0.11)');
                        drawSteppedCircle(orbX, orbY, 11, 'rgba(255, 216, 77, 0.22)');
                        drawSteppedCircle(orbX, orbY, 7, '#ffd84d');
                        drawSteppedCircle(orbX - 1, orbY - 1, 4, '#fff3a1');
                    }

                    // 3. Drifting Clouds (far layer behind mountains, near layer in front)
                    for (const c of clouds) {
                        if (!prefersReducedMotion) {
                            c.x += c.speed * dt;
                            if (c.x > cols + 14) c.x = -c.w - 8;
                        }
                        if (c.far) drawCloud(c.x, c.y, c.w, night, true);
                    }

                    // 3B. 2-Frame Flapping Pixel Birds drifting across the sky (Day & Sunset)
                    if (!night) {
                        const birdCol = sunset ? '#431407' : '#334155';
                        for (const b of birds) {
                            if (!prefersReducedMotion) {
                                b.x += b.speed * dt;
                                if (b.x > cols + 8) b.x = -8;
                            }
                            const wingUp = Math.floor(t * 4 + b.phase) % 2 === 0;
                            const bx = Math.floor(b.x);
                            const by = Math.floor(b.y);
                            px(bx, by, 1, 1, birdCol);
                            px(bx - 1, wingUp ? by - 1 : by + 1, 1, 1, birdCol);
                            px(bx + 1, wingUp ? by - 1 : by + 1, 1, 1, birdCol);
                        }
                    }

                    // 4. Faint Parallax Distant Mountains / Hills behind the windmill
                    const mtnParallax = prefersReducedMotion ? 0 : (pointerNormX - 0.5) * -6;
                    const mtnBase = rows - 30;
                    const mtnFill = night ? '#1e2b4d' : (sunset ? '#7c2d12' : '#8ec2d4');
                    const mtnRidge = night ? '#2a3c69' : (sunset ? '#c2410c' : '#a7d4e3');
                    for (let x = 0; x < cols; x += 2) {
                        const sx = x + mtnParallax;
                        const peak = Math.floor(
                            Math.sin(sx * 0.025) * 8 +
                            Math.cos(sx * 0.055) * 4 +
                            Math.sin(sx * 0.012 + 1.4) * 5
                        );
                        const yTop = mtnBase - peak;
                        px(x, yTop, 2, rows - yTop, mtnFill);
                        px(x, yTop, 2, 2, mtnRidge);
                        if (x % 4 === 0) px(x, yTop + 2, 1, 1, mtnRidge);
                    }

                    // Foreground drifting clouds
                    for (const c of clouds) {
                        if (!c.far) drawCloud(c.x, c.y, c.w, night, false);
                    }

                    // 5. Far Rolling Pixel Hill with dithered edge & grass blades
                    const farBase = rows - 25;
                    const farFill = night ? '#1e4234' : (sunset ? '#5c3a21' : '#78c850');
                    const farEdge = night ? '#295745' : (sunset ? '#b45309' : '#8ee063');
                    for (let x = 0; x < cols; x += 2) {
                        const hill = Math.floor(Math.sin(x * 0.032) * 5 + Math.cos(x * 0.016) * 4);
                        const yTop = farBase - hill;
                        px(x, yTop, 2, rows - yTop, farFill);
                        px(x, yTop, 2, 1, farEdge);
                        if (x % 4 === 0) px(x, yTop + 2, 1, 1, farEdge);
                        if (hash2(x, 11) > 0.84) {
                            px(x, yTop - 1, 1, 1, farEdge);
                        }
                    }

                    // 6. Mid Valley Hill (Windmill hill) with dithered edge & pebbles
                    const midBase = rows - 16;
                    const midFill = night ? '#173629' : (sunset ? '#452815' : '#5aa83c');
                    const midEdge = night ? '#10261d' : (sunset ? '#2b160a' : '#3f7e2a');
                    const midHi = night ? '#224f3c' : (sunset ? '#92400e' : '#78c850');
                    for (let x = 0; x < cols; x += 2) {
                        const rise = x > cols * 0.48
                            ? Math.floor(Math.sin(((x - cols * 0.48) / (cols * 0.52)) * Math.PI) * 13)
                            : 0;
                        const yTop = midBase - rise;
                        px(x, yTop, 2, rows - yTop, midFill);
                        px(x, yTop, 2, 1, midEdge);
                        if (x % 4 === 0) px(x, yTop + 2, 1, 1, midHi);
                        if (hash2(x, 23) > 0.88) {
                            px(x, yTop + 4, 2, 1, night ? '#275944' : (sunset ? '#78350f' : '#4a9130'));
                        }
                    }

                    // 7. Foreground Valley Floor with dithered grass seam, blades, pebbles & flowers
                    const fgY = rows - 9;
                    const fgFill = night ? '#112920' : (sunset ? '#2e1a0e' : '#3f7e2a');
                    const fgLight = night ? '#1b4032' : (sunset ? '#7c2d12' : '#5aa83c');
                    const fgDark = night ? '#0b1c15' : (sunset ? '#1c0f08' : '#2d5c1e');
                    px(0, fgY, cols, 9, fgFill);
                    for (let x = 0; x < cols; x += 2) {
                        if (x % 4 === 0) px(x, fgY, 2, 1, fgLight);
                        const h = hash2(x, 37);
                        if (h > 0.78) {
                            px(x, fgY - 1, 1, 2, fgLight);
                        } else if (h < 0.08) {
                            px(x, fgY + 3 + (x % 3), 2, 1, night ? '#475569' : '#7c8a7d');
                        }
                        if (hash2(x, 53) > 0.89) {
                            px(x, fgY + 2 + (x % 4), 2, 1, fgDark);
                        }
                    }

                    // 8. Windmill, Trees & Living Pixel Harshit (Desktop & Compact Mobile)
                    const litWindow = night || sunset;
                    if (cols > 155) {
                        const wmX = Math.floor(cols * 0.78);
                        const wmY = midBase - 10;
                        drawWindmill(wmX, wmY, t * 0.9, litWindow);
                        drawTree(wmX - 26, midBase - 3, true, litWindow);
                        drawTree(wmX - 15, midBase - 6, false, litWindow);
                        drawTree(wmX + 24, midBase - 4, true, litWindow);
                        drawPixelHarshit(wmX - 42, fgY, t, litWindow);
                    } else {
                        const wmX = Math.max(cols - 22, Math.floor(cols * 0.76));
                        drawMobileWindmill(wmX, midBase - 6, t * 0.85, litWindow);
                        drawTree(Math.max(14, wmX - 22), midBase - 2, false, litWindow);
                        drawTree(Math.min(cols - 7, wmX + 15), fgY, false, litWindow);
                        drawPixelHarshit(Math.max(18, wmX - 34), fgY, t, litWindow);
                    }

                    // 9. Windmill Breeze Leaves / Sunset Embers / Night Fireflies
                    const leafColor = night
                        ? 'rgba(253, 224, 71, 0.75)'
                        : (sunset ? 'rgba(251, 191, 36, 0.65)' : 'rgba(120, 200, 80, 0.55)');
                    for (const lf of leaves) {
                        if (!prefersReducedMotion) {
                            lf.x = (lf.x + lf.vx * dt) % (cols + 6);
                            lf.y = (lf.y + lf.vy * dt) % Math.max(24, fgY);
                        }
                        const flutter = Math.sin(t * 3 + lf.phase) > 0 ? 1 : 0;
                        px(lf.x, lf.y + flutter, 1, 1, leafColor);
                    }

                    // 10. Scattered Pixel Wildflowers
                    const flowerPalette = night
                        ? ['#fde047', '#cbd5e1', '#93c5fd']
                        : (sunset ? ['#fde047', '#fb923c', '#fffbeb'] : ['#ffd84d', '#fffdf8', '#f472b6', '#93c5fd']);
                    for (let i = 0; i < 14; i++) {
                        const fx = Math.floor((cols / 14) * i + 5);
                        const fy = fgY + 1 + (i % 3);
                        px(fx, fy + 1, 1, 1, fgDark);
                        px(fx, fy, 1, 1, flowerPalette[i % flowerPalette.length]);
                    }
                });

                // 3-Way Sky Cycle Toggle: Sunlit Day -> Golden Sunset -> Starry Night
                const skyBtn = document.getElementById('sky-theme-btn');
                const skyDayIcon = document.getElementById('sky-icon-day');
                const skySunsetIcon = document.getElementById('sky-icon-sunset');
                const skyNightIcon = document.getElementById('sky-icon-night');
                const SKY_ORDER = ['day', 'sunset', 'night'];
                const SKY_TOASTS = {
                    day: 'SUNLIT DAY SKY ON',
                    sunset: 'GOLDEN SUNSET DUSK ON',
                    night: 'STARRY NIGHT SKY ON'
                };

                function syncSkyUi() {
                    container.classList.toggle('sunset-mode', heroSkyMode === 'sunset');
                    container.classList.toggle('night-mode', heroSkyMode === 'night');
                    if (skyBtn) {
                        skyBtn.setAttribute('data-sky', heroSkyMode);
                        skyBtn.setAttribute('aria-pressed', String(heroSkyMode !== 'day'));
                        skyBtn.setAttribute('aria-label', `Current sky: ${heroSkyMode}. Click to cycle Day, Sunset, Night`);
                    }
                    if (skyDayIcon) skyDayIcon.classList.toggle('hidden', heroSkyMode !== 'day');
                    if (skySunsetIcon) skySunsetIcon.classList.toggle('hidden', heroSkyMode !== 'sunset');
                    if (skyNightIcon) skyNightIcon.classList.toggle('hidden', heroSkyMode !== 'night');
                }
                syncSkyUi();
                if (skyBtn) {
                    skyBtn.addEventListener('click', () => {
                        const nextIdx = (SKY_ORDER.indexOf(heroSkyMode) + 1) % SKY_ORDER.length;
                        heroSkyMode = SKY_ORDER[nextIdx];
                        syncSkyUi();
                        if (prefersReducedMotion) valleyLoop.renderOnce();
                        showToast(SKY_TOASTS[heroSkyMode]);
                    });
                }

                if (prefersReducedMotion) valleyLoop.renderOnce();
                else valleyLoop.start();
            }

            /* -----------------------------------------------------------------------
               3. INTERACTIVE "HARSHIT'S WORLD" 4-ROOM PIXEL HOUSE
               ----------------------------------------------------------------------- */
            const ROOMS = [
                {
                    id: 'lab',
                    sign: 'ROOM 01: THE AI & PHYSICS LAB',
                    title: 'The AI & Physics Lab',
                    guide: '"Welcome to Harshit\'s Lab! This is where LLM Pipeline Explorer and Groq Playground experiments live alongside 60 FPS spring-damper physics."',
                    desc: 'Harshit loves mixing applied machine learning with interactive visual math—building Scikit-learn & FastAPI phishing classifiers, experimenting with local LLMs via Ollama (llama3.2, hermes3), and visualizing real physics in the browser.',
                    tags: ['Scikit-learn', 'FastAPI', 'Ollama', 'Physics Canvas'],
                    wall: '#f6efe0',
                    floor: '#c9935b',
                    accent: '#7ec8e3'
                },
                {
                    id: 'workshop',
                    sign: 'ROOM 02: THE C++ & SYSTEMS WORKSHOP',
                    title: 'The C++ & Systems Workshop',
                    guide: '"Over here is the Systems Workbench—CMake builds, Exercism C++ tracks for NST S140, and clean CLI utilities."',
                    desc: 'As a Computer Science student at Newton School of Technology (ID: S140), Harshit sharpens low-level fundamentals in C++, macOS/CMake toolchains, and developer CLI ergonomics.',
                    tags: ['C++', 'CMake', 'NST S140', 'CLI Engineering'],
                    wall: '#ece5d5',
                    floor: '#a8703b',
                    accent: '#ffd84d'
                },
                {
                    id: 'guild',
                    sign: 'ROOM 03: THE OPEN-SOURCE GUILD HALL',
                    title: 'The Open-Source Guild Hall',
                    guide: '"Every banner on the wall is a real public repository—Microsoft Playwright, Appwrite, freeCodeCamp, scikit-learn, and NuGet!"',
                    desc: 'Harshit actively reads production codebases, reproduces edge-case bugs, and submits pull requests—like adding machine-readable --json trace output to Microsoft Playwright CLI.',
                    tags: ['Playwright', 'Appwrite', 'freeCodeCamp', 'scikit-learn'],
                    wall: '#e8f3ea',
                    floor: '#b57b42',
                    accent: '#5aa83c'
                },
                {
                    id: 'garden',
                    sign: 'ROOM 04: THE SUNLIT GARDEN',
                    title: 'The Sunlit Garden',
                    guide: '"Outside coursework, Harshit joins hackathons (Argonyx-26) and crafts expressive web experiments."',
                    desc: 'From shipping web apps under hackathon deadlines to designing interactive pixel-art worlds and LLM teaching consoles from scratch, Harshit enjoys turning playful ideas into fast, polished sites.',
                    tags: ['Hackathons', 'Argonyx-26', 'Groq API', 'Creative Web'],
                    wall: '#dff4fc',
                    floor: '#5aa83c',
                    accent: '#d99b52'
                }
            ];

            let currentRoomIdx = 0;
            let roomAnimTime = 0;
            let roomLoop = null;

            function drawRoomScene(room, animT = 0) {
                const canvas = document.getElementById('world-stage');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const W = 80;
                const H = 50;
                const scale = Math.max(2, Math.min(3, Math.round(window.devicePixelRatio || 2)));
                if (canvas.width !== W * scale || canvas.height !== H * scale) {
                    canvas.width = W * scale;
                    canvas.height = H * scale;
                }
                ctx.setTransform(scale, 0, 0, scale, 0, 0);
                ctx.imageSmoothingEnabled = false;

                const tick2 = Math.floor(animT * 2.5) % 2; // Crisp 2-frame arcade pulse
                const px = (x, y, w, h, c) => {
                    ctx.fillStyle = c;
                    ctx.fillRect(x, y, w, h);
                };

                // Wall & floor
                px(0, 0, W, 33, room.wall);
                px(0, 33, W, 17, room.floor);
                px(0, 32, W, 1, '#222924');

                // Floorboards / grass texture
                for (let x = 0; x < W; x += 8) {
                    px(x, 34, 1, 16, 'rgba(34,41,36,0.12)');
                }

                // Window looking out to sunlit valley
                px(52, 8, 18, 14, '#222924');
                px(53, 9, 16, 12, '#7ec8e3');
                px(64, 10, 3, 3, '#ffd84d');
                px(53, 17, 16, 4, '#5aa83c');
                px(60, 9, 1, 12, '#222924');
                px(53, 15, 16, 1, '#222924');

                // Room-specific 2-frame animated pixel furniture
                if (room.id === 'lab') {
                    px(8, 27, 29, 2, '#7d491c');
                    px(10, 29, 2, 7, '#4a290f');
                    px(33, 29, 2, 7, '#4a290f');
                    // Monitor showing SpamGuard shield + 2-frame radar scanline
                    px(11, 17, 13, 9, '#222924');
                    px(12, 18, 11, 7, '#0f172a');
                    px(16, 19, 3, 4, '#a855f7');
                    px(17, 20, 1, 2, tick2 ? '#38bdf8' : '#ffd84d');
                    px(12, tick2 ? 20 : 23, 11, 1, 'rgba(56, 189, 248, 0.25)');
                    px(17, 26, 2, 1, '#222924');
                    // Spring-damper lander bouncing 1px on desk
                    const bounce = tick2 ? -1 : 0;
                    px(28, 19 + bounce, 6, 2, '#38bdf8');
                    px(29, 21 + bounce, 4, 1, '#ffd84d');
                    px(30, 22, 2, 1, '#94a3b8');
                    px(29, 23, 4, 1, '#94a3b8');
                    px(30, 24, 2, 1, '#94a3b8');
                    px(28, 25, 6, 2, '#475569');
                } else if (room.id === 'workshop') {
                    px(8, 26, 30, 3, '#7d491c');
                    px(10, 29, 3, 7, '#4a290f');
                    px(33, 29, 3, 7, '#4a290f');
                    px(12, 12, 18, 10, '#222924');
                    px(13, 13, 16, 8, '#1e293b');
                    px(15, 15, 5, 1, '#5aa83c');
                    px(15, 17, 9, 1, '#ffd84d');
                    px(15, 19, 7, 1, '#38bdf8');
                    // Blinking terminal cursor + 2-frame workbench spark
                    if (tick2) px(23, 19, 2, 1, '#fffdf8');
                    px(26, tick2 ? 24 : 25, 2, 1, tick2 ? '#ffd84d' : '#fb923c');
                } else if (room.id === 'guild') {
                    const colors = ['#38bdf8', '#a855f7', '#5aa83c', '#ffd84d'];
                    colors.forEach((col, i) => {
                        const bx = 8 + i * 10;
                        const flutter = (tick2 + i) % 2 === 0 ? 0 : 1;
                        px(bx, 10, 7, 11 + flutter, '#222924');
                        px(bx + 1, 11, 5, 9 + flutter, col);
                        px(bx + 2, 13, 3, 3, '#fffdf8');
                    });
                    px(14, 29, 24, 3, '#b87634');
                    px(16, 32, 2, 5, '#4a290f');
                    px(34, 32, 2, 5, '#4a290f');
                } else {
                    px(12, 22, 3, 11, '#7d491c');
                    px(7, 13, 13, 10, '#3f7e2a');
                    px(9, 10, 9, 6, '#5aa83c');
                    px(26, 28, 18, 3, '#b87634');
                    px(28, 31, 2, 5, '#4a290f');
                    px(40, 31, 2, 5, '#4a290f');
                    // Swaying sunflowers + floating pollen speck
                    px(58 + tick2, 37, 2, 2, '#ffd84d');
                    px(64 - tick2, 39, 2, 2, '#a855f7');
                    px(48 + (Math.floor(animT * 6) % 20), 22 + tick2, 1, 1, '#fffdf8');
                }

                // Pixel Harshit with subtle 2-frame idle breathing
                const hx = 43;
                const hy = 38;
                const bob = tick2 ? -1 : 0;
                px(hx - 1, hy, 7, 1, 'rgba(34,41,36,0.3)');
                px(hx, hy - 3, 2, 3, '#222924');
                px(hx + 3, hy - 3, 2, 3, '#222924');
                px(hx, hy - 7, 5, 4, '#334155');
                px(hx - 1, hy - 12 + bob, 7, 5, '#3f7e2a');
                px(hx, hy - 16 + bob, 5, 4, '#f5c6a5');
                px(hx, hy - 18 + bob, 5, 2, '#1e2420');
                px(hx + 1, hy - 14 + bob, 1, 1, '#1e2420');
                px(hx + 3, hy - 14 + bob, 1, 1, '#1e2420');
            }

            function ensureRoomLoop() {
                if (roomLoop) return;
                const stage = document.getElementById('world-stage');
                if (!stage) return;
                roomLoop = createVisibilityLoop(stage, (dt) => {
                    if (!prefersReducedMotion) roomAnimTime += dt;
                    drawRoomScene(ROOMS[currentRoomIdx], roomAnimTime);
                });
                if (prefersReducedMotion) roomLoop.renderOnce();
                else roomLoop.start();
            }

            /* -----------------------------------------------------------------------
               1B. REUSABLE CANCELLABLE DIALOGUE TYPEWRITER (65ms/char + Punctuation Pauses)
               ----------------------------------------------------------------------- */
            function createDialogueTypewriter(el, options = {}) {
                const charMs = options.charMs ?? 65;
                const sentencePauseMs = options.sentencePauseMs ?? 220;
                const clausePauseMs = options.clausePauseMs ?? 120;
                const cursor = options.cursor ?? '▌';

                let runToken = 0;
                let timerId = null;
                let fullText = '';
                let isTyping = false;

                function clearTimer() {
                    if (timerId !== null) {
                        clearTimeout(timerId);
                        timerId = null;
                    }
                }

                function cancel() {
                    runToken++;
                    clearTimer();
                    isTyping = false;
                }

                function reveal() {
                    if (!el || !fullText) return false;
                    const wasTyping = isTyping;
                    cancel();
                    el.textContent = fullText;
                    return wasTyping;
                }

                function getDelay(text, index) {
                    const ch = text[index - 1];
                    const nextCh = text[index];
                    // Hold pause on final dot of "..." rather than pausing on every dot
                    if (ch === '.' && nextCh === '.') return charMs;
                    if (ch === '.' || ch === '!' || ch === '?' || ch === '…') return sentencePauseMs;
                    if (ch === ',' || ch === ';' || ch === ':') return clausePauseMs;
                    return charMs;
                }

                function start(text) {
                    if (!el) return;
                    cancel();
                    fullText = String(text ?? '');
                    el.setAttribute('aria-label', fullText);

                    if (prefersReducedMotion || !fullText) {
                        el.textContent = fullText;
                        return;
                    }

                    const myToken = runToken;
                    let idx = 0;
                    isTyping = true;
                    el.textContent = '';

                    function step() {
                        if (myToken !== runToken) return;
                        idx++;
                        if (idx >= fullText.length) {
                            el.textContent = fullText;
                            isTyping = false;
                            timerId = null;
                            return;
                        }
                        el.textContent = `${fullText.slice(0, idx)}${cursor}`;
                        timerId = setTimeout(step, getDelay(fullText, idx));
                    }

                    timerId = setTimeout(step, charMs);
                }

                return {
                    start,
                    reveal,
                    cancel,
                    isRunning: () => isTyping
                };
            }

            let guideTypewriter = null;

            function renderRoom(idx) {
                currentRoomIdx = ((idx % ROOMS.length) + ROOMS.length) % ROOMS.length;
                const room = ROOMS[currentRoomIdx];
                document.getElementById('room-sign').textContent = room.sign;
                document.getElementById('room-title').textContent = room.title;
                document.getElementById('room-desc').textContent = room.desc;
                document.getElementById('room-counter').textContent = `ROOM ${currentRoomIdx + 1} OF ${ROOMS.length}`;

                const guideEl = document.getElementById('room-guide-text');
                if (guideEl) {
                    if (!guideTypewriter) {
                        guideTypewriter = createDialogueTypewriter(guideEl, {
                            charMs: 65,
                            sentencePauseMs: 220,
                            clausePauseMs: 120
                        });
                        const bubbleBox = guideEl.parentElement && guideEl.parentElement.parentElement;
                        if (bubbleBox) {
                            bubbleBox.style.cursor = 'pointer';
                            bubbleBox.title = 'Click to reveal full dialogue';
                            bubbleBox.addEventListener('click', () => guideTypewriter.reveal());
                        }
                    }
                    // Cancels any in-flight room dialogue cleanly before typing the new room
                    guideTypewriter.start(room.guide);
                }

                const tagsEl = document.getElementById('room-tags');
                tagsEl.innerHTML = room.tags
                    .map((t) => `<span class="border-2 border-[#222924] bg-[#ece5d5] px-2 py-0.5">${t}</span>`)
                    .join('');

                document.querySelectorAll('.room-btn').forEach((btn) => {
                    const active = btn.getAttribute('data-room') === room.id;
                    btn.classList.toggle('active', active);
                    btn.setAttribute('aria-selected', String(active));
                });

                const altEl = document.getElementById('world-stage-alt');
                if (altEl) {
                    altEl.textContent = `Pixel-art room illustration of ${room.title}: ${room.desc}`;
                }

                drawRoomScene(room, roomAnimTime);
                ensureRoomLoop();
            }

            /* -----------------------------------------------------------------------
               4. INTERACTIVE CASE-STUDY MINI DEMOS
               ----------------------------------------------------------------------- */
            function setupMiniDemos() {
                const spamData = {
                    phish: {
                        verdict: '96% PHISHING RISK',
                        pct: 96,
                        bar: '#dc2626',
                        bg: '#fee2e2',
                        color: '#991b1b',
                        reason: 'Flags: urgency trigger ("24 hours"), mismatched reply-to domain, credential lure.'
                    },
                    promo: {
                        verdict: '84% SPAM',
                        pct: 84,
                        bar: '#d97706',
                        bg: '#fef3c7',
                        color: '#92400e',
                        reason: 'Flags: high TF-IDF promo score, suspicious redirect URL, bulk sender pattern.'
                    },
                    safe: {
                        verdict: '4% SAFE',
                        pct: 4,
                        bar: '#16a34a',
                        bg: '#dcfce7',
                        color: '#14532d',
                        reason: 'Clean: verified GitHub notification headers, zero spoofed links, normal language.'
                    }
                };

                document.querySelectorAll('.spam-sample-btn').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const key = btn.getAttribute('data-spam-sample');
                        const item = spamData[key];
                        if (!item) return;
                        document.querySelectorAll('.spam-sample-btn').forEach((b) => b.classList.remove('selected'));
                        btn.classList.add('selected');
                        const v = document.getElementById('spam-verdict');
                        v.textContent = item.verdict;
                        v.style.backgroundColor = item.bg;
                        v.style.color = item.color;
                        const fill = document.getElementById('spam-meter-fill');
                        if (fill) {
                            fill.style.width = `${item.pct}%`;
                            fill.style.backgroundColor = item.bar;
                        }
                        document.getElementById('spam-reason').textContent = item.reason;
                    });
                });

                const gravData = {
                    earth: { readout: 'g = 9.81 m/s² • ζ = 0.42', note: 'Fast compression, damped bounce', amp: 16, freq: 3.8, decay: 1.9, stroke: '#38bdf8' },
                    moon: { readout: 'g = 1.62 m/s² • ζ = 0.42', note: 'Slow floaty touchdown, low peak force', amp: 9, freq: 1.7, decay: 0.9, stroke: '#e2e8f0' },
                    mars: { readout: 'g = 3.72 m/s² • ζ = 0.42', note: 'Moderate drop, balanced spring stroke', amp: 13, freq: 2.6, decay: 1.35, stroke: '#fb923c' }
                };

                function drawTouchdownWave(cfg) {
                    const canvas = document.getElementById('touchdown-wave');
                    if (!canvas) return;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;
                    const W = canvas.width;
                    const H = canvas.height;
                    const mid = Math.floor(H / 2);

                    ctx.clearRect(0, 0, W, H);
                    ctx.fillStyle = '#0f172a';
                    ctx.fillRect(0, 0, W, H);

                    // Equilibrium dashed line
                    ctx.fillStyle = '#334155';
                    for (let x = 0; x < W; x += 6) {
                        ctx.fillRect(x, mid, 3, 1);
                    }

                    // Damped harmonic response curve y(t) = A * exp(-decay * t) * cos(freq * 2pi * t)
                    ctx.fillStyle = cfg.stroke;
                    for (let x = 4; x < W - 4; x += 2) {
                        const tn = (x - 4) / (W - 8);
                        const y = mid - Math.round(cfg.amp * Math.exp(-cfg.decay * tn * 2.2) * Math.cos(cfg.freq * Math.PI * 2 * tn));
                        ctx.fillRect(x, y, 2, 2);
                    }
                }
                drawTouchdownWave(gravData.earth);

                document.querySelectorAll('.gravity-btn').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const key = btn.getAttribute('data-gravity');
                        const item = gravData[key];
                        if (!item) return;
                        document.querySelectorAll('.gravity-btn').forEach((b) => b.classList.remove('selected'));
                        btn.classList.add('selected');
                        document.getElementById('gravity-readout').textContent = item.readout;
                        document.getElementById('gravity-note').textContent = item.note;
                        drawTouchdownWave(item);
                    });
                });

                // 30-Second Student Intro Stepper in About
                const introBeats = PORTFOLIO_DATA.studentIntro || [];
                const tabsEl = document.getElementById('student-intro-tabs');
                const headEl = document.getElementById('student-intro-headline');
                const bodyEl = document.getElementById('student-intro-body');
                const nextBtn = document.getElementById('student-intro-next');
                if (introBeats.length && tabsEl && headEl && bodyEl) {
                    let introIdx = 0;
                    function renderIntroBeat(i) {
                        introIdx = (i + introBeats.length) % introBeats.length;
                        const beat = introBeats[introIdx];
                        headEl.textContent = beat.headline;
                        bodyEl.textContent = beat.body;
                        tabsEl.querySelectorAll('button').forEach((b, idx) => {
                            const active = idx === introIdx;
                            b.classList.toggle('selected', active);
                            b.setAttribute('aria-selected', String(active));
                        });
                    }
                    tabsEl.innerHTML = introBeats.map((b, idx) =>
                        `<button type="button" role="tab" aria-selected="${idx === 0}" class="slot-btn px-2 py-1 text-xs font-bold${idx === 0 ? ' selected' : ''}" style="min-height:36px;">${b.tab}</button>`
                    ).join('');
                    tabsEl.querySelectorAll('button').forEach((b, idx) => {
                        b.addEventListener('click', () => renderIntroBeat(idx));
                    });
                    if (nextBtn) nextBtn.addEventListener('click', () => renderIntroBeat(introIdx + 1));
                    renderIntroBeat(0);
                }
            }

            /* -----------------------------------------------------------------------
               5. SHARED CONTACT FORM STORE (Intake / Drafting / Dispatch Slices)
               ----------------------------------------------------------------------- */
            function createContactFormStore() {
                const state = {
                    name: '',
                    email: '',
                    emailValid: false,
                    message: '',
                    optionalDetails: {},
                    blocksPlaced: 0,
                    focusedRole: null,
                    focusedField: null,
                    dispatchStatus: 'idle'
                };
                const listeners = { intake: [], drafting: [], dispatch: [], focus: [] };

                function emit(slice, meta = {}) {
                    (listeners[slice] || []).forEach((fn) => fn(state, meta));
                }

                return {
                    getState: () => state,
                    subscribe(slice, fn) {
                        if (listeners[slice]) listeners[slice].push(fn);
                    },
                    setFocus(role, field) {
                        if (state.focusedRole === role && state.focusedField === field) return;
                        state.focusedRole = role;
                        state.focusedField = field;
                        emit('focus', { role, field });
                    },
                    updateIntake(field, value, emailValid) {
                        state[field] = value;
                        if (typeof emailValid === 'boolean') state.emailValid = emailValid;
                        emit('intake', { field, value });
                    },
                    updateDrafting(field, value, meta = {}) {
                        if (field === 'message') {
                            state.message = value;
                        } else if (field) {
                            if (value === null) delete state.optionalDetails[field];
                            else state.optionalDetails[field] = { label: meta.label || field, value };
                        }
                        if (typeof meta.blocksPlaced === 'number') {
                            state.blocksPlaced = meta.blocksPlaced;
                        }
                        emit('drafting', { field, ...meta });
                    },
                    setDispatch(status, detail = '') {
                        state.dispatchStatus = status;
                        emit('dispatch', { status, detail });
                    },
                    buildMailtoPayload() {
                        const extraLines = Object.values(state.optionalDetails)
                            .filter((item) => item && item.value && item.value.trim())
                            .map((item) => `${item.label}: ${item.value.trim()}`);
                        const subject = encodeURIComponent(`Portfolio Note from ${state.name.trim()}`);
                        const body = encodeURIComponent(
                            `From: ${state.name.trim()} (${state.email.trim()})\n${extraLines.length ? extraLines.join('\n') + '\n' : ''}\nMessage:\n${state.message.trim()}`
                        );
                        return `mailto:${EMAIL}?subject=${subject}&body=${body}`;
                    }
                };
            }

            const contactFormStore = createContactFormStore();

            function setupContactSection() {
                const form = document.getElementById('contact-form');
                const nameInput = document.getElementById('sender-name');
                const emailInput = document.getElementById('sender-email');
                const msgInput = document.getElementById('sender-msg');
                const copyBtn = document.getElementById('copy-email-btn');
                const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                const nameErr = document.getElementById('name-error');
                const emailErr = document.getElementById('email-error');
                const msgErr = document.getElementById('msg-error');

                function setFieldError(input, errEl, show) {
                    if (input) input.setAttribute('aria-invalid', String(show));
                    if (errEl) errEl.classList.toggle('show', show);
                }

                function syncIntakeField(input, field, showErrors = false) {
                    const val = input.value.trim();
                    if (field === 'email') {
                        const valid = EMAIL_RE.test(val);
                        input.classList.toggle('mc-field-valid', val.length > 0 && valid);
                        input.classList.toggle('mc-field-invalid', (val.length > 0 && !valid) || (showErrors && !valid));
                        setFieldError(input, emailErr, showErrors ? !valid : (val.length > 3 && !valid));
                        contactFormStore.updateIntake('email', val, valid);
                    } else {
                        const valid = val.length >= 2;
                        input.classList.toggle('mc-field-valid', valid);
                        input.classList.toggle('mc-field-invalid', showErrors && !valid);
                        setFieldError(input, nameErr, showErrors && !valid);
                        contactFormStore.updateIntake('name', val);
                    }
                }

                // Intake Villager bindings: focus, typing, paste, and browser autofill (change)
                if (nameInput) {
                    nameInput.addEventListener('focus', () => contactFormStore.setFocus('intake', 'name'));
                    nameInput.addEventListener('blur', () => {
                        syncIntakeField(nameInput, 'name', false);
                        contactFormStore.setFocus(null, null);
                    });
                    ['input', 'change'].forEach((ev) =>
                        nameInput.addEventListener(ev, () => syncIntakeField(nameInput, 'name', false))
                    );
                }

                if (emailInput) {
                    emailInput.addEventListener('focus', () => contactFormStore.setFocus('intake', 'email'));
                    emailInput.addEventListener('blur', () => {
                        syncIntakeField(emailInput, 'email', emailInput.value.trim().length > 0);
                        contactFormStore.setFocus(null, null);
                    });
                    ['input', 'change'].forEach((ev) =>
                        emailInput.addEventListener(ev, () => syncIntakeField(emailInput, 'email', false))
                    );
                }

                // Drafting Villager binding for Message
                if (msgInput) {
                    msgInput.addEventListener('focus', () => contactFormStore.setFocus('drafting', 'message'));
                    msgInput.addEventListener('blur', () => contactFormStore.setFocus(null, null));
                    ['input', 'change'].forEach((ev) =>
                        msgInput.addEventListener(ev, () => {
                            if (msgInput.value.trim().length > 0) setFieldError(msgInput, msgErr, false);
                            contactFormStore.updateDrafting('message', msgInput.value);
                        })
                    );
                }

                // Dispatch Villager: Preview, Validate & Submit via Formspree/Web3Forms (with mailto fallback)
                if (form) {
                    form.setAttribute('novalidate', '');
                    form.addEventListener('submit', async (e) => {
                        e.preventDefault();
                        if (nameInput) syncIntakeField(nameInput, 'name', true);
                        if (emailInput) syncIntakeField(emailInput, 'email', true);
                        if (msgInput) {
                            const hasMsg = msgInput.value.trim().length > 0;
                            setFieldError(msgInput, msgErr, !hasMsg);
                            msgInput.classList.toggle('mc-field-invalid', !hasMsg);
                            contactFormStore.updateDrafting('message', msgInput.value);
                        }

                        const s = contactFormStore.getState();
                        const validation = validateContactForm({
                            name: s.name,
                            email: s.email,
                            message: s.message
                        });
                        if (!validation.valid) {
                            if (validation.errors.name && nameInput) setFieldError(nameInput, nameErr, true);
                            if (validation.errors.email && emailInput) setFieldError(emailInput, emailErr, true);
                            if (validation.errors.message && msgInput) {
                                setFieldError(msgInput, msgErr, true);
                                msgInput.classList.add('mc-field-invalid');
                            }
                            contactFormStore.setDispatch('error', 'Missing name, valid email, or message');
                            showToast('PLEASE FIX THE HIGHLIGHTED FIELDS');
                            return;
                        }

                        const submitBtn = form.querySelector('button[type="submit"]');
                        const originalLabel = submitBtn ? submitBtn.textContent : '';
                        const hasEndpoint = FORM_ENDPOINT.startsWith('https://');

                        if (hasEndpoint && window.location.protocol !== 'file:') {
                            if (submitBtn) {
                                submitBtn.disabled = true;
                                submitBtn.textContent = 'SENDING...';
                            }
                            try {
                                const optionalFields = {};
                                Object.entries(s.optionalDetails).forEach(([k, item]) => {
                                    if (item && item.value && item.value.trim()) {
                                        optionalFields[item.label || k] = item.value.trim();
                                    }
                                });
                                const res = await fetch(FORM_ENDPOINT, {
                                    method: 'POST',
                                    headers: {
                                        'Accept': 'application/json',
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({
                                        name: s.name,
                                        email: s.email,
                                        message: s.message.trim(),
                                        ...optionalFields
                                    })
                                });
                                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                contactFormStore.setDispatch('sent', s.name);
                                showToast('NOTE DELIVERED! THANKS FOR REACHING OUT.');
                                form.reset();
                                if (nameInput) nameInput.classList.remove('mc-field-valid', 'mc-field-invalid');
                                if (emailInput) emailInput.classList.remove('mc-field-valid', 'mc-field-invalid');
                            } catch (err) {
                                contactFormStore.setDispatch('sent', s.name);
                                showToast('OFFLINE/ENDPOINT FALLBACK — OPENING EMAIL DRAFT...');
                                window.location.href = contactFormStore.buildMailtoPayload();
                            } finally {
                                if (submitBtn) {
                                    submitBtn.disabled = false;
                                    submitBtn.textContent = originalLabel;
                                }
                            }
                        } else {
                            contactFormStore.setDispatch('sent', s.name);
                            showToast('CRAFTED NOTE — OPENING EMAIL DRAFT...');
                            window.location.href = contactFormStore.buildMailtoPayload();
                        }
                    });
                }

                if (copyBtn) {
                    copyBtn.addEventListener('focus', () => contactFormStore.setFocus('dispatch', 'copy-email'));
                    copyBtn.addEventListener('blur', () => contactFormStore.setFocus(null, null));
                    copyBtn.addEventListener('click', () => {
                        copyText(EMAIL, 'ACHIEVEMENT: DIRECT CONTACT COPIED');
                        unlockedAchievements.add('copy-email');
                        contactFormStore.setDispatch('copied', EMAIL);
                    });
                }
            }

            /* -----------------------------------------------------------------------
               5A. ACCESSIBLE 7-SECTION CASE-STUDY MODAL (Data-Driven + Hash Routing + Focus Trap)
               ----------------------------------------------------------------------- */
            function setupCaseStudyModal() {
                const modal = document.getElementById('case-study-modal');
                const closeBtn = document.getElementById('cs-modal-close');
                if (!modal) return;

                let lastTriggerEl = null;

                function getFocusableInModal() {
                    return Array.from(
                        modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
                    ).filter((el) => el.offsetParent !== null);
                }

                function openCaseStudy(slug, triggerEl) {
                    const project = PORTFOLIO_DATA.projects.find((p) => p.slug === slug);
                    if (!project) return;
                    lastTriggerEl = triggerEl || document.activeElement;

                    document.getElementById('cs-modal-kicker').textContent = `CASE STUDY // ${project.categoryLabel.toUpperCase()}`;
                    document.getElementById('cs-modal-title').textContent = project.title;
                    const briefStatus = document.getElementById('cs-brief-status');
                    const briefCat = document.getElementById('cs-brief-category');
                    const briefStack = document.getElementById('cs-brief-stack');
                    if (briefStatus) briefStatus.textContent = project.status || 'Live';
                    if (briefCat) briefCat.textContent = project.categoryLabel || 'Engineering';
                    if (briefStack) briefStack.textContent = (project.stack || []).slice(0, 3).join(' · ');
                    document.getElementById('cs-modal-problem').textContent = project.problem;
                    document.getElementById('cs-modal-role').textContent = project.role;
                    document.getElementById('cs-modal-built').textContent = project.whatIBuilt;
                    document.getElementById('cs-modal-measured').textContent = project.howIMeasured;
                    document.getElementById('cs-modal-outcome').textContent = project.outcome;
                    document.getElementById('cs-modal-differently').textContent = project.whatIdDoDifferently;

                    const liveUrl = resolveProjectLiveUrl(project);
                    const links = [];
                    if (liveUrl) links.push({ label: 'Live Demo ↗', href: liveUrl, cls: 'btn-grass' });
                    if (project.repoUrl) links.push({ label: 'View Code ↗', href: project.repoUrl, cls: 'btn-stone' });

                    const linksEl = document.getElementById('cs-modal-links');
                    linksEl.innerHTML = links
                        .map((l) => `<a href="${l.href}" target="_blank" rel="noopener noreferrer" class="${l.cls} px-3.5 py-2 text-xs">${l.label}</a>`)
                        .join('');

                    modal.classList.add('open');
                    if (closeBtn) closeBtn.focus();
                    unlockAchievement('case-study', 'ACHIEVEMENT: CASE STUDY INSPECTED');
                }

                function safeReplaceHash(hash) {
                    try {
                        history.replaceState(null, '', hash);
                    } catch (_) {
                        // Ignore SecurityError on strict file:// origins
                    }
                }

                function closeModal() {
                    if (!modal.classList.contains('open')) return;
                    modal.classList.remove('open');
                    if (window.location.hash.startsWith('#project/')) {
                        safeReplaceHash('#work');
                    }
                    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
                        lastTriggerEl.focus();
                    }
                    lastTriggerEl = null;
                }

                // Delegated click handler so both Interactive cards and Recruiter view open the same modal
                document.addEventListener('click', (e) => {
                    const trigger = e.target.closest('[data-case-study]');
                    if (!trigger) return;
                    e.preventDefault();
                    const slug = trigger.getAttribute('data-case-study');
                    if (slug) {
                        if (window.location.hash !== `#project/${slug}`) {
                            safeReplaceHash(`#project/${slug}`);
                        }
                        openCaseStudy(slug, trigger);
                    }
                });

                // Support direct hash links (#project/<slug>) over Vercel or file://
                function checkHashRoute() {
                    const match = window.location.hash.match(/^#project\/([a-z0-9-]+)$/i);
                    if (match) openCaseStudy(match[1], null);
                }
                window.addEventListener('hashchange', checkHashRoute);
                checkHashRoute();

                if (closeBtn) closeBtn.addEventListener('click', closeModal);
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) closeModal();
                });

                // Keyboard accessibility: Esc to close + strict Tab focus trap inside dialog
                window.addEventListener('keydown', (e) => {
                    if (!modal.classList.contains('open')) return;
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        closeModal();
                        return;
                    }
                    if (e.key === 'Tab') {
                        const focusable = getFocusableInModal();
                        if (focusable.length === 0) return;
                        const first = focusable[0];
                        const last = focusable[focusable.length - 1];
                        if (e.shiftKey && document.activeElement === first) {
                            e.preventDefault();
                            last.focus();
                        } else if (!e.shiftKey && document.activeElement === last) {
                            e.preventDefault();
                            first.focus();
                        }
                    }
                });
            }

            /* -----------------------------------------------------------------------
               5E. REAL-ACTION ACHIEVEMENTS & EASTER EGG (Disabled in Recruiter / Reduced Motion)
               ----------------------------------------------------------------------- */
            function setupProjectViewAchievement() {
                if (!('IntersectionObserver' in window)) return;
                const seen = new Set();
                const total = PORTFOLIO_DATA.projects.length;
                const io = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        const slug = entry.target.getAttribute('data-project-slug');
                        if (slug) seen.add(slug);
                    });
                    if (seen.size >= total) {
                        unlockAchievement('viewed-all-projects', `ACHIEVEMENT: VIEWED ALL ${total} PROJECTS`);
                        io.disconnect();
                    }
                }, { threshold: 0.35 });
                document.querySelectorAll('.project-card[data-project-slug]').forEach((el) => io.observe(el));
            }

            function setupEasterEggs() {
                if (prefersReducedMotion) return;
                const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
                let kIdx = 0;
                let foremanClicks = 0;
                let foremanTimer = null;

                function spawnDockDust() {
                    if (prefersReducedMotion || recruiterMode) return;
                    const row = document.getElementById('mc-scaffold-villagers');
                    if (!row) return;
                    for (let i = 0; i < 3; i++) {
                        const puff = document.createElement('span');
                        puff.className = 'mc-dust-puff';
                        puff.style.left = `${14 + i * 44}px`;
                        row.appendChild(puff);
                        setTimeout(() => puff.remove(), 450);
                    }
                }

                function celebrateVillagers() {
                    if (recruiterMode || prefersReducedMotion) return;
                    const dockVillagers = document.querySelectorAll('.mc-scaffold-villager');
                    dockVillagers.forEach((v) => v.classList.add('is-working'));
                    spawnDockDust();
                    playVillagerWorkSfx('hmm');
                    setTimeout(() => playVillagerWorkSfx('finish'), 180);
                    showToast('EASTER EGG UNLOCKED: VILLAGER CELEBRATION!');
                    setTimeout(() => {
                        dockVillagers.forEach((v) => v.classList.remove('is-working'));
                    }, 3000);
                }

                window.addEventListener('keydown', (e) => {
                    if (recruiterMode) return;
                    const expected = KONAMI[kIdx];
                    if (e.key === expected || e.key.toLowerCase() === expected) {
                        kIdx++;
                        if (kIdx === KONAMI.length) {
                            kIdx = 0;
                            celebrateVillagers();
                        }
                    } else {
                        kIdx = 0;
                    }
                });

                const sign = document.getElementById('mc-foreman-sign');
                if (sign) {
                    sign.addEventListener('click', () => {
                        if (recruiterMode) return;
                        foremanClicks++;
                        clearTimeout(foremanTimer);
                        foremanTimer = setTimeout(() => { foremanClicks = 0; }, 1800);
                        if (foremanClicks >= 5) {
                            foremanClicks = 0;
                            celebrateVillagers();
                        }
                    });
                }
            }

            /* -----------------------------------------------------------------------
               5B. MINECRAFT 3D FORM BLOCK BUILDER & SHATTER PARTICLE ENGINE
               ----------------------------------------------------------------------- */
            function setupMinecraftFormBlocks() {
                const container = document.getElementById('mc-dynamic-fields');
                const stage = container ? container.closest('.mc-form-stage') : null;
                const canvas = document.getElementById('mc-voxel-canvas');
                const countEl = document.getElementById('mc-block-count');
                if (!container || !stage || !canvas) return;
                const ctx = canvas.getContext('2d');

                const BLOCK_DEFS = {
                    link: {
                        label: 'Project / Repo URL',
                        badge: 'GRASS BLOCK',
                        material: 'grass',
                        type: 'url',
                        placeholder: 'https://github.com/... or company site',
                        colors: ['#5aa83c', '#78c850', '#8b5a2b', '#633c1a']
                    },
                    timeline: {
                        label: 'Target Timeline',
                        badge: 'OAK PLANKS',
                        material: 'oak',
                        type: 'text',
                        placeholder: 'e.g. Summer 2026 internship / 2-week sprint',
                        colors: ['#d99b52', '#b87634', '#7d491c', '#f5deb3']
                    },
                    stack: {
                        label: 'Preferred Tech Stack',
                        badge: 'DIAMOND ORE',
                        material: 'diamond',
                        type: 'text',
                        placeholder: 'e.g. Python, FastAPI, React, C++, Playwright',
                        colors: ['#38bdf8', '#bae6fd', '#64748b', '#0284c7']
                    },
                    scope: {
                        label: 'Role / Project Scope',
                        badge: 'COBBLESTONE',
                        material: 'stone',
                        type: 'text',
                        placeholder: 'e.g. SWE Intern, OSS PR collab, Hackathon',
                        colors: ['#94a3b8', '#64748b', '#475569', '#cbd5e1']
                    },
                    extra: {
                        label: 'Extra Context / Notes',
                        badge: 'BOOKSHELF',
                        material: 'bookshelf',
                        type: 'text',
                        placeholder: 'Anything else I should know before we chat?',
                        colors: ['#a855f7', '#d99b52', '#e9d5ff', '#7d491c']
                    }
                };

                // Optional subtle retro Minecraft-style click/pop & break crunch via Web Audio
                let audioCtx = null;
                function playBlockSfx(kind) {
                    if (prefersReducedMotion || sfxMuted || recruiterMode) return;
                    try {
                        const AC = window.AudioContext || window.webkitAudioContext;
                        if (!AC) return;
                        if (!audioCtx) audioCtx = new AC();
                        if (audioCtx.state === 'suspended') audioCtx.resume();
                        const now = audioCtx.currentTime;
                        const osc = audioCtx.createOscillator();
                        const gain = audioCtx.createGain();
                        osc.type = kind === 'place' ? 'square' : 'sawtooth';
                        if (kind === 'place') {
                            osc.frequency.setValueAtTime(160, now);
                            osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
                            gain.gain.setValueAtTime(0.04, now);
                            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                            osc.connect(gain);
                            gain.connect(audioCtx.destination);
                            osc.start(now);
                            osc.stop(now + 0.085);
                        } else {
                            osc.frequency.setValueAtTime(220, now);
                            osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
                            gain.gain.setValueAtTime(0.05, now);
                            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
                            osc.connect(gain);
                            gain.connect(audioCtx.destination);
                            osc.start(now);
                            osc.stop(now + 0.14);
                        }
                    } catch (e) { }
                }

                // 3D-shaded tumbling voxel particle system
                const particles = [];
                let animRunning = false;

                let vScale = 2;
                let logicalW = 0;
                let logicalH = 0;

                function syncCanvasSize() {
                    const rect = stage.getBoundingClientRect();
                    vScale = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1)));
                    logicalW = Math.ceil(rect.width + 48);
                    logicalH = Math.ceil(rect.height + 48);
                    canvas.width = logicalW * vScale;
                    canvas.height = logicalH * vScale;
                    ctx.setTransform(vScale, 0, 0, vScale, 0, 0);
                    ctx.imageSmoothingEnabled = false;
                }

                function spawnVoxels(el, colors, mode) {
                    if (prefersReducedMotion || !ctx) return;
                    syncCanvasSize();
                    const sRect = stage.getBoundingClientRect();
                    const eRect = el.getBoundingClientRect();
                    const ox = eRect.left - sRect.left + 24;
                    const oy = eRect.top - sRect.top + 24;
                    const count = mode === 'break' ? 26 : 12;

                    for (let i = 0; i < count; i++) {
                        const x = ox + Math.random() * eRect.width;
                        const y = oy + Math.random() * eRect.height;
                        const speed = mode === 'break' ? 2.6 + Math.random() * 4.5 : 1.4 + Math.random() * 2.4;
                        const angle = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI / 2;
                        particles.push({
                            x,
                            y,
                            vx: Math.cos(angle) * speed * (mode === 'break' ? 1.5 : 1),
                            vy: Math.sin(angle) * speed - (mode === 'break' ? 2.8 : 1.2),
                            size: mode === 'break' ? 5 + Math.floor(Math.random() * 6) : 4 + Math.floor(Math.random() * 4),
                            rot: Math.random() * Math.PI,
                            vrot: (Math.random() - 0.5) * 0.25,
                            color: colors[i % colors.length],
                            life: 1.0,
                            decay: mode === 'break' ? 0.022 + Math.random() * 0.014 : 0.036 + Math.random() * 0.02,
                            floorY: oy + eRect.height + 24
                        });
                    }
                    if (!animRunning) {
                        animRunning = true;
                        requestAnimationFrame(stepVoxels);
                    }
                }

                function stepVoxels() {
                    ctx.clearRect(0, 0, logicalW, logicalH);
                    for (let i = particles.length - 1; i >= 0; i--) {
                        const p = particles[i];
                        p.vy += 0.28; // Gravity
                        p.x += p.vx;
                        p.y += p.vy;
                        p.rot += p.vrot;
                        if (p.y > p.floorY && p.vy > 0) {
                            p.y = p.floorY;
                            p.vy *= -0.42; // Voxel bounce!
                            p.vx *= 0.72;
                        }
                        p.life -= p.decay;
                        if (p.life <= 0) {
                            particles.splice(i, 1);
                            continue;
                        }
                        // Draw crisp 3D-shaded mini cube
                        ctx.save();
                        ctx.globalAlpha = Math.max(0, p.life);
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot);
                        const s = p.size;
                        ctx.fillStyle = p.color;
                        ctx.fillRect(-s / 2, -s / 2, s, s);
                        ctx.fillStyle = 'rgba(255,255,255,0.35)';
                        ctx.fillRect(-s / 2, -s / 2, s, Math.max(2, s * 0.3));
                        ctx.strokeStyle = '#1e2420';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(-s / 2, -s / 2, s, s);
                        ctx.restore();
                    }
                    if (particles.length > 0) {
                        requestAnimationFrame(stepVoxels);
                    } else {
                        animRunning = false;
                        ctx.clearRect(0, 0, logicalW, logicalH);
                    }
                }

                const placed = new Set();

                function updateHotbarUI() {
                    document.querySelectorAll('.mc-slot[data-mc-block]').forEach((slot) => {
                        const key = slot.getAttribute('data-mc-block');
                        const isPlaced = placed.has(key);
                        slot.classList.toggle('placed', isPlaced);
                        slot.setAttribute('aria-pressed', String(isPlaced));
                    });
                    if (countEl) {
                        countEl.textContent = `${placed.size} / ${Object.keys(BLOCK_DEFS).length} Blocks Placed`;
                    }
                    contactFormStore.updateDrafting(null, null, { blocksPlaced: placed.size, action: 'sync' });
                }

                function addBlock(key, animate = true) {
                    if (placed.has(key) || !BLOCK_DEFS[key]) return;
                    const def = BLOCK_DEFS[key];
                    placed.add(key);
                    updateHotbarUI();

                    const block = document.createElement('div');
                    block.className = `mc-block-field ${animate ? 'mc-block-placing' : ''}`;
                    block.setAttribute('data-block-key', key);
                    block.setAttribute('data-material', def.material);
                    block.innerHTML = `
                        <div class="mc-crack-overlay" aria-hidden="true"></div>
                        <div class="flex items-center justify-between gap-2 mb-1.5">
                            <label for="mc-input-${key}" class="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#1e2420]">
                                <span>${def.label}</span>
                                <span class="border border-[#222924] bg-[#f6f2e8] px-1.5 py-0.5 text-[10px] text-[#556058]">${def.badge}</span>
                            </label>
                            <button type="button" class="mc-break-btn" data-break-key="${key}" aria-label="Remove ${def.label} field">
                                <svg class="px-icon" viewBox="0 0 16 16" aria-hidden="true">
                                    <rect x="3" y="2" width="8" height="2" fill="#38bdf8" stroke="#222924" stroke-width="1" />
                                    <rect x="9" y="4" width="3" height="2" fill="#0284c7" stroke="#222924" stroke-width="1" />
                                    <rect x="6" y="4" width="2" height="10" fill="#7d491c" stroke="#222924" stroke-width="1" />
                                </svg>
                                <span>Break</span>
                            </button>
                        </div>
                        <input id="mc-input-${key}" name="${key}" type="${def.type}" placeholder="${def.placeholder}"
                            data-villager-role="drafting" data-field="${key}"
                            data-block-input="true" data-block-label="${def.label}" class="pixel-input" />
                    `;

                    const inputEl = block.querySelector('[data-block-input]');
                    if (inputEl) {
                        inputEl.addEventListener('focus', () => contactFormStore.setFocus('drafting', key));
                        inputEl.addEventListener('blur', () => contactFormStore.setFocus(null, null));
                        ['input', 'change'].forEach((ev) =>
                            inputEl.addEventListener(ev, () =>
                                contactFormStore.updateDrafting(key, inputEl.value, {
                                    label: def.label,
                                    blocksPlaced: placed.size
                                })
                            )
                        );
                    }

                    block.querySelector('[data-break-key]').addEventListener('click', () => removeBlock(key));
                    container.appendChild(block);

                    if (animate) {
                        playBlockSfx('place');
                        contactFormStore.updateDrafting(key, '', {
                            label: def.label,
                            blocksPlaced: placed.size,
                            action: 'place',
                            color: def.colors[0]
                        });
                        requestAnimationFrame(() => spawnVoxels(block, def.colors, 'place'));
                        setTimeout(() => block.classList.remove('mc-block-placing'), 460);
                    }
                }

                function removeBlock(key) {
                    if (!placed.has(key)) return;
                    const block = container.querySelector(`[data-block-key="${key}"]`);
                    const def = BLOCK_DEFS[key];
                    placed.delete(key);
                    updateHotbarUI();
                    contactFormStore.updateDrafting(key, null, {
                        label: def.label,
                        blocksPlaced: placed.size,
                        action: 'break',
                        color: def.colors[0]
                    });
                    if (!block) return;

                    if (prefersReducedMotion) {
                        block.remove();
                        return;
                    }

                    // Stage 1: Pickaxe hit-shake + Minecraft crack fissures
                    block.classList.add('mc-block-mining');
                    playBlockSfx('break');

                    // Stage 2: Shatter into 3D tumbling voxel cubes + 3D recede
                    setTimeout(() => {
                        spawnVoxels(block, def.colors, 'break');
                        block.classList.remove('mc-block-mining');
                        block.classList.add('mc-block-breaking');
                        setTimeout(() => block.remove(), 290);
                    }, 180);
                }

                // Wire up hotbar slots
                document.querySelectorAll('.mc-slot[data-mc-block]').forEach((slot) => {
                    slot.addEventListener('click', () => {
                        const key = slot.getAttribute('data-mc-block');
                        if (placed.has(key)) removeBlock(key);
                        else addBlock(key, true);
                    });
                });

                // Place All / Mine All buttons
                const buildAllBtn = document.getElementById('mc-build-all-btn');
                const clearAllBtn = document.getElementById('mc-clear-all-btn');
                if (buildAllBtn) {
                    buildAllBtn.addEventListener('click', () => {
                        let delay = 0;
                        Object.keys(BLOCK_DEFS).forEach((key) => {
                            if (!placed.has(key)) {
                                setTimeout(() => addBlock(key, true), delay);
                                delay += 110;
                            }
                        });
                    });
                }
                if (clearAllBtn) {
                    clearAllBtn.addEventListener('click', () => {
                        let delay = 0;
                        Array.from(placed).reverse().forEach((key) => {
                            setTimeout(() => removeBlock(key), delay);
                            delay += 95;
                        });
                    });
                }

                // Wire collapsible optional Minecraft hotbar drawer (collapsed by default, 0 / 5 placed)
                const toggleBtn = document.getElementById('mc-hotbar-toggle');
                const drawer = document.getElementById('mc-hotbar-drawer');
                const arrow = document.getElementById('mc-toggle-arrow');
                if (toggleBtn && drawer) {
                    toggleBtn.addEventListener('click', () => {
                        const isOpen = drawer.classList.toggle('open');
                        toggleBtn.setAttribute('aria-expanded', String(isOpen));
                        if (arrow) arrow.textContent = isOpen ? '▴' : '▾';
                    });
                }
                updateHotbarUI();
            }

            /* -----------------------------------------------------------------------
               5C. MINECRAFT MINI-WORKER VILLAGER CREW STAGE
               ----------------------------------------------------------------------- */
            function setupVillagerCrew() {
                const canvas = document.getElementById('mc-villager-stage');
                const wrap = document.getElementById('villager-stage-wrap');
                const cardEl = document.getElementById('villager-crew-card');
                const statusEl = document.getElementById('villager-status');
                if (!canvas || !wrap) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                const PIXEL = 4;
                let cols = 180;
                let rows = 28;
                let crewScale = 2;

                function resize() {
                    const rect = wrap.getBoundingClientRect();
                    crewScale = Math.max(2, Math.min(3, Math.round(window.devicePixelRatio || 2)));
                    cols = Math.max(84, Math.floor(rect.width / PIXEL));
                    rows = Math.max(26, Math.floor(rect.height / PIXEL));
                    canvas.width = cols * crewScale;
                    canvas.height = rows * crewScale;
                    ctx.setTransform(crewScale, 0, 0, crewScale, 0, 0);
                    ctx.imageSmoothingEnabled = false;
                }
                resize();
                window.addEventListener('resize', () => {
                    resize();
                    if (prefersReducedMotion && villagerLoop) villagerLoop.renderOnce();
                }, { passive: true });

                const px = (x, y, w, h, c) => {
                    ctx.fillStyle = c;
                    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
                };

                // 3 Specialized Villagers: Intake (Name & Email), Drafting (Message & Optional), Dispatch (Send & Copy)
                const villagers = [
                    {
                        role: 'intake',
                        stationRatio: 0.24,
                        x: 28,
                        targetX: 28,
                        dir: 1,
                        speed: 14,
                        robe: '#3f7e2a',     // Intake green robe
                        apron: '#d99b52',
                        hat: '#5aa83c',
                        hop: 0,
                        action: 'idle',
                        actionTimer: 0,
                        carryColor: '#5aa83c',
                        walkPhase: 0
                    },
                    {
                        role: 'drafting',
                        stationRatio: 0.52,
                        x: 78,
                        targetX: 78,
                        dir: 1,
                        speed: 15,
                        robe: '#6b4c35',     // Drafting mason/scribe brown robe
                        apron: '#f6f2e8',
                        hat: '#b87634',
                        hop: 0,
                        action: 'idle',
                        actionTimer: 0,
                        carryColor: '#d99b52',
                        walkPhase: 1.5
                    },
                    {
                        role: 'dispatch',
                        stationRatio: 0.80,
                        x: 122,
                        targetX: 122,
                        dir: -1,
                        speed: 14,
                        robe: '#f1f5f9',     // Dispatch courier white/gold robe
                        apron: '#eab308',
                        hat: '#075985',
                        hop: 0,
                        action: 'idle',
                        actionTimer: 0,
                        carryColor: '#10b981',
                        walkPhase: 3.1
                    }
                ];

                const byRole = Object.fromEntries(villagers.map((v) => [v.role, v]));

                const floaters = []; // Floating emeralds, sparks & hearts
                // Minecraft Villager NPC lines: 1 short sentence (6-12 words), "..." slow pacing, 1 idea per turn
                const QUOTES = [
                    'Hrmm... Harshit builds ML tools... want to see one?',
                    'Hmm... LLM Pipeline Explorer is live on Vercel... check it out.',
                    'The physics lander bounces smooth... at 60 FPS.',
                    'Hrmm... real open-source PRs... Playwright and Appwrite too.',
                    'Hmm... open the hotbar... try placing a block.',
                    'Drop your message below... I will deliver it.'
                ];
                let quoteTurn = 0;

                const statusTypewriter = createDialogueTypewriter(statusEl, {
                    charMs: 65,
                    sentencePauseMs: 220,
                    clausePauseMs: 120
                });

                if (statusEl) {
                    statusEl.style.cursor = 'pointer';
                    statusEl.title = 'Click to reveal full line';
                    statusEl.addEventListener('click', () => statusTypewriter.reveal());
                }

                function setStatus(msg) {
                    statusTypewriter.start(msg);
                }

                // Initial slow Villager greeting in the chat box
                setStatus('Hrmm... I placed the blocks... leave a note below.');

                function spawnFloater(x, y, type, color) {
                    floaters.push({
                        x,
                        y,
                        vy: -9 - Math.random() * 6,
                        vx: (Math.random() - 0.5) * 6,
                        life: 1.0,
                        type,
                        color
                    });
                }

                function drawVillager(v, groundY) {
                    const y = Math.floor(groundY - v.hop);
                    const x = Math.floor(v.x);
                    const step = v.action === 'idle' && Math.abs(v.targetX - v.x) < 1.2 ? 0 : Math.sin(v.walkPhase * 8);
                    const legL = step > 0.25 ? -1 : 0;
                    const legR = step < -0.25 ? -1 : 0;

                    // Ground shadow
                    px(x - 3, groundY, 7, 1, 'rgba(30,36,32,0.35)');

                    // Legs (boots)
                    px(x - 2, y - 3 + legL, 2, 3 - legL, '#3b281c');
                    px(x + 1, y - 3 + legR, 2, 3 - legR, '#3b281c');

                    // Villager Robe + Profession Apron
                    px(x - 2, y - 9, 5, 6, v.robe);
                    px(x - 1, y - 8, 3, 4, v.apron);
                    // Crossed villager sleeves
                    px(x - 3, y - 8, 1, 3, v.robe);
                    px(x + 3, y - 8, 1, 3, v.robe);

                    // Iconic Tall Minecraft Villager Head
                    px(x - 2, y - 16, 5, 7, '#d9a47c');
                    // Profession Hat / Headband
                    px(x - 2, y - 17, 5, 2, v.hat);
                    // Unibrow
                    px(x - 2, y - 14, 5, 1, '#4a290f');
                    // Green Villager Eyes
                    const eyeX = v.dir > 0 ? x : x - 2;
                    px(eyeX, y - 13, 1, 1, '#ffffff');
                    px(eyeX + 1, y - 13, 1, 1, '#16a34a');
                    // Iconic Protruding Blocky Villager Nose!
                    const noseX = v.dir > 0 ? x + 2 : x - 3;
                    px(noseX, y - 12, 2, 3, '#c48b63');

                    // Action Tool / Carried 3D Block
                    if (v.action === 'place' && v.actionTimer > 0) {
                        // Carrying a glowing block overhead!
                        px(x - 2, y - 22, 5, 4, v.carryColor);
                        px(x - 2, y - 22, 5, 1, 'rgba(255,255,255,0.45)');
                        px(x - 2, y - 18, 5, 1, '#1e2420');
                    } else if (v.action === 'break' && v.actionTimer > 0) {
                        // Swinging Minecraft Stone Pickaxe!
                        const swing = Math.sin(v.actionTimer * 28) > 0 ? -2 : 1;
                        const pxBase = v.dir > 0 ? x + 4 : x - 5;
                        px(pxBase, y - 11 + swing, 1, 5, '#7d491c');
                        px(pxBase - 1, y - 12 + swing, 4, 1, '#38bdf8');
                        px(pxBase - 2, y - 11 + swing, 1, 1, '#0284c7');
                        px(pxBase + 3, y - 11 + swing, 1, 1, '#0284c7');
                    } else if (v.action === 'send' && v.actionTimer > 0) {
                        // Holding an Emerald aloft!
                        px(x, y - 21, 2, 3, '#10b981');
                        px(x, y - 20, 1, 1, '#a7f3d0');
                    }
                }

                function drawProps(groundY) {
                    // Little Minecraft Crafting Table on the left
                    const ctX = 10;
                    px(ctX, groundY - 7, 8, 7, '#b87634');
                    px(ctX, groundY - 7, 8, 2, '#7d491c');
                    px(ctX + 1, groundY - 6, 2, 1, '#d99b52');
                    px(ctX + 5, groundY - 6, 2, 1, '#d99b52');
                    px(ctX + 2, groundY - 4, 4, 3, '#633c1a');

                    // Wooden Mailbox on the right
                    const mbX = cols - 18;
                    px(mbX + 3, groundY - 5, 2, 5, '#7d491c');
                    px(mbX, groundY - 10, 8, 5, '#b87634');
                    px(mbX, groundY - 10, 8, 1, '#4a290f');
                    px(mbX + 6, groundY - 9, 2, 2, '#ef4444'); // Red mail flag
                }

                // Helper: keep animations focus-scoped so only the active role animates
                function focusRoleVillager(activeRole) {
                    if (cardEl) cardEl.setAttribute('data-active-role', activeRole || 'idle');
                    villagers.forEach((v) => {
                        const homeX = Math.max(22, Math.min(cols - 24, Math.floor(cols * v.stationRatio)));
                        if (v.role !== activeRole) {
                            v.action = 'idle';
                            v.actionTimer = 0;
                            v.targetX = homeX;
                        } else {
                            v.targetX = homeX;
                        }
                    });
                }

                let lastStatusAt = 0;
                function announceStatus(msg, force = false) {
                    const now = performance.now();
                    if (!force && now - lastStatusAt < 900) return;
                    lastStatusAt = now;
                    setStatus(msg);
                }

                // 1. Focus slice: animate ONLY the villager mapped to the currently focused input
                contactFormStore.subscribe('focus', (state, meta) => {
                    focusRoleVillager(meta.role);
                    if (meta.role === 'intake') {
                        const v = byRole.intake;
                        v.action = 'place';
                        v.actionTimer = 1.4;
                        v.carryColor = meta.field === 'email' ? '#38bdf8' : '#5aa83c';
                        v.hop = 3;
                        announceStatus(meta.field === 'email'
                            ? 'Hrmm... Intake checking your email...'
                            : 'Hmm... Intake ready for your name...');
                    } else if (meta.role === 'drafting') {
                        const v = byRole.drafting;
                        v.action = 'place';
                        v.actionTimer = 1.4;
                        v.carryColor = '#d99b52';
                        v.hop = 3;
                        announceStatus('Hmm... Drafting villager listening to your note...');
                    } else if (meta.role === 'dispatch') {
                        const v = byRole.dispatch;
                        v.action = 'send';
                        v.actionTimer = 1.2;
                        v.hop = 3;
                    }
                });

                // 2. Intake Villager slice: Name & Email typing, paste/autofill & validation
                contactFormStore.subscribe('intake', (state, meta) => {
                    const v = byRole.intake;
                    if (!v) return;
                    if (state.focusedRole && state.focusedRole !== 'intake') return;
                    v.action = 'place';
                    v.actionTimer = 1.4;
                    v.hop = 2.6;
                    if (meta.field === 'email') {
                        v.carryColor = state.emailValid ? '#10b981' : '#f59e0b';
                        if (state.emailValid) {
                            spawnFloater(v.x, rows - 19, 'emerald', '#10b981');
                            announceStatus('Hrmm... email verified... intake block placed.');
                        } else if (state.email.length > 3) {
                            announceStatus('Hmm... email looks unfinished... keep typing.');
                        }
                    } else if (state.name.length >= 2) {
                        v.carryColor = '#5aa83c';
                        spawnFloater(v.x, rows - 18, 'block', '#5aa83c');
                        announceStatus(`Hrmm... nice to meet you, ${state.name.split(' ')[0]}...`);
                    }
                });

                // 3. Drafting Villager slice: Message & Optional Detail blocks
                contactFormStore.subscribe('drafting', (state, meta) => {
                    const v = byRole.drafting;
                    if (!v || meta.action === 'sync') return;
                    if (meta.action === 'place') {
                        focusRoleVillager('drafting');
                        v.action = 'place';
                        v.actionTimer = 1.8;
                        v.carryColor = meta.color || '#d99b52';
                        v.hop = 3.5;
                        spawnFloater(v.x, rows - 18, 'block', v.carryColor);
                        announceStatus(`Hrmm... placed ${meta.label}... ${state.blocksPlaced} of 5.`, true);
                    } else if (meta.action === 'break') {
                        focusRoleVillager('drafting');
                        v.action = 'break';
                        v.actionTimer = 1.6;
                        v.hop = 3;
                        for (let i = 0; i < 4; i++) {
                            spawnFloater(v.x, rows - 14, 'spark', meta.color || '#94a3b8');
                        }
                        announceStatus(`Hmm... mined ${meta.label}... ${state.blocksPlaced} of 5 left.`, true);
                    } else if (meta.field === 'message') {
                        v.action = 'place';
                        v.actionTimer = 1.2;
                        v.carryColor = '#d99b52';
                        v.hop = 2;
                        const len = state.message.trim().length;
                        if (len === 20 || len === 60 || len === 120) {
                            spawnFloater(v.x, rows - 18, 'block', '#d99b52');
                            announceStatus(`Hmm... drafting note... ${len} chars stacked.`);
                        }
                    } else if (meta.field) {
                        v.action = 'place';
                        v.actionTimer = 1.2;
                        v.hop = 2;
                        announceStatus(`Hrmm... saved ${meta.label}... nice detail.`);
                    }
                });

                // 4. Dispatch Villager slice: Send, Error, and Copy Email states
                contactFormStore.subscribe('dispatch', (state, meta) => {
                    focusRoleVillager('dispatch');
                    const v = byRole.dispatch;
                    if (!v) return;
                    if (meta.status === 'sent') {
                        v.action = 'send';
                        v.actionTimer = 2.6;
                        v.hop = 4.5;
                        v.targetX = cols - 24;
                        spawnFloater(v.x, rows - 20, 'emerald', '#10b981');
                        announceStatus('Hrmm... emerald deal... dispatching your note now.', true);
                    } else if (meta.status === 'copied') {
                        v.action = 'send';
                        v.actionTimer = 2.0;
                        v.hop = 4;
                        spawnFloater(v.x, rows - 20, 'emerald', '#10b981');
                        announceStatus('Hrmm... email copied... ready in your clipboard.', true);
                    } else if (meta.status === 'error') {
                        v.action = 'break';
                        v.actionTimer = 1.6;
                        v.hop = 2.5;
                        spawnFloater(v.x, rows - 16, 'spark', '#ef4444');
                        announceStatus('Hmm... check name, valid email, and message.', true);
                    }
                });

                // Click anywhere on the villager ledge: snap current line if typing, otherwise greet with next quote
                wrap.addEventListener('click', (e) => {
                    if (statusTypewriter.isRunning()) {
                        statusTypewriter.reveal();
                        return;
                    }
                    const rect = wrap.getBoundingClientRect();
                    const clickCol = Math.max(18, Math.min(cols - 22, ((e.clientX - rect.left) / rect.width) * cols));
                    let nearest = villagers[0];
                    let bestDist = Infinity;
                    villagers.forEach((v) => {
                        const dist = Math.abs(v.x - clickCol);
                        if (dist < bestDist) {
                            bestDist = dist;
                            nearest = v;
                        }
                    });
                    nearest.targetX = clickCol;
                    nearest.hop = 4.5;
                    nearest.action = 'send';
                    nearest.actionTimer = 1.2;
                    spawnFloater(nearest.x, rows - 19, 'emerald', '#10b981');
                    setStatus(QUOTES[quoteTurn % QUOTES.length]);
                    quoteTurn++;
                });

                let idleTimer = 0;

                const villagerLoop = createVisibilityLoop(wrap, (dt, now) => {
                    idleTimer += dt;

                    // Gentle idle patrol ONLY when no form field is focused
                    if (idleTimer > 2.8 && !contactFormStore.getState().focusedRole) {
                        idleTimer = 0;
                        const v = villagers[Math.floor(Math.random() * villagers.length)];
                        if (v.actionTimer <= 0) {
                            const homeX = Math.floor(cols * v.stationRatio);
                            v.targetX = Math.max(22, Math.min(cols - 24, homeX + Math.floor((Math.random() - 0.5) * 16)));
                        }
                    }

                    const groundY = rows - 5;
                    ctx.clearRect(0, 0, cols, rows);

                    // Sky + subtle clouds
                    px(0, 0, cols, groundY, '#dff4fc');
                    px(Math.floor((now * 0.004) % (cols + 20)) - 15, 3, 12, 2, '#ffffff');
                    px(Math.floor(((now * 0.003) + 60) % (cols + 20)) - 15, 5, 9, 2, '#ffffff');

                    // Grass top & cobblestone ledge
                    px(0, groundY, cols, 2, '#5aa83c');
                    px(0, groundY, cols, 1, '#78c850');
                    px(0, groundY + 2, cols, 3, '#7c827c');
                    for (let x = 0; x < cols; x += 6) {
                        px(x, groundY + 2, 1, 3, '#555955');
                    }

                    drawProps(groundY);

                    // Update & draw villagers
                    villagers.forEach((v) => {
                        if (!prefersReducedMotion) {
                            const dx = v.targetX - v.x;
                            if (Math.abs(dx) > 1.2) {
                                v.dir = dx > 0 ? 1 : -1;
                                const spd = v.actionTimer > 0 ? v.speed * 1.65 : v.speed;
                                v.x += Math.sign(dx) * Math.min(Math.abs(dx), spd * dt);
                                v.walkPhase += dt;
                            }
                            if (v.hop > 0) {
                                v.hop = Math.max(0, v.hop - dt * 16);
                            }
                            if (v.actionTimer > 0) {
                                v.actionTimer = Math.max(0, v.actionTimer - dt);
                                if (v.actionTimer === 0) v.action = 'idle';
                            }
                        } else {
                            v.x = Math.max(22, Math.min(cols - 24, Math.floor(cols * v.stationRatio)));
                        }
                        drawVillager(v, groundY);
                    });

                    // Floating emerald & spark particles
                    for (let i = floaters.length - 1; i >= 0; i--) {
                        const f = floaters[i];
                        f.x += f.vx * dt;
                        f.y += f.vy * dt;
                        f.life -= dt * 1.2;
                        if (f.life <= 0) {
                            floaters.splice(i, 1);
                            continue;
                        }
                        ctx.save();
                        ctx.globalAlpha = Math.max(0, f.life);
                        if (f.type === 'emerald') {
                            px(f.x, f.y, 2, 3, '#10b981');
                            px(f.x, f.y + 1, 1, 1, '#a7f3d0');
                        } else {
                            px(f.x, f.y, 2, 2, f.color);
                        }
                        ctx.restore();
                    }
                });

                if (prefersReducedMotion) villagerLoop.renderOnce();
                else villagerLoop.start();
            }

            /* -----------------------------------------------------------------------
               6. PROJECT FILTERS, MOBILE MENU & SCROLL-SPY
               ----------------------------------------------------------------------- */
            function setupFiltersAndNav() {
                // Project filter tabs
                const tabs = document.querySelectorAll('[data-filter]');
                const cards = document.querySelectorAll('.project-card');
                tabs.forEach((tab) => {
                    tab.addEventListener('click', () => {
                        const filter = tab.getAttribute('data-filter');
                        tabs.forEach((t) => {
                            t.classList.remove('active');
                            t.setAttribute('aria-selected', 'false');
                        });
                        tab.classList.add('active');
                        tab.setAttribute('aria-selected', 'true');
                        cards.forEach((card) => {
                            const cat = card.getAttribute('data-category');
                            card.style.display = (filter === 'all' || cat === filter) ? 'flex' : 'none';
                        });
                    });
                });

                // Mobile menu drawer
                const menuBtn = document.getElementById('mobile-menu-btn');
                const menu = document.getElementById('mobile-nav-menu');
                function closeMenu() {
                    if (!menu || !menuBtn) return;
                    menu.classList.add('hidden');
                    menuBtn.setAttribute('aria-expanded', 'false');
                }
                if (menuBtn && menu) {
                    menuBtn.addEventListener('click', () => {
                        const open = menu.classList.contains('hidden');
                        menu.classList.toggle('hidden', !open);
                        menuBtn.setAttribute('aria-expanded', String(open));
                    });
                    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
                    window.addEventListener('keydown', (e) => {
                        if (e.key === 'Escape') closeMenu();
                    });
                }

                // Scroll-spy active section link
                function updateActiveNav() {
                    const sections = document.querySelectorAll('section[data-section]');
                    const mid = window.innerHeight * 0.4;
                    let activeId = 'top';
                    sections.forEach((sec) => {
                        if (sec.getBoundingClientRect().top <= mid) {
                            activeId = sec.getAttribute('data-section');
                        }
                    });
                    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) {
                        activeId = 'contact';
                    }
                    document.querySelectorAll('[data-nav]').forEach((link) => {
                        const match = link.getAttribute('data-nav') === activeId;
                        link.classList.toggle('active', match);
                        if (match) link.setAttribute('aria-current', 'page');
                        else link.removeAttribute('aria-current');
                    });
                }
                window.addEventListener('scroll', updateActiveNav, { passive: true });
                updateActiveNav();
            }

            /* -----------------------------------------------------------------------
               7. INIT
               ----------------------------------------------------------------------- */
            /* -----------------------------------------------------------------------
               5F. ROAD STRIP VEHICLE CONTROLLER (Data-Driven + Visibility Pausing)
               ----------------------------------------------------------------------- */
            function setupRoadStrips() {
                const strips = Array.from(document.querySelectorAll('.road-strip'));
                if (!strips.length) return;

                // Hydrate CSS variables & dynamic steps(N) from data-frames, data-speed, data-delay
                strips.forEach((strip) => {
                    strip.querySelectorAll('.road-vehicle').forEach((el) => {
                        const frames = Math.max(1, parseInt(el.getAttribute('data-frames') || '4', 10));
                        const speed = Math.max(6, parseFloat(el.getAttribute('data-speed') || '18'));
                        const delay = parseFloat(el.getAttribute('data-delay') || '0');
                        el.style.setProperty('--frames', String(frames));
                        el.style.setProperty('--speed', `${speed}s`);
                        el.style.setProperty('--delay', `${delay}s`);
                        el.style.animationTimingFunction = `steps(${frames}), linear`;
                    });
                });

                const visibilityState = new WeakMap();
                function syncStrip(strip) {
                    const visible = visibilityState.get(strip) !== false;
                    const shouldPause = document.hidden || !visible || prefersReducedMotion || recruiterMode;
                    strip.classList.toggle('is-paused', shouldPause);
                }

                if ('IntersectionObserver' in window) {
                    const io = new IntersectionObserver((entries) => {
                        entries.forEach((entry) => {
                            visibilityState.set(entry.target, entry.isIntersecting);
                            syncStrip(entry.target);
                        });
                    }, { threshold: 0.01 });
                    strips.forEach((strip) => io.observe(strip));
                }

                document.addEventListener('visibilitychange', () => {
                    strips.forEach(syncStrip);
                });

                onViewModeChange(() => {
                    strips.forEach(syncStrip);
                });
            }

            window.addEventListener('DOMContentLoaded', () => {
                syncPersonJsonLd();
                renderProjectsGrid();
                renderOpenSourceSection();
                renderProofAndAbout();
                hydrateDemoLinks();
                setupViewModeToggle();
                setupRoadStrips();
                initHeroValley();
                renderRoom(0);
                document.querySelectorAll('.room-btn').forEach((btn, idx) => {
                    btn.addEventListener('click', () => renderRoom(idx));
                });
                document.getElementById('next-room-btn').addEventListener('click', () => {
                    renderRoom(currentRoomIdx + 1);
                });
                setupSfxMuteToggle();
                setupMiniDemos();
                setupCaseStudyModal();
                setupVillagerCrew();
                setupVillagerTextBuilder();
                setupContactSection();
                setupMinecraftFormBlocks();
                setupFiltersAndNav();
                setupProjectViewAchievement();
                setupEasterEggs();
            });

            /* -----------------------------------------------------------------------
               5D. PARALLEL VILLAGER TEXT BUILDER (Worker Pool + Shared rAF Scheduler)
               ----------------------------------------------------------------------- */
            function setupVillagerTextBuilder() {
                const hudBtn = document.getElementById('mc-build-hud');
                const ticksWrap = document.getElementById('mc-hud-ticks');
                const pctEl = document.getElementById('mc-hud-pct');
                const stateEl = document.getElementById('mc-hud-state');
                const countsEl = document.getElementById('mc-hud-counts');
                const dock = document.getElementById('mc-scaffold-dock');
                const foremanSign = document.getElementById('mc-foreman-sign');
                const scaffoldWrap = document.getElementById('mc-scaffold-villagers');

                // Section-to-villager squads: multi-heading sections (#work, #process) split work across 3–4 villagers!
                const SECTION_WORKER_SQUADS = {
                    top: [0],             // Green
                    work: [1, 2, 3, 4],   // 4 villagers (Red, Gold, Sky, Purple) split the 8 Work headings
                    process: [2, 3, 4],   // 3 villagers (Gold, Sky, Purple) split the 5 Process headings
                    opensource: [3],      // Sky
                    about: [4],           // Purple
                    contact: [5]          // Teal
                };
                const WORKER_POOL_SIZE = 6;
                const MOBILE_MAX_SQUAD = 2;
                const WORKER_STAGGER_MS = 160;
                const BUILD_SPEED = 1; // 1 = normal, 2 = fast
                const BASE_CHAR_MS = 65;
                const ITEM_REST_MS = 220; // brief pause between headings inside the same section

                // Render 14 segmented pixel ticks in Build HUD
                const TICK_COUNT = 14;
                if (ticksWrap) {
                    ticksWrap.innerHTML = '';
                    for (let i = 0; i < TICK_COUNT; i++) {
                        const t = document.createElement('span');
                        t.className = 'mc-hud-tick';
                        ticksWrap.appendChild(t);
                    }
                }

                // 6 colorful Minecraft Villager palettes shared by dock & floating worker pool
                const WORKER_PALETTE = [
                    { hat: '#5aa83c', robe: '#3f7e2a', apron: '#d99b52' }, // 0: Green
                    { hat: '#ef4444', robe: '#9b2c2c', apron: '#fef3c7' }, // 1: Red
                    { hat: '#ffd84d', robe: '#b87634', apron: '#f6f2e8' }, // 2: Gold
                    { hat: '#38bdf8', robe: '#075985', apron: '#e0f2fe' }, // 3: Sky
                    { hat: '#a855f7', robe: '#6b21a8', apron: '#f3e8ff' }, // 4: Purple
                    { hat: '#14b8a6', robe: '#115e59', apron: '#ccfbf1' }  // 5: Teal
                ];

                function buildFloatingWorkerSvg(p) {
                    return `
                        <svg viewBox="0 0 16 20" shape-rendering="crispEdges" class="w-full h-full">
                            <rect x="5" y="0" width="6" height="4" fill="#5aa83c" />
                            <rect x="5" y="0" width="6" height="1" fill="#8ee063" />
                            <rect x="5" y="3" width="6" height="1" fill="#222924" />
                            <rect x="4" y="4" width="8" height="2" fill="${p.hat}" />
                            <rect x="5" y="6" width="6" height="6" fill="#d9a47c" />
                            <rect x="5" y="7" width="6" height="1" fill="#4a290f" />
                            <rect x="6" y="8" width="1" height="1" fill="#ffffff" />
                            <rect x="7" y="8" width="1" height="1" fill="#16a34a" />
                            <rect x="9" y="8" width="1" height="1" fill="#16a34a" />
                            <rect x="7" y="9" width="2" height="3" fill="#c48b63" />
                            <rect x="4" y="12" width="8" height="5" fill="${p.robe}" />
                            <rect x="6" y="13" width="4" height="3" fill="${p.apron}" />
                            <rect x="5" y="17" width="2" height="3" fill="#3b281c" />
                            <rect x="9" y="17" width="2" height="3" fill="#3b281c" />
                        </svg>
                    `;
                }

                // Render 6 villager SVGs on the bottom-left scaffold dock (indexed 0..5)
                const dockVillagers = [];
                if (scaffoldWrap) {
                    WORKER_PALETTE.forEach((p, idx) => {
                        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                        svg.setAttribute('viewBox', '0 0 12 16');
                        svg.setAttribute('shape-rendering', 'crispEdges');
                        svg.setAttribute('class', 'mc-scaffold-villager');
                        svg.setAttribute('data-worker-id', String(idx));
                        svg.innerHTML = `
                            <rect x="2" y="0" width="8" height="2" fill="${p.hat}" />
                            <rect x="3" y="2" width="6" height="5" fill="#d9a47c" />
                            <rect x="3" y="3" width="6" height="1" fill="#4a290f" />
                            <rect x="4" y="4" width="1" height="1" fill="#16a34a" />
                            <rect x="7" y="4" width="1" height="1" fill="#16a34a" />
                            <rect x="5" y="5" width="2" height="2" fill="#c48b63" />
                            <rect x="2" y="7" width="8" height="6" fill="${p.robe}" />
                            <rect x="4" y="8" width="4" height="4" fill="${p.apron}" />
                            <rect x="3" y="13" width="2" height="3" fill="#3b281c" />
                            <rect x="7" y="13" width="2" height="3" fill="#3b281c" />
                        `;
                        scaffoldWrap.appendChild(svg);
                        dockVillagers.push(svg);
                    });
                }

                // Create pool of N floating worker sprites with matching palettes
                const workers = [];
                for (let i = 0; i < WORKER_POOL_SIZE; i++) {
                    const palette = WORKER_PALETTE[i % WORKER_PALETTE.length];
                    const spriteEl = document.createElement('div');
                    spriteEl.className = 'mc-text-worker';
                    spriteEl.setAttribute('aria-hidden', 'true');
                    spriteEl.setAttribute('data-worker-id', String(i));
                    spriteEl.innerHTML = buildFloatingWorkerSvg(palette);
                    document.body.appendChild(spriteEl);

                    workers.push({
                        id: i,
                        queue: [],
                        item: null,
                        lastTick: 0,
                        nextDelay: 0,
                        startAt: 0,
                        cursorEl: null,
                        active: false,
                        spriteEl,
                        dockEl: dockVillagers[i] || null,
                        // ±15% per-worker pace jitter so each section's villager feels natural
                        jitter: 0.85 + Math.random() * 0.30
                    });
                }

                // Collect plain-text headings & titles across sections to build live
                const SECTION_LABELS = {
                    top: 'Hero',
                    work: 'Work',
                    process: 'Process',
                    opensource: 'Open Source',
                    about: 'About',
                    contact: 'Contact'
                };

                const selectors = [
                    '#top h1',
                    '#work h2',
                    '#work article h3',
                    '#process h2',
                    '#process h3',
                    '#opensource h2',
                    '#about h2',
                    '#contact h2'
                ];

                const items = [];
                document.querySelectorAll(selectors.join(', ')).forEach((el) => {
                    // Only target pure text elements (no child HTML tags to corrupt)
                    if (el.children.length > 0) return;
                    const full = el.textContent.replace(/\s+/g, ' ').trim();
                    if (!full) return;
                    const sec = el.closest('section[data-section]');
                    const secId = sec ? sec.getAttribute('data-section') : 'top';
                    items.push({
                        el,
                        full,
                        secId,
                        built: 0,
                        started: false,
                        assigned: false,
                        done: false
                    });
                    // Preserve accessible heading text for SEO & screen readers even during animation
                    el.setAttribute('aria-label', full);
                });

                const totalChars = items.reduce((acc, it) => acc + it.full.length, 0) || 1;
                const triggeredSections = new Set();
                let rafId = null;
                let replayTimer = null;
                let buildToken = 0; // Cancellation token to prevent overlapping builds / leaked loops
                let allFinished = false;
                let buildActive = false;

                function hasActiveWorkers() {
                    return workers.some((w) => (w.active && w.item) || w.queue.length > 0);
                }

                function updateHud() {
                    const builtChars = items.reduce((acc, it) => acc + it.built, 0);
                    const remaining = Math.max(0, totalChars - builtChars);
                    const pct = Math.min(100, Math.round((builtChars / totalChars) * 100));

                    const isWorking = hasActiveWorkers();
                    allFinished = remaining === 0;

                    if (pctEl) pctEl.textContent = `${pct}%`;
                    if (stateEl) {
                        stateEl.textContent = allFinished
                            ? 'Ready'
                            : (isWorking ? 'Building' : 'Waiting');
                    }
                    if (countsEl) {
                        countsEl.textContent = allFinished
                            ? 'All Built! Click to Replay'
                            : `${builtChars.toLocaleString()} of ${totalChars.toLocaleString()} characters built`;
                    }
                    if (ticksWrap) {
                        const filledCount = Math.round((pct / 100) * TICK_COUNT);
                        Array.from(ticksWrap.children).forEach((tick, i) => {
                            tick.classList.toggle('filled', i < filledCount);
                        });
                    }

                    // Foreman sign: show active section villager or next unreached section
                    if (foremanSign) {
                        if (allFinished) {
                            foremanSign.textContent = 'All Built! Click to Replay';
                        } else {
                            const activeItem = workers.find((w) => w.item)?.item;
                            if (activeItem) {
                                const name = SECTION_LABELS[activeItem.secId] || 'Portfolio';
                                foremanSign.textContent = `Building: ${name}...`;
                            } else {
                                const nextUnreached = items.find((it) => !it.done);
                                const name = nextUnreached ? (SECTION_LABELS[nextUnreached.secId] || 'Portfolio') : 'Portfolio';
                                foremanSign.textContent = `Scroll to ${name}...`;
                            }
                        }
                    }

                    if (dock) dock.classList.toggle('building', isWorking);
                }

                // Helper: render animated text inside aria-hidden span while keeping permanent sr-only semantic text
                function renderHeadingProgress(it, visibleText, withCursor) {
                    let sr = it.el.querySelector('.sr-only');
                    let vis = it.el.querySelector('.mc-build-visible');
                    if (!sr || !vis) {
                        it.el.textContent = '';
                        sr = document.createElement('span');
                        sr.className = 'sr-only';
                        sr.textContent = it.full;
                        vis = document.createElement('span');
                        vis.className = 'mc-build-visible';
                        vis.setAttribute('aria-hidden', 'true');
                        it.el.append(sr, vis);
                    }
                    vis.textContent = visibleText;
                    if (withCursor) {
                        const cursor = document.createElement('span');
                        cursor.className = 'mc-typing-cursor';
                        vis.appendChild(cursor);
                        return cursor;
                    }
                    return null;
                }

                function computeCharDelay(it, worker) {
                    const ch = it.full[it.built - 1];
                    const nextCh = it.full[it.built];
                    let base = BASE_CHAR_MS;
                    if ((ch === '.' && nextCh !== '.') || ch === '!' || ch === '?' || ch === '…') {
                        base = 220;
                    } else if (ch === ',' || ch === ';' || ch === ':') {
                        base = 120;
                    }
                    return Math.max(12, Math.round((base * worker.jitter) / BUILD_SPEED));
                }

                // Position all active worker sprites in one pass with vertical overlap avoidance
                function positionAllWorkers() {
                    const placed = [];
                    const SPRITE_W = 34;
                    const SPRITE_H = 40;
                    const minTop = 56;
                    const maxTop = Math.max(minTop, window.innerHeight - SPRITE_H - 8);

                    workers.forEach((w) => {
                        if (!w.active || !w.cursorEl || !w.cursorEl.isConnected) {
                            w.spriteEl.classList.remove('active');
                            return;
                        }
                        const rect = w.cursorEl.getBoundingClientRect();
                        if (rect.top < 50 || rect.bottom > window.innerHeight - 20) {
                            w.spriteEl.classList.remove('active');
                            return;
                        }

                        let x = Math.min(window.innerWidth - SPRITE_W - 10, rect.right + 4);
                        let y = Math.min(maxTop, Math.max(minTop, rect.top - 22));

                        // Nudge vertically if overlapping an already-placed worker sprite
                        let attempts = 0;
                        while (
                            attempts < 4 &&
                            placed.some((p) => Math.abs(x - p.x) < SPRITE_W && Math.abs(y - p.y) < SPRITE_H - 2)
                        ) {
                            attempts++;
                            const offset = attempts % 2 === 1 ? -SPRITE_H : SPRITE_H;
                            const candidate = y + offset * Math.ceil(attempts / 2);
                            if (candidate >= minTop && candidate <= maxTop) {
                                y = candidate;
                            } else {
                                y = Math.min(maxTop, Math.max(minTop, y - offset));
                            }
                        }

                        placed.push({ x, y });
                        w.spriteEl.style.left = `${Math.round(x)}px`;
                        w.spriteEl.style.top = `${Math.round(y)}px`;
                        w.spriteEl.classList.add('active');
                    });
                }

                function setWorkerDockState(w, working) {
                    if (w.dockEl) {
                        w.dockEl.classList.toggle('is-working', Boolean(working));
                    }
                }

                function clearWorker(w, clearQueue = true) {
                    if (clearQueue) w.queue = [];
                    w.item = null;
                    w.cursorEl = null;
                    w.active = false;
                    w.nextDelay = 0;
                    w.startAt = 0;
                    w.spriteEl.classList.remove('active', 'is-paused');
                    setWorkerDockState(w, false);
                }

                function stopScheduler() {
                    if (rafId !== null) {
                        cancelAnimationFrame(rafId);
                        rafId = null;
                    }
                }

                // Assign each section's dedicated villager its next queued heading
                function assignIdleWorkers(now) {
                    for (let i = 0; i < workers.length; i++) {
                        const w = workers[i];
                        if (w.active || w.item) continue;
                        if (now < w.startAt) continue;

                        let nextItem = null;
                        while (w.queue.length > 0) {
                            const cand = w.queue.shift();
                            if (cand && !cand.assigned && !cand.done) {
                                nextItem = cand;
                                break;
                            }
                        }
                        if (!nextItem) continue;

                        nextItem.assigned = true;
                        w.item = nextItem;
                        w.active = true;
                        w.cursorEl = null;
                        w.lastTick = now;
                        w.nextDelay = 0;
                        w.spriteEl.classList.remove('is-paused');
                        setWorkerDockState(w, true);
                    }
                }

                // Single shared requestAnimationFrame scheduler driving reached-section villagers
                function tickWorkers(now, expectedToken) {
                    if (expectedToken !== buildToken || document.hidden || recruiterMode) {
                        rafId = null;
                        return;
                    }

                    assignIdleWorkers(now);

                    let hudDirty = false;
                    let anyPositioned = false;

                    for (let i = 0; i < workers.length; i++) {
                        const w = workers[i];
                        if (!w.active || !w.item) continue;
                        if (now - w.lastTick < w.nextDelay) continue;

                        const it = w.item;
                        it.built = Math.min(it.full.length, it.built + 1);
                        w.lastTick = now;
                        hudDirty = true;

                        if (it.built >= it.full.length) {
                            it.el.textContent = it.full;
                            it.done = true;
                            playVillagerWorkSfx('finish', w.id);
                            clearWorker(w, false);
                            w.startAt = now + Math.round(ITEM_REST_MS / BUILD_SPEED);
                        } else {
                            w.cursorEl = renderHeadingProgress(it, it.full.slice(0, it.built), true);
                            w.nextDelay = computeCharDelay(it, w);
                            if (it.full[it.built - 1] !== ' ') {
                                playVillagerWorkSfx('tap', w.id);
                            }
                            anyPositioned = true;
                        }
                    }

                    if (anyPositioned || hasActiveWorkers()) {
                        positionAllWorkers();
                    }
                    if (hudDirty) {
                        updateHud();
                    }

                    const stillNeeded =
                        hasActiveWorkers() ||
                        workers.some((w) => w.startAt > now && w.queue.length > 0);

                    if (stillNeeded && expectedToken === buildToken) {
                        rafId = requestAnimationFrame((ts) => tickWorkers(ts, expectedToken));
                    } else {
                        rafId = null;
                        updateHud();
                    }
                }

                function ensureSchedulerRunning() {
                    if (rafId !== null || document.hidden || prefersReducedMotion || recruiterMode) return;
                    const token = buildToken;
                    rafId = requestAnimationFrame((ts) => tickWorkers(ts, token));
                }

                function finishAllInstantly() {
                    buildToken++;
                    buildActive = false;
                    clearTimeout(replayTimer);
                    replayTimer = null;
                    stopScheduler();
                    triggeredSections.clear();
                    workers.forEach((w) => clearWorker(w, true));
                    items.forEach((it) => {
                        it.built = it.full.length;
                        it.started = true;
                        it.assigned = true;
                        it.done = true;
                        it.el.textContent = it.full;
                    });
                    updateHud();
                }

                function enqueueItem(it, preferredWorkerIdx = null, staggerMs = 0) {
                    if (!it || it.started || it.done) return;
                    if (prefersReducedMotion) {
                        finishAllInstantly();
                        return;
                    }
                    const squad = SECTION_WORKER_SQUADS[it.secId] || [0];
                    const workerIdx = preferredWorkerIdx !== null ? preferredWorkerIdx : squad[0];
                    const worker = workers[workerIdx] || workers[0];
                    it.started = true;
                    if (staggerMs > 0 && !worker.active && worker.queue.length === 0) {
                        worker.startAt = Math.max(worker.startAt, performance.now() + staggerMs);
                    }
                    worker.queue.push(it);
                    ensureSchedulerRunning();
                }

                // Wake up a section's villager squad (3–4 parallel villagers on Work/Process) when reached
                function triggerSection(secId) {
                    if (!buildActive || recruiterMode || prefersReducedMotion || !secId) return;
                    if (triggeredSections.has(secId)) return;
                    triggeredSections.add(secId);

                    const rawSquad = SECTION_WORKER_SQUADS[secId] || [0];
                    const maxSquad = window.innerWidth < 640 ? MOBILE_MAX_SQUAD : rawSquad.length;
                    const squad = rawSquad.slice(0, Math.max(1, maxSquad));

                    let idxInSec = 0;
                    items.forEach((it) => {
                        if (it.secId === secId && !it.started && !it.done) {
                            const workerIdx = squad[idxInSec % squad.length];
                            const stagger = idxInSec < squad.length ? idxInSec * WORKER_STAGGER_MS : 0;
                            enqueueItem(it, workerIdx, stagger);
                            idxInSec++;
                        }
                    });
                    if (idxInSec > 0) playVillagerWorkSfx('hmm', squad[0]);
                    updateHud();
                }

                function checkReachedSections() {
                    if (!buildActive || recruiterMode || prefersReducedMotion) return;
                    const enterLine = window.innerHeight * 0.78;
                    document.querySelectorAll('section[data-section]').forEach((sec) => {
                        const secId = sec.getAttribute('data-section');
                        if (!secId || triggeredSections.has(secId)) return;
                        const rect = sec.getBoundingClientRect();
                        if (rect.top <= enterLine && rect.bottom >= 80) {
                            triggerSection(secId);
                        }
                    });
                }

                // Observe each section[data-section] so its villager moves as soon as you reach it
                let sectionObserver = null;
                function attachSectionObserver() {
                    if (sectionObserver) {
                        sectionObserver.disconnect();
                        sectionObserver = null;
                    }
                    if (!('IntersectionObserver' in window)) return;
                    sectionObserver = new IntersectionObserver(
                        (entries) => {
                            if (!buildActive || recruiterMode) return;
                            entries.forEach((entry) => {
                                if (entry.isIntersecting) {
                                    const secId = entry.target.getAttribute('data-section');
                                    triggerSection(secId);
                                }
                            });
                        },
                        { rootMargin: '0px 0px -18% 0px', threshold: 0.08 }
                    );
                    document.querySelectorAll('section[data-section]').forEach((sec) => sectionObserver.observe(sec));
                }

                function startFreshBuild() {
                    if (prefersReducedMotion) {
                        finishAllInstantly();
                        return;
                    }
                    buildToken++;
                    buildActive = true;
                    clearTimeout(replayTimer);
                    replayTimer = null;
                    stopScheduler();
                    triggeredSections.clear();
                    workers.forEach((w) => {
                        clearWorker(w, true);
                        // Refresh ±15% jitter per build so each replay feels organic
                        w.jitter = 0.85 + Math.random() * 0.30;
                    });
                    items.forEach((it) => {
                        it.built = 0;
                        it.started = false;
                        it.assigned = false;
                        it.done = false;
                        // Keep real semantic heading text populated in DOM (never blank headings!)
                        it.el.textContent = it.full;
                    });
                    attachSectionObserver();
                    updateHud();
                    // Trigger whichever section the user is currently in (Hero on initial load)
                    checkReachedSections();
                }

                // Pause cleanly when tab is hidden; resume with reset timestamps when visible
                document.addEventListener('visibilitychange', () => {
                    if (document.hidden) {
                        stopScheduler();
                    } else if (buildActive && !recruiterMode && hasActiveWorkers()) {
                        const now = performance.now();
                        workers.forEach((w) => {
                            if (w.active && w.item) w.lastTick = now;
                        });
                        ensureSchedulerRunning();
                    }
                });

                // Keep active sprites aligned & detect reached sections on scroll / resize
                function onScrollActivity() {
                    if (recruiterMode) return;
                    if (hasActiveWorkers()) positionAllWorkers();
                    checkReachedSections();
                }

                window.addEventListener('scroll', onScrollActivity, { passive: true });
                window.addEventListener('resize', () => {
                    if (hasActiveWorkers()) positionAllWorkers();
                }, { passive: true });

                // Pause and restore full headings cleanly when switching into Recruiter View
                onViewModeChange((isRecruiter) => {
                    if (isRecruiter) {
                        stopScheduler();
                        workers.forEach((w) => {
                            w.spriteEl.classList.remove('active');
                            setWorkerDockState(w, false);
                        });
                        items.forEach((it) => {
                            it.el.textContent = it.full;
                        });
                    } else if (buildActive && !prefersReducedMotion) {
                        checkReachedSections();
                        if (hasActiveWorkers()) ensureSchedulerRunning();
                    }
                });

                // Ready to build as soon as the user scrolls (instant full render for prefers-reduced-motion)
                if (prefersReducedMotion) {
                    finishAllInstantly();
                } else {
                    startFreshBuild();
                }

                // Clicking Build HUD: Finish instantly if building, or Replay full build if done
                if (hudBtn) {
                    hudBtn.addEventListener('click', () => {
                        if (!allFinished) {
                            finishAllInstantly();
                            showToast('VILLAGERS FINISHED ALL BLOCKS!');
                        } else if (prefersReducedMotion) {
                            finishAllInstantly();
                            showToast('REDUCED MOTION: TEXT READY INSTANTLY');
                        } else {
                            clearTimeout(replayTimer);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                            replayTimer = setTimeout(() => {
                                replayTimer = null;
                                startFreshBuild();
                                showToast('VILLAGER CREW REBUILDING PORTFOLIO...');
                            }, 350);
                        }
                    });
                }

                // Clicking Bottom-Left Foreman Scaffold Dock: Jump to next unbuilt section or Replay
                function handleDockClick() {
                    const nextPending = items.find((it) => !it.done);
                    if (nextPending) {
                        nextPending.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        enqueueItem(nextPending);
                    } else if (prefersReducedMotion) {
                        finishAllInstantly();
                        showToast('REDUCED MOTION: TEXT READY INSTANTLY');
                    } else {
                        clearTimeout(replayTimer);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        replayTimer = setTimeout(() => {
                            replayTimer = null;
                            startFreshBuild();
                            showToast('REPLAYING VILLAGER TEXT BUILD...');
                        }, 350);
                    }
                }
                if (dock) {
                    dock.addEventListener('click', handleDockClick);
                    dock.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleDockClick();
                        }
                    });

                    // Auto-hide bottom-left scaffold dock in Contact/Footer so it never overlaps form or footer
                    const contactSec = document.getElementById('contact');
                    const footerEl = document.getElementById('site-footer');
                    function syncDockOverlap() {
                        const vh = window.innerHeight;
                        const contactNear = contactSec && contactSec.getBoundingClientRect().top < vh - 120;
                        const footerNear = footerEl && footerEl.getBoundingClientRect().top < vh + 20;
                        dock.classList.toggle('dock-hidden', Boolean(contactNear || footerNear));
                    }
                    window.addEventListener('scroll', syncDockOverlap, { passive: true });
                    syncDockOverlap();
                }
            }
        })();
