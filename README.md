# S.S. R.O. WATER SOLUTION website

Cloudflare Worker + static assets + D1 database. Files and images live in this GitHub repo.

| What | Where |
|---|---|
| Pages, CSS, JS, product photos, brochure PDF | `public/` (deployed with the Worker) |
| API, admin login, SEO, sitemap | `src/worker.js` |
| Database (settings, products, purifiers, enquiries…) | Cloudflare D1 `ssro-water-solution` |
| Images uploaded from the admin panel | `uploads/` in this repo (via GitHub API) |

## Features
- 9 Oxy Vera purifiers with full specs (`/purifiers.html`, one page per model at `/purifiers/<slug>`).
- **Ship / Order** button on every purifier and accessory: opens a form (name, address, pincode, quantity, colour) and builds a WhatsApp message with the product name, price, all specs and a product link.
- Admin panel at `/admin/`: edit purifiers, accessories, prices, AMC, services, carousel, updates, About/team, SEO, email settings, enquiries. `Upload` buttons store images in GitHub.

## One-time setup
1. **Database** – open Cloudflare → D1 → `ssro-water-solution` → Console, paste `migrations/0001_purifiers.sql`, run. (Or `npm run db:remote`.) It only creates the new `purifiers` table and a default WhatsApp number; existing tables are untouched.
2. **Deploy from GitHub** – Cloudflare → Workers & Pages → your Worker → Settings → Build → connect this repo (build command empty, deploy command `npx wrangler deploy`). The Worker name must match `name` in `wrangler.toml`.
3. **Secrets** (Worker → Settings → Variables and Secrets):
   - `ADMIN_PASSWORD` – already set.
   - `GITHUB_TOKEN` – fine-grained personal access token, repository = this repo only, permission *Contents: Read and write*. Needed for admin image upload and for serving `/uploads/*`.
4. **Enquiry emails** – in Admin → Business & SEO, enter the recipient address(es) and save. (Or set a `NOTIFY_DEFAULT_EMAIL` variable.)

## Alternative: paste a single file into the Cloudflare dashboard
No Wrangler or GitHub integration needed. Pages/CSS/JS are embedded in `dist/worker.single.js`; images and the brochure are loaded from this repo, so **the repo must be public** and contain the `public/` folder at its root.
1. Check `GH_DEFAULTS` (owner / repo / branch) at the top of `dist/worker.single.js`.
2. Cloudflare → Workers → your Worker → Edit code → replace everything with `dist/worker.single.js` → Deploy.
3. Existing bindings (`DB`, `EMAIL`) and the `ADMIN_PASSWORD` secret keep working.
After editing anything in `src/` or `public/`, regenerate with `npm run build:single`.

## Local development
```
npm install
echo "ADMIN_PASSWORD=test" > .dev.vars
npm run db:local
npm run dev
```
