SSRO.ready(d => {
  const S = SSRO;
  document.getElementById("all-updates").innerHTML = (d.updates || []).map(x => `<article class="update-card update-full">${x.image_url ? `<img loading="lazy" src="${S.esc(S.url(x.image_url))}" alt="${S.esc(x.title)}" onerror="this.remove()">` : ""}<div class="update-body"><div class="update-date">${S.esc(S.fmtDate(x.published_at))}</div><h3>${S.esc(x.title)}</h3>${x.excerpt ? `<p>${S.esc(x.excerpt)}</p>` : ""}${x.body ? `<div class="update-content">${S.esc(x.body).replace(/\n/g, "<br>")}</div>` : ""}${x.button_url ? `<a class="link" href="${S.esc(S.url(x.button_url))}">${S.esc(x.button_text || "Read more")} →</a>` : ""}</div></article>`).join("") || '<div class="empty-state">No updates have been published yet.</div>';
});
