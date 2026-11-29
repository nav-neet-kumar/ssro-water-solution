(() => {
  const S = SSRO, $ = id => document.getElementById(id);
  const DUR = 6500;

  function serviceCard(s) {
    return `<article class="card">${s.image_url ? `<img loading="lazy" src="${S.esc(S.url(s.image_url))}" alt="${S.esc(s.name)}" onerror="this.remove()">` : ""}<div class="cardbody"><h3>${S.esc(s.name)}</h3><p class="grow">${S.esc(s.description)}</p><a class="link" href="${S.esc(S.url(s.button_url || "/contact.html"))}">${S.esc(s.button_text || "Book a service")} →</a></div></article>`;
  }
  function updateCard(x) {
    return `<article class="update-card">${x.image_url ? `<img loading="lazy" src="${S.esc(S.url(x.image_url))}" alt="${S.esc(x.title)}" onerror="this.remove()">` : ""}<div class="update-body"><div class="update-date">${S.esc(S.fmtDate(x.published_at))}</div><h3>${S.esc(x.title)}</h3>${x.excerpt ? `<p>${S.esc(x.excerpt)}</p>` : ""}${x.button_url ? `<a class="link" href="${S.esc(S.url(x.button_url))}">${S.esc(x.button_text || "Read more")} →</a>` : ""}</div></article>`;
  }

  /* ---------- slides ---------- */
  const photoSlide = x => `<article class="slide photo" data-label="${S.esc(x.title || "Slide")}" aria-roledescription="slide"><img class="s-bg" src="${S.esc(S.url(x.image_url))}" alt="" onerror="this.remove()"><div class="container slide-in"><div class="s-copy"><span class="s-badge">S.S. R.O. WATER SOLUTION</span>${x.title ? `<h2 class="s-title">${S.esc(x.title)}</h2>` : ""}${x.description ? `<p class="s-lead">${S.esc(x.description)}</p>` : ""}${x.button_url ? `<div class="actions"><a class="btn whitebtn" href="${S.esc(S.url(x.button_url))}">${S.esc(x.button_text || "Explore")} →</a></div>` : ""}</div></div></article>`;

  const productSlide = p => `<article class="slide" data-label="${S.esc(p.name)}" aria-roledescription="slide"><div class="container slide-in">
<div class="s-copy"><span class="s-badge">Oxy Vera${p.badge ? " • " + S.esc(p.badge) : ""}</span><h2 class="s-title">${S.esc(p.name)}</h2>
<div class="tech">${S.techChips(p.technology)}</div>
<div class="s-specs"><div><b>${S.esc(p.flow_rate || "-")}</b>Flow rate</div><div><b>${S.esc((p.tank_capacity || "-").replace("Ltrs.", "Litres"))}</b>Tank</div><div><b>${S.esc(p.stages || "-")}</b>Purification</div></div>
<div class="s-price">${S.inr(p.price)}<small>${S.esc(p.installation || "")}</small></div>
<div class="actions"><button class="btn wa" type="button" data-order="${S.esc(p.slug)}" data-kind="purifier">🚚 Ship / Order</button><a class="btn outlinebtn" href="/purifiers/${S.esc(p.slug)}">View details</a></div></div>
<div class="s-visual"><div class="s-disc"></div><img src="${S.esc(S.url(p.image_url))}" alt="${S.esc(p.name)} water purifier" loading="lazy"></div></div></article>`;

  /* ---------- slider engine ---------- */
  function slider() {
    const root = $("slider"), slides = [...root.querySelectorAll(".slide")], dots = $("s-dots"), bar = $("s-bar");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = 0, timer = null, hover = false;
    if (slides.length < 2) return;
    root.querySelectorAll(".s-arrow,.s-dots,.s-bar").forEach(e => e.hidden = false);
    dots.innerHTML = slides.map((s, n) => `<button type="button" aria-label="Go to slide ${n + 1}: ${S.esc(s.dataset.label)}" class="${n ? "" : "active"}"></button>`).join("");
    root.style.setProperty("--dur", DUR + "ms");

    const restartBar = () => { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; };
    const schedule = () => { clearTimeout(timer); restartBar(); if (!reduce && !hover) timer = setTimeout(() => go(i + 1), DUR); };
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle("active", k === i); s.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      dots.querySelectorAll("button").forEach((b, k) => b.classList.toggle("active", k === i));
      schedule();
    }
    root.querySelector(".prev").onclick = () => go(i - 1);
    root.querySelector(".next").onclick = () => go(i + 1);
    dots.onclick = e => { const k = [...dots.children].indexOf(e.target.closest("button")); if (k > -1) go(k); };
    root.addEventListener("mouseenter", () => { hover = true; clearTimeout(timer); root.classList.add("paused"); });
    root.addEventListener("mouseleave", () => { hover = false; root.classList.remove("paused"); schedule(); });
    root.addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); });
    let x0 = null;
    root.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); x0 = null; }, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else schedule(); });
    schedule();
  }

  S.ready(d => {
    const s = d.settings || {};
    if (s.hero_title) $("hero-title").textContent = s.hero_title;
    if (s.hero_description) $("hero-desc").textContent = s.hero_description;

    const all = d.purifiers || [];
    const feat = all.filter(p => Number(p.featured)).slice(0, 6), list = feat.length ? feat : all.slice(0, 6);

    // slides: brand intro (static) → your own photo slides (Admin → Top Carousel) → featured purifiers
    const own = (d.carousel || []).filter(x => x.image_url).map(photoSlide);
    const prods = String(s.carousel_products ?? "1") === "0" ? [] : list.map(productSlide);
    $("slides").insertAdjacentHTML("beforeend", own.concat(prods).join(""));
    slider();

    $("featured").innerHTML = list.map(S.purifierCard).join("") || '<div class="empty-state">Purifiers coming soon. Call us for the latest models.</div>';
    $("services").innerHTML = (d.services || []).slice(0, 6).map(serviceCard).join("");
    $("products-home").innerHTML = (d.products || []).slice(0, 4).map(x => S.accessoryCard(x, true)).join("");
    const ups = (d.updates || []).slice(0, 3);
    if (ups.length) $("updates").innerHTML = ups.map(updateCard).join(""); else $("updates-section").hidden = true;
  });
})();
