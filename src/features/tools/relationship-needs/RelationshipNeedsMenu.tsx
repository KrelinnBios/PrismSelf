import { useEffect, useMemo, useRef, useState } from 'react';
import {
  bindBfcacheReset,
  clearSessionDraft,
  loadReloadOnlyDraft,
  saveSessionDraft,
} from '@/lib/storage/session-draft';
import type { CustomMenuItem, NeedStatusId, RelationshipMenuBundle } from './data';
import { exportMenuModules, type FilledExportModule } from './export-canvas';

interface MenuState {
  profileName: string;
  answers: Record<string, NeedStatusId>;
  custom: CustomMenuItem[];
}

const EMPTY_STATE: MenuState = {
  profileName: '',
  answers: {},
  custom: [],
};

interface RelationshipNeedsMenuProps {
  bundle: RelationshipMenuBundle;
}

export default function RelationshipNeedsMenu({ bundle }: RelationshipNeedsMenuProps) {
  const { copy, statuses, categories, storageKey } = bundle;

  const [state, setState] = useState<MenuState>(EMPTY_STATE);
  const [customTitleInput, setCustomTitleInput] = useState('');
  const [sensitiveOpen, setSensitiveOpen] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const customInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const exportRef = useRef<AbortController | null>(null);

  const showToast = (message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 1800);
  };

  useEffect(() => {
    const draft = loadReloadOnlyDraft<Partial<MenuState>>(storageKey);
    if (draft && typeof draft === 'object') {
      const cleanCustom: CustomMenuItem[] = Array.isArray(draft.custom)
        ? draft.custom
            .filter((item) => item && typeof item.title === 'string' && item.title.trim())
            .map((item, idx) => ({
              id: typeof item.id === 'string' && item.id ? item.id : `custom-restored-${idx}`,
              title: item.title.trim(),
            }))
        : [];
      const cleanAnswers: Record<string, NeedStatusId> = {};
      if (draft.answers && typeof draft.answers === 'object') {
        const validStatuses = new Set(statuses.map((s) => s.id));
        for (const [k, v] of Object.entries(draft.answers)) {
          if (validStatuses.has(v as NeedStatusId)) {
            cleanAnswers[k] = v as NeedStatusId;
          }
        }
      }
      setState({
        profileName: typeof draft.profileName === 'string' ? draft.profileName : '',
        answers: cleanAnswers,
        custom: cleanCustom,
      });
    }

    const unbind = bindBfcacheReset(storageKey);
    return () => {
      unbind();
      exportRef.current?.abort();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [storageKey, statuses]);

  const updateState = (updater: (prev: MenuState) => MenuState) => {
    setState((prev) => {
      const next = updater(prev);
      saveSessionDraft(storageKey, next);
      return next;
    });
  };

  const { totalCount, selectedCount, progressPct } = useMemo(() => {
    const allIds = [
      ...categories.flatMap((cat) => cat.items.map((it) => it.id)),
      ...state.custom.map((it) => it.id),
    ];
    const validStatuses = new Set(statuses.map((s) => s.id));
    const selected = allIds.filter((id) => validStatuses.has(state.answers[id])).length;
    const total = allIds.length;
    return {
      totalCount: total,
      selectedCount: selected,
      progressPct: total ? Math.round((selected / total) * 100) : 0,
    };
  }, [categories, state.custom, state.answers, statuses]);

  const toggleStatus = (itemId: string, statusId: NeedStatusId) => {
    updateState((prev) => {
      const nextAnswers = { ...prev.answers };
      if (nextAnswers[itemId] === statusId) {
        delete nextAnswers[itemId];
      } else {
        nextAnswers[itemId] = statusId;
      }
      return { ...prev, answers: nextAnswers };
    });
  };

  const handleAddCustom = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = customTitleInput.trim();
    if (!title) {
      showToast(copy.emptyCustomToast);
      customInputRef.current?.focus();
      return;
    }
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    updateState((prev) => ({
      ...prev,
      custom: [...prev.custom, { id, title }],
    }));
    setCustomTitleInput('');
    showToast(copy.addedCustomToast);
  };

  const handleDeleteCustom = (itemId: string) => {
    updateState((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[itemId];
      return {
        ...prev,
        custom: prev.custom.filter((it) => it.id !== itemId),
        answers: nextAnswers,
      };
    });
  };

  const handleReset = () => {
    if (!window.confirm(copy.resetConfirm)) return;
    exportRef.current?.abort();
    exportRef.current = null;
    setExportStatus(null);
    setState(EMPTY_STATE);
    setCustomTitleInput('');
    clearSessionDraft(storageKey, { includeSession: true });
    showToast(copy.resetDoneToast);
  };

  const handleExport = async () => {
    if (exportRef.current) return;
    const modules: FilledExportModule[] = categories
      .map((cat) => ({
        id: cat.id,
        title: cat.title,
        subtitle: cat.subtitle,
        items: cat.items
          .filter((it) => Boolean(state.answers[it.id]))
          .map((it) => ({
            id: it.id,
            title: it.title,
            desc: it.desc,
            status: state.answers[it.id],
          })),
      }))
      .filter((mod) => mod.items.length > 0);

    const filledCustom = state.custom
      .filter((it) => Boolean(state.answers[it.id]))
      .map((it) => ({
        id: it.id,
        title: it.title,
        status: state.answers[it.id],
      }));

    if (filledCustom.length > 0) {
      modules.push({
        id: 'custom',
        title: copy.customModuleTitle,
        subtitle: copy.customModuleSubtitle,
        items: filledCustom,
      });
    }

    if (modules.length === 0) {
      showToast(copy.noFilledToast);
      return;
    }

    const controller = new AbortController();
    exportRef.current = controller;
    setExportStatus(`${copy.exportGeneratingPrefix} 0 / ${modules.length}`);
    try {
      await exportMenuModules(
        modules,
        state.profileName,
        bundle,
        (idx, total) => setExportStatus(`${copy.exportGeneratingPrefix} ${idx} / ${total}`),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      showToast(copy.exportSuccessToastTemplate.replace('{count}', String(modules.length)));
    } catch {
      if (!controller.signal.aborted) showToast(copy.exportFailedToast);
    } finally {
      if (exportRef.current === controller) {
        exportRef.current = null;
        setExportStatus(null);
      }
    }
  };

  const renderStatusGroup = (itemId: string, itemTitle: string) => (
    <div
      className="status-group"
      role="group"
      aria-label={`${itemTitle}${copy.choiceGroupSuffix}`}
    >
      {statuses.map((status) => {
        const isSelected = state.answers[itemId] === status.id;
        return (
          <button
            key={status.id}
            type="button"
            className={`status-choice ${status.id}${isSelected ? ' is-selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => toggleStatus(itemId, status.id)}
          >
            {status.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <main className="page">
        <header className="hero">
          <h1>
            {copy.heroEmTitlePrefix}
            <em>{copy.heroEmTitleEm}</em>
          </h1>
          <p className="hero-lead">{copy.heroLead}</p>
          <div className="hero-notes">
            {copy.heroNotes.map((note, idx) => (
              <div className="hero-note" key={idx}>
                <strong>{note.title}</strong>
                <span>{note.desc}</span>
              </div>
            ))}
          </div>
        </header>

        <section className="guide" aria-label={copy.guideAria}>
          <div className="guide-card">
            <h2>{copy.guideTitle}</h2>
            <p>{copy.guideDesc}</p>
          </div>
          <div className="legend-card">
            <h2>{copy.legendTitle}</h2>
            <div className="legend">
              {copy.legendItems.map((item) => (
                <div className={`legend-item ${item.id}`} key={item.id}>
                  {item.title}
                  <small>{item.subtitle}</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="utility-bar">
          <div className="progress-copy">
            <strong id="progressText">
              {copy.selectedProgressPrefix} {selectedCount} / {totalCount}
            </strong>
          </div>
          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill"
              id="progressFill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="toolbar-actions">
            <button
              className="button"
              id="exportButton"
              type="button"
              disabled={exportStatus !== null}
              onClick={handleExport}
            >
              {exportStatus ?? copy.exportButton}
            </button>
            <button className="button" id="resetButton" type="button" onClick={handleReset}>
              {copy.resetButton}
            </button>
          </div>
        </div>

        <div className="profile-row">
          <label htmlFor="profileName">{copy.profileLabel}</label>
          <input
            id="profileName"
            autoComplete="off"
            type="text"
            maxLength={30}
            placeholder={copy.profilePlaceholder}
            value={state.profileName}
            onChange={(e) =>
              updateState((prev) => ({ ...prev, profileName: e.target.value }))
            }
          />
        </div>

        <div className="topics-grid" id="topicsGrid">
          {categories.map((category) => {
            const headContent = (
              <>
                <span className="topic-icon">{category.icon}</span>
                <div className="topic-heading">
                  <h2>{category.title}</h2>
                  <p>{category.subtitle}</p>
                </div>
                {category.sensitive ? (
                  <span className="collapse-control">
                    <span className="collapse-count">
                      {category.items.length} {copy.countUnit}
                    </span>
                    <span className="collapse-label">
                      {sensitiveOpen ? copy.collapseOpenLabel : copy.collapseClosedLabel}
                    </span>
                  </span>
                ) : (
                  <span className="topic-count">
                    {category.items.length} {copy.countUnit}
                  </span>
                )}
              </>
            );

            const itemsList = (
              <div className="topic-list">
                {category.items.map((item) => (
                  <div className="topic-item" key={item.id}>
                    <div className="item-copy">
                      <span className="item-title">{item.title}</span>
                      {item.desc && <span className="item-desc">{item.desc}</span>}
                    </div>
                    {renderStatusGroup(item.id, item.title)}
                  </div>
                ))}
              </div>
            );

            if (category.sensitive) {
              return (
                <details
                  key={category.id}
                  className="topic-card"
                  open={sensitiveOpen}
                  onToggle={(e) =>
                    setSensitiveOpen((e.currentTarget as HTMLDetailsElement).open)
                  }
                >
                  <summary className={`topic-head ${category.id}`}>{headContent}</summary>
                  {itemsList}
                </details>
              );
            }

            return (
              <section key={category.id} className="topic-card">
                <div className={`topic-head ${category.id}`}>{headContent}</div>
                {itemsList}
              </section>
            );
          })}
        </div>

        <section className="custom-card" aria-labelledby="customTitle">
          <div className="custom-head">
            <div>
              <h2 id="customTitle">{copy.customSectionTitle}</h2>
              <p>{copy.customSectionSubtitle}</p>
            </div>
            <form className="custom-composer" id="customForm" onSubmit={handleAddCustom}>
              <input
                ref={customInputRef}
                id="customInput"
                autoComplete="off"
                aria-label={copy.customInputLabel}
                type="text"
                maxLength={80}
                placeholder={copy.customInputPlaceholder}
                value={customTitleInput}
                onChange={(e) => setCustomTitleInput(e.target.value)}
              />
              <button className="button primary" type="submit">
                {copy.customAddButton}
              </button>
            </form>
          </div>
          <div className="custom-list" id="customList">
            {!state.custom.length && <p className="custom-empty">{copy.customEmptyText}</p>}
            {state.custom.map((item) => (
              <div className="custom-item" key={item.id}>
                <span className="item-title">{item.title}</span>
                {renderStatusGroup(item.id, item.title)}
                <button
                  type="button"
                  className="delete-custom"
                  aria-label={`${copy.deleteAriaPrefix}${item.title}`}
                  onClick={() => handleDeleteCustom(item.id)}
                >
                  {copy.deleteLabel}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div
        className={`toast${toastMsg ? ' show' : ''}`}
        id="toast"
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </>
  );
}
