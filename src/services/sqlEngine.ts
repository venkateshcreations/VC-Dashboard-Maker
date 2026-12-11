import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { ColumnProfile, Dataset } from '@/types';

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({ locateFile: () => './sql-wasm.wasm' });
  }
  return sqlJsPromise;
}

/** Sanitizes an arbitrary dataset or column name into a safe SQLite identifier `[a-zA-Z0-9_]`. */
function sanitizeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `t_${cleaned}` : cleaned;
}

function mapColumnSqlType(col: ColumnProfile): string {
  if (col.type === 'integer') return 'INTEGER';
  if (col.type === 'number') return 'REAL';
  if (col.type === 'boolean') return 'INTEGER';
  return 'TEXT';
}

function toSqlValue(val: unknown): string | number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'bigint') return Number(val);
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

/**
 * Executes a SQL query locally in-memory against the provided datasets using WebAssembly SQLite (sql.js).
 * Each dataset is registered under its sanitized `[a-zA-Z0-9_]` name as well as positional aliases `t1`, `t2`, etc.
 */
export async function executeLocalSql(
  sql: string,
  datasets: Dataset[]
): Promise<{
  columns: string[];
  rows: Record<string, unknown>[];
  executionMs: number;
  error?: string;
}> {
  const start = performance.now();
  const trimmedSql = sql.trim();

  if (!trimmedSql) {
    return {
      columns: [],
      rows: [],
      executionMs: 0,
      error: 'SQL query cannot be empty',
    };
  }

  let db: InstanceType<SqlJsStatic['Database']> | null = null;

  try {
    const SQL = await getSqlJs();
    db = new SQL.Database();

    const usedTableNames = new Set<string>();
    const createdTables: { tableName: string; aliasName: string }[] = [];

    for (let i = 0; i < datasets.length; i++) {
      const ds = datasets[i];
      let tableName = sanitizeIdentifier(ds.name, `dataset_${i + 1}`);
      if (usedTableNames.has(tableName.toLowerCase())) {
        tableName = `${tableName}_${i + 1}`;
      }
      usedTableNames.add(tableName.toLowerCase());

      const cols =
        ds.columns.length > 0
          ? ds.columns
          : [{ name: '_empty', originalName: '_empty', type: 'string', role: 'dimension', missingCount: 0, uniqueCount: 0, sampleValues: [] } as ColumnProfile];

      const colDefs = cols
        .map((c) => `"${c.name.replace(/"/g, '""')}" ${mapColumnSqlType(c)}`)
        .join(', ');

      db.run(`CREATE TABLE "${tableName}" (${colDefs})`);

      if (ds.rows.length > 0 && ds.columns.length > 0) {
        const colNamesSql = cols
          .map((c) => `"${c.name.replace(/"/g, '""')}"`)
          .join(', ');
        const placeholders = cols.map(() => '?').join(', ');
        const stmt = db.prepare(`INSERT INTO "${tableName}" (${colNamesSql}) VALUES (${placeholders})`);

        db.run('BEGIN TRANSACTION');
        try {
          for (const row of ds.rows) {
            const values = cols.map((c) => toSqlValue(row[c.name]));
            stmt.run(values);
          }
          db.run('COMMIT');
        } catch (insertErr) {
          db.run('ROLLBACK');
          throw insertErr;
        } finally {
          stmt.free();
        }
      }

      createdTables.push({ tableName, aliasName: `t${i + 1}` });
    }

    // Register positional aliases (t1, t2, ...) as lightweight views when they don't collide
    for (const { tableName, aliasName } of createdTables) {
      if (!usedTableNames.has(aliasName.toLowerCase())) {
        usedTableNames.add(aliasName.toLowerCase());
        db.run(`CREATE VIEW "${aliasName}" AS SELECT * FROM "${tableName}"`);
      }
    }

    const results = db.exec(trimmedSql);
    const executionMs = Number((performance.now() - start).toFixed(2));

    if (results.length === 0) {
      return { columns: [], rows: [], executionMs };
    }

    const lastResult = results[results.length - 1];
    const columns = lastResult.columns;
    const rows: Record<string, unknown>[] = lastResult.values.map((valRow) => {
      const obj: Record<string, unknown> = {};
      columns.forEach((col, idx) => {
        obj[col] = valRow[idx] ?? null;
      });
      return obj;
    });

    return { columns, rows, executionMs };
  } catch (err) {
    const executionMs = Number((performance.now() - start).toFixed(2));
    return {
      columns: [],
      rows: [],
      executionMs,
      error: err instanceof Error ? err.message : 'SQL execution failed',
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}
