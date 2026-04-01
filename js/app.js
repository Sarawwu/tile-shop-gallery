(function () {
  const catalog = window.TILE_CATALOG;
  if (!catalog || !Array.isArray(catalog.tiles)) {
    console.error("TILE_CATALOG 未定义或格式错误");
    return;
  }

  const els = {
    title: document.getElementById("shop-title"),
    size: document.getElementById("filter-size"),
    type: document.getElementById("filter-type"),
    color: document.getElementById("filter-color"),
    count: document.getElementById("result-count"),
    grid: document.getElementById("tile-grid"),
    reset: document.getElementById("reset-filters"),
  };

  if (catalog.shopName) els.title.textContent = catalog.shopName;

  function uniqueSorted(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "zh-Hans-CN")
    );
  }

  function fillSelect(select, options, allLabel) {
    select.innerHTML = "";
    const optAll = document.createElement("option");
    optAll.value = "";
    optAll.textContent = allLabel;
    select.appendChild(optAll);
    options.forEach((v) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = v;
      select.appendChild(o);
    });
  }

  const tiles = catalog.tiles;
  fillSelect(els.size, uniqueSorted(tiles.map((t) => t.size)), "全部尺寸");
  fillSelect(els.type, uniqueSorted(tiles.map((t) => t.type)), "全部类型");
  fillSelect(els.color, uniqueSorted(tiles.map((t) => t.color)), "全部颜色");

  function resolveImageSrc(tile) {
    const raw = (tile.image || "").trim();
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    return "images/" + raw.replace(/^\.?\/?images\//, "");
  }

  function matches(tile) {
    const s = els.size.value;
    const ty = els.type.value;
    const c = els.color.value;
    if (s && tile.size !== s) return false;
    if (ty && tile.type !== ty) return false;
    if (c && tile.color !== c) return false;
    return true;
  }

  function render() {
    const list = tiles.filter(matches);
    els.count.textContent = list.length + " 款";

    els.grid.innerHTML = "";
    if (list.length === 0) {
      const div = document.createElement("div");
      div.className = "empty";
      div.innerHTML =
        "<strong>没有符合条件的款式</strong><span>试试清空筛选或换其他组合</span>";
      els.grid.appendChild(div);
      return;
    }

    list.forEach((tile) => {
      const card = document.createElement("article");
      card.className = "card";

      const visual = document.createElement("div");
      visual.className = "card-visual";
      const src = resolveImageSrc(tile);
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        img.alt = tile.title || "瓷砖";
        img.loading = "lazy";
        img.decode = "async";
        img.onerror = function () {
          this.remove();
          showPlaceholder(visual);
        };
        visual.appendChild(img);
      } else {
        showPlaceholder(visual);
      }

      const body = document.createElement("div");
      body.className = "card-body";
      const h2 = document.createElement("h2");
      h2.className = "card-title";
      h2.textContent = tile.title || "未命名";
      const tags = document.createElement("div");
      tags.className = "tags";
      [tile.size, tile.type, tile.color].forEach((text) => {
        if (!text) return;
        const span = document.createElement("span");
        span.className = "tag";
        span.textContent = text;
        tags.appendChild(span);
      });
      body.appendChild(h2);
      body.appendChild(tags);

      card.appendChild(visual);
      card.appendChild(body);
      els.grid.appendChild(card);
    });
  }

  function showPlaceholder(container) {
    const p = document.createElement("div");
    p.className = "placeholder";
    p.textContent = "请把图片放到 images 文件夹并在数据里填写文件名";
    container.appendChild(p);
  }

  [els.size, els.type, els.color].forEach((el) => el.addEventListener("change", render));
  els.reset.addEventListener("click", function () {
    els.size.value = "";
    els.type.value = "";
    els.color.value = "";
    render();
  });

  render();
})();

window.TILE_CATALOG = {
  shopName: "瓷砖选样",
  tiles: [
    {
      id: "xxx",
      title: "库吉海滩款",
      image: "coogee_beach.jpg",
      size: "300×600",
      type: "仿古砖",
      color: "米色",
    },
  ],
};