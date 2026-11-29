let DATA = null, tab = "dashboard";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
const J = (method, body) => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
async function api(url, opt = {}) {
  const r = await fetch(url, opt);
  if (r.status === 401 && !url.includes("/login")) { showLogin(); throw Error("Unauthorized"); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(d.error || "Request failed");
  return d;
}
function toast(msg, err) { const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), err ? 4500 : 2200); }
const refresh = async () => { DATA = await api("/api/admin/data"); };
async function run(fn, okMsg) { try { await fn(); if (okMsg) toast(okMsg); } catch (e) { toast(e.message, true); } }

async function boot() { try { await refresh(); showApp(); } catch { showLogin(); } }
function showLogin() {
  document.body.innerHTML = `<div class="login"><h1 style="font:800 26px Manrope;margin:0 0 6px">SSRO Admin</h1><p class="muted">Manage products, prices, images, content and enquiries.</p><div class="f"><label>Admin password</label><input id="pw" type="password" autofocus></div><button class="abtn" id="lg" style="width:100%">Login</button><p id="err" style="color:#b42318;font-weight:700"></p></div>`;
  const go = async () => { try { await api("/api/login", J("POST", { password: $("#pw").value })); location.reload(); } catch (e) { $("#err").textContent = e.message; } };
  $("#lg").onclick = go; $("#pw").onkeydown = e => { if (e.key === "Enter") go(); };
}
const TABS = { dashboard: "Dashboard", purifiers: "Water Purifiers", products: "Accessories & Prices", services: "Services", amc: "AMC Plans", carousel: "Top Carousel", updates: "Updates / Posts", about: "About & Team", sections: "Sections", settings: "Business & SEO", enquiries: "Enquiries" };
function showApp() {
  document.body.innerHTML = `<div class="layout"><aside class="side"><h2>SSRO Admin</h2><p class="sub">Website control panel</p>${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}">${v}</button>`).join("")}<a href="/" target="_blank">View website ↗</a><button id="lo">Logout</button></aside><main class="main"><div class="top"><h1 id="title"></h1><span class="muted">Changes go live as soon as you save.</span></div><div id="content"></div></main></div>`;
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
  $("#lo").onclick = async () => { await api("/api/logout", J("POST", {})); location.reload(); };
  render();
}
function render() {
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  $("#title").textContent = TABS[tab];
  (VIEWS[tab] || (() => { }))();
}

/* ---------- generic field rendering ---------- */
function fieldHtml(id, f, val) {
  const [k, label, type = "text", opts = {}] = f, dom = `${id}_${k}`;
  if (type === "check") return `<label class="check"><input type="checkbox" data-k="${k}" ${val ? "checked" : ""}> ${label}</label>`;
  let inner;
  if (type === "textarea" || type === "lines") inner = `<textarea data-k="${k}" ${opts.rows ? `rows="${opts.rows}"` : ""}>${esc(val)}</textarea>`;
  else if (type === "img") inner = `<div class="imgrow"><input type="text" data-k="${k}" id="${dom}" value="${esc(val)}" placeholder="https://… or upload"><img alt="" src="${esc(val)}" onerror="this.style.visibility='hidden'" onload="this.style.visibility='visible'"><button type="button" class="abtn ghost" data-upload="${dom}">⬆ Upload</button></div>`;
  else inner = `<input type="${type}" data-k="${k}" value="${esc(val)}" placeholder="${esc(opts.ph || "")}">`;
  return `<div class="f ${opts.full || type === "textarea" || type === "lines" ? "full" : ""}"><label>${label}</label>${inner}${opts.help ? `<div class="help">${opts.help}</div>` : ""}</div>`;
}
function collect(card) {
  const o = {};
  card.querySelectorAll("[data-k]").forEach(e => { o[e.dataset.k] = e.type === "checkbox" ? e.checked : e.value; });
  return o;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-upload]"); if (!b) return;
  const input = document.getElementById(b.dataset.upload);
  const pick = document.createElement("input"); pick.type = "file"; pick.accept = "image/jpeg,image/png,image/webp,image/gif";
  pick.onchange = async () => {
    const file = pick.files[0]; if (!file) return;
    if (DATA && !DATA.uploads_enabled) return toast("Image upload needs a GitHub token. Save one in Business & SEO, or paste an image URL.", true);
    b.disabled = true; b.textContent = "Uploading…";
    try { const fd = new FormData(); fd.append("file", file); const d = await api("/api/admin/upload", { method: "POST", body: fd }); input.value = d.url; const img = input.parentElement.querySelector("img"); img.src = d.url; toast("Uploaded to GitHub. Remember to press Save."); }
    catch (err) { toast(err.message, true); }
    b.disabled = false; b.textContent = "⬆ Upload";
  };
  pick.click();
});
document.addEventListener("input", e => { const i = e.target; if (i.matches?.(".imgrow input[type=text]")) { const im = i.parentElement.querySelector("img"); im.src = i.value; } });

/* ---------- resource definitions ---------- */
const RES = {
  purifiers: { title: "Purifier", name: x => x.name, fields: [
    ["name", "Model name"], ["slug", "Web address (slug)", "text", { help: "Used in the URL: /purifiers/&lt;slug&gt;" }],
    ["tagline", "Type", "text", { ph: "Fully-Automatic" }], ["price", "Price (₹)", "number"],
    ["technology", "Technology (separate with +)", "text", { full: true, ph: "RO + UV + UF + TDS + Anti Scaling + Copper Alkaline" }], ["highlight", "Highlight", "text", { ph: "Maintains 7-9 pH" }], ["badge", "Badge on card", "text"],
    ["flow_rate", "Flow rate"], ["tank_capacity", "Tank capacity"], ["installation", "Installation"], ["dimensions", "Dimensions"], ["power", "Power consumption"], ["weight", "Weight"], ["stages", "Purification stages"], ["colours", "Colours", "text", { ph: "Black & White" }],
    ["image_url", "Product image", "img", { full: true }], ["description", "Description", "textarea"], ["features", "Key features (one per line)", "lines"],
    ["sort_order", "Order (small = first)", "number"], ["featured", "Show on home page", "check"], ["enabled", "Visible on website", "check"]] },
  products: { title: "Accessory", name: x => x.name, fields: [["name", "Product"], ["description", "Description"], ["price", "Price (₹)", "number"], ["price_display", "Price text", "text", { ph: "₹450 or ₹1,250 / ₹1,650" }], ["image_url", "Image", "img", { full: true }], ["sort_order", "Order", "number"], ["enabled", "Show on website", "check"]] },
  services: { title: "Service", name: x => x.name, fields: [["name", "Name"], ["button_text", "Button text"], ["description", "Description", "textarea"], ["button_url", "Button URL"], ["image_url", "Image", "img", { full: true }], ["sort_order", "Order", "number"], ["enabled", "Enabled", "check"]] },
  amc: { title: "AMC plan", name: x => x.name, fields: [["name", "Plan name"], ["duration", "Duration"], ["price", "Price (₹)", "number"], ["sort_order", "Order", "number"], ["description", "Description", "textarea"], ["features", "Features (one per line)", "lines"], ["enabled", "Enabled", "check"]] },
  sections: { title: "Section", name: x => x.title, fields: [["title", "Title"], ["button_text", "Button text"], ["description", "Description", "textarea"], ["button_url", "Button URL"], ["image_url", "Image", "img", { full: true }], ["sort_order", "Order", "number"], ["enabled", "Enabled", "check"]] },
  carousel: { title: "Slide", name: x => x.title || "Slide", fields: [["image_url", "Slide image *", "img", { full: true }], ["title", "Title"], ["button_text", "Button text"], ["description", "Description", "textarea"], ["button_url", "Button URL", "text", { ph: "/purifiers.html" }], ["sort_order", "Order", "number"], ["enabled", "Show slide", "check"]] },
  updates: { title: "Post", name: x => x.title, fields: [["title", "Title *"], ["published_at", "Publish date", "date"], ["excerpt", "Short description", "textarea"], ["body", "Post content", "textarea", { rows: 7 }], ["image_url", "Image", "img", { full: true }], ["button_text", "Button text"], ["button_url", "Button URL"], ["sort_order", "Order", "number"], ["enabled", "Publish on website", "check"]] }
};
const NEW_BODY = { purifiers: { name: "New Purifier", tagline: "Fully-Automatic" }, products: { name: "New Product", price: 0 }, services: { name: "New Service" }, amc: { name: "New AMC Plan", price: 0 }, sections: { title: "New Section" }, carousel: { title: "New Slide", button_url: "/contact.html" }, updates: { title: "New Update" } };

function resourceView(type, hint) {
  const R = RES[type], items = DATA[type] || [];
  $("#content").innerHTML = `${type === "purifiers" ? `<div class="anote">Use <b>Upload</b> beside an image field to store the photo in your GitHub repo, or paste a direct image URL.${DATA.uploads_enabled ? "" : ' <b>Uploads are off</b> — save a GitHub token in <b>Business &amp; SEO</b>.'}</div>` : ""}
  <div class="toolbar"><span class="muted">${hint}</span><div class="tb-r">${items.length > 3 ? '<input type="search" id="q" placeholder="Search…" class="qs">' : ""}<button class="abtn" id="addbtn">+ Add ${R.title.toLowerCase()}</button></div></div>
  ${items.map(x => `<div class="acard" data-id="${x.id}"><div class="sect">${esc(R.name(x) || R.title)} <span class="muted" style="font-weight:600;font-size:13px">#${x.id}</span></div><div class="fgrid">${R.fields.filter(f => f[2] !== "check").map(f => fieldHtml("r" + x.id, f, f[0] === "features" && type === "amc" ? amcFeatures(x) : x[f[0]])).join("")}</div><div class="checks">${R.fields.filter(f => f[2] === "check").map(f => fieldHtml("r" + x.id, f, x[f[0]])).join("")}</div><div class="actions-row"><button class="abtn" data-save>Save</button><button class="abtn ghost" data-dup>Duplicate</button><button class="abtn danger" data-del>Delete</button></div></div>`).join("") || `<div class="acard"><b>Nothing here yet.</b><p class="muted">Use the button above to add the first one.</p></div>`}`;
  $("#addbtn").onclick = () => run(async () => { await api("/api/admin/" + type, J("POST", NEW_BODY[type])); await refresh(); render(); }, "Added");
  const q = $("#q"); if (q) q.oninput = () => document.querySelectorAll(".acard[data-id]").forEach(c => { c.style.display = c.textContent.toLowerCase().includes(q.value.toLowerCase()) || [...c.querySelectorAll("[data-k]")].some(i => String(i.value).toLowerCase().includes(q.value.toLowerCase())) ? "" : "none"; });
  $("#content").onclick = e => {
    const card = e.target.closest(".acard"); if (!card) return; const id = card.dataset.id;
    if (e.target.matches("[data-dup]")) run(async () => {
      const body = collect(card); if (type === "amc") body.features = body.features.split("\n").map(s => s.trim()).filter(Boolean);
      for (const k of ["name", "title"]) if (body[k] !== undefined) body[k] += " (copy)";
      if (body.slug) body.slug = "";
      await api("/api/admin/" + type, J("POST", body)); await refresh(); render();
    }, "Duplicated — edit the copy below");
    if (e.target.matches("[data-save]")) run(async () => {
      const body = collect(card); if (type === "amc") body.features = body.features.split("\n").map(s => s.trim()).filter(Boolean);
      await api(`/api/admin/${type}/${id}`, J("PUT", body)); await refresh(); render();
    }, "Saved");
    if (e.target.matches("[data-del]") && confirm("Delete this item?")) run(async () => { await api(`/api/admin/${type}/${id}`, { method: "DELETE" }); await refresh(); render(); }, "Deleted");
  };
}
function amcFeatures(x) { try { return JSON.parse(x.features || "[]").join("\n"); } catch { return ""; } }

/* ---------- settings-backed views ---------- */
const S = k => DATA.settings[k] || "";
function settingsCard(title, intro, fields, btn = "Save") {
  return `<div class="acard" data-settings><div class="sect">${title}</div>${intro ? `<p class="muted" style="margin-top:-8px">${intro}</p>` : ""}<div class="fgrid">${fields.map(f => fieldHtml("s", f, f[2] === "check" ? S(f[0]) !== "0" && S(f[0]) !== "" ? 1 : (S(f[0]) === "" ? 1 : 0) : (S(f[0]) || f[3]?.def || ""))).join("")}</div><div class="actions-row"><button class="abtn" data-ssave>${btn}</button></div></div>`;
}
function githubCard() {
  const src = DATA.token_source, status = src === "secret" ? "✔ Using the GITHUB_TOKEN secret from Cloudflare." : src === "admin" ? `✔ Token saved (${esc(DATA.token_hint)}).` : "○ No token saved — uploads are off.";
  const html = settingsCard("GitHub uploads (save token)", `Lets the <b>Upload</b> buttons store photos in your GitHub repo. Create a fine-grained token at github.com → Settings → Developer settings → Personal access tokens, limited to your repo with <b>Contents: Read and write</b>, then paste it here. It is stored privately in your database and never shown on the website.<br><b>${status}</b>`, [["secret_github_token", "GitHub token", "password", { ph: DATA.token_hint || "github_pat_…", full: true }]], "Save token");
  return html.replace('</button></div></div>', '</button><button class="abtn ghost" data-gtest>Test token</button>' + (src === "admin" ? '<button class="abtn danger" data-gclear>Remove token</button>' : "") + '</div></div>');
}
function bindSettings() {
  $("#content").onclick = e => {
    if (e.target.matches("[data-gtest]")) return run(async () => { const d = await api("/api/admin/github-test", J("POST", {})); toast("✔ Token works for " + d.repo); });
    if (e.target.matches("[data-gclear]")) { if (confirm("Remove the saved GitHub token? Uploads will stop working.")) run(async () => { await api("/api/admin/settings", J("PUT", { secret_github_token: "__clear__" })); await refresh(); render(); }, "Token removed"); return; }
    if (!e.target.matches("[data-ssave]")) return;
    const card = e.target.closest("[data-settings]"), o = {};
    card.querySelectorAll("[data-k]").forEach(i => { o[i.dataset.k] = i.type === "checkbox" ? (i.checked ? "1" : "0") : i.value; });
    run(async () => { await api("/api/admin/settings", J("PUT", o)); await refresh(); render(); }, "Saved");
  };
}
const VIEWS = {
  dashboard() {
    const n = k => (DATA[k] || []).length, enq = DATA.enquiries || [], newEnq = enq.filter(x => x.status === "New");
    const st = DATA.settings, ok = (c, t, tab2) => `<li class="${c ? "ok" : "todo"}">${c ? "✔" : "○"} ${t}${c ? "" : ` <a href="#" data-goto="${tab2}">Fix</a>`}</li>`;
    const priced = [...(DATA.purifiers || []).map(x => ["purifiers", x]), ...(DATA.products || []).map(x => ["products", x])];
    $("#content").innerHTML = `<div class="grid4"><div class="acard metric">Water purifiers<strong>${n("purifiers")}</strong></div><div class="acard metric">Accessories<strong>${n("products")}</strong></div><div class="acard metric">New enquiries<strong>${newEnq.length}</strong></div><div class="acard metric">Total enquiries<strong>${enq.length}</strong></div></div>
    ${n("purifiers") ? "" : '<div class="anote warn"><b>No purifiers found.</b> Run the database migration (<code>migrations/console-paste.sql</code>) in your D1 console to add the Oxy Vera catalogue.</div>'}
    <div class="two"><div class="acard"><div class="sect">Setup checklist</div><ul class="check-list">
      ${ok(!!st.whatsapp, "WhatsApp number for Ship / Order set", "settings")}
      ${ok(!!st.notification_emails, "Enquiry email recipient set", "settings")}
      ${ok(!!DATA.uploads_enabled, "Image uploads enabled (GitHub token saved)", "settings")}
      ${ok(n("carousel") > 0, "At least one custom carousel slide added", "carousel")}
      ${ok(!!st.seo_og_image, "Social sharing image set", "settings")}
    </ul></div>
    <div class="acard"><div class="sect">Latest enquiries</div>${newEnq.slice(0, 5).map(x => `<div class="mini"><b>${esc(x.name)}</b> · ${esc(x.service)}<br><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a> <span class="muted">${esc(x.created_at)}</span></div>`).join("") || '<p class="muted">No new enquiries.</p>'}<div class="actions-row"><button class="abtn ghost" data-goto="enquiries">Open all enquiries</button></div></div></div>
    <div class="acard"><div class="sect">Quick price &amp; visibility editor</div><p class="muted" style="margin-top:-8px">Change prices and show/hide items in one place, then press <b>Save changes</b>. Only edited rows are saved.</p>
    <div class="tablewrap"><table class="qt"><thead><tr><th>Item</th><th>Type</th><th>Price (₹)</th><th>Visible</th></tr></thead><tbody>${priced.map(([t, x]) => `<tr data-t="${t}" data-id="${x.id}"><td>${esc(x.name)}</td><td class="muted">${t === "purifiers" ? "Purifier" : "Accessory"}</td><td><input type="number" data-k="price" value="${Number(x.price) || 0}" data-o="${Number(x.price) || 0}"></td><td><input type="checkbox" data-k="enabled" ${x.enabled ? "checked" : ""} data-o="${x.enabled ? 1 : 0}"></td></tr>`).join("")}</tbody></table></div>
    <div class="actions-row"><button class="abtn" id="qsave">Save changes</button></div></div>
    <div class="acard"><div class="sect">Backup</div><p class="muted" style="margin-top:-8px">Download all your content (purifiers, prices, slides, posts, enquiries, settings) as a JSON file. Secrets are never included.</p><div class="actions-row"><button class="abtn ghost" id="bk">⬇ Download backup</button></div></div>`;
    $("#content").onclick = e => {
      const g = e.target.closest("[data-goto]"); if (g) { e.preventDefault(); tab = g.dataset.goto; render(); }
    };
    $("#qsave").onclick = () => run(async () => {
      const rows = [...document.querySelectorAll(".qt tbody tr")]; let c = 0;
      for (const r of rows) {
        const pe = r.querySelector("[data-k=price]"), en = r.querySelector("[data-k=enabled]");
        if (String(pe.value) === pe.dataset.o && (en.checked ? 1 : 0) === Number(en.dataset.o)) continue;
        const t = r.dataset.t, item = DATA[t].find(x => String(x.id) === r.dataset.id);
        await api(`/api/admin/${t}/${r.dataset.id}`, J("PUT", { ...item, price: Number(pe.value) || 0, enabled: en.checked ? 1 : 0 })); c++;
      }
      await refresh(); render(); if (!c) toast("No changes to save");
    }, "Saved");
    $("#bk").onclick = () => {
      const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...DATA }, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ssro-backup-" + new Date().toISOString().slice(0, 10) + ".json"; a.click();
    };
  },
  purifiers: () => resourceView("purifiers", "Each model appears in the shop and gets its own page with a Ship / Order button."),
  products: () => resourceView("products", "Spare parts and accessories. Each gets a Ship / Order button too."),
  services: () => resourceView("services", "Services shown on the home page."),
  amc: () => resourceView("amc", "AMC plans and pricing."),
  sections: () => resourceView("sections", "Extra editable sections."),
  carousel: () => resourceView("carousel", "Your own photo slides. They appear in the home slider after the welcome slide and before the featured purifier slides (turn those off in Business & SEO). Slides change every 6.5 seconds."),
  updates: () => resourceView("updates", "News, offers and announcements for the home page and Updates page."),
  settings() {
    $("#content").innerHTML =
      settingsCard("Business settings", "Contact details shown across the site. The WhatsApp number receives all Ship / Order messages (country code first, e.g. 919911495902).", [["business_name", "Business name"], ["phone", "Phone"], ["phone2", "Second phone"], ["whatsapp", "WhatsApp number (digits only)", "text", { ph: "919911495902" }], ["email", "Email"], ["address", "Address"], ["hero_title", "Home hero title", "text", { full: true }], ["hero_description", "Home hero description", "textarea"], ["installation_image", "Installation page image", "img", { full: true }], ["carousel_products", "Show featured purifiers in the home slider", "check"]], "Save settings") +
      settingsCard("SEO & search keywords", "Google does not use the old meta-keywords tag as a ranking signal; use these phrases naturally in your content.", [["seo_og_image", "Social sharing image", "img", { full: true }], ["seo_keywords", "Top search keywords (one per line)", "lines", { def: "RO repair near me\nRO service Delhi NCR\nwater purifier service near me\nRO installation Delhi NCR\nRO AMC Delhi NCR\nOxy Vera water purifier Delhi" }]], "Save SEO") +
      settingsCard("Enquiry email notifications", "One recipient per line (or comma separated). The sender must be allowed by your Cloudflare Email Service binding.", [["notification_emails", "Notification recipients", "lines", { def: "" }], ["notification_from", "Sender email", "text", { def: "enquiry@rowatersolution.in" }], ["notification_subject", "Email subject", "text", { def: "New RO Service Enquiry" }], ["notification_enabled", "Send email notifications for new enquiries", "check"]], "Save email settings") + githubCard();
    bindSettings();
  },
  about() {
    const person = (p, label) => `<div class="person-admin"><div class="sect">${label}</div><div class="fgrid">${[[p + "name", "Name"], [p + "role", "Role"], [p + "image", "Photo", "img", { full: true }], [p + "bio", "Bio", "textarea"]].map(f => fieldHtml("a", f, S(f[0]))).join("")}</div></div>`;
    $("#content").innerHTML = `<div class="acard" data-settings><div class="sect">About page</div><div class="fgrid">${[["about_title", "Page title"], ["about_story_title", "Story heading"], ["about_intro", "Introduction", "textarea"], ["about_story", "Story", "textarea"], ["about_points", "Highlights (one per line)", "lines"]].map(f => fieldHtml("a", f, S(f[0]))).join("")}</div>
    ${person("owner_", "Owner / founder")}${[1, 2, 3].map(i => person("member_" + i + "_", "Team member " + i)).join("")}<div class="actions-row"><button class="abtn" data-ssave>Save About &amp; team</button></div></div>`;
    bindSettings();
  },
  enquiries() {
    const all = DATA.enquiries || [], ST = ["New", "Contacted", "Completed", "Spam"];
    const f = window.__eq || (window.__eq = { st: "All", q: "" });
    const list = all.filter(x => (f.st === "All" || x.status === f.st) && (!f.q || JSON.stringify(x).toLowerCase().includes(f.q.toLowerCase())));
    const cnt = s => s === "All" ? all.length : all.filter(x => x.status === s).length;
    $("#content").innerHTML = `<div class="toolbar"><span class="muted">Customer enquiries stored in D1. Product orders arrive directly on WhatsApp.</span><div class="tb-r"><input type="search" id="eq" class="qs" placeholder="Search name, phone, message…" value="${esc(f.q)}"><button class="abtn ghost" id="csv">⬇ Export CSV</button></div></div>
    <div class="chips">${["All", ...ST].map(s => `<button class="chip ${f.st === s ? "on" : ""}" data-f="${s}">${s} (${cnt(s)})</button>`).join("")}</div>` +
      (list.map(x => { const ph = String(x.phone).replace(/\D/g, "").replace(/^(\d{10})$/, "91$1"); return `<div class="acard" data-id="${x.id}"><div class="fgrid"><div><div class="sect">#${x.id} — ${esc(x.name)} <span class="pill ${esc(x.status)}">${esc(x.status)}</span></div><p><b>Phone:</b> <a href="tel:${esc(x.phone)}">${esc(x.phone)}</a> &nbsp; <a href="https://wa.me/${esc(ph)}?text=${encodeURIComponent("Hello " + x.name + ", this is S.S. R.O. Water Solution regarding your " + x.service + " enquiry.")}" target="_blank" rel="noopener">Reply on WhatsApp</a></p><p><b>Email:</b> ${esc(x.email || "-")}</p><p><b>Location:</b> ${esc(x.location || "-")}</p><p><b>Service:</b> ${esc(x.service)}</p><p><b>Message:</b><br>${esc(x.message || "-").replace(/\n/g, "<br>")}</p><p class="muted">${esc(x.created_at)}</p></div>
    <div><div class="f"><label>Status</label><select data-k="status">${ST.map(s => `<option ${x.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div><div class="actions-row"><button class="abtn" data-es>Update status</button><button class="abtn danger" data-ed>Delete</button></div></div></div></div>`; }).join("") || '<div class="acard"><b>No enquiries match.</b></div>');
    $("#eq").oninput = e => { f.q = e.target.value; const p = e.target.selectionStart; VIEWS.enquiries(); const n = $("#eq"); n.focus(); n.setSelectionRange(p, p); };
    $("#csv").onclick = () => {
      const cols = ["id", "created_at", "name", "phone", "email", "location", "service", "message", "status"], q = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      const blob = new Blob(["\ufeff" + [cols.join(","), ...list.map(x => cols.map(c => q(x[c])).join(","))].join("\n")], { type: "text/csv" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ssro-enquiries.csv"; a.click();
    };
    $("#content").onclick = e => {
      const c = e.target.closest("[data-f]"); if (c) { f.st = c.dataset.f; return VIEWS.enquiries(); }
      const card = e.target.closest(".acard"); if (!card) return; const id = card.dataset.id;
      if (e.target.matches("[data-es]")) run(async () => { await api("/api/admin/enquiries/" + id, J("PUT", { status: card.querySelector("select").value })); await refresh(); render(); }, "Status updated");
      if (e.target.matches("[data-ed]") && confirm("Delete this enquiry?")) run(async () => { await api("/api/admin/enquiries/" + id, { method: "DELETE" }); await refresh(); render(); }, "Deleted");
    };
  }

};
boot();
