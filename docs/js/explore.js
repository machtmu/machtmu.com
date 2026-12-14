(() => {
  "use strict";
  if (window.__machExploreLoaded) return;
  window.__machExploreLoaded = true;
  let viewer;
  let opener;
  let activePlot;
  let zoom = 1;
  const colorPreference = matchMedia("(prefers-color-scheme: dark)");

  function updateViewerSource() {
    if (!viewer || !activePlot?.isConnected) return;
    const full = activePlot.closest("a")?.href || activePlot.src;
    const img = viewer.querySelector("img");
    if (img.src !== full) img.src = full;
    viewer.querySelector("[data-plot-original]").href = full;
    viewer.dataset.plotTheme = activePlot.dataset.plotTheme || "light";
  }

  function updateThemedPlots() {
    const scheme = document.body.getAttribute("data-md-color-scheme");
    const dark = scheme === "slate" || (scheme !== "default" && colorPreference.matches);
    document.querySelectorAll("img[data-plot-light-src][data-plot-dark-src]").forEach(img => {
      const source = new URL(dark ? img.dataset.plotDarkSrc : img.dataset.plotLightSrc, document.baseURI).href;
      // Home telemetry waits until approached; remember the current system
      // theme without pulling this below-the-fold image into first paint.
      if (img.dataset.homeDeferredSrc && img.dataset.homeLoaded !== "true") {
        img.dataset.homeDeferredSrc = source;
      } else if (img.src !== source) img.src = source;
      img.dataset.plotTheme = dark ? "dark" : "light";
      const link = img.closest("a");
      if (link) link.href = source;
    });
    if (viewer?.open) updateViewerSource();
  }

  function createViewer() {
    if (viewer) return;
    viewer = document.createElement("dialog");
    viewer.className = "plot-viewer";
    viewer.setAttribute("aria-labelledby", "plot-viewer-title");
    viewer.innerHTML = `<header class="plot-viewer__header">
      <h2 id="plot-viewer-title">Telemetry plot</h2>
      <button class="mach-control" type="button" data-plot-close autofocus>Close</button>
    </header><div class="plot-viewer__toolbar">
      <button class="mach-control" type="button" data-plot-fit>Fit</button>
      <button class="mach-control" type="button" data-plot-minus aria-label="Zoom out">−</button>
      <output data-plot-zoom aria-live="polite">1×</output>
      <button class="mach-control" type="button" data-plot-plus aria-label="Zoom in">+</button>
      <a class="mach-control" data-plot-original target="_blank" rel="noopener">Open original</a>
    </div><div class="plot-viewer__stage" tabindex="0" aria-label="Plot; scroll to pan when zoomed"><img alt=""></div>
    <p class="plot-viewer__hint">Zoom in, then scroll or swipe to explore the plot.</p>`;
    document.body.append(viewer);
    const stage = viewer.querySelector(".plot-viewer__stage");
    const img = stage.querySelector("img");
    function resize() {
      if (!viewer.open || !img.naturalWidth) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      const fitted = Math.min(img.naturalWidth, stage.clientWidth - 24, (stage.clientHeight - 24) * ratio);
      img.style.width = `${Math.max(1, fitted * zoom)}px`;
      viewer.querySelector("[data-plot-zoom]").textContent = `${zoom}×`;
      viewer.querySelector("[data-plot-minus]").disabled = zoom <= 1;
      viewer.querySelector("[data-plot-plus]").disabled = zoom >= 6;
    }
    function setZoom(value) {
      zoom = Math.max(1, Math.min(6, value));
      resize();
      if (zoom === 1) stage.scrollTo(0, 0);
    }
    viewer.querySelector("[data-plot-close]").addEventListener("click", () => viewer.close());
    viewer.querySelector("[data-plot-fit]").addEventListener("click", () => setZoom(1));
    viewer.querySelector("[data-plot-minus]").addEventListener("click", () => setZoom(zoom - 1));
    viewer.querySelector("[data-plot-plus]").addEventListener("click", () => setZoom(zoom + 1));
    viewer.addEventListener("close", () => {
      document.body.classList.remove("plot-viewer-open");
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      activePlot = null;
    });
    viewer.addEventListener("click", e => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("keydown", e => {
      if (e.key === "+" || e.key === "=") { e.preventDefault(); setZoom(zoom + 1); }
      if (e.key === "-") { e.preventDefault(); setZoom(zoom - 1); }
    });
    img.addEventListener("load", resize);
    new ResizeObserver(resize).observe(stage);
  }

  function openPlot(image, button) {
    createViewer();
    opener = button;
    activePlot = image;
    zoom = 1;
    const img = viewer.querySelector("img");
    img.alt = image.alt;
    img.style.width = "";
    viewer.querySelector("[data-plot-zoom]").textContent = "1×";
    updateViewerSource();
    viewer.showModal();
    document.body.classList.add("plot-viewer-open");
    viewer.querySelector(".plot-viewer__stage").scrollTo(0, 0);
  }

  function enhancePlots() {
    const names = /(?:burn-telemetry|double-hotfire|propellant-loading|hotfire3-perf|coldflow-test\d+)(?:-dark)?\.png$/i;
    document.querySelectorAll(".md-content img").forEach(img => {
      if (!img.getAttribute("src")) return;
      if (!names.test(new URL(img.src).pathname) || img.dataset.plotEnhanced) return;
      img.dataset.plotEnhanced = "true";
      img.classList.add("mach-plot");
      const link = img.closest("a");
      let trigger = link;
      if (img.dataset.plotControls !== "none") {
        const actions = document.createElement("div");
        actions.className = "plot-actions";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mach-control";
        button.textContent = "Expand plot";
        button.setAttribute("aria-label", `Expand plot: ${img.alt}`);
        button.setAttribute("aria-haspopup", "dialog");
        button.addEventListener("click", () => openPlot(img, button));
        actions.append(button);
        (link || img).after(actions);
        trigger = button;
      }
      if (link) link.addEventListener("click", e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); openPlot(img, trigger);
      });
    });
  }

  function enhanceTimeline() {
    const list = document.querySelector("ol.gare-timeline");
    const toolbar = document.querySelector(".timeline-controls");
    if (!list || !toolbar || list.dataset.filtered) return;
    list.dataset.filtered = "true";
    const headings = [...list.querySelectorAll(".gare-timeline__year")];
    const events = [...list.querySelectorAll(".gare-timeline__event")];
    const projects = ["Seraphina", "SPRINT", "GAR-E / Spender", "Chimera", "SABRE", "Borealis"];
    let section;
    for (const item of list.children) {
      if (item.classList.contains("gare-timeline__year")) {
        section = item;
        item.dataset.year = item.id.slice("year-".length);
      } else {
        item.dataset.year = section.dataset.year;
        const tag = item.querySelector(".gare-tag");
        item.dataset.type = [...(tag?.classList || [])].find(c => c.startsWith("gare-tag--"))?.replace("gare-tag--", "") || "organization";
      }
    }
    const year = toolbar.querySelector('[data-filter="year"]');
    const project = toolbar.querySelector('[data-filter="project"]');
    const type = toolbar.querySelector('[data-filter="type"]');
    const controls = [year, project, type];
    // Zensical expands fragment hrefs into absolute URLs on instant navigation.
    const jumps = [...toolbar.querySelectorAll(".timeline-years a")];
    headings.forEach(h => year.add(new Option(h.dataset.year)));
    projects.forEach(p => project.add(new Option(p)));
    function filter() {
      const url = new URL(location.href);
      const visibleYears = new Set();
      events.forEach(e => {
        e.hidden = Boolean((year.value && e.dataset.year !== year.value) ||
          (project.value && !e.dataset.projects?.split("|").includes(project.value)) ||
          (type.value && e.dataset.type !== type.value));
        if (!e.hidden) visibleYears.add(e.dataset.year);
      });
      headings.forEach(h => { h.hidden = !visibleYears.has(h.dataset.year); });
      jumps.forEach(link => {
        link.hidden = !visibleYears.has(link.hash.slice("#year-".length));
        link.search = url.search;
      });
      const count = events.filter(e => !e.hidden).length;
      list.hidden = count === 0;
      toolbar.querySelector(".timeline-filter-status").textContent = count ? `${count} of ${events.length} events` : "No events match these filters.";
    }
    function save() {
      const url = new URL(location.href);
      for (const control of controls) {
        if (control.value) url.searchParams.set(control.dataset.filter, control.value);
        else url.searchParams.delete(control.dataset.filter);
      }
      if (url.hash.startsWith("#year-")) url.hash = "";
      history.replaceState(history.state, "", url);
      filter();
    }
    function restore() {
      const params = new URLSearchParams(location.search);
      for (const control of controls) {
        control.value = params.get(control.dataset.filter) || "";
        if (control.selectedIndex < 0) control.selectedIndex = 0;
      }
      filter();
    }
    toolbar.addEventListener("change", save);
    toolbar.querySelector("[data-filter-clear]").addEventListener("click", () => {
      year.value = ""; project.value = ""; type.value = ""; save();
    });
    toolbar.addEventListener("timeline-restore", restore);
    restore();
  }

  window.addEventListener("popstate", () => {
    document.querySelector(".timeline-controls")?.dispatchEvent(new Event("timeline-restore"));
  });

  function prepare() {
    if (viewer?.open) viewer.close();
    updateThemedPlots();
    enhancePlots(); enhanceTimeline();
  }
  new MutationObserver(updateThemedPlots).observe(document.body, {
    attributes: true, attributeFilter: ["data-md-color-scheme"],
  });
  colorPreference.addEventListener("change", updateThemedPlots);
  if (window.document$?.subscribe) window.document$.subscribe(prepare);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", prepare, { once: true });
  else prepare();
})();
