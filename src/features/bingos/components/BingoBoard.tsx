import { useEffect, useRef, useState } from 'react';
import { canvasToBlob, captureDesktopResult, triggerBlobDownload } from '@/lib/export/canvas';
import { readLocalJson, removeLocalStorage, writeLocalJson } from '@/lib/storage/local';
import type { BingoBoardCopy, BingoDefinition } from '../types';

const LEVELS = [0, 25, 50, 75, 100] as const;
type BingoLevel = (typeof LEVELS)[number];

interface BingoBoardProps {
  definition: BingoDefinition;
  copy: BingoBoardCopy;
}

function normalizeLevel(value: unknown): BingoLevel {
  if (typeof value !== 'number' && typeof value !== 'string') return 0;
  const level = typeof value === 'number' ? value : parseInt(value, 10);
  return (LEVELS as readonly number[]).includes(level) ? (level as BingoLevel) : 0;
}

function stepLevel(current: BingoLevel, reverse: boolean): BingoLevel {
  const idx = LEVELS.indexOf(current);
  const offset = reverse ? LEVELS.length - 1 : 1;
  return LEVELS[(Math.max(idx, 0) + offset) % LEVELS.length];
}

function splitItem(rawText: string): { emoji: string; text: string } {
  const spaceIndex = rawText.indexOf(' ');
  if (spaceIndex === -1) {
    return { emoji: rawText.slice(0, 2), text: rawText.slice(2) };
  }
  return {
    emoji: rawText.slice(0, spaceIndex).trim(),
    text: rawText.slice(spaceIndex + 1).trim(),
  };
}

function createInitialState(definition: BingoDefinition): Record<string, BingoLevel[]> {
  const state: Record<string, BingoLevel[]> = {};
  for (const sec of definition.sections) {
    const items = definition.items[sec.id] ?? [];
    state[sec.id] = items.map(() => 0);
  }
  return state;
}

