# CIN and LLPIN checker
Run: `npm install`, `npm run dev`. Test: `npm test`. Build: `npm run build` (output in `dist/`).
Vercel: import the repo with the Vite preset. GitHub Pages: publish `dist/`.

## Deploy to Netlify
1. Push this repository to GitHub.
2. In Netlify, choose **Add new project** → **Import an existing project** → GitHub.
3. Select the repository. Netlify reads `netlify.toml` and uses `npm run build` with `dist` as the publish directory.

The included redirect rule also supports direct navigation to Vite routes.

## Sources and assumptions
- No official MCA specification of either format was found. Rules and code lists come from secondary sources and observed usage.
- Unknown state/class codes warn by default; a toggle makes them errors.
- TG/TS, OR/OD and UR/UT are accepted equally.
- FCRNs are recognised but not validated. FLLPINs are not supported.
- Valid totals include warnings. Limit: 10,000 entries, shown 50 per page.
- A format pass does not mean the entity exists.
