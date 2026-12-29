import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  bindBfcacheReset,
  loadReloadOnlyDraft,
  saveSessionDraft,
} from '@/lib/storage/session-draft';
import {
  DEFAULT_CUSTOM_COLORS,
  IMAGE_AREA_WIDTH,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_COUNT,
  PRESET_PALETTES,
  RATIO_OF,
  SELF_INTRO_DRAFT_KEY,
  WEB_FONT_PREFIX,
  getCustomPalette,
  type AvatarShape,
  type ImageLayoutMode,
  type PaletteId,
} from './constants';
import {
  buildAliasLookup,
  buildCardFontFamily,
  createFontProbe,
  detectLocalFonts,
  fontLabel,
  fontSearchKey,
  previewFamily,
  prepareWebFonts,
  webFontOf,
  type FontProbe,
} from './fonts';
import type { SelfIntroBundle, SelfIntroSelectOption } from './presets';
import {
  loadResizedLocalImage,
  renderIntroCard,
  type AutoSpot,
  type CardRowInput,
  type ImagePlacement,
  type IntroImageItem,
} from './render-card';

type GroupName = 'pronouns' | 'expression' | 'disclosure' | 'exploration';

interface TextFieldsState {
  customBackground: string;
  customInk: string;
  customAccent: string;
  cardFont: string;
  cardFontEn: string;
  cardRadius: string;
  avatarShape: AvatarShape;
  avatarSize: string;
  avatarX: string;
  avatarY: string;
  nickname: string;
  nicknameNote: string;
  identity: string;
  identityNote: string;
  pronounNote: string;
  pronounUsageNote: string;
  avoid: string;
  avoidNote: string;
  orientation: string;
  orientationNote: string;
  expressionNote: string;
  disclosureNote: string;
  explorationNote: string;
  notes: string;
}

interface SelfIntroDraftPayload {
  fields?: Record<string, string>;
  checks?: string[];
  order?: Record<string, string[]>;
}

const DEFAULT_FIELDS: TextFieldsState = {
  customBackground: DEFAULT_CUSTOM_COLORS.background,
  customInk: DEFAULT_CUSTOM_COLORS.ink,
  customAccent: DEFAULT_CUSTOM_COLORS.accent,
  cardFont: '',
  cardFontEn: '',
  cardRadius: '44',
  avatarShape: 'original',
  avatarSize: '170',
  avatarX: '100',
  avatarY: '0',
  nickname: '',
  nicknameNote: '',
  identity: '',
  identityNote: '',
  pronounNote: '',
  pronounUsageNote: '',
  avoid: '',
  avoidNote: '',
  orientation: '',
  orientationNote: '',
  expressionNote: '',
  disclosureNote: '',
  explorationNote: '',
  notes: '',
};

const VALID_PALETTES = new Set<PaletteId>(['prism', 'lilac', 'night', 'custom']);
const VALID_LAYOUTS = new Set<ImageLayoutMode>(['2col', '3col', 'manual']);
const VALID_AVATAR_SHAPES = new Set<AvatarShape>([
  'original',
  'round',
  'square',
  'rounded',
  'rect-l',
  'rounded-l',
  'rect-p',
  'rounded-p',
  'diamond',
  'diamond-l',
  'diamond-p',
]);

interface OpenContextMenu {
  item: IntroImageItem;
  x: number;
  y: number;
  opener: () => void;
}

