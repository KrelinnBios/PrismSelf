import {
  canvasToBlob,
  drawRoundedRectPath,
  getCssVariable,
  triggerBlobDownload,
  wrapCanvasText,
} from '@/lib/export/canvas';
import type { NeedStatusId, RelationshipMenuBundle } from './data';

export interface FilledExportItem {
  id: string;
  title: string;
  desc?: string;
  status: NeedStatusId;
}

export interface FilledExportModule {
  id: string;
  title: string;
  subtitle: string;
  items: FilledExportItem[];
}

function safeFileName(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-');
}

function createModuleCanvas(
  module: FilledExportModule,
  profileName: string,
  bundle: RelationshipMenuBundle,
): HTMLCanvasElement {
  const { copy, statuses, exportThemes } = bundle;
  const uiFont = getCssVariable('--font-ui', 'sans-serif');
  const readingFont = getCssVariable('--font-reading', 'serif');
  const logicalWidth = 1080;
  const scale = 2;
  const side = 74;
  const contentWidth = logicalWidth - side * 2;
  const headerY = 58;
  const headerHeight = 214;
  const headerPaddingX = 44;
  const rowsStartY = headerY + headerHeight + 34;
  const badgeWidth = 136;
  const textWidth = contentWidth - badgeWidth - 42;
  const titleFontSize = 24;
  const titleLineHeight = 35;
  const titleFont = `600 ${titleFontSize}px ${uiFont}`;
  const descFont = `400 19px ${uiFont}`;

  const measureCanvas = document.createElement('canvas');
  const measureContext = measureCanvas.getContext('2d');
  if (!measureContext) {
    throw new Error('无法初始化 Canvas 绘图上下文');
  }

  const rows = module.items.map((item) => {
    const displayTitle = item.title;
    const displayDesc = item.desc || '';
    measureContext.font = titleFont;
    const titleLines = wrapCanvasText(measureContext, displayTitle, textWidth);
    let descLines: string[] = [];
    if (displayDesc) {
      measureContext.font = descFont;
      descLines = wrapCanvasText(measureContext, displayDesc, textWidth);
    }
    const textHeight =
      titleLines.length * titleLineHeight + (descLines.length ? 10 + descLines.length * 29 : 0);

    measureContext.textBaseline = 'alphabetic';
    measureContext.font = titleFont;
    const textBounds = titleLines.map((line, index) => {
      const metrics = measureContext.measureText(line);
      return {
        top: index * titleLineHeight - metrics.actualBoundingBoxAscent,
        bottom: index * titleLineHeight + metrics.actualBoundingBoxDescent,
      };
    });
    measureContext.font = descFont;
    descLines.forEach((line, index) => {
      const metrics = measureContext.measureText(line);
      const baseline = titleLines.length * titleLineHeight + 2 + index * 29;
      textBounds.push({
        top: baseline - metrics.actualBoundingBoxAscent,
        bottom: baseline + metrics.actualBoundingBoxDescent,
      });
    });

    return {
      ...item,
      titleLines,
      descLines,
      textTop: Math.min(...textBounds.map((b) => b.top)),
      textBottom: Math.max(...textBounds.map((b) => b.bottom)),
      height: Math.max(92, textHeight + 34),
    };
  });

  const footerHeight = 92;
  const rowGap = 14;
  const rowsHeight =
    rows.reduce((sum, r) => sum + r.height, 0) + Math.max(0, rows.length - 1) * rowGap;
  const logicalHeight = rowsStartY + rowsHeight + footerHeight + 70;

  const canvas = document.createElement('canvas');
  canvas.width = logicalWidth * scale;
  canvas.height = logicalHeight * scale;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('无法初始化导出 Canvas');
  context.scale(scale, scale);

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const pal = isDark
    ? {
        page: '#0f1417',
        card: '#161d22',
        cardStroke: '#2a3a3a',
        title: '#e6eef0',
        desc: '#aebcc2',
        footMuted: '#8597a0',
        footBrand: '#4db3a0',
      }
    : {
        page: '#f3f7f6',
        card: '#ffffff',
        cardStroke: '#dfe9e8',
        title: '#20303d',
        desc: '#6f818e',
        footMuted: '#617480',
        footBrand: '#2f6f73',
      };

  context.fillStyle = pal.page;
  context.fillRect(0, 0, logicalWidth, logicalHeight);

  const [colorStart, colorEnd] = exportThemes[module.id] || exportThemes.custom;
  const gradient = context.createLinearGradient(side, 0, logicalWidth - side, 0);
  gradient.addColorStop(0, colorStart);
  gradient.addColorStop(1, colorEnd);
  drawRoundedRectPath(context, side, headerY, contentWidth, headerHeight, 30);
  context.fillStyle = gradient;
  context.fill();

  context.beginPath();
  context.arc(side + headerPaddingX + 4, headerY + 44, 4, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255,255,255,0.86)';
  context.fill();
  context.font = `500 13px ${uiFont}`;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(copy.canvasHeaderTag, side + headerPaddingX + 12, headerY + 44);

  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillStyle = '#ffffff';
  context.font = `600 42px ${readingFont}`;
  context.fillText(module.title, side + headerPaddingX, headerY + 78);
  context.font = `400 17px ${uiFont}`;
  context.fillStyle = 'rgba(255,255,255,0.84)';
  context.fillText(module.subtitle, side + headerPaddingX, headerY + 150);

  const owner = profileName.trim() || copy.canvasUnnamedOwner;
  const date = new Date().toLocaleDateString(copy.localeTag);
  const infoWidth = 220;
  const infoX = logicalWidth - side - headerPaddingX - infoWidth;
  context.beginPath();
  context.moveTo(infoX - 32, headerY + 38);
  context.lineTo(infoX - 32, headerY + headerHeight - 38);
  context.strokeStyle = 'rgba(255,255,255,0.24)';
  context.lineWidth = 1;
  context.stroke();

  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillStyle = 'rgba(255,255,255,0.8)';
  context.font = `400 13px ${uiFont}`;
  context.fillText(copy.profileLabel, infoX, headerY + 36);

  let ownerFontSize = 22;
  let ownerLines: string[] = [];
  do {
    context.font = `600 ${ownerFontSize}px ${uiFont}`;
    ownerLines = wrapCanvasText(context, owner, infoWidth);
    if (ownerLines.length <= 2 || ownerFontSize <= 14) break;
    ownerFontSize -= 1;
  } while (ownerFontSize >= 14);

  context.fillStyle = '#ffffff';
  ownerLines.forEach((line, index) => {
    context.fillText(line, infoX, headerY + 76 + index * 28);
  });

  context.textBaseline = 'middle';
  context.font = `400 14px ${uiFont}`;
  context.fillStyle = 'rgba(255,255,255,0.88)';
  context.fillText(date, infoX, headerY + 160);
  context.textAlign = 'right';
  context.fillText(
    copy.canvasFilledCountTemplate.replace('{count}', String(module.items.length)),
    infoX + infoWidth,
    headerY + 160,
  );

  let y = rowsStartY;
  context.textBaseline = 'top';
  const statusColors: Record<NeedStatusId, string> = {
    need: '#a65168',
    prefer: '#2f6f73',
    discuss: '#a36d1d',
    limit: '#596775',
  };

  rows.forEach((row) => {
    drawRoundedRectPath(context, side, y, contentWidth, row.height, 20);
    context.fillStyle = pal.card;
    context.fill();
    context.strokeStyle = pal.cardStroke;
    context.lineWidth = 1.5;
    context.stroke();

    let textY = y + (row.height - (row.textBottom - row.textTop)) / 2 - row.textTop;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    context.fillStyle = pal.title;
    context.font = titleFont;
    row.titleLines.forEach((line) => {
      context.fillText(line, side + 24, textY);
      textY += titleLineHeight;
    });

    if (row.descLines.length) {
      textY += 2;
      context.fillStyle = pal.desc;
      context.font = descFont;
      row.descLines.forEach((line) => {
        context.fillText(line, side + 24, textY);
        textY += 29;
      });
    }

    const status = statuses.find((opt) => opt.id === row.status);
    const badgeX = logicalWidth - side - badgeWidth - 22;
    const badgeY = y + (row.height - 46) / 2;
    drawRoundedRectPath(context, badgeX, badgeY, badgeWidth, 46, 23);
    context.fillStyle = statusColors[row.status] || '#596775';
    context.fill();
    context.fillStyle = '#ffffff';
    context.font = `700 18px ${uiFont}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(status ? status.label : '', badgeX + badgeWidth / 2, badgeY + 23);

    y += row.height + rowGap;
    context.textBaseline = 'top';
  });

  const footerY = logicalHeight - footerHeight;
  context.textAlign = 'left';
  context.fillStyle = pal.footMuted;
  context.font = `400 16px ${uiFont}`;
  context.fillText(copy.canvasFooterNote, side, footerY + 16);
  context.fillStyle = pal.footBrand;
  context.font = `600 17px ${uiFont}`;
  context.fillText(copy.canvasBrand, side, footerY + 48);

  return canvas;
}

export async function exportMenuModules(
  modules: FilledExportModule[],
  profileName: string,
  bundle: RelationshipMenuBundle,
  onProgress: (index: number, total: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const { copy } = bundle;
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
    if (signal.aborted) return;
    const uiFont = getCssVariable('--font-ui', 'sans-serif');
    const readingFont = getCssVariable('--font-reading', 'serif');
    const text =
      (document.body.innerText || '') +
      ' 0123456789 PrismSelf ' +
      profileName +
      modules
        .map((m) =>
          [m.title, m.subtitle, ...m.items.map((it) => `${it.title} ${it.desc || ''}`)].join(' '),
        )
        .join(' ');
    await Promise.allSettled([
      ...[400, 500, 600, 700].map((w) => document.fonts.load(`${w} 24px ${uiFont}`, text)),
      document.fonts.load(`600 42px ${readingFont}`, text),
    ]);
  }

  const owner = safeFileName(profileName.trim() || copy.canvasUnnamedOwner);
  for (let index = 0; index < modules.length; index += 1) {
    if (signal.aborted) return;
    const mod = modules[index];
    onProgress(index + 1, modules.length);
    const canvas = createModuleCanvas(mod, profileName, bundle);
    const blob = await canvasToBlob(canvas);
    if (signal.aborted) return;
    const order = String(index + 1).padStart(2, '0');
    triggerBlobDownload(blob, `${order}-${safeFileName(mod.title)}-${owner}.png`);
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
}
