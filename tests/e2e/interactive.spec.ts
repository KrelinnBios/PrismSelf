import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import {
  attachErrorTrackers,
  dismissMobileDeviceTipIfOpen,
  expectNoHorizontalOverflow,
} from './helpers';

async function downloadReport(page: Page, selector: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(selector).click(),
  ]);
  const png = await readFile(await download.path());
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBe(1960);
  const height = png.readUInt32BE(20);
  expect(height).toBeGreaterThan(1000);
  return height;
}

test.describe('Interactive Features: Bingos, Scales, and Tools', () => {
  test('共鸣刻度忽略异常缓存并保留有效格子，浅色和深色均能导出', async ({ page }) => {
    test.setTimeout(60_000);
    const tracker = attachErrorTrackers(page);
    await page.goto('/Bingos/Aro-Ace-Spectrum-Resonance');
    await dismissMobileDeviceTipIfOpen(page);
    const key = 'prismself.bingo.aro-ace.v1';
    await page.evaluate((k) => localStorage.setItem(k, 'null'), key);
    await page.reload();
    const cells = page.locator('.cell');
    await expect(cells).toHaveCount(60);
    await cells.first().press('Enter');
    await expect(cells.first()).toHaveAttribute('data-level', '25');
    await page.evaluate((k) => {
      localStorage.setItem(k, JSON.stringify({ A: [25, '50', '75%', 100, null, ['50']], B: {} }));
    }, key);
    await page.reload();
    await expect(cells.nth(3)).toHaveAttribute('data-level', '100');
    for (const [index, level] of [25, 50, 75, 100, 0, 0].entries()) {
      await expect(cells.nth(index)).toHaveAttribute('data-level', String(level));
    }
    // 记录实际绘制到导出画布的文字，核实标题保留、操作栏排除。
    const drawn = await page.evaluateHandle(() => {
      const text: string[] = [];
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        if (this.canvas.width === 1960) text.push(args[0]);
        fillText.apply(this, args);
      };
      return text;
    });
    const title = await page.locator('.title-main').innerText();
    const reset = await page.locator('#resetBtn').innerText();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await downloadReport(page, '#exportBingoBtn');
      const rendered = await drawn.evaluate((lines) => lines.splice(0).join(''));
      expect(rendered).toContain(title);
      expect(rendered).not.toContain(reset);
      expect(rendered).not.toContain('正在生成图片');
      await expect(page.locator('#exportBingoBtn')).toBeEnabled();
      await expect(cells.nth(3)).toHaveAttribute('data-level', '100');
    }
    expect(tracker.getErrors()).toEqual([]);
  });

  test('Bingo board cycles resonance levels, persists in localStorage, and resets cleanly', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Bingos/Aro-Ace-Spectrum-Resonance');
    await dismissMobileDeviceTipIfOpen(page);

    await expectNoHorizontalOverflow(page);
    const firstCell = page.locator('.cell').first();
    await expect(firstCell).toHaveAttribute('data-level', '0');

    // Click cycles 0 -> 25 -> 50
    await firstCell.click();
    await expect(firstCell).toHaveAttribute('data-level', '25');
    await firstCell.click();
    await expect(firstCell).toHaveAttribute('data-level', '50');

    // Persists across reload under legacy key
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('.cell').first()).toHaveAttribute('data-level', '50');
    const savedRaw = await page.evaluate(() =>
      window.localStorage.getItem('prismself.bingo.aro-ace.v1'),
    );
    expect(savedRaw).toContain('50');

    // Reset with confirm dialog
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetBtn').click();
    await expect(page.locator('.cell').first()).toHaveAttribute('data-level', '0');

    expect(tracker.getErrors()).toEqual([]);
  });

  test('Scale runner completes all questions, renders result and radar chart in zh-Hans & zh-Hant', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);

    for (const url of [
      '/Scales/Gender-Exploration-Scale',
      '/zh-hant/Scales/Gender-Exploration-Scale',
    ]) {
      await page.goto(url);
      await dismissMobileDeviceTipIfOpen(page);
      await expectNoHorizontalOverflow(page);

      const selects = page.locator('form select');
      const count = await selects.count();
      expect(count).toBe(45);

      // Fill all selects cleanly in browser evaluate via realistic option values + trigger change
      await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('form select')) as HTMLSelectElement[];
        els.forEach((sel, idx) => {
          const val = idx % 2 === 0 ? sel.options[1]?.value : sel.options[sel.options.length - 1]?.value;
          if (!val) return;
          const nativeSetter = Object.getOwnPropertyDescriptor(
            window.HTMLSelectElement.prototype,
            'value',
          )?.set;
          nativeSetter?.call(sel, val);
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });

      await page.locator('#calculateButton').click();
      const resultRegion = page.locator('[data-scale-result="true"]');
      await expect(resultRegion).toBeVisible();
      await expect(page.locator('#saveImageButton')).toBeEnabled();
      await expect(page.locator('.radar-container canvas')).toBeVisible();

      // 修改后立即作废旧报告，重新计算才可再次导出。
      await selects.first().selectOption({ index: 2 });
      await expect(resultRegion).toBeHidden();
      await expect(page.locator('#saveImageButton')).toBeDisabled();
      await page.locator('#calculateButton').click();
      await expect(resultRegion).toBeVisible();
      await expect(page.locator('#saveImageButton')).toBeEnabled();

      // Reload restores reload-only sessionStorage answers
      await page.reload();
      await dismissMobileDeviceTipIfOpen(page);
      await expect(page.locator('form select').first()).not.toHaveValue('');

      // Reset clears answers & hides result after confirm
      page.once('dialog', (dialog) => dialog.accept());
      await page.locator('#resetButton').click();
      await expect(page.locator('form select').first()).toHaveValue('');
      await expect(resultRegion).toBeHidden();
    }

    expect(tracker.getErrors()).toEqual([]);
  });

  test('同一份量表在窄屏和桌面导出的 PNG 使用一致的桌面排版', async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    const tracker = attachErrorTrackers(page);
    await page.emulateMedia({ colorScheme: isMobile ? 'dark' : 'light' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/zh-hant/Scales/Gender-Exploration-Scale');
    await dismissMobileDeviceTipIfOpen(page);
    await page.locator('form select').evaluateAll((selects) => {
      for (const select of selects as HTMLSelectElement[]) {
        select.selectedIndex = 1;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.locator('#calculateButton').click();
    await expect(page.locator('#radarChart')).toBeVisible();
    const narrow = await downloadReport(page, '#saveImageButton');
    await expectNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();
    await expect(page.locator('form select').last()).not.toHaveValue('');
    await page.locator('#calculateButton').click();
    await expect(page.locator('#radarChart')).toBeVisible();
    const wide = await downloadReport(page, '#saveImageButton');
    expect(Math.abs(narrow - wide)).toBeLessThanOrEqual(2);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('Relationship-Needs-Menu supports status selection, custom items CRUD, and reload draft', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Tools/Relationship-Needs-Menu');
    await dismissMobileDeviceTipIfOpen(page);

    await expectNoHorizontalOverflow(page);

    // Select status on first catalog item
    const firstNeedBtn = page.locator('.status-choice.need').first();
    await firstNeedBtn.click();
    await expect(firstNeedBtn).toHaveClass(/is-selected/);

    // Add custom item
    await page.locator('#customInput').fill('安静陪伴');
    await page.locator('#customForm button[type="submit"]').click();
    await expect(page.locator('#customList')).toContainText('安静陪伴');

    // Reload preserves session draft
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('.status-choice.need').first()).toHaveClass(/is-selected/);
    await expect(page.locator('#customList')).toContainText('安静陪伴');

    // Delete custom item
    await page.locator('#customList .delete-custom').first().click();
    await expect(page.locator('#customList')).not.toContainText('安静陪伴');

    await page.locator('#profileName').fill('小北');
    await page.locator('#customInput').fill('尚未添加的议题');
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.locator('#resetButton').click();
    await expect(page.locator('#customInput')).toHaveValue('尚未添加的议题');
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetButton').click();
    await expect(page.locator('#customInput')).toHaveValue('');
    await expect(page.locator('#profileName')).toHaveValue('');
    await expect(page.locator('.status-choice.is-selected')).toHaveCount(0);
    await page.locator('#customInput').press('Enter');
    await expect(page.locator('#customList')).not.toContainText('尚未添加的议题');

    expect(tracker.getErrors()).toEqual([]);
  });

  test('Self-Intro-Card updates canvas preview, ordered multiselect badges, palettes, and reload draft', async ({
    page,
  }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Tools/Self-Intro-Card');
    await dismissMobileDeviceTipIfOpen(page);

    await expectNoHorizontalOverflow(page);

    // Fill nickname & switch palette
    await page.locator('#nickname').fill('小北');
    await page.locator('input[name="palette"][value="lilac"]').check();

    // Open pronouns multiselect & click label for 2 items -> verifies pick-order badges 1 & 2
    const pronounBox = page.locator('details[data-dropdown="pronouns"]');
    await pronounBox.locator('summary').click();
    await expect(pronounBox).toHaveAttribute('open', '');
    await pronounBox.locator('label:has(input[value="TA"])').click();
    await pronounBox.locator('label:has(input[value="她"])').click();
    await expect(pronounBox.locator('.intro-multiselect-summary')).toContainText('TA、她');

    // Adjust cardRadius to 0 -> displays 直角
    await page.locator('#cardRadius').fill('0');
    await expect(page.locator('#cardRadiusValue')).toHaveText('直角');

    // Verify canvas renders and updates aria-label
    const canvas = page.locator('#cardCanvas');
    await expect(canvas).toHaveAttribute('aria-label', /小北/);
    const canvasSize = await canvas.evaluate((el: HTMLCanvasElement) => ({
      width: el.width,
      height: el.height,
    }));
    expect(canvasSize.width).toBe(1080);
    expect(canvasSize.height).toBeGreaterThan(800);

    // Reload preserves text & checks draft
    await page.evaluate(() => {
      const key = 'prismself-self-intro-card';
      const draft = JSON.parse(sessionStorage.getItem(key)!);
      draft.checks.unshift(null, 42, {}, 'invalid');
      sessionStorage.setItem(key, JSON.stringify(draft));
    });
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('#nickname')).toHaveValue('小北');
    await expect(page.locator('input[name="palette"][value="lilac"]')).toBeChecked();
    await expect(pronounBox.locator('.intro-multiselect-summary')).toContainText('TA、她');

    // Reset with confirm clears fields while keeping palette
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetButton').click();
    await expect(page.locator('#nickname')).toHaveValue('');
    await expect(page.locator('input[name="palette"][value="lilac"]')).toBeChecked();

    expect(tracker.getErrors()).toEqual([]);
  });
});
