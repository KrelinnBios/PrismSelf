export interface ScaleOption {
  value: string;
  label: string;
}

export interface ScaleQuestion {
  id: string;
  title: string;
  explanationHtml: string;
  placeholderLabel: string;
  options: ScaleOption[];
}

export interface ScaleSection {
  id: string;
  title: string;
  subtitleHtml: string;
  questions: ScaleQuestion[];
}

export interface ScaleResultSlot {
  id: string;
  heading: string;
}

export interface ScaleDefinition {
  slug: string;
  title: string;
  formId: string;
  resultId: string;
  storageKey: string;
  legacyStorageKeys?: string[];
  totalQuestions: number;
  introHtml: string;
  customCss: string;
  actions: {
    submitLabel: string;
    resetLabel: string;
    exportLabel: string;
  };
  resultTitle: string;
  resultEyebrow: string;
  resultSlots: ScaleResultSlot[];
  resultDisclaimerHtml: string;
  sections: ScaleSection[];
}

export interface ScaleRadarConfig {
  labels: string[];
  values: number[];
  datasetLabel: string;
  max: number;
  stepSize?: number;
}

export interface ScaleComputedResult {
  scoreSummaryHtml: string;
  typeJudgmentHtml: string;
  currentProfileHtml?: string;
  mainInterpretationHtml: string;
  detailedAnalysisHtml?: string;
  sectionScoresHtml: string;
  suggestionsHtml: string;
  radar: ScaleRadarConfig | null;
}

export interface ScaleRunnerCopy {
  progressLabel: string;
  toggleExpandAria: string;
  toggleCollapseAria: string;
  missingAnswersError: string;
  resetConfirm: string;
  exportingLabel: string;
  exportFailed: string;
  exportFileSuffix: string;
  radarAriaLabel: string;
  resultFooterNote: string;
}
