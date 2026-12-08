/**
 * 为中英文、中文与数字之间补充标准空格，保留代码/URL/专有符号边界。
 */
export function normalizeCjkSpacing(value: string): string {
  return String(value ?? '')
    .replace(/([\p{Script=Han}])(?=[A-Za-z0-9])/gu, '$1 ')
    .replace(/([A-Za-z0-9][A-Za-z0-9+%#_]*)(?=\p{Script=Han})/gu, '$1 ');
}
