import {
  AggregationType,
  ColumnDataType,
  Dataset,
  WidgetFilter,
} from '@/types';
import { profileDataset } from './dataProfiler';

function reprofileTransform(
  source: Dataset,
  rows: Record<string, unknown>[],
  overrides?: Partial<Pick<Dataset, 'id' | 'name' | 'sourceFormat'>>
): Dataset {
  const profiled = profileDataset(
    overrides?.id ?? source.id,
    overrides?.name ?? source.name,
    overrides?.sourceFormat ?? source.sourceFormat,
    rows,
    {
      fileName: source.fileName,
      filePath: source.filePath,
      geoJson: source.geoJson,
    }
  );
  return profiled;
}

function isMissing(val: unknown): boolean {
  return val === null || val === undefined || String(val).trim() === '';
}

function toNumeric(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (isMissing(val)) return null;
  const cleaned = String(val).replace(/[$,%]/g, '').replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function computeAggregate(values: unknown[], aggregation: AggregationType): unknown {
  if (aggregation === 'none') return values[0] ?? null;
  if (aggregation === 'count') {
    return values.filter((v) => !isMissing(v)).length;
  }
  const nums = values
    .map((v) => toNumeric(v))
    .filter((n): n is number => n !== null);
  if (nums.length === 0) return null;

  switch (aggregation) {
    case 'sum':
      return Number(nums.reduce((acc, n) => acc + n, 0).toFixed(6));
    case 'avg':
      return Number((nums.reduce((acc, n) => acc + n, 0) / nums.length).toFixed(6));
    case 'min':
      return Math.min(...nums);
    case 'max':
      return Math.max(...nums);
    case 'median': {
      const sorted = [...nums].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];
    }
    default:
      return null;
  }
}

function compareValues(a: unknown, b: unknown): number {
  const aMissing = isMissing(a);
  const bMissing = isMissing(b);
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;

  const numA = toNumeric(a);
  const numB = toNumeric(b);
  if (numA !== null && numB !== null) {
    return numA - numB;
  }

  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

function matchesFilter(row: Record<string, unknown>, filter: WidgetFilter): boolean {
  const cell = row[filter.column];
  switch (filter.operator) {
    case 'eq':
      return compareValues(cell, filter.value) === 0;
    case 'neq':
      return compareValues(cell, filter.value) !== 0;
    case 'contains':
      return !isMissing(cell) && String(cell).toLowerCase().includes(String(filter.value ?? '').toLowerCase());
    case 'gt':
      return !isMissing(cell) && compareValues(cell, filter.value) > 0;
    case 'lt':
      return !isMissing(cell) && compareValues(cell, filter.value) < 0;
    case 'gte':
      return !isMissing(cell) && compareValues(cell, filter.value) >= 0;
    case 'lte':
      return !isMissing(cell) && compareValues(cell, filter.value) <= 0;
    case 'in': {
      const list = Array.isArray(filter.value) ? filter.value : [filter.value];
      return list.some((item) => compareValues(cell, item) === 0);
    }
    case 'between': {
      if (isMissing(cell)) return false;
      const gteStart = filter.value === undefined || compareValues(cell, filter.value) >= 0;
      const lteEnd = filter.valueEnd === undefined || compareValues(cell, filter.valueEnd) <= 0;
      return gteStart && lteEnd;
    }
    default:
      return true;
  }
}

/** Keeps only the specified columns in the given order. */
export function selectColumns(dataset: Dataset, columns: string[]): Dataset {
  const validCols = columns.filter((col) =>
    dataset.columns.some((c) => c.name === col)
  );
  const nextRows = dataset.rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const col of validCols) {
      next[col] = row[col] ?? null;
    }
    return next;
  });
  return reprofileTransform(dataset, nextRows);
}

/** Renames a column across all rows and re-profiles the dataset. */
export function renameColumn(dataset: Dataset, oldName: string, newName: string): Dataset {
  const trimmed = newName.trim();
  if (!trimmed || oldName === trimmed) return dataset;
  const nextRows = dataset.rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      next[k === oldName ? trimmed : k] = v;
    }
    return next;
  });
  return reprofileTransform(dataset, nextRows);
}

