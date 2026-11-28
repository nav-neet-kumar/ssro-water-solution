(() => {
  const S = SSRO, $ = id => document.getElementById(id);

  function serviceCard(s) {
    return `<article class="card">${s.image_url ? `<img loading="lazy" src="${S.esc(S.url(s.image_url))}" alt="${S.esc(s.name)}" onerror="this.remove()">` : ""}<div class="cardbody"><h3>${S.esc(s.name)}</h3><p class="grow">${S.esc(s.description)}</p><a class="link" href="${S.esc(S.url(s.button_url || "/contact.html"))}">${S.esc(s.button_text || "Book a service")} →</a></div></article>`;
  }
  function updateCard(x) {
    return `<article class="update-card">${x.image_url ? `<img loading="lazy" src="${S.esc(S.url(x.image_url))}" alt="${S.esc(x.title)}" onerror="this.remove()">` : ""}<div class="update-body"><div class="update-date">${S.esc(S.fmtDate(x.published_at))}</div><h3>${S.esc(x.title)}</h3>${x.excerpt ? `<p>${S.esc(x.excerpt)}</p>` : ""}${x.button_url ? `<a class="link" href="${S.esc(S.url(x.button_url))}">${S.esc(x.button_text || "Read more")} →</a>` : ""}</div></article>`;
  }

  function carousel(slides) {
    const data = (slides || []).filter(x => x.image_url);
    const wrap = $("top-carousel"), track = $("carousel-track"), dots = $("carousel-dots");
    if (!data.length) return;
    wrap.hidden = false;
    track.innerHTML = data.map((x, i) => `<article class="carousel-slide ${i === 0 ? "active" : ""}"><img src="${S.esc(S.url(x.image_url))}" alt="${S.esc(x.title || "RO service")}"><div class="carousel-caption"><span class="eyebrow">S.S. R.O. WATER SOLUTION</span>${x.title ? `<h2>${S.esc(x.title)}</h2>` : ""}${x.description ? `<p>${S.esc(x.description)}</p>` : ""}${x.button_url ? `<a class="btn whitebtn" href="${S.esc(S.url(x.button_url))}">${S.esc(x.button_text || "Explore")} →</a>` : ""}</div></article>`).join("");
    dots.innerHTML = data.map((_, i) => `<button type="button" aria-label="Go to slide ${i + 1}" class="${i === 0 ? "active" : ""}" onclick="carouselGo(${i})"></button>`).join("");
    window.carouselIndex = 0;
    if (data.length > 1) window.carouselTimer = setInterval(() => carouselNext(), 5500);
    else document.querySelectorAll(".carousel-arrow,.carousel-dots").forEach(e => e.hidden = true);
  }
  window.carouselGo = i => {
    const sl = [...document.querySelectorAll(".carousel-slide")], dt = [...document.querySelectorAll(".carousel-dots button")];
    if (!sl.length) return;
    window.carouselIndex = (i + sl.length) % sl.length;
    sl.forEach((x, n) => x.classList.toggle("active", n === window.carouselIndex));
    dt.forEach((x, n) => x.classList.toggle("active", n === window.carouselIndex));
  };
  window.carouselNext = () => carouselGo((window.carouselIndex || 0) + 1);
  window.carouselPrev = () => carouselGo((window.carouselIndex || 0) - 1);

  S.ready(d => {
    const s = d.settings || {};
    if (s.hero_title) $("hero-title").textContent = s.hero_title;
    if (s.hero_description) $("hero-desc").textContent = s.hero_description;
    carousel(d.carousel);

    const all = d.purifiers || [];
    const feat = all.filter(p => Number(p.featured)).slice(0, 6);
    $("featured").innerHTML = (feat.length ? feat : all.slice(0, 6)).map(S.purifierCard).join("") || '<div class="empty-state">Purifiers coming soon. Call us for the latest models.</div>';
    $("services").innerHTML = (d.services || []).slice(0, 6).map(serviceCard).join("");
    $("products-home").innerHTML = (d.products || []).slice(0, 4).map(x => S.accessoryCard(x, true)).join("");
    const ups = (d.updates || []).slice(0, 3);
    if (ups.length) $("updates").innerHTML = ups.map(updateCard).join(""); else $("updates-section").hidden = true;
  });
})();
