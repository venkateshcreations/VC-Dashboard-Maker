import { describe, it, expect } from 'vitest';
import { profileDataset, inferColumnType } from '@/services/dataProfiler';
import { getSampleDatasets } from '@/services/sampleData';
import {
  filterRows,
  sortRows,
  groupAndAggregate,
  removeDuplicates,
  joinDatasets,
  renameColumn,
} from '@/services/dataTransformer';
import { evaluateFormula, validateFormula } from '@/services/formulaEngine';
import { generateSmartDashboard } from '@/services/smartGenerator';
import { BUILT_IN_THEMES, getThemeById } from '@/services/themes';
import { BUILT_IN_TEMPLATES } from '@/services/templates';
import { exportAsStandaloneHtml, exportAsJson, exportDatasetAsCsv } from '@/services/exportEngine';
import { createStarterProject } from '@/store/useAppStore';

describe('VC-Dashboard Maker Core Offline Engines', () => {
  it('infers column types and profiles datasets accurately', () => {
    expect(inferColumnType('Revenue', [100, 250.5, 300])).toBe('number');
    expect(inferColumnType('Quantity', [1, 2, 3])).toBe('integer');
    expect(inferColumnType('Date', ['2026-01-01', '2026-02-01'])).toBe('date');
    expect(inferColumnType('Country', ['United States', 'India', 'Germany'])).toBe('geo');

    const ds = profileDataset('test-1', 'Test', 'CSV', [
      { Name: 'A', Value: 10 },
      { Name: 'A', Value: 10 },
      { Name: 'B', Value: null },
    ]);
    expect(ds.rowCount).toBe(3);
    expect(ds.duplicateCount).toBe(1);
    expect(ds.qualityScore).toBeLessThan(100);
  });

  it('transforms datasets (filter, sort, group, dedup, rename, join)', () => {
    const samples = getSampleDatasets();
    const sales = samples[0];

    const deduped = removeDuplicates(sales);
    expect(deduped.rowCount).toBe(sales.rowCount);

    const filtered = filterRows(sales, [{ column: 'Region', operator: 'eq', value: 'Asia Pacific' }]);
    expect(filtered.rowCount).toBeGreaterThan(0);
    expect(filtered.rows.every((r) => r.Region === 'Asia Pacific')).toBe(true);

    const sorted = sortRows(sales, 'Revenue', 'desc');
    expect(Number(sorted.rows[0].Revenue)).toBeGreaterThanOrEqual(Number(sorted.rows[1].Revenue));

    const grouped = groupAndAggregate(sales, ['Region'], [{ column: 'Revenue', aggregation: 'sum' }]);
    expect(grouped.rowCount).toBeGreaterThanOrEqual(3);

    const renamed = renameColumn(sales, 'Region', 'SalesRegion');
    expect(renamed.columns.some((c) => c.name === 'SalesRegion')).toBe(true);

    const joined = joinDatasets(sales, samples[2], 'Region', 'Location', 'left');
    expect(joined.rowCount).toBe(sales.rowCount);
  });

  it('validates and evaluates safe formulas without eval', () => {
    const valid = validateFormula('Revenue - Cost', ['Revenue', 'Cost']);
    expect(valid.valid).toBe(true);

    const invalid = validateFormula('Revenue - (Cost', ['Revenue', 'Cost']);
    expect(invalid.valid).toBe(false);

    const rows = [
      { Quantity: 10, Price: 50, Cost: 200 },
      { Quantity: 20, Price: 50, Cost: 300 },
    ];
    const res = evaluateFormula('Quantity * Price - Cost', rows);
    expect(res.error).toBeUndefined();
    expect(res.values).toEqual([300, 700]);

    const running = evaluateFormula('RUNNING_TOTAL(Cost)', rows);
    expect(running.values).toEqual([200, 500]);
  });

  it('generates an AI-free smart dashboard from dataset structure', () => {
    const sales = getSampleDatasets()[0];
    const smart = generateSmartDashboard(sales);
    expect(smart.domain.toLowerCase()).toContain('sales');
    expect(smart.project.pages[0].widgets.length).toBeGreaterThanOrEqual(4);
    expect(smart.suggestions.length).toBeGreaterThan(0);
  });

  it('provides 8+ built-in themes and 15 built-in templates', () => {
    expect(BUILT_IN_THEMES.length).toBeGreaterThanOrEqual(8);
    expect(BUILT_IN_TEMPLATES.length).toBe(15);
    expect(getThemeById('modern-dark').id).toBe('modern-dark');
  });

  it('exports self-contained offline HTML without external CDN links', () => {
    const datasets = getSampleDatasets();
    const project = createStarterProject(datasets);
    const theme = getThemeById(project.themeId);

    const html = exportAsStandaloneHtml(project, datasets, theme);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain(project.name);
    expect(html).not.toContain('https://cdn.');
    expect(html).not.toContain('http://cdn.');

    const json = exportAsJson(project, datasets);
    expect(JSON.parse(json).project.id).toBe(project.id);

    const csv = exportDatasetAsCsv(datasets[0]);
    expect(csv).toContain('OrderID');
  });
});
