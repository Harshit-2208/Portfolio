/* ============================================================================
   PORTFOLIO SINGLE DATA SOURCE & PURE HELPERS
   Works both in browser (window.PortfolioCore, offline file:// safe)
   and in Node.js (module.exports for unit tests & build checks).
   ============================================================================ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.PortfolioCore = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const PORTFOLIO_DATA = {
        owner: {
            name: 'Harshit Kandpal',
            shortName: 'HARSHIT',
            role: 'First-Year CS Student & Open-Source Contributor',
            valueProposition: 'I build ML security tools, 60 FPS browser physics simulations, and open-source CLI features.',
            university: 'Newton School of Technology',
            cohort: 'S140',
            availability: 'Open to Summer & Remote SWE / ML Internships',
            lastUpdated: 'Dec 2026',
            siteUrl: '[FILL: SITE_URL]',
            email: 'harshitkandpal2008@gmail.com',
            resumeUrl: './assets/Harshit_Kandpal_Resume.pdf',
            github: 'https://github.com/Harshit-2208',
            githubHandle: '@Harshit-2208',
            linkedin: 'https://www.linkedin.com/in/harshit-kandpal-14716a3ba/',
            formEndpoint: '[FILL: Formspree or Web3Forms endpoint, e.g., https://formspree.io/f/xxxxxxxx]'
        },

        t3NexoraUrls: {
            alias: '[FILL: clean T3-Nexora Vercel alias, e.g., https://t3-nexora.vercel.app]',
            current: 'https://asdj31p2238y98.vercel.app/'
        },

        projects: [
            {
                slug: 'touchdown',
                title: 'Spring-Damper Touchdown Sim',
                flagship: true,
                category: 'web-sim',
                categoryLabel: 'Physics & Canvas',
                status: 'Live',
                bannerText: 'LIVE SIM: 60 FPS RK4/Euler solver + live Free Body Diagrams',
                bannerTheme: 'sky',
                summary: 'Interactive browser physics simulation modeling spacecraft landing-gear impact dynamics across Earth, Moon, and Mars gravity with live FBD force vectors and damping controls.',
                role: 'Sole developer — derived damped harmonic equations, implemented the HTML5 Canvas loop, and built interactive gravity/damping controls.',
                stack: ['HTML5 Canvas', 'JavaScript', 'Physics Math', 'Vercel'],
                metrics: [
                    { value: '60 FPS', label: 'live canvas loop', color: '#075985' },
                    { value: '3 Presets', label: 'Earth / Moon / Mars', color: '#3f7e2a' }
                ],
                problem: 'Standard textbook spring-damper equations are hard to intuit statically, and naive frame-delta integration explodes or drifts when browser tabs throttle.',
                whatIBuilt: 'A fixed-timestep numerical integrator driving an HTML5 Canvas lander, real-time Free Body Diagram (gravity, spring, and damper) vector overlays, and live planet/damping presets.',
                howIMeasured: 'Verified frame pacing and numerical stability across Earth (9.81 m/s²), Moon (1.62 m/s²), and Mars (3.72 m/s²) presets in desktop and mobile browsers.',
                outcome: 'Smooth 60 FPS interactive simulation deployed on Vercel where learners can toggle gravity and damping ratio ζ and watch force vectors respond in real time.',
                whatIdDoDifferently: '[FILL: e.g., add CSV export of position/velocity traces and side-by-side underdamped vs. critically damped comparison].',
                repoUrl: 'https://github.com/Harshit-2208/Physics-Project',
                liveUrl: 'https://physics-project-one.vercel.app/',
                previewImage: './assets/previews/touchdown.png',
                previewAlt: 'Spring-Damper Touchdown Simulation preview with gravity presets and force vectors',
                previewNote: 'Placeholder preview — replace with live screenshot showing FBD vectors.',
                interactiveDemo: 'touchdown'
            },
            {
                slug: 'llm-pipeline-explorer',
                title: 'LLM Pipeline Explorer',
                flagship: true,
                category: 'ai-fullstack',
                categoryLabel: 'AI Tooling',
                status: 'Live',
                bannerText: 'LIVE ON VERCEL: Interactive browser explorer for LLM inference pipelines',
                bannerTheme: 'purple',
                summary: 'Interactive web application deployed on Vercel for exploring and visualizing how LLM pipelines process prompts and stages step by step.',
                role: 'Sole developer — designed and built the interactive pipeline visualization UI and deployed it to Vercel.',
                stack: ['HTML5', 'JavaScript', 'LLM Tooling', 'Vercel'],
                metrics: [
                    { value: 'Live', label: 'Deployed on Vercel', color: '#6b21a8' },
                    { value: 'Dec 2026', label: 'Latest push', color: '#075985' }
                ],
                problem: 'LLM pipeline stages (tokenization, context assembly, generation) are often treated as a black box by learners and early-stage builders.',
                whatIBuilt: 'A lightweight, interactive browser explorer for inspecting LLM pipeline stages with zero local setup.',
                howIMeasured: '[FILL: how you tested or demoed LLM Pipeline Explorer with peers or learners].',
                outcome: 'Shipped publicly on GitHub and Vercel for instant browser exploration.',
                whatIdDoDifferently: '[FILL: what you would add next to LLM Pipeline Explorer].',
                repoUrl: 'https://github.com/Harshit-2208/LLM-Pipeline-Explorer',
                liveUrl: 'https://llm-pipeline-explorer-omega.vercel.app',
                previewImage: null,
                previewAlt: '',
                previewNote: null,
                interactiveDemo: null
            },
            {
                slug: 'llm-playground',
                title: 'LLM Playground — Groq API Console',
                flagship: true,
                category: 'ai-fullstack',
                categoryLabel: 'AI & Groq API',
                status: 'Live',
                bannerText: 'LIVE ON VERCEL: Interactive Groq API teaching console',
                bannerTheme: 'green',
                summary: 'Browser-based LLM Playground and Groq API teaching console built for experimenting with prompts, model parameters, and fast inference responses.',
                role: 'Sole developer — built the Groq API teaching console UI and deployed to Vercel.',
                stack: ['HTML5', 'JavaScript', 'Groq API', 'Vercel'],
                metrics: [
                    { value: 'Live', label: 'Groq Teaching Console', color: '#3f7e2a' },
                    { value: 'Dec 2026', label: 'Latest push', color: '#075985' }
                ],
                problem: 'Students learning to call LLM APIs need a clean, transparent teaching console to test prompts and inspect API behavior without boilerplate.',
                whatIBuilt: 'An interactive Groq API teaching console deployed on Vercel for live prompt experimentation.',
                howIMeasured: '[FILL: how you tested prompt flows or latency against Groq API].',
                outcome: 'Live public teaching console on Vercel backed by an open GitHub repository.',
                whatIdDoDifferently: '[FILL: what features you would add next to LLM Playground].',
                repoUrl: 'https://github.com/Harshit-2208/LLM-PLAYGROUND',
                liveUrl: 'https://llm-playground-two-lime.vercel.app',
                previewImage: null,
                previewAlt: '',
                previewNote: null,
                interactiveDemo: null
            },
            {
                slug: 't3-nexora',
                title: 'T3-Nexora',
                flagship: false,
                category: 'web-sim',
                categoryLabel: 'Argonyx-26',
                status: 'Live',
                bannerText: 'ARGONYX-26: [FILL: 1-line outcome or what T3-Nexora does]',
                bannerTheme: 'green',
                summary: '[FILL: 1–2 sentence description of what T3-Nexora does and who it is built for, built for Argonyx-26.]',
                role: '[FILL: your role in T3-Nexora, e.g., frontend architecture & interactive UI].',
                stack: ['TypeScript', 'React', 'Vite', 'Vercel'],
                metrics: [
                    { value: '[FILL: metric 1]', label: '[FILL: label 1]', color: '#3f7e2a' },
                    { value: '[FILL: metric 2]', label: '[FILL: label 2]', color: '#075985' }
                ],
                problem: '[FILL: what user or team problem T3-Nexora was built to solve for Argonyx-26].',
                whatIBuilt: '[FILL: specific features, components, or flows you built in T3-Nexora].',
                howIMeasured: '[FILL: how you verified performance, usability, or hackathon judging criteria].',
                outcome: '[FILL: hackathon result, user count, or live deployment outcome].',
                whatIdDoDifferently: '[FILL: what you would refine with another week of iteration].',
                repoUrl: 'https://github.com/Harshit-2208/T3-Nexora',
                liveUrl: 'https://asdj31p2238y98.vercel.app/',
                liveUrlKey: 't3-nexora',
                previewImage: './assets/previews/t3-nexora.png',
                previewAlt: 'T3-Nexora web application preview',
                previewNote: null,
                interactiveDemo: null
            },
            {
                slug: 'portfolio',
                title: 'Personal Portfolio',
                flagship: false,
                category: 'web-sim',
                categoryLabel: 'Web Craft',
                status: 'Live',
                bannerText: 'SELF-INITIATED: Zero-framework pixel canvas + Recruiter view',
                bannerTheme: 'sky',
                summary: 'Sunlit pixel-world developer portfolio built with a custom HTML5 Canvas landscape, Recruiter/Interactive mode toggle, data-driven case studies, and full offline file:// support.',
                role: 'Sole designer & engineer — pixel canvas engine, accessible UI, single-data-source rendering, and automated Node tests.',
                stack: ['HTML5 Canvas', 'Static Tailwind', 'Vanilla JS', 'Node Test'],
                metrics: [
                    { value: '0 KB', label: 'runtime frameworks', color: '#075985' },
                    { value: 'file://', label: 'offline compatible', color: '#3f7e2a' }
                ],
                problem: 'Playful interactive portfolios often sacrifice recruiter scan speed, accessibility, and offline reliability.',
                whatIBuilt: 'A dual-mode static site (Interactive sunlit valley + text-first Recruiter view) powered by one data source, integer-DPR canvases, and keyboard-accessible dialogs.',
                howIMeasured: 'Verified with automated Node unit tests, static [FILL] checks, keyboard-only navigation, and offline file:// loading.',
                outcome: 'Fast, zero-framework portfolio that works identically on Vercel and directly from disk over file://.',
                whatIdDoDifferently: '[FILL: e.g., add automated Playwright visual regression checks across 360px/768px/1440px].',
                repoUrl: '[FILL: Personal Portfolio repo URL]',
                liveUrl: '[FILL: SITE_URL]',
                previewImage: null,
                previewAlt: '',
                previewNote: null,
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
                    isCode: false,
                    status: '[FILL: Merged|Open|Closed]',
                    date: '[FILL: YYYY-MM]'
                },
                {
                    repo: 'appwrite/appwrite',
                    repoUrl: 'https://github.com/appwrite/appwrite',
                    title: '[FILL: Appwrite PR #17037 title]',
                    items: [
                        { label: 'PR #17037 ↗', url: 'https://github.com/appwrite/appwrite/pull/17037', primary: true }
                    ],
                    summary: '[FILL: 1-line what I changed and why in Appwrite PR #17037]',
                    isCode: false,
                    status: '[FILL: Merged|Open|Closed]',
                    date: '[FILL: YYYY-MM]'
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
                    status: '[FILL: Open|Closed]',
                    date: '[FILL: YYYY-MM]'
                },
                {
                    repo: 'scikit-learn/scikit-learn',
                    repoUrl: 'https://github.com/scikit-learn/scikit-learn',
                    title: 'Broken external documentation links audit',
                    items: [
                        { label: 'Issue #35497 ↗', url: 'https://github.com/scikit-learn/scikit-learn/issues/35497', primary: true }
                    ],
                    summary: 'Audited broken external reference links and redirects across scikit-learn documentation pages.',
                    status: '[FILL: Open|Closed]',
                    date: '[FILL: YYYY-MM]'
                },
                {
                    repo: 'NuGet/Home',
                    repoUrl: 'https://github.com/NuGet/Home',
                    title: '[FILL: NuGet/Home issue title]',
                    items: [
                        { label: '[FILL: NuGet issue/PR #] ↗', url: '[FILL: NuGet specific issue/PR URL]', primary: false }
                    ],
                    summary: '[FILL: 1-line what I reported or changed in NuGet/Home]',
                    status: '[FILL: Open|Closed]',
                    date: '[FILL: YYYY-MM]'
                },
                {
                    repo: 'MSKazemi/yazses',
                    repoUrl: 'https://github.com/MSKazemi/yazses',
                    title: 'Issue #22 investigation',
                    items: [
                        { label: 'Issue #22 ↗', url: 'https://github.com/MSKazemi/yazses/issues/22', primary: false }
                    ],
                    summary: 'Investigated and documented reproduction findings on yazses Issue #22.',
                    status: '[FILL: Open|Closed]',
                    date: '[FILL: YYYY-MM]'
                },
                {
                    repo: 'Harshit-2208/camelguard',
                    repoUrl: 'https://github.com/Harshit-2208/camelguard',
                    title: 'CaMeL-style capability runtime for MCP agents',
                    items: [
                        { label: 'camelguard ↗', url: 'https://github.com/Harshit-2208/camelguard', primary: false }
                    ],
                    summary: 'CaMeL-style capability runtime for MCP agents: plan-then-execute with provenance tags so untrusted tool output cannot steer control flow.',
                    status: '[FILL: Merged|Open|Closed]',
                    date: '2026-12'
                }
            ],
            coursework: {
                repo: 'nst-org/exercism-cpp',
                repoUrl: 'https://github.com/nst-org/exercism-cpp',
                branch: 'student/S140',
                branchUrl: 'https://github.com/nst-org/exercism-cpp/tree/student/S140',
                tasks: '[FILL: confirmed Exercism task IDs, e.g., F1-0062, F3-0062, F4-0062, F5-0062]'
            }
        },

        proof: [
            {
                kind: 'Open Source',
                title: 'Microsoft Playwright — CLI PR #44428',
                detail: 'Contributed structured --json output for Playwright trace commands and trace summary (Issue #44396).',
                linkLabel: 'View PR #44428 ↗',
                linkUrl: 'https://github.com/microsoft/playwright/pull/44428'
            },
            {
                kind: 'Coursework',
                title: 'Newton School of Technology — C++ Track',
                detail: 'C++ exercises and solutions maintained on nst-org/exercism-cpp under branch student/S140.',
                linkLabel: 'branch: student/S140 ↗',
                linkUrl: 'https://github.com/nst-org/exercism-cpp/tree/student/S140'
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
                detail: '60 FPS spacecraft landing-leg dynamics simulator with Earth, Moon, and Mars gravity presets.',
                linkLabel: 'Launch Live Sim ↗',
                linkUrl: 'https://physics-project-one.vercel.app/'
            }
        ],

        aboutDraft: {
            badge: 'DRAFT — CONFIRM FACTS BEFORE PUBLISHING',
            paragraphs: [
                'I am a first-year Computer Science student at Newton School of Technology (cohort S140) who got hooked on building software by turning abstract concepts into things people can test in a browser. [FILL: 1 sentence on the moment or project that sparked your interest in AI tools and physics simulations.]',
                'Whether I am building an interactive LLM pipeline explorer, debugging a damped spring equation at 60 FPS, or reading a large open-source repository like Microsoft Playwright, I care about clear repro steps, calm collaboration during code review, and shipping work that holds up under real edge cases. [FILL: 1 sentence on what kind of internship team or open-source problems you want to work on next.]'
            ]
        },

        studentIntro: [
            {
                id: 'ai',
                tab: '01 // AI Tooling',
                headline: 'Interactive LLM tools you can test in the browser',
                body: 'Built LLM Pipeline Explorer and LLM Playground (Groq API teaching console) on Vercel so learners can inspect pipeline stages and experiment with prompts hands-on.'
            },
            {
                id: 'physics',
                tab: '02 // Physics & Canvas',
                headline: 'Interactive math at 60 FPS in the browser',
                body: 'Engineered a real-time Spring-Damper spacecraft touchdown simulator with fixed-timestep integration, Earth/Moon/Mars gravity presets, and live Free Body Diagram vectors.'
            },
            {
                id: 'oss',
                tab: '03 // Open Source',
                headline: 'Reading real codebases & shipping PRs',
                body: 'Contributed CLI --json trace output to Microsoft Playwright, submitted PRs to Appwrite, triaged issues on freeCodeCamp & scikit-learn, and completed C++ coursework on student/S140.'
            }
        ]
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
            (pr) => String(pr.status || '').trim().toLowerCase() === 'merged'
        ).length;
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
            const requiredFields = [
                'slug', 'title', 'summary', 'role', 'stack',
                'problem', 'whatIBuilt', 'howIMeasured', 'outcome', 'whatIdDoDifferently'
            ];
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
        PORTFOLIO_DATA,
        EMAIL_REGEX,
        getStatusBadgeClass,
        countMergedPRs,
        validateContactForm,
        validatePortfolioData,
        shouldDefaultToRecruiterView,
        buildPersonJsonLd
    };
}));
