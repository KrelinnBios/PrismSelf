import type { RefObject } from 'react';
import type { ScaleComputedResult, ScaleDefinition, ScaleRadarConfig, ScaleRunnerCopy } from '../types';
import ScaleRadarChart from './ScaleRadarChart';

interface ScaleResultViewProps {
  definition: ScaleDefinition;
  result: ScaleComputedResult | null;
  copy: ScaleRunnerCopy;
  radarEmptyText: string;
  supportCopy: {
    title: string;
    summary: string;
    button: string;
  };
  resultRef: RefObject<HTMLDivElement | null>;
  onRadarReady: (config: ScaleRadarConfig) => void;
}

export default function ScaleResultView({
  definition,
  result,
  copy,
  radarEmptyText,
  supportCopy,
  resultRef,
  onRadarReady,
}: ScaleResultViewProps) {
  const detailedSlotId = definition.resultSlots.some((s) => s.id === 'deepPersonalAnalysis')
    ? 'deepPersonalAnalysis'
    : 'detailedAnalysis';

  const hasCurrentProfileSlot = definition.resultSlots.some(
    (s) => s.id === 'currentProfileAnalysis',
  );

  return (
    <>
      <div
        id={definition.resultId}
        className="result scale-result"
        data-scale-result="true"
        ref={resultRef}
        hidden={!result}
        style={{ display: result ? 'block' : 'none' }}
      >
        <h2 className="result-report-title" tabIndex={-1}>{definition.resultTitle}</h2>

        {result && (
          <>
            <div className="result-top-grid">
              <div className="result-summary-panel">
                {definition.resultEyebrow && (
                  <p className="result-eyebrow">{definition.resultEyebrow}</p>
                )}
                <div
                  id="scoreSummary"
                  dangerouslySetInnerHTML={{ __html: result.scoreSummaryHtml }}
                />
                <div
                  id="typeJudgment"
                  dangerouslySetInnerHTML={{ __html: result.typeJudgmentHtml }}
                />
              </div>
              <div className="radar-container">
                {result.radar ? (
                  <div className="radar-wrapper">
                    <ScaleRadarChart config={result.radar} ariaLabel={copy.radarAriaLabel} onReady={onRadarReady} />
                  </div>
                ) : (
                  <p className="radar-empty">{radarEmptyText}</p>
                )}
              </div>
            </div>

            {hasCurrentProfileSlot && (
              <div
                id="currentProfileAnalysis"
                className="result-section-slot"
                dangerouslySetInnerHTML={{ __html: result.currentProfileHtml || '' }}
              />
            )}

            <div
              id="mainInterpretation"
              className="result-section-slot"
              dangerouslySetInnerHTML={{ __html: result.mainInterpretationHtml }}
            />

            <div
              id={detailedSlotId}
              className="result-section-slot"
              dangerouslySetInnerHTML={{ __html: result.detailedAnalysisHtml || '' }}
            />

            <div
              id="sectionScores"
              className="result-section-slot"
              dangerouslySetInnerHTML={{ __html: result.sectionScoresHtml }}
            />

            <div
              id="personalizedSuggestions"
              className="result-section-slot"
              dangerouslySetInnerHTML={{ __html: result.suggestionsHtml }}
            />

            {definition.resultDisclaimerHtml && (
              <div
                className="disclaimer"
                dangerouslySetInnerHTML={{ __html: definition.resultDisclaimerHtml }}
              />
            )}
          </>
        )}
      </div>

      {result && (
        <aside className="prism-support-cta prism-support-cta--scale" aria-label={supportCopy.title}>
          <span className="prism-support-heart" aria-hidden="true">
            ♡
          </span>
          <div className="prism-support-content">
            <strong>{supportCopy.title}</strong>
            <p>{supportCopy.summary}</p>
          </div>
          <button
            className="prism-support-button"
            type="button"
            data-prism-support-open=""
            aria-controls="prismSupportDialog"
          >
            {supportCopy.button}
          </button>
        </aside>
      )}
    </>
  );
}