export default function BingoBoard({ definition, copy }: BingoBoardProps) {
  const [levelsBySection, setLevelsBySection] = useState<Record<string, BingoLevel[]>>(() =>
    createInitialState(definition),
  );
  const [hydrated, setHydrated] = useState(false);
  const [exporting, setExporting] = useState(false);
  const boardRef = useRef<HTMLDivElement | null>(null);

  // Hydrate saved levels from localStorage after mount
  useEffect(() => {
    const saved = readLocalJson<Record<string, unknown> | null>(definition.storageKey, null);
    const next = createInitialState(definition);
    for (const sec of definition.sections) {
      const items = definition.items[sec.id] ?? [];
      const savedSec = saved?.[sec.id];
      if (Array.isArray(savedSec)) {
        next[sec.id] = items.map((_, index) => normalizeLevel(savedSec[index]));
      }
    }
    setLevelsBySection(next);
    setHydrated(true);
  }, [definition]);

  const persist = (nextState: Record<string, BingoLevel[]>) => {
    let hasAny = false;
    const payload: Record<string, number[]> = {};
    for (const sec of definition.sections) {
      const arr = nextState[sec.id] ?? [];
      if (arr.some((lvl) => lvl > 0)) hasAny = true;
      payload[sec.id] = [...arr];
    }
    if (hasAny) {
      writeLocalJson(definition.storageKey, payload);
    } else {
      removeLocalStorage(definition.storageKey);
    }
  };

  const updateCell = (sectionId: string, index: number, nextLevel: BingoLevel) => {
    setLevelsBySection((prev) => {
      const arr = [...(prev[sectionId] ?? [])];
      arr[index] = nextLevel;
      const next = { ...prev, [sectionId]: arr };
      if (hydrated) persist(next);
      return next;
    });
  };

  const handleReset = () => {
    const hasAny = definition.sections.some((sec) =>
      (levelsBySection[sec.id] ?? []).some((lvl) => lvl > 0),
    );
    if (hasAny && !window.confirm(copy.resetConfirm)) return;
    const reset = createInitialState(definition);
    setLevelsBySection(reset);
    persist(reset);
  };

  const handleExport = async () => {
    const el = boardRef.current;
    if (!el || exporting) return;
    setExporting(true);
    try {
      const bg =
        getComputedStyle(document.body).backgroundColor ||
        getComputedStyle(document.documentElement).backgroundColor;
      const canvas = await captureDesktopResult(el, { backgroundColor: bg });
      const blob = await canvasToBlob(canvas);
      triggerBlobDownload(blob, `${definition.slug}.png`);
    } catch {
      window.alert(copy.exportFailed);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="page" id="bingoPageRoot" ref={boardRef}>
      <div className="header">
        <h1 dangerouslySetInnerHTML={{ __html: definition.titleHtml }} />
        <p className="sub">{definition.subtitle}</p>
      </div>

      <div className="tip" dangerouslySetInnerHTML={{ __html: definition.tipHtml }} />

      <div className="legend">
        {definition.legendLabels.map((item) => (
          <div className="legend-item" key={item.dotClass}>
            <div className={item.dotClass} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <div
        className="bingo-toolbar"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '10px',
          marginBottom: '24px',
        }}
      >
        <button
          className="reset-btn"
          id="resetBtn"
          type="button"
          style={{ margin: 0 }}
          onClick={handleReset}
        >
          {copy.resetButton}
        </button>
        <button
          className="reset-btn"
          id="exportBingoBtn"
          type="button"
          style={{ margin: 0 }}
          disabled={exporting}
          onClick={handleExport}
        >
          {exporting ? copy.exportingButton : copy.exportButton}
        </button>
      </div>

      <div id="sections-container">
        {definition.sections.map((sec) => {
          const itemsList = definition.items[sec.id] ?? [];
          const levels = levelsBySection[sec.id] ?? [];
          const total = levels.reduce<number>((sum, val) => sum + val, 0);
          const percent = itemsList.length ? Math.round(total / itemsList.length) : 0;

          return (
            <section
              key={sec.id}
              className={`section ${sec.colorClass}`}
              aria-labelledby={`sec-title-${sec.id}`}
            >
              <div className="sec-head">
                <div className="sec-badge" aria-hidden="true">
                  {sec.id}
                </div>
                <div className="sec-info">
                  <h2 id={`sec-title-${sec.id}`}>{sec.title}</h2>
                  <p>{sec.subtitle}</p>
                </div>
                <div className="sec-stats">
                  <span>{copy.sectionStatLabel}</span>
                  <span className="sec-ratio" id={`stats-${sec.id}`}>
                    {percent}
                  </span>
                  <small>%</small>
                </div>
              </div>

              <div className="grid">
                {itemsList.map((rawText, idx) => {
                  const { emoji, text } = splitItem(rawText);
                  const level = levels[idx] ?? 0;
                  return (
                    <div
                      key={`${sec.id}-${idx}`}
                      className="cell"
                      role="button"
                      tabIndex={0}
                      data-section={sec.id}
                      data-level={String(level)}
                      data-text={text}
                      aria-label={`${text}，${copy.currentResonancePrefix} ${level}%`}
                      onClick={(e) => updateCell(sec.id, idx, stepLevel(level, e.shiftKey))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          updateCell(sec.id, idx, stepLevel(level, e.shiftKey));
                        } else if (e.key === 'Backspace' || e.key === 'Delete') {
                          e.preventDefault();
                          updateCell(sec.id, idx, 0);
                        }
                      }}
                    >
                      <div
                        className="ring"
                        aria-hidden="true"
                        data-label={level === 0 ? '0' : `${level}%`}
                      />
                      <div className="cell-icon" aria-hidden="true">
                        {emoji}
                      </div>
                      <div className="cell-text">{text}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="footer">
        <h4>{definition.footerTitle}</h4>
        <ul>
          {definition.footerItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
