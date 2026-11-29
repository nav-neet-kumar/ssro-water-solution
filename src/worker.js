// S.S. R.O. WATER SOLUTION - Cloudflare Worker
// Static files live in /public (Workers static assets). Data lives in D1. Uploaded images live in GitHub (/uploads).

const PAGES = new Set(["/", "/purifiers.html", "/accessories.html", "/amc.html", "/installation.html", "/about.html", "/updates.html", "/contact.html"]);
const HTML = "text/html;charset=UTF-8";

// GitHub repo that holds the images (public/img, public/files) and admin uploads (uploads/).
// The repo must be PUBLIC for images to load without a token. Change these 3 values if your repo differs,
// or override them with GH_OWNER / GH_REPO / GH_BRANCH variables.
const GH_DEFAULTS = { owner: "nav-neet-kumar", repo: "ssro-water-solution", branch: "main" };
const gh = env => ({ owner: env.GH_OWNER || GH_DEFAULTS.owner, repo: env.GH_REPO || GH_DEFAULTS.repo, branch: env.GH_BRANCH || GH_DEFAULTS.branch });

// In the single-file build, scripts/build-single.mjs defines EMBEDDED (pages, css, js) above this code.
const embedded = typeof EMBEDDED !== "undefined" ? EMBEDDED : null;
const RAW_TYPES = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", pdf: "application/pdf", svg: "image/svg+xml", ico: "image/x-icon" };

async function githubRaw(env, repoPath, ttl) {
  const g = gh(env);
  const r = await fetch(`https://raw.githubusercontent.com/${g.owner}/${g.repo}/${g.branch}/${repoPath}`, { cf: { cacheEverything: true, cacheTtl: ttl } });
  if (!r.ok) return new Response("Not found", { status: 404 });
  const ext = repoPath.split(".").pop().toLowerCase();
  return new Response(r.body, { headers: { "content-type": RAW_TYPES[ext] || "application/octet-stream", "cache-control": `public, max-age=${ttl}`, "x-content-type-options": "nosniff" } });
}

// One place that reads static files: Workers static assets (repo deploy) or embedded + GitHub (single-file paste).
async function assetFetch(env, origin, path) {
  if (!embedded) return env.ASSETS.fetch(new Request(origin + path));
  const f = embedded[path];
  if (f) return new Response(f[1], { headers: { "content-type": f[0], "cache-control": "public, max-age=300" } });
  if (/^\/(img|files)\/[\w./-]+$/.test(path) && !path.includes("..")) return githubRaw(env, "public" + path, 86400);
  return new Response("Not found", { status: 404 });
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json;charset=UTF-8", "cache-control": "no-store" } });

/* ---------- helpers ---------- */
const escapeHtml = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
const slugify = v => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");

async function safeAll(env, sql, ...binds) {
  try { return (await env.DB.prepare(sql).bind(...binds).all()).results || []; } catch (e) { console.error("D1", e.message); return []; }
}

/* ---------- auth ---------- */
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function makeSession(secret) {
  const payload = `admin:${Date.now() + 1000 * 60 * 60 * 24 * 7}`;
  return `${btoa(payload)}.${await hmac(secret, payload)}`;
}
async function isAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get("Cookie") || "").match(/ssro_admin=([^;]+)/);
  if (!m) return false;
  const parts = m[1].split(".");
  if (parts.length !== 2) return false;
  try {
    const payload = atob(parts[0]);
    const [who, exp] = payload.split(":");
    if (who !== "admin" || Number(exp) < Date.now()) return false;
    return safeEqual(await hmac(env.ADMIN_PASSWORD, payload), parts[1]);
  } catch { return false; }
}

