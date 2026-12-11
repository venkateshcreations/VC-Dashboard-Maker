import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { XMLParser } from 'fast-xml-parser';
import initSqlJs from 'sql.js';
import { parquetReadObjects } from 'hyparquet';
import shp, { type ShpGeoJsonCollection, type ShpGeoJsonFeature } from 'shpjs';
import { Dataset } from '@/types';
import { profileDataset } from './dataProfiler';

function createDatasetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ds_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `ds_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx + 1).toLowerCase() : '';
}

function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

function sanitizeValue(val: unknown): unknown {
  if (typeof val === 'bigint') {
    const num = Number(val);
    return Number.isSafeInteger(num) ? num : val.toString();
  }
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.toISOString();
  }
  if (val instanceof Uint8Array) {
    return Array.from(val)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return val;
}

function flattenRecord(
  obj: Record<string, unknown>,
  prefix = '',
  depth = 0
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, rawVal] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const val = sanitizeValue(rawVal);
    if (
      val !== null &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      !(val instanceof Date) &&
      depth < 2
    ) {
      Object.assign(out, flattenRecord(val as Record<string, unknown>, fullKey, depth + 1));
    } else if (Array.isArray(val)) {
      out[fullKey] = val.map((item) => sanitizeValue(item)).join(', ');
    } else if (val !== null && typeof val === 'object') {
      out[fullKey] = JSON.stringify(val);
    } else {
      out[fullKey] = val;
    }
  }
  return out;
}

function computeGeometryCentroid(geometry: { type: string; coordinates: unknown } | null): {
  lat?: number;
  lon?: number;
} {
  if (!geometry || !geometry.coordinates) return {};
  const coords: [number, number][] = [];

  const collect = (node: unknown): void => {
    if (!Array.isArray(node)) return;
    if (node.length >= 2 && typeof node[0] === 'number' && typeof node[1] === 'number') {
      coords.push([node[0], node[1]]);
      return;
    }
    for (const child of node) {
      collect(child);
    }
  };

  collect(geometry.coordinates);
  if (coords.length === 0) return {};

  let sumLon = 0;
  let sumLat = 0;
  for (const [lon, lat] of coords) {
    sumLon += lon;
    sumLat += lat;
  }
  return {
    lon: Number((sumLon / coords.length).toFixed(6)),
    lat: Number((sumLat / coords.length).toFixed(6)),
  };
}

function extractGeoJsonRows(geoJson: unknown): Record<string, unknown>[] {
  if (!geoJson || typeof geoJson !== 'object') return [];
  const obj = geoJson as { type?: string; features?: ShpGeoJsonFeature[] };
  const features: ShpGeoJsonFeature[] =
    obj.type === 'FeatureCollection' && Array.isArray(obj.features)
      ? obj.features
      : obj.type === 'Feature'
        ? [obj as unknown as ShpGeoJsonFeature]
        : [];

  return features.map((feature, index) => {
    const props = feature.properties ? flattenRecord(feature.properties) : {};
    const centroid = computeGeometryCentroid(feature.geometry);
    const row: Record<string, unknown> = {
      ...props,
      _feature_id: feature.id ?? index + 1,
      _geometry_type: feature.geometry?.type ?? 'Unknown',
    };
    if (centroid.lat !== undefined && !('latitude' in row) && !('lat' in row)) {
      row.latitude = centroid.lat;
    }
    if (centroid.lon !== undefined && !('longitude' in row) && !('lon' in row) && !('lng' in row)) {
      row.longitude = centroid.lon;
    }
    return row;
  });
}

function findBestXmlArray(node: unknown): Record<string, unknown>[] {
  let best: Record<string, unknown>[] = [];

  const visit = (curr: unknown): void => {
    if (Array.isArray(curr)) {
      const objItems = curr.filter(
        (item): item is Record<string, unknown> =>
          item !== null && typeof item === 'object' && !Array.isArray(item)
      );
      if (objItems.length > best.length) {
        best = objItems;
      }
      for (const item of curr) visit(item);
    } else if (curr !== null && typeof curr === 'object') {
      for (const value of Object.values(curr as Record<string, unknown>)) {
        visit(value);
      }
    }
  };

  visit(node);
  if (best.length > 0) {
    return best.map((r) => flattenRecord(r));
  }
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    return [flattenRecord(node as Record<string, unknown>)];
  }
  return [];
}

function parseDelimitedText(
  text: string,
  fileName: string,
  delimiter?: string
): Record<string, unknown>[] {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    delimiter: delimiter ?? '',
  });
  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error(`Failed to parse "${fileName}": ${result.errors[0].message}`);
  }
  return result.data.map((row) => flattenRecord(row));
}

function parseJsonOrGeoJson(
  text: string,
  fileName: string
): { rows: Record<string, unknown>[]; format: string; geoJson?: unknown } {
  const ext = getFileExtension(fileName);
  if (ext === 'ndjson' || ext === 'jsonl') {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const rows = lines.map((line, idx) => {
      const parsed = JSON.parse(line) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return flattenRecord(parsed as Record<string, unknown>);
      }
      return { value: sanitizeValue(parsed), _line: idx + 1 };
    });
    return { rows, format: 'ndjson' };
  }

  const parsed = JSON.parse(text) as unknown;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const asObj = parsed as Record<string, unknown>;
    if (asObj.type === 'FeatureCollection' || asObj.type === 'Feature') {
      return {
        rows: extractGeoJsonRows(asObj),
        format: 'geojson',
        geoJson: asObj,
      };
    }
    const candidateArray = Object.values(asObj).find(
      (v): v is unknown[] => Array.isArray(v) && v.length > 0
    );
    if (candidateArray) {
      const rows = candidateArray.map((item) =>
        item && typeof item === 'object' && !Array.isArray(item)
          ? flattenRecord(item as Record<string, unknown>)
          : { value: sanitizeValue(item) }
      );
      return { rows, format: 'json' };
    }
    return { rows: [flattenRecord(asObj)], format: 'json' };
  }

  if (Array.isArray(parsed)) {
    const rows = parsed.map((item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? flattenRecord(item as Record<string, unknown>)
        : { value: sanitizeValue(item) }
    );
    return { rows, format: ext === 'geojson' ? 'geojson' : 'json' };
  }

  return { rows: [{ value: sanitizeValue(parsed) }], format: 'json' };
}

/**
 * Parses raw text content (CSV, TSV, TXT, JSON, NDJSON, GeoJSON, XML) into a profiled Dataset.
 */
export async function parseTextData(text: string, fileName: string): Promise<Dataset> {
  const ext = getFileExtension(fileName);
  const baseName = stripExtension(fileName);

  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
    const delimiter = ext === 'tsv' ? '\t' : ext === 'csv' ? ',' : undefined;
    const rows = parseDelimitedText(text, fileName, delimiter);
    return profileDataset(createDatasetId(), baseName, ext, rows, { fileName });
  }

  if (ext === 'json' || ext === 'ndjson' || ext === 'jsonl' || ext === 'geojson') {
    const { rows, format, geoJson } = parseJsonOrGeoJson(text, fileName);
    return profileDataset(createDatasetId(), baseName, format, rows, { fileName, geoJson });
  }

  if (ext === 'xml') {
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      trimValues: true,
    });
    const parsed = parser.parse(text) as unknown;
    const rows = findBestXmlArray(parsed);
    return profileDataset(createDatasetId(), baseName, 'xml', rows, { fileName });
  }

  // Fallback: attempt delimited text parsing
  const rows = parseDelimitedText(text, fileName);
  return profileDataset(createDatasetId(), baseName, ext || 'txt', rows, { fileName });
}

async function parseExcelBuffer(buffer: ArrayBuffer, fileName: string): Promise<Dataset[]> {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const baseName = stripExtension(fileName);
  const ext = getFileExtension(fileName) || 'xlsx';
  const datasets: Dataset[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
    if (rawRows.length === 0 && workbook.SheetNames.length > 1) continue;
    const rows = rawRows.map((row) => flattenRecord(row));
    const dsName = workbook.SheetNames.length === 1 ? baseName : `${baseName} (${sheetName})`;
    datasets.push(
      profileDataset(createDatasetId(), dsName, ext, rows, { fileName })
    );
  }

  if (datasets.length === 0) {
    datasets.push(profileDataset(createDatasetId(), baseName, ext, [], { fileName }));
  }

  return datasets;
}

async function parseSqliteBuffer(buffer: ArrayBuffer, fileName: string): Promise<Dataset[]> {
  const SQL = await initSqlJs({ locateFile: () => './sql-wasm.wasm' });
  const db = new SQL.Database(new Uint8Array(buffer));
  const baseName = stripExtension(fileName);
  const ext = getFileExtension(fileName) || 'sqlite';

  try {
    const tablesRes = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    );
    const tableNames: string[] =
      tablesRes.length > 0
        ? tablesRes[0].values.map((row) => String(row[0]))
        : [];

    if (tableNames.length === 0) {
      return [profileDataset(createDatasetId(), baseName, ext, [], { fileName })];
    }

    const datasets: Dataset[] = [];
    for (const tableName of tablesRes[0].values.map((r) => String(r[0]))) {
      const escapedTable = `"${tableName.replace(/"/g, '""')}"`;
      const queryRes = db.exec(`SELECT * FROM ${escapedTable}`);
      const rows: Record<string, unknown>[] = [];
      if (queryRes.length > 0) {
        const { columns, values } = queryRes[0];
        for (const valRow of values) {
          const obj: Record<string, unknown> = {};
          columns.forEach((col, i) => {
            obj[col] = sanitizeValue(valRow[i]);
          });
          rows.push(obj);
        }
      }
      const dsName = tableNames.length === 1 ? baseName : `${baseName}.${tableName}`;
      datasets.push(profileDataset(createDatasetId(), dsName, ext, rows, { fileName }));
    }

    return datasets;
  } finally {
    db.close();
  }
}

