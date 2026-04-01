(function () {
  const JSZIP_SRC = "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";

  /** @type {{ file: File, id: string, title: string, size: string, type: string, color: string }[]} */
  let items = [];
  let objectUrls = [];

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const shopNameEl = document.getElementById("shop-name");
  const listEl = document.getElementById("item-list");
  const exportBtn = document.getElementById("export-zip");
  const clearBtn = document.getElementById("clear-all");
  const statusEl = document.getElementById("status");

  const DEFAULTS = {
    size: "300×600",
    type: "仿古砖",
    color: "米色",
  };

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error("无法加载 " + src));
      };
      document.head.appendChild(s);
    });
  }

  function revokeAllUrls() {
    objectUrls.forEach(function (u) {
      URL.revokeObjectURL(u);
    });
    objectUrls = [];
  }

  function baseTitle(name) {
    return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "未命名";
  }

  function safeId(name, index) {
    const base = name.replace(/\.[^.]+$/, "").replace(/[^\w\u4e00-\u9fff-]/g, "-");
    return "tile-" + base + "-" + index;
  }

  function isImageFile(f) {
    return f.type.indexOf("image/") === 0 || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name);
  }

  function addFiles(fileList) {
    const files = Array.prototype.slice.call(fileList).filter(isImageFile);
    if (files.length === 0) {
      setStatus("请选择图片文件（jpg / png / webp 等）。");
      return;
    }
    const start = items.length;
    files.forEach(function (file, i) {
      const idx = start + i;
      const url = URL.createObjectURL(file);
      objectUrls.push(url);
      items.push({
        file: file,
        id: safeId(file.name, idx),
        title: baseTitle(file.name),
        size: DEFAULTS.size,
        type: DEFAULTS.type,
        color: DEFAULTS.color,
      });
    });
    renderList();
    setStatus("已添加 " + files.length + " 张，共 " + items.length + " 张。");
  }

  function setStatus(msg) {
    statusEl.textContent = msg || "";
  }

  function renderList() {
    listEl.innerHTML = "";
    exportBtn.disabled = items.length === 0;
    clearBtn.disabled = items.length === 0;

    if (items.length === 0) {
      const p = document.createElement("p");
      p.className = "empty-state";
      p.textContent = "把图片拖到这里，或点击上方区域选择文件";
      listEl.appendChild(p);
      return;
    }

    items.forEach(function (item, index) {
      const url = objectUrls[index];
      const row = document.createElement("div");
      row.className = "card-row";
      row.innerHTML =
        '<img class="thumb" alt="" />' +
        '<div class="fields">' +
        '<div><label>显示名称</label><input type="text" data-k="title" /></div>' +
        '<div class="filename"></div>' +
        '<div class="row2">' +
        '<div><label>尺寸</label><input type="text" data-k="size" list="sizes-list" /></div>' +
        '<div><label>类型</label><input type="text" data-k="type" list="types-list" /></div>' +
        '</div>' +
        '<div><label>颜色</label><input type="text" data-k="color" list="colors-list" /></div>' +
        '<div class="row-actions"><button type="button" class="ghost" data-remove>移除</button></div>' +
        "</div>";

      row.querySelector(".thumb").src = url;
      row.querySelector(".filename").textContent = "文件：" + item.file.name;

      ["title", "size", "type", "color"].forEach(function (k) {
        const input = row.querySelector('[data-k="' + k + '"]');
        input.value = item[k];
        input.addEventListener("input", function () {
          items[index][k] = input.value;
        });
      });

      row.querySelector("[data-remove]").addEventListener("click", function () {
        URL.revokeObjectURL(objectUrls[index]);
        objectUrls.splice(index, 1);
        items.splice(index, 1);
        renderList();
        setStatus("已移除，剩余 " + items.length + " 张。");
      });

      listEl.appendChild(row);
    });
  }

  function buildTilesJs() {
    const shopName = (shopNameEl.value || "").trim() || "瓷砖选样";
    const catalog = {
      shopName: shopName,
      tiles: items.map(function (item) {
        return {
          id: item.id,
          title: item.title || baseTitle(item.file.name),
          image: item.file.name,
          size: item.size || "",
          type: item.type || "",
          color: item.color || "",
        };
      }),
    };
    return "window.TILE_CATALOG = " + JSON.stringify(catalog, null, 2) + ";\n";
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 2000);
  }

  async function exportZip() {
    if (items.length === 0) return;
    setStatus("正在打包…");
    exportBtn.disabled = true;
    try {
      if (typeof JSZip === "undefined") {
        await loadScript(JSZIP_SRC);
      }
      const zip = new JSZip();
      zip.file("data/tiles.js", buildTilesJs());
      const folder = zip.folder("images");
      for (let i = 0; i < items.length; i++) {
        folder.file(items[i].file.name, items[i].file);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, "tile-shop-gallery.zip");
      setStatus("已下载 tile-shop-gallery.zip：解压到「瓷砖网站」文件夹并覆盖即可。");
    } catch (e) {
      console.error(e);
      setStatus("打包失败：" + (e.message || String(e)) + "。可改用「仅下载 tiles.js」。");
    }
    exportBtn.disabled = false;
  }

  function exportTilesJsOnly() {
    const blob = new Blob([buildTilesJs()], { type: "text/javascript;charset=utf-8" });
    downloadBlob(blob, "tiles.js");
    setStatus("已下载 tiles.js，请覆盖 data 文件夹里的同名文件；图片仍需自己放进 images。");
  }

  dropzone.addEventListener("click", function () {
    fileInput.click();
  });

  dropzone.addEventListener("dragover", function (e) {
    e.preventDefault();
    dropzone.classList.add("drag");
  });

  dropzone.addEventListener("dragleave", function () {
    dropzone.classList.remove("drag");
  });

  dropzone.addEventListener("drop", function (e) {
    e.preventDefault();
    dropzone.classList.remove("drag");
    addFiles(e.dataTransfer.files);
  });

  fileInput.addEventListener("change", function () {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  exportBtn.addEventListener("click", exportZip);
  document.getElementById("export-js").addEventListener("click", exportTilesJsOnly);

  clearBtn.addEventListener("click", function () {
    if (items.length === 0) return;
    if (!confirm("清空列表？")) return;
    revokeAllUrls();
    objectUrls = [];
    items = [];
    renderList();
    setStatus("已清空。");
  });

  renderList();
})();
