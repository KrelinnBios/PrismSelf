export interface BingoSectionConfig {
  id: 'A' | 'B' | 'C' | 'D';
  title: string;
  subtitle: string;
  colorClass: string;
}

export interface BingoLegendItem {
  dotClass: string;
  label: string;
}

export interface BingoDefinition {
  slug: string;
  storageKey: string;
  titleHtml: string;
  subtitle: string;
  tipHtml: string;
  legendLabels: BingoLegendItem[];
  sections: BingoSectionConfig[];
  items: Record<string, string[]>;
  footerTitle: string;
  footerItems: string[];
  customCss: string;
}

export interface BingoBoardCopy {
  resetButton: string;
  resetConfirm: string;
  exportButton: string;
  exportingButton: string;
  exportFailed: string;
  sectionStatLabel: string;
  currentResonancePrefix: string;
}
