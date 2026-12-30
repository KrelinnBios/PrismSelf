import { useEffect, useMemo, useRef, useState } from 'react';
import { canvasToBlob, captureDesktopResult, triggerBlobDownload } from '@/lib/export/canvas';
import {
  bindBfcacheReset,
  clearSessionDraft,
  loadReloadOnlyDraft,
  saveSessionDraft,
} from '@/lib/storage/session-draft';
import { computeScaleResult, type ScaleEnginePayloads, type ScaleSlug } from '../engines';
import type { ScaleComputedResult, ScaleDefinition, ScaleRadarConfig, ScaleRunnerCopy } from '../types';
import ScaleResultView from './ScaleResultView';

interface ScaleRunnerProps<S extends ScaleSlug = ScaleSlug> {
  slug: S;
  definition: ScaleDefinition;
  enginePayload: ScaleEnginePayloads[S];
  phraseMap?: Record<string, string>;
  runnerCopy: ScaleRunnerCopy;
  radarEmptyText: string;
  supportCopy: {
    title: string;
    summary: string;
    button: string;
  };
}

export default function ScaleRunner<S extends ScaleSlug>({
  slug,
  definition,
  enginePayload,
  phraseMap,
  runnerCopy,
  radarEmptyText,
  supportCopy,
}: ScaleRunnerProps<S>) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);
  const [result, setResult] = useState<ScaleComputedResult | null>(null);
  const [readyRadar, setReadyRadar] = useState<ScaleRadarConfig | null>(null);
  const canExport = Boolean(result && (!result.radar || result.radar === readyRadar));
  const [exporting, setExporting] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const answerRevision = useRef(0);

  const validQuestionMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const sec of definition.sections) {
      for (const q of sec.questions) {
        map.set(q.id, new Set(q.options.map((o) => o.value)));
      }
    }
    return map;
  }, [definition]);

  // Body classes + reload-only session draft restoration + bfcache reset
  useEffect(() => {
    document.body.classList.add('scale-page');
    const draft = loadReloadOnlyDraft<Record<string, unknown>>(
      definition.storageKey,
      definition.legacyStorageKeys,
    );
    if (draft && typeof draft === 'object') {
      const cleaned: Record<string, string> = {};
      for (const [k, v] of Object.entries(draft)) {
        const valStr = String(v ?? '');
        if (validQuestionMap.get(k)?.has(valStr)) {
          cleaned[k] = valStr;
        }
      }
      if (Object.keys(cleaned).length > 0) {
        setAnswers(cleaned);
      }
    }

    const unbind = bindBfcacheReset(definition.storageKey, definition.legacyStorageKeys);
    return () => {
      unbind();
      document.body.classList.remove('scale-page', 'scale-result-visible');
    };
  }, [definition.storageKey, definition.legacyStorageKeys, validQuestionMap]);

  // Sync body.scale-result-visible class when result visibility changes
  useEffect(() => {
    document.body.classList.toggle('scale-result-visible', Boolean(result));
  }, [result]);

  // Close open explanation when clicking outside any .question
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('.question')) {
        setExpandedQuestionId(null);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const answeredCount = useMemo(() => {
    let count = 0;
    for (const qId of validQuestionMap.keys()) {
      if (answers[qId]) count += 1;
    }
    return count;
  }, [answers, validQuestionMap]);

  const progressPct = definition.totalQuestions
    ? Math.round((answeredCount / definition.totalQuestions) * 100)
    : 0;

  const handleSelectChange = (questionId: string, value: string) => {
    answerRevision.current += 1;
    setResult(null);
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      saveSessionDraft(definition.storageKey, next);
      return next;
    });
  };

  const toggleExplanation = (questionId: string) => {
    setExpandedQuestionId((prev) => (prev === questionId ? null : questionId));
  };

  const handleSubmit = () => {
    for (const sec of definition.sections) {
      for (const q of sec.questions) {
        if (!answers[q.id]) {
          window.alert(runnerCopy.missingAnswersError);
          const selectEl = formRef.current?.querySelector<HTMLSelectElement>(
            `select[name="${q.id}"]`,
          );
          if (selectEl) {
            selectEl.focus({ preventScroll: true });
            selectEl.scrollIntoView({ block: 'center' });
          }
          return;
        }
      }
    }

    const computed = computeScaleResult(slug, answers, enginePayload, phraseMap);
    setReadyRadar(null);
    setResult(computed);

    requestAnimationFrame(() => {
      const resultEl = resultRef.current;
      if (!resultEl || resultEl.hidden) return;
      resultEl.querySelector<HTMLElement>('.result-report-title')?.focus({ preventScroll: true });
      const toolbar = progressBarRef.current;
      const toolbarStyle = toolbar ? getComputedStyle(toolbar) : null;
      const offset =
        toolbar && (toolbarStyle?.position === 'sticky' || toolbarStyle?.position === 'fixed')
          ? toolbar.getBoundingClientRect().height + 16
          : 16;
      const top = Math.max(0, window.scrollY + resultEl.getBoundingClientRect().top - offset);
      window.scrollTo({ top, left: 0 });
    });
  };

  const handleReset = () => {
    if (!window.confirm(runnerCopy.resetConfirm)) return;
    answerRevision.current += 1;
    setAnswers({});
    setResult(null);
    setExpandedQuestionId(null);
    clearSessionDraft(definition.storageKey, {
      includeSession: true,
      legacyLocalKeys: definition.legacyStorageKeys,
    });
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  const handleExport = async () => {
    const el = resultRef.current;
    if (!canExport || !el || exporting) return;
    const revision = answerRevision.current;
    setExporting(true);
    try {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const bg =
        getComputedStyle(document.body).backgroundColor || (dark ? '#18212d' : '#f7f8fa');
      const canvas = await captureDesktopResult(el, { backgroundColor: bg });
      const blob = await canvasToBlob(canvas);
      if (revision !== answerRevision.current) return;
      const filename = `${definition.title}${runnerCopy.exportFileSuffix}.png`;
      triggerBlobDownload(blob, filename);
    } catch {
      if (revision === answerRevision.current) window.alert(runnerCopy.exportFailed);
    } finally {
      setExporting(false);
    }
  };

  return (
    <main>
      <div className="global-progress" ref={progressBarRef}>
        <p className="progress" id="globalProgressText">
          {runnerCopy.progressLabel}：{answeredCount}/{definition.totalQuestions}
        </p>
        <div className="progress-bar">
          <div
            className="progress-bar-fill"
            id="globalProgressBar"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <h1 tabIndex={-1}>{definition.title}</h1>

      <div className="intro" dangerouslySetInnerHTML={{ __html: definition.introHtml }} />

      <form
        id={definition.formId}
        autoComplete="off"
        className="scale-form"
        data-scale-form="true"
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <div id="questionsContainer">
          {definition.sections.map((section) => (
            <div className="section" key={section.id}>
              {section.title && <h2>{section.title}</h2>}
              {section.subtitleHtml && (
                <div
                  className="section-description"
                  dangerouslySetInnerHTML={{ __html: section.subtitleHtml }}
                />
              )}

              {section.questions.map((q) => {
                const isExpanded = expandedQuestionId === q.id;
                const selectId = `${definition.formId}-${q.id}`;
                const expId = `${definition.formId}-${q.id}-explanation`;
                const currentVal = answers[q.id] ?? '';

                return (
                  <div className="question" key={q.id} data-question={q.id}>
                    {q.explanationHtml ? (
                      <div
                        className="question-title"
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        aria-controls={expId}
                        onClick={() => toggleExplanation(q.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleExplanation(q.id);
                          }
                        }}
                      >
                        {q.title}
                      </div>
                    ) : (
                      <div className="question-title">{q.title}</div>
                    )}

                    <select
                      id={selectId}
                      name={q.id}
                      aria-label={q.title}
                      value={currentVal}
                      onChange={(e) => handleSelectChange(q.id, e.target.value)}
                    >
                      <option value="" disabled>
                        {q.placeholderLabel}
                      </option>
                      {q.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {q.explanationHtml && (
                      <div
                        className={`explanation${isExpanded ? ' show' : ''}`}
                        id={expId}
                        hidden={!isExpanded}
                        dangerouslySetInnerHTML={{ __html: q.explanationHtml }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="scale-actions">
          <button type="button" id="calculateButton" onClick={handleSubmit}>
            {definition.actions.submitLabel}
          </button>
          <button
            type="button"
            id="resetButton"
            className="btn-secondary"
            onClick={handleReset}
          >
            {definition.actions.resetLabel}
          </button>
          <button
            type="button"
            id="saveImageButton"
            className="btn-secondary save-image-btn"
            disabled={exporting || !canExport}
            onClick={handleExport}
          >
            {exporting ? runnerCopy.exportingLabel : definition.actions.exportLabel}
          </button>
        </div>
      </form>

      <ScaleResultView
        definition={definition}
        result={result}
        copy={runnerCopy}
        radarEmptyText={radarEmptyText}
        supportCopy={supportCopy}
        resultRef={resultRef}
        onRadarReady={setReadyRadar}
      />
    </main>
  );
}