/* ---------- enquiry e-mail ---------- */
// Recipients come from Admin > Business Settings (D1 `notification_emails`), or the NOTIFY_DEFAULT_EMAIL variable.
async function sendEnquiryEmail(env, enquiry) {
  if (!env.EMAIL) return { sent: false, reason: "EMAIL binding not configured" };
  const rows = await safeAll(env, "SELECT key,value FROM settings WHERE key IN ('notification_emails','notification_from','notification_subject','notification_enabled')");
  const cfg = Object.fromEntries(rows.map(x => [x.key, x.value]));
  if (String(cfg.notification_enabled ?? "1") === "0") return { sent: false, reason: "disabled" };
  const recipients = String(cfg.notification_emails || env.NOTIFY_DEFAULT_EMAIL || "").split(/[\n,;]+/).map(v => v.trim()).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  if (!recipients.length) return { sent: false, reason: "no recipient" };
  const from = String(cfg.notification_from || "enquiry@rowatersolution.in").trim();
  const subject = String(cfg.notification_subject || "New RO Service Enquiry").trim();
  const e = enquiry;
  const html = `<div style="font-family:Arial,sans-serif;max-width:650px;margin:auto"><h2 style="color:#0878c9">New RO Service Enquiry</h2>
<p><b>Name:</b> ${escapeHtml(e.name)}</p><p><b>Phone:</b> ${escapeHtml(e.phone)}</p><p><b>Email:</b> ${escapeHtml(e.email || "-")}</p>
<p><b>Location:</b> ${escapeHtml(e.location || "-")}</p><p><b>Service:</b> ${escapeHtml(e.service)}</p>
<p><b>Message:</b><br>${escapeHtml(e.message || "-").replace(/\n/g, "<br>")}</p><hr>
<p style="font-size:12px;color:#666">Enquiry ID: ${e.id}<br>Submitted: ${escapeHtml(e.created_at)}</p></div>`;
  const text = ["New RO Service Enquiry", `Name: ${e.name}`, `Phone: ${e.phone}`, `Email: ${e.email || "-"}`, `Location: ${e.location || "-"}`, `Service: ${e.service}`, `Message: ${e.message || "-"}`, `Enquiry ID: ${e.id}`, `Submitted: ${e.created_at}`].join("\n");
  const results = await Promise.allSettled(recipients.map(to => env.EMAIL.send({ from, to, subject, html, text })));
  const failed = results.filter(r => r.status === "rejected");
  failed.forEach(f => console.error("Email error", f.reason));
  return { sent: results.length > failed.length };
}

/* ---------- GitHub-backed image storage ---------- */
const IMG_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const EXT_TYPE = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
// GitHub token: the GITHUB_TOKEN secret wins; otherwise the one saved from Admin > Business & SEO (D1 key secret_github_token).
let _tok = { v: "", t: 0 };
async function ghToken(env) {
  if (env.GITHUB_TOKEN) return env.GITHUB_TOKEN;
  if (Date.now() - _tok.t < 60000) return _tok.v;
  const rows = await safeAll(env, "SELECT value FROM settings WHERE key='secret_github_token'");
  _tok = { v: String((rows[0] && rows[0].value) || "").trim(), t: Date.now() };
  return _tok.v;
}
const ghHeaders = (env, token) => ({ Authorization: `Bearer ${token}`, "User-Agent": "ssro-worker", "X-GitHub-Api-Version": "2022-11-28" });

async function uploadImage(request, env) {
  const token = await ghToken(env);
  if (!token) return json({ error: "No GitHub token saved. Add it in Admin > Business & SEO > GitHub uploads, or paste an image URL instead." }, 501);
  const form = await request.formData().catch(() => null);
  const file = form && form.get("file");
  if (!file || typeof file === "string") return json({ error: "No file received" }, 400);
  const ext = IMG_TYPES[file.type];
  if (!ext) return json({ error: "Only JPG, PNG, WebP or GIF images are allowed" }, 400);
  if (file.size > 6 * 1024 * 1024) return json({ error: "Image is larger than 6 MB" }, 400);
  const base = slugify(String(file.name || "image").replace(/\.[^.]+$/, "")) || "image";
  const name = `${Date.now().toString(36)}-${base}.${ext}`;
  const body = { message: `Upload ${name} from admin panel`, content: toBase64(new Uint8Array(await file.arrayBuffer())), branch: gh(env).branch };
  const r = await fetch(`https://api.github.com/repos/${gh(env).owner}/${gh(env).repo}/contents/uploads/${name}`, {
    method: "PUT", headers: { ...ghHeaders(env, token), "content-type": "application/json" }, body: JSON.stringify(body)
  });
  if (!r.ok) { console.error("GitHub upload", r.status, await r.text()); return json({ error: `GitHub rejected the upload (${r.status}). Check the GitHub token (needs Contents: read & write on this repo).` }, 502); }
  return json({ ok: true, url: `/uploads/${name}` });
}

