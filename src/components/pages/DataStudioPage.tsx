import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Wand2,
  Calculator,
  Table2,
  Undo2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  ArrowUpDown,
  Filter,
  Columns,
  Type,
  Sparkles,
  GitMerge,
  Layers,
  Eraser,
  CopyMinus,
} from 'lucide-react';
import {
  AggregationType,
  ColumnDataType,
  Dataset,
  WidgetFilter,
} from '@/types';
import { useAppStore } from '@/store/useAppStore';
import {
  appendDatasets,
  convertColumnType,
  deleteColumn,
  filterRows,
  formatTextColumn,
  groupAndAggregate,
  handleNulls,
  joinDatasets,
  pivotDataset,
  removeDuplicates,
  renameColumn,
  selectColumns,
  sortRows,
  unpivotDataset,
} from '@/services/dataTransformer';
import { evaluateFormula, validateFormula } from '@/services/formulaEngine';
import { profileDataset } from '@/services/dataProfiler';

type StudioTab = 'transform' | 'formula' | 'pivot';
type TransformOp =
  | 'select'
  | 'rename'
  | 'delete'
  | 'type'
  | 'text'
  | 'nulls'
  | 'dedup'
  | 'filter'
  | 'sort'
  | 'group'
  | 'merge'
  | 'unpivot';

const FORMULA_FUNCTIONS = [
  { label: 'SUM(col)', snippet: 'SUM([Revenue])' },
  { label: 'AVG(col)', snippet: 'AVG([Revenue])' },
  { label: 'MIN(col)', snippet: 'MIN([Revenue])' },
  { label: 'MAX(col)', snippet: 'MAX([Revenue])' },
  { label: 'ABS(x)', snippet: 'ABS([Profit])' },
  { label: 'ROUND(x, n)', snippet: 'ROUND([Profit] / [Revenue] * 100, 2)' },
  { label: 'IF(cond, a, b)', snippet: 'IF([Profit] > 0, "Profitable", "Loss")' },
  { label: 'RUNNING_TOTAL(col)', snippet: 'RUNNING_TOTAL([Revenue])' },
  { label: 'MOVING_AVG(col, n)', snippet: 'MOVING_AVG([Revenue], 3)' },
  { label: 'PCT_OF_TOTAL(col)', snippet: 'PCT_OF_TOTAL([Revenue])' },
  { label: 'YOY_GROWTH(col)', snippet: 'YOY_GROWTH([Revenue])' },
];

