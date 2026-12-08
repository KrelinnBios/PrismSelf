export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[character] ?? character;
  });
}

export interface SummaryMetric {
  label: string;
  value: string;
}

export interface SummaryRenderConfig {
  title: string;
  metrics?: SummaryMetric[];
  lead?: string;
}

export function renderResultSummaryHtml(config: SummaryRenderConfig): {
  scoreSummaryHtml: string;
  typeJudgmentHtml: string;
} {
  const metrics = Array.isArray(config.metrics) ? config.metrics : [];
  const columnsClass =
    metrics.length === 2 ? ' summary-metrics--two' : metrics.length === 4 ? ' summary-metrics--four' : '';
  const metricsHtml = metrics.length
    ? `<div class="summary-metrics${columnsClass}">${metrics
        .map(
          (metric) => `
				<div class="summary-metric">
					<span>${escapeHtml(metric.label)}</span>
					<strong>${escapeHtml(metric.value)}</strong>
				</div>`,
        )
        .join('')}
			</div>`
    : '';

  const scoreSummaryHtml = `
			<h3 class="result-primary-title">${escapeHtml(config.title || '')}</h3>
			${metricsHtml}`;

  const typeJudgmentHtml = config.lead
    ? `<p class="result-lead">${escapeHtml(config.lead)}</p>`
    : '';

  return { scoreSummaryHtml, typeJudgmentHtml };
}

export interface DimensionHeaderMetric {
  label?: string;
  score: number | string | null | undefined;
  max?: number | string;
  level?: string;
}

export interface DimensionHeaderConfig {
  index?: number | string;
  title: string;
  score?: number | string | null;
  max?: number | string;
  level?: string;
  metrics?: DimensionHeaderMetric[];
}

export function createResultDimensionHeaderHtml(config: DimensionHeaderConfig): string {
  const metrics = Array.isArray(config.metrics)
    ? config.metrics
    : [{ score: config.score, max: config.max, level: config.level }];

  const metricHtml = metrics
    .filter((metric) => metric && metric.score !== undefined && metric.score !== null)
    .map((metric) => {
      const numericScore = Number(metric.score);
      const numericMax = Number(metric.max ?? 5);
      const scoreText = Number.isFinite(numericScore) ? numericScore.toFixed(1) : String(metric.score);
      const maxText = Number.isFinite(numericMax)
        ? numericMax.toFixed(1)
        : String(metric.max ?? 5);
      return (
        '<span class="result-dimension-metric">' +
        (metric.label ? '<small>' + escapeHtml(metric.label) + '</small>' : '') +
        '<strong>' +
        escapeHtml(scoreText) +
        ' / ' +
        escapeHtml(maxText) +
        '</strong>' +
        (metric.level ? '<span>' + escapeHtml(metric.level) + '</span>' : '') +
        '</span>'
      );
    })
    .join('');

  const index =
    config.index === undefined || config.index === null
      ? ''
      : '<span class="result-dimension-index">' + escapeHtml(config.index) + '.</span>';

  return (
    '<div class="result-dimension-header">' +
    '<h4 class="result-dimension-title">' +
    index +
    escapeHtml(config.title || '') +
    '</h4>' +
    (metricHtml ? '<div class="result-dimension-metrics">' + metricHtml + '</div>' : '') +
    '</div>'
  );
}

export interface ReflectionActionItem {
  title: string;
  text: string;
}

export function renderReflectionActionsHtml(
  actions: ReflectionActionItem[],
  heading = '深度反思与行动建议',
): string {
  const items = Array.isArray(actions) ? actions.slice(0, 5) : [];
  return (
    '<h3 class="result-section-heading">' +
    escapeHtml(heading) +
    '</h3>' +
    '<section class="insight-card reflection-actions">' +
    items
      .map(
        (item, index) =>
          '<div class="reflection-action-item">' +
          '<h4>' +
          (index + 1) +
          '. ' +
          escapeHtml(item.title || '') +
          '</h4>' +
          '<p>' +
          (item.text || '') +
          '</p>' +
          '</div>',
      )
      .join('') +
    '</section>'
  );
}

/**
 * 为结果页表格补齐响应式包装和 data-label 属性（兼容 SSR/React 字符串输出，在客户端不再依赖 DOM MutationObserver）。
 */
export function enhanceResultTablesHtml(html: string): string {
  if (!html || !html.includes('<table')) return html;
  return html.replace(/<table([^>]*)>([\s\S]*?)<\/table>/gi, (_full, attrs: string, inner: string) => {
    const theadMatch = inner.match(/<thead[\s\S]*?>([\s\S]*?)<\/thead>/i);
    const labels: string[] = [];
    if (theadMatch) {
      const trMatches = [...theadMatch[1].matchAll(/<tr[\s\S]*?>([\s\S]*?)<\/tr>/gi)];
      const lastRow = trMatches[trMatches.length - 1]?.[1] || '';
      for (const th of lastRow.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)) {
        labels.push(th[1].replace(/<[^>]+>/g, '').trim());
      }
    }

    const updatedInner = labels.length
      ? inner.replace(/<tbody([\s\S]*?)>([\s\S]*?)<\/tbody>/gi, (_tb, tbAttrs: string, tbBody: string) => {
          const newBody = tbBody.replace(/<tr([^>]*)>([\s\S]*?)<\/tr>/gi, (_tr, trAttrs: string, rowHtml: string) => {
            let colIdx = 0;
            const newRow = rowHtml.replace(/<td([^>]*)>/gi, (_td, tdAttrs: string) => {
              const label = labels[colIdx];
              colIdx += 1;
              if (!label || /data-label=/i.test(tdAttrs)) return `<td${tdAttrs}>`;
              return `<td${tdAttrs} data-label="${escapeHtml(label)}">`;
            });
            return `<tr${trAttrs}>${newRow}</tr>`;
          });
          return `<tbody${tbAttrs}>${newBody}</tbody>`;
        })
      : inner;

    const classAttr = /class="/i.test(attrs)
      ? attrs.replace(/class="([^"]*)"/i, (_, cls: string) =>
          cls.includes('result-responsive-table') ? `class="${cls}"` : `class="${cls} result-responsive-table"`,
        )
      : `${attrs}${labels.length ? ' class="result-responsive-table"' : ''}`;
    const shellCls = labels.length ? 'result-table-shell result-table-shell--responsive' : 'result-table-shell';
    return `<div class="${shellCls}"><table${classAttr}>${updatedInner}</table></div>`;
  });
}
