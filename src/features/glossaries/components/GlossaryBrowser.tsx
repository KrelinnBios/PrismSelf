import { useEffect, useMemo, useRef, useState } from 'react';

export interface GlossaryCategory {
  key: string;
  name: string;
  intro: string;
}

export interface GlossaryTermItem {
  id: string;
  zh: string;
  en: string;
  aliases: string;
  aliasesList: string[];
  cat: string;
  cardTag?: string;
  tagName: string;
  desc: string;
  note: string;
  related: string[];
  /** 预构建的简繁双通检索文本（仅小写入库，避免在浏览器引入 opencc-js） */
  searchZh: string;
  searchEn: string;
  searchAliases: string[];
  searchBody: string;
  searchAll: string;
}

export interface GlossaryBrowserLabels {
  allFilter: string;
  searchPlaceholder: string;
  searchAria: string;
  clearSearchAria: string;
  filtersAria: string;
  sectionTitle: string;
  resultsUnit: string;
  emptyState: string;
  aliasesPrefix: string;
  relatedPrefix: string;
}

interface Props {
  categories: GlossaryCategory[];
  terms: GlossaryTermItem[];
  labels: GlossaryBrowserLabels;
}

function normalize(val: string): string {
  return String(val || '').toLowerCase().trim();
}

function matchRank(term: GlossaryTermItem, q: string): number {
  if (!q) return 999;
  if (
    term.searchZh.split(' ').includes(q) ||
    term.searchEn === q ||
    term.searchAliases.some((a) => a === q)
  ) {
    return 0;
  }
  if (
    term.searchZh.split(' ').some((w) => w.startsWith(q)) ||
    term.searchEn.startsWith(q) ||
    term.searchAliases.some((a) => a.startsWith(q))
  ) {
    return 1;
  }
  if (
    term.searchZh.includes(q) ||
    term.searchEn.includes(q) ||
    term.searchAliases.some((a) => a.includes(q))
  ) {
    return 2;
  }
  if (term.searchBody.includes(q)) return 3;
  return 9;
}

export function GlossaryBrowser({ categories, terms, labels }: Props) {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<string>('all');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const termById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.key === activeCat) || null,
    [categories, activeCat],
  );

  const visibleTerms = useMemo(() => {
    const q = normalize(query);
    const filtered = terms
      .map((term, index) => ({ term, index }))
      .filter(({ term }) => {
        const inCat = activeCat === 'all' || term.cat === activeCat;
        if (!inCat) return false;
        if (!q) return true;
        return term.searchAll.includes(q);
      });

    if (q) {
      filtered.sort((a, b) => {
        const diff = matchRank(a.term, q) - matchRank(b.term, q);
        if (diff !== 0) return diff;
        return a.index - b.index;
      });
    }
    return filtered.map((item) => item.term);
  }, [terms, activeCat, query]);

  const jumpToTerm = (id: string) => {
    const targetTerm = termById.get(id);
    if (!targetTerm) return;
    // 若当前筛选隐藏了目标术语，切回全部并清空搜索
    if (
      (activeCat !== 'all' && targetTerm.cat !== activeCat) ||
      (query && !targetTerm.searchAll.includes(normalize(query)))
    ) {
      setActiveCat('all');
      setQuery('');
    }
    setHighlightedId(id);
    if (window.history?.replaceState) {
      window.history.replaceState(null, '', `#term-${id}`);
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(`term-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
    });
  };

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#term-')) return;
      let id: string;
      try {
        id = decodeURIComponent(hash.slice('#term-'.length));
      } catch {
        // 忽略损坏的定位链接，保留当前检索结果。
        return;
      }
      if (termById.has(id)) {
        setActiveCat('all');
        setQuery('');
        setHighlightedId(id);
        requestAnimationFrame(() => {
          document.getElementById(`term-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [termById]);

  return (
    <>
      <div className="tools">
        <div className="search-field">
          <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 20.3l-5.6-5.6a7.5 7.5 0 10-1.4 1.4l5.6 5.6 1.4-1.4zM5 10.5a5.5 5.5 0 1111 0 5.5 5.5 0 01-11 0z" />
          </svg>
          <input
            ref={searchInputRef}
            id="searchInput"
            className="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            aria-label={labels.searchAria}
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label={labels.clearSearchAria}
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
        <div className="filters" aria-label={labels.filtersAria}>
          <button
            className="filter"
            type="button"
            data-filter="all"
            aria-pressed={activeCat === 'all' ? 'true' : 'false'}
            onClick={() => setActiveCat('all')}
          >
            {labels.allFilter}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.key}
              className="filter"
              type="button"
              data-filter={cat.key}
              aria-pressed={activeCat === cat.key ? 'true' : 'false'}
              onClick={() => setActiveCat(cat.key)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="results-meta">
        <h2 id="glossary-title">{labels.sectionTitle}</h2>
        <span id="resultCount" aria-live="polite">
          {`${visibleTerms.length} ${labels.resultsUnit}`}
        </span>
      </div>

      {activeCategoryObj && activeCategoryObj.intro && (
        <div id="categoryIntro" className="notice">
          <b>{activeCategoryObj.name}</b>：{activeCategoryObj.intro}
        </div>
      )}

      <div id="termGrid" className="term-grid">
        {visibleTerms.map((term) => {
          const tagClass = term.cardTag || term.cat;
          const isHighlighted = highlightedId === term.id;
          return (
            <article
              key={term.id}
              id={`term-${term.id}`}
              tabIndex={-1}
              className={`term-card${isHighlighted ? ' term-card--highlighted' : ''}`}
              data-category={term.cat}
            >
              <div className="term-head">
                <h3 className="term-title">
                  <a href={`#term-${term.id}`} className="term-anchor-link">
                    {term.zh}
                  </a>
                  {term.en && <small>{term.en}</small>}
                </h3>
                <span className={`tag ${tagClass}`}>{term.tagName}</span>
              </div>
              {term.aliasesList.length > 0 && (
                <div className="aliases">
                  {labels.aliasesPrefix}
                  {term.aliasesList.join('、')}
                </div>
              )}
              <p className="term-body">{term.desc}</p>
              <div className="note">{term.note}</div>
              {term.related.length > 0 && (
                <div className="term-related">
                  <span className="term-related-label">{labels.relatedPrefix}</span>
                  {term.related.map((relId) => {
                    const relTerm = termById.get(relId);
                    if (!relTerm) return null;
                    return (
                      <button
                        key={relId}
                        type="button"
                        className="term-related-link"
                        onClick={() => jumpToTerm(relId)}
                      >
                        {relTerm.zh}
                      </button>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {visibleTerms.length === 0 && (
        <div id="emptyState" className="empty" style={{ display: 'block' }}>
          {labels.emptyState}
        </div>
      )}
    </>
  );
}
