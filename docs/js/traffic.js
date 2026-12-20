(() => {
  if (location.origin !== "https://machtmu.com") return;

  const referrer = document.referrer ? new URL(document.referrer).hostname : '';
  const referralGroups = {
    'tmu-rocketry': /(^|\.)tmurocketry\.com$/,
    university: /(^|\.)torontomu\.ca$/,
    search: /(^|\.)(google\.(com|ca|co\.uk)|bing\.com|duckduckgo\.com|yahoo\.com)$/,
    social: /(^|\.)(reddit\.com|instagram\.com|facebook\.com|linkedin\.com|tiktok\.com|x\.com|twitter\.com)$/,
  };
  const entrySource = !referrer ? 'direct' :
    Object.keys(referralGroups).find(group => referralGroups[group].test(referrer)) || 'other';

  let previousPath;
  function recordPage() {
    const path = location.pathname;
    if (path === previousPath || !/^\/[a-z\d_\-/]{0,150}$/i.test(path)) return;

    const endpoint = new URL('https://tmurocketry.com/api/mach-pageview');
    endpoint.searchParams.set('page', path);
    endpoint.searchParams.set('source', previousPath === undefined ? entrySource : 'mach-tmu');
    previousPath = path;
    fetch(endpoint, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .catch(() => {});
  }

  if (typeof document$ !== 'undefined') document$.subscribe(recordPage);
  else recordPage();
})();
