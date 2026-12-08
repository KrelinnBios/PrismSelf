import { expect, type Page } from '@playwright/test';

export function attachErrorTrackers(page: Page): { getErrors: () => string[] } {
  const errors: string[] = [];

  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  return {
    getErrors: () => errors,
  };
}

export async function dismissMobileDeviceTipIfOpen(page: Page): Promise<void> {
  const dialog = page.locator('#prismDeviceDialog[open]');
  if ((await dialog.count()) > 0) {
    await dialog.locator('button').first().click();
    await expect(page.locator('#prismDeviceDialog[open]')).toHaveCount(0);
  }
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    dims.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${dims.scrollWidth} > innerWidth=${dims.innerWidth}`,
  ).toBeLessThanOrEqual(dims.innerWidth + 1);
}