async function parseParquetBuffer(buffer: ArrayBuffer, fileName: string): Promise<Dataset[]> {
  const baseName = stripExtension(fileName);
  const rawRows = await parquetReadObjects({
    file: {
      byteLength: buffer.byteLength,
      slice: (start: number, end?: number) => buffer.slice(start, end),
    },
  });
  const rows = rawRows.map((row) => flattenRecord(row as Record<string, unknown>));
  return [profileDataset(createDatasetId(), baseName, 'parquet', rows, { fileName })];
}

async function parseShapefileBuffer(buffer: ArrayBuffer, fileName: string): Promise<Dataset[]> {
  const baseName = stripExtension(fileName);
  const ext = getFileExtension(fileName) || 'shp';
  const parsed = await shp(buffer);
  const collections: ShpGeoJsonCollection[] = Array.isArray(parsed) ? parsed : [parsed];

  return collections.map((collection, idx) => {
    const rows = extractGeoJsonRows(collection);
    const suffix = collections.length > 1 ? ` (${collection.fileName ?? idx + 1})` : '';
    return profileDataset(createDatasetId(), `${baseName}${suffix}`, ext, rows, {
      fileName,
      geoJson: collection,
    });
  });
}

async function parseBufferByFileName(buffer: ArrayBuffer, fileName: string): Promise<Dataset[]> {
  const ext = getFileExtension(fileName);

  if (ext === 'xlsx' || ext === 'xls') {
    return parseExcelBuffer(buffer, fileName);
  }
  if (ext === 'db' || ext === 'sqlite' || ext === 'sqlite3') {
    return parseSqliteBuffer(buffer, fileName);
  }
  if (ext === 'parquet') {
    return parseParquetBuffer(buffer, fileName);
  }
  if (ext === 'zip' || ext === 'shp') {
    return parseShapefileBuffer(buffer, fileName);
  }

  const decoder = new TextDecoder('utf-8');
  const text = decoder.decode(buffer);
  const ds = await parseTextData(text, fileName);
  return [ds];
}

