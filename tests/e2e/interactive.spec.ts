import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import {
  test,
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
  return png;
}

test.describe('Interactive Features: Bingos, Scales, and Tools', () => {
  test('离开量表和工具后立即清理草稿，后退不恢复，保留其他存储', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    for (const [path, field, key] of [
      ['/Scales/Asexual-Spectrum-Scale', 'select', 'asexualQuizAnswers'],
      ['/zh-hant/Tools/Relationship-Needs-Menu', '#profileName', 'prismself.relationship-needs-menu.v1'],
      ['/Tools/Self-Intro-Card', '#nickname', 'prismself-self-intro-card'],
    ]) {
      await page.goto(path);
      await dismissMobileDeviceTipIfOpen(page);
      const input = page.locator(field).first();
      if (field === 'select') await input.selectOption({ index: 1 });
      else await input.fill('草稿测试');
      const value = await input.inputValue();
      expect(value).not.toBe('');
      await expect.poll(() => page.evaluate((k) => sessionStorage.getItem(k), key)).toContain(value);
      await page.evaluate(() => {
        sessionStorage.setItem('unrelated', 'keep');
        localStorage.setItem('prismself.bingo.gender.v1', '{}');
      });
      await page.reload();
      await expect(input).toHaveValue(value);
      expect(await page.evaluate((k) => sessionStorage.getItem(k), key)).toBeTruthy();
      await page.locator('.prism-back-home').click();
      await expect(page.locator('#cardSearch')).toBeVisible();
      expect(await page.evaluate((k) => sessionStorage.getItem(k), key)).toBeNull();
      expect(await page.evaluate(() => sessionStorage.getItem('unrelated'))).toBe('keep');
      expect(await page.evaluate(() => localStorage.getItem('prismself.bingo.gender.v1'))).toBe('{}');
      await page.goBack();
      await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
      await expect(input).toHaveValue('');
      await page.goForward();
      await expect(page.locator('#cardSearch')).toBeVisible();
    }
    expect(tracker.getErrors()).toEqual([]);
  });

  test('共鸣刻度忽略异常缓存并保留有效格子，浅色和深色均能导出', async ({ page }) => {
    test.setTimeout(60_000);
    const tracker = attachErrorTrackers(page);
    await page.goto('/Bingos/Aro-Ace-Spectrum-Resonance');
    await dismissMobileDeviceTipIfOpen(page);
    const key = 'prismself.bingo.aro-ace.v1';
    await page.evaluate((k) => localStorage.setItem(k, 'null'), key);
    await page.reload();
    await dismissMobileDeviceTipIfOpen(page);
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

      await expect(page.locator('#globalProgressText')).toContainText('45/45');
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
    await expect(page.locator('#globalProgressText')).toContainText('45/45');
    await page.locator('#calculateButton').click();
    await expect(page.locator('#radarChart')).toBeVisible();
    const narrow = await downloadReport(page, '#saveImageButton');
    expect(await page.evaluate(() => sessionStorage.getItem('genderQuizAnswersV2'))).toBeTruthy();
    await expectNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();
    await expect(page.locator('form select').last()).not.toHaveValue('');
    await page.locator('#calculateButton').click();
    await expect(page.locator('#radarChart')).toBeVisible();
    const wide = await downloadReport(page, '#saveImageButton');
    expect(Math.abs(narrow.readUInt32BE(20) - wide.readUInt32BE(20))).toBeLessThanOrEqual(2);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('键盘提交后聚焦标题，最早可下载的雷达图与无动画最终图一致', async ({ page }) => {
    test.setTimeout(60_000);
    const tracker = attachErrorTrackers(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/Scales/Gender-Exploration-Scale');
    await dismissMobileDeviceTipIfOpen(page);
    await page.locator('form select').evaluateAll((selects) => {
      (selects as HTMLSelectElement[]).forEach((select, i) => {
        select.selectedIndex = 1 + (i % (select.options.length - 1));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
    await expect(page.locator('#globalProgressText')).toContainText('45/45');
    const save = page.locator('#saveImageButton');
    const title = page.locator('.result-report-title');
    const submit = page.locator('#calculateButton');
    await submit.focus();
    await page.keyboard.press('Enter');
    await expect(title).toBeFocused();
    const first = await downloadReport(page, '#saveImageButton');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    await submit.press('Enter');
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport();
    await expect(save).toBeEnabled();
    const final = await downloadReport(page, '#saveImageButton');
    expect(first.equals(final)).toBe(true);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('繁体自定义议题有输入标签，长标题不会挤出状态和删除按钮', async ({ page }) => {
    await page.goto('/zh-hant/Tools/Relationship-Needs-Menu');
    await dismissMobileDeviceTipIfOpen(page);
    await expect(page.locator('#customList')).toContainText('還沒有自定義議題');
    const input = page.getByRole('textbox', { name: '自定義議題' });
    await input.fill('W'.repeat(80));
    await input.press('Enter');
    await expect(page.locator('.custom-empty')).toHaveCount(0);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await expectNoHorizontalOverflow(page);
      const bounds = await page.locator('.custom-item').evaluate((item) => {
        const title = item.querySelector('.item-title')!.getBoundingClientRect();
        const status = item.querySelector('.status-group')!.getBoundingClientRect();
        const remove = item.querySelector('.delete-custom')!.getBoundingClientRect();
        return title.right <= remove.left + 1 && remove.right <= innerWidth && status.right <= innerWidth;
      });
      expect(bounds).toBe(true);
    }
    await page.locator('.delete-custom').click();
    await expect(page.locator('.custom-empty')).toBeVisible();
  });

  test('批量导出中清空，已生成的旧图片不再触发下载或覆盖提示', async ({ page }) => {
    await page.goto('/Tools/Relationship-Needs-Menu');
    await dismissMobileDeviceTipIfOpen(page);
    for (const index of [0, 1, 2]) {
      await page.locator('.topic-card').nth(index).locator('.status-choice.need').first().click();
    }
    // 暂停第二张图片的编码回调，精确控制清空时机。
    const pending = await page.evaluateHandle(() => {
      const state = { downloads: 0, resume: null as (() => void) | null };
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
        encode.call(this, (blob) => {
          if (state.downloads === 1) state.resume = () => callback(blob);
          else callback(blob);
        }, ...args);
      };
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) state.downloads++;
      };
      return state;
    });
    await page.locator('#exportButton').click();
    await expect.poll(() => pending.evaluate((s) => Boolean(s.resume))).toBe(true);
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetButton').click();
    await pending.evaluate((s) => s.resume!());
    await expect(page.locator('#exportButton')).toBeEnabled();
    await expect(page.locator('#toast')).toHaveText('已清空这份菜单');
    expect(await pending.evaluate((s) => s.downloads)).toBe(1);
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

  test('头像异步解码遇到重置、换图和读取失败时不会恢复旧头像', async ({ page }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Tools/Self-Intro-Card');
    await dismissMobileDeviceTipIfOpen(page);
    const input = page.locator('#avatarInput');
    const status = page.locator('#avatarStatus');
    const canvas = page.locator('#cardCanvas');
    await expect(canvas).not.toHaveAttribute('aria-label', '');
    const pixels = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
    const blank = await pixels();
    const file = { name: 'avatar.png', mimeType: 'image/png', buffer: Buffer.from(blank.split(',')[1], 'base64') };
    const queue = await page.evaluateHandle(() => {
      const encode = HTMLCanvasElement.prototype.toBlob;
      const callbacks: Array<() => void> = [];
      HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
        encode.call(this, (blob) => callbacks.push(() => callback(blob)), ...args);
      };
      return callbacks;
    });
    await input.setInputFiles(file);
    await expect.poll(() => queue.evaluate((q) => q.length)).toBe(1);
    await expect(page.locator('#exportButton')).toBeDisabled();
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#resetButton').click();
    await queue.evaluate((q) => q.shift()!());
    await expect(status).toHaveText('未选择头像');
    await expect(page.locator('#exportButton')).toBeEnabled();
    await input.setInputFiles(file);
    await expect.poll(() => queue.evaluate((q) => q.length)).toBe(1);
    await input.setInputFiles({ ...file, name: 'new.png' });
    await expect.poll(() => queue.evaluate((q) => q.length)).toBe(2);
    await queue.evaluate((q) => q.pop()!());
    await expect(status).toHaveText('new.png');
    await queue.evaluate((q) => q.shift()!());
    await expect.poll(async () => (await pixels()) !== blank).toBe(true);
    await expect(status).toHaveText('new.png');
    await input.setInputFiles({ ...file, buffer: Buffer.from('invalid') });
    await expect(status).toContainText('头像读取失败');
    await expect.poll(async () => (await pixels()) === blank).toBe(true);
    expect(tracker.getErrors()).toEqual([]);
  });

  test('自由摆放短按不打开菜单，长按可打开，Escape 返回图片', async ({ page, isMobile }) => {
    const tracker = attachErrorTrackers(page);
    await page.goto('/Tools/Self-Intro-Card');
    await dismissMobileDeviceTipIfOpen(page);
    const buffer = await page.locator('#cardCanvas').evaluate((el: HTMLCanvasElement) =>
      el.toDataURL().split(',')[1],
    );
    await page.locator('#imageInput').setInputFiles({
      name: 'tile.png', mimeType: 'image/png', buffer: Buffer.from(buffer, 'base64'),
    });
    await expect(page.locator('.intro-image')).toHaveCount(1);
    await page.locator('label:has(input[value="manual"])').click();
    const tile = page.locator('.intro-board-thumb');
    const menu = page.locator('.intro-image-menu');
    await expect(tile).toBeVisible();
    if (isMobile) await tile.tap();
    else await tile.click();
    await expect(tile).toHaveClass(/is-selected/);
    // 比长按阈值多等一帧以上，以便观察错误延迟弹出的菜单。
    await page.waitForTimeout(650);
    await expect(menu).toHaveCount(0);
    await tile.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 80, clientY: 100 });
    await expect(menu).toBeVisible();
    await tile.dispatchEvent('pointerup', { pointerType: 'touch' });
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(tile).toBeFocused();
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
