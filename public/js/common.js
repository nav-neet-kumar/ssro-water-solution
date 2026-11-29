/* Shared helpers: data loading, cards, and the WhatsApp "Ship / Order" flow. */
(() => {
  const S = window.SSRO = {};
  const DEFAULT_WA = "919911495902";

  S.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  S.url = u => { u = String(u || "").trim(); return /^(https?:\/\/|\/(?!\/)|tel:|mailto:|#)/i.test(u) ? u : "#"; };
  S.inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
  S.lines = t => String(t || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  S.fmtDate = d => { const x = new Date(d); return isNaN(x) ? String(d || "") : x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };

  let dataP;
  S.load = () => dataP || (dataP = fetch("/api/public").then(r => { if (!r.ok) throw Error("API"); return r.json(); }).then(d => { S.data = d; return d; }));

  const digits = v => String(v || "").replace(/\D/g, "");
  S.waNumber = () => { const d = digits((S.data?.settings || {}).whatsapp); return d.length === 10 ? "91" + d : d.length >= 11 ? d : DEFAULT_WA; };
  S.telNumber = () => { const d = digits((S.data?.settings || {}).phone); return d.length === 10 ? "91" + d : d.length >= 11 ? d : DEFAULT_WA; };

  S.common = d => {
    const s = d.settings || {};
    const set = (k, v) => document.querySelectorAll(`[data-s="${k}"]`).forEach(e => e.textContent = v || "");
    set("phone", s.phone); set("email", s.email); set("address", s.address); set("year", new Date().getFullYear());
    document.querySelectorAll("[data-tel]").forEach(a => a.href = "tel:+" + S.telNumber());
    document.querySelectorAll("[data-wa]").forEach(a => a.href = "https://wa.me/" + S.waNumber());
  };

  /* ---- card builders ---- */
  const TECH = ["RO", "UV", "UF", "TDS", "Anti Scaling", "Copper", "Zinc", "Alkaline", "Mineral"];
  S.techChips = t => {
    const parts = String(t || "").split("+").map(x => x.trim()).filter(Boolean);
    return parts.map(p => `<span class="${/alkaline|copper|zinc/i.test(p) ? "alk" : ""}">${S.esc(p)}</span>`).join("");
  };
  S.purifierCard = p => `<article class="pcard">
  <a class="pimg" href="/purifiers/${S.esc(p.slug)}" aria-label="${S.esc(p.name)}">${p.badge ? `<span class="badge">${S.esc(p.badge)}</span>` : ""}<img loading="lazy" src="${S.esc(S.url(p.image_url))}" alt="${S.esc(p.name)} water purifier"></a>
  <div class="pbody"><h3><a href="/purifiers/${S.esc(p.slug)}">${S.esc(p.name)}</a></h3><div class="ptag">${S.esc(p.tagline || "")}${p.highlight ? " • " + S.esc(p.highlight) : ""}</div>
  <div class="tech">${S.techChips(p.technology)}</div>
  <div class="mini-specs"><div><b>${S.esc(p.flow_rate || "-")}</b>Flow</div><div><b>${S.esc((p.tank_capacity || "-").replace("Ltrs.", "L"))}</b>Tank</div><div><b>${S.esc((p.stages || "-").replace("Stages", "stg"))}</b>Purify</div></div>
  <div class="prow"><div class="pprice">${S.inr(p.price)}<small>${S.esc(p.installation || "")}</small></div></div>
  <div class="pbtns"><a class="btn outline sm" href="/purifiers/${S.esc(p.slug)}">View details</a><button class="btn wa sm" type="button" data-order="${S.esc(p.slug)}" data-kind="purifier">🚚 Ship / Order</button></div></div></article>`;

  S.accessoryCard = (x, mini) => {
    const price = x.price_display || (x.price ? S.inr(x.price) : "Call for price");
    return `<article class="card"><div class="acc-img">${x.image_url ? `<img loading="lazy" src="${S.esc(S.url(x.image_url))}" alt="${S.esc(x.name)}" onerror="this.remove()">` : "💧"}</div>
<div class="cardbody"><h3>${S.esc(x.name)}</h3>${mini ? "" : `<p class="grow">${S.esc(x.description)}</p>`}<div class="price">${S.esc(price)}</div>
<div class="card-actions"><button class="btn wa sm" type="button" data-order="${x.id}" data-kind="accessory">🚚 Ship / Order</button>${mini ? "" : `<a class="btn outline sm" href="/contact.html">Enquire</a>`}</div></div></article>`;
  };

  /* ---- WhatsApp order message ---- */
  const lastSaved = () => { try { return JSON.parse(localStorage.getItem("ssro_ship") || "{}"); } catch { return {}; } };
  const save = o => { try { localStorage.setItem("ssro_ship", JSON.stringify(o)); } catch {} };

  function itemFrom(kind, key) {
    const d = S.data || {};
    if (kind === "purifier") {
      const p = (d.purifiers || []).find(x => x.slug === key); if (!p) return null;
      return { kind, name: p.name, label: "Water Purifier", price: p.price, image: p.image_url, colours: S.lines((p.colours || "").replace(/\s*&\s*|,/g, "\n")),
        link: location.origin + "/purifiers/" + p.slug,
        specs: [["⚙️ Technology", p.technology + (p.highlight ? " (" + p.highlight + ")" : "")], ["💧 Flow rate", p.flow_rate], ["🛢️ Tank capacity", p.tank_capacity], ["🔧 Installation", p.installation],
          ["📏 Dimensions", p.dimensions], ["⚡ Power", p.power], ["⚖️ Weight", p.weight], ["🧪 Purification", p.stages]] };
    }
    const a = (d.products || []).find(x => String(x.id) === String(key)); if (!a) return null;
    return { kind, name: a.name, label: "RO Accessory", price: a.price, priceText: a.price_display, image: a.image_url, colours: [], link: location.origin + "/accessories.html",
      specs: [["📝 Details", a.description]] };
  }

  S.buildMessage = (it, f) => {
    const L = [];
    L.push("Hello S.S. R.O. Water Solution 👋", "I would like to order / get this shipped:", "");
    L.push(`🛒 *${it.name}* (${it.label})`);
    const unit = it.price ? S.inr(it.price) : (it.priceText || "");
    if (unit) L.push(`💰 Price: ${unit}${f.qty > 1 && it.price ? " each" : ""}`);
    it.specs.forEach(([k, v]) => { if (v) L.push(`${k}: ${v}`); });
    if (f.colour) L.push(`🎨 Colour: ${f.colour}`);
    L.push(`🔢 Quantity: ${f.qty}`);
    if (it.price) L.push(`🧾 Total: ${S.inr(it.price * f.qty)}`);
    L.push("", "🚚 *Ship to*");
    L.push(`👤 Name: ${f.name || "-"}`);
    L.push(`📍 Address: ${f.address || "-"}`);
    if (f.pincode) L.push(`📮 Pincode: ${f.pincode}`);
    if (f.note) L.push(`📝 Note: ${f.note}`);
    L.push("", `🔗 ${it.link}`);
    return L.join("\n");
  };

  let modal, current;
  function buildModal() {
    modal = document.createElement("div");
    modal.className = "modal-back";
    modal.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Order on WhatsApp"><div class="mhead"><img alt=""><div><h3></h3><small></small></div><button type="button" class="mclose" aria-label="Close">×</button></div>
<form><div class="form-row"><label>Your name *<input name="name" required maxlength="80" autocomplete="name"></label>
<label>Quantity<span class="qty"><button type="button" data-q="-1" aria-label="Decrease">−</button><input name="qty" type="number" min="1" max="20" value="1"><button type="button" data-q="1" aria-label="Increase">+</button></span></label></div>
<label class="colour-wrap">Colour<select name="colour"></select></label>
<label>Delivery address *<textarea name="address" required maxlength="400" placeholder="House no., street, area, city" autocomplete="street-address"></textarea></label>
<div class="form-row"><label>Pincode<input name="pincode" inputmode="numeric" maxlength="6" autocomplete="postal-code"></label><label>Note (optional)<input name="note" maxlength="200" placeholder="Preferred time, installation, etc."></label></div>
<div class="total-row"><span>Estimated total</span><b></b></div>
<button class="btn wa block" type="submit">Send order on WhatsApp →</button>
<p class="hint">This opens WhatsApp with your order details ready to send. Final price and delivery are confirmed on chat.</p></form></div>`;
    document.body.appendChild(modal);
    const form = modal.querySelector("form");
    const total = () => { const q = Math.max(1, Math.min(20, parseInt(form.qty.value) || 1)); modal.querySelector(".total-row b").textContent = current.price ? S.inr(current.price * q) : (current.priceText || "On request"); return q; };
    modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".mclose")) close(); const b = e.target.closest("[data-q]"); if (b) { form.qty.value = Math.max(1, Math.min(20, (parseInt(form.qty.value) || 1) + Number(b.dataset.q))); total(); } });
    form.qty.addEventListener("input", total);
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const f = { name: form.name.value.trim(), address: form.address.value.trim(), pincode: form.pincode.value.trim(), note: form.note.value.trim(), qty: total(), colour: form.colour.value };
      save({ name: f.name, address: f.address, pincode: f.pincode });
      window.open("https://wa.me/" + S.waNumber() + "?text=" + encodeURIComponent(S.buildMessage(current, f)), "_blank", "noopener");
      close();
    });
    modal._total = total;
  }
  function close() { if (modal) { modal.classList.remove("open"); document.body.style.overflow = ""; } }

  S.order = async (kind, key) => {
    if (!S.data) await S.load().catch(() => {});
    const it = itemFrom(kind, key); if (!it) return;
    if (!modal) buildModal();
    current = it;
    const form = modal.querySelector("form"), sv = lastSaved();
    modal.querySelector(".mhead img").src = S.url(it.image || ""); modal.querySelector(".mhead img").style.visibility = it.image ? "visible" : "hidden";
    modal.querySelector("h3").textContent = it.name;
    modal.querySelector("small").textContent = (it.price ? S.inr(it.price) : (it.priceText || "")) + (kind === "purifier" ? " • Water Purifier" : " • Accessory");
    form.name.value = sv.name || ""; form.address.value = sv.address || ""; form.pincode.value = sv.pincode || ""; form.note.value = ""; form.qty.value = 1;
    const cw = modal.querySelector(".colour-wrap");
    cw.style.display = it.colours.length > 1 ? "" : "none";
    form.colour.innerHTML = it.colours.length > 1 ? it.colours.map(c => `<option>${S.esc(c)}</option>`).join("") : "";
    modal._total();
    modal.classList.add("open"); document.body.style.overflow = "hidden";
    setTimeout(() => (form.name.value ? form.address : form.name).focus(), 50);
  };

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-order]");
    if (b) { e.preventDefault(); S.order(b.dataset.kind, b.dataset.order); }
    const m = e.target.closest(".menubtn");
    if (m) { const o = document.body.classList.toggle("menu-open"); m.setAttribute("aria-expanded", o); }
  });

  /* brochure lightbox */
  document.addEventListener("click", e => {
    const z = e.target.closest("[data-zoom]");
    if (z) { let lb = document.querySelector(".lightbox"); if (!lb) { lb = document.createElement("div"); lb.className = "lightbox"; lb.innerHTML = "<img alt=''>"; document.body.appendChild(lb); lb.onclick = () => lb.classList.remove("open"); document.addEventListener("keydown", k => { if (k.key === "Escape") lb.classList.remove("open"); }); } lb.firstChild.src = z.dataset.zoom; lb.classList.add("open"); }
  });

  /* run page init once data arrives */
  S.ready = fn => S.load().then(d => { S.common(d); return fn(d); }).catch(err => { console.error(err); S.common({ settings: {} }); });
})();