async function serveUpload(request, env, ctx, name) {
  if (!/^[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp|gif)$/.test(name)) return null;
  const token = await ghToken(env);
  if (!token) { const r = await githubRaw(env, "uploads/" + name, 300); return r.ok ? r : null; } // public repo: no token needed to read
  const cache = caches.default, key = new Request(new URL(request.url).origin + "/uploads/" + name);
  const hit = await cache.match(key);
  if (hit) return hit;
  const r = await fetch(`https://api.github.com/repos/${gh(env).owner}/${gh(env).repo}/contents/uploads/${name}?ref=${encodeURIComponent(gh(env).branch)}`, {
    headers: { ...ghHeaders(env, token), Accept: "application/vnd.github.raw+json" }
  });
  if (!r.ok) return null;
  const res = new Response(r.body, { headers: { "content-type": EXT_TYPE[name.split(".").pop()] || "application/octet-stream", "cache-control": "public, max-age=86400" } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

/* ---------- SEO + page rendering ---------- */
const SEO = {
  "/": ["RO Repair, Service & Water Purifiers in Delhi NCR | S.S. R.O. WATER SOLUTION", "RO repair, installation, AMC and Oxy Vera water purifiers with doorstep service across Delhi NCR. Order on WhatsApp."],
  "/purifiers.html": ["Oxy Vera RO Water Purifiers - Price & Specifications | S.S. R.O. WATER SOLUTION", "Compare Oxy Vera RO + UV + UF water purifiers with Copper Zinc Alkaline. Full specifications, prices and easy WhatsApp ordering in Delhi NCR."],
  "/accessories.html": ["RO Accessories & Spare Parts Delhi NCR | S.S. R.O. WATER SOLUTION", "RO filters, membranes, pumps, adapters and other RO spare parts with prices in Delhi NCR."],
  "/amc.html": ["RO AMC Plans Delhi NCR | Annual Maintenance Contract", "Affordable RO AMC plans for regular service, filter maintenance and RO system support in Delhi NCR."],
  "/installation.html": ["RO Installation Service Delhi NCR | S.S. R.O. WATER SOLUTION", "Professional RO water purifier installation and uninstallation at your doorstep across Delhi NCR."],
  "/contact.html": ["Contact for RO Repair & Service Delhi NCR | S.S. R.O. WATER SOLUTION", "Book RO repair, service, installation or AMC in Delhi NCR. Contact S.S. R.O. WATER SOLUTION for doorstep service."],
  "/about.html": ["About S.S. R.O. WATER SOLUTION | RO Service Delhi NCR", "Learn about S.S. R.O. WATER SOLUTION and our RO installation, repair and service support across Delhi NCR."],
  "/updates.html": ["RO Service Updates & News | S.S. R.O. WATER SOLUTION", "Latest RO service updates, offers, water purifier tips and announcements from S.S. R.O. WATER SOLUTION."]
};

const attr = v => escapeHtml(v);
let partialCache = {};
async function partial(env, origin, name) {
  if (!partialCache[name]) {
    const r = await assetFetch(env, origin, `/partials/${name}.html`);
    partialCache[name] = r.ok ? await r.text() : "";
  }
  return partialCache[name];
}

async function renderPage(env, origin, file, navPath, seo) {
  const r = await assetFetch(env, origin, `/${file}`);
  if (!r.ok) return null;
  let html = await r.text();
  let header = await partial(env, origin, "header");
  header = header.replace(new RegExp(`data-nav="${navPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`), 'class="active" aria-current="page"').replace(/ data-nav="[^"]*"/g, "");
  html = html.replace("{{HEADER}}", header).replace("{{FOOTER}}", await partial(env, origin, "footer"));

  const s = Object.fromEntries((await safeAll(env, "SELECT key,value FROM settings WHERE key IN ('business_name','phone','email','address','seo_og_image','seo_keywords')")).map(x => [x.key, x.value]));
  const canonical = origin + (seo.canonicalPath === "/" ? "" : seo.canonicalPath);
  const og = seo.image ? origin + seo.image : (s.seo_og_image || origin + "/img/og/default.jpg");
  const business = s.business_name || "S.S. R.O. WATER SOLUTION";
  const local = { "@context": "https://schema.org", "@type": "LocalBusiness", name: business, url: origin, image: origin + "/img/og/default.jpg", telephone: s.phone, email: s.email,
    areaServed: ["Delhi", "Delhi NCR", "Noida", "Faridabad", "Gurugram", "Ghaziabad"], address: { "@type": "PostalAddress", streetAddress: s.address || "Delhi NCR", addressRegion: "Delhi NCR", addressCountry: "IN" } };
  const blocks = [local, ...(seo.schema ? [seo.schema] : [])];
  const keywords = String(s.seo_keywords || "").split(/[\n,;]+/).map(x => x.trim()).filter(Boolean).slice(0, 40).join(", ");
  const tags = `<meta name="description" content="${attr(seo.description)}">${keywords ? `<meta name="keywords" content="${attr(keywords)}">` : ""}<meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="${attr(canonical)}"><meta property="og:type" content="${seo.ogType || "website"}"><meta property="og:site_name" content="${attr(business)}"><meta property="og:title" content="${attr(seo.title)}"><meta property="og:description" content="${attr(seo.description)}"><meta property="og:url" content="${attr(canonical)}"><meta property="og:image" content="${attr(og)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${attr(seo.title)}"><meta name="twitter:description" content="${attr(seo.description)}"><meta name="twitter:image" content="${attr(og)}">${blocks.map(b => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`).join("")}`;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`).replace(/<meta name="description"[^>]*>/i, "").replace(/<\/head>/i, `${tags}</head>`);
  return new Response(html, { headers: { "content-type": HTML, "x-robots-tag": "index, follow", "cache-control": "no-cache" } });
}

