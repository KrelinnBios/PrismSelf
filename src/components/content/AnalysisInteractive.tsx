import { useEffect, useRef, useState } from 'react';

export interface AnalysisDetailSection {
  h: string;
  p: string;
}

export interface AnalysisDetailEntry {
  title: string;
  en?: string;
  lv: string;
  badge: string;
  sections: AnalysisDetailSection[];
}

interface Props {
  tableId: string;
  details: Record<string, AnalysisDetailEntry>;
  closeModalAria: string;
}

export function AnalysisInteractive({ tableId, details, closeModalAria }: Props) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const modalBoxRef = useRef<HTMLDivElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const activeDetail = activeKey ? details[activeKey] : null;

  useEffect(() => {
    // 1. Initialize .controls drag scroll and centering
    const controlsList = Array.from(document.querySelectorAll('.controls')) as HTMLElement[];
    const toggleCentered = (el: HTMLElement) => {
      const overflow = el.scrollWidth - el.clientWidth > 2;
      el.classList.toggle('centered', !overflow);
    };
    const cleanupDrag: Array<() => void> = [];

    controlsList.forEach((el) => {
      toggleCentered(el);
      el.querySelectorAll('button, a').forEach((btn) => {
        (btn as HTMLElement).style.touchAction = 'manipulation';
      });
      let isDown = false;
      let startX = 0;
      let startScroll = 0;
      const onDown = (e: MouseEvent) => {
        if ((e.target as Element)?.closest?.('.filter-btn, button, a, [role="button"]')) return;
        if (el.classList.contains('centered') || e.button !== 0) return;
        isDown = true;
        startX = e.clientX;
        startScroll = el.scrollLeft;
        el.style.userSelect = 'none';
      };
      const onMove = (e: MouseEvent) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 8) {
          e.preventDefault();
          el.scrollLeft = startScroll - dx;
        }
      };
      const onUp = () => {
        if (!isDown) return;
        isDown = false;
        el.style.userSelect = '';
      };
      el.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove, { passive: false });
      window.addEventListener('mouseup', onUp);
      window.addEventListener('mouseleave', onUp);
      cleanupDrag.push(() => {
        el.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('mouseleave', onUp);
      });
    });

    const onResize = () => controlsList.forEach(toggleCentered);
    window.addEventListener('resize', onResize);

    // 2. Bind filter buttons
    const table = document.getElementById(tableId);
    const rows = Array.from(table?.querySelectorAll('tbody tr') || []) as HTMLTableRowElement[];
    const filterBtns = Array.from(
      document.querySelectorAll('.controls .filter-btn'),
    ) as HTMLButtonElement[];

    // Ensure data-label attributes on cells match table headers
    const headers = Array.from(table?.querySelectorAll('thead th') || []).map(
      (th) => th.textContent?.trim() || '',
    );
    rows.forEach((row) => {
      row.querySelectorAll('td').forEach((td, idx) => {
        if (!td.hasAttribute('data-label') && headers[idx]) {
          td.setAttribute('data-label', headers[idx]);
        }
      });
    });

    const handleFilterClick = (btn: HTMLButtonElement) => {
      const cat = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      rows.forEach((row) => {
        const show = cat === 'all' || row.getAttribute('data-type') === cat;
        row.classList.toggle('row-hidden', !show);
      });
    };

    const filterHandlers = filterBtns.map((btn) => {
      const fn = () => handleFilterClick(btn);
      btn.addEventListener('click', fn);
      return { btn, fn };
    });

    // 3. Bind table detail triggers
    const tbody = table?.querySelector('tbody');
    const openDetailFromEl = (trigger: HTMLElement | null) => {
      const key = trigger?.dataset.detailKey;
      if (!key || !details[key]) return;
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      setActiveKey(key);
    };

    const onTbodyClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('a')) return;
      const btn = target?.closest?.('.detail-btn[data-detail-key]') as HTMLElement | null;
      if (btn) {
        event.stopPropagation();
        openDetailFromEl(btn);
        return;
      }
      const cell = target?.closest?.('td[data-detail-key]') as HTMLElement | null;
      if (cell) openDetailFromEl(cell);
    };
    tbody?.addEventListener('click', onTbodyClick);

    // 4. Reference reveal & highlight
    let activeReference: HTMLElement | null = null;
    const clearReference = () => {
      if (!activeReference) return;
      activeReference.classList.remove('reference-highlight');
      if (document.activeElement === activeReference) activeReference.blur();
      activeReference = null;
    };

    const revealReference = (hash: string) => {
      clearReference();
      if (!/^#ref-\d+$/.test(hash)) return;
      const reference = document.getElementById(hash.slice(1));
      const list = reference?.closest('.references details') as HTMLDetailsElement | null;
      if (!reference || !list) return;
      list.open = true;
      reference.classList.add('reference-highlight');
      activeReference = reference;
      requestAnimationFrame(() => {
        if (activeReference !== reference) return;
        reference.tabIndex = -1;
        reference.focus({ preventScroll: true });
        reference.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    };

    const onDocClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      const target = event.target as Element | null;
      const link = target?.closest?.('a[href^="#ref-"]') as HTMLAnchorElement | null;
      if (link) {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
          clearReference();
          return;
        }
        setActiveKey(null);
        const href = link.getAttribute('href');
        if (href) revealReference(href);
        return;
      }
      clearReference();
    };

    const onHashChange = () => revealReference(window.location.hash);
    document.addEventListener('click', onDocClick);
    window.addEventListener('hashchange', onHashChange);
    if (window.location.hash) revealReference(window.location.hash);

    return () => {
      cleanupDrag.forEach((fn) => fn());
      window.removeEventListener('resize', onResize);
      filterHandlers.forEach(({ btn, fn }) => btn.removeEventListener('click', fn));
      tbody?.removeEventListener('click', onTbodyClick);
      document.removeEventListener('click', onDocClick);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [tableId, details]);

  // Modal focus & keyboard Escape / Tab trap
  useEffect(() => {
    if (!activeDetail) {
      const target = returnFocusRef.current;
      returnFocusRef.current = null;
      if (target && target.isConnected) {
        target.focus({ preventScroll: true });
      }
      return;
    }

    const box = modalBoxRef.current;
    if (box) {
      box.scrollTop = 0;
      box.focus({ preventScroll: true });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveKey(null);
        return;
      }
      if (event.key !== 'Tab' || !box) return;
      const focusables = Array.from(
        box.querySelectorAll(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ) as HTMLElement[];
      if (!focusables.length) {
        event.preventDefault();
        box.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === box)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeDetail]);

  return (
    <div
      className={`modal-bg${activeDetail ? ' open' : ''}`}
      id="modal"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveKey(null);
      }}
    >
      <div
        className="modal-box"
        id="modalBox"
        ref={modalBoxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={activeDetail ? 'modalTitle' : undefined}
        tabIndex={-1}
      >
        <button
          className="modal-close"
          type="button"
          onClick={() => setActiveKey(null)}
          aria-label={closeModalAria}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18"></path>
          </svg>
        </button>
        <div id="modalContent">
          {activeDetail && (
            <>
              <div className="modal-title" id="modalTitle">
                {activeDetail.title}
              </div>
              <div className="modal-subtitle">
                {activeDetail.en && (
                  <>
                    <span>{activeDetail.en}</span>
                    {' \u00A0|\u00A0 '}
                  </>
                )}
                <span
                  className={`badge ${activeDetail.lv}`}
                  style={{ fontSize: '12px', padding: '2px 12px' }}
                >
                  <span className="badge-dot"></span>
                  {activeDetail.badge}
                </span>
              </div>
              {activeDetail.sections.map((sec, idx) => (
                <div className="modal-section" key={idx}>
                  <h4>{sec.h}</h4>
                  <p dangerouslySetInnerHTML={{ __html: sec.p }} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
