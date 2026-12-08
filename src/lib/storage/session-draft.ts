import { removeLocalStorage } from './local';

/**
 * 判断当前页面进入方式是否为浏览器刷新（reload）。
 * 仅在刷新时保留暂存答案/草稿；返回主页、链接进入或前进后退恢复均清空。
 */
export function isPageReload(): boolean {
  if (typeof window === 'undefined' || typeof performance === 'undefined') return false;
  const entries = performance.getEntriesByType?.('navigation') as
    | PerformanceNavigationTiming[]
    | undefined;
  if (entries && entries.length > 0) {
    return entries[0].type === 'reload';
  }
  const legacyNav = (performance as Performance & { navigation?: { type: number } }).navigation;
  return Boolean(legacyNav && legacyNav.type === 1);
}

/**
 * 清理 sessionStorage 暂存与历史遗留的 localStorage 键。
 */
export function clearSessionDraft(
  storageKey: string,
  options: { includeSession?: boolean; legacyLocalKeys?: readonly string[] } = {},
): void {
  const { includeSession = true, legacyLocalKeys = [] } = options;
  if (typeof window === 'undefined' || !storageKey) return;
  removeLocalStorage(storageKey);
  for (const legacyKey of legacyLocalKeys) {
    removeLocalStorage(legacyKey);
  }
  if (includeSession) {
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // 存储不可用时忽略
    }
  }
}

/**
 * 初始化读取仅刷新保留的 sessionStorage 草稿；非刷新进入会立即清除。
 */
export function loadReloadOnlyDraft<T>(
  storageKey: string,
  legacyLocalKeys: readonly string[] = [],
): T | null {
  if (typeof window === 'undefined' || !storageKey) return null;
  const reload = isPageReload();
  clearSessionDraft(storageKey, { includeSession: !reload, legacyLocalKeys });
  if (!reload) return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    clearSessionDraft(storageKey, { includeSession: true, legacyLocalKeys });
    return null;
  }
}

export function saveSessionDraft(storageKey: string, value: unknown): void {
  if (typeof window === 'undefined' || !storageKey) return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // 存储不可用时仅失去刷新恢复能力，不阻断交互
  }
}

/**
 * 监听 bfcache（pageshow persisted）：若从往返缓存恢复，则清空草稿并重载页面，确保空白状态。
 */
export function bindBfcacheReset(
  storageKey: string,
  legacyLocalKeys: readonly string[] = [],
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    clearSessionDraft(storageKey, { includeSession: true, legacyLocalKeys });
    window.location.reload();
  };
  window.addEventListener('pageshow', handler);
  return () => window.removeEventListener('pageshow', handler);
}
