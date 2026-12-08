// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readLocalJson,
  readLocalStorage,
  removeLocalStorage,
  writeLocalJson,
  writeLocalStorage,
} from '@/lib/storage/local';
import {
  clearSessionDraft,
  loadReloadOnlyDraft,
  saveSessionDraft,
} from '@/lib/storage/session-draft';

describe('Local & Session Storage Compatibility', () => {
  afterEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('reads and writes legacy localStorage keys transparently', () => {
    const bingoKey = 'bingo_aro_ace_spectrum_progress';
    const scaleKey = 'arosexual-spectrum-scale-answers';

    writeLocalJson(bingoKey, [25, 100, 0]);
    writeLocalStorage(scaleKey, JSON.stringify({ '0': 4, '1': 2 }));

    expect(readLocalJson<number[]>(bingoKey, [])).toEqual([25, 100, 0]);
    expect(JSON.parse(readLocalStorage(scaleKey) || '{}')).toEqual({ '0': 4, '1': 2 });

    removeLocalStorage(bingoKey);
    expect(readLocalStorage(bingoKey)).toBeNull();
  });

  it('returns fallback cleanly when localStorage JSON is malformed', () => {
    window.localStorage.setItem('broken-key', '{not-valid-json');
    expect(readLocalJson('broken-key', { ok: false })).toEqual({ ok: false });
  });

  it('restores reload-only session draft ONLY on reload navigations and clears on fresh visit', () => {
    const key = 'prismself-self-intro-card';
    saveSessionDraft(key, { fields: { nickname: '阿星' }, checks: ['palette=lilac'] });

    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type: 'navigate' } as PerformanceNavigationTiming,
    ]);
    expect(loadReloadOnlyDraft(key)).toBeNull();
    expect(window.sessionStorage.getItem(key)).toBeNull();

    saveSessionDraft(key, { fields: { nickname: '阿星' }, checks: ['palette=lilac'] });
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type: 'reload' } as PerformanceNavigationTiming,
    ]);
    expect(loadReloadOnlyDraft<{ fields: { nickname: string } }>(key)).toEqual({
      fields: { nickname: '阿星' },
      checks: ['palette=lilac'],
    });
  });

  it('clears both sessionStorage draft and legacy localStorage menu keys cleanly', () => {
    const sessionKey = 'prismself.relationship-needs-menu.v1';
    const legacyKey = 'prismself.relationship-needs-menu.legacy';
    window.sessionStorage.setItem(sessionKey, JSON.stringify({ profileName: 'test' }));
    window.localStorage.setItem(legacyKey, 'stale');

    clearSessionDraft(sessionKey, { includeSession: true, legacyLocalKeys: [legacyKey] });
    expect(window.sessionStorage.getItem(sessionKey)).toBeNull();
    expect(window.localStorage.getItem(legacyKey)).toBeNull();
  });
});