/** Removes a column from all rows and re-profiles the dataset. */
export function deleteColumn(dataset: Dataset, columnName: string): Dataset {
  const nextRows = dataset.rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      if (k !== columnName) next[k] = v;
    }
    return next;
  });
  return reprofileTransform(dataset, nextRows);
}

/** Converts all values in a column to the target data type and updates the column profile. */
export function convertColumnType(
  dataset: Dataset,
  columnName: string,
  targetType: ColumnDataType
): Dataset {
  const nextRows = dataset.rows.map((row) => {
    const raw = row[columnName];
    let converted: unknown = null;

    if (!isMissing(raw)) {
      switch (targetType) {
        case 'string':
        case 'geo':
          converted = String(raw);
          break;
        case 'number':
          converted = toNumeric(raw);
          break;
        case 'integer': {
          const n = toNumeric(raw);
          converted = n !== null ? Math.round(n) : null;
          break;
        }
        case 'boolean': {
          if (typeof raw === 'boolean') converted = raw;
          else {
            const s = String(raw).trim().toLowerCase();
            if (s === 'true' || s === '1' || s === 'yes') converted = true;
            else if (s === 'false' || s === '0' || s === 'no') converted = false;
            else converted = Boolean(raw);
          }
          break;
        }
        case 'date': {
          const d = raw instanceof Date ? raw : new Date(String(raw));
          converted = Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
          break;
        }
      }
    }

    return { ...row, [columnName]: converted };
  });

  const profiled = reprofileTransform(dataset, nextRows);
  return {
    ...profiled,
    columns: profiled.columns.map((col) =>
      col.name === columnName ? { ...col, type: targetType } : col
    ),
  };
}

/** Applies text formatting (upper, lower, trim, title case) to a column. */
export function formatTextColumn(
  dataset: Dataset,
  columnName: string,
  mode: 'upper' | 'lower' | 'trim' | 'title'
): Dataset {
  const toTitleCase = (str: string): string =>
    str.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

  const nextRows = dataset.rows.map((row) => {
    const val = row[columnName];
    if (val === null || val === undefined) return { ...row };
    const text = String(val);
    let formatted = text;
    if (mode === 'upper') formatted = text.toUpperCase();
    else if (mode === 'lower') formatted = text.toLowerCase();
    else if (mode === 'trim') formatted = text.trim();
    else if (mode === 'title') formatted = toTitleCase(text.trim());
    return { ...row, [columnName]: formatted };
  });

  return reprofileTransform(dataset, nextRows);
}

/** Handles missing/null values in a column via drop, fill-zero, fill-mean, or fill-custom. */
export function handleNulls(
  dataset: Dataset,
  columnName: string,
  strategy: 'drop' | 'fill-zero' | 'fill-mean' | 'fill-custom',
  customValue?: unknown
): Dataset {
  if (strategy === 'drop') {
    const nextRows = dataset.rows.filter((row) => !isMissing(row[columnName]));
    return reprofileTransform(dataset, nextRows);
  }

  let fillValue: unknown = customValue ?? '';
  if (strategy === 'fill-zero') {
    fillValue = 0;
  } else if (strategy === 'fill-mean') {
    const nums = dataset.rows
      .map((r) => toNumeric(r[columnName]))
      .filter((n): n is number => n !== null);
    fillValue =
      nums.length > 0
        ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2))
        : 0;
  }

  const nextRows = dataset.rows.map((row) =>
    isMissing(row[columnName]) ? { ...row, [columnName]: fillValue } : { ...row }
  );
  return reprofileTransform(dataset, nextRows);
}

/** Removes duplicate rows, optionally considering only a subset of columns. */
export function removeDuplicates(dataset: Dataset, subsetColumns?: string[]): Dataset {
  const cols =
    subsetColumns && subsetColumns.length > 0
      ? subsetColumns
      : dataset.columns.map((c) => c.name);
  const seen = new Set<string>();
  const nextRows: Record<string, unknown>[] = [];

  for (const row of dataset.rows) {
    const keyObj: Record<string, unknown> = {};
    for (const col of cols) {
      keyObj[col] = row[col] ?? null;
    }
    const sig = JSON.stringify(keyObj);
    if (!seen.has(sig)) {
      seen.add(sig);
      nextRows.push({ ...row });
    }
  }

  return reprofileTransform(dataset, nextRows);
}

