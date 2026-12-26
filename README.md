# Armaan Chahal

A personal portfolio about software engineering, machine learning and quantitative research. Five mathematical figures rotate every 6.4 seconds while in view. Move across the segmented track to choose one, swipe left or right on a phone or use the arrow buttons. The playback control pauses the sequence. A reduced-motion preference disables automatic changes.

Hover over a project in the introduction to preview its model. Sample the Gaussian surface, trace a neuron’s connections, compare risk and return or choose a primary server on the ring. In the enlarged view, drag to adjust the model, use the arrow keys or press Home to reset the orientation. In the lab, drag across the frontier to update the portfolio weights.

Use **Ctrl / Cmd + K** to find a project, employer, résumé or contact action. Each case has a shareable fragment, such as `#project/store`. Recruiter view collects roles, achievements and both PDF downloads in one place. The research lab runs entirely in the browser.

## Exploring the illustrations

- Expand the probability surface and choose **Contours** or **Cross-section**. The gold line tracks one x coordinate across all three views. Arrow keys adjust it on the flat plots. Drag the surface to change its orientation.
- Swipe the project illustration or use the chevrons to inspect a different study. Each preview uses its own drawing. The timeline uses one tick per month. Its intersections mark start dates, and the solid spans show completed work.
- Drag the allocation triangle or frontier to change the risk budget. In the replica experiment, a failed write sends no update. A queued hint appears on an offline node and travels to it on recovery. Select an execution policy to isolate its line. The histograms compare all 320 simulated costs per policy on one scale.
- In the tick data case, selecting a candlestick changes the quote book, bar data and query result together. The inference and compilation studies have separate step diagrams.
- Try the Olympiad counting exercise. Pick a start and build a six-step walk while the ring and displacement plot update together.
- Select the location beside Armaan’s name to see the waterfront. Choose dawn, dusk or night and pan on a phone. The browser can render the scene as a 4800 × 1170 PNG. The view is a stylized illustration of Burrard Inlet.

## Development

Use Node.js 22.16 or newer and npm.

```sh
npm ci
npm run dev
```

The Vite development server uses the site root. Production builds default to the GitHub Pages project path `/Portfolio/`.

```sh
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm run preview
```

The browser suite intercepts requests to a test origin and serves the real files in `dist/` under the Pages prefix. Build first. It covers desktop, tablet and phone layouts, deep links, keyboard navigation, reduced motion, downloads, simulations and selected axe checks. An existing Chromium executable can be selected with `CHROMIUM_PATH`.

## Publishing on GitHub Pages

This branch includes a complete prerendered build at the repository root. GitHub Pages can serve it with the existing branch-and-root setup after the redesign is merged. A push to the redesign branch alone leaves the production site unchanged.

After editing, run `npm run pages`, inspect the changes and commit the source and generated files together. This rebuilds the site, removes earlier hashed bundles and copies the output to the repository root. Keep `.nojekyll`. The original `projects.html` and `contacts.html` addresses forward to their new sections. The source lives under `app/`, `src/`, `scripts/` and `public/`. Edit those files instead of the generated copies.

For an independent preview at a domain root, use `PUBLIC_BASE=/ npm run build` and serve only `dist/`. The canonical URL and social tags point to the GitHub Pages site. To redraw the 1200 × 630 social image, build with the default base, run `node scripts/social.mjs`, then run `npm run pages` again.

## Content and rendering

- `src/data.ts` holds the profile, education, roles, project narratives, technologies and links. The December 2026 profile lists both 2027 internships as incoming. Update statuses and the related PDFs only once the roles have started.
- `src/art/` defines the projected 3D geometry, interactive Canvas renderer, inline SVG fallback and project illustrations. WebGL is optional. The renderer loads after the initial HTML. Where supported, a Web Worker draws the opening mesh onto an OffscreenCanvas. The regular Canvas renderer handles rotation and works on its own when a worker is unavailable. The contour math loads on expansion, and the Vancouver skyline loads as the footer approaches the viewport.
- `src/components/` contains the timeline, technology map, views, case studies, lab navigation, recruiter summary and command menu.
- `src/lab/models.ts` implements the small teaching models. The frontier samples constrained weights in increments of 1/90 and deducts a one-way turnover cost. The five-server ring models single-writer replication with two acknowledgments, repair and hinted handoff. Four execution schedules share the same simulated price paths. The workstation and federated learning comparison use generated observations.
- `scripts/prerender.tsx` generates HTML, JSON-LD, `resume.json`, `portfolio.md` and `llms.txt` from the same source. The footer includes direct résumé links that work without JavaScript.
- `public/` contains the sanitized PDF downloads, the AC icon, social artwork, organization marks and notices. Keep the original private résumés and employer material outside this repository.

All lab data is synthetic. Simulation output is separate from project measurements, clinical evidence and production performance. The distributed store and execution simulator remain in development.

## Credits

Bricolage Grotesque, IBM Plex Sans and JetBrains Mono are self-hosted. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for package and font licenses. Microsoft’s four-square mark is drawn in SVG. The other organization marks come from [RBC Borealis](https://rbcborealis.com/wp-content/uploads/2024/10/cropped-rbc-borealis-favicon_908091.png?w=192), [BCI](https://www.bci.ca/wp-content/uploads/2026/02/cropped-BCI-logo.png), [Wilfrid Laurier University](https://www.wlu.ca/apple-touch-icon.png) and [CJSF](https://www.cjsf.ca/sites/default/files/logo_1_0.png). Each belongs to its respective owner.