function notFound() {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | S.S. R.O. WATER SOLUTION</title></head><body style="font-family:Arial,sans-serif;text-align:center;padding:70px 20px"><h1>404 - Page not found</h1><p>The page you are looking for doesn't exist.</p><a href="/" style="display:inline-block;padding:12px 20px;background:#0878c9;color:#fff;text-decoration:none;border-radius:8px">Back to home</a></body></html>`, { status: 404, headers: { "content-type": HTML, "x-robots-tag": "noindex" } });
}

async function productPage(env, origin, slug) {
  const [p] = await safeAll(env, "SELECT * FROM purifiers WHERE slug=? AND enabled=1", slug);
  if (!p) return null;
  const ogImg = `/img/og/${p.slug}.jpg`;
  const title = `${p.name} Water Purifier - ${inr(p.price)} | S.S. R.O. WATER SOLUTION`;
  const description = `${p.name}: ${p.technology}. ${p.flow_rate} flow, ${p.tank_capacity} tank, ${p.stages}. ${inr(p.price)}. Order or ship via WhatsApp in Delhi NCR.`;
  const abs = u => (/^https?:/.test(u) ? u : origin + u);
  const schema = { "@context": "https://schema.org", "@type": "Product", name: p.name, brand: { "@type": "Brand", name: "Oxy Vera" }, description: p.description || description, image: [abs(p.image_url || ogImg)],
    category: "Water Purifier", offers: { "@type": "Offer", priceCurrency: "INR", price: String(p.price), url: `${origin}/purifiers/${p.slug}` } };
  return renderPage(env, origin, "purifier.html", "/purifiers.html", { title, description, canonicalPath: `/purifiers/${p.slug}`, image: ogImg, schema, ogType: "product" });
}

/* ---------- API ---------- */
const PURIFIER_FIELDS = ["name", "tagline", "technology", "highlight", "flow_rate", "tank_capacity", "installation", "dimensions", "power", "weight", "stages", "colours", "description", "features", "image_url", "badge"];

