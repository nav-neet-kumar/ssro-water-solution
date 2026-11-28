SSRO.ready(d => {
  const list = d.products || [];
  document.getElementById("products").innerHTML = list.map(x => SSRO.accessoryCard(x, false)).join("") || '<div class="empty-state">Accessories list coming soon. Please call us.</div>';
});
