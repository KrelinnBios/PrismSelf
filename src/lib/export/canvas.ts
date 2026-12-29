export function getCssVariable(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export async function waitForExportFonts(sampleText: string, fontFamilyToken = '--font-ui'): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await document.fonts.ready;
  const family = getCssVariable(fontFamilyToken, 'sans-serif');
  const reading = getCssVariable('--font-reading', 'serif');
  await Promise.allSettled([
    document.fonts.load(`400 16px ${family}`, sampleText),
    document.fonts.load(`600 16px ${family}`, sampleText),
    document.fonts.load(`700 24px ${family}`, sampleText),
    document.fonts.load(`600 42px ${reading}`, sampleText),
  ]);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('图片生成失败'));
    }, 'image/png');
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of String(text || '').split('\n')) {
    let current = '';
    for (const char of Array.from(paragraph)) {
      const test = current + char;
      if (current && context.measureText(test).width > maxWidth) {
        lines.push(current);
        current = char;
      } else {
        current = test;
      }
    }
    lines.push(current);
  }
  return lines;
}

export function drawRoundedRectPath(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

export interface CaptureDesktopResultOptions {
  backgroundColor?: string;
}

/**
 * 桌面视口统一导出量表或共鸣结果卡片为高清 PNG Canvas（windowWidth: 1280, width: 980px, scale: 2）。
 */
export async function captureDesktopResult(
  element: HTMLElement,
  options: CaptureDesktopResultOptions = {},
): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import('html2canvas');
  const backgroundColor = options.backgroundColor || getComputedStyle(element).backgroundColor;
  await waitForExportFonts(element.innerText || 'PrismSelf 0123456789');

  return html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor,
    windowWidth: 1280,
    scrollX: 0,
    scrollY: 0,
    onclone: (doc, sheet) => {
      doc.documentElement.classList.add('scale-export-desktop');
      // html2canvas 会把 astro-island 内的计算样式逐项写入副本。
      // 只保留原始行内样式，让桌面样式表重新排版，同时保留已复制的雷达图像素。
      const originals = element.querySelectorAll('*');
      const copies = sheet.querySelectorAll(':not(html2canvaspseudoelement)');
      copies.forEach((copy, index) => {
        const style = originals[index]?.getAttribute('style');
        if (style) copy.setAttribute('style', style);
        else copy.removeAttribute('style');
      });
      sheet.removeAttribute('style');
      sheet.classList.add('scale-export-sheet');
      doc.body.appendChild(sheet);
      sheet.querySelectorAll('td[data-label] > html2canvaspseudoelement').forEach((label) => {
        label.remove();
      });

      // 深色刻度的 color-mix 由浏览器转换到 sRGB，避免截图解析器读取 color()/oklab()。
      const cells = sheet.querySelectorAll<HTMLElement>('.cell[data-level]:not([data-level="0"])');
      if (!cells.length || doc.documentElement.dataset.theme !== 'dark') return;
      const pixel = doc.createElement('canvas');
      pixel.width = pixel.height = 1;
      const ctx = pixel.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const colors = Array.from(cells, (cell) => getComputedStyle(cell).backgroundColor);
      cells.forEach((cell, index) => {
        ctx.fillStyle = colors[index];
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        cell.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      });
    },
  });
}
