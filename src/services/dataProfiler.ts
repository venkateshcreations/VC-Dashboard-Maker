import { ColumnDataType, ColumnProfile, Dataset } from '@/types';

const GEO_NAME_HINTS = [
  'country', 'nation', 'state', 'province', 'region', 'city', 'town', 'county',
  'zip', 'postal', 'latitude', 'lat', 'longitude', 'lon', 'lng', 'geo', 'location',
];

const DATE_NAME_HINTS = ['date', 'time', 'timestamp', 'created', 'updated', 'year', 'month', 'day', 'quarter', 'period'];

function isLikelyDateString(val: string): boolean {
  if (val.length < 6 || val.length > 40) return false;
  if (/^\d+$/.test(val)) return false;
  const parsed = Date.parse(val);
  return !Number.isNaN(parsed);
}

export function inferColumnType(name: string, values: unknown[]): ColumnDataType {
  const nonNull = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonNull.length === 0) return 'string';

  const sample = nonNull.slice(0, 200);
  const lowerName = name.toLowerCase();

  let numCount = 0;
  let intCount = 0;
  let boolCount = 0;
  let dateCount = 0;

  for (const raw of sample) {
    if (typeof raw === 'boolean') {
      boolCount++;
      continue;
    }
    if (typeof raw === 'number' && !Number.isNaN(raw)) {
      numCount++;
      if (Number.isInteger(raw)) intCount++;
      continue;
    }
    const str = String(raw).trim();
    const lower = str.toLowerCase();
    if (lower === 'true' || lower === 'false') {
      boolCount++;
      continue;
    }
    const cleaned = str.replace(/[$,%]/g, '').replace(/,/g, '');
    if (cleaned !== '' && !Number.isNaN(Number(cleaned))) {
      numCount++;
      if (Number.isInteger(Number(cleaned))) intCount++;
      continue;
    }
    if (isLikelyDateString(str)) {
      dateCount++;
    }
  }

  const ratio = (c: number) => c / sample.length;

  if (ratio(boolCount) > 0.85) return 'boolean';
  if (ratio(dateCount) > 0.7 || (DATE_NAME_HINTS.some((h) => lowerName.includes(h)) && ratio(dateCount) > 0.3)) {
    return 'date';
  }
  if (GEO_NAME_HINTS.some((h) => lowerName === h || lowerName.includes(h))) {
    if (ratio(numCount) > 0.8 && (lowerName.includes('lat') || lowerName.includes('lon') || lowerName.includes('lng'))) {
      return 'geo';
    }
    if (ratio(numCount) < 0.5) return 'geo';
  }
  if (ratio(numCount) > 0.8) {
    return ratio(intCount) > 0.9 ? 'integer' : 'number';
  }
  return 'string';
}

export function normalizeCellValue(val: unknown, type: ColumnDataType): unknown {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  if (type === 'number' || type === 'integer') {
    if (typeof val === 'number') return val;
    const cleaned = String(val).replace(/[$,%]/g, '').replace(/,/g, '').trim();
    const n = Number(cleaned);
    return Number.isNaN(n) ? null : type === 'integer' ? Math.round(n) : n;
  }
  if (type === 'boolean') {
    if (typeof val === 'boolean') return val;
    return String(val).trim().toLowerCase() === 'true';
  }
  return val;
}

export function profileDataset(
  id: string,
  name: string,
  sourceFormat: string,
  rawRows: Record<string, unknown>[],
  extra?: { fileName?: string; filePath?: string; geoJson?: unknown }
): Dataset {
  const colNames = Array.from(
    rawRows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  const columns: ColumnProfile[] = colNames.map((col) => {
    const vals = rawRows.map((r) => r[col]);
    const type = inferColumnType(col, vals);
    let missingCount = 0;
    const uniqueSet = new Set<string>();
    const nums: number[] = [];

    for (const v of vals) {
      if (v === null || v === undefined || String(v).trim() === '') {
        missingCount++;
      } else {
        uniqueSet.add(String(v));
        if (type === 'number' || type === 'integer') {
          const n = Number(String(v).replace(/[$,%]/g, '').replace(/,/g, ''));
          if (!Number.isNaN(n)) nums.push(n);
        }
      }
    }

    const lower = col.toLowerCase();
    let role: ColumnProfile['role'] = 'dimension';
    if (type === 'date' || DATE_NAME_HINTS.some((h) => lower === h)) role = 'date';
    else if (type === 'geo' || GEO_NAME_HINTS.some((h) => lower.includes(h))) role = 'geo';
    else if (type === 'number' || type === 'integer') {
      role = lower.includes('id') || lower.includes('code') || lower.includes('zip') ? 'dimension' : 'measure';
    }

    let min: number | undefined;
    let max: number | undefined;
    let mean: number | undefined;
    if (nums.length > 0) {
      min = Math.min(...nums);
      max = Math.max(...nums);
      mean = Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
    }

    return {
      name: col,
      originalName: col,
      type,
      role,
      missingCount,
      uniqueCount: uniqueSet.size,
      sampleValues: vals.filter((v) => v !== null && v !== undefined).slice(0, 5),
      min,
      max,
      mean,
    };
  });

  // Normalize rows for numeric/boolean accuracy
  const rows = rawRows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const col of columns) {
      next[col.name] = normalizeCellValue(row[col.name], col.type);
    }
    return next;
  });

  // Duplicate detection
  const seen = new Set<string>();
  let duplicateCount = 0;
  for (const row of rows) {
    const sig = JSON.stringify(row);
    if (seen.has(sig)) duplicateCount++;
    else seen.add(sig);
  }

  const totalCells = Math.max(1, rows.length * Math.max(1, columns.length));
  const totalMissing = columns.reduce((s, c) => s + c.missingCount, 0);
  const missingPenalty = (totalMissing / totalCells) * 50;
  const dupPenalty = (duplicateCount / Math.max(1, rows.length)) * 30;
  const qualityScore = Math.max(10, Math.round(100 - missingPenalty - dupPenalty));

  return {
    id,
    name,
    sourceFormat,
    fileName: extra?.fileName,
    filePath: extra?.filePath,
    geoJson: extra?.geoJson,
    importedAt: new Date().toISOString(),
    rowCount: rows.length,
    duplicateCount,
    qualityScore,
    columns,
    rows,
  };
}
