import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const BASELINE_PATH = path.join(ROOT, 'tests', 'fixtures', 'content-baseline.json');

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function resolveDistHtmlPath(routePath, locale) {
  if (routePath === '/') {
    return locale === 'zh-Hant'
      ? path.join(DIST_DIR, 'zh-hant.html')
      : path.join(DIST_DIR, 'index.html');
  }
  const trimmed = routePath.replace(/^\/+/, '');
  return locale === 'zh-Hant'
    ? path.join(DIST_DIR, 'zh-hant', `${trimmed}.html`)
    : path.join(DIST_DIR, `${trimmed}.html`);
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory does not exist. Run npm run build first.');
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const failures = [];

  // 1. Reject a directory index that could serve the old Traditional homepage URL.
  if (fs.existsSync(path.join(DIST_DIR, 'zh-hant', 'index.html'))) {
    failures.push('Unexpected dist/zh-hant/index.html alongside the flat homepage route');
  }

  // 2. Verify sitemap.xml and robots.txt
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const robotsPath = path.join(DIST_DIR, 'robots.txt');
  if (!fs.existsSync(sitemapPath)) failures.push('Missing dist/sitemap.xml');
  if (!fs.existsSync(robotsPath)) failures.push('Missing dist/robots.txt');
  const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';

  // 3. Check client bundle invariants: zero opencc-js in dist/_astro/
  const astroAssetsDir = path.join(DIST_DIR, '_astro');
  if (!fs.existsSync(astroAssetsDir)) {
    failures.push('Missing dist/_astro asset directory');
  } else {
    for (const file of fs.readdirSync(astroAssetsDir).filter((f) => f.endsWith('.js'))) {
      const code = fs.readFileSync(path.join(astroAssetsDir, file), 'utf8');
      if (/\bopencc\b/i.test(code) || /s2t\.json/i.test(code)) {
        failures.push(`Client JS bundle ${file} appears to include OpenCC runtime code`);
      }
    }
  }

  // 4. Verify every baseline page in both zh-Hans and zh-Hant
  const entries = Object.entries(baseline.pages);
  let checkedCount = 0;

  for (const [routePath, expected] of entries) {
    for (const locale of ['zh-Hans', 'zh-Hant']) {
      const filePath = resolveDistHtmlPath(routePath, locale);
      if (!fs.existsSync(filePath)) {
        failures.push(`Missing built HTML for [${locale}] ${routePath}: ${filePath}`);
        continue;
      }

      const html = fs.readFileSync(filePath, 'utf8');
      const dom = new JSDOM(html);
      const doc = dom.window.document;
      checkedCount += 1;

      const htmlLang = doc.documentElement.getAttribute('lang');
      if (htmlLang !== locale) {
        failures.push(`[${locale}] ${routePath}: <html lang> is "${htmlLang}", expected "${locale}"`);
      }

      const title = cleanText(doc.querySelector('title')?.textContent);
      const h1 = cleanText(doc.querySelector('h1')?.textContent);
      if (doc.querySelectorAll('main, [role="main"]').length !== 1) {
        failures.push(`[${locale}] ${routePath}: expected exactly one main landmark`);
      }
      if (!title) failures.push(`[${locale}] ${routePath}: empty <title>`);
      if (!h1) failures.push(`[${locale}] ${routePath}: missing/empty <h1>`);

      if (locale === 'zh-Hans') {
        if (title !== expected.title) {
          failures.push(`[${locale}] ${routePath}: <title> "${title}" !== "${expected.title}"`);
        }
        if (expected.h1 && h1 !== expected.h1) {
          failures.push(`[${locale}] ${routePath}: <h1> "${h1}" !== "${expected.h1}"`);
        }
        if (expected.canonical) {
          const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
          if (canonical !== expected.canonical) {
            failures.push(
              `[${locale}] ${routePath}: canonical "${canonical}" !== "${expected.canonical}"`,
            );
          }
        }
      }

      // 在最终 HTML 上检查页内链接，覆盖简繁转换和 MDX 渲染后的目标。
      for (const link of doc.querySelectorAll('a[href^="#"]')) {
        const href = link.getAttribute('href');
        if (href === '#') continue;
        let id;
        try {
          id = decodeURIComponent(href.slice(1));
        } catch {
          failures.push(`[${locale}] ${routePath}: malformed fragment ${href}`);
          continue;
        }
        if (!doc.getElementById(id)) {
          failures.push(`[${locale}] ${routePath}: missing anchor target ${href}`);
        }
      }

      // Verify static guides and topics do NOT ship React/astro-island client hydration
      if (routePath.startsWith('/Guides/') || routePath.startsWith('/Topics/')) {
        if (html.includes('<astro-island')) {
          failures.push(`[${locale}] ${routePath}: static content page unexpectedly includes <astro-island>`);
        }
      }

      // Check visible body text length sanity
      const bodyClone = doc.body.cloneNode(true);
      bodyClone.querySelectorAll('script, style').forEach((el) => el.remove());
      const visibleLen = cleanText(bodyClone.textContent).length;
      if (visibleLen < 20) {
        failures.push(`[${locale}] ${routePath}: visible body text too short (${visibleLen})`);
      }

      // Check Guides & Topics preserve substantial static body text length (>= 85% of baseline)
      if (
        locale === 'zh-Hans' &&
        (routePath.startsWith('/Guides/') || routePath.startsWith('/Topics/'))
      ) {
        const minAllowed = Math.floor(expected.staticTextLength * 0.85);
        if (visibleLen < minAllowed) {
          failures.push(
            `[${locale}] ${routePath}: static text length ${visibleLen} below 85% of baseline ${expected.staticTextLength}`,
          );
        }
      }

      // Check sitemap inclusion (non-404 pages)
      if (routePath !== '/404') {
        const expectedLoc =
          locale === 'zh-Hant'
            ? `https://prismself.vip/zh-hant${routePath === '/' ? '' : routePath}`
            : `https://prismself.vip${routePath}`;
        if (!sitemapXml.includes(`<loc>${expectedLoc}</loc>`)) {
          failures.push(`sitemap.xml missing <loc>${expectedLoc}</loc>`);
        }
      }
    }
  }

  if (failures.length > 0) {
    console.error(`Content parity check failed (${failures.length} issues):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(
    `Content parity verified: ${checkedCount} built HTML pages checked cleanly (zero OpenCC client bundles, zero React islands on Guides/Topics, sitemap & metadata aligned).`,
  );
}

main();
