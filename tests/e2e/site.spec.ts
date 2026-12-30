import { expect } from '@playwright/test';
import {
  test,
  attachErrorTrackers,
  dismissMobileDeviceTipIfOpen,
  expectNoHorizontalOverflow,
} from './helpers';

test.describe('Core Site, Navigation, i18n, Theme, and Static Content Pages', () => {
  test('简繁首页常用服务保留三张单列卡片，关闭后焦点回到入口', async ({ page }) => {
    for (const path of ['/', '/zh-hant']) {
      await page.emulateMedia({ colorScheme: path === '/' ? 'light' : 'dark' });
      await page.goto(path);
      await dismissMobileDeviceTipIfOpen(page);
      const trigger = page.locator('[data-dialog-target="resourceDialog"]');
      await trigger.press('Enter');
      const dialog = page.locator('#resourceDialog');
      await expect(dialog).toBeVisible();
      const cards = dialog.locator('a.resource-link');
      await expect(cards).toHaveCount(3);
      const rows = await cards.evaluateAll((links) =>
        links.map((link) => {
          const { left, top, bottom, width } = link.getBoundingClientRect();
          return { host: (link as HTMLAnchorElement).hostname, left, top, bottom, width };
        }),
      );
      expect(rows.map((item) => item.host)).toEqual([
        'sakuracat-1.com', 'dx.elephant111.org', 'wap.roogoo.money',
      ]);
      for (const [index, row] of rows.entries()) {
        expect(row.left).toBe(rows[0].left);
        expect(row.width).toBe(rows[0].width);
        if (index > 0) expect(row.top).toBeGreaterThan(rows[index - 1].bottom);
      }
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });

  test('support dialog starts with the WeChat QR collapsed each time', async ({ page }) => {
    await page.goto('/');
    await dismissMobileDeviceTipIfOpen(page);

    const trigger = page.locator('[data-prism-support-open]').first();
    const dialog = page.locator('#prismSupportDialog');
    const qr = dialog.locator('[data-prism-support-qr]');
    const image = qr.locator('img');

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(image).toBeHidden();

    await qr.locator('summary').click();
    await expect(image).toBeVisible();
    await dialog.locator('[data-prism-support-close]').click();
    await expect(dialog).toBeHidden();

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(image).toBeHidden();

    await qr.locator('summary').click();
    await expect(image).toBeVisible();
  });

  test('homepage supports bilingual search, category filter, theme persistence, and locale switch', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/');
    await dismissMobileDeviceTipIfOpen(page);

    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.locator('h1')).toContainText('性别 · 心理 · 人际');
    await expectNoHorizontalOverflow(page);

    // Verify all 7 category sections are present, .card-grid responsive layout & update marquee render cleanly
    await expect(page.locator('.section[data-category]')).toHaveCount(7);
    await expect(page.locator('#footerUpdateList .footer-update-item').first()).toBeAttached();

    const gridLayoutMetrics = await page.evaluate(() => {
      const grid = document.querySelector('.section[data-category="analysis"] .card-grid') as HTMLElement | null;
      const cards = Array.from(
        document.querySelectorAll('.section[data-category="analysis"] .card-grid .card'),
      ) as HTMLElement[];
      if (!grid || cards.length < 2) return null;
      const style = window.getComputedStyle(grid);
      const r1 = cards[0].getBoundingClientRect();
      const r2 = cards[1].getBoundingClientRect();
      return {
        display: style.display,
        viewportWidth: window.innerWidth,
        r1: { left: r1.left, right: r1.right, top: r1.top, bottom: r1.bottom },
        r2: { left: r2.left, right: r2.right, top: r2.top, bottom: r2.bottom },
      };
    });
    expect(gridLayoutMetrics).not.toBeNull();
    expect(gridLayoutMetrics!.display).toBe('grid');
    if (gridLayoutMetrics!.viewportWidth > 640) {
      expect(gridLayoutMetrics!.r2.left - gridLayoutMetrics!.r1.right).toBeGreaterThanOrEqual(12);
    } else {
      expect(gridLayoutMetrics!.r2.top - gridLayoutMetrics!.r1.bottom).toBeGreaterThanOrEqual(8);
    }

    // Search with Traditional keyword ("無性戀") should still match Simplified cards cleanly
    const searchInput = page.locator('#cardSearch');
    await searchInput.fill('無性戀');
    const hiddenCardsAfterSearch = await page.locator('.card.is-hidden').count();
    const visibleCardsAfterSearch = await page.locator('.card:not(.is-hidden)').count();
    expect(hiddenCardsAfterSearch).toBeGreaterThan(10);
    expect(visibleCardsAfterSearch).toBeGreaterThanOrEqual(3);

    // Nonsense search triggers empty state
    await searchInput.fill('zzzz_not_matching_anything');
    await expect(page.locator('.search-empty-wrap')).toHaveClass(/is-visible/);

    // Clicking sidebar category clears search & toggles active state
    await page.locator('.sidebar .stat[data-filter="guide"]').click();
    await expect(searchInput).toHaveValue('');
    await expect(page.locator('.sidebar .stat[data-filter="guide"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('[data-category="guide"] .section-title')).toBeInViewport({
      ratio: 1,
    });

    // Theme toggle persists across reload
    const themeToggle = page.locator('#themeToggle');
    await themeToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Language switch navigates to /zh-hant and renders Traditional Chinese
    await page.locator('#languageToggle').click();
    await expect(page).toHaveURL(/\/zh-hant$/);
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
    await expectNoHorizontalOverflow(page);

    expect(tracker.getErrors()).toEqual([]);
  });

  test('语言切换只保存一次偏好，保留查询和锚点，并优先应用手动选择', async ({ page }) => {
    await page.addInitScript(() => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'prismself-locale' && this === localStorage) {
          sessionStorage.localeWrites = Number(sessionStorage.localeWrites || 0) + 1;
        }
        write.call(this, key, value);
      };
    });
    await page.goto('/?source=test#catalog');
    await dismissMobileDeviceTipIfOpen(page);
    await page.locator('#languageToggle').click();
    await expect(page).toHaveURL(/\/zh-hant\?source=test#catalog$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
    expect(await page.evaluate(() => sessionStorage.localeWrites)).toBe('1');
    expect(await page.evaluate(() => document.cookie)).toContain('prismself-locale=zh-Hant');
    await page.goto('/');
    await expect(page).toHaveURL(/\/zh-hant$/);
    await page.locator('#languageToggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    expect(await page.evaluate(() => sessionStorage.localeWrites)).toBe('2');
  });

  test('减少动态效果时指南和术语页不进行平滑滚动', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of ['/Guides/Asexual-Comprehensive-Guide', '/zh-hant/Glossaries/SOGIESC-Glossary']) {
      await page.goto(path);
      await dismissMobileDeviceTipIfOpen(page);
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    }
    await page.locator('.term-related-link').first().click();
    await expect(page.locator('.term-card--highlighted')).toBeFocused();
    await expect(page.locator('.term-card--highlighted')).toBeInViewport();
  });

  test('Analysis page supports category filters, detail modal, and reference reveal', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Analyses/LGBTQ-Comprehensive-Analysis');
    await dismissMobileDeviceTipIfOpen(page);

    await expect(page.locator('h1')).toContainText('LGBTQ+ 概念全景辨析表');
    await expectNoHorizontalOverflow(page);

    // Filter buttons hide non-matching rows
    const filterButtons = page.locator('.controls .filter-btn');
    await expect(filterButtons.first()).toHaveClass(/active/);
    await filterButtons.nth(1).click();
    await expect(filterButtons.nth(1)).toHaveClass(/active/);
    await expect(page.locator('tbody tr.row-hidden').first()).toBeAttached();

    // Reset filter to all & open detail modal
    await filterButtons.first().click();
    await page.locator('.detail-btn[data-detail-key]').first().click();
    await expect(page.locator('#modal')).toHaveClass(/open/);
    await expect(page.locator('#modalTitle')).not.toBeEmpty();

    // Close with Escape
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal')).not.toHaveClass(/open/);

    // Reference anchor click expands details & highlights item
    const refLink = page.locator('a[href^="#ref-"]').first();
    await refLink.click();
    await expect(page.locator('.references details')).toHaveAttribute('open', '');
    await expect(page.locator('.reference-highlight')).toHaveCount(1);

    expect(tracker.getErrors()).toEqual([]);
  });

  test('Static Guides and Topics render TOC cleanly without React hydration islands', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);

    await page.goto('/Guides/Asexual-Comprehensive-Guide');
    await dismissMobileDeviceTipIfOpen(page);
    await expectNoHorizontalOverflow(page);
    await expect(page.locator('astro-island')).toHaveCount(0);

    const tocToggle = page.locator('.toc-toggle-btn');
    await expect(tocToggle).toBeVisible();
    await tocToggle.click();
    await expect(page.locator('#guideTocPanel')).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#guideTocPanel')).not.toHaveClass(/open/);

    await page.goto('/Topics/Asexual-Community-Survey');
    await dismissMobileDeviceTipIfOpen(page);
    await expectNoHorizontalOverflow(page);
    await expect(page.locator('astro-island')).toHaveCount(0);
    await expect(page.locator('#write h1')).not.toBeEmpty();

    expect(tracker.getErrors()).toEqual([]);
  });

  test('long guide keeps the current TOC link visible and returns keyboard focus', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/zh-hant/Guides/Gender-Concepts-Comprehensive-Guide');
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const lastSection = page.locator('.main-content .category-section').last();
    await lastSection.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    const current = page.locator('#guideTocPanel .toc-list a').last();
    await expect(current).toHaveAttribute('aria-current', 'true');
    const scrollY = await page.evaluate(() => window.scrollY);
    const toggle = page.locator('.toc-toggle-btn');
    await toggle.press('Enter');
    await expect(current).toBeFocused();
    await expect(current).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('malformed fragments leave guides and glossary search usable', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Guides/Asexual-Comprehensive-Guide#%');
    await dismissMobileDeviceTipIfOpen(page);
    await page.locator('.toc-toggle-btn').click();
    await expect(page.locator('.toc-list a').first()).toBeFocused();

    await page.goto('/Glossaries/SOGIESC-Glossary#term-%');
    await dismissMobileDeviceTipIfOpen(page);
    const cards = page.locator('#termGrid .term-card');
    await expect(cards).toHaveCount(203);
    await page.locator('#searchInput').fill('非二元');
    await expect(page.locator('#searchInput')).toHaveValue('非二元');
    await expect(cards.first()).toBeVisible();
    await expect(cards).not.toHaveCount(203);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('loopback previews skip telemetry on IPv4 and IPv6', async ({ page, baseURL }) => {
    // 复用同一台 IPv4 预览服务器，浏览器分别按三个本地地址执行脚本。
    const hosts = ['127.0.0.1', 'localhost', '[::1]'];
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === 'fonts.googleapis.com') return route.fallback();
      if (!hosts.includes(url.hostname)) return route.abort();
      const local = new URL(baseURL!);
      local.pathname = url.pathname;
      local.search = url.search;
      await route.fulfill({ response: await route.fetch({ url: local.href }) });
    });
    for (const host of hosts) {
      await page.goto(`http://${host}/`);
      await expect(page.locator('#themeToggle')).toHaveAttribute('data-theme-bound', '');
      await expect(page.locator('script[data-vc-product-id]')).toHaveCount(0);
    }
  });

  test('Glossary page supports search, category filter, and related-term hash jump', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Glossaries/SOGIESC-Glossary');
    await dismissMobileDeviceTipIfOpen(page);

    await expectNoHorizontalOverflow(page);
    await expect(page.locator('#termGrid .term-card')).toHaveCount(203);

    // Filter category shows intro & narrows terms
    const secondFilter = page.locator('.filters .filter[data-filter]').nth(1);
    await secondFilter.click();
    await expect(page.locator('#categoryIntro')).toBeVisible();
    const filteredCount = await page.locator('#termGrid .term-card').count();
    expect(filteredCount).toBeLessThan(203);
    expect(filteredCount).toBeGreaterThan(0);

    // Search filters terms
    await page.locator('.filters .filter[data-filter="all"]').click();
    await page.locator('#searchInput').fill('非二元');
    const searchCount = await page.locator('#termGrid .term-card').count();
    expect(searchCount).toBeGreaterThan(0);
    expect(searchCount).toBeLessThan(50);

    // Related term jump highlights & updates hash
    await page.locator('#searchInput').fill('');
    const relatedBtn = page.locator('.term-related-link').first();
    await relatedBtn.click();
    await expect(page.locator('.term-card--highlighted')).toHaveCount(1);
    await expect(page).toHaveURL(/#term-/);

    expect(tracker.getErrors()).toEqual([]);
  });

  test('404 routes work in both zh-Hans and zh-Hant', async ({ page }) => {
    const tracker = attachErrorTrackers(page);

    await page.goto('/404');
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.locator('h1')).toContainText('页面未找到');

    await page.goto('/zh-hant/404');
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
    await expect(page.locator('h1')).toContainText('頁面未找到');

    expect(tracker.getErrors()).toEqual([]);
  });
});
