import React, { useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  Terminal,
  Play,
  Bookmark,
  History,
  Download,
  Database,
  ChevronRight,
  ChevronDown,
  Trash2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Loader2,
  Plus,
} from 'lucide-react';
import { executeLocalSql } from '@/services/sqlEngine';
import { profileDataset } from '@/services/dataProfiler';
import { useAppStore } from '@/store/useAppStore';

interface QueryHistoryEntry {
  id: string;
  sql: string;
  executedAt: string;
  executionMs: number;
  rowCount: number;
  error?: string;
}

function sanitizeTableIdentifier(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `t_${cleaned}` : cleaned;
}

export const SqlStudioPage: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const savedQueries = useAppStore((s) => s.savedQueries);
  const saveSqlQuery = useAppStore((s) => s.saveSqlQuery);
  const deleteSqlQuery = useAppStore((s) => s.deleteSqlQuery);
  const addDatasets = useAppStore((s) => s.addDatasets);

  const firstTableName = useMemo(() => {
    if (datasets.length === 0) return 't1';
    return sanitizeTableIdentifier(datasets[0].name, 'dataset_1');
  }, [datasets]);

  const [sql, setSql] = useState<string>(
    savedQueries[0]?.sql || `SELECT *\nFROM ${firstTableName}\nLIMIT 50;`
  );
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<{
    columns: string[];
    rows: Record<string, unknown>[];
    executionMs: number;
    error?: string;
  } | null>(null);

  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (datasets[0]) init[datasets[0].id] = true;
    return init;
  });

  const [sideTab, setSideTab] = useState<'saved' | 'history'>('saved');
  const [history, setHistory] = useState<QueryHistoryEntry[]>([]);
  const [saveName, setSaveName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [exportDatasetName, setExportDatasetName] = useState('SQL Query Result');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const schemaTables = useMemo(() => {
    const used = new Set<string>();
    return datasets.map((ds, idx) => {
      let tableName = sanitizeTableIdentifier(ds.name, `dataset_${idx + 1}`);
      if (used.has(tableName.toLowerCase())) {
        tableName = `${tableName}_${idx + 1}`;
      }
      used.add(tableName.toLowerCase());
      return {
        dataset: ds,
        tableName,
        alias: `t${idx + 1}`,
      };
    });
  }, [datasets]);

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setSql((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? sql.length;
    const end = el.selectionEnd ?? sql.length;
    const next = sql.slice(0, start) + snippet + sql.slice(end);
    setSql(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleRunQuery = async () => {
    if (!sql.trim() || isRunning) return;
    setIsRunning(true);
    setToastMsg(null);
    try {
      const res = await executeLocalSql(sql, datasets);
      setResult(res);
      setHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          sql: sql.trim(),
          executedAt: new Date().toLocaleTimeString(),
          executionMs: res.executionMs,
          rowCount: res.rows.length,
          error: res.error,
        },
        ...prev.slice(0, 19),
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveQuery = () => {
    const name = saveName.trim();
    if (!name || !sql.trim()) return;
    saveSqlQuery(name, sql);
    setSaveName('');
    setShowSaveInput(false);
    setToastMsg(`Saved query "${name}".`);
  };

  const handleExportCsv = () => {
    if (!result || result.rows.length === 0) return;
    const csv = Papa.unparse(result.rows, { columns: result.columns });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(exportDatasetName || 'sql_result').replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAsDataset = () => {
    if (!result || result.rows.length === 0) return;
    const name = exportDatasetName.trim() || `SQL Result ${new Date().toLocaleTimeString()}`;
    const ds = profileDataset(
      `ds_sql_${Date.now().toString(36)}`,
      name,
      'sql',
      result.rows
    );
    addDatasets([ds]);
    setToastMsg(`Saved "${ds.name}" (${ds.rowCount.toLocaleString()} rows) to workspace datasets.`);
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-950 text-slate-100">
      {/* Left Schema Explorer */}
      <aside className="w-72 border-r border-slate-800/80 bg-slate-900/50 flex flex-col overflow-hidden shrink-0">
        <div className="px-4 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Schema Explorer
            </h2>
          </div>
          <span className="text-[10px] text-slate-500">{schemaTables.length} tables</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {schemaTables.map(({ dataset, tableName, alias }) => {
            const isExpanded = !!expandedTables[dataset.id];
            return (
              <div
                key={dataset.id}
                className="rounded-xl border border-slate-800/80 bg-slate-950/60 overflow-hidden"
              >
                <div className="flex items-center justify-between px-2.5 py-2 hover:bg-slate-800/40">
                  <button
                    onClick={() =>
                      setExpandedTables((prev) => ({ ...prev, [dataset.id]: !prev[dataset.id] }))
                    }
                    className="flex items-center gap-1.5 text-left min-w-0 flex-1"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        insertAtCursor(tableName);
                      }}
                      title={`Click to insert "${tableName}" (alias: ${alias})`}
                      className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 truncate cursor-pointer"
                    >
                      {tableName}
                    </span>
                  </button>
                  <button
                    onClick={() => insertAtCursor(alias)}
                    title={`Insert positional alias ${alias}`}
                    className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 hover:text-white shrink-0"
                  >
                    {alias}
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-800/60 px-2.5 py-1.5 space-y-1 bg-slate-950/90">
                    {dataset.columns.map((col) => {
                      const sqlType =
                        col.type === 'integer'
                          ? 'INT'
                          : col.type === 'number'
                            ? 'REAL'
                            : 'TEXT';
                      const safeInsert = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(col.name)
                        ? col.name
                        : `"${col.name}"`;
                      return (
                        <button
                          key={col.name}
                          onClick={() => insertAtCursor(safeInsert)}
                          className="w-full flex items-center justify-between px-1.5 py-1 rounded hover:bg-slate-800/60 text-left transition"
                        >
                          <span className="text-[11px] text-slate-300 truncate">{col.name}</span>
                          <span className="text-[9px] font-mono text-slate-500 ml-2 shrink-0">
                            {sqlType}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Saved Queries / History Switcher */}
        <div className="border-t border-slate-800/80 flex flex-col max-h-64">
          <div className="flex border-b border-slate-800/80 bg-slate-900/80">
            <button
              onClick={() => setSideTab('saved')}
              className={`flex-1 py-2 text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                sideTab === 'saved' ? 'text-indigo-300 border-b-2 border-indigo-500' : 'text-slate-400'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved ({savedQueries.length})
            </button>
            <button
              onClick={() => setSideTab('history')}
              className={`flex-1 py-2 text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                sideTab === 'history' ? 'text-indigo-300 border-b-2 border-indigo-500' : 'text-slate-400'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              History ({history.length})
            </button>
          </div>

          <div className="overflow-y-auto p-2 space-y-1.5 flex-1">
            {sideTab === 'saved' ? (
              savedQueries.length === 0 ? (
                <p className="text-[11px] text-slate-500 p-2 text-center">No saved queries</p>
              ) : (
                savedQueries.map((q) => (
                  <div
                    key={q.id}
                    className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800/70 cursor-pointer"
                    onClick={() => setSql(q.sql)}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-200 truncate">{q.name}</div>
                      <div className="text-[10px] font-mono text-slate-500 truncate">{q.sql}</div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSqlQuery(q.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )
            ) : history.length === 0 ? (
              <p className="text-[11px] text-slate-500 p-2 text-center">Run a query to see history</p>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  onClick={() => setSql(h.sql)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800/70 cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">{h.executedAt}</span>
                    <span className={h.error ? 'text-rose-400' : 'text-emerald-400'}>
                      {h.error ? 'Error' : `${h.rowCount} rows · ${h.executionMs}ms`}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-300 truncate">{h.sql}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>

      {/* Main Editor + Results */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-800/80 bg-slate-900/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <div>
              <h1 className="text-base font-bold text-white leading-tight">
                Local SQLite WASM Studio
              </h1>
              <p className="text-[11px] text-slate-400">
                100% offline in-memory SQL engine · Press Ctrl+Enter to execute
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showSaveInput ? (
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  type="text"
                  placeholder="Query name..."
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveQuery()}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white outline-none"
                />
                <button
                  onClick={handleSaveQuery}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  onClick={() => setShowSaveInput(false)}
                  className="px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowSaveInput(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
              >
                <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                Save Query
              </button>
            )}

            <button
              onClick={() => void handleRunQuery()}
              disabled={isRunning || !sql.trim()}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition"
            >
              {isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Run Query (Ctrl+Enter)
            </button>
          </div>
        </div>

        {/* SQL Editor Textarea */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-950">
          <textarea
            ref={textareaRef}
            rows={7}
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleRunQuery();
              }
            }}
            spellCheck={false}
            placeholder="SELECT * FROM global_sales_2026 LIMIT 50;"
            className="w-full rounded-xl bg-slate-900/90 border border-slate-800 focus:border-indigo-500 p-4 font-mono text-xs text-cyan-100 leading-relaxed outline-none resize-y"
          />
        </div>

        {/* Toast */}
        {toastMsg && (
          <div className="mx-4 mt-3 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </span>
            <button onClick={() => setToastMsg(null)} className="text-emerald-300 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Result Preview */}
        <div className="flex-1 flex flex-col overflow-hidden p-4 gap-3">
          {result?.error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">SQL Execution Error</div>
                <div className="font-mono mt-1 text-rose-300">{result.error}</div>
              </div>
            </div>
          ) : result ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-white">
                    {result.rows.length.toLocaleString()} row{result.rows.length === 1 ? '' : 's'} returned
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {result.executionMs} ms
                  </span>
                </div>

                {result.rows.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={exportDatasetName}
                      onChange={(e) => setExportDatasetName(e.target.value)}
                      placeholder="Dataset / File name"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <button
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200"
                    >
                      <Download className="w-3.5 h-3.5 text-cyan-400" />
                      Export CSV
                    </button>
                    <button
                      onClick={handleSaveAsDataset}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-semibold text-emerald-200"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Save as Dataset
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-auto">
                {result.columns.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Query executed successfully (no rows returned).
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-900 border-b border-slate-800">
                      <tr>
                        <th className="px-3 py-2 text-[10px] text-slate-500 w-10">#</th>
                        {result.columns.map((col) => (
                          <th key={col} className="px-3 py-2 font-semibold text-slate-200 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {result.rows.slice(0, 200).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/40">
                          <td className="px-3 py-1.5 text-slate-500 font-mono text-[10px]">{idx + 1}</td>
                          {result.columns.map((col) => {
                            const val = row[col];
                            const isNull = val === null || val === undefined;
                            return (
                              <td
                                key={col}
                                className={`px-3 py-1.5 whitespace-nowrap max-w-[240px] truncate ${
                                  isNull ? 'text-slate-600 italic' : 'text-slate-300'
                                }`}
                              >
                                {isNull ? 'null' : String(val)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 rounded-2xl border border-dashed border-slate-800 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Terminal className="w-8 h-8 text-slate-700" />
              <p className="text-xs">Write a SQL query above and press Ctrl+Enter or click Run Query.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
