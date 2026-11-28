(() => {
  const S = SSRO, grid = document.getElementById("grid"), count = document.getElementById("count");
  let all = [], f = "all", sort = "rec";
  const test = {
    all: () => true,
    uv: p => /\bUV\b/i.test(p.technology),
    alk: p => /alkaline/i.test(p.technology),
    under10: p => Number(p.price) < 10000,
    tank: p => /counter|under/i.test((p.installation || "") + " " + p.name)
  };
  function draw() {
    let list = all.filter(test[f]);
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    count.textContent = `Showing ${list.length} of ${all.length} models`;
    grid.innerHTML = list.map(S.purifierCard).join("") || '<div class="empty-state">No models match this filter.</div>';
  }
  document.getElementById("filters").addEventListener("click", e => {
    const b = e.target.closest(".fchip"); if (!b) return;
    f = b.dataset.f; document.querySelectorAll(".fchip").forEach(x => x.classList.toggle("on", x === b)); draw();
  });
  document.getElementById("sort").addEventListener("change", e => { sort = e.target.value; draw(); });
  S.ready(d => { all = d.purifiers || []; draw(); });
})();