async function api(request, env, ctx) {
  const url = new URL(request.url), path = url.pathname, method = request.method;

  if (path === "/api/login" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const ok = env.ADMIN_PASSWORD && safeEqual(await hmac("login", String(body.password ?? "")), await hmac("login", env.ADMIN_PASSWORD));
    if (!ok) return json({ error: "Invalid password" }, 401);
    const r = json({ ok: true });
    r.headers.set("Set-Cookie", `ssro_admin=${await makeSession(env.ADMIN_PASSWORD)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`);
    return r;
  }
  if (path === "/api/logout" && method === "POST") {
    const r = json({ ok: true });
    r.headers.set("Set-Cookie", "ssro_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0");
    return r;
  }

  if (path === "/api/enquiry" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    if (body.website) return json({ ok: true }); // honeypot: bots fill this hidden field
    const f = k => String(body[k] || "").trim();
    const name = f("name"), phone = f("phone"), email = f("email"), location = f("location"), service = f("service"), message = f("message");
    if (!name || !phone || !service) return json({ error: "Name, phone and service are required" }, 400);
    if (name.length > 120 || phone.length > 40 || email.length > 160 || location.length > 160 || service.length > 120 || message.length > 3000) return json({ error: "One or more fields are too long" }, 400);
    const [recent] = await safeAll(env, "SELECT COUNT(*) AS c FROM enquiries WHERE datetime(created_at) > datetime('now','-10 minutes')");
    if (recent && recent.c >= 25) return json({ error: "Too many requests right now. Please call us." }, 429);
    const r = await env.DB.prepare("INSERT INTO enquiries(name,phone,email,location,service,message,status) VALUES(?,?,?,?,?,?,?)").bind(name, phone, email, location, service, message, "New").run();
    const enquiry = { id: r.meta.last_row_id, name, phone, email, location, service, message, created_at: new Date().toISOString() };
    ctx.waitUntil(sendEnquiryEmail(env, enquiry).catch(e => console.error(e)));
    return json({ ok: true, id: enquiry.id });
  }

  if (path === "/api/public" && method === "GET") {
    const [settings, sections, services, products, amc, carousel, updates, purifiers] = await Promise.all([
      safeAll(env, "SELECT key,value FROM settings"),
      safeAll(env, "SELECT * FROM sections WHERE enabled=1 ORDER BY sort_order"),
      safeAll(env, "SELECT * FROM services WHERE enabled=1 ORDER BY sort_order"),
      safeAll(env, "SELECT * FROM products WHERE enabled=1 ORDER BY sort_order"),
      safeAll(env, "SELECT * FROM amc_plans WHERE enabled=1 ORDER BY sort_order"),
      safeAll(env, "SELECT * FROM carousel_slides WHERE enabled=1 ORDER BY sort_order, id"),
      safeAll(env, "SELECT * FROM updates WHERE enabled=1 ORDER BY date(published_at) DESC, sort_order, id DESC"),
      safeAll(env, "SELECT * FROM purifiers WHERE enabled=1 ORDER BY sort_order, id")
    ]);
    const pub = Object.fromEntries(settings.filter(x => !String(x.key).startsWith("notification_") && !String(x.key).startsWith("secret_")).map(x => [x.key, x.value]));
    return json({ settings: pub, sections, services, products, amc, carousel, updates, purifiers });
  }

  if (!(await isAdmin(request, env))) return json({ error: "Unauthorized" }, 401);

  if (path === "/api/admin/data" && method === "GET") {
    const [settings, sections, services, products, amc, images, enquiries, carousel, updates, purifiers] = await Promise.all([
      safeAll(env, "SELECT key,value FROM settings"), safeAll(env, "SELECT * FROM sections ORDER BY sort_order"), safeAll(env, "SELECT * FROM services ORDER BY sort_order"),
      safeAll(env, "SELECT * FROM products ORDER BY sort_order"), safeAll(env, "SELECT * FROM amc_plans ORDER BY sort_order"), safeAll(env, "SELECT * FROM images ORDER BY created_at DESC"),
      safeAll(env, "SELECT * FROM enquiries ORDER BY datetime(created_at) DESC"), safeAll(env, "SELECT * FROM carousel_slides ORDER BY sort_order,id"),
      safeAll(env, "SELECT * FROM updates ORDER BY date(published_at) DESC, sort_order, id DESC"), safeAll(env, "SELECT * FROM purifiers ORDER BY sort_order, id")
    ]);
    const tok = await ghToken(env);
    return json({ settings: Object.fromEntries(settings.filter(x => !String(x.key).startsWith("secret_")).map(x => [x.key, x.value])), sections, services, products, amc, images, enquiries, carousel, updates, purifiers, uploads_enabled: !!tok, token_source: env.GITHUB_TOKEN ? "secret" : tok ? "admin" : "none", token_hint: tok && !env.GITHUB_TOKEN ? "••••" + tok.slice(-4) : "" });
  }

  if (path === "/api/admin/upload" && method === "POST") return uploadImage(request, env);

  if (path === "/api/admin/github-test" && method === "POST") {
    const token = await ghToken(env);
    if (!token) return json({ error: "No token saved yet." }, 400);
    const r = await fetch(`https://api.github.com/repos/${gh(env).owner}/${gh(env).repo}`, { headers: ghHeaders(env, token) });
    if (r.status === 401) return json({ error: "GitHub says the token is invalid or expired." }, 400);
    if (r.status === 404) return json({ error: `Token cannot see ${gh(env).owner}/${gh(env).repo}. Give it access to this repository.` }, 400);
    const d = await r.json().catch(() => ({}));
    if (!d.permissions || !d.permissions.push) return json({ error: "Token can read the repo but cannot write. Enable Contents: Read and write." }, 400);
    return json({ ok: true, repo: `${gh(env).owner}/${gh(env).repo}` });
  }

  if (path === "/api/admin/settings" && method === "PUT") {
    const body = await request.json();
    if ("secret_github_token" in body) {
      const v = String(body.secret_github_token || "").trim();
      if (v === "__clear__") await env.DB.prepare("DELETE FROM settings WHERE key='secret_github_token'").run();
      else if (v && !v.startsWith("•")) await env.DB.prepare("INSERT INTO settings(key,value) VALUES('secret_github_token',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(v).run();
      delete body.secret_github_token; _tok.t = 0;
    }
    for (const k of Object.keys(body)) if (k.startsWith("secret_")) delete body[k];
    if (Object.keys(body).length) await env.DB.batch(Object.entries(body).map(([k, v]) => env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(k, String(v))));
    return json({ ok: true });
  }

  /* purifiers CRUD */
  let m = path.match(/^\/api\/admin\/purifiers(?:\/(\d+))?$/);
  if (m) {
    const id = m[1] ? Number(m[1]) : null;
    if (method === "DELETE" && id) { await env.DB.prepare("DELETE FROM purifiers WHERE id=?").bind(id).run(); return json({ ok: true }); }
    if (method === "POST" || method === "PUT") {
      const b = await request.json().catch(() => ({}));
      const vals = PURIFIER_FIELDS.map(k => String(b[k] ?? "").trim());
      const price = Math.max(0, Math.round(Number(b.price) || 0)), featured = b.featured ? 1 : 0, enabled = b.enabled === false || b.enabled === 0 ? 0 : 1, sort = Number(b.sort_order) || 0;
      try {
        if (method === "POST") {
          const name = String(b.name || "New Purifier").trim();
          const slug = slugify(b.slug || name) + "-" + Math.random().toString(36).slice(2, 5);
          const r = await env.DB.prepare(`INSERT INTO purifiers(slug,${PURIFIER_FIELDS.join(",")},price,featured,sort_order,enabled) VALUES(?,${PURIFIER_FIELDS.map(() => "?").join(",")},?,?,?,?)`)
            .bind(slug, ...PURIFIER_FIELDS.map(k => k === "name" ? name : String(b[k] ?? "").trim()), price, featured, sort || 999, enabled).run();
          return json({ ok: true, id: r.meta.last_row_id });
        }
        const slug = slugify(b.slug);
        if (!slug) return json({ error: "Slug (web address) is required" }, 400);
        await env.DB.prepare(`UPDATE purifiers SET slug=?,${PURIFIER_FIELDS.map(k => k + "=?").join(",")},price=?,featured=?,sort_order=?,enabled=? WHERE id=?`).bind(slug, ...vals, price, featured, sort, enabled, id).run();
        return json({ ok: true });
      } catch (e) { return json({ error: /UNIQUE/i.test(e.message) ? "That web address (slug) is already used by another purifier" : e.message }, 409); }
    }
  }

  m = path.match(/^\/api\/admin\/(sections|services|products|amc)\/(\d+)$/);
  if (m && (method === "PUT" || method === "DELETE")) {
    const table = m[1] === "amc" ? "amc_plans" : m[1], id = Number(m[2]);
    if (method === "DELETE") { await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run(); return json({ ok: true }); }
    const b = await request.json();
    const n = Number(b.sort_order) || 0, en = b.enabled ? 1 : 0;
    if (table === "sections") await env.DB.prepare("UPDATE sections SET title=?,description=?,image_url=?,button_text=?,button_url=?,sort_order=?,enabled=? WHERE id=?").bind(b.title || "", b.description || "", b.image_url || "", b.button_text || "", b.button_url || "", n, en, id).run();
    else if (table === "services") await env.DB.prepare("UPDATE services SET name=?,description=?,image_url=?,button_text=?,button_url=?,sort_order=?,enabled=? WHERE id=?").bind(b.name || "", b.description || "", b.image_url || "", b.button_text || "", b.button_url || "", n, en, id).run();
    else if (table === "products") await env.DB.prepare("UPDATE products SET name=?,description=?,price=?,price_display=?,image_url=?,sort_order=?,enabled=? WHERE id=?").bind(b.name || "", b.description || "", Number(b.price) || 0, b.price_display || "", b.image_url || "", n, en, id).run();
    else await env.DB.prepare("UPDATE amc_plans SET name=?,duration=?,price=?,description=?,features=?,sort_order=?,enabled=? WHERE id=?").bind(b.name || "", b.duration || "1 Year", Number(b.price) || 0, b.description || "", typeof b.features === "string" ? b.features : JSON.stringify(b.features || []), n, en, id).run();
    return json({ ok: true });
  }

  m = path.match(/^\/api\/admin\/(sections|services|products|amc)$/);
  if (m && method === "POST") {
    const type = m[1], b = await request.json().catch(() => ({})); let r;
    if (type === "sections") r = await env.DB.prepare("INSERT INTO sections(slug,title,description,image_url,button_text,button_url,sort_order,enabled) VALUES(?,?,?,?,?,?,?,1)").bind(b.slug || crypto.randomUUID(), b.title || "New Section", b.description || "", b.image_url || "", b.button_text || "", b.button_url || "", Number(b.sort_order) || 999).run();
    if (type === "services") r = await env.DB.prepare("INSERT INTO services(name,description,image_url,button_text,button_url,sort_order,enabled) VALUES(?,?,?,?,?,?,1)").bind(b.name || "New Service", b.description || "", b.image_url || "", b.button_text || "Book a service", b.button_url || "/contact.html", Number(b.sort_order) || 999).run();
    if (type === "products") r = await env.DB.prepare("INSERT INTO products(name,description,price,price_display,image_url,sort_order,enabled) VALUES(?,?,?,?,?,?,1)").bind(b.name || "New Product", b.description || "", Number(b.price) || 0, b.price_display || "", b.image_url || "", Number(b.sort_order) || 999).run();
    if (type === "amc") r = await env.DB.prepare("INSERT INTO amc_plans(name,duration,price,description,features,sort_order,enabled) VALUES(?,?,?,?,?,?,1)").bind(b.name || "New AMC Plan", b.duration || "1 Year", Number(b.price) || 0, b.description || "", JSON.stringify(b.features || []), Number(b.sort_order) || 999).run();
    return json({ ok: true, id: r.meta.last_row_id });
  }

  m = path.match(/^\/api\/admin\/(carousel|updates)(?:\/(\d+))?$/);
  if (m) {
    const type = m[1], id = m[2] ? Number(m[2]) : null, table = type === "carousel" ? "carousel_slides" : "updates";
    if (id && method === "DELETE") { await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run(); return json({ ok: true }); }
    const b = await request.json().catch(() => ({}));
    const today = new Date().toISOString().slice(0, 10), n = Number(b.sort_order) || 0;
    if (id && method === "PUT") {
      if (type === "carousel") await env.DB.prepare("UPDATE carousel_slides SET image_url=?,title=?,description=?,button_text=?,button_url=?,sort_order=?,enabled=? WHERE id=?").bind(b.image_url || "", b.title || "", b.description || "", b.button_text || "", b.button_url || "", n, b.enabled ? 1 : 0, id).run();
      else await env.DB.prepare("UPDATE updates SET title=?,excerpt=?,body=?,image_url=?,button_text=?,button_url=?,published_at=?,sort_order=?,enabled=? WHERE id=?").bind(b.title || "", b.excerpt || "", b.body || "", b.image_url || "", b.button_text || "", b.button_url || "", b.published_at || today, n, b.enabled ? 1 : 0, id).run();
      return json({ ok: true });
    }
    if (!id && method === "POST") {
      const r = type === "carousel"
        ? await env.DB.prepare("INSERT INTO carousel_slides(image_url,title,description,button_text,button_url,sort_order,enabled) VALUES(?,?,?,?,?,?,1)").bind(b.image_url || "", b.title || "New Slide", b.description || "", b.button_text || "", b.button_url || "/contact.html", Number(b.sort_order) || 999).run()
        : await env.DB.prepare("INSERT INTO updates(title,excerpt,body,image_url,button_text,button_url,published_at,sort_order,enabled) VALUES(?,?,?,?,?,?,?,?,1)").bind(b.title || "New Update", b.excerpt || "", b.body || "", b.image_url || "", b.button_text || "", b.button_url || "", b.published_at || today, Number(b.sort_order) || 999).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }
  }

  m = path.match(/^\/api\/admin\/enquiries\/(\d+)$/);
  if (m && method === "PUT") {
    const b = await request.json().catch(() => ({}));
    const status = ["New", "Contacted", "Completed", "Spam"].includes(b.status) ? b.status : "New";
    await env.DB.prepare("UPDATE enquiries SET status=? WHERE id=?").bind(status, Number(m[1])).run();
    return json({ ok: true });
  }
  if (m && method === "DELETE") { await env.DB.prepare("DELETE FROM enquiries WHERE id=?").bind(Number(m[1])).run(); return json({ ok: true }); }

  m = path.match(/^\/api\/admin\/images\/(\d+)$/);
  if (m && method === "DELETE") { await env.DB.prepare("DELETE FROM images WHERE id=?").bind(Number(m[1])).run(); return json({ ok: true }); }

  return json({ error: "Not found" }, 404);
}

/* ---------- entry ---------- */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname, origin = url.origin;
    try {
      if (path.startsWith("/api/")) return await api(request, env, ctx);

      if (path === "/robots.txt")
        return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`, { headers: { "content-type": "text/plain; charset=UTF-8", "cache-control": "public, max-age=3600" } });

      if (path === "/sitemap.xml") {
        const prods = await safeAll(env, "SELECT slug FROM purifiers WHERE enabled=1 ORDER BY sort_order");
        const urls = [...PAGES].map(p => [p === "/" ? "" : p, p === "/" ? "1.0" : "0.7"]).concat(prods.map(p => ["/purifiers/" + p.slug, "0.8"]));
        const now = new Date().toISOString().slice(0, 10);
        const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(([p, pr]) => `<url><loc>${escapeHtml(origin + p)}</loc><lastmod>${now}</lastmod><priority>${pr}</priority></url>`).join("")}</urlset>`;
        return new Response(xml, { headers: { "content-type": "application/xml; charset=UTF-8", "cache-control": "public, max-age=3600" } });
      }

      if (path.startsWith("/uploads/")) return (await serveUpload(request, env, ctx, path.slice(9))) || notFound();

      if (path === "/admin" || path === "/admin/") {
        const r = await assetFetch(env, origin, "/admin/index.html");
        return new Response(r.body, { headers: { "content-type": HTML, "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" } });
      }

      if (PAGES.has(path) || path === "/index.html") {
        const p = path === "/index.html" ? "/" : path;
        const [title, description] = SEO[p];
        const res = await renderPage(env, origin, p === "/" ? "index.html" : p.slice(1), p, { title, description, canonicalPath: p });
        return res || notFound();
      }

      const pm = path.match(/^\/purifiers\/([a-z0-9-]+)\/?$/);
      if (pm) return (await productPage(env, origin, pm[1])) || notFound();

      if (path.startsWith("/partials/")) return notFound();

      const asset = await assetFetch(env, origin, path);
      if (asset.status === 404) return notFound();
      const res = new Response(asset.body, asset);
      if (path.startsWith("/img/")) res.headers.set("cache-control", "public, max-age=86400");
      if (path.startsWith("/admin/")) { res.headers.set("x-robots-tag", "noindex, nofollow"); res.headers.set("cache-control", "no-store"); }
      return res;
    } catch (e) {
      console.error("Unhandled", e && e.stack || e);
      return json({ error: "Something went wrong" }, 500);
    }
  }
};
