import { expect, test } from '@playwright/test';
import {
  attachErrorTrackers,
  dismissMobileDeviceTipIfOpen,
  expectNoHorizontalOverflow,
} from './helpers';

test.describe('Interactive Features: Bingos, Scales, and Tools', () => {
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
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('#nickname')).toHaveValue('小北');
    await expect(page.locator('input[name="palette"][value="lilac"]')).toBeChecked();

    // Reset with confirm clears fields while keeping palette
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetButton').click();
    await expect(page.locator('#nickname')).toHaveValue('');
    await expect(page.locator('input[name="palette"][value="lilac"]')).toBeChecked();

    expect(tracker.getErrors()).toEqual([]);
  });
});