/** Filters rows using one or more WidgetFilter predicates (AND semantics). */
export function filterRows(dataset: Dataset, filters: WidgetFilter[]): Dataset {
  if (filters.length === 0) return dataset;
  const nextRows = dataset.rows.filter((row) =>
    filters.every((filter) => matchesFilter(row, filter))
  );
  return reprofileTransform(dataset, nextRows);
}

/** Sorts rows by a column in ascending or descending order. */
export function sortRows(
  dataset: Dataset,
  columnName: string,
  direction: 'asc' | 'desc'
): Dataset {
  const factor = direction === 'asc' ? 1 : -1;
  const nextRows = [...dataset.rows].sort(
    (a, b) => compareValues(a[columnName], b[columnName]) * factor
  );
  return reprofileTransform(dataset, nextRows);
}

/** Groups rows by key columns and computes aggregations for measure columns. */
export function groupAndAggregate(
  dataset: Dataset,
  groupByColumns: string[],
  aggregations: { column: string; aggregation: AggregationType; alias?: string }[]
): Dataset {
  const groups = new Map<string, { keys: Record<string, unknown>; rows: Record<string, unknown>[] }>();

  for (const row of dataset.rows) {
    const keyObj: Record<string, unknown> = {};
    for (const col of groupByColumns) {
      keyObj[col] = row[col] ?? null;
    }
    const sig = JSON.stringify(keyObj);
    const existing = groups.get(sig);
    if (existing) {
      existing.rows.push(row);
    } else {
      groups.set(sig, { keys: keyObj, rows: [row] });
    }
  }

  const nextRows: Record<string, unknown>[] = [];
  for (const group of groups.values()) {
    const out: Record<string, unknown> = { ...group.keys };
    for (const agg of aggregations) {
      const targetCol = agg.alias?.trim() || `${agg.aggregation}_${agg.column}`;
      const vals = group.rows.map((r) => r[agg.column]);
      out[targetCol] = computeAggregate(vals, agg.aggregation);
    }
    nextRows.push(out);
  }

  return reprofileTransform(dataset, nextRows);
}

/** Joins two datasets on matching key columns (inner, left, or right join). */
export function joinDatasets(
  left: Dataset,
  right: Dataset,
  leftKey: string,
  rightKey: string,
  joinType: 'inner' | 'left' | 'right',
  newName?: string
): Dataset {
  const leftCols = left.columns.map((c) => c.name);
  const rightCols = right.columns.map((c) => c.name);
  const leftColSet = new Set(leftCols);

  const rightRenameMap = new Map<string, string>();
  for (const rCol of rightCols) {
    rightRenameMap.set(
      rCol,
      leftColSet.has(rCol) ? `${right.name}_${rCol}` : rCol
    );
  }

  const buildKey = (val: unknown): string => (isMissing(val) ? '__NULL__' : String(val));

  const rightIndex = new Map<string, Record<string, unknown>[]>();
  for (const rRow of right.rows) {
    const k = buildKey(rRow[rightKey]);
    const list = rightIndex.get(k);
    if (list) list.push(rRow);
    else rightIndex.set(k, [rRow]);
  }

  const mergeRows = (
    lRow: Record<string, unknown> | null,
    rRow: Record<string, unknown> | null
  ): Record<string, unknown> => {
    const merged: Record<string, unknown> = {};
    for (const col of leftCols) {
      merged[col] = lRow ? (lRow[col] ?? null) : null;
    }
    for (const rCol of rightCols) {
      const target = rightRenameMap.get(rCol) ?? rCol;
      merged[target] = rRow ? (rRow[rCol] ?? null) : null;
    }
    return merged;
  };

  const nextRows: Record<string, unknown>[] = [];

  if (joinType === 'right') {
    const leftIndex = new Map<string, Record<string, unknown>[]>();
    for (const lRow of left.rows) {
      const k = buildKey(lRow[leftKey]);
      const list = leftIndex.get(k);
      if (list) list.push(lRow);
      else leftIndex.set(k, [lRow]);
    }
    for (const rRow of right.rows) {
      const k = buildKey(rRow[rightKey]);
      const matches = k === '__NULL__' ? [] : (leftIndex.get(k) ?? []);
      if (matches.length > 0) {
        for (const lRow of matches) nextRows.push(mergeRows(lRow, rRow));
      } else {
        nextRows.push(mergeRows(null, rRow));
      }
    }
  } else {
    for (const lRow of left.rows) {
      const k = buildKey(lRow[leftKey]);
      const matches = k === '__NULL__' ? [] : (rightIndex.get(k) ?? []);
      if (matches.length > 0) {
        for (const rRow of matches) nextRows.push(mergeRows(lRow, rRow));
      } else if (joinType === 'left') {
        nextRows.push(mergeRows(lRow, null));
      }
    }
  }

  const joinedName = newName?.trim() || `${left.name} + ${right.name}`;
  return profileDataset(
    `ds_${Date.now().toString(36)}`,
    joinedName,
    left.sourceFormat,
    nextRows
  );
}

