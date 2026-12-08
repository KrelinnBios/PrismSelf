import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from '../fixtures/content-baseline.json';
import { BINGO_REGISTRY } from '@/features/bingos/registry';
import { BINGO_DEFINITIONS } from '@/features/bingos/definitions';
import { SCALE_REGISTRY } from '@/features/scales/registry';
import { TOOL_REGISTRY } from '@/features/tools/registry';
import { getLocalizedMenuBundle } from '@/features/tools/relationship-needs/data';

const ROOT = process.cwd();

describe('Content & Registry Integrity', () => {
  it('retains all 6 Analyses, 6 Guides, 5 Glossaries, and 2 Topics content sources', () => {
    const countDir = (rel: string, ext: string) =>
      fs
        .readdirSync(path.join(ROOT, 'src', 'content', rel))
        .filter((f) => f.endsWith(ext)).length;

    expect(countDir('analyses', '.json')).toBe(6);
    expect(countDir('guides', '.mdx')).toBe(6);
    expect(countDir('glossaries', '.json')).toBe(5);
    expect(countDir('topics', '.mdx')).toBe(2);
  });

  it('matches all glossary category counts and 1003 total terms from baseline', () => {
    const glossaryDir = path.join(ROOT, 'src', 'content', 'glossaries');
    const files = fs.readdirSync(glossaryDir).filter((f) => f.endsWith('.json'));
    let totalTerms = 0;

    for (const file of files) {
      const data = JSON.parse(fs.readFileSync(path.join(glossaryDir, file), 'utf8'));
      const slug = file.replace(/\.json$/, '');
      const baselineKey = `${slug.toLowerCase()}.js`;
      const base = (baseline.glossaries as Record<string, {
        categoryCount: number;
        termCount: number;
        firstTerm: string;
        lastTerm: string;
      }>)[baselineKey];

      expect(base, `Missing baseline for ${baselineKey}`).toBeDefined();
      expect(data.categories).toHaveLength(base.categoryCount);
      expect(data.terms).toHaveLength(base.termCount);
      expect(data.terms[0]?.zh).toBe(base.firstTerm);
      expect(data.terms[data.terms.length - 1]?.zh).toBe(base.lastTerm);
      totalTerms += data.terms.length;
    }

    expect(totalTerms).toBe(1003);
  });

  it('preserves all 3 Bingos (60 items each) and their exact legacy localStorage keys', () => {
    expect(BINGO_REGISTRY).toHaveLength(3);
    const expectedKeys: Record<string, string> = {
      'Aro-Ace-Spectrum-Resonance': 'prismself.bingo.aro-ace.v1',
      'Gender-Spectrum-Resonance': 'prismself.bingo.gender.v1',
      'Neurodiversity-Resonance': 'prismself.bingo.neurodiversity.v1',
    };

    for (const meta of BINGO_REGISTRY) {
      const def = BINGO_DEFINITIONS[meta.slug as keyof typeof BINGO_DEFINITIONS];
      expect(def).toBeDefined();
      expect(def.storageKey).toBe(expectedKeys[meta.slug]);
      expect(meta.storageKey).toBe(expectedKeys[meta.slug]);
      expect(def.sections).toHaveLength(4);
      const totalItems = Object.values(def.items).reduce((acc, list) => acc + list.length, 0);
      expect(totalItems).toBe(60);
    }
  });

  it('preserves all 9 Scales and 680 total questions matching baseline with exact legacy localStorage keys', () => {
    expect(SCALE_REGISTRY).toHaveLength(9);
    const scaleDefDir = path.join(ROOT, 'src', 'features', 'scales', 'definitions');
    let totalQuestions = 0;

    for (const meta of SCALE_REGISTRY) {
      const def = JSON.parse(
        fs.readFileSync(path.join(scaleDefDir, `${meta.slug}.json`), 'utf8'),
      ) as {
        storageKey: string;
        sections: { questions: unknown[] }[];
      };
      expect(def).toBeDefined();
      expect(def.storageKey).toBe(meta.storageKey);
      const qCount = def.sections.reduce((sum, sec) => sum + sec.questions.length, 0);
      expect(qCount).toBeGreaterThan(0);
      totalQuestions += qCount;
    }

    expect(totalQuestions).toBe(680);
  });

  it('preserves both interactive Tools and relationship needs categories', () => {
    expect(TOOL_REGISTRY).toHaveLength(2);
    expect(TOOL_REGISTRY.map((t) => t.storageKey)).toEqual([
      'prismself.relationship-needs-menu.v1',
      'prismself-self-intro-card',
    ]);

    const menuBundle = getLocalizedMenuBundle('zh-Hans');
    expect(menuBundle.storageKey).toBe('prismself.relationship-needs-menu.v1');
    expect(menuBundle.statuses).toHaveLength(4);
    expect(menuBundle.categories).toHaveLength(8);
  });

  it('accounts for all 35 baseline URLs across collections, registries, home, and 404', () => {
    const contentSlugs = (dir: string, ext: string) =>
      fs
        .readdirSync(path.join(ROOT, 'src', 'content', dir))
        .filter((f) => f.endsWith(ext))
        .map((f) => {
          const data =
            ext === '.json'
              ? JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'content', dir, f), 'utf8'))
              : null;
          return data?.originalPath ?? `/${dir.charAt(0).toUpperCase()}${dir.slice(1)}/${f.replace(/\.mdx$/, '')}`;
        });

    const migratedPaths = new Set([
      '/',
      '/404',
      ...contentSlugs('analyses', '.json'),
      ...contentSlugs('guides', '.mdx'),
      ...contentSlugs('glossaries', '.json'),
      ...contentSlugs('topics', '.mdx'),
      ...BINGO_REGISTRY.map((b) => b.originalPath),
      ...SCALE_REGISTRY.map((s) => s.originalPath),
      ...TOOL_REGISTRY.map((t) => t.originalPath),
    ]);

    const baselinePaths = Object.keys(baseline.pages);
    expect(baselinePaths).toHaveLength(35);
    for (const p of baselinePaths) {
      expect(migratedPaths.has(p), `Missing migrated route for ${p}`).toBe(true);
    }
  });
});
