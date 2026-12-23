# CLAUDE.md

This file provides guidance to Claude Code and other coding agents working in this repository.

## Project Overview

This repository is the static marketing site for **Infroid**, an independent product company. It is hosted on GitHub Pages at `infroid.in` and deploys from `master`.

The primary company line is:

> Everyday problems. Solved all the way through.

The core Infroid product doctrine is:

> Build products that solve everyday problems as comprehensively as possible. Use modern tools and technologies where they create meaningful leverage. Select new products for both their standalone value and the compounding effect they can have on the existing Infroid system.

Current product surfaces include:

- **ContextHub** — living project context for teams using AI coding agents.
- **EDP Assist** — governed, read-only, plan-driven analytics in Jupyter.
- **EaseMyDisease** — user-controlled personal health information and care continuity.
- **MyFoodCraving** — explainable personalized nutrition, guided cooking and local chefs.

Do not frame the company around a fixed number of products. Do not describe the portfolio as `context → evidence → care → action` or imply that every product exists to illustrate ContextHub's philosophy.

Each product must receive comparable narrative seriousness and retain its own user, problem and complete value loop.

## Portfolio Compounding

The compounding narrative lives in the "Systems" scene of the page (`#compound` in `index.html`).

The key rule is:

> Products stay themselves. Capabilities compound.

ContextHub is an important shared capability for Infroid's software-development process and can support current project knowledge across the portfolio. It is **not** the parent product or the company metaphor.

The other products also contribute reusable capabilities:

- EDP Assist contributes governed, inspectable analytical patterns.
- EaseMyDisease contributes longitudinal health continuity and user-controlled sharing patterns.
- MyFoodCraving contributes explainable recommendation-to-execution and routine patterns.

A product earns its place twice:

1. it solves a practical everyday problem deeply on its own;
2. building it leaves Infroid more capable of solving future problems.

Do not force cross-product integrations. Combinations should preserve clear purpose, product independence and user control.

## Company Direction

Infroid is being structured around steward-ownership and perpetual-purpose principles.

Do not state that Infroid is already legally constituted as a Perpetual Purpose Trust. The public site explicitly says the jurisdiction-specific binding legal structure is still being formalised.

The stewardship story exists to protect Infroid's ability to follow its product doctrine over a long horizon. It should not overpower the product story.

## Site Architecture

The site is one page. Every scene is one full screen, and each scroll settles on the next scene.

```text
/
├── index.html              # The whole site: story, products, systems, stewardship, contact
├── products.html           # Redirect stub -> /#products
├── systems.html            # Redirect stub -> /#compound
├── about.html              # Redirect stub -> /#about
├── contexthub.html         # Redirect stub -> /#contexthub
├── edp-assist.html         # Redirect stub -> /#edp-assist
├── easemydisease.html      # Redirect stub -> /#easemydisease
├── myfoodcraving.html      # Redirect stub -> /#myfoodcraving
├── robots.txt
├── sitemap.xml             # Lists only the home page
├── CNAME                   # infroid.in
└── assets/
    ├── css/styles.css      # Original site system
    ├── css/portfolio.css   # Brand layer (also holds styles from the retired pages)
    ├── css/home.css        # The page's scenes
    ├── js/script.js        # Theme, nav and copyright year
    ├── js/home.js          # Scroll-driven motion, stops and scene links
    └── images/
```

Scenes, in order, with the address that opens each one:

1. Seal story: hero plus four chapters (`#top`).
2. Products: an intro line, then one slide per product (`#products`, `#contexthub`, `#edp-assist`, `#easemydisease`, `#myfoodcraving`).
3. Systems: the product slides zoom out into a row of tiles and link up (`#compound`).
4. Stewardship: the seal's three rings open, one per principle (`#about`).
5. Contact and footer (`#contact`).

Do not add pages. New content becomes a scene, or a detail that opens inside a scene. Keep text to one line per scene where possible. The redirect stubs exist only so old links keep working.

## Technology

- HTML5, CSS3, vanilla JavaScript.
- No build step or package manager.
- Google Fonts (Inter, JetBrains Mono, Noto Sans Devanagari) is the only external front-end dependency.
- GitHub Pages deploys `master`.

## Brand and Content Rules

### Positioning

Lead with the everyday problem and the complete product loop.

Avoid generic terms such as:

- modern IT solutions
- AI-powered solutions
- digital transformation
- affordable solutions
- development/customization services

Also avoid company-level language that over-indexes on ContextHub concepts such as `complex context`, `canonical context`, `one truth`, `context layer`, or `context → evidence → action`, unless discussing ContextHub itself or a technically relevant system interaction.

Modern technology is leverage, not Infroid's identity. The problem and outcome should remain primary.

### Product balance

