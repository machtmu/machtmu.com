(function () {
  "use strict";
  if (window.__machSiteLoaded) return;
  window.__machSiteLoaded = true;

  let searchIndexPromise;
  let searchRevision = 0;
  let lastFocusedElement;
  let formerMemberDialog;
  let formerMemberOpener;
  let formerPhotoFrame;

  function sizeFormerPhoto(portrait) {
    // A framed image may be wider than its clipped square. Advertise actual
    // rendered image pixels in both grid/viewer, including after resizing.
    const photo = portrait.querySelector("img");
    if (photo?.srcset) photo.sizes = `${Math.ceil(photo.getBoundingClientRect().width)}px`;
  }

  function sizeFormerPhotos() {
    cancelAnimationFrame(formerPhotoFrame);
    formerPhotoFrame = requestAnimationFrame(() => {
      document.querySelectorAll(".former-member-portrait").forEach(sizeFormerPhoto);
    });
  }
  window.addEventListener("resize", sizeFormerPhotos);

  function prepareFormerMembers() {
    // A single delegated listener/dialog survives Zensical instant navigation.
    // Never retain a removed page's profile or return focus to a detached tile.
    if (formerMemberOpener && !formerMemberOpener.isConnected) {
      if (formerMemberDialog?.open) formerMemberDialog.close();
      formerMemberDialog?.replaceChildren();
      formerMemberOpener = undefined;
    }
    document.querySelectorAll(".former-member-card").forEach((card) => {
      if (card.querySelector(".former-member-open")) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "former-member-open";
      button.setAttribute("aria-haspopup", "dialog");
      const summary = card.querySelector(".former-member-summary");
      const fullSummary = summary?.dataset.fullSummary;
      if (fullSummary) summary.textContent = fullSummary;
      button.setAttribute("aria-label", `View ${card.querySelector("strong").textContent}'s profile details${fullSummary ? ': ' + fullSummary : ''}`);
      card.querySelector(".former-member-portrait").append(button);
    });
    sizeFormerPhotos();
  }

  function openFormerMember(button) {
    if (!formerMemberDialog) {
      formerMemberDialog = document.createElement("dialog");
      formerMemberDialog.className = "former-member-dialog md-typeset";
      formerMemberDialog.setAttribute("aria-labelledby", "former-member-dialog-name");
      document.body.append(formerMemberDialog);
      formerMemberDialog.addEventListener("close", () => {
        document.body.classList.remove("former-member-dialog-open");
        if (formerMemberOpener?.isConnected) formerMemberOpener.focus({ preventScroll: true });
      });
      formerMemberDialog.addEventListener("click", (event) => {
        const bounds = formerMemberDialog.getBoundingClientRect();
        if (event.target === formerMemberDialog &&
            (event.clientX < bounds.left || event.clientX > bounds.right ||
             event.clientY < bounds.top || event.clientY > bounds.bottom)) formerMemberDialog.close();
      });
    }
    formerMemberOpener = button;
    const portrait = button.closest(".former-member-portrait").cloneNode(true);
    portrait.classList.add("former-member-portrait--detail");
    portrait.querySelector(".former-member-open").remove();
    portrait.querySelector("strong").id = "former-member-dialog-name";
    const image = portrait.querySelector("img");
    if (image) image.loading = "eager";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "former-member-close";
    close.setAttribute("aria-label", "Close profile details");
    close.textContent = "×";
    close.addEventListener("click", () => formerMemberDialog.close());
    portrait.prepend(close);
    const viewer = document.createElement("div");
    viewer.className = "former-member-viewer";
    viewer.append(portrait);
    const links = button.closest(".former-member-card").querySelector(".former-member-links")?.cloneNode(true);
    if (links) viewer.append(links);
    formerMemberDialog.replaceChildren(viewer);
    formerMemberDialog.showModal();
    // Responsive delivery must describe the expanded photo, not its source
    // thumbnail. The browser still chooses only existing native variants.
    sizeFormerPhoto(portrait);
    document.body.classList.add("former-member-dialog-open");
    close.focus();
  }

  const getDialog = () => document.querySelector("[data-mach-search-input]")?.closest("[role='dialog']");
  let searchDestination;

  function focusSearchDestination() {
    if (!searchDestination) return;
    const fragment = searchDestination.hash.slice(1);
    searchDestination = undefined;
    const heading = fragment && document.getElementById(decodeURIComponent(fragment));
    const target = heading || document.getElementById("__skip");
    if (!target) return;
    if (!target.hasAttribute("tabindex") && target.tabIndex < 0) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  // The theme slides the closed mobile navigation offscreen without removing
  // it from the Tab order. Desktop reading sidebars must remain keyboard usable.
  const desktopNavigation = matchMedia("(min-width: 37.5em)");
  function syncDrawer() {
    const drawer = document.getElementById("__drawer");
    const toggle = document.querySelector("[data-mach-drawer-toggle]");
    const nav = document.querySelector(".md-nav--primary");
    if (!drawer || !toggle || !nav) return;
    const mobile = !desktopNavigation.matches;
    toggle.setAttribute("aria-expanded", String(mobile && drawer.checked));
    nav.inert = mobile && !drawer.checked;
  }
  desktopNavigation.addEventListener("change", syncDrawer);

  // The theme wraps tables after rendering. Only overflowing tables without
  // their own links need an additional keyboard stop.
  const tableObserver = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const wrapper = target.closest(".md-typeset__scrollwrap");
      if (!wrapper) continue;
      if (wrapper.scrollWidth > wrapper.clientWidth) {
        wrapper.tabIndex = 0;
      } else {
        wrapper.removeAttribute("tabindex");
      }
    }
  });

  function prepareTables() {
    tableObserver.disconnect();
    document.querySelectorAll(".md-content .md-typeset__scrollwrap").forEach(wrapper => {
      const table = wrapper.querySelector("table");
      if (!table || table.querySelector("a[href], button, input, select")) return;
      const heading = wrapper.previousElementSibling;
      if (heading?.matches("h2[id], h3[id]")) {
        wrapper.setAttribute("role", "region");
        wrapper.setAttribute("aria-labelledby", heading.id);
      }
      tableObserver.observe(wrapper);
      tableObserver.observe(table);
    });
  }

  function prepareLogos() {
    const scheme = document.body.dataset.mdColorScheme;
    const dark = scheme ? scheme === "slate" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.querySelectorAll(".md-logo .mach-logo").forEach((logo) => {
      const source = logo.querySelector(".mach-logo__picture source");
      const overlay = logo.closest(".md-header")?.dataset.homeHero === "overlay";
      // One native image surface: source selection cannot paint two sibling
      // logos during instant navigation or a system-theme transition.
      const media = dark || overlay ? "all" : "not all";
      if (source && source.media !== media) source.media = media;
      const hdr = logo.querySelector(".mach-logo__hdr");
      const image = logo.querySelector(".mach-logo__image");
      // Do not brighten an old black frame while a new white source is loading.
      if (hdr) hdr.hidden = !dark || overlay || !image?.complete || !image.currentSrc.endsWith("/logo-header-dark.png");
    });
  }

  const logoObserver = new MutationObserver(prepareLogos);
  logoObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-md-color-scheme"],
  });
  const logoHeader = document.querySelector(".md-header");
  if (logoHeader) logoObserver.observe(logoHeader, { attributes: true, attributeFilter: ["data-home-hero"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", prepareLogos);
  document.addEventListener("load", (event) => {
    if (event.target.matches?.(".mach-logo__image")) prepareLogos();
  }, true);

  function preparePage() {
    prepareLogos();
    prepareFormerMembers();
    // The theme keeps the header during instant navigation. Derive visibility
    // from the current page rather than the page that first created it.
    const headerLogo = document.querySelector('.md-header [data-md-component="logo"]');
    if (headerLogo) {
      const home = Boolean(document.querySelector(".home-hero"));
      headerLogo.dataset.machHome = String(home);
      if (home) headerLogo.setAttribute("aria-current", "page");
      else headerLogo.removeAttribute("aria-current");
    }

    document.querySelectorAll(".md-logo[title], .md-logo [title], .home-hero__logo[title]").forEach((logo) => {
      logo.removeAttribute("title");
    });

    document.querySelectorAll(".md-overlay[aria-label]").forEach((overlay) => {
      overlay.removeAttribute("aria-label");
    });

    syncDrawer();
    requestAnimationFrame(prepareTables);
    // Instant navigation replaces the page but keeps the search header.
    closeSearch(false);
    focusSearchDestination();
  }

  function stripMarkup(value) {
    const element = document.createElement("div");
    element.innerHTML = value || "";
    return (element.textContent || "").replace(/\s+/g, " ").trim();
  }

  function loadSearchIndex() {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch("/search.json", { credentials: "same-origin" })
        .then((response) => {
          if (!response.ok) throw new Error("Search index unavailable");
          return response.json();
        })
        .then((data) => {
          const items = Array.isArray(data) ? data : (data.items || data.docs || []);
          return items.map((item) => ({
            ...item,
            title: stripMarkup(item.title),
            text: stripMarkup(item.text || item.content),
          }));
        })
        .catch((error) => {
          searchIndexPromise = undefined;
          throw error;
        });
    }
    return searchIndexPromise;
  }

  function setStatus(message) {
    const status = document.querySelector("[data-mach-search-status]");
    if (status) status.textContent = message;
  }

  function renderResults(items, query) {
    const results = document.querySelector("[data-mach-search-results]");
    if (!results) return;
    results.replaceChildren();

    if (!query) {
      setStatus("Type to search");
      return;
    }

    if (!items.length) {
      setStatus("No results");
      return;
    }

    setStatus(`${items.length} ${items.length === 1 ? "result" : "results"}`);
    items.forEach((item) => {
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      const title = document.createElement("span");
      const excerpt = document.createElement("span");
      const location = String(item.location || item.url || "").replace(/^\/+/, "");
      const text = stripMarkup(item.text || item.content || "");

      link.href = `/${location}`;
      title.className = "mach-search-results__title";
      title.textContent = stripMarkup(item.title) || location || "MACH";
      excerpt.className = "mach-search-results__text";
      excerpt.textContent = text.length > 180 ? `${text.slice(0, 177)}…` : text;
      link.append(title);
      if (excerpt.textContent) link.append(excerpt);
      listItem.append(link);
      results.append(listItem);
    });
  }

  function runSearch(value) {
    const revision = ++searchRevision;
    const query = value.trim().toLocaleLowerCase();
    if (!query) {
      renderResults([], "");
      return;
    }

    setStatus("Searching…");
    loadSearchIndex()
      .then((items) => {
        if (revision !== searchRevision || getDialog()?.hidden) return;
        const terms = query.split(/\s+/).filter(Boolean);
        const ranked = items
          .map((item) => {
            const title = item.title.toLocaleLowerCase();
            const text = item.text.toLocaleLowerCase();
            const location = String(item.location || item.url || "").toLocaleLowerCase();
            const matches = terms.every((term) => title.includes(term) || text.includes(term) || location.includes(term));
            if (!matches) return null;
            let score = 0;
            terms.forEach((term) => {
              if (title === term) score += 12;
              else if (title.includes(term)) score += 8;
              if (location.includes(term)) score += 3;
              if (text.includes(term)) score += 1;
            });
            return { item, score };
          })
          .filter(Boolean)
          .sort((a, b) => b.score - a.score)
          .slice(0, 12)
          .map((entry) => entry.item);
        renderResults(ranked, query);
      })
      .catch(() => {
        if (revision === searchRevision && !getDialog()?.hidden) setStatus("Search is unavailable. Try searching again.");
      });
  }

  function openSearch() {
    const dialog = getDialog();
    if (!dialog || !dialog.hidden) return;
    lastFocusedElement = document.activeElement;
    dialog.hidden = false;
    document.body.classList.add("mach-search-open");
    const input = dialog.querySelector("[data-mach-search-input]");
    input?.focus();
    runSearch(input?.value || "");
  }

  function closeSearch(restoreFocus = true) {
    const dialog = getDialog();
    if (!dialog || dialog.hidden) return;
    searchRevision++;
    dialog.hidden = true;
    document.body.classList.remove("mach-search-open");
    if (restoreFocus && lastFocusedElement?.isConnected) lastFocusedElement.focus();
    lastFocusedElement = undefined;
  }

  // Run before the theme pushes the new URL. A result on this very page
  // only changes the fragment, so it won't trigger a page initialization.
  document.addEventListener("click", (event) => {
    const result = event.target.closest("[data-mach-search-results] a");
    if (!result || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    searchDestination = result;
    closeSearch(false);
    if (result.pathname === location.pathname) focusSearchDestination();
  }, true);

  document.addEventListener("click", (event) => {
    const formerMemberButton = event.target.closest(".former-member-open");
    if (formerMemberButton) {
      openFormerMember(formerMemberButton);
      return;
    }
    const drawerToggle = event.target.closest("[data-mach-drawer-toggle]");
    if (drawerToggle) {
      const drawer = document.getElementById("__drawer");
      if (drawer) {
        drawer.checked = !drawer.checked;
        drawer.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }

    if (event.target.closest("[data-mach-search-close]")) closeSearch();
  });

  document.addEventListener("change", (event) => {
    if (event.target.id !== "__drawer") return;
    syncDrawer();
    if (event.target.checked && !desktopNavigation.matches) {
      const nav = document.querySelector(".md-nav--primary");
      const first = nav?.querySelector('.md-nav[aria-expanded="true"] a.md-nav__link') ||
        nav?.querySelector("a.md-nav__link");
      first?.focus({ preventScroll: true });
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.matches("[data-mach-search-input]")) runSearch(event.target.value);
  });

  document.addEventListener("keydown", (event) => {
    const isEditable = event.target.matches("input, textarea, select, [contenteditable='true']");
    if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    } else if (event.key === "/" && !isEditable) {
      event.preventDefault();
      openSearch();
    } else if (event.key === "Escape") {
      closeSearch();
      const drawer = document.getElementById("__drawer");
      if (drawer?.checked) {
        drawer.checked = false;
        drawer.dispatchEvent(new Event("change", { bubbles: true }));
        document.querySelector("[data-mach-drawer-toggle]")?.focus();
      }
    }
  });

  document.addEventListener("focusin", (event) => {
    const dialog = getDialog();
    if (!dialog || dialog.hidden || dialog.contains(event.target)) return;
    dialog.querySelector("[data-mach-search-input]")?.focus();
  });

  preparePage();
  if (typeof document$ !== "undefined") document$.subscribe(preparePage);
})();
