import { expect, test as base, type Page } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, runTest) => {
    // 固定使用系统回退字体，避免外部样式表延迟阻塞本地页面及画布导出。
    await page.route('https://fonts.googleapis.com/**', (route) =>
      route.fulfill({ contentType: 'text/css', body: '' }),
    );
    try {
      await runTest(page);
    } finally {
      // 页面销毁前等待回环地址测试中尚未完成的 route.fetch / fulfill。
      await page.unrouteAll({ behavior: 'wait' });
    }
  },
});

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
  // 首屏 HTML 可能先于 React 事件绑定出现，尤其是批量 dispatchEvent 作答时。
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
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