- Do not lead with a product count such as `four products` or `four systems`.
- Do not number product hero labels to imply a hierarchy.
- Use equal card structure and comparable copy depth across products on company-level pages.
- Do not describe any product as a prerequisite, module, add-on or backend for another.
- ContextHub may be described as a shared software-development capability, but not as the parent of EDP Assist, EaseMyDisease or MyFoodCraving.

### Claims

Do not invent user counts, hospital adoption, clinical outcomes, regulatory approvals or product availability.

For EaseMyDisease:

- do not claim diagnosis or disease prediction;
- do not say it replaces doctors or emergency services;
- do not publish regulatory/compliance claims without separately verified evidence.

For MyFoodCraving:

- preserve the general-wellness / not-medical-advice boundary;
- dietary identity, allergies and intolerances are hard eligibility constraints;
- optional health markers may prioritize nutritional goals.

For cross-product systems:

- describe sharing as selective, purposeful and user-controlled;
- do not imply unrestricted shared databases or automatic vault access;
- do not force ContextHub vocabulary onto health or food products.

## Visual Identity

The look follows the Infroid brand kit: paper, stone and ink with one blue accent.

- Palette: paper `#FBFBF9`, warm stone `#F2F2ED`, ink `#0A0B0D`, slate `#47525E`, brand blue `#1D9BF0` (fills and bars), link blue `#1170AB` (text, for contrast).
- Type: Inter for headings and body, JetBrains Mono for labels, nav, buttons and URLs. Noto Sans Devanagari is loaded for the seal glyph only.
- Structure: 1px ink hairlines separate sections, paper and stone alternate, and a short blue bar sits on a seam (hero, product strip, footer, page heroes, cards on hover).
- Seal: the scalloped `इं` medallion is an inline SVG `<symbol id="infroid-seal">` at the top of every page's `<body>`. Use `<svg class="seal"><use href="#infroid-seal"></use></svg>`.
- Opening: a scroll story in which a dot closes into a loop, gathers three rings and becomes the seal. The seal then grows until its black fills the screen and the products begin.
- Products: one full-screen slide per product, entering from the right, then the left, alternately. Every product uses the same slide structure: category, name, one-line promise, one button, and a dark screen. `home.js` turns the screen's four steps into a loop that plays one step at a time and closes on the result; the steps are buttons. To add a product, copy a slide, alternate `from-right` / `from-left`, add a button to `.deck-rail`, a `.node` to `.compound-map` and its pairs to `.pairs` (`home.js` counts the slides and keeps the tiles in one row). The EaseMyDisease and MyFoodCraving slides carry a one-line boundary notice (`.slide-note`); keep it.
- Systems: the slides themselves shrink into tiles in arrival order, arcs link every pair, and one combination shows at a time (it cycles until the visitor picks one).
- Stewardship and contact: the tiles fold into a point, paper opens from it as a circle, the seal grows there and its three rings lift off, one per principle. For the contact scene the rings close and the seal moves up.
- Every transition carries something from the last scene into the next. Keep that when adding a scene.
- Stops: each scene has one resting scroll position. On touch screens the browser's scroll snapping settles on it; with a mouse or trackpad `home.js` eases to the next stop in the scroll direction. The visitor's scroll is never cancelled.
- Motion is progressive: without JavaScript, with reduced motion, or on a screen too short to fit a scene, the page is a normal scroll with every word visible.
- Stage layout: paper left, seal on the stone grid right; on phones the stage sits on top.
- Brand overrides live in the "Infroid brand layer" at the end of `assets/css/portfolio.css`, which loads after `styles.css`.

## Theme System

CSS custom properties are defined in `assets/css/styles.css`. `:root` holds the light brand tokens and `[data-theme="dark"]` overrides them.

Each page performs theme initialization inline in `<head>` before the main scripts load:

1. use `localStorage.theme` when it is `dark`;
2. otherwise use light, the brand default (the system preference is not used).

The product mock panels (`.mock-frame`, `.signal-panel`) stay dark in both themes.

The nav theme toggle is handled by `assets/js/script.js`.

## Development

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Deploy by updating `master`; GitHub Pages handles public deployment.

## Testing Checklist

Before publishing:

1. Parse all HTML without structural errors.
2. Check duplicate IDs.
3. Verify in-page anchors resolve and each redirect stub points at an existing scene (`products.html#<product>` must open that product).
4. Validate `sitemap.xml` as XML.
5. Parse `assets/css/portfolio.css` for CSS syntax errors.
6. Test light and dark themes.
7. Test mobile navigation.
8. Step through every scene at mobile and desktop widths, and check the reduced-motion page.
9. Confirm external product links use `target="_blank" rel="noopener"`.
10. Run a browser/Lighthouse pass when the environment provides a usable browser runtime.
