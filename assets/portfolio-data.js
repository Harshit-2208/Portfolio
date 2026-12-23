/* ============================================================================
   PORTFOLIO SINGLE DATA SOURCE & PURE HELPERS
   Works both in browser (window.PortfolioCore, offline file:// safe)
   and in Node.js (module.exports for unit tests & build checks).
   Zero unverified facts, metrics, dates, or visible placeholders.
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.PortfolioCore = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // =========================================================================
    // LANCER FAN TRIBUTE FEATURE GATE (Keep `false` until license is reviewed)
    // =========================================================================
    const LANCER_CARD_ENABLED = false;

    // TODO: Confirm exact attribution wording and logo/credit requirements
    // against the Lancer Third Party License before setting LANCER_CARD_ENABLED = true.
    const LANCER_ATTRIBUTION = "Fan tribute. Lancer is copyright Massif Press. This site is not an official Lancer product. Death's Head frame: Smith-Shimano / Massif Press.";

    const PORTFOLIO_DATA = {
        owner: {
            name: 'Harshit Kandpal',
            shortName: 'HARSHIT',
            role: 'First-Year CS Student & Open-Source Contributor',
            valueProposition: 'I build clinical decision-support AI apps (AYU), interactive LLM tools, 60 FPS browser physics simulations, and open-source CLI features.',
            university: 'Newton School of Technology',
            cohort: 'S140',
            availability: 'Open to Summer & Remote SWE / ML Internships',
            siteUrl: 'https://portfolio-harshit-2208.vercel.app',
            email: 'harshitkandpal2008@gmail.com',
            resumeUrl: './assets/Harshit_Kandpal_Resume.pdf',
            github: 'https://github.com/Harshit-2208',
            githubHandle: '@Harshit-2208',
            linkedin: 'https://www.linkedin.com/in/harshit-kandpal-14716a3ba/',
            // Paste your Formspree endpoint (e.g. 'https://formspree.io/f/xxxxxxxx') once created
            formEndpoint: ''
        },

        t3NexoraUrls: {
            alias: '',
            current: 'https://asdj31p2238y98.vercel.app/'
        },

        projects: [
            {
                slug: 'ayu',
                title: 'AYU — Early Health-Risk Detection',
                flagship: true,
                category: 'ai-fullstack',
                categoryLabel: 'Health AI · Argonyx-26',
                status: 'Live',
                schematic: 'ayu',
                summary: 'Early health-risk detection and clinical decision-support platform (Team AYU, Argonyx\'26 at RV University) combining NEWS2, qSOFA, personal 7-day baselines, 3-hour trends, and bilingual English/Hindi Gemini explanations.',
                pbr: {
                    problem: 'Fixed hospital thresholds like NEWS2 miss slow personal deterioration and ignore missed doses or symptoms.',
                    built: '0–100 additive risk engine with 7-day baselines, 3-hour trends, PDF/photo intake, and EN/Hindi explanations.',
                    result: '65-min median head start over NEWS2 on 55 synthetic runs; 43 REST APIs, WebSocket & 214 pytest tests.'
                },
                role: 'Team AYU developer (Argonyx\'26, RV University — with Ishan Sharma, Aryan Verma & Vinay) — built and deployed the collaborative AYU web application.',
                stack: ['TypeScript', 'React', 'Python', 'FastAPI', 'Gemini AI'],
                metrics: [
                    { value: '65 min', label: 'median lead vs NEWS2 (55 synthetic runs)' },
                    { value: '214 Tests', label: 'pytest backend · 43 REST APIs + WS' }
                ],
                problem: 'Early warning scores like NEWS2 apply identical thresholds to every patient, missing gradual deterioration inside "normal" ranges, causing alert fatigue for chronic patients, and ignoring missed medications or reported symptoms.',
                whatIBuilt: 'AYU (decision support, not diagnosis): a transparent 0–100 additive scoring engine uniting NEWS2, qSOFA, a patient\'s 7-day personal baseline, 3-hour trends, missed critical doses, and symptoms — paired with clinician/patient portals, PDF/handwritten report photo extraction, QR self-registration, and English/Hindi Gemini explanations with offline fallback.',
                howIMeasured: 'Evaluated on /evaluation across 55 seeded 8-hour synthetic physiology scenarios (5 seeds) and 50 patient-days at rest: 65-min median head start on urgent review (48 AYU first, 7 tied, 0 NEWS2 first) plus 214 backend pytest tests. Note: synthetic physiology benchmark, not clinical validation.',
                outcome: 'Live public deployment on Vercel backed by 43 REST endpoints, live WebSocket ward streaming, and full offline fallback.',
                whatIdDoDifferently: '',
                repoUrl: 'https://github.com/Harshit-2208/T3-Nexora',
                liveUrl: 'https://asdj31p2238y98.vercel.app/',
                liveUrlKey: 't3-nexora',
                previewImage: null,
                previewAlt: '',
                interactiveDemo: null
            },
            {
                slug: 'touchdown',
                title: 'Spring-Damper Touchdown Sim',
                flagship: true,
                category: 'web-sim',
                categoryLabel: 'Physics & Canvas',
                status: 'Live',
                schematic: 'touchdown',
                summary: 'Interactive browser physics simulation modeling spacecraft landing-gear impact dynamics across Earth, Moon, and Mars gravity with live FBD force vectors and damping controls.',
                pbr: {
                    problem: 'Static spring-damper equations hide how gravity and damping interact, while naive frame-delta loops destabilize.',
                    built: 'Fixed-timestep HTML5 Canvas lander with live Free Body Diagram vectors and 3 planetary presets.',
                    result: '60 FPS browser simulation deployed on Vercel across Earth, Moon, and Mars gravity.'
                },
                role: 'Sole developer — derived damped harmonic equations, implemented the fixed-timestep HTML5 Canvas loop, and built interactive gravity and damping controls.',
                stack: ['HTML5 Canvas', 'JavaScript', 'Physics Math', 'Vercel'],
                metrics: [
                    { value: '60 FPS', label: 'fixed-timestep canvas loop' },
                    { value: '3 Presets', label: 'Earth, Moon & Mars gravity' }
                ],
                problem: 'Standard textbook spring-damper equations are hard to intuit statically, and naive frame-delta integration explodes or drifts when browser tabs throttle.',
                whatIBuilt: 'A fixed-timestep numerical integrator driving an HTML5 Canvas lander, real-time Free Body Diagram (gravity, spring, and damper) vector overlays, and live planet and damping presets.',
                howIMeasured: 'Verified frame pacing and numerical stability across Earth (9.81 m/s²), Moon (1.62 m/s²), and Mars (3.72 m/s²) presets in desktop and mobile browsers.',
                outcome: 'Smooth 60 FPS interactive simulation deployed on Vercel where learners can toggle gravity and damping ratio ζ and watch force vectors respond in real time.',
                whatIdDoDifferently: '',
                repoUrl: 'https://github.com/Harshit-2208/Physics-Project',
                liveUrl: 'https://physics-project-one.vercel.app/',
                previewImage: null,
                previewAlt: '',
                interactiveDemo: 'touchdown'
            },
            {
                slug: 'llm-pipeline-explorer',
                title: 'LLM Pipeline Explorer',
                flagship: true,
                category: 'ai-fullstack',
                categoryLabel: 'AI Tooling',
                status: 'Live',
                schematic: 'llm-pipeline-explorer',
                summary: 'Interactive web application deployed on Vercel for exploring and visualizing how LLM pipelines process prompts and stages step by step.',
                pbr: {
                    problem: 'Prompting, tokenization, context assembly, and generation are often treated as an opaque black box by learners.',
                    built: 'Zero-setup browser explorer that breaks LLM inference pipelines into inspectable stages.',
                    result: 'Live public web app on Vercel backed by an open GitHub repository.'
                },
                role: 'Sole developer — designed and built the interactive pipeline visualization UI and deployed it to Vercel.',
                stack: ['HTML5', 'JavaScript', 'LLM Tooling', 'Vercel'],
                metrics: [],
                problem: 'LLM pipeline stages (tokenization, context assembly, generation) are often treated as a black box by learners and early-stage builders.',
                whatIBuilt: 'A lightweight, interactive browser explorer for inspecting LLM pipeline stages with zero local setup.',
                howIMeasured: '',
                outcome: 'Shipped publicly on GitHub and Vercel for instant browser exploration.',
                whatIdDoDifferently: '',
                repoUrl: 'https://github.com/Harshit-2208/LLM-Pipeline-Explorer',
                liveUrl: 'https://llm-pipeline-explorer-omega.vercel.app',
                previewImage: null,
                previewAlt: '',
                interactiveDemo: 'upgrade-station'
            },
            {
                slug: 'llm-playground',
                title: 'LLM Playground — Groq API Console',
                flagship: false,
                category: 'ai-fullstack',
                categoryLabel: 'AI & Groq API',
                status: 'Live',
                schematic: 'llm-playground',
                summary: 'Browser-based LLM Playground and Groq API teaching console built for experimenting with prompts, model parameters, and fast inference responses.',
                pbr: {
                    problem: 'Students learning LLM APIs often face setup boilerplate before they can test prompts and parameters.',
                    built: 'Browser-based Groq API teaching console with interactive prompt and parameter controls.',
                    result: 'Live teaching console on Vercel for hands-on prompt experimentation.'
                },
                role: 'Sole developer — built the Groq API teaching console UI and deployed to Vercel.',
                stack: ['HTML5', 'JavaScript', 'Groq API', 'Vercel'],
                metrics: [],
                problem: 'Students learning to call LLM APIs need a clean, transparent teaching console to test prompts and inspect API behavior without boilerplate.',
                whatIBuilt: 'An interactive Groq API teaching console deployed on Vercel for live prompt experimentation.',
                howIMeasured: '',
                outcome: 'Live public teaching console on Vercel backed by an open GitHub repository.',
                whatIdDoDifferently: '',
                repoUrl: 'https://github.com/Harshit-2208/LLM-PLAYGROUND',
                liveUrl: 'https://llm-playground-two-lime.vercel.app',
                previewImage: null,
                previewAlt: '',
                interactiveDemo: null
            },
            {
                slug: 'portfolio',
                title: 'Personal Portfolio',
                flagship: false,
                category: 'web-sim',
                categoryLabel: 'Web Craft',
                status: 'Live',
                schematic: 'portfolio',
                summary: 'Industrial pixel-blueprint developer portfolio featuring a custom HTML5 Canvas mech harbor, Recruiter/HUD mode toggle, single-data-source rendering, and offline file:// support.',
                pbr: {
                    problem: 'Playful interactive portfolios often slow down recruiter scanning or break accessibility and offline use.',
                    built: 'Zero-framework dual-mode site pairing an interactive Canvas hero with a fast plain Recruiter View.',
                    result: 'Static HTML/CSS/JS site verified by automated Node tests and offline file:// loading.'
                },
                role: 'Sole designer & engineer — Canvas scene, accessible UI, single-data-source architecture, and automated Node unit tests.',
                stack: ['HTML5 Canvas', 'Vanilla JS', 'CSS', 'Node Test'],
                metrics: [],
                problem: 'Playful interactive portfolios often sacrifice recruiter scan speed, accessibility, and offline reliability.',
                whatIBuilt: 'A dual-mode static site (Interactive blueprint HUD + text-first Recruiter view) powered by one data source, visibility-paused canvases, and keyboard-accessible dialogs.',
                howIMeasured: 'Verified with automated Node unit tests, static placeholder checks, keyboard navigation, and multi-viewport visual audits.',
                outcome: 'Zero-framework portfolio deployed on Vercel that also works directly from disk over file://.',
                whatIdDoDifferently: '',
                repoUrl: 'https://github.com/Harshit-2208/Portfolio',
                liveUrl: 'https://portfolio-harshit-2208.vercel.app/',
                previewImage: null,
                previewAlt: '',
                interactiveDemo: null
            }
        ],

        openSource: {
            pullRequests: [
                {
                    repo: 'microsoft/playwright',
                    repoUrl: 'https://github.com/microsoft/playwright',
                    title: 'feat(cli): add --json output to trace commands and trace summary',
                    items: [
                        { label: 'PR #44428 ↗', url: 'https://github.com/microsoft/playwright/pull/44428', primary: true },
                        { label: 'Issue #44396 ↗', url: 'https://github.com/microsoft/playwright/issues/44396', primary: false }
                    ],
                    summary: 'Added structured --json output to Playwright trace CLI commands so CI pipelines and scripts can parse trace summaries without scraping text.',
                    status: '',
                    date: ''
                },
                {
                    repo: 'appwrite/appwrite',
                    repoUrl: 'https://github.com/appwrite/appwrite',
                    title: 'Pull Request #17037',
                    items: [
                        { label: 'PR #17037 ↗', url: 'https://github.com/appwrite/appwrite/pull/17037', primary: true }
                    ],
                    summary: 'Submitted Pull Request #17037 to appwrite/appwrite.',
                    status: '',
                    date: ''
                }
            ],
            triageAndIssues: [
                {
                    repo: 'freeCodeCamp/freeCodeCamp',
                    repoUrl: 'https://github.com/freeCodeCamp/freeCodeCamp',
                    title: 'Curriculum test-suite & editor keyboard-selection triage',
                    items: [
                        { label: 'Issue #71918 ↗', url: 'https://github.com/freeCodeCamp/freeCodeCamp/issues/71918', primary: true },
                        { label: 'Issue #71992 ↗', url: 'https://github.com/freeCodeCamp/freeCodeCamp/issues/71992', primary: true }
                    ],
                    summary: 'Reproduced and documented curriculum test-suite and editor keyboard-selection edge cases to help maintainers isolate root causes.',
                    status: '',
                    date: ''
                },
                {
                    repo: 'scikit-learn/scikit-learn',
                    repoUrl: 'https://github.com/scikit-learn/scikit-learn',
                    title: 'Broken external documentation links audit',
                    items: [
                        { label: 'Issue #35497 ↗', url: 'https://github.com/scikit-learn/scikit-learn/issues/35497', primary: true }
                    ],
                    summary: 'Audited broken external reference links and redirects across scikit-learn documentation pages.',
                    status: '',
                    date: ''
                },
                {
                    // Hidden until specific NuGet/Home issue/PR number, URL, and summary are supplied
                    repo: 'NuGet/Home',
                    repoUrl: 'https://github.com/NuGet/Home',
                    title: 'NuGet/Home contribution',
                    hidden: true,
                    items: [],
                    summary: '',
                    status: '',
                    date: ''
                },
                {
                    repo: 'MSKazemi/yazses',
                    repoUrl: 'https://github.com/MSKazemi/yazses',
                    title: 'Issue #22 investigation',
                    items: [
                        { label: 'Issue #22 ↗', url: 'https://github.com/MSKazemi/yazses/issues/22', primary: false }
                    ],
                    summary: 'Investigated and documented reproduction findings on yazses Issue #22.',
                    status: '',
                    date: ''
                }
            ],
            coursework: {
                repo: 'nst-org/exercism-cpp',
                repoUrl: '',
                branch: 'student/S140',
                branchUrl: '',
                visibilityNote: 'Fixed string literal pointer bugs & updated std::all_of guides',
                tasks: ''
            }
        },

        skills: [
            {
                title: 'PRIMARY WEAPONS // CORE STACK',
                accent: 'red',
                items: [
                    { name: 'Python', level: 'Daily use', usedIn: 'AYU backend, scikit-learn triage' },
                    { name: 'HTML5 & CSS3', level: 'Daily use', usedIn: 'Portfolio, Touchdown Sim, Web Apps' },
                    { name: 'HTML5 Canvas', level: 'Comfortable', usedIn: 'Touchdown Sim, Portfolio Hero' },
                    { name: 'LLM & AI Tooling', level: 'Comfortable', usedIn: 'AYU (Gemini), LLM Pipeline Explorer, Groq API' }
                ]
            },
            {
                title: 'TARGETING SYSTEMS // CLOUD & TOOLS',
                accent: 'cobalt',
                items: [
                    { name: 'Git & GitHub', level: 'Daily use', usedIn: 'Playwright, Appwrite, freeCodeCamp' },
                    { name: 'Vercel', level: 'Daily use', usedIn: 'AYU, Touchdown Sim, LLM Tools, Portfolio' },
                    { name: 'Linux CLI', level: 'Comfortable', usedIn: 'Playwright CLI, Git workflows, Node Test' },
                    { name: 'Blender & Ollama', level: 'Comfortable', usedIn: '3D assets & local LLM experiments' }
                ]
            },
            {
                title: 'LEARNING // CURRENTLY STUDYING',
                accent: 'amber',
                items: [
                    { name: 'Languages', level: 'Learning', detail: 'JavaScript, TypeScript, C++' },
                    { name: 'Frameworks & Libraries', level: 'Learning', detail: 'React, FastAPI, Tailwind CSS, Three.js, Scikit-learn, Vite' },
                    { name: 'Databases & Streaming', level: 'Learning', detail: 'PostgreSQL, Apache Kafka, OpenSearch (Aiven)' },
                    { name: 'Build & Containers', level: 'Learning', detail: 'CMake, Docker' }
                ]
            }
        ],

        proof: [
            {
                kind: 'Open Source',
                title: 'Microsoft Playwright — CLI PR #44428',
                detail: 'Contributed structured --json output for Playwright trace commands and trace summary (Issue #44396).',
                linkLabel: 'View PR #44428 ↗',
                linkUrl: 'https://github.com/microsoft/playwright/pull/44428'
            },
            {
                kind: 'RV Hackathon (Argonyx-26)',
                title: 'AYU — Early Health-Risk Detection',
                detail: 'Built and deployed collaborative early health-risk decision-support platform (React, TypeScript, FastAPI, Gemini AI) with 214 backend pytest tests.',
                linkLabel: 'Open AYU Live ↗',
                linkUrl: 'https://asdj31p2238y98.vercel.app/'
            },
            {
                kind: 'Live AI Tools',
                title: 'LLM Pipeline Explorer & Groq Console',
                detail: 'Two interactive LLM learning and pipeline visualization tools built and deployed live on Vercel.',
                linkLabel: 'Open Live App ↗',
                linkUrl: 'https://llm-pipeline-explorer-omega.vercel.app'
            },
            {
                kind: 'Physics Sim',
                title: 'Spring-Damper Touchdown Simulator',
                detail: '60 FPS spacecraft landing-leg dynamics simulator with fixed-timestep integration and Earth, Moon, and Mars gravity presets.',
                linkLabel: 'Launch Live Sim ↗',
                linkUrl: 'https://physics-project-one.vercel.app/'
            }
        ],

        aboutDraft: {
            paragraphs: [
                'I am a first-year Computer Science student at Newton School of Technology (cohort S140) focused on turning abstract systems concepts into interactive software people can inspect in a browser or run from the CLI.',
                'Across projects like AYU (early health-risk decision support built for Argonyx\'26), a 60 FPS spacecraft spring-damper simulation, interactive LLM tools, and open-source contributions to Microsoft Playwright, Appwrite, freeCodeCamp, and scikit-learn, I prioritize clear reproduction steps, careful engineering fundamentals, and shipping code that holds up under real edge cases.'
            ]
        },

        lancerFrame: {
            header: "PILOT FRAME // DEATH'S HEAD",
            manufacturer: 'SSC',
            tagline: 'Long-range precision, rapid iteration, careful execution.',
            // Original ~30-word paraphrase strictly within allowed high-level facts
            paraphrase: 'A Smith-Shimano (SSC) military frame from the BELLA CIAO line, built for long-range precision with minimal collateral damage—fast and stable, yet fragile, equipped with the Precognitive Targeting core system.',
            compconUrl: 'https://compcon.app/link/Lancer%20Core%20Book/frame/mf_deaths_head',
            tributeNote: 'Lancer fan tribute',
            metaphorDisclaimer: 'Loadout flavor — playful metaphor, not a skill rating.',
            // TODO: Optional path to your own original pixel-art graphic (never official Lancer art).
            // Leave empty to use the neutral abstract 16x16 targeting-reticle SVG placeholder.
            artUrl: '',
            artAlt: 'Abstract pixel targeting reticle emblem',
            // TODO: Customize these three metaphor descriptions in your own words before enabling.
            howIWork: [
                { label: 'Precision', levelText: 'High', pct: 86, note: 'Testing and clear repro steps', tone: 'cobalt' },
                { label: 'Speed', levelText: 'Fast', pct: 80, note: 'Shipping iterations quickly', tone: 'amber' },
                { label: 'Durability', levelText: 'Growing', pct: 46, note: 'Still growing: learning', tone: 'red' }
            ],
            coreSystem: 'CORE: PRECOGNITIVE TARGETING',
            // TODO: Add your own personal engineering habit line (e.g., "I trace the bug before I touch the code").
            // Left empty until you supply your exact wording so nothing is invented.
            coreHabit: ''
        }
    };

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function getStatusBadgeClass(status) {
        const s = String(status || '').trim().toLowerCase();
        if (s === 'merged') return 'badge-merged';
        if (s === 'open') return 'badge-open';
        if (s === 'closed') return 'badge-closed';
        return 'badge-reviewed';
    }

    function countMergedPRs(ossData) {
        if (!ossData || !Array.isArray(ossData.pullRequests)) return 0;
        return ossData.pullRequests.filter(
            (pr) => !pr.hidden && String(pr.status || '').trim().toLowerCase() === 'merged'
        ).length;
    }

    function getOssHeadlineStats(ossData) {
        const mergedCount = countMergedPRs(ossData);
        const visiblePrs = (ossData && Array.isArray(ossData.pullRequests))
            ? ossData.pullRequests.filter((r) => !r.hidden)
            : [];
        const visibleTriage = (ossData && Array.isArray(ossData.triageAndIssues))
            ? ossData.triageAndIssues.filter((r) => !r.hidden)
            : [];
        const repoSet = new Set();
        visiblePrs.forEach((r) => { if (r.repo) repoSet.add(r.repo); });
        visibleTriage.forEach((r) => { if (r.repo) repoSet.add(r.repo); });
        if (ossData && ossData.coursework && ossData.coursework.repo) {
            repoSet.add(ossData.coursework.repo);
        }
        const repoCount = repoSet.size;
        const itemCount = visiblePrs.length + visibleTriage.length;
        if (mergedCount > 0) {
            return {
                mergedCount,
                repoCount,
                itemCount,
                heroValue: String(mergedCount),
                heroLabel: mergedCount === 1 ? 'MERGED PR' : 'MERGED PRS',
                badgeText: `${mergedCount} MERGED PR${mergedCount === 1 ? '' : 'S'}`
            };
        }
        return {
            mergedCount: 0,
            repoCount,
            itemCount,
            heroValue: `${repoCount} REPOS`,
            heroLabel: 'OPEN-SOURCE WORK',
            badgeText: `PRS & ISSUES ACROSS ${repoCount} REPOS`
        };
    }

    function validateContactForm(input) {
        const name = String((input && input.name) || '').trim();
        const email = String((input && input.email) || '').trim();
        const message = String((input && input.message) || '').trim();
        const errors = {};
        if (name.length < 2) errors.name = 'Please enter your name (at least 2 characters).';
        if (!EMAIL_REGEX.test(email)) errors.email = 'Please enter a valid email address.';
        if (message.length < 5) errors.message = 'Please add a short message before sending.';
        return {
            valid: Object.keys(errors).length === 0,
            errors
        };
    }

    function validatePortfolioData(data) {
        const issues = [];
        if (!data || typeof data !== 'object') {
            return { valid: false, issues: ['Portfolio data must be an object.'] };
        }
        if (!data.owner || !data.owner.name || !data.owner.email) {
            issues.push('owner.name and owner.email are required.');
        }
        if (!Array.isArray(data.projects) || data.projects.length === 0) {
            issues.push('projects must be a non-empty array.');
        } else {
            const slugs = new Set();
            const requiredFields = ['slug', 'title', 'summary', 'role', 'stack', 'problem', 'whatIBuilt', 'outcome'];
            data.projects.forEach((p, idx) => {
                requiredFields.forEach((field) => {
                    if (!p[field] || (Array.isArray(p[field]) && p[field].length === 0)) {
                        issues.push(`projects[${idx}] (${p.slug || 'unknown'}) missing ${field}`);
                    }
                });
                if (p.slug) {
                    if (slugs.has(p.slug)) issues.push(`Duplicate project slug: ${p.slug}`);
                    slugs.add(p.slug);
                }
            });
        }
        if (!data.openSource || !Array.isArray(data.openSource.pullRequests)) {
            issues.push('openSource.pullRequests must be an array.');
        }
        return { valid: issues.length === 0, issues };
    }

    function shouldDefaultToRecruiterView(env) {
        const prefersReducedMotion = Boolean(env && env.prefersReducedMotion);
        const viewportWidth = typeof (env && env.viewportWidth) === 'number' ? env.viewportWidth : 1440;
        return prefersReducedMotion || viewportWidth < 640;
    }

    function buildPersonJsonLd(owner) {
        const cleanSite = String((owner && owner.siteUrl) || '').replace(/\/+$/, '');
        return {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: owner.name,
            jobTitle: owner.role,
            url: `${cleanSite}/`,
            alumniOf: {
                '@type': 'CollegeOrUniversity',
                name: owner.university
            },
            sameAs: [owner.github, owner.linkedin].filter(Boolean)
        };
    }

    return {
        LANCER_CARD_ENABLED,
        LANCER_ATTRIBUTION,
        PORTFOLIO_DATA,
        EMAIL_REGEX,
        getStatusBadgeClass,
        countMergedPRs,
        getOssHeadlineStats,
        validateContactForm,
        validatePortfolioData,
        shouldDefaultToRecruiterView,
        buildPersonJsonLd
    };
}));
