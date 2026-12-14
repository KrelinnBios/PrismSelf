import { expect, test } from '@playwright/test';
import {
  attachErrorTrackers,
  dismissMobileDeviceTipIfOpen,
  expectNoHorizontalOverflow,
} from './helpers';

test.describe('Core Site, Navigation, i18n, Theme, and Static Content Pages', () => {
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
