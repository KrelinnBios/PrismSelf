import { STORAGE_KEYS, VIBECAFE_TELEMETRY } from '@/config/site';
import type { Locale } from '@/i18n/types';

const CHROME_COPY: Record<
  Locale,
  {
    themeLightLabel: string;
    themeDarkLabel: string;
    themeLightAria: string;
    themeDarkAria: string;
    deviceTipTitle: string;
    deviceTipText: string;
    deviceTipConfirm: string;
    scrollbarAria: string;
  }
> = {
  'zh-Hans': {
    themeLightLabel: '浅色',
    themeDarkLabel: '深色',
    themeLightAria: '浅色模式，点击切换到深色',
    themeDarkAria: '深色模式，点击切换到浅色',
    deviceTipTitle: '电脑端体验更佳',
    deviceTipText:
      'PrismSelf 在电脑端阅读与操作体验更佳，手机端也可正常使用，但部分页面的显示与交互可能受限。',
    deviceTipConfirm: '我知道了',
    scrollbarAria: '页面滚动条',
  },
  'zh-Hant': {
    themeLightLabel: '淺色',
    themeDarkLabel: '深色',
    themeLightAria: '淺色模式，點擊切換到深色',
    themeDarkAria: '深色模式，點擊切換到淺色',
    deviceTipTitle: '電腦端體驗更佳',
    deviceTipText:
      'PrismSelf 在電腦端閱讀與操作體驗更佳，手機端也可正常使用，但部分頁面的顯示與交互可能受限。',
    deviceTipConfirm: '我知道了',
    scrollbarAria: '頁面滾動條',
  },
};

function currentLocale(): Locale {
  return document.documentElement.lang === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans';
}

function getStoredTheme(): 'light' | 'dark' | null {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.theme);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getCurrentTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function syncThemeColor(theme: 'light' | 'dark'): void {
  if (!document.body?.classList.contains('home-page')) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f141a' : '#f7f9fb');
}

function renderThemeToggle(button: HTMLElement, theme: 'light' | 'dark'): void {
  const copy = CHROME_COPY[currentLocale()];
  button.setAttribute('aria-label', theme === 'dark' ? copy.themeDarkAria : copy.themeLightAria);
  button.innerHTML =
    theme === 'dark'
      ? `<span class="header-link-mark" aria-hidden="true">☾</span>${copy.themeDarkLabel}`
      : `<span class="header-link-mark" aria-hidden="true">☀</span>${copy.themeLightLabel}`;
}

function applyTheme(theme: 'light' | 'dark', persist: boolean): void {
  document.documentElement.setAttribute('data-theme', theme);
  syncThemeColor(theme);
  const btn = document.getElementById('themeToggle');
  if (btn) renderThemeToggle(btn, theme);
  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // 存储受限时忽略
    }
  }
}

function initThemeController(): void {
  syncThemeColor(getCurrentTheme());
  const btn = document.getElementById('themeToggle');
  if (btn && !btn.hasAttribute('data-theme-bound')) {
    btn.setAttribute('data-theme-bound', '');
    renderThemeToggle(btn, getCurrentTheme());
    btn.addEventListener('click', () => {
      applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', (e) => {
      if (!getStoredTheme()) applyTheme(e.matches ? 'dark' : 'light', false);
    });
  }
}

function initSupportDialog(): void {
  let lastTrigger: HTMLElement | null = null;
  const getDialog = () => document.getElementById('prismSupportDialog') as HTMLDialogElement | null;

  const closeDialog = (dialog: HTMLDialogElement | null) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      lastTrigger?.focus?.();
      lastTrigger = null;
    }
  };

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const openTrigger = target?.closest?.('[data-prism-support-open]') as HTMLElement | null;
    if (openTrigger) {
      const dialog = getDialog();
      if (!dialog || dialog.open) return;
      lastTrigger = openTrigger;
      dialog.querySelector('[data-prism-support-qr]')?.removeAttribute('open');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      return;
    }

    const closeTrigger = target?.closest?.('[data-prism-support-close]');
    if (closeTrigger) {
      closeDialog(getDialog());
      return;
    }

    const dialog = getDialog();
    if (dialog && event.target === dialog) {
      closeDialog(dialog);
    }
  });

  const dialog = getDialog();
  dialog?.addEventListener('close', () => {
    lastTrigger?.focus?.();
    lastTrigger = null;
  });
}

