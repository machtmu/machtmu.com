(() => {
  if (location.origin !== 'https://machtmu.com') return;

  const collector = 'https://tmurocketry.com';
  const pagePath = /^\/[a-z\d_\-/]{0,150}$/i;
  const referrer = document.referrer ? new URL(document.referrer).hostname : '';
  const referralGroups = {
    'tmu-rocketry': /(^|\.)tmurocketry\.com$/,
    university: /(^|\.)torontomu\.ca$/,
    search: /(^|\.)(google\.(com|ca|co\.uk)|bing\.com|duckduckgo\.com|yahoo\.com)$/,
    social: /(^|\.)(reddit\.com|instagram\.com|facebook\.com|linkedin\.com|tiktok\.com|x\.com|twitter\.com)$/,
    'mach-tmu': /(^|\.)machtmu\.com$/,
  };
  const entrySource = !referrer ? 'direct' :
    Object.keys(referralGroups).find(group => referralGroups[group].test(referrer)) || 'other';

  let previousPath;
  let pageSource = entrySource;
  function send(route, page, fields = {}) {
    if (!pagePath.test(page)) return;
    const endpoint = new URL('/api/' + route, collector);
    endpoint.search = new URLSearchParams({ page, source: pageSource, ...fields });
    fetch(endpoint, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .catch(() => {});
  }

  function recordPage() {
    const path = location.pathname;
    if (path === previousPath || !pagePath.test(path)) return;
    pageSource = previousPath === undefined ? entrySource : 'mach-tmu';
    previousPath = path;
    send('mach-pageview', path);
  }

  function record(action, target) {
    if (target) send('mach-interaction', location.pathname, { action, target });
  }

  function slug(label) {
    return label?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
  }

  function publicPath(url) {
    const path = url.pathname + (/^#[a-z\d_-]+$/i.test(url.hash) ? url.hash : '');
    return /^\/[a-z\d._/%#-]{0,159}$/i.test(path) ? path : '';
  }

  function mediaPath(source) {
    if (!source) return '';
    const url = new URL(source, document.baseURI);
    return url.origin === location.origin ? publicPath(url) : url.hostname;
  }

  function recordClick(event) {
    const primary = event.type === 'click' && event.button === 0;
    const middle = event.type === 'auxclick' && event.button === 1;
    if (!event.isTrusted || (!primary && !middle)) return;

    const element = event.target.closest?.('a[href], button');
    if (!element) return;
    if (primary && element.matches('.former-member-open')) {
      record('profile-open', slug(element.closest('.former-member-card')?.querySelector('strong')?.textContent));
      return;
    }
    if (primary && element.closest('.plot-actions')) {
      const plot = element.closest('.plot-actions').previousElementSibling;
      const image = plot?.matches('img') ? plot : plot?.querySelector('img');
      record('plot-open', mediaPath(plot?.href || image?.src));
      return;
    }
    if (primary && element.matches('[data-hero-motion]')) {
      if (document.querySelector('video.hero-bg')?.paused) record('hero-video', 'homepage-hero');
      return;
    }
    if (!element.matches('a[href]')) return;

    const url = new URL(element.href, document.baseURI);
    if (!['https:', 'http:'].includes(url.protocol)) return;
    const internal = url.origin === location.origin;
    const destination = internal ? publicPath(url) : url.hostname.replace(/^www\./, '');
    const modified = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || middle;
    let action = internal ? 'navigation' : 'outbound-link';
    let target = destination;
    if (element.matches('.sponsor-item')) action = 'sponsor-link';
    else if (element.closest('.former-member-links, .former-member-viewer, .team-portraits')) {
      action = 'profile-link';
      const name = element.closest('.former-member-portrait, .team-portrait')?.querySelector('strong')?.textContent;
      const profile = slug(name || element.getAttribute('aria-label') || element.textContent);
      if (profile) target = (profile + '/' + destination).slice(0, 160);
    } else if (!modified && element.querySelector('img[data-plot-enhanced]')) action = 'plot-open';
    else if (element.hasAttribute('download') || /\.(pdf|csv|zip)$/i.test(url.pathname)) action = 'download';
    else if (internal && url.pathname === location.pathname && url.hash) action = 'page-section';
    record(action, target);
  }

  const startedVideos = new WeakMap();
  document.addEventListener('playing', event => {
    const video = event.target;
    if (!video.matches?.('video[controls]:not([autoplay]):not(.hero-bg)')) return;
    const source = video.currentSrc || video.src;
    if (!source || startedVideos.get(video) === source) return;
    startedVideos.set(video, source);
    record('video-start', mediaPath(source));
  }, true);

  document.addEventListener('click', recordClick, true);
  document.addEventListener('auxclick', recordClick, true);
  document.addEventListener('change', event => {
    const control = event.target;
    if (event.isTrusted && control.matches('.timeline-controls select[data-filter]')) {
      const value = slug(control.value) || 'all';
      record('timeline-filter', control.dataset.filter + '/' + value);
    }
  }, true);

  if (typeof document$ !== 'undefined') document$.subscribe(recordPage);
  else recordPage();
})();