export const DataStudioPage: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const activeDatasetId = useAppStore((s) => s.activeDatasetId);
  const setActiveDatasetId = useAppStore((s) => s.setActiveDatasetId);
  const updateDataset = useAppStore((s) => s.updateDataset);
  const addDatasets = useAppStore((s) => s.addDatasets);
  const setActiveNav = useAppStore((s) => s.setActiveNav);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) || datasets[0] || null,
    [datasets, activeDatasetId]
  );

  const [tab, setTab] = useState<StudioTab>('transform');
  const [activeOp, setActiveOp] = useState<TransformOp>('filter');
  const [undoStack, setUndoStack] = useState<Dataset[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Transform controls state
  const colNames = useMemo(
    () => (activeDataset ? activeDataset.columns.map((c) => c.name) : []),
    [activeDataset]
  );

  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [targetCol, setTargetCol] = useState<string>('');
  const [renameTo, setRenameTo] = useState<string>('');
  const [targetType, setTargetType] = useState<ColumnDataType>('number');
  const [textMode, setTextMode] = useState<'upper' | 'lower' | 'trim' | 'title'>('title');
  const [nullStrategy, setNullStrategy] = useState<'drop' | 'fill-zero' | 'fill-mean' | 'fill-custom'>('fill-zero');
  const [nullCustomVal, setNullCustomVal] = useState<string>('');
  const [dedupCols, setDedupCols] = useState<string[]>([]);
  const [filterOp, setFilterOp] = useState<WidgetFilter['operator']>('contains');
  const [filterVal, setFilterVal] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Group & Aggregate
  const [groupCols, setGroupCols] = useState<string[]>([]);
  const [aggCol, setAggCol] = useState<string>('');
  const [aggType, setAggType] = useState<AggregationType>('sum');
  const [aggAlias, setAggAlias] = useState<string>('');

  // Merge / Join / Append
  const [mergeMode, setMergeMode] = useState<'join' | 'append'>('join');
  const [secondDatasetId, setSecondDatasetId] = useState<string>('');
  const [joinType, setJoinType] = useState<'inner' | 'left' | 'right'>('left');
  const [leftKey, setLeftKey] = useState<string>('');
  const [rightKey, setRightKey] = useState<string>('');
  const [mergedName, setMergedName] = useState<string>('');

  // Unpivot
  const [unpivotIdCols, setUnpivotIdCols] = useState<string[]>([]);
  const [unpivotValCols, setUnpivotValCols] = useState<string[]>([]);
  const [unpivotVarName, setUnpivotVarName] = useState<string>('Metric');
  const [unpivotValName, setUnpivotValName] = useState<string>('Value');

  // Formula Editor state
  const [formulaColName, setFormulaColName] = useState<string>('ProfitMarginPct');
  const [formulaExpr, setFormulaExpr] = useState<string>('ROUND([Profit] / [Revenue] * 100, 2)');

  // Pivot Builder state
  const [pivotRowCols, setPivotRowCols] = useState<string[]>([]);
  const [pivotCol, setPivotCol] = useState<string>('');
  const [pivotValCol, setPivotValCol] = useState<string>('');
  const [pivotAgg, setPivotAgg] = useState<AggregationType>('sum');
  const [pivotName, setPivotName] = useState<string>('');

  useEffect(() => {
    if (!activeDataset) return;
    const cols = activeDataset.columns.map((c) => c.name);
    setSelectedCols(cols);
    setTargetCol(cols[0] || '');
    setLeftKey(cols[0] || '');
    const measureCol = activeDataset.columns.find((c) => c.role === 'measure')?.name || cols[0] || '';
    const dimCols = activeDataset.columns.filter((c) => c.role !== 'measure').map((c) => c.name);
    setAggCol(measureCol);
    setGroupCols(dimCols.slice(0, 1));
    setPivotRowCols(dimCols.slice(0, 1));
    setPivotCol(dimCols[1] || dimCols[0] || '');
    setPivotValCol(measureCol);
    setPivotName(`${activeDataset.name} (Pivot)`);
    setUnpivotIdCols(dimCols.slice(0, 1));
    setUnpivotValCols(
      activeDataset.columns.filter((c) => c.role === 'measure').slice(0, 3).map((c) => c.name)
    );
  }, [activeDataset?.id]);

  useEffect(() => {
    const other = datasets.find((d) => d.id !== activeDataset?.id);
    if (other) {
      setSecondDatasetId(other.id);
      setRightKey(other.columns[0]?.name || '');
    }
  }, [datasets, activeDataset?.id]);

  const secondDataset = useMemo(
    () => datasets.find((d) => d.id === secondDatasetId) || null,
    [datasets, secondDatasetId]
  );

  const commitTransform = (next: Dataset, message: string) => {
    if (!activeDataset) return;
    setUndoStack((prev) => [...prev.slice(-14), activeDataset]);
    updateDataset(next);
    setStatusMsg(message);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    updateDataset(previous);
    setStatusMsg(`Reverted last transformation on "${previous.name}".`);
  };

  const formulaValidation = useMemo(() => {
    if (!activeDataset) return { valid: false, error: 'No active dataset' };
    return validateFormula(formulaExpr, colNames);
  }, [activeDataset, formulaExpr, colNames]);

  const formulaPreview = useMemo(() => {
    if (!activeDataset || !formulaValidation.valid) return null;
    return evaluateFormula(formulaExpr, activeDataset.rows.slice(0, 8));
  }, [activeDataset, formulaExpr, formulaValidation.valid]);

  const pivotPreview = useMemo(() => {
    if (!activeDataset || pivotRowCols.length === 0 || !pivotCol || !pivotValCol) return null;
    try {
      return pivotDataset(activeDataset, pivotRowCols, pivotCol, pivotValCol, pivotAgg);
    } catch {
      return null;
    }
  }, [activeDataset, pivotRowCols, pivotCol, pivotValCol, pivotAgg]);

  const handleCreateCalculatedColumn = () => {
    if (!activeDataset || !formulaValidation.valid) return;
    const cleanName = formulaColName.trim();
    if (!cleanName) return;

    const result = evaluateFormula(formulaExpr, activeDataset.rows);
    if (result.error) {
      setStatusMsg(`Formula error: ${result.error}`);
      return;
    }

    const nextRows = activeDataset.rows.map((row, idx) => ({
      ...row,
      [cleanName]: result.values[idx],
    }));

    const profiled = profileDataset(
      activeDataset.id,
      activeDataset.name,
      activeDataset.sourceFormat,
      nextRows,
      {
        fileName: activeDataset.fileName,
        filePath: activeDataset.filePath,
        geoJson: activeDataset.geoJson,
      }
    );

    commitTransform(profiled, `Added calculated column "${cleanName}".`);
  };

  const toggleInList = (list: string[], val: string, setter: (next: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  if (!activeDataset) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950 text-slate-300 space-y-4">
        <Database className="w-12 h-12 text-slate-600" />
        <p className="text-sm font-medium">No datasets in workspace yet.</p>
        <button
          onClick={() => setActiveNav('import')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
        >
          Import Data
        </button>
      </div>
    );
  }

  const opButtons: { id: TransformOp; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'filter', label: 'Filter Rows', icon: Filter },
    { id: 'sort', label: 'Sort', icon: ArrowUpDown },
    { id: 'select', label: 'Select Cols', icon: Columns },
    { id: 'rename', label: 'Rename Col', icon: Type },
    { id: 'delete', label: 'Delete Col', icon: Trash2 },
    { id: 'type', label: 'Convert Type', icon: Sparkles },
    { id: 'text', label: 'Text Format', icon: Type },
    { id: 'nulls', label: 'Nulls', icon: Eraser },
    { id: 'dedup', label: 'Deduplicate', icon: CopyMinus },
    { id: 'group', label: 'Group & Agg', icon: Layers },
    { id: 'merge', label: 'Join / Append', icon: GitMerge },
    { id: 'unpivot', label: 'Unpivot', icon: Table2 },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Studio Header */}
      <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-900/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Wand2 className="w-5 h-5 text-indigo-400" />
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">Data Preparation Studio</h1>
            <p className="text-[11px] text-slate-400">
              {activeDataset.rowCount.toLocaleString()} rows · {activeDataset.columns.length} cols ·{' '}
              {activeDataset.duplicateCount} duplicates · Quality {activeDataset.qualityScore}%
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dataset Selector */}
          <select
            value={activeDataset.id}
            onChange={(e) => {
              setActiveDatasetId(e.target.value);
              setUndoStack([]);
              setStatusMsg(null);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-medium text-white outline-none"
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.name} ({ds.rowCount.toLocaleString()} rows)
              </option>
            ))}
          </select>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo ({undoStack.length})
          </button>

          {/* Studio Mode Tabs */}
          <div className="flex rounded-xl bg-slate-900 border border-slate-800 p-0.5">
            <button
              onClick={() => setTab('transform')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                tab === 'transform' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Transform & Preview
            </button>
            <button
              onClick={() => setTab('formula')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                tab === 'formula' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Formula Editor
            </button>
            <button
              onClick={() => setTab('pivot')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                tab === 'pivot' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Pivot Table Builder
            </button>
          </div>
        </div>
      </div>

      {/* Status Notification */}
      {statusMsg && (
        <div className="mx-6 mt-3 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {statusMsg}
          </span>
          <button onClick={() => setStatusMsg(null)} className="text-emerald-300 hover:text-white text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: TRANSFORM & PREVIEW */}
      {tab === 'transform' && (
        <div className="flex-1 flex flex-col overflow-hidden p-6 gap-4">
          {/* Operation Selector Bar */}
          <div className="flex flex-wrap gap-1.5">
            {opButtons.map((op) => {
              const Icon = op.icon;
              const isActive = activeOp === op.id;
              return (
                <button
                  key={op.id}
                  onClick={() => setActiveOp(op.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                    isActive
                      ? 'bg-indigo-600/20 border-indigo-500 text-white'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {op.label}
                </button>
              );
            })}
          </div>

          {/* Active Operation Parameter Panel */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            {activeOp === 'select' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {colNames.map((col) => (
                    <label
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCols.includes(col)}
                        onChange={() => toggleInList(selectedCols, col, setSelectedCols)}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={() =>
                    selectedCols.length > 0 &&
                    commitTransform(
                      selectColumns(activeDataset, selectedCols),
                      `Kept ${selectedCols.length} selected column(s).`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Apply Column Selection
                </button>
              </div>
            )}

            {activeOp === 'rename' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="text"
                  placeholder="New column name"
                  value={renameTo}
                  onChange={(e) => setRenameTo(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  onClick={() => {
                    if (!targetCol || !renameTo.trim()) return;
                    commitTransform(
                      renameColumn(activeDataset, targetCol, renameTo),
                      `Renamed "${targetCol}" to "${renameTo.trim()}".`
                    );
                    setTargetCol(renameTo.trim());
                    setRenameTo('');
                  }}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Rename Column
                </button>
              </div>
            )}

            {activeOp === 'delete' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (!targetCol || colNames.length <= 1) return;
                    commitTransform(
                      deleteColumn(activeDataset, targetCol),
                      `Deleted column "${targetCol}".`
                    );
                  }}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                >
                  Delete Column
                </button>
              </div>
            )}

            {activeOp === 'type' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as ColumnDataType)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="string">string</option>
                  <option value="number">number</option>
                  <option value="integer">integer</option>
                  <option value="boolean">boolean</option>
                  <option value="date">date</option>
                  <option value="geo">geo</option>
                </select>
                <button
                  onClick={() =>
                    targetCol &&
                    commitTransform(
                      convertColumnType(activeDataset, targetCol, targetType),
                      `Converted "${targetCol}" to ${targetType}.`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Convert Type
                </button>
              </div>
            )}

            {activeOp === 'text' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={textMode}
                  onChange={(e) => setTextMode(e.target.value as 'upper' | 'lower' | 'trim' | 'title')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="upper">UPPERCASE</option>
                  <option value="lower">lowercase</option>
                  <option value="trim">Trim Whitespace</option>
                  <option value="title">Title Case</option>
                </select>
                <button
                  onClick={() =>
                    targetCol &&
                    commitTransform(
                      formatTextColumn(activeDataset, targetCol, textMode),
                      `Formatted "${targetCol}" (${textMode}).`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Apply Formatting
                </button>
              </div>
            )}

            {activeOp === 'nulls' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={nullStrategy}
                  onChange={(e) =>
                    setNullStrategy(e.target.value as 'drop' | 'fill-zero' | 'fill-mean' | 'fill-custom')
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="drop">Drop Missing Rows</option>
                  <option value="fill-zero">Fill with Zero (0)</option>
                  <option value="fill-mean">Fill with Column Mean</option>
                  <option value="fill-custom">Fill with Custom Value</option>
                </select>
                {nullStrategy === 'fill-custom' && (
                  <input
                    type="text"
                    placeholder="Custom fill value"
                    value={nullCustomVal}
                    onChange={(e) => setNullCustomVal(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                )}
                <button
                  onClick={() =>
                    targetCol &&
                    commitTransform(
                      handleNulls(activeDataset, targetCol, nullStrategy, nullCustomVal),
                      `Applied null strategy "${nullStrategy}" on "${targetCol}".`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Handle Nulls
                </button>
              </div>
            )}

            {activeOp === 'dedup' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-400">
                  Optional subset columns (leave all unchecked to deduplicate across entire row):
                </div>
                <div className="flex flex-wrap gap-2">
                  {colNames.map((col) => (
                    <label
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={dedupCols.includes(col)}
                        onChange={() => toggleInList(dedupCols, col, setDedupCols)}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={() =>
                    commitTransform(
                      removeDuplicates(activeDataset, dedupCols.length > 0 ? dedupCols : undefined),
                      `Removed duplicate rows.`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Remove Duplicates
                </button>
              </div>
            )}

            {activeOp === 'filter' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={filterOp}
                  onChange={(e) => setFilterOp(e.target.value as WidgetFilter['operator'])}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="contains">contains</option>
                  <option value="eq">equals (=)</option>
                  <option value="neq">not equals (!=)</option>
                  <option value="gt">greater than (&gt;)</option>
                  <option value="gte">greater or equal (&gt;=)</option>
                  <option value="lt">less than (&lt;)</option>
                  <option value="lte">less or equal (&lt;=)</option>
                </select>
                <input
                  type="text"
                  placeholder="Filter value..."
                  value={filterVal}
                  onChange={(e) => setFilterVal(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  onClick={() =>
                    targetCol &&
                    commitTransform(
                      filterRows(activeDataset, [{ column: targetCol, operator: filterOp, value: filterVal }]),
                      `Filtered rows where ${targetCol} ${filterOp} "${filterVal}".`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Apply Filter
                </button>
              </div>
            )}

            {activeOp === 'sort' && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={targetCol}
                  onChange={(e) => setTargetCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={sortDir}
                  onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="asc">Ascending (A → Z / 0 → 9)</option>
                  <option value="desc">Descending (Z → A / 9 → 0)</option>
                </select>
                <button
                  onClick={() =>
                    targetCol &&
                    commitTransform(
                      sortRows(activeDataset, targetCol, sortDir),
                      `Sorted by "${targetCol}" (${sortDir}).`
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Sort Rows
                </button>
              </div>
            )}

            {activeOp === 'group' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Group By:</span>
                  {colNames.map((col) => (
                    <label
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={groupCols.includes(col)}
                        onChange={() => toggleInList(groupCols, col, setGroupCols)}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={aggCol}
                    onChange={(e) => setAggCol(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    {colNames.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={aggType}
                    onChange={(e) => setAggType(e.target.value as AggregationType)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value="sum">SUM</option>
                    <option value="avg">AVG</option>
                    <option value="count">COUNT</option>
                    <option value="min">MIN</option>
                    <option value="max">MAX</option>
                    <option value="median">MEDIAN</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Alias (optional)"
                    value={aggAlias}
                    onChange={(e) => setAggAlias(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button
                    onClick={() =>
                      groupCols.length > 0 &&
                      aggCol &&
                      commitTransform(
                        groupAndAggregate(activeDataset, groupCols, [
                          { column: aggCol, aggregation: aggType, alias: aggAlias || undefined },
                        ]),
                        `Grouped by ${groupCols.join(', ')} with ${aggType.toUpperCase()}(${aggCol}).`
                      )
                    }
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                  >
                    Group & Aggregate
                  </button>
                </div>
              </div>
            )}

            {activeOp === 'merge' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={mergeMode}
                    onChange={(e) => setMergeMode(e.target.value as 'join' | 'append')}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value="join">Join Two Datasets</option>
                    <option value="append">Append (Union) Rows</option>
                  </select>

                  <select
                    value={secondDatasetId}
                    onChange={(e) => {
                      setSecondDatasetId(e.target.value);
                      const nextDs = datasets.find((d) => d.id === e.target.value);
                      if (nextDs) setRightKey(nextDs.columns[0]?.name || '');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    {datasets
                      .filter((d) => d.id !== activeDataset.id)
                      .map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                  </select>

                  {mergeMode === 'join' && secondDataset && (
                    <>
                      <select
                        value={joinType}
                        onChange={(e) => setJoinType(e.target.value as 'inner' | 'left' | 'right')}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      >
                        <option value="left">Left Join</option>
                        <option value="inner">Inner Join</option>
                        <option value="right">Right Join</option>
                      </select>
                      <select
                        value={leftKey}
                        onChange={(e) => setLeftKey(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      >
                        {colNames.map((c) => (
                          <option key={c} value={c}>Left: {c}</option>
                        ))}
                      </select>
                      <select
                        value={rightKey}
                        onChange={(e) => setRightKey(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      >
                        {secondDataset.columns.map((c) => (
                          <option key={c.name} value={c.name}>Right: {c.name}</option>
                        ))}
                      </select>
                    </>
                  )}

                  <input
                    type="text"
                    placeholder="New dataset name (optional)"
                    value={mergedName}
                    onChange={(e) => setMergedName(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />

                  <button
                    disabled={!secondDataset}
                    onClick={() => {
                      if (!secondDataset) return;
                      const out =
                        mergeMode === 'join'
                          ? joinDatasets(
                              activeDataset,
                              secondDataset,
                              leftKey,
                              rightKey,
                              joinType,
                              mergedName || undefined
                            )
                          : appendDatasets(activeDataset, secondDataset, mergedName || undefined);
                      addDatasets([out]);
                      setStatusMsg(`Created new dataset "${out.name}" (${out.rowCount.toLocaleString()} rows).`);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white"
                  >
                    Create Merged Dataset
                  </button>
                </div>
              </div>
            )}

            {activeOp === 'unpivot' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">ID Columns:</span>
                  {colNames.map((col) => (
                    <label
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={unpivotIdCols.includes(col)}
                        onChange={() => toggleInList(unpivotIdCols, col, setUnpivotIdCols)}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Value Columns to Melt:</span>
                  {colNames.map((col) => (
                    <label
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={unpivotValCols.includes(col)}
                        onChange={() => toggleInList(unpivotValCols, col, setUnpivotValCols)}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={unpivotVarName}
                    onChange={(e) => setUnpivotVarName(e.target.value)}
                    placeholder="Variable column name"
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={unpivotValName}
                    onChange={(e) => setUnpivotValName(e.target.value)}
                    placeholder="Value column name"
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <button
                    onClick={() =>
                      unpivotValCols.length > 0 &&
                      commitTransform(
                        unpivotDataset(
                          activeDataset,
                          unpivotIdCols,
                          unpivotValCols,
                          unpivotVarName,
                          unpivotValName
                        ),
                        `Unpivoted ${unpivotValCols.length} column(s).`
                      )
                    }
                    className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                  >
                    Unpivot Dataset
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Data Table Preview */}
          <div className="flex-1 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Live Table Preview (showing {Math.min(100, activeDataset.rows.length)} of{' '}
                {activeDataset.rowCount.toLocaleString()} rows)
              </span>
              <span className="text-slate-400">Source: {activeDataset.sourceFormat.toUpperCase()}</span>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 z-10">
                  <tr>
                    <th className="px-3 py-2 text-[10px] text-slate-500 w-10">#</th>
                    {activeDataset.columns.map((col) => (
                      <th key={col.name} className="px-3 py-2 font-semibold text-slate-200 whitespace-nowrap">
                        <span>{col.name}</span>
                        <span className="ml-1.5 text-[9px] uppercase text-slate-500 font-normal">{col.type}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {activeDataset.rows.slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40">
                      <td className="px-3 py-1.5 text-slate-500 font-mono text-[10px]">{idx + 1}</td>
                      {activeDataset.columns.map((col) => {
                        const val = row[col.name];
                        const isNull = val === null || val === undefined || String(val).trim() === '';
                        return (
                          <td
                            key={col.name}
                            className={`px-3 py-1.5 whitespace-nowrap max-w-[220px] truncate ${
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
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FORMULA EDITOR */}
      {tab === 'formula' && (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-indigo-400" />
                  Calculated Column Builder
                </h2>
                {formulaValidation.valid ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid Formula Syntax
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {formulaValidation.error}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-slate-400">New Column Name</label>
                <input
                  type="text"
                  value={formulaColName}
                  onChange={(e) => setFormulaColName(e.target.value)}
                  placeholder="e.g. MarginPct"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-slate-400">Formula Expression</label>
                <textarea
                  rows={4}
                  value={formulaExpr}
                  onChange={(e) => setFormulaExpr(e.target.value)}
                  placeholder="e.g. ROUND([Profit] / [Revenue] * 100, 2)"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-cyan-200 outline-none focus:border-indigo-500"
                />
              </div>

              {/* Clickable Column Chips */}
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400">Insert Column Reference:</div>
                <div className="flex flex-wrap gap-1.5">
                  {colNames.map((col) => (
                    <button
                      key={col}
                      onClick={() => setFormulaExpr((prev) => `${prev} [${col}]`.trim())}
                      className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-200"
                    >
                      [{col}]
                    </button>
                  ))}
                </div>
              </div>

              {/* Clickable Function Chips */}
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400">BI Formula Functions:</div>
                <div className="flex flex-wrap gap-1.5">
                  {FORMULA_FUNCTIONS.map((fn) => (
                    <button
                      key={fn.label}
                      onClick={() => setFormulaExpr(fn.snippet)}
                      className="px-2 py-0.5 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-[11px] font-mono text-indigo-300"
                    >
                      {fn.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                disabled={!formulaValidation.valid || !formulaColName.trim()}
                onClick={handleCreateCalculatedColumn}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white transition"
              >
                <Plus className="w-4 h-4" />
                Add Calculated Column to Dataset
              </button>
            </div>

            {/* Live Evaluation Preview */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Live Preview (First 8 Rows)</h3>
              {formulaPreview && !formulaPreview.error ? (
                <div className="space-y-1.5">
                  {formulaPreview.values.map((val, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                    >
                      <span className="text-slate-500 font-mono">Row {idx + 1}</span>
                      <span className="font-mono text-emerald-300">
                        {val === null ? 'null' : String(val)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Enter a valid formula expression to preview evaluated values.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PIVOT TABLE BUILDER */}
      {tab === 'pivot' && (
        <div className="flex-1 flex flex-col overflow-hidden p-6 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400">Row Dimensions:</span>
              {colNames.map((col) => (
                <label
                  key={col}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pivotRowCols.includes(col)}
                    onChange={() => toggleInList(pivotRowCols, col, setPivotRowCols)}
                  />
                  <span>{col}</span>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Pivot Column:</span>
                <select
                  value={pivotCol}
                  onChange={(e) => setPivotCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Value:</span>
                <select
                  value={pivotValCol}
                  onChange={(e) => setPivotValCol(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  {colNames.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Aggregation:</span>
                <select
                  value={pivotAgg}
                  onChange={(e) => setPivotAgg(e.target.value as AggregationType)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="sum">SUM</option>
                  <option value="avg">AVG</option>
                  <option value="count">COUNT</option>
                  <option value="min">MIN</option>
                  <option value="max">MAX</option>
                  <option value="median">MEDIAN</option>
                </select>
              </div>

              <input
                type="text"
                value={pivotName}
                onChange={(e) => setPivotName(e.target.value)}
                placeholder="New dataset name"
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />

              <button
                disabled={!pivotPreview}
                onClick={() => {
                  if (!pivotPreview) return;
                  const newDs: Dataset = {
                    ...pivotPreview,
                    id: `ds_pivot_${Date.now().toString(36)}`,
                    name: pivotName.trim() || `${activeDataset.name} (Pivot)`,
                  };
                  addDatasets([newDs]);
                  setStatusMsg(`Saved pivot table as new dataset "${newDs.name}".`);
                }}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-semibold text-white"
              >
                Save Pivot as Dataset
              </button>
            </div>
          </div>

          {/* Pivot Preview */}
          <div className="flex-1 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-auto">
            {pivotPreview ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-900 border-b border-slate-800">
                  <tr>
                    {pivotPreview.columns.map((c) => (
                      <th key={c.name} className="px-3 py-2.5 font-semibold text-slate-200 whitespace-nowrap">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {pivotPreview.rows.slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40">
                      {pivotPreview.columns.map((c) => (
                        <td key={c.name} className="px-3 py-2 whitespace-nowrap text-slate-300">
                          {row[c.name] === null || row[c.name] === undefined
                            ? '0'
                            : typeof row[c.name] === 'number'
                              ? (row[c.name] as number).toLocaleString()
                              : String(row[c.name])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                Select at least one row dimension, a pivot column, and a value column to preview.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