function initDeviceTip(): void {
  if (!window.matchMedia?.('(hover: none) and (pointer: coarse)').matches) return;
  const screenObj = window.screen;
  if (Math.min(screenObj?.width || Infinity, screenObj?.height || Infinity) >= 768) return;
  try {
    if (window.sessionStorage.getItem(STORAGE_KEYS.deviceTipShown) === '1') return;
  } catch {
    // 忽略
  }
  if (document.getElementById('prismDeviceDialog')) return;

  const copy = CHROME_COPY[currentLocale()];
  const dialog = document.createElement('dialog');
  dialog.id = 'prismDeviceDialog';
  dialog.className = 'prism-support-dialog prism-device-dialog';
  dialog.setAttribute('aria-labelledby', 'prismDeviceDialogTitle');
  dialog.setAttribute('aria-describedby', 'prismDeviceDialogText');
  dialog.tabIndex = -1;
  dialog.innerHTML = `
    <div class="prism-support-dialog-inner">
      <div class="prism-support-dialog-header">
        <h2 id="prismDeviceDialogTitle">${copy.deviceTipTitle}</h2>
        <p id="prismDeviceDialogText">${copy.deviceTipText}</p>
      </div>
      <div class="prism-device-actions">
        <button class="prism-device-confirm" type="button">${copy.deviceTipConfirm}</button>
      </div>
    </div>`;
  document.body.appendChild(dialog);

  const close = () => {
    if (typeof dialog.close === 'function') dialog.close();
    dialog.remove();
  };
  dialog.querySelector('.prism-device-confirm')?.addEventListener('click', close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.deviceTipShown, '1');
  } catch {
    // 忽略
  }
  dialog.focus();
}

