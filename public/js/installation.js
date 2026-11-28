SSRO.ready(d => {
  const s = d.settings || {}, i = document.getElementById("installation-image");
  if (i && s.installation_image) i.src = SSRO.url(s.installation_image); else if (i) i.onerror();
});
