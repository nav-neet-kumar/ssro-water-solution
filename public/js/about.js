SSRO.ready(d => {
  const S = SSRO, s = d.settings || {}, $ = id => document.getElementById(id);
  const t = (id, v) => { if (v) $(id).textContent = v; };
  t("about-title", s.about_title); t("about-intro", s.about_intro); t("owner-name", s.owner_name); t("owner-role", s.owner_role); t("owner-bio", s.owner_bio); t("about-story-title", s.about_story_title); t("about-story", s.about_story);
  if (s.owner_image) { $("owner-image").src = S.url(s.owner_image); document.querySelector(".person-photo").classList.add("has-image"); }
  const pts = S.lines(s.about_points || "Honest service guidance\nGenuine replacement options\nDoorstep support\nAMC plans for regular maintenance");
  $("about-points").innerHTML = pts.map(x => `<div>✓ ${S.esc(x)}</div>`).join("");
  const team = [1, 2, 3].map(i => ({ name: s["member_" + i + "_name"], role: s["member_" + i + "_role"], bio: s["member_" + i + "_bio"], image: s["member_" + i + "_image"] })).filter(x => x.name || x.bio || x.image);
  $("team").innerHTML = team.length ? team.map(x => `<article class="team-card">${x.image ? `<img src="${S.esc(S.url(x.image))}" alt="${S.esc(x.name || "Team member")}" onerror="this.style.display='none'">` : `<div class="team-fallback">${S.esc((x.name || "Team Member").split(" ").map(v => v[0]).join("").slice(0, 3))}</div>`}<div class="team-body"><h3>${S.esc(x.name || "Team Member")}</h3><p class="role">${S.esc(x.role || "Service team")}</p><p>${S.esc(x.bio || "RO service and customer support.")}</p></div></article>`).join("") : '<div class="notice">Team profiles can be added from Admin → Images &amp; About.</div>';
});
