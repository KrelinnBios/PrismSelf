import { useEffect, useMemo, useRef, useState } from 'react';
import type { CatalogCardView, CatalogSectionView, CategoryId } from '@/config/catalog';

interface HomeCatalogExplorerProps {
  sections: CatalogSectionView[];
  sidebarAria: string;
  emptyMessage: string;
}

function getScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined') return 'auto';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function renderCard(card: CatalogCardView, isHidden: boolean) {
  const hiddenCls = isHidden ? ' is-hidden' : '';
  const inner = (
    <>
      <span className={card.tagClass}>{card.cardTag}</span>
      <p className="card-title">{card.title}</p>
      <div className="card-meta">
        <span className="card-type">{card.cardType}</span>
        <span
          className={card.kind === 'link' ? 'card-arrow' : 'card-arrow diagonal'}
          aria-hidden="true"
        />
      </div>
    </>
  );

  if (card.kind === 'dialog') {
    return (
      <button
        key={card.id}
        className={`card ${card.cardColor}${hiddenCls}`}
        type="button"
        data-dialog-target={card.dialogTarget}
        aria-controls={card.dialogTarget}
      >
        {inner}
      </button>
    );
  }

  if (card.kind === 'external') {
    return (
      <a
        key={card.id}
        className={`card ${card.cardColor}${hiddenCls}`}
        href={card.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={card.ariaLabel}
      >
        {inner}
      </a>
    );
  }

  return (
    <a key={card.id} className={`card ${card.cardColor}${hiddenCls}`} href={card.href}>
      {inner}
    </a>
  );
}

