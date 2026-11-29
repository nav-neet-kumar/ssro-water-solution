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
    if (DATA && !DATA.uploads_enabled) return toast("Image upload needs the GITHUB_TOKEN secret. Paste an image URL for now.", true);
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
  $("#content").innerHTML = `${type === "purifiers" ? `<div class="anote">Use <b>Upload</b> beside an image field to store the photo in your GitHub repo, or paste a direct image URL.${DATA.uploads_enabled ? "" : ' <b>Uploads are off</b> until the <code>GITHUB_TOKEN</code> secret is added.'}</div>` : ""}
  <div class="toolbar"><span class="muted">${hint}</span><button class="abtn" id="addbtn">+ Add ${R.title.toLowerCase()}</button></div>
  ${items.map(x => `<div class="acard" data-id="${x.id}"><div class="sect">${esc(R.name(x) || R.title)} <span class="muted" style="font-weight:600;font-size:13px">#${x.id}</span></div><div class="fgrid">${R.fields.filter(f => f[2] !== "check").map(f => fieldHtml("r" + x.id, f, f[0] === "features" && type === "amc" ? amcFeatures(x) : x[f[0]])).join("")}</div><div class="checks">${R.fields.filter(f => f[2] === "check").map(f => fieldHtml("r" + x.id, f, x[f[0]])).join("")}</div><div class="actions-row"><button class="abtn" data-save>Save</button><button class="abtn danger" data-del>Delete</button></div></div>`).join("") || `<div class="acard"><b>Nothing here yet.</b><p class="muted">Use the button above to add the first one.</p></div>`}`;
  $("#addbtn").onclick = () => run(async () => { await api("/api/admin/" + type, J("POST", NEW_BODY[type])); await refresh(); render(); }, "Added");
  $("#content").onclick = e => {
    const card = e.target.closest(".acard"); if (!card) return; const id = card.dataset.id;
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
function bindSettings() {
  $("#content").onclick = e => {
    if (!e.target.matches("[data-ssave]")) return;
    const card = e.target.closest("[data-settings]"), o = {};
    card.querySelectorAll("[data-k]").forEach(i => { o[i.dataset.k] = i.type === "checkbox" ? (i.checked ? "1" : "0") : i.value; });
    run(async () => { await api("/api/admin/settings", J("PUT", o)); await refresh(); render(); }, "Saved");
  };
}
const VIEWS = {
  dashboard() {
    const n = k => (DATA[k] || []).length, newEnq = (DATA.enquiries || []).filter(x => x.status === "New").length;
    $("#content").innerHTML = `<div class="grid4"><div class="acard metric">Water purifiers<strong>${n("purifiers")}</strong></div><div class="acard metric">Accessories<strong>${n("products")}</strong></div><div class="acard metric">New enquiries<strong>${newEnq}</strong></div><div class="acard metric">Total enquiries<strong>${n("enquiries")}</strong></div><div class="acard metric">Services<strong>${n("services")}</strong></div><div class="acard metric">AMC plans<strong>${n("amc")}</strong></div><div class="acard metric">Carousel slides<strong>${n("carousel")}</strong></div><div class="acard metric">Updates<strong>${n("updates")}</strong></div></div>
    ${n("purifiers") ? "" : '<div class="anote warn"><b>No purifiers found.</b> Run the database migration (<code>migrations/0001_purifiers.sql</code>) in your D1 console to add the Oxy Vera catalogue.</div>'}
    <div class="acard"><div class="sect">Quick guide</div><p class="muted"><b>Water Purifiers</b>: edit prices, specs and photos. <b>Accessories &amp; Prices</b>: spare parts list. Every product gets a “Ship / Order” button that opens WhatsApp with the product details. Set the WhatsApp number in <b>Business &amp; SEO</b>.</p></div>`;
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
      settingsCard("Enquiry email notifications", "One recipient per line (or comma separated). The sender must be allowed by your Cloudflare Email Service binding.", [["notification_emails", "Notification recipients", "lines", { def: "" }], ["notification_from", "Sender email", "text", { def: "enquiry@rowatersolution.in" }], ["notification_subject", "Email subject", "text", { def: "New RO Service Enquiry" }], ["notification_enabled", "Send email notifications for new enquiries", "check"]], "Save email settings");
    bindSettings();
  },
  about() {
    const person = (p, label) => `<div class="person-admin"><div class="sect">${label}</div><div class="fgrid">${[[p + "name", "Name"], [p + "role", "Role"], [p + "image", "Photo", "img", { full: true }], [p + "bio", "Bio", "textarea"]].map(f => fieldHtml("a", f, S(f[0]))).join("")}</div></div>`;
    $("#content").innerHTML = `<div class="acard" data-settings><div class="sect">About page</div><div class="fgrid">${[["about_title", "Page title"], ["about_story_title", "Story heading"], ["about_intro", "Introduction", "textarea"], ["about_story", "Story", "textarea"], ["about_points", "Highlights (one per line)", "lines"]].map(f => fieldHtml("a", f, S(f[0]))).join("")}</div>
    ${person("owner_", "Owner / founder")}${[1, 2, 3].map(i => person("member_" + i + "_", "Team member " + i)).join("")}<div class="actions-row"><button class="abtn" data-ssave>Save About &amp; team</button></div></div>`;
    bindSettings();
  },
  enquiries() {
    const list = DATA.enquiries || [];
    $("#content").innerHTML = `<div class="toolbar"><span class="muted">Customer enquiries stored in D1. Product orders arrive directly on WhatsApp.</span></div>` + (list.map(x => `<div class="acard" data-id="${x.id}"><div class="fgrid"><div><div class="sect">#${x.id} — ${esc(x.name)}</div><p><b>Phone:</b> <a href="tel:${esc(x.phone)}">${esc(x.phone)}</a> &nbsp; <a href="https://wa.me/${esc(String(x.phone).replace(/\D/g, "").replace(/^(\d{10})$/, "91$1"))}" target="_blank" rel="noopener">WhatsApp</a></p><p><b>Email:</b> ${esc(x.email || "-")}</p><p><b>Location:</b> ${esc(x.location || "-")}</p><p><b>Service:</b> ${esc(x.service)}</p><p><b>Message:</b><br>${esc(x.message || "-").replace(/\n/g, "<br>")}</p><p class="muted">${esc(x.created_at)}</p></div>
    <div><div class="f"><label>Status</label><select data-k="status">${["New", "Contacted", "Completed", "Spam"].map(s => `<option ${x.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div><div class="actions-row"><button class="abtn" data-es>Update status</button><button class="abtn danger" data-ed>Delete</button></div></div></div></div>`).join("") || '<div class="acard"><b>No enquiries yet.</b></div>');
    $("#content").onclick = e => {
      const card = e.target.closest(".acard"); if (!card) return; const id = card.dataset.id;
      if (e.target.matches("[data-es]")) run(async () => { await api("/api/admin/enquiries/" + id, J("PUT", { status: card.querySelector("select").value })); await refresh(); render(); }, "Status updated");
      if (e.target.matches("[data-ed]") && confirm("Delete this enquiry?")) run(async () => { await api("/api/admin/enquiries/" + id, { method: "DELETE" }); await refresh(); render(); }, "Deleted");
    };
  }
};
boot();