/**
 * Imports one or more local File objects into profiled Dataset instances.
 * Supports CSV, TSV, TXT, JSON, NDJSON, GeoJSON, XLSX/XLS, XML, SQLite, Parquet, and Shapefile (.zip/.shp).
 */
export async function importFiles(files: File[]): Promise<Dataset[]> {
  const imported: Dataset[] = [];

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const parsedDatasets = await parseBufferByFileName(buffer, file.name);
    const fileWithPath = file as File & { path?: string };
    for (const ds of parsedDatasets) {
      if (fileWithPath.path) {
        ds.filePath = fileWithPath.path;
      }
      imported.push(ds);
    }
  }

  return imported;
}

/**
 * Re-parses a fresh ArrayBuffer for an existing Dataset while preserving its ID, name, and file metadata.
 */
export async function refreshDatasetFromBuffer(
  dataset: Dataset,
  buffer: ArrayBuffer
): Promise<Dataset> {
  const targetFileName = dataset.fileName ?? `${dataset.name}.${dataset.sourceFormat || 'csv'}`;
  const parsed = await parseBufferByFileName(buffer, targetFileName);
  const matched =
    parsed.find((item) => item.name === dataset.name) ?? parsed[0];

  if (!matched) {
    throw new Error(`No data found while refreshing "${dataset.name}"`);
  }

  return {
    ...matched,
    id: dataset.id,
    name: dataset.name,
    fileName: dataset.fileName ?? matched.fileName,
    filePath: dataset.filePath ?? matched.filePath,
  };
}
