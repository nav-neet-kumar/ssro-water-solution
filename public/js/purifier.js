(() => {
  const S = SSRO, $ = id => document.getElementById(id);
  const slug = (location.pathname.match(/\/purifiers\/([a-z0-9-]+)/) || [])[1];
  const EXPLAIN = {
    "RO": ["RO membrane", "Reverse osmosis removes dissolved salts, heavy metals and other impurities."],
    "UV": ["UV disinfection", "Ultraviolet light helps neutralise bacteria and viruses in the water."],
    "UF": ["Ultrafiltration", "UF membrane filters out bacteria and suspended particles."],
    "TDS": ["TDS control", "Balances total dissolved solids so water tastes right and keeps useful minerals."],
    "Anti Scaling": ["Anti scaling", "Protects the RO membrane from scale build-up, helping it last longer."],
    "Copper": ["Copper", "Copper infusion for a fresh taste and added mineral content."],
    "Zinc": ["Zinc", "Adds zinc back into the purified water."],
    "Alkaline": ["Alkaline cartridge", "Raises pH after purification. Select models maintain 7-9 pH."],
    "Mineral": ["Mineral cartridge", "Adds essential minerals back after RO purification."]
  };
  const spec = (k, v) => v ? `<tr><th>${k}</th><td>${S.esc(v)}</td></tr>` : "";

  S.ready(d => {
    const list = d.purifiers || [], p = list.find(x => x.slug === slug);
    if (!p) { $("detail").innerHTML = '<div class="empty-state"><h2>Purifier not found</h2><p><a class="btn primary" href="/purifiers.html">See all purifiers</a></p></div>'; return; }
    $("crumb").textContent = p.name;
    const feats = S.lines(p.features);
    $("detail").innerHTML = `<div class="detail">
  <div class="gallery">${p.badge ? `<span class="badge">${S.esc(p.badge)}</span>` : ""}<img src="${S.esc(S.url(p.image_url))}" alt="${S.esc(p.name)} water purifier"></div>
  <div><span class="eyebrow">Oxy Vera • ${S.esc(p.tagline || "")}</span><h1>${S.esc(p.name)}</h1>
  <div class="tech" style="margin-top:6px">${S.techChips(p.technology)}</div>${p.highlight ? `<p class="note" style="margin:8px 0 0"><b>${S.esc(p.highlight)}</b></p>` : ""}
  <div class="price-big">${S.inr(p.price)}</div><div class="note">Price and availability confirmed on WhatsApp.</div>
  ${p.description ? `<p class="desc">${S.esc(p.description)}</p>` : ""}
  ${feats.length ? `<ul class="feat-list">${feats.map(x => `<li>${S.esc(x)}</li>`).join("")}</ul>` : ""}
  <div class="buy-box"><button class="btn wa block" type="button" data-order="${S.esc(p.slug)}" data-kind="purifier">🚚 Ship / Order on WhatsApp</button>
  <div class="row"><a class="btn" data-tel href="tel:+919911495902">☎ Call to buy</a><a class="btn" href="/files/oxy-vera-brochure.pdf" target="_blank" rel="noopener">⬇ Brochure</a></div>
  <div class="ship-note">🚚 Tell us your address on WhatsApp and we’ll arrange delivery &amp; installation.</div></div>
  <table class="spec-table"><caption style="text-align:left;font:800 20px var(--fh);padding:0 0 10px">Specifications</caption>
  ${spec("Type", p.tagline)}${spec("Purification", p.technology)}${spec("Flow rate", p.flow_rate)}${spec("Tank capacity", p.tank_capacity)}${spec("Installation", p.installation)}${spec("Dimensions", p.dimensions)}${spec("Power consumption", p.power)}${spec("Weight", p.weight)}${spec("Purification stages (in use)", p.stages)}${spec("Colours", p.colours)}</table></div></div>`;

    const parts = String(p.technology || "").split("+").map(x => x.trim());
    const keys = Object.keys(EXPLAIN).filter(k => parts.some(x => new RegExp("(^|\\s)" + k + "(\\s|$)", "i").test(x)));
    if (keys.length) { $("tech").innerHTML = keys.map(k => `<div class="feature"><span class="ic">${S.esc(k.slice(0, 2).toUpperCase())}</span><h3>${S.esc(EXPLAIN[k][0])}</h3><p>${S.esc(EXPLAIN[k][1])}</p></div>`).join(""); $("tech-sec").hidden = false; }
    const more = list.filter(x => x.slug !== p.slug).slice(0, 3);
    if (more.length) { $("more").innerHTML = more.map(S.purifierCard).join(""); $("more-sec").hidden = false; }
  });
})();
