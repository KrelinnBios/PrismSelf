import { describe, expect, it } from 'vitest';
import { enhanceResultTablesHtml } from '../../src/features/scales/engines/shared';

describe('responsive result table labels', () => {
  it('uses configured plain-text labels and keeps template content intact', () => {
    const html = '<table class="scores"><thead><tr><th><strong>显示标题</strong></th><th>得分</th></tr></thead><tbody><tr><td><strong>原内容</strong></td><td data-label="已有">5</td></tr></tbody></table>';
    const result = enhanceResultTablesHtml(html, ['提示 "A" & B < C', '得分']);
    expect(result).toContain('class="scores result-responsive-table"');
    expect(result).toContain('<th><strong>显示标题</strong></th>');
    expect(result).toContain('<td data-label="提示 &quot;A&quot; &amp; B &lt; C"><strong>原内容</strong></td>');
    expect(result).toContain('<td data-label="已有">5</td>');
  });
});
