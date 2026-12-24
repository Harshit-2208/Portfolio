# Harshit Kandpal — Industrial Pixel-Blueprint Portfolio

> A zero-framework, offline `file://`-safe developer portfolio pairing an interactive HTML5 Canvas mech command HUD with a fast, animation-free **Recruiter View**—powered by a single data source and verified by zero-dependency Node.js tests.

**Live Site:** [https://portfolio-harshit-2208.vercel.app/](https://portfolio-harshit-2208.vercel.app/)  
**Author:** Harshit Kandpal — First-Year CS Student at Newton School of Technology (Cohort S140)

---

## Key Features

- **Dual-Mode Experience (Blueprint HUD + Recruiter View):** Switch instantly between the interactive pixel-art HUD and a plain, text-first Recruiter View. Recruiter View is automatically enabled on narrow mobile screens (`< 640px`) or when `prefers-reduced-motion: reduce` is active.
- **Dual Themes (Night Ops & Daylight Blueprint):** Defaults to **Night Ops** (smoked gunmetal, midnight navy, amber, neon cyan) with a persistent toggle to **Daylight Blueprint** (drafting slate paper, olive drab, steel-blue, safety orange), both verified for WCAG AA+ contrast.
- **5-Sector Interactive Mech Journey (Furnaceheart):**
  1. **`01 // Briefing` (Hero):** Procedural 320×180 isometric 3D cyberpunk city backdrop (`warfield-backdrop.js`), drag/keyboard-controlled mech patrol stage, 8-mood automatic emotion core, and click-to-reveal typewriter bio.
  2. **`02 // Mission Logs` (Projects):** Radial project layout around a central Furnaceheart command hub, category filters (`ALL`, `AI & LLM`, `SIM & WEB`), interactive physics waveform widget, **OP-03 AI & Neural Chip Upgrade Station**, full-viewport flying mech tour, and an accessible **Mission Debrief Modal** (`#project/<slug>`).
  3. **`03 // Allied Operations` (Open Source):** Night Ops street patrol strip with robotic welding bay, **Sector 03 Repair Forge** (heals hull damage taken in Sector 04 back to 100%), and open-source PR/triage logs.
  4. **`04 // Pilot Dossier & Armory` (About & Skills):** Pilot ID card, verified field signals, an automatic one-shot **Mini Battle Proving Grounds** arena, and an honest tiered skills matrix (`Daily use`, `Comfortable`, `Learning`).
  5. **`05 // Comms Terminal` (Contact):** One-click email copy, Formspree-ready contact form with anti-spam honeypot and `mailto:` fallback, and an interactive **Voltaic Rift Warp Portal** that teleports Furnaceheart back to the top.
- **Single Source of Truth (UMD):** All content, validation rules, and metadata live in `assets/portfolio-data.js` (`window.PortfolioCore` in the browser, `module.exports` in Node.js).
- **Performance & Accessibility:** Off-screen canvases pause automatically via `IntersectionObserver`, Web Audio console SFX are muted by default, and modals include keyboard focus trapping and `Esc` dismissal.

---

## Tech Stack

- **Frontend:** Semantic HTML5, CSS3 (Custom Properties, Grid/Flexbox), Vanilla JavaScript (ES6+), HTML5 Canvas 2D, Web Audio API
- **Testing & Tooling:** Node.js (`>= 18`) native `node:test`, `node:assert/strict`, `node:fs` (zero external `npm` dependencies)
- **Hosting:** Vercel (also runs directly from disk over `file://`)

---

## Project Structure

```text
.
├── index.html                   # Semantic 5-sector page skeleton, SEO & JSON-LD metadata
├── package.json                 # Zero-dependency Node manifest (test & placeholder checks)
├── assets/
│   ├── styles.css               # Dual-theme (Night Ops / Daylight) & responsive layout CSS
│   ├── portfolio-data.js        # Single data source (PORTFOLIO_DATA) + pure UMD helpers
│   ├── main.js                  # DOM renderers, 5-sector mech flight engine, SFX & forms
│   ├── warfield-backdrop.js     # Procedural 320x180 12 FPS isometric 3D city canvas renderer
│   ├── nightops-tiles.js        # Night Ops street/patrol canvas renderer + licensing gate
│   └── mech/                    # Furnaceheart 8-direction, emotion, forge, bot & rift sprites
├── scripts/
│   └── check-fills.js           # Pre-deploy guard ensuring zero [FILL: ...] placeholders
└── tests/
    └── portfolio.test.js        # 10 unit tests covering data, forms, gates & canvas loops
```

---

## Running Locally

Because the site has zero build steps or external runtime dependencies, you can run it directly:

```bash
git clone https://github.com/Harshit-2208/Portfolio.git
cd Portfolio
```

- **Option 1 (Zero setup):** Open `index.html` directly in your browser (`file://` safe).
- **Option 2 (Local static server):**
  ```bash
  npx serve .
  # or
  python3 -m http.server 8000
  ```

---

## Tests & Quality Checks

Requires **Node.js `>= 18`** (no `npm install` needed):

```bash
# Run the 10-test native Node unit test suite
npm test

# Verify zero unfinished [FILL: ...] placeholders exist in shipped site files
npm run check:fill
```

**What the automated suite verifies:**
- `PORTFOLIO_DATA` schema validity, required project fields, and unique slugs.
- Contact form validation (`name`, `email`, `message`) and Open-Source badge/headline logic.
- Auto-defaulting to Recruiter View on narrow viewports or reduced motion, plus Schema.org `Person` JSON-LD generation.
- Licensing & feature gates (`LANCER_CARD_ENABLED = false`, `ASSET_LICENSE_CONFIRMED = false`) and sprite tile bounds.
- Mathematical proof (via mock Canvas context) that `WarfieldBackdrop` renders a seamless 96-frame 16:9 loop (frame `0` === frame `96`).

---

## Contact

- **Portfolio:** [portfolio-harshit-2208.vercel.app](https://portfolio-harshit-2208.vercel.app/)
- **GitHub:** [@Harshit-2208](https://github.com/Harshit-2208)
- **LinkedIn:** [Harshit Kandpal](https://www.linkedin.com/in/harshit-kandpal-14716a3ba/)
- **Email:** harshitkandpal2008@gmail.com