function initOverlayScrollbar(): void {
  if (window.matchMedia?.('(forced-colors: active)').matches) return;
  if (!document.body || document.getElementById('prismOverlayThumb')) return;

  const thumb = document.createElement('div');
  thumb.id = 'prismOverlayThumb';
  thumb.className = 'prism-overlay-thumb';
  thumb.hidden = true;
  thumb.tabIndex = 0;
  thumb.setAttribute('role', 'scrollbar');
  thumb.setAttribute('aria-orientation', 'vertical');
  thumb.setAttribute('aria-label', CHROME_COPY[currentLocale()].scrollbarAria);
  thumb.setAttribute('aria-valuemin', '0');
  thumb.setAttribute('aria-valuemax', '100');
  thumb.setAttribute('aria-valuenow', '0');
  document.body.appendChild(thumb);
  document.documentElement.classList.add('prism-overlay-scrollbar');

  let dragging = false;
  let dragOffset = 0;
  let pending = false;
  const isTouch = Boolean(
    window.matchMedia?.('(hover: none)').matches ||
      window.matchMedia?.('(pointer: coarse)').matches,
  );
  let scrollTimer: ReturnType<typeof setTimeout> | null = null;
  let thumbVisible = false;

  const metrics = () => {
    const se = document.scrollingElement || document.documentElement;
    const view = se.clientHeight;
    const scroll = se.scrollHeight;
    return { se, view, scroll, max: Math.max(0, scroll - view) };
  };

  const update = () => {
    const m = metrics();
    if (m.max <= 0) {
      thumb.hidden = true;
      thumb.setAttribute('aria-valuenow', '0');
      return;
    }
    const thumbH = Math.max(24, Math.round((m.view / m.scroll) * m.view));
    const track = Math.max(1, m.view - thumbH);
    const top = (m.se.scrollTop / m.max) * track;
    thumb.hidden = isTouch && !dragging ? !thumbVisible : false;
    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translateY(${top}px)`;
    thumb.setAttribute('aria-valuenow', String(Math.round((m.se.scrollTop / m.max) * 100)));
  };

  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      update();
    });
  };

  const showThumb = () => {
    if (!isTouch) return;
    thumbVisible = true;
    if (scrollTimer) clearTimeout(scrollTimer);
    schedule();
    scrollTimer = setTimeout(() => {
      thumbVisible = false;
      schedule();
    }, 500);
  };

  const endDrag = (e?: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    thumb.classList.remove('is-dragging');
    document.documentElement.classList.remove('is-scrollbar-dragging');
    if (e && e.pointerId != null) {
      try {
        thumb.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  thumb.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    thumb.classList.add('is-dragging');
    document.documentElement.classList.add('is-scrollbar-dragging');
    dragOffset = e.clientY - thumb.getBoundingClientRect().top;
    thumb.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const m = metrics();
    const track = m.view - thumb.offsetHeight;
    if (track <= 0) return;
    const y = Math.max(0, Math.min(track, e.clientY - dragOffset));
    m.se.scrollTop = (y / track) * m.max;
  });
  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);
  thumb.addEventListener('lostpointercapture', endDrag);

  thumb.addEventListener('keydown', (e) => {
    const m = metrics();
    const map: Record<string, number> = {
      ArrowDown: m.se.scrollTop + 40,
      ArrowUp: m.se.scrollTop - 40,
      PageDown: m.se.scrollTop + m.view * 0.9,
      PageUp: m.se.scrollTop - m.view * 0.9,
      Home: 0,
      End: m.max,
    };
    if (!(e.key in map)) return;
    m.se.scrollTop = map[e.key];
    e.preventDefault();
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('scroll', showThumb, { passive: true });
  window.addEventListener('touchmove', showThumb, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(schedule);
    ro.observe(document.documentElement);
    ro.observe(document.body);
  }
  schedule();
}

function initTelemetry(): void {
  const host = window.location.hostname;
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host === '' ||
    window.location.protocol === 'file:';
  if (isLocal) return;

  const dnt =
    navigator.doNotTrack === '1' ||
    (window as Window & { doNotTrack?: string }).doNotTrack === '1';
  const gpc = Boolean(
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl,
  );
  if (dnt || gpc) return;

  const script = document.createElement('script');
  script.defer = true;
  script.src = VIBECAFE_TELEMETRY.scriptUrl;
  script.setAttribute('data-vc-product-id', VIBECAFE_TELEMETRY.productId);
  script.setAttribute('data-vc-auth-key', VIBECAFE_TELEMETRY.authKey);
  script.onerror = () => {
    // 静默忽略遥测加载失败
  };
  (document.head || document.documentElement).appendChild(script);
}

function initLanguagePersistence(): void {
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const link = target?.closest('#languageToggle') as HTMLAnchorElement | null;
    if (!link || event.defaultPrevented) return;
    const nextLocale: Locale = currentLocale() === 'zh-Hant' ? 'zh-Hans' : 'zh-Hant';
    try {
      window.localStorage.setItem(STORAGE_KEYS.locale, nextLocale);
    } catch {
      // ignore storage failure
    }
    try {
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${STORAGE_KEYS.locale}=${nextLocale}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    } catch {
      // ignore cookie failure
    }
  });
}

function initChrome(): void {
  initThemeController();
  initLanguagePersistence();
  initSupportDialog();
  initDeviceTip();
  initOverlayScrollbar();
  initTelemetry();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChrome, { once: true });
} else {
  initChrome();
}

if (!document.documentElement.getAttribute('data-theme')) {
  document.documentElement.setAttribute('data-theme', getStoredTheme() || getSystemTheme());
}
