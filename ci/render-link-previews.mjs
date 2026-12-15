// Run `npm ci --prefix ci && node ci/render-link-previews.mjs` after replacing a
// source photo. These static Open Graph cards also fit a centered square preview.
import {mkdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from 'puppeteer-core';

const docs = new URL('../docs/', import.meta.url);
const output = new URL('assets/share/', docs);
function dataURL(path) {
  const mime = path.split('.').pop();
  return 'data:image/' + mime + ';base64,' + readFileSync(new URL(path, docs), 'base64');
}
const photos = {
  'sprint': 'SPRINT/sept-13-hotfire/sept-14-hotfire-2s.webp',
  'gar-e-hotfire-2024-08-22': 'GAR-E/hotfire-2024-08-22/team.webp',
  'gar-e-coldflow-2023-08-19': 'GAR-E/coldflow-2023-08-19/team.webp',
  'gar-e-hotfire-2023-08-30': 'GAR-E/hotfire-2023-08-30/team.webp',
  'seraphina-aug-20-hotfire': 'Seraphina/aug-20-hotfire/seraphina-double-hotfire-poster.webp',
  'seraphina-aug-6-hotfire': 'Seraphina/aug-6-hotfire/seraphina-hotfire-team.webp',
  'sprint-aug-19-coldflow': 'SPRINT/aug-19-coldflow/sprint-coldflow-team.webp',
  'sprint-aug-22-hotfire': 'SPRINT/aug-22-hotfire/sprint-hotfire-team.webp',
  'sprint-avionics': 'SPRINT/avionics/cad/avionics.png',
  'sprint-electronics': 'SPRINT/electronics/enclosure-img-2916.webp',
  'sprint-propulsion': 'SPRINT/propulsion/overview.webp',
  'component-tests-2023-05': 'timeline/component-tests-2023-05/thumbnail.webp',
  'garolite-2023-03-16': 'timeline/garolite-2023-03-16/thumbnail.webp',
  'hydrostatic-2024-05-18': 'timeline/hydrostatic-2024-05-18/thumbnail.webp',
  'igniter-2023-03-11': 'timeline/igniter-2023-03-11/thumbnail.webp',
  'igniter-2023-11-15': 'timeline/igniter-2023-11-15/thumbnail.webp',
  'lr101-assist-2021-10-24': 'timeline/lr101-assist-2021-10-24/thumbnail.webp',
  'pressure-checkout-2022-12-20': 'timeline/pressure-checkout-2022-12-20/thumbnail.webp',
  'seraphina-tank-proof-2026-06-26': 'timeline/seraphina-tank-proof-2026-06-26/thumbnail.webp',
  'spender-coldflow-2023-06-03': 'timeline/spender-coldflow-2023-06-03/thumbnail.webp',
  'spender-coldflow-2023-07-22': 'timeline/spender-coldflow-2023-07-22/thumbnail.webp',
  'sprint-tank-pressure-2025-08-02': 'timeline/sprint-tank-pressure-2025-08-02/thumbnail.webp',
};

const executablePath = process.env.CHROME_PATH || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : '/usr/bin/google-chrome');
mkdirSync(output, {recursive: true});
const browser = await launch({executablePath, pipe: true});
try {
  const page = await browser.newPage();
  await page.setViewport({width: 1200, height: 630});
  await page.setContent(`<!doctype html><style>
    body { margin: 0; display: grid; place-items: center; height: 100vh;
           overflow: hidden; background: #101114; }
    .wash { position: absolute; width: 120%; height: 120%; object-fit: cover;
            filter: blur(30px) brightness(.45); }
    .photo { position: relative; max-width: 626px; max-height: 626px;
             box-shadow: 0 5px 35px #0007; }
    .logo { position: absolute; right: 40px; bottom: 40px; width: 178px; }
  </style><img class="wash"><img class="photo">
  <img class="logo" src="${dataURL('img/logo-header-dark.png')}">`);
  for (const [name, path] of Object.entries(photos)) {
    await page.evaluate(async src => {
      for (const img of document.querySelectorAll('.photo, .wash')) img.src = src;
      await Promise.all([...document.images].map(img => img.decode()));
    }, dataURL(path));
    await page.screenshot({
      path: fileURLToPath(new URL(name + '.jpg', output)), type: 'jpeg', quality: 91
    });
  }
} finally {
  await browser.close();
}
