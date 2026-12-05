/* Hi Tech Sofa: gallery page (masonry, filters, lightbox). Requires script.js */
(function () {
  const CATEGORY_ORDER = ["Sofa", "Making Sofa", "Beds", "Dining Table", "Bedroom Chair"];
  const BATCH = 24;

  const grid = document.getElementById("galleryGrid");
  const filtersEl = document.getElementById("categoryFilters");
  const statusEl = document.getElementById("galleryStatus");
  const loadMoreBtn = document.getElementById("loadMore");
  if (!grid) return;

  let allItems = [];
  let filtered = [];
  let shown = 0;
  let active = "All";
  let columns = [];

  /* ---------- Masonry columns (stable order, no reflow jumps) ---------- */
  function columnCount() {
    const w = window.innerWidth;
    if (w <= 960) return 2;
    if (w <= 1100) return 3;
    return 4;
  }

  function buildColumns() {
    grid.innerHTML = "";
    columns = Array.from({ length: columnCount() }, () => {
      const col = document.createElement("div");
      col.className = "masonry-col";
      grid.appendChild(col);
      return col;
    });
  }

  function shortestColumn() {
    return columns.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
  }

  function showSkeletons() {
    buildColumns();
    const heights = [260, 340, 220, 300, 280, 240, 360, 260];
    heights.forEach((h, i) => {
      const s = document.createElement("div");
      s.className = "skeleton";
      s.style.height = `${h}px`;
      columns[i % columns.length].appendChild(s);
    });
  }

  function createItem(item, index, delayIndex) {
    const fig = document.createElement("figure");
    fig.className = "masonry-item";
    fig.tabIndex = 0;
    fig.setAttribute("role", "button");
    fig.setAttribute("aria-label", `View ${categoryLabel(item.category)} image full size`);
    fig.style.setProperty("--d", `${(delayIndex % BATCH) * 0.035}s`);

    const img = new Image();
    img.alt = `${categoryLabel(item.category)} by Hi Tech Sofa`;
    img.loading = "lazy";
    img.decoding = "async";
    img.draggable = false;
    img.addEventListener("load", () => fig.classList.add("loaded"));
    img.addEventListener("error", () => fig.remove());
    img.src = item.image_url;

    const cap = document.createElement("figcaption");
    cap.className = "item-caption";
    cap.innerHTML = `<span></span><span class="zoom" aria-hidden="true">&#x2922;</span>`;
    cap.firstChild.textContent = categoryLabel(item.category);

    fig.append(img, cap);
    const open = () => openLightbox(index);
    fig.addEventListener("click", open);
    fig.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });
    return fig;
  }

  function renderMore() {
    const next = filtered.slice(shown, shown + BATCH);
    next.forEach((item, i) => {
      const fig = createItem(item, shown + i, i);
      // Round-robin keeps rendering cheap; shortest column keeps it balanced once images load
      const col = shown + i < columns.length ? columns[(shown + i) % columns.length] : shortestColumn();
      col.appendChild(fig);
    });
    shown += next.length;
    loadMoreBtn.hidden = shown >= filtered.length;
    updateStatus();
  }

  function render() {
    buildColumns();
    shown = 0;
    renderMore();
  }

  function updateStatus() {
    const label = active === "All" ? "designs" : categoryLabel(active).toLowerCase();
    statusEl.classList.remove("error");
    statusEl.textContent = `Showing ${shown} of ${filtered.length} ${label}`;
  }

  /* ---------- Filters ---------- */
  function renderFilters() {
    const counts = allItems.reduce((acc, it) => {
      acc[it.category] = (acc[it.category] || 0) + 1;
      return acc;
    }, {});
    const cats = Object.keys(counts).sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a), ib = CATEGORY_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });

    filtersEl.innerHTML = "";
    [["All", allItems.length], ...cats.map((c) => [c, counts[c]])].forEach(([cat, n]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.dataset.category = cat;
      btn.setAttribute("role", "tab");
      btn.innerHTML = `<span></span><span class="count">${n}</span>`;
      btn.firstChild.textContent = cat === "All" ? "All" : categoryLabel(cat);
      btn.addEventListener("click", () => setFilter(cat, true));
      filtersEl.appendChild(btn);
    });

    if (active !== "All" && !counts[active]) active = "All";
    markActive();
  }

  function markActive() {
    filtersEl.querySelectorAll(".filter-btn").forEach((b) => {
      const on = b.dataset.category === active;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
      if (on) b.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }

  function setFilter(cat, updateUrl) {
    active = cat;
    filtered = cat === "All" ? allItems : allItems.filter((it) => it.category === cat);
    markActive();
    render();
    if (updateUrl) {
      const url = new URL(location.href);
      if (cat === "All") url.searchParams.delete("category");
      else url.searchParams.set("category", cat);
      history.replaceState(null, "", url);
      const bar = document.querySelector(".filter-bar");
      if (bar && bar.getBoundingClientRect().top < 0) {
        window.scrollTo({ top: bar.offsetTop - 1, behavior: "smooth" });
      }
    }
  }

  /* ---------- Data ---------- */
  async function load() {
    showSkeletons();
    const sb = getSupabase();
    if (!sb) {
      statusEl.textContent = "Could not load the gallery. Please refresh the page.";
      statusEl.classList.add("error");
      return;
    }
    const { data, error } = await sb.from(GALLERY_TABLE).select("id,category,image_url").order("id", { ascending: false });
    if (error || !data) {
      console.error(error);
      grid.innerHTML = "";
      statusEl.textContent = "Could not load the gallery right now. Please try again shortly.";
      statusEl.classList.add("error");
      return;
    }

    allItems = data.filter((r) => r.image_url);
    const fromUrl = new URLSearchParams(location.search).get("category");
    active = fromUrl || "All";
    renderFilters();
    setFilter(active, false);
  }

  loadMoreBtn.addEventListener("click", renderMore);

  // Infinite scroll: auto-load when the button scrolls into view
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !loadMoreBtn.hidden) renderMore();
    }, { rootMargin: "600px 0px" }).observe(loadMoreBtn);
  }

  let resizeTimer;
  let lastCols = columnCount();
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (columnCount() === lastCols || !filtered.length) return;
      lastCols = columnCount();
      const count = shown;
      buildColumns();
      shown = 0;
      while (shown < count) renderMore();
    }, 200);
  });

  /* ---------- Lightbox ---------- */
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImage");
  const lbCaption = document.getElementById("lbCaption");
  const lbCounter = document.getElementById("lbCounter");
  const lbEnquire = document.getElementById("lbEnquire");
  let lbIndex = 0;
  let lastFocus = null;

  function showInLightbox(i) {
    lbIndex = (i + filtered.length) % filtered.length;
    const item = filtered[lbIndex];
    lbImg.classList.add("is-switching");
    const pre = new Image();
    pre.onload = pre.onerror = () => {
      lbImg.src = item.image_url;
      lbImg.alt = `${categoryLabel(item.category)} by Hi Tech Sofa`;
      lbImg.classList.remove("is-switching");
    };
    pre.src = item.image_url;
    lbCaption.textContent = categoryLabel(item.category);
    lbCounter.textContent = `${lbIndex + 1} / ${filtered.length}`;
    const text = `Hi, I'm interested in this design from your website: ${item.image_url}`;
    lbEnquire.href = `https://wa.me/919374890120?text=${encodeURIComponent(text)}`;
    // Preload neighbours
    [1, -1].forEach((d) => {
      const n = filtered[(lbIndex + d + filtered.length) % filtered.length];
      if (n) new Image().src = n.image_url;
    });
  }

  function openLightbox(i) {
    lastFocus = document.activeElement;
    showInLightbox(i);
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    document.getElementById("lbClose").focus();
  }

  function closeLightbox() {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }

  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  document.getElementById("lbPrev").addEventListener("click", () => showInLightbox(lbIndex - 1));
  document.getElementById("lbNext").addEventListener("click", () => showInLightbox(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });

  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") showInLightbox(lbIndex + 1);
    if (e.key === "ArrowLeft") showInLightbox(lbIndex - 1);
  });

  // Swipe on touch devices
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showInLightbox(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  load();
})();