export default function SelfIntroCardApp({ bundle }: { bundle: SelfIntroBundle }) {
  const [paletteId, setPaletteId] = useState<PaletteId>('prism');
  const [imageLayout, setImageLayout] = useState<ImageLayoutMode>('3col');
  const [fields, setFields] = useState<TextFieldsState>(DEFAULT_FIELDS);
  const [checkedGroups, setCheckedGroups] = useState<Record<GroupName, string[]>>({
    pronouns: [],
    expression: [],
    disclosure: [],
    exploration: [],
  });
  const [pickOrder, setPickOrder] = useState<Record<GroupName, string[]>>({
    pronouns: [],
    expression: [],
    disclosure: [],
    exploration: [],
  });

  const [avatarImage, setAvatarImage] = useState<HTMLCanvasElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarLabel, setAvatarLabel] = useState<string>(bundle.avatarUnselectedText);
  const [avatarHasFileName, setAvatarHasFileName] = useState(false);

  const [images, setImages] = useState<IntroImageItem[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [imageCountExtraError, setImageCountExtraError] = useState('');
  const [isBusyReading, setIsBusyReading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [canvasAriaLabel, setCanvasAriaLabel] = useState('');

  // Font picker state
  const [localFonts, setLocalFonts] = useState<string[] | null>(null);
  const [localFontsNote, setLocalFontsNote] = useState('');
  const [fontHintError, setFontHintError] = useState(false);
  const [loadedWebFonts, setLoadedWebFonts] = useState<Set<string>>(() => new Set());
  const [fontSearchQuery, setFontSearchQuery] = useState<{ cardFont: string; cardFontEn: string }>({
    cardFont: '',
    cardFontEn: '',
  });
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Drag / Resize / Board UI state
  const [dragThumbIndex, setDragThumbIndex] = useState<number>(-1);
  const [dropTargetIndex, setDropTargetIndex] = useState<number>(-1);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [boardSize, setBoardSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [renderResult, setRenderResult] = useState<{
    placements: ImagePlacement[];
    autoSpots: Map<IntroImageItem, AutoSpot>;
  }>({ placements: [], autoSpots: new Map() });
  const [contextMenu, setContextMenu] = useState<OpenContextMenu | null>(null);

  // Refs
  const formRef = useRef<HTMLFormElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imageBoardRef = useRef<HTMLDivElement>(null);
  const imageListRef = useRef<HTMLDivElement>(null);
  const fontSearchCnRef = useRef<HTMLInputElement>(null);
  const fontSearchEnRef = useRef<HTMLInputElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  const [fontProbe, setFontProbe] = useState<FontProbe | null>(null);
  const localFontsTaskRef = useRef<Promise<void> | null>(null);
  const loadedWebFontsRef = useRef<Set<string>>(new Set());
  const draggingItemRef = useRef<IntroImageItem | null>(null);
  const pendingFocusIdRef = useRef<string | null>(null);
  const draftReadyRef = useRef(false);
  const drawCardNowRef = useRef<() => void>(() => {});
  const avatarUrlRef = useRef<string | null>(null);
  const imageUrlsRef = useRef<string[]>([]);

  const aliasLookup = useMemo(() => buildAliasLookup(bundle.knownFontEntries), [bundle.knownFontEntries]);

  const optionLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of [
      ...bundle.pronounOptions,
      ...bundle.expressionOptions,
      ...bundle.disclosureOptions,
      ...bundle.explorationOptions,
    ]) {
      map.set(opt.value, opt.label);
    }
    return map;
  }, [bundle]);

  const orderedChecked = useCallback(
    (name: GroupName): string[] => {
      const checked = checkedGroups[name] || [];
      const order = pickOrder[name] || [];
      const known = order.filter((item) => checked.includes(item));
      return known.concat(checked.filter((item) => !known.includes(item)));
    },
    [checkedGroups, pickOrder],
  );

  const cardRows = useMemo<CardRowInput[]>(() => {
    const formatSelected = (name: GroupName, extraValue?: string) => {
      const choices = orderedChecked(name).map((item) => optionLabelMap.get(item) ?? item);
      if (extraValue?.trim()) choices.push(extraValue.trim());
      return choices.join('、');
    };
    const withNote = (text: string, note: string) => {
      const trimmed = note.trim();
      if (!trimmed) return text;
      return text ? `${text}\n${bundle.cardStrings.psPrefix}${trimmed}` : `${bundle.cardStrings.psPrefix}${trimmed}`;
    };

    return [
      {
        label: bundle.cardStrings.rowLabels.nickname,
        answer: withNote(fields.nickname.trim(), fields.nicknameNote),
      },
      {
        label: bundle.cardStrings.rowLabels.identity,
        answer: withNote(fields.identity.trim(), fields.identityNote),
      },
      {
        label: bundle.cardStrings.rowLabels.pronouns,
        answer: withNote(formatSelected('pronouns', fields.pronounNote), fields.pronounUsageNote),
      },
      {
        label: bundle.cardStrings.rowLabels.avoid,
        answer: withNote(fields.avoid.trim(), fields.avoidNote),
      },
      {
        label: bundle.cardStrings.rowLabels.orientation,
        answer: withNote(fields.orientation.trim(), fields.orientationNote),
      },
      {
        label: bundle.cardStrings.rowLabels.expression,
        answer: withNote(formatSelected('expression'), fields.expressionNote),
      },
      {
        label: bundle.cardStrings.rowLabels.disclosure,
        answer: withNote(formatSelected('disclosure'), fields.disclosureNote),
      },
      {
        label: bundle.cardStrings.rowLabels.exploration,
        answer: withNote(formatSelected('exploration'), fields.explorationNote),
      },
    ];
  }, [bundle.cardStrings, fields, optionLabelMap, orderedChecked]);

  const activePalette = useMemo(() => {
    if (paletteId === 'custom') {
      return getCustomPalette(fields.customBackground, fields.customInk, fields.customAccent);
    }
    return PRESET_PALETTES[paletteId];
  }, [fields.customAccent, fields.customBackground, fields.customInk, paletteId]);

  const customSwatchStyle = useMemo(() => {
    const p = getCustomPalette(fields.customBackground, fields.customInk, fields.customAccent);
    return `conic-gradient(${p.background} 0 33%, ${p.ink} 0 66%, ${p.accent} 0)`;
  }, [fields.customAccent, fields.customBackground, fields.customInk]);

  const cardFontFamily = useMemo(
    () => buildCardFontFamily(fields.cardFontEn, fields.cardFont),
    [fields.cardFont, fields.cardFontEn],
  );

  // Keep refs synced for unmount objectURL cleanup
  useEffect(() => {
    avatarUrlRef.current = avatarUrl;
  }, [avatarUrl]);
  useEffect(() => {
    imageUrlsRef.current = images.map((item) => item.url);
  }, [images]);
  useEffect(() => {
    return () => {
      if (avatarUrlRef.current) URL.revokeObjectURL(avatarUrlRef.current);
      for (const u of imageUrlsRef.current) URL.revokeObjectURL(u);
    };
  }, []);

  // Draft restore + bfcache guard + initial font probe check
  useEffect(() => {
    const probe = createFontProbe();
    setFontProbe(probe);

    const cleanupBfcache = bindBfcacheReset(SELF_INTRO_DRAFT_KEY);
    const draft = loadReloadOnlyDraft<SelfIntroDraftPayload>(SELF_INTRO_DRAFT_KEY);

    if (draft && typeof draft === 'object') {
      const checks = Array.isArray(draft.checks) ? draft.checks : [];
      const nextGroups: Record<GroupName, string[]> = {
        pronouns: [],
        expression: [],
        disclosure: [],
        exploration: [],
      };
      for (const entry of checks) {
        if (typeof entry !== 'string') continue;
        const eqIdx = entry.indexOf('=');
        if (eqIdx === -1) continue;
        const name = entry.slice(0, eqIdx);
        const val = entry.slice(eqIdx + 1);
        if (name === 'palette' && VALID_PALETTES.has(val as PaletteId)) {
          setPaletteId(val as PaletteId);
        } else if (name === 'imageLayout' && VALID_LAYOUTS.has(val as ImageLayoutMode)) {
          setImageLayout(val as ImageLayoutMode);
        } else if (
          name === 'pronouns' ||
          name === 'expression' ||
          name === 'disclosure' ||
          name === 'exploration'
        ) {
          nextGroups[name].push(val);
        }
      }
      setCheckedGroups(nextGroups);

      if (draft.order && typeof draft.order === 'object') {
        const nextOrder: Record<GroupName, string[]> = {
          pronouns: [],
          expression: [],
          disclosure: [],
          exploration: [],
        };
        for (const group of ['pronouns', 'expression', 'disclosure', 'exploration'] as const) {
          const list = draft.order[group];
          if (Array.isArray(list)) {
            nextOrder[group] = list.filter((item) => typeof item === 'string');
          }
        }
        setPickOrder(nextOrder);
      }

      if (draft.fields && typeof draft.fields === 'object') {
        setFields((prev) => {
          const merged = { ...prev };
          for (const key of Object.keys(DEFAULT_FIELDS) as Array<keyof TextFieldsState>) {
            const rawVal = draft.fields?.[key];
            if (typeof rawVal === 'string') {
              if (key === 'avatarShape') {
                if (VALID_AVATAR_SHAPES.has(rawVal as AvatarShape)) {
                  merged.avatarShape = rawVal as AvatarShape;
                }
              } else {
                merged[key] = rawVal;
              }
            }
          }
          // 若恢复的字体本机检测不到且非在线字体，回到默认
          if (
            merged.cardFont &&
            !webFontOf(merged.cardFont, bundle) &&
            !probe.isFontInstalled(merged.cardFont)
          ) {
            merged.cardFont = '';
          }
          if (
            merged.cardFontEn &&
            !webFontOf(merged.cardFontEn, bundle) &&
            !probe.isFontInstalled(merged.cardFontEn)
          ) {
            merged.cardFontEn = '';
          }
          return merged;
        });
      }
    }

    draftReadyRef.current = true;
    return cleanupBfcache;
  }, [bundle]);

  // Save draft when form state changes (after initial mount/restore)
  useEffect(() => {
    if (!draftReadyRef.current) return;
    const checks: string[] = [`palette=${paletteId}`, `imageLayout=${imageLayout}`];
    for (const group of ['pronouns', 'expression', 'disclosure', 'exploration'] as const) {
      for (const val of checkedGroups[group]) {
        checks.push(`${group}=${val}`);
      }
    }
    saveSessionDraft(SELF_INTRO_DRAFT_KEY, {
      fields,
      checks,
      order: pickOrder,
    });
  }, [checkedGroups, fields, imageLayout, paletteId, pickOrder]);

  // Load web fonts when cardFont / cardFontEn / card text updates (300ms debounced)
  const triggerPrepareWebFonts = useCallback(async () => {
    const sampleText =
      bundle.cardStrings.title +
      bundle.cardStrings.subtitle +
      bundle.cardStrings.footer +
      bundle.cardStrings.psPrefix +
      cardRows.map((r) => r.label + r.answer).join('') +
      fields.notes.trim();

    const result = await prepareWebFonts({
      usedValues: [fields.cardFont, fields.cardFontEn],
      bundle,
      sampleText,
      titleText: bundle.cardStrings.title,
      loadedWebFonts: loadedWebFontsRef.current,
    });
    if (result.newlyLoaded.length) {
      setLoadedWebFonts(new Set(loadedWebFontsRef.current));
      requestAnimationFrame(() => drawCardNowRef.current());
    }
    setFontHintError(!result.ok);
    return result.ok;
  }, [bundle, cardRows, fields.cardFont, fields.cardFontEn, fields.notes]);

  useEffect(() => {
    const hasWeb =
      webFontOf(fields.cardFont, bundle) !== null || webFontOf(fields.cardFontEn, bundle) !== null;
    if (!hasWeb) {
      setFontHintError(false);
      return;
    }
    const timer = window.setTimeout(() => {
      void triggerPrepareWebFonts();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [bundle, fields.cardFont, fields.cardFontEn, triggerPrepareWebFonts]);

  // Schedule Canvas redraw on any visual state change
  const drawCardNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = renderIntroCard(canvas, {
      palette: activePalette,
      fontFamily: cardFontFamily,
      cardRadius: Number(fields.cardRadius) || 0,
      avatarImage,
      avatarShape: fields.avatarShape,
      avatarSize: Number(fields.avatarSize) || 170,
      avatarX: Number(fields.avatarX) || 0,
      avatarY: Number(fields.avatarY) || 0,
      imageLayout,
      images,
      draggingItem: draggingItemRef.current,
      rows: cardRows,
      notes: fields.notes.trim(),
      strings: {
        title: bundle.cardStrings.title,
        subtitle: bundle.cardStrings.subtitle,
        footer: bundle.cardStrings.footer,
        psPrefix: bundle.cardStrings.psPrefix,
        unfilledText: bundle.cardStrings.unfilledText,
        notesTitle: bundle.section3Title,
        ariaIntroPrefix: bundle.cardStrings.ariaIntroPrefix,
        ariaNotesHeader: bundle.cardStrings.ariaNotesHeader,
        ariaImagesPrefix: bundle.cardStrings.ariaImagesPrefix,
      },
    });
    setRenderResult({ placements: res.placements, autoSpots: res.autoSpots });
    setCanvasAriaLabel(res.ariaLabel);
  }, [
    activePalette,
    avatarImage,
    bundle.cardStrings,
    bundle.section3Title,
    cardFontFamily,
    cardRows,
    fields.avatarShape,
    fields.avatarSize,
    fields.avatarX,
    fields.avatarY,
    fields.cardRadius,
    fields.notes,
    imageLayout,
    images,
  ]);

  useEffect(() => {
    drawCardNowRef.current = drawCardNow;
    const raf = requestAnimationFrame(drawCardNow);
    return () => cancelAnimationFrame(raf);
  }, [drawCardNow]);

  // Track board clientWidth for manual free-placement scaling
  useEffect(() => {
    const board = imageBoardRef.current;
    if (!board || imageLayout !== 'manual' || !images.length) {
      setBoardSize({ width: 0, height: 0 });
      return;
    }
    const updateWidth = () => {
      const w = board.clientWidth;
      if (w > 0) {
        const k = w / IMAGE_AREA_WIDTH;
        const maxBottom = renderResult.placements.reduce((h, p) => Math.max(h, p.y + p.h), 0);
        setBoardSize({ width: w, height: Math.max(80, maxBottom * k) });
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [imageLayout, images.length, renderResult.placements]);

  // Dropdown outside click & Esc
  useEffect(() => {
    if (!openDropdown) return;
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      const container = formRef.current?.querySelector(`[data-dropdown="${openDropdown}"]`);
      if (container && target && !container.contains(target)) {
        setOpenDropdown(null);
      }
    };
    const onDocKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const current = openDropdown;
        setOpenDropdown(null);
        const summary = formRef.current?.querySelector(
          `[data-dropdown="${current}"] > summary`,
        ) as HTMLElement | null;
        summary?.focus();
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onDocKeyDown);
    };
  }, [openDropdown]);

  const ensureLocalFontsLoaded = useCallback(() => {
    if (localFontsTaskRef.current || !fontProbe) return;
    localFontsTaskRef.current = detectLocalFonts({
      bundle,
      aliasLookup,
      probe: fontProbe,
    }).then(({ families, note }) => {
      setLocalFonts(families);
      setLocalFontsNote(note);
    });
  }, [aliasLookup, bundle, fontProbe]);

  const handleToggleFontDropdown = (target: 'cardFont' | 'cardFontEn') => {
    const isOpening = openDropdown !== target;
    setOpenDropdown(isOpening ? target : null);
    if (isOpening) {
      ensureLocalFontsLoaded();
      requestAnimationFrame(() => {
        (target === 'cardFont' ? fontSearchCnRef : fontSearchEnRef).current?.focus();
      });
    }
  };

  const handleToggleCheckbox = (group: GroupName, optionValue: string, checked: boolean) => {
    setCheckedGroups((prev) => {
      const current = prev[group];
      const next = checked
        ? current.includes(optionValue)
          ? current
          : [...current, optionValue]
        : current.filter((v) => v !== optionValue);
      return { ...prev, [group]: next };
    });
    setPickOrder((prev) => {
      const order = (prev[group] || []).filter((item) => item !== optionValue);
      if (checked) order.push(optionValue);
      return { ...prev, [group]: order };
    });
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const { image, url } = await loadResizedLocalImage(file);
      if (avatarUrl) URL.revokeObjectURL(avatarUrl);
      setAvatarImage(image);
      setAvatarUrl(url);
      setAvatarLabel(file.name);
      setAvatarHasFileName(true);
    } catch {
      setAvatarLabel(bundle.avatarLoadErrorText);
      setAvatarHasFileName(false);
    }
    event.target.value = '';
  };

  const handleImagesChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    setIsBusyReading(true);
    setStatusMessage(bundle.statusMessages.readingImages);
    const errors: string[] = [];
    const addedItems: IntroImageItem[] = [];
    const currentCount = images.length;

    try {
      for (const file of files) {
        if (currentCount + addedItems.length >= MAX_IMAGE_COUNT) {
          errors.push(bundle.statusMessages.limitReached);
          break;
        }
        if ((file.type && !file.type.startsWith('image/')) || file.size > MAX_IMAGE_BYTES) {
          errors.push(bundle.statusMessages.invalidSizeOrType.replace('{name}', file.name));
          continue;
        }
        try {
          const { image, url } = await loadResizedLocalImage(file);
          addedItems.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            image,
            url,
            name: file.name,
            size: 'm',
          });
        } catch {
          errors.push(bundle.statusMessages.decodeFailed.replace('{name}', file.name));
        }
      }
      if (addedItems.length) {
        setImages((prev) => [...prev, ...addedItems]);
      }
      const addedText = bundle.statusMessages.addedSummary.replace('{count}', String(addedItems.length));
      setStatusMessage([addedText, ...errors].join(' '));
      setImageCountExtraError(errors.length ? `。${errors.join('；')}` : '');
    } finally {
      event.target.value = '';
      setIsBusyReading(false);
    }
  };

  const focusTileOf = useCallback(
    (itemId: string) => {
      const idx = images.findIndex((i) => i.id === itemId);
      const host = imageLayout === 'manual' ? imageBoardRef.current : imageListRef.current;
      const target = idx >= 0 && host ? (host.children[idx] as HTMLElement | undefined) : undefined;
      if (target) target.focus();
      else imageInputRef.current?.focus();
    },
    [imageLayout, images],
  );

  // Re-focus queued tile after state re-render
  useEffect(() => {
    if (!pendingFocusIdRef.current) return;
    const id = pendingFocusIdRef.current;
    pendingFocusIdRef.current = null;
    focusTileOf(id);
  }, [focusTileOf, images]);

  const moveImageInList = (item: IntroImageItem, delta: number) => {
    const from = images.indexOf(item);
    const to = from + delta;
    if (from === -1 || to < 0 || to >= images.length) return;
    pendingFocusIdRef.current = item.id;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setStatusMessage(
      bundle.statusMessages.reordered
        .replace('{name}', item.name)
        .replace('{index}', String(to + 1)),
    );
  };

  const stackImage = (item: IntroImageItem, to: number, label: string) => {
    const top = images.length - 1;
    const target = Math.min(Math.max(to, 0), top);
    const from = images.indexOf(item);
    if (from === -1 || from === target) {
      setStatusMessage(
        (target === top ? bundle.statusMessages.alreadyTop : bundle.statusMessages.alreadyBottom).replace(
          '{name}',
          item.name,
        ),
      );
      return;
    }
    pendingFocusIdRef.current = item.id;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setStatusMessage(
      bundle.statusMessages.stacked.replace('{name}', item.name).replace('{label}', label),
    );
  };

  const removeImageItem = (item: IntroImageItem) => {
    setImages((prev) => prev.filter((x) => x.id !== item.id));
    URL.revokeObjectURL(item.url);
    pendingFocusIdRef.current = null;
    imageInputRef.current?.focus();
    setStatusMessage(bundle.statusMessages.removed);
  };

  // Context Menu handlers & focus management
  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => {
      if (prev) prev.opener();
      return null;
    });
  }, []);

  useEffect(() => {
    if (!contextMenu) return;
    contextMenuRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        closeContextMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeContextMenu();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [closeContextMenu, contextMenu]);

  // Manual board pointer drag / resize listeners
  const activeInteractionRef = useRef<
    | {
        mode: 'drag';
        item: IntroImageItem;
        k: number;
        w: number;
        dx: number;
        dy: number;
        moved: boolean;
      }
    | {
        mode: 'resize';
        item: IntroImageItem;
        k: number;
        colWidth: number;
        ar: number;
        startX: number;
        startY: number;
        startW: number;
        startScale: number;
        moved: boolean;
      }
    | null
  >(null);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const act = activeInteractionRef.current;
      const board = imageBoardRef.current;
      if (!act || !board) return;

      if (act.mode === 'drag') {
        const rect = board.getBoundingClientRect();
        const k = IMAGE_AREA_WIDTH / rect.width;
        const px = (event.clientX - rect.left) * k;
        const py = (event.clientY - rect.top) * k;
        const prevPos = act.item.pos ?? { x: 0, y: 0 };
        const nextX = Math.min(Math.max(px - act.dx, 0), Math.max(0, IMAGE_AREA_WIDTH - act.w));
        const nextY = Math.max(py - act.dy, 0);
        if (Math.abs(nextX - prevPos.x) + Math.abs(nextY - prevPos.y) > 8) {
          act.moved = true;
        }
        setImages((prev) =>
          prev.map((img) => (img.id === act.item.id ? { ...img, pos: { x: nextX, y: nextY } } : img)),
        );
      } else {
        const grow = Math.max(
          (event.clientX - act.startX) / act.k,
          (event.clientY - act.startY) / act.k / act.ar,
        );
        const w = Math.min(Math.max(act.startW + grow, act.colWidth * 0.15), IMAGE_AREA_WIDTH);
        act.moved = true;
        const nextScale = w / act.colWidth;
        setImages((prev) =>
          prev.map((img) => (img.id === act.item.id ? { ...img, scale: nextScale } : img)),
        );
      }
    };

    const endInteraction = (cancelled: boolean) => {
      const act = activeInteractionRef.current;
      if (!act) return;
      activeInteractionRef.current = null;
      draggingItemRef.current = null;

      if (act.mode === 'drag') {
        if (!cancelled && act.moved) {
          setStatusMessage(bundle.statusMessages.moved.replace('{name}', act.item.name));
        }
      } else {
        if (cancelled || !act.moved) {
          setImages((prev) =>
            prev.map((img) => (img.id === act.item.id ? { ...img, scale: act.startScale } : img)),
          );
        } else {
          setStatusMessage(bundle.statusMessages.resized.replace('{name}', act.item.name));
        }
      }
    };

    const onUp = () => endInteraction(false);
    const onCancel = () => endInteraction(true);

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [bundle.statusMessages]);

  const handleExport = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);
    try {
      await triggerPrepareWebFonts();
      if (document.fonts) await document.fonts.ready;
      drawCardNow();
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error('export failed'))),
          'image/png',
        );
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = bundle.exportFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatusMessage(bundle.statusMessages.downloaded);
    } catch {
      const msg = bundle.statusMessages.exportFailed;
      setStatusMessage(msg);
      window.alert(msg);
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    if (!window.confirm(bundle.statusMessages.resetConfirm)) return;
    setFields((prev) => ({
      ...DEFAULT_FIELDS,
      customBackground: prev.customBackground,
      customInk: prev.customInk,
      customAccent: prev.customAccent,
      cardFont: prev.cardFont,
      cardFontEn: prev.cardFontEn,
      cardRadius: prev.cardRadius,
      avatarShape: prev.avatarShape,
      avatarSize: prev.avatarSize,
      avatarX: prev.avatarX,
      avatarY: prev.avatarY,
    }));
    setCheckedGroups({ pronouns: [], expression: [], disclosure: [], exploration: [] });
    setPickOrder({ pronouns: [], expression: [], disclosure: [], exploration: [] });
    for (const item of images) URL.revokeObjectURL(item.url);
    setImages([]);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    setAvatarImage(null);
    setAvatarUrl(null);
    if (avatarInputRef.current) avatarInputRef.current.value = '';
    setAvatarLabel(bundle.avatarUnselectedText);
    setAvatarHasFileName(false);
    setImageCountExtraError('');
    setSelectedItemId(null);
    setStatusMessage(bundle.statusMessages.resetDone);
  };

  const renderFontPicker = (
    target: 'cardFont' | 'cardFontEn',
    label: string,
    defaultLabel: string,
    searchAria: string,
    searchInputRef: React.RefObject<HTMLInputElement | null>,
  ) => {
    const labelId = `${target}Label`;
    const selectedVal = fields[target];
    const isOpen = openDropdown === target;
    const summaryText = selectedVal ? fontLabel(selectedVal, bundle, aliasLookup) : defaultLabel;
    const summaryFamily = previewFamily(selectedVal, bundle, loadedWebFonts);
    const query = fontSearchQuery[target].trim();
    const key = query.toLowerCase();

    const matches = localFonts
      ? localFonts.filter((family) => !key || fontSearchKey(family, aliasLookup).includes(key))
      : [];
    const webMatches = bundle.webFonts.filter(
      (font) => !key || `${font.label} ${font.family}`.toLowerCase().includes(key),
    );

    const entries: Array<
      | { kind: 'group'; title: string }
      | { kind: 'option'; family: string | null; label: string }
    > = [];

    if (!key) entries.push({ kind: 'option', family: '', label: defaultLabel });
    if (webMatches.length) {
      entries.push({ kind: 'group', title: bundle.fontWebGroupLabel });
      for (const font of webMatches) {
        entries.push({
          kind: 'option',
          family: WEB_FONT_PREFIX + font.family,
          label: `${font.label} · ${font.family}`,
        });
      }
    }
    if (matches.length) {
      entries.push({ kind: 'group', title: bundle.fontLocalGroupLabel });
      for (const family of matches) {
        entries.push({
          kind: 'option',
          family,
          label: fontLabel(family, bundle, aliasLookup),
        });
      }
    }
    const listed = matches.some((family) => {
      const entry = aliasLookup.get(family.toLowerCase());
      const all = entry ? [family, ...entry.aliases] : [family];
      return all.some((name) => name.toLowerCase() === key);
    });
    if (query && !listed && fontProbe) {
      if (fontProbe.isFontInstalled(query)) {
        entries.push({
          kind: 'option',
          family: query,
          label: bundle.fontUseCustomTemplate.replace('{query}', query),
        });
      } else if (!matches.length && !webMatches.length) {
        entries.push({
          kind: 'option',
          family: null,
          label: bundle.fontNotFoundTemplate.replace('{query}', query),
        });
      }
    }

    const statusLine = !localFonts
      ? bundle.fontLoadingText
      : `${localFontsNote}${key ? bundle.fontMatchedTemplate.replace('{count}', String(matches.length + webMatches.length)) : ''}。`;

    return (
      <div className="intro-field intro-font-field">
        <span id={labelId}>{label}</span>
        <details
          className="intro-multiselect intro-fontselect"
          data-target={target}
          data-dropdown={target}
          open={isOpen}
        >
          <summary
            aria-describedby={labelId}
            onClick={(e) => {
              e.preventDefault();
              handleToggleFontDropdown(target);
            }}
          >
            <span
              className="intro-multiselect-summary"
              style={summaryFamily ? { fontFamily: summaryFamily } : undefined}
            >
              {summaryText}
            </span>
          </summary>
          <div className="intro-multiselect-panel">
            <div className="intro-font-search-field">
              <svg className="intro-font-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 20.3l-5.6-5.6a7.5 7.5 0 10-1.4 1.4l5.6 5.6 1.4-1.4zM5 10.5a5.5 5.5 0 1111 0 5.5 5.5 0 01-11 0z" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                className="intro-font-search"
                placeholder={bundle.fontSearchPlaceholder}
                aria-label={searchAria}
                value={fontSearchQuery[target]}
                onChange={(e) => {
                  const val = e.target.value;
                  setFontSearchQuery((prev) => ({ ...prev, [target]: val }));
                }}
              />
              {fontSearchQuery[target] && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label={bundle.fontSearchClearAria}
                  onClick={() => {
                    setFontSearchQuery((prev) => ({ ...prev, [target]: '' }));
                    searchInputRef.current?.focus();
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              )}
            </div>
            <p className="intro-font-status" aria-live="polite">
              {statusLine}
            </p>
            <div className="intro-font-list" role="listbox" aria-labelledby={labelId}>
              {localFonts
                ? entries.map((item, idx) =>
                    item.kind === 'group' ? (
                      <div key={`g-${idx}`} className="intro-font-group" role="presentation">
                        {item.title}
                      </div>
                    ) : (
                      <button
                        key={`o-${idx}-${item.family ?? 'none'}`}
                        type="button"
                        className="intro-font-item"
                        role="option"
                        disabled={item.family === null}
                        aria-selected={item.family !== null ? item.family === selectedVal : undefined}
                        style={
                          item.family
                            ? {
                                fontFamily:
                                  previewFamily(item.family, bundle, loadedWebFonts) || undefined,
                              }
                            : undefined
                        }
                        onClick={() => {
                          if (item.family === null) return;
                          const chosen = item.family;
                          setFields((prev) => ({ ...prev, [target]: chosen }));
                          setOpenDropdown(null);
                          const summary = formRef.current?.querySelector(
                            `[data-dropdown="${target}"] > summary`,
                          ) as HTMLElement | null;
                          summary?.focus();
                        }}
                      >
                        {item.label}
                      </button>
                    ),
                  )
                : null}
            </div>
          </div>
        </details>
      </div>
    );
  };

  const renderMultiselectFieldset = (
    group: GroupName,
    legend: string,
    placeholder: string,
    options: SelfIntroSelectOption[],
    extraConfig?: {
      extraInputId?: 'pronounNote';
      extraPlaceholder?: string;
      extraAria?: string;
    },
    usageNoteConfig?: {
      fieldKey: 'pronounUsageNote' | 'expressionNote' | 'disclosureNote' | 'explorationNote';
      label: string;
      placeholder: string;
    },
  ) => {
    const rawPicked = orderedChecked(group);
    const pickedLabels = rawPicked.map((v) => optionLabelMap.get(v) ?? v);
    const extraTrimmed = extraConfig?.extraInputId ? fields[extraConfig.extraInputId].trim() : '';
    const shown = extraTrimmed ? pickedLabels.concat(extraTrimmed) : pickedLabels;
    const isOpen = openDropdown === group;

    return (
      <fieldset>
        <legend>{legend}</legend>
        <details
          className="intro-multiselect"
          data-placeholder={placeholder}
          data-dropdown={group}
          open={isOpen}
        >
          <summary
            onClick={(e) => {
              e.preventDefault();
              setOpenDropdown(isOpen ? null : group);
            }}
          >
            <span
              className={`intro-multiselect-summary${shown.length ? '' : ' is-empty'}`}
              data-lang-preserve=""
            >
              {shown.length ? shown.join('、') : placeholder}
            </span>
          </summary>
          <div className="intro-multiselect-panel">
            {extraConfig?.extraInputId ? (
              <input
                id={extraConfig.extraInputId}
                type="text"
                maxLength={160}
                placeholder={extraConfig.extraPlaceholder}
                aria-label={extraConfig.extraAria}
                value={fields[extraConfig.extraInputId]}
                onChange={(e) =>
                  setFields((prev) => ({
                    ...prev,
                    [extraConfig.extraInputId!]: e.target.value,
                  }))
                }
              />
            ) : null}
            <div className="intro-multiselect-list">
              {options.map((opt) => {
                const isChecked = checkedGroups[group].includes(opt.value);
                const rank = isChecked ? rawPicked.indexOf(opt.value) + 1 : 0;
                const aria = rank
                  ? `${opt.label}，${bundle.statusMessages.pickedRankTemplate.replace('{rank}', String(rank))}`
                  : opt.label;
                return (
                  <label key={opt.value}>
                    <input
                      type="checkbox"
                      name={group}
                      value={opt.value}
                      checked={isChecked}
                      aria-label={aria}
                      onChange={(e) => handleToggleCheckbox(group, opt.value, e.target.checked)}
                    />
                    <span className="intro-pick-badge" aria-hidden="true">
                      {rank ? String(rank) : ''}
                    </span>
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>
        </details>
        {usageNoteConfig ? (
          <label className="intro-field">
            <span>{usageNoteConfig.label}</span>
            <input
              id={usageNoteConfig.fieldKey}
              type="text"
              maxLength={160}
              placeholder={usageNoteConfig.placeholder}
              value={fields[usageNoteConfig.fieldKey]}
              onChange={(e) =>
                setFields((prev) => ({ ...prev, [usageNoteConfig.fieldKey]: e.target.value }))
              }
            />
          </label>
        ) : null}
      </fieldset>
    );
  };

  const k = boardSize.width > 0 ? boardSize.width / IMAGE_AREA_WIDTH : 0;
  const boardColCount = imageLayout === '2col' ? 2 : 3;
  const boardColWidth = (IMAGE_AREA_WIDTH - 24 * (boardColCount - 1)) / boardColCount;

  return (
    <>
      <header className="hero">
        <h1>
          {bundle.heroTitlePrefix}
          <em>{bundle.heroTitleEmphasis}</em>
        </h1>
        <p className="hero-lead">{bundle.heroLead}</p>
        <div className="hero-notes">
          {bundle.heroNotes.map((note) => (
            <div key={note.title} className="hero-note">
              <strong>{note.title}</strong>
              <span>{note.body}</span>
            </div>
          ))}
        </div>
      </header>

      <div className="intro-workspace">
        <form
          className="intro-editor"
          id="introForm"
          ref={formRef}
          autoComplete="off"
          onSubmit={(e) => e.preventDefault()}
        >
          {/* 01 选择样式 */}
          <section className="intro-panel" aria-labelledby="styleTitle">
            <h2 id="styleTitle">
              <span className="intro-step">01</span>
              {bundle.section1Title}
            </h2>
            <fieldset style={{ marginTop: 0 }}>
              <legend>{bundle.paletteLegend}</legend>
              <div className="intro-styles">
                {bundle.palettes.map((p) => {
                  const [bgPart, colorPart] = p.swatchStyle.split(';');
                  return (
                    <label key={p.id} className="intro-option">
                      <input
                        type="radio"
                        name="palette"
                        value={p.id}
                        checked={paletteId === p.id}
                        onChange={() => setPaletteId(p.id)}
                      />
                      <span
                        className="intro-swatch"
                        style={{
                          background: bgPart.replace('background:', ''),
                          color: colorPart.replace('color:', ''),
                        }}
                      />
                      {p.label}
                    </label>
                  );
                })}
                <label className="intro-option">
                  <input
                    type="radio"
                    name="palette"
                    value="custom"
                    checked={paletteId === 'custom'}
                    onChange={() => setPaletteId('custom')}
                  />
                  <span
                    className="intro-swatch"
                    id="customSwatch"
                    style={{ background: customSwatchStyle }}
                  />
                  {bundle.customPaletteLabel}
                </label>
              </div>
              <div className="intro-custom-colors" id="customColors" hidden={paletteId !== 'custom'}>
                <label className="intro-field">
                  <span>{bundle.customBackgroundLabel}</span>
                  <input
                    id="customBackground"
                    type="color"
                    value={fields.customBackground}
                    onChange={(e) => setFields((prev) => ({ ...prev, customBackground: e.target.value }))}
                  />
                </label>
                <label className="intro-field">
                  <span>{bundle.customInkLabel}</span>
                  <input
                    id="customInk"
                    type="color"
                    value={fields.customInk}
                    onChange={(e) => setFields((prev) => ({ ...prev, customInk: e.target.value }))}
                  />
                </label>
                <label className="intro-field">
                  <span>{bundle.customAccentLabel}</span>
                  <input
                    id="customAccent"
                    type="color"
                    value={fields.customAccent}
                    onChange={(e) => setFields((prev) => ({ ...prev, customAccent: e.target.value }))}
                  />
                </label>
                <p className="intro-hint">{bundle.customContrastHint}</p>
              </div>
            </fieldset>

            {renderFontPicker(
              'cardFont',
              bundle.fontCnLabel,
              bundle.fontCnDefaultLabel,
              bundle.fontSearchCnAria,
              fontSearchCnRef,
            )}
            {renderFontPicker(
              'cardFontEn',
              bundle.fontEnLabel,
              bundle.fontEnDefaultLabel,
              bundle.fontSearchEnAria,
              fontSearchEnRef,
            )}
            <p className={`intro-hint${fontHintError ? ' is-error' : ''}`} id="fontHint">
              {fontHintError ? bundle.fontHintError : bundle.fontHintDefault}
            </p>
            <label className="intro-field">
              <span>{bundle.cardRadiusLabel}</span>
              <span className="intro-range">
                <input
                  id="cardRadius"
                  name="cardRadius"
                  type="range"
                  min={0}
                  max={120}
                  step={4}
                  value={fields.cardRadius}
                  onChange={(e) => setFields((prev) => ({ ...prev, cardRadius: e.target.value }))}
                />
                <output id="cardRadiusValue" htmlFor="cardRadius">
                  {Number(fields.cardRadius) ? `${fields.cardRadius} px` : bundle.cardRadiusZeroLabel}
                </output>
              </span>
            </label>
          </section>

          {/* 02 关于我 */}
          <section className="intro-panel" aria-labelledby="contentTitle">
            <h2 id="contentTitle">
              <span className="intro-step">02</span>
              {bundle.section2Title}
            </h2>
            <div className="intro-image-toolbar">
              <label className="intro-options intro-select-row">
                <span className="intro-chip-label">{bundle.avatarShapeLabel}</span>
                <select
                  id="avatarShape"
                  name="avatarShape"
                  aria-label={bundle.avatarShapeAria}
                  value={fields.avatarShape}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, avatarShape: e.target.value as AvatarShape }))
                  }
                >
                  {bundle.avatarShapes.map((shape) => (
                    <option key={shape.value} value={shape.value}>
                      {shape.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="intro-options intro-select-row">
                <span className="intro-chip-label">{bundle.avatarSizeLabel}</span>
                <span className="intro-range">
                  <input
                    id="avatarSize"
                    name="avatarSize"
                    type="range"
                    min={100}
                    max={260}
                    step={2}
                    value={fields.avatarSize}
                    onChange={(e) => setFields((prev) => ({ ...prev, avatarSize: e.target.value }))}
                  />
                  <output htmlFor="avatarSize">{fields.avatarSize} px</output>
                </span>
              </label>
              <label className="intro-options intro-select-row">
                <span className="intro-chip-label">{bundle.avatarXLabel}</span>
                <span className="intro-range">
                  <input
                    id="avatarX"
                    name="avatarX"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={bundle.avatarXAria}
                    value={fields.avatarX}
                    onChange={(e) => setFields((prev) => ({ ...prev, avatarX: e.target.value }))}
                  />
                  <output htmlFor="avatarX">{fields.avatarX}%</output>
                </span>
              </label>
              <label className="intro-options intro-select-row">
                <span className="intro-chip-label">{bundle.avatarYLabel}</span>
                <span className="intro-range">
                  <input
                    id="avatarY"
                    name="avatarY"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={bundle.avatarYAria}
                    value={fields.avatarY}
                    onChange={(e) => setFields((prev) => ({ ...prev, avatarY: e.target.value }))}
                  />
                  <output htmlFor="avatarY">{fields.avatarY}%</output>
                </span>
              </label>
            </div>

            <div className="intro-upload-row">
              <input
                ref={avatarInputRef}
                className="intro-upload-input"
                id="avatarInput"
                type="file"
                accept="image/*"
                aria-label={bundle.avatarUploadAria}
                aria-describedby="avatarStatus"
                onChange={handleAvatarChange}
              />
              <label className="intro-upload-button" htmlFor="avatarInput">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 16V5m0 0-4.5 4.5M12 5l4.5 4.5M5 19h14" />
                </svg>
                {bundle.avatarUploadButton}
              </label>
              <span
                id="avatarStatus"
                className="intro-upload-count"
                role="status"
                aria-live="polite"
                data-lang-preserve={avatarHasFileName ? '' : undefined}
              >
                {avatarLabel}
              </span>
            </div>

            <label className="intro-field">
              <span>{bundle.fieldLabels.nickname}</span>
              <input
                id="nickname"
                type="text"
                maxLength={80}
                placeholder={bundle.fieldLabels.nicknamePlaceholder}
                value={fields.nickname}
                onChange={(e) => setFields((prev) => ({ ...prev, nickname: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.nicknameNote}</span>
              <input
                id="nicknameNote"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.nicknameNotePlaceholder}
                value={fields.nicknameNote}
                onChange={(e) => setFields((prev) => ({ ...prev, nicknameNote: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.identity}</span>
              <input
                id="identity"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.identityPlaceholder}
                value={fields.identity}
                onChange={(e) => setFields((prev) => ({ ...prev, identity: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.identityNote}</span>
              <input
                id="identityNote"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.identityNotePlaceholder}
                value={fields.identityNote}
                onChange={(e) => setFields((prev) => ({ ...prev, identityNote: e.target.value }))}
              />
            </label>

            {renderMultiselectFieldset(
              'pronouns',
              bundle.fieldLabels.pronounsLegend,
              bundle.fieldLabels.pronounsPlaceholder,
              bundle.pronounOptions,
              {
                extraInputId: 'pronounNote',
                extraPlaceholder: bundle.fieldLabels.pronounOtherPlaceholder,
                extraAria: bundle.fieldLabels.pronounOtherAria,
              },
              {
                fieldKey: 'pronounUsageNote',
                label: bundle.fieldLabels.pronounUsageNote,
                placeholder: bundle.fieldLabels.pronounUsageNotePlaceholder,
              },
            )}

            <label className="intro-field">
              <span>{bundle.fieldLabels.avoid}</span>
              <input
                id="avoid"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.avoidPlaceholder}
                value={fields.avoid}
                onChange={(e) => setFields((prev) => ({ ...prev, avoid: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.avoidNote}</span>
              <input
                id="avoidNote"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.avoidNotePlaceholder}
                value={fields.avoidNote}
                onChange={(e) => setFields((prev) => ({ ...prev, avoidNote: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.orientation}</span>
              <input
                id="orientation"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.orientationPlaceholder}
                value={fields.orientation}
                onChange={(e) => setFields((prev) => ({ ...prev, orientation: e.target.value }))}
              />
            </label>
            <label className="intro-field">
              <span>{bundle.fieldLabels.orientationNote}</span>
              <input
                id="orientationNote"
                type="text"
                maxLength={160}
                placeholder={bundle.fieldLabels.orientationNotePlaceholder}
                value={fields.orientationNote}
                onChange={(e) => setFields((prev) => ({ ...prev, orientationNote: e.target.value }))}
              />
            </label>

            {renderMultiselectFieldset(
              'expression',
              bundle.fieldLabels.expressionLegend,
              bundle.fieldLabels.expressionPlaceholder,
              bundle.expressionOptions,
              undefined,
              {
                fieldKey: 'expressionNote',
                label: bundle.fieldLabels.expressionNote,
                placeholder: bundle.fieldLabels.expressionNotePlaceholder,
              },
            )}

            {renderMultiselectFieldset(
              'disclosure',
              bundle.fieldLabels.disclosureLegend,
              bundle.fieldLabels.disclosurePlaceholder,
              bundle.disclosureOptions,
              undefined,
              {
                fieldKey: 'disclosureNote',
                label: bundle.fieldLabels.disclosureNote,
                placeholder: bundle.fieldLabels.disclosureNotePlaceholder,
              },
            )}

            {renderMultiselectFieldset(
              'exploration',
              bundle.fieldLabels.explorationLegend,
              bundle.fieldLabels.explorationPlaceholder,
              bundle.explorationOptions,
              undefined,
              {
                fieldKey: 'explorationNote',
                label: bundle.fieldLabels.explorationNote,
                placeholder: bundle.fieldLabels.explorationNotePlaceholder,
              },
            )}
          </section>

          {/* 03 我的小角落 */}
          <section className="intro-panel" aria-labelledby="freeTitle">
            <h2 id="freeTitle">
              <span className="intro-step">03</span>
              {bundle.section3Title}
            </h2>
            <label className="intro-field">
              <span>{bundle.notesLabel}</span>
              <textarea
                id="notes"
                maxLength={600}
                rows={4}
                placeholder={bundle.notesPlaceholder}
                value={fields.notes}
                onChange={(e) => setFields((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
            <div className="intro-image-toolbar">
              <label className="intro-field" htmlFor="imageInput">
                <span>{bundle.addImagesLabel}</span>
              </label>
              <div role="radiogroup" aria-label={bundle.imageLayoutAria} className="intro-options">
                {bundle.imageLayouts.map((mode) => (
                  <label key={mode.value} className="intro-option">
                    <input
                      type="radio"
                      name="imageLayout"
                      value={mode.value}
                      checked={imageLayout === mode.value}
                      onChange={() => setImageLayout(mode.value)}
                    />
                    {mode.label}
                  </label>
                ))}
              </div>
            </div>
            <p className="intro-hint" id="imageHint">
              {bundle.imageHint}
            </p>
            <div className="intro-upload-row">
              <input
                ref={imageInputRef}
                className="intro-upload-input"
                id="imageInput"
                type="file"
                accept="image/*"
                multiple
                disabled={isBusyReading || isExporting}
                aria-describedby="imageHint imageCount"
                onChange={handleImagesChange}
              />
              <label className="intro-upload-button" htmlFor="imageInput">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 16V5m0 0-4.5 4.5M12 5l4.5 4.5M5 19h14" />
                </svg>
                {bundle.imageUploadButton}
              </label>
              <span id="imageCount" className="intro-upload-count">
                {(images.length
                  ? bundle.imageCountTemplate.replace('{count}', String(images.length))
                  : bundle.imageEmptyCount) + imageCountExtraError}
              </span>
            </div>

            <div
              ref={imageBoardRef}
              className="intro-canvas-board"
              id="imageBoard"
              hidden={imageLayout !== 'manual' || !images.length}
              role="list"
              aria-label={bundle.imageBoardAria}
              style={boardSize.height ? { height: `${boardSize.height}px` } : undefined}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) setSelectedItemId(null);
              }}
            >
              {imageLayout === 'manual' && images.length && k > 0
                ? renderResult.placements.map((pl) => {
                    let holdTimer = 0;
                    const cancelHold = () => {
                      if (holdTimer) {
                        window.clearTimeout(holdTimer);
                        holdTimer = 0;
                      }
                    };
                    return (
                      <div
                        key={pl.item.id}
                        className={`intro-board-thumb is-placeable${selectedItemId === pl.item.id ? ' is-selected' : ''}`}
                        tabIndex={0}
                        role="button"
                        aria-label={bundle.boardTileAriaTemplate.replace('{name}', pl.item.name)}
                        style={{
                          left: `${pl.x * k}px`,
                          top: `${pl.y * k}px`,
                          width: `${pl.w * k}px`,
                          height: `${pl.h * k}px`,
                        }}
                        onPointerDown={(event) => {
                          if (event.pointerType !== 'mouse') {
                            const px = event.clientX;
                            const py = event.clientY;
                            holdTimer = window.setTimeout(() => {
                              holdTimer = 0;
                              setContextMenu({
                                item: pl.item,
                                x: px,
                                y: py,
                                opener: () => focusTileOf(pl.item.id),
                              });
                            }, 550);
                          }
                          setSelectedItemId(pl.item.id);
                          const spot = renderResult.autoSpots.get(pl.item) ?? { x: 0, y: 0 };
                          const startPos = pl.item.pos ?? { x: spot.x, y: spot.y };
                          if (!pl.item.pos) {
                            setImages((prev) =>
                              prev.map((img) =>
                                img.id === pl.item.id ? { ...img, pos: startPos } : img,
                              ),
                            );
                          }
                          const board = imageBoardRef.current;
                          if (!board) return;
                          const rect = board.getBoundingClientRect();
                          const ratioK = IMAGE_AREA_WIDTH / rect.width;
                          const p = {
                            x: (event.clientX - rect.left) * ratioK,
                            y: (event.clientY - rect.top) * ratioK,
                          };
                          activeInteractionRef.current = {
                            mode: 'drag',
                            item: { ...pl.item, pos: startPos },
                            k: ratioK,
                            w: pl.w,
                            dx: p.x - startPos.x,
                            dy: p.y - startPos.y,
                            moved: false,
                          };
                          draggingItemRef.current = pl.item;
                          event.preventDefault();
                        }}
                        onPointerMove={cancelHold}
                        onPointerUp={cancelHold}
                        onPointerLeave={cancelHold}
                        onPointerCancel={cancelHold}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          cancelHold();
                          let mx = event.clientX;
                          let my = event.clientY;
                          if (!mx && !my) {
                            const rect = event.currentTarget.getBoundingClientRect();
                            mx = rect.left + rect.width / 2;
                            my = rect.top + rect.height / 2;
                          }
                          setContextMenu({
                            item: pl.item,
                            x: mx,
                            y: my,
                            opener: () => focusTileOf(pl.item.id),
                          });
                        }}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (
                            event.key !== 'Enter' &&
                            event.key !== ' ' &&
                            !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
                          ) {
                            return;
                          }
                          event.preventDefault();
                          if (event.key === 'Enter' || event.key === ' ') {
                            const rect = event.currentTarget.getBoundingClientRect();
                            setContextMenu({
                              item: pl.item,
                              x: rect.left + rect.width / 2,
                              y: rect.top + rect.height / 2,
                              opener: () => focusTileOf(pl.item.id),
                            });
                            return;
                          }
                          const spot = renderResult.autoSpots.get(pl.item) ?? {
                            x: 0,
                            y: 0,
                            w: 0,
                            h: 0,
                          };
                          const basePos = pl.item.pos ?? { x: spot.x, y: spot.y };
                          const step = 32;
                          const dx =
                            event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
                          const dy =
                            event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
                          const nextX = Math.min(
                            Math.max(basePos.x + dx, 0),
                            Math.max(0, IMAGE_AREA_WIDTH - spot.w),
                          );
                          const nextY = Math.max(basePos.y + dy, 0);
                          setImages((prev) =>
                            prev.map((img) =>
                              img.id === pl.item.id ? { ...img, pos: { x: nextX, y: nextY } } : img,
                            ),
                          );
                          setStatusMessage(bundle.statusMessages.nudge.replace('{name}', pl.item.name));
                        }}
                      >
                        <img draggable={false} src={pl.item.url} alt="" />
                        <div
                          className="intro-board-resize"
                          title={bundle.resizeHandleTitle}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            cancelHold();
                            const spot = renderResult.autoSpots.get(pl.item) ?? { x: 0, y: 0 };
                            const startPos = pl.item.pos ?? { x: spot.x, y: spot.y };
                            if (!pl.item.pos) {
                              setImages((prev) =>
                                prev.map((img) =>
                                  img.id === pl.item.id ? { ...img, pos: startPos } : img,
                                ),
                              );
                            }
                            activeInteractionRef.current = {
                              mode: 'resize',
                              item: { ...pl.item, pos: startPos },
                              k,
                              colWidth: boardColWidth,
                              ar: pl.item.image.height / pl.item.image.width,
                              startX: event.clientX,
                              startY: event.clientY,
                              startW: pl.w,
                              startScale: pl.item.scale ?? RATIO_OF[pl.item.size] ?? RATIO_OF.m,
                              moved: false,
                            };
                            event.preventDefault();
                          }}
                        />
                      </div>
                    );
                  })
                : null}
            </div>

            <div
              ref={imageListRef}
              className="intro-images"
              id="imageList"
              role="list"
              hidden={imageLayout === 'manual'}
              data-cols={imageLayout === '2col' ? '2' : '3'}
            >
              {imageLayout !== 'manual'
                ? images.map((item, index) => {
                    let holdTimer = 0;
                    const cancelHold = () => {
                      if (holdTimer) {
                        window.clearTimeout(holdTimer);
                        holdTimer = 0;
                      }
                    };
                    return (
                      <div
                        key={item.id}
                        className={`intro-image${dragThumbIndex === index ? ' is-dragging' : ''}${dropTargetIndex === index ? ' is-drop-target' : ''}`}
                        draggable
                        tabIndex={0}
                        role="button"
                        aria-label={bundle.imageTileAriaTemplate
                          .replace('{index}', String(index + 1))
                          .replace('{name}', item.name)}
                        onPointerDown={(event) => {
                          if (event.pointerType !== 'mouse') {
                            const px = event.clientX;
                            const py = event.clientY;
                            holdTimer = window.setTimeout(() => {
                              holdTimer = 0;
                              setContextMenu({
                                item,
                                x: px,
                                y: py,
                                opener: () => focusTileOf(item.id),
                              });
                            }, 550);
                          }
                        }}
                        onPointerMove={cancelHold}
                        onPointerUp={cancelHold}
                        onPointerCancel={cancelHold}
                        onPointerLeave={cancelHold}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          cancelHold();
                          let mx = event.clientX;
                          let my = event.clientY;
                          if (!mx && !my) {
                            const rect = event.currentTarget.getBoundingClientRect();
                            mx = rect.left + rect.width / 2;
                            my = rect.top + rect.height / 2;
                          }
                          setContextMenu({
                            item,
                            x: mx,
                            y: my,
                            opener: () => focusTileOf(item.id),
                          });
                        }}
                        onDragStart={(event) => {
                          setDragThumbIndex(index);
                          if (event.dataTransfer) {
                            event.dataTransfer.effectAllowed = 'move';
                            event.dataTransfer.setData('text/plain', String(index));
                          }
                        }}
                        onDragEnd={() => {
                          setDragThumbIndex(-1);
                          setDropTargetIndex(-1);
                        }}
                        onDragOver={(event) => {
                          if (dragThumbIndex === -1 || dragThumbIndex === index) return;
                          event.preventDefault();
                          event.dataTransfer.dropEffect = 'move';
                          setDropTargetIndex(index);
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          const from = dragThumbIndex;
                          setDragThumbIndex(-1);
                          setDropTargetIndex(-1);
                          if (from === -1 || from === index) return;
                          const movedName = images[from]?.name ?? '';
                          setImages((prev) => {
                            const next = [...prev];
                            const [moved] = next.splice(from, 1);
                            next.splice(index, 0, moved);
                            return next;
                          });
                          setStatusMessage(
                            bundle.statusMessages.reordered
                              .replace('{name}', movedName)
                              .replace('{index}', String(index + 1)),
                          );
                        }}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                          const targetIdx = event.key === 'ArrowLeft' ? index - 1 : index + 1;
                          if (targetIdx < 0 || targetIdx >= images.length) return;
                          event.preventDefault();
                          pendingFocusIdRef.current = item.id;
                          setImages((prev) => {
                            const next = [...prev];
                            const [moved] = next.splice(index, 1);
                            next.splice(targetIdx, 0, moved);
                            return next;
                          });
                          setStatusMessage(
                            bundle.statusMessages.reordered
                              .replace('{name}', item.name)
                              .replace('{index}', String(targetIdx + 1)),
                          );
                        }}
                      >
                        <img draggable={false} src={item.url} alt={item.name} />
                        <span>{item.name}</span>
                      </div>
                    );
                  })
                : null}
            </div>

            <p id="status" role="status" aria-live="polite">
              {statusMessage}
            </p>
            <div className="intro-actions">
              <button
                className="button"
                id="resetButton"
                type="button"
                disabled={isBusyReading || isExporting}
                onClick={handleReset}
              >
                {bundle.resetButtonText}
              </button>
              <button
                className="button primary"
                id="exportButton"
                type="button"
                disabled={isBusyReading || isExporting}
                onClick={handleExport}
              >
                {isExporting ? bundle.statusMessages.generating : bundle.exportButtonText}
              </button>
            </div>
          </section>
        </form>

        <section className="intro-preview" id="preview" aria-label={bundle.previewRegionAria}>
          <canvas
            ref={canvasRef}
            id="cardCanvas"
            width={1080}
            height={1400}
            role="img"
            aria-label={canvasAriaLabel}
            data-lang-preserve=""
          >
            {bundle.canvasUnsupportedText}
          </canvas>
        </section>
      </div>

      {contextMenu && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={contextMenuRef}
              className="intro-image-menu"
              role="menu"
              aria-label={`${bundle.imageMenuAriaPrefix}${contextMenu.item.name}`}
              tabIndex={-1}
              style={{
                left: `${Math.min(Math.max(contextMenu.x, 8), Math.max(8, window.innerWidth - 180))}px`,
                top: `${Math.min(Math.max(contextMenu.y, 8), Math.max(8, window.innerHeight - 220))}px`,
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                event.preventDefault();
                const items = Array.from(
                  event.currentTarget.querySelectorAll('button'),
                ) as HTMLButtonElement[];
                if (!items.length) return;
                const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
                const nextIdx =
                  currentIdx === -1
                    ? event.key === 'ArrowDown'
                      ? 0
                      : items.length - 1
                    : (currentIdx + (event.key === 'ArrowDown' ? 1 : items.length - 1)) %
                      items.length;
                items[nextIdx]?.focus();
              }}
            >
              {imageLayout === 'manual' ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      setContextMenu(null);
                      stackImage(targetItem, images.length - 1, bundle.statusMessages.labelBringToFront);
                    }}
                  >
                    {bundle.menuActions.bringToFront}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      const idx = images.indexOf(targetItem);
                      setContextMenu(null);
                      stackImage(targetItem, idx + 1, bundle.statusMessages.labelBringForward);
                    }}
                  >
                    {bundle.menuActions.bringForward}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      const idx = images.indexOf(targetItem);
                      setContextMenu(null);
                      stackImage(targetItem, idx - 1, bundle.statusMessages.labelSendBackward);
                    }}
                  >
                    {bundle.menuActions.sendBackward}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      setContextMenu(null);
                      stackImage(targetItem, 0, bundle.statusMessages.labelSendToBack);
                    }}
                  >
                    {bundle.menuActions.sendToBack}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      setContextMenu(null);
                      moveImageInList(targetItem, -1);
                    }}
                  >
                    {bundle.menuActions.movePrev}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const targetItem = contextMenu.item;
                      setContextMenu(null);
                      moveImageInList(targetItem, 1);
                    }}
                  >
                    {bundle.menuActions.moveNext}
                  </button>
                </>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const targetItem = contextMenu.item;
                  setContextMenu(null);
                  removeImageItem(targetItem);
                }}
              >
                {bundle.menuActions.remove}
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