/** Appends (unions) rows from a second dataset onto the first dataset. */
export function appendDatasets(
  first: Dataset,
  second: Dataset,
  newName?: string
): Dataset {
  const allCols = Array.from(
    new Set([
      ...first.columns.map((c) => c.name),
      ...second.columns.map((c) => c.name),
    ])
  );

  const normalizeRow = (row: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const col of allCols) {
      out[col] = row[col] ?? null;
    }
    return out;
  };

  const nextRows = [
    ...first.rows.map(normalizeRow),
    ...second.rows.map(normalizeRow),
  ];

  return reprofileTransform(first, nextRows, {
    name: newName?.trim() || first.name,
  });
}

/** Pivots a dataset from long format into wide format using a pivot column and aggregation. */
export function pivotDataset(
  dataset: Dataset,
  rowColumns: string[],
  pivotColumn: string,
  valueColumn: string,
  aggregation: AggregationType = 'sum'
): Dataset {
  const pivotKeys = Array.from(
    new Set(
      dataset.rows
        .map((r) => (isMissing(r[pivotColumn]) ? 'Unknown' : String(r[pivotColumn])))
    )
  );

  const grouped = new Map<
    string,
    { rowKeys: Record<string, unknown>; buckets: Map<string, unknown[]> }
  >();

  for (const row of dataset.rows) {
    const keyObj: Record<string, unknown> = {};
    for (const col of rowColumns) {
      keyObj[col] = row[col] ?? null;
    }
    const sig = JSON.stringify(keyObj);
    let entry = grouped.get(sig);
    if (!entry) {
      entry = { rowKeys: keyObj, buckets: new Map() };
      grouped.set(sig, entry);
    }
    const pKey = isMissing(row[pivotColumn]) ? 'Unknown' : String(row[pivotColumn]);
    const list = entry.buckets.get(pKey) ?? [];
    list.push(row[valueColumn]);
    entry.buckets.set(pKey, list);
  }

  const nextRows: Record<string, unknown>[] = [];
  for (const entry of grouped.values()) {
    const out: Record<string, unknown> = { ...entry.rowKeys };
    for (const pKey of pivotKeys) {
      const vals = entry.buckets.get(pKey) ?? [];
      out[pKey] = vals.length > 0 ? computeAggregate(vals, aggregation) : 0;
    }
    nextRows.push(out);
  }

  return reprofileTransform(dataset, nextRows);
}

/** Unpivots (melts) wide value columns into attribute/value rows. */
export function unpivotDataset(
  dataset: Dataset,
  idColumns: string[],
  valueColumns: string[],
  variableName = 'Variable',
  valueName = 'Value'
): Dataset {
  const varCol = variableName.trim() || 'Variable';
  const valCol = valueName.trim() || 'Value';
  const nextRows: Record<string, unknown>[] = [];

  for (const row of dataset.rows) {
    const base: Record<string, unknown> = {};
    for (const idCol of idColumns) {
      base[idCol] = row[idCol] ?? null;
    }
    for (const vCol of valueColumns) {
      nextRows.push({
        ...base,
        [varCol]: vCol,
        [valCol]: row[vCol] ?? null,
      });
    }
  }

  return reprofileTransform(dataset, nextRows);
}
