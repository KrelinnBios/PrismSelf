import {
  CARD_SIDE,
  CARD_WIDTH,
  IMAGE_AREA_WIDTH,
  RATIO_OF,
  type AvatarShape,
  type ImageLayoutMode,
  type PaletteColors,
} from './constants';

export interface IntroImageItem {
  id: string;
  image: HTMLCanvasElement;
  url: string;
  name: string;
  size: 's' | 'm' | 'l';
  scale?: number;
  pos?: { x: number; y: number };
}

export interface ImagePlacement {
  item: IntroImageItem;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AutoSpot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CardRowInput {
  label: string;
  answer: string;
}

export interface RenderCardParams {
  palette: PaletteColors;
  fontFamily: string;
  cardRadius: number;
  avatarImage: HTMLCanvasElement | null;
  avatarShape: AvatarShape;
  avatarSize: number;
  avatarX: number;
  avatarY: number;
  imageLayout: ImageLayoutMode;
  images: IntroImageItem[];
  draggingItem: IntroImageItem | null;
  rows: CardRowInput[];
  notes: string;
  strings: {
    title: string;
    subtitle: string;
    footer: string;
    psPrefix: string;
    unfilledText: string;
    notesTitle: string;
    ariaIntroPrefix: string;
    ariaNotesHeader: string;
    ariaImagesPrefix: string;
  };
}

export interface RenderCardResult {
  imageAreaTop: number;
  placements: ImagePlacement[];
  autoSpots: Map<IntroImageItem, AutoSpot>;
  ariaLabel: string;
}

export async function loadResizedLocalImage(
  file: File,
): Promise<{ image: HTMLCanvasElement; url: string }> {
  const source = URL.createObjectURL(file);
  try {
    const original = new Image();
    await new Promise<void>((resolve, reject) => {
      original.onload = () => resolve();
      original.onerror = () => reject(new Error('image load failed'));
      original.src = source;
    });
    const ratio = Math.min(1, 1200 / Math.max(original.naturalWidth, original.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(original.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(original.naturalHeight * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas context unavailable');
    ctx.drawImage(original, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('图片无法读取'))),
        'image/png',
      );
    });
    return { image: canvas, url: URL.createObjectURL(blob) };
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function wrapMultilineCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const char of Array.from(paragraph)) {
      const test = current + char;
      if (current && ctx.measureText(test).width > maxWidth) {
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

export function computeImagePlacements(
  list: IntroImageItem[],
  areaWidth: number,
  colWidth: number,
  gap: number,
  maxHeight: number,
  imageLayout: ImageLayoutMode,
): { placements: ImagePlacement[]; autoSpots: Map<IntroImageItem, AutoSpot> } {
  const manual = imageLayout === 'manual';
  const cols = imageLayout === '2col' ? [0, 0] : [0, 0, 0];
  const autoSpots = new Map<IntroImageItem, AutoSpot>();
  const colMaxW = cols.map(() => 0);

  const sized = list.map((item) => {
    const ar = item.image.height / item.image.width;
    let scale = item.scale ?? RATIO_OF[item.size] ?? RATIO_OF.m;
    if (!manual) scale = Math.min(scale, 1);
    let w = colWidth * scale;
    let h = w * ar;
    if (!manual && h > maxHeight) {
      h = maxHeight;
      w = h / ar;
    }
    const col = cols.indexOf(Math.min(...cols));
    const y = cols[col];
    cols[col] += h + gap;
    colMaxW[col] = Math.max(colMaxW[col], w);
    return { item, col, y, w, h };
  });

  const usedCols = colMaxW.filter((cw) => cw > 0);
  const blockWidth = usedCols.reduce((sum, cw) => sum + cw, 0) + gap * Math.max(0, usedCols.length - 1);
  const colX: number[] = [];
  let cursor = Math.max(0, (areaWidth - blockWidth) / 2);
  colMaxW.forEach((cw, i) => {
    colX[i] = cursor;
    if (cw > 0) cursor += cw + gap;
  });

  const placements = sized.map(({ item, col, y: spotY, w, h }) => {
    const spot: AutoSpot = {
      x: colX[col] + (colMaxW[col] - w) / 2,
      y: spotY,
      w,
      h,
    };
    autoSpots.set(item, spot);
    let x = spot.x;
    let y = spot.y;
    if (manual && item.pos) {
      x = item.pos.x;
      y = item.pos.y;
    }
    x = Math.min(Math.max(x, 0), Math.max(0, areaWidth - w));
    y = Math.max(y, 0);
    return { item, x, y, w, h };
  });

  return { placements, autoSpots };
}

export function renderIntroCard(
  canvas: HTMLCanvasElement,
  params: RenderCardParams,
): RenderCardResult {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { imageAreaTop: 0, placements: [], autoSpots: new Map(), ariaLabel: '' };
  }

  const {
    palette,
    fontFamily,
    cardRadius,
    avatarImage,
    avatarShape,
    avatarSize,
    avatarX,
    avatarY,
    imageLayout,
    images,
    draggingItem,
    rows,
    notes,
    strings,
  } = params;

  const side = CARD_SIDE;
  const width = IMAGE_AREA_WIDTH;
  const avatarZone = { left: 520, right: CARD_WIDTH - side, top: 32, bottom: 128 };
  const avatarBox = avatarImage
    ? {
        size: Math.min(Math.max(avatarSize || 170, 100), 260),
        x: 0,
        y: 0,
      }
    : null;
  if (avatarBox) {
    const px = Math.min(Math.max(avatarX, 0), 100) / 100;
    const py = Math.min(Math.max(avatarY, 0), 100) / 100;
    avatarBox.x = avatarZone.left + (avatarZone.right - avatarZone.left - avatarBox.size) * px;
    avatarBox.y = avatarZone.top + (avatarZone.bottom - avatarZone.top) * py;
  }

  const rowsTop = avatarBox ? Math.max(240, avatarBox.y + avatarBox.size + 26) : 240;
  ctx.font = `34px ${fontFamily}`;
  const psNewlinePrefix = `\n${strings.psPrefix}`;

  const layout = rows.map(({ label, answer }) => {
    const text = answer || '—';
    const noteIndex = text.indexOf(psNewlinePrefix);
    const noteOnly = text.startsWith(strings.psPrefix);
    const main = noteOnly ? '' : noteIndex === -1 ? text : text.slice(0, noteIndex);
    const supplement = noteOnly ? text : noteIndex === -1 ? '' : text.slice(noteIndex + 1);

    ctx.font = `34px ${fontFamily}`;
    const lines = main
      ? wrapMultilineCanvasText(ctx, main, width).map((line) => ({
          text: line,
          fontSize: 34,
          lineHeight: 48,
        }))
      : [];
    if (supplement) {
      ctx.font = `28px ${fontFamily}`;
      lines.push(
        ...wrapMultilineCanvasText(ctx, supplement, width).map((line) => ({
          text: line,
          fontSize: 28,
          lineHeight: 40,
        })),
      );
    }
    return { label, lines };
  });

  ctx.font = `34px ${fontFamily}`;
  const noteLines = notes ? wrapMultilineCanvasText(ctx, notes, width) : [];
  const gap = 24;
  const colCount = imageLayout === '2col' ? 2 : 3;
  const colWidth = (width - gap * (colCount - 1)) / colCount;
  const { placements, autoSpots } = computeImagePlacements(
    images,
    width,
    colWidth,
    gap,
    560,
    imageLayout,
  );
  const areaHeight = placements.reduce((h, p) => Math.max(h, p.y + p.h), 0);
  const freeHeight =
    noteLines.length || images.length
      ? 88 + noteLines.length * 48 + (noteLines.length ? 20 : 0) + areaHeight + gap
      : 0;
  const logicalHeight =
    220 +
    (rowsTop - 240) +
    layout.reduce(
      (sum, row) => sum + 65 + row.lines.reduce((height, line) => height + line.lineHeight, 0),
      0,
    ) +
    freeHeight +
    100;

  const scale = Math.min(1, 8192 / logicalHeight);
  canvas.width = Math.round(CARD_WIDTH * scale);
  canvas.height = Math.round(logicalHeight * scale);
  ctx.scale(scale, scale);

  if (cardRadius > 0) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(0, 0, CARD_WIDTH, logicalHeight, cardRadius);
    } else {
      ctx.rect(0, 0, CARD_WIDTH, logicalHeight);
    }
    ctx.clip();
  }

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, CARD_WIDTH, logicalHeight);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(side, 86, 6, 54);
  ctx.font = `600 60px ${fontFamily}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(strings.title, side + 24, 137);
  ctx.font = `24px ${fontFamily}`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(strings.subtitle, side + 24, 185);

  if (avatarBox && avatarImage) {
    const { x: ax, y: ay, size } = avatarBox;
    if (avatarShape === 'original') {
      const fit = size / Math.max(avatarImage.width, avatarImage.height);
      const w = avatarImage.width * fit;
      const h = avatarImage.height * fit;
      ctx.drawImage(avatarImage, ax + (size - w) / 2, ay + (size - h) / 2, w, h);
    } else {
      const rectH = size * 0.78;
      const rectY = ay + (size - rectH) / 2;
      const rectW = size * 0.78;
      const rectX = ax + (size - rectW) / 2;

      const traceAvatarPath = () => {
        ctx.beginPath();
        if (avatarShape === 'square') {
          if (ctx.roundRect) ctx.roundRect(ax, ay, size, size, 10);
          else ctx.rect(ax, ay, size, size);
        } else if (avatarShape === 'rect-l') {
          if (ctx.roundRect) ctx.roundRect(ax, rectY, size, rectH, 6);
          else ctx.rect(ax, rectY, size, rectH);
        } else if (avatarShape === 'rect-p') {
          if (ctx.roundRect) ctx.roundRect(rectX, ay, rectW, size, 6);
          else ctx.rect(rectX, ay, rectW, size);
        } else if (
          avatarShape === 'diamond' ||
          avatarShape === 'diamond-l' ||
          avatarShape === 'diamond-p'
        ) {
          const cx = ax + size / 2;
          const cy = ay + size / 2;
          const halfW = avatarShape === 'diamond-p' ? size * 0.3 : size / 2;
          const halfH = avatarShape === 'diamond-l' ? size * 0.3 : size / 2;
          ctx.moveTo(cx, cy - halfH);
          ctx.lineTo(cx + halfW, cy);
          ctx.lineTo(cx, cy + halfH);
          ctx.lineTo(cx - halfW, cy);
          ctx.closePath();
        } else if (avatarShape === 'rounded') {
          if (ctx.roundRect) ctx.roundRect(ax, ay, size, size, 44);
          else ctx.rect(ax, ay, size, size);
        } else if (avatarShape === 'rounded-l') {
          if (ctx.roundRect) ctx.roundRect(ax, rectY, size, rectH, 36);
          else ctx.rect(ax, rectY, size, rectH);
        } else if (avatarShape === 'rounded-p') {
          if (ctx.roundRect) ctx.roundRect(rectX, ay, rectW, size, 36);
          else ctx.rect(rectX, ay, rectW, size);
        } else {
          ctx.arc(ax + size / 2, ay + size / 2, size / 2, 0, Math.PI * 2);
        }
      };

      ctx.save();
      traceAvatarPath();
      ctx.clip();
      const crop = Math.min(avatarImage.width, avatarImage.height);
      ctx.drawImage(
        avatarImage,
        (avatarImage.width - crop) / 2,
        (avatarImage.height - crop) / 2,
        crop,
        crop,
        ax,
        ay,
        size,
        size,
      );
      ctx.restore();

      ctx.save();
      traceAvatarPath();
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  let y = rowsTop;
  ctx.textBaseline = 'top';
  for (const row of layout) {
    ctx.font = `26px ${fontFamily}`;
    ctx.fillStyle = palette.ink;
    ctx.fillText(row.label, side, y);
    y += 42;
    ctx.font = `34px ${fontFamily}`;
    ctx.fillStyle = palette.accent;
    for (const line of row.lines) {
      ctx.font = `${line.fontSize}px ${fontFamily}`;
      ctx.fillText(line.text, side, y);
      y += line.lineHeight;
    }
    ctx.fillStyle = palette.line;
    ctx.fillRect(side, y + 6, width, 1);
    y += 23;
  }

  let imageAreaTop = 0;
  if (noteLines.length || images.length) {
    y += 22;
    ctx.font = `26px ${fontFamily}`;
    ctx.fillStyle = palette.ink;
    ctx.fillText(strings.notesTitle, side, y);
    y += 48;
    ctx.font = `34px ${fontFamily}`;
    ctx.fillStyle = palette.accent;
    for (const line of noteLines) {
      ctx.fillText(line, side, y);
      y += 48;
    }
    if (noteLines.length) y += 20;
    imageAreaTop = y;
    let topPlacement: ImagePlacement | null = null;
    for (const pl of placements) {
      if (draggingItem && pl.item === draggingItem) {
        topPlacement = pl;
        continue;
      }
      ctx.drawImage(pl.item.image, side + pl.x, imageAreaTop + pl.y, pl.w, pl.h);
    }
    if (topPlacement) {
      ctx.drawImage(
        topPlacement.item.image,
        side + topPlacement.x,
        imageAreaTop + topPlacement.y,
        topPlacement.w,
        topPlacement.h,
      );
    }
  }

  ctx.font = `22px ${fontFamily}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(strings.footer, side, logicalHeight - 55);

  const ariaLabel =
    strings.ariaIntroPrefix +
    rows
      .map(({ label, answer }) => `${label}：${answer || strings.unfilledText}`)
      .join('。') +
    (notes ? `\n\n${strings.ariaNotesHeader}\n${notes}` : '') +
    (images.length
      ? `\n\n${strings.ariaImagesPrefix.replace('{count}', String(images.length))}${images
          .map((item) => item.name)
          .join('、')}`
      : '');

  return { imageAreaTop, placements, autoSpots, ariaLabel };
}
