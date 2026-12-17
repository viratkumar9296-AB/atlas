---
name: atlas-website
description: How to build websites and web apps with build_website — file structure, quality bar and the workflow. Load with a design skill (taste-skill / ui-ux-pro-max / frontend-design).
---
# Atlas Websites

build_website({title, files}) shows a live, scrollable preview in chat and lets the user open it full-screen and save a single .html.

## Workflow
1. Brief: what it is, who it's for, the one action visitors should take, brand/colour/style hints, real content. Research the business/topic with web_search when real facts help.
2. Load the design skill(s) and choose ONE art direction (write it as one sentence for yourself).
3. Write complete files. Default: `index.html` + `style.css` + `app.js` (inlined automatically). No build tools, no npm, no frameworks that need compiling. CDN libraries are allowed via <script src="https://..."> (e.g. GSAP, Lenis, Three.js) and Google Fonts via <link>.
4. Images: use real, direct image URLs (images.unsplash.com/photo-…?w=1600, upload.wikimedia.org) that you verified via search, or tasteful CSS/SVG compositions. Never broken placeholders.
5. Call build_website. Then summarise in 1–2 lines and offer one improvement.

## Quality bar
- Mobile-first and responsive (the user is on a phone): fluid type with clamp(), touch-sized targets ≥ 44 px, no horizontal scroll.
- Real copy, specific to the brief — never lorem ipsum or "Welcome to our website".
- Semantic HTML, accessible contrast (≥ 4.5:1 body), visible focus states, alt text.
- Motion: subtle entrance on scroll (IntersectionObserver), hover/press states; respect prefers-reduced-motion.
- Complete: every link/button does something sensible (anchors, mailto:, forms show a success state).
- For apps/tools (calculator, todo, game…): working logic in app.js, state in localStorage.
- Edits: when the user asks for changes, send the FULL updated files again with the same title.
