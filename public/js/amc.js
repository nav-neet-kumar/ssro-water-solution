SSRO.ready(d => {
  const S = SSRO;
  document.getElementById("plans").innerHTML = (d.amc || []).map((x, i) => {
    let f = []; try { f = JSON.parse(x.features || "[]"); } catch {}
    return `<article class="amc-card ${i === 1 ? "featured" : ""}">${i === 1 ? '<span class="tag">POPULAR</span>' : ""}<span class="eyebrow">${S.esc(x.name)}</span><h2>${S.inr(x.price)}</h2><p><b>${S.esc(x.duration)}</b></p><p>${S.esc(x.description)}</p><ul>${f.map(v => `<li>${S.esc(v)}</li>`).join("")}</ul><a class="btn primary" href="/contact.html">Choose plan</a></article>`;
  }).join("") || '<div class="empty-state">AMC plans coming soon. Please call us.</div>';
});