export default function HomeCatalogExplorer({
  sections,
  sidebarAria,
  emptyMessage,
}: HomeCatalogExplorerProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId | null>(null);

  const sidebarRef = useRef<HTMLElement | null>(null);
  const sidebarScrollRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Partial<Record<CategoryId, HTMLElement | null>>>({});
  const buttonRefs = useRef<Partial<Record<CategoryId, HTMLButtonElement | null>>>({});
  const clickLockRef = useRef(false);
  const clickLockTimerRef = useRef<number | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const { visibleCardsByCategory, anyVisible } = useMemo(() => {
    const map = new Map<CategoryId, Set<string>>();
    let totalVisible = 0;

    for (const sec of sections) {
      const visibleIds = new Set<string>();
      for (const card of sec.cards) {
        if (!normalizedQuery || card.searchText.includes(normalizedQuery)) {
          visibleIds.add(card.id);
          totalVisible += 1;
        }
      }
      map.set(sec.category, visibleIds);
    }

    return {
      visibleCardsByCategory: map,
      anyVisible: totalVisible > 0,
    };
  }, [sections, normalizedQuery]);

  // Connect to #cardSearch inside HomeHeader.astro
  useEffect(() => {
    const searchEl = document.getElementById('cardSearch') as HTMLInputElement | null;
    if (!searchEl) return;
    const clearBtn = document.getElementById('cardSearchClear') as HTMLButtonElement | null;

    // Sync any pre-hydration typing
    if (searchEl.value) {
      setQuery(searchEl.value);
      if (searchEl.value.trim()) setActiveCategory(null);
    }

    const onInput = () => {
      const val = searchEl.value;
      setQuery(val);
      if (val.trim()) setActiveCategory(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        searchEl.value = '';
        setQuery('');
      }
    };

    const onClear = () => {
      searchEl.value = '';
      setQuery('');
      searchEl.focus();
    };

    searchEl.addEventListener('input', onInput);
    searchEl.addEventListener('keydown', onKeyDown);
    clearBtn?.addEventListener('click', onClear);
    return () => {
      searchEl.removeEventListener('input', onInput);
      searchEl.removeEventListener('keydown', onKeyDown);
      clearBtn?.removeEventListener('click', onClear);
    };
  }, []);

  useEffect(() => {
    const clearBtn = document.getElementById('cardSearchClear') as HTMLButtonElement | null;
    if (clearBtn) {
      clearBtn.hidden = query.length === 0;
    }
  }, [query]);

  // Scroll-spy for sidebar active state
  useEffect(() => {
    const updateSpy = () => {
      const isMobileBar = window.matchMedia('(max-width: 640px)').matches;
      const sidebar = sidebarRef.current;
      // The mobile bar sticks at top: 0. Measure that position independently
      // of the active category, including while searching or click-scrolling.
      sidebar?.toggleAttribute(
        'data-stuck',
        isMobileBar && Math.abs(sidebar.getBoundingClientRect().top) < 0.5,
      );
      if (clickLockRef.current || normalizedQuery.length > 0) return;

      const stickyH = isMobileBar && sidebar ? sidebar.offsetHeight : 0;
      const triggerY = Math.min((window.innerHeight * 2) / 5, 220) + stickyH + 12;

      let best: CategoryId | null = null;
      for (const sec of sections) {
        const el = sectionRefs.current[sec.category];
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerY + 1) {
          best = sec.category;
        }
      }

      const scrollEl = document.scrollingElement || document.documentElement;
      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      if (maxScroll > 0 && scrollEl.scrollTop >= maxScroll - 1 && sections.length > 0) {
        best = sections[sections.length - 1].category;
      }

      if (best) {
        setActiveCategory((prev) => (prev === best ? prev : best));
      } else {
        const firstEl = sections[0] ? sectionRefs.current[sections[0].category] : null;
        if (firstEl && firstEl.getBoundingClientRect().top > triggerY) {
          setActiveCategory(null);
        }
      }
    };

    let frame: number | null = null;
    const scheduleUpdate = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        updateSpy();
      });
    };

    document.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateSpy();
    return () => {
      document.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [sections, normalizedQuery]);

  // Keep active sidebar chip scrolled into view on mobile bar
  useEffect(() => {
    if (!activeCategory || !sidebarRef.current) return;
    const btn = buttonRefs.current[activeCategory];
    if (btn && typeof btn.scrollIntoView === 'function') {
      try {
        btn.scrollIntoView({ behavior: getScrollBehavior(), inline: 'center', block: 'nearest' });
      } catch {
        // ignore unsupported smooth scroll options
      }
    }
  }, [activeCategory]);

  // Mouse-only horizontal drag on mobile sidebar
  useEffect(() => {
    const scrollEl = sidebarScrollRef.current;
    const sidebarEl = sidebarRef.current;
    const dragEl =
      scrollEl && getComputedStyle(scrollEl).display !== 'contents' ? scrollEl : sidebarEl;
    if (!dragEl) return;

    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;

    const onDown = (e: MouseEvent) => {
      isDown = true;
      moved = false;
      startX = e.clientX;
      startScroll = dragEl.scrollLeft;
      dragEl.style.cursor = 'grabbing';
      dragEl.style.userSelect = 'none';
    };

    const onMove = (e: MouseEvent) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      if (moved) e.preventDefault();
      dragEl.scrollLeft = startScroll - dx;
    };

    const onUp = () => {
      if (!isDown) return;
      isDown = false;
      dragEl.style.cursor = '';
      dragEl.style.userSelect = '';
      if (moved) {
        const suppressClick = (ev: Event) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        dragEl.addEventListener('click', suppressClick, { capture: true, once: true });
        window.setTimeout(
          () => dragEl.removeEventListener('click', suppressClick, { capture: true }),
          0,
        );
      }
    };

    dragEl.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    return () => {
      dragEl.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleCategoryClick = (category: CategoryId) => {
    const isActive = activeCategory === category;

    // Clear active keyword filter before navigating categories
    const searchEl = document.getElementById('cardSearch') as HTMLInputElement | null;
    if (searchEl && searchEl.value) {
      searchEl.value = '';
      setQuery('');
    }

    if (isActive) {
      setActiveCategory(null);
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      return;
    }

    setActiveCategory(category);
    clickLockRef.current = true;
    if (clickLockTimerRef.current) window.clearTimeout(clickLockTimerRef.current);
    clickLockTimerRef.current = window.setTimeout(() => {
      clickLockRef.current = false;
    }, 800);

    // 等待搜索筛选解除后再测量，隐藏的分类没有布局位置。
    requestAnimationFrame(() => {
      const target = sectionRefs.current[category];
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const isMobileBar = window.matchMedia('(max-width: 640px)').matches;
      const stickyH = isMobileBar && sidebarRef.current ? sidebarRef.current.offsetHeight : 0;
      const top =
        rect.top + window.scrollY - Math.min((window.innerHeight * 2) / 5, 220) - stickyH - 12;
      window.scrollTo({ top, behavior: getScrollBehavior() });
    });
  };

  return (
    <div className="layout">
      <div className={`search-empty-wrap${!anyVisible && normalizedQuery !== '' ? ' is-visible' : ''}`}>
        <p className="search-empty" id="searchEmpty">
          {emptyMessage}
        </p>
      </div>

      <nav className="sidebar" ref={sidebarRef} aria-label={sidebarAria}>
        <div className="sidebar-scroll" ref={sidebarScrollRef}>
          {sections.map((sec) => (
            <button
              key={sec.category}
              ref={(el) => {
                buttonRefs.current[sec.category] = el;
              }}
              className="stat"
              type="button"
              data-filter={sec.category}
              aria-pressed={activeCategory === sec.category ? 'true' : 'false'}
              onClick={() => handleCategoryClick(sec.category)}
            >
              <div className="stat-num">{sec.countNum}</div>
              <div className="stat-label">{sec.sidebarLabel}</div>
            </button>
          ))}
        </div>
      </nav>

      <main>
        {sections.map((sec) => {
          const visibleSet = visibleCardsByCategory.get(sec.category);
          const sectionHidden = normalizedQuery !== '' && (!visibleSet || visibleSet.size === 0);

          return (
            <section
              key={sec.category}
              ref={(el) => {
                sectionRefs.current[sec.category] = el;
              }}
              className={`section${sectionHidden ? ' is-hidden' : ''}`}
              data-category={sec.category}
            >
              <div className="section-header">
                <div className={`section-icon ${sec.iconClass}`}>{sec.icon}</div>
                <h2 className="section-title">{sec.sectionTitle}</h2>
                <span className="section-count">{sec.countText}</span>
              </div>
              <div className="card-grid">
                {sec.cards.map((card) => {
                  const isHidden = normalizedQuery !== '' && !(visibleSet?.has(card.id) ?? false);
                  return renderCard(card, isHidden);
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
