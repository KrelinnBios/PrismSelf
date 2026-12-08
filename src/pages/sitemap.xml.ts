import type { APIRoute } from 'astro';
import { getAllSitemapPaths } from '@/config/catalog';
import { getAlternateUrls } from '@/i18n/paths';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const paths = await getAllSitemapPaths();
  const blocks: string[] = [];

  for (const path of paths) {
    const alternates = getAlternateUrls(path);
    const altLinks = [
      `    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeXml(alternates.zhHans)}" />`,
      `    <xhtml:link rel="alternate" hreflang="zh-Hant" href="${escapeXml(alternates.zhHant)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(alternates.xDefault)}" />`,
    ].join('\n');

    blocks.push(
      `  <url>\n    <loc>${escapeXml(alternates.zhHans)}</loc>\n${altLinks}\n  </url>`,
      `  <url>\n    <loc>${escapeXml(alternates.zhHant)}</loc>\n${altLinks}\n  </url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${blocks.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
