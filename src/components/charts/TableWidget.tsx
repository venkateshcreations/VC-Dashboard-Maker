import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Search } from 'lucide-react';
import type { AggregationType, DashboardTheme, WidgetConfig } from '@/types';

export interface TableWidgetProps {
  widget: WidgetConfig;
  rows: Record<string, unknown>[];
  theme: DashboardTheme;
  onCellEdit?: (rowIndex: number, col: string, value: unknown) => void;
  onRowClick?: (val: string) => void;
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[$,%\s,]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function aggregate(values: number[], agg: AggregationType): number {
  if (values.length === 0) return 0;
  switch (agg) {
    case 'count':
      return values.length;
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    case 'median': {
      const s = [...values].sort((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 !== 0 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    case 'none':
      return values[0] ?? 0;
    case 'sum':
    default:
      return values.reduce((a, b) => a + b, 0);
  }
}

function formatCell(v: unknown, fmt?: WidgetConfig['numberFormat']): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') {
    if (fmt === 'currency') {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(v);
    }
    if (fmt === 'percent') {
      return `${(Math.abs(v) <= 1 ? v * 100 : v).toFixed(1)}%`;
    }
    if (fmt === 'compact') {
      return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(v);
    }
    return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return String(v);
}

export const TableWidget: React.FC<TableWidgetProps> = ({
  widget,
  rows,
  theme,
  onCellEdit,
  onRowClick,
}) => {
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(25);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; col: string; draft: string } | null>(
    null
  );

  const allColumns = useMemo(() => {
    if (rows.length === 0) return [] as string[];
    const keys = Object.keys(rows[0]);
    const configured = [widget.dimension, widget.secondaryDimension, ...(widget.measures || [])].filter(
      (c): c is string => Boolean(c && keys.includes(c))
    );
    return configured.length > 0 && widget.type !== 'table-standard' && widget.type !== 'table-editable'
      ? Array.from(new Set(configured))
      : keys;
  }, [rows, widget.dimension, widget.secondaryDimension, widget.measures, widget.type]);

  // Pivot / Crosstab computation
  const pivotData = useMemo(() => {
    if (widget.type !== 'table-pivot' && widget.type !== 'table-crosstab') return null;
    const keys = rows[0] ? Object.keys(rows[0]) : [];
    const rowDim = widget.dimension || keys[0] || 'Row';
    const colDim = widget.secondaryDimension || keys[1] || 'Column';
    const measure =
      widget.measures?.[0] || keys.find((k) => rows.some((r) => toNum(r[k]) !== null)) || keys[0];
    const agg = widget.aggregation || 'sum';

    const colKeysSet = new Set<string>();
    const rowKeysSet = new Set<string>();
    const buckets = new Map<string, number[]>();

    for (const r of rows) {
      const rk = String(r[rowDim] ?? 'Unknown');
      const ck = String(r[colDim] ?? 'Other');
      rowKeysSet.add(rk);
      colKeysSet.add(ck);
      const key = `${rk}\u0000${ck}`;
      const arr = buckets.get(key) ?? [];
      const n = toNum(r[measure]);
      if (n !== null) arr.push(n);
      else if (agg === 'count') arr.push(1);
      buckets.set(key, arr);
    }

    const colKeys = Array.from(colKeysSet).slice(0, 12);
    const pivotRows = Array.from(rowKeysSet).map((rk) => {
      const obj: Record<string, unknown> = { [rowDim]: rk };
      let total = 0;
      for (const ck of colKeys) {
        const val = aggregate(buckets.get(`${rk}\u0000${ck}`) ?? [], agg);
        obj[ck] = Number(val.toFixed(2));
        total += val;
      }
      obj['Total'] = Number(total.toFixed(2));
      return obj;
    });

    return {
      columns: [rowDim, ...colKeys, 'Total'],
      rows: pivotRows,
    };
  }, [widget, rows]);

  const activeColumns = pivotData ? pivotData.columns : allColumns;
  const activeRows = useMemo(() => {
    const source = pivotData
      ? pivotData.rows.map((r, i) => ({ row: r, originalIndex: i }))
      : rows.map((r, i) => ({ row: r, originalIndex: i }));

    const q = search.trim().toLowerCase();
    let filtered = q
      ? source.filter(({ row }) =>
          activeColumns.some((c) => String(row[c] ?? '').toLowerCase().includes(q))
        )
      : source;

    if (sortCol) {
      filtered = [...filtered].sort((a, b) => {
        const va = a.row[sortCol];
        const vb = b.row[sortCol];
        const na = toNum(va);
        const nb = toNum(vb);
        let cmp = 0;
        if (na !== null && nb !== null) cmp = na - nb;
        else cmp = String(va ?? '').localeCompare(String(vb ?? ''));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return filtered;
  }, [pivotData, rows, search, activeColumns, sortCol, sortDir]);

  // Numeric column stats for conditional bars & summary footer
  const numericStats = useMemo(() => {
    const stats = new Map<string, { min: number; max: number; sum: number; count: number }>();
    for (const col of activeColumns) {
      let min = Infinity;
      let max = -Infinity;
      let sum = 0;
      let count = 0;
      for (const { row } of activeRows) {
        const n = toNum(row[col]);
        if (n !== null) {
          if (n < min) min = n;
          if (n > max) max = n;
          sum += n;
          count++;
        }
      }
      if (count > 0) {
        stats.set(col, { min, max, sum, count });
      }
    }
    return stats;
  }, [activeColumns, activeRows]);

  const totalPages = Math.max(1, Math.ceil(activeRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedRows = useMemo(
    () => activeRows.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [activeRows, safePage, pageSize]
  );

  // Grouped view
  const groupedSections = useMemo(() => {
    if (widget.type !== 'table-grouped') return null;
    const groupCol = widget.dimension || activeColumns[0];
    if (!groupCol) return null;
    const map = new Map<string, Array<{ row: Record<string, unknown>; originalIndex: number }>>();
    for (const item of activeRows) {
      const gk = String(item.row[groupCol] ?? 'Ungrouped');
      const list = map.get(gk) ?? [];
      list.push(item);
      map.set(gk, list);
    }
    return Array.from(map.entries());
  }, [widget.type, widget.dimension, activeColumns, activeRows]);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
    setPage(0);
  };

  const commitEdit = () => {
    if (!editingCell || !onCellEdit) {
      setEditingCell(null);
      return;
    }
    const raw = editingCell.draft;
    const num = Number(raw);
    const parsed = raw.trim() !== '' && Number.isFinite(num) ? num : raw;
    onCellEdit(editingCell.rowIdx, editingCell.col, parsed);
    setEditingCell(null);
  };

  const renderCellContent = (
    row: Record<string, unknown>,
    originalIndex: number,
    col: string
  ) => {
    const val = row[col];
    const isEditing =
      editingCell && editingCell.rowIdx === originalIndex && editingCell.col === col;

    if (widget.type === 'table-editable' && isEditing) {
      return (
        <input
          autoFocus
          value={editingCell.draft}
          onChange={(e) => setEditingCell({ ...editingCell, draft: e.target.value })}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') setEditingCell(null);
          }}
          className="w-full px-1.5 py-0.5 text-xs rounded border outline-none"
          style={{
            backgroundColor: theme.canvasBg,
            color: theme.textColor,
            borderColor: theme.accentColor,
          }}
        />
      );
    }

    const numVal = toNum(val);
    const stat = numericStats.get(col);

    if (widget.type === 'table-conditional' && numVal !== null && stat) {
      const range = stat.max - stat.min || 1;
      const pct = Math.max(4, Math.min(100, ((numVal - stat.min) / range) * 100));
      const isHigh = pct >= 66;
      const isLow = pct <= 33;
      const barColor = isHigh ? '#10b981' : isLow ? '#ef4444' : theme.accentColor;

      return (
        <div className="flex items-center gap-2 min-w-[90px]">
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.widgetBorder }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
          </div>
          <span
            className="text-[11px] font-semibold px-1.5 py-0.5 rounded"
            style={{ color: barColor, backgroundColor: `${barColor}1c` }}
          >
            {formatCell(numVal, widget.numberFormat)}
          </span>
        </div>
      );
    }

    return (
      <span className={widget.type === 'table-editable' ? 'cursor-text' : undefined}>
        {formatCell(val, widget.numberFormat)}
      </span>
    );
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 min-h-0">
      {/* Search & Meta Bar */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border flex-1 max-w-xs"
          style={{ borderColor: theme.widgetBorder, backgroundColor: theme.canvasBg }}
        >
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: theme.mutedColor }} />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search table..."
            className="w-full bg-transparent text-xs outline-none"
            style={{ color: theme.textColor }}
          />
        </div>
        <span className="text-[11px] shrink-0" style={{ color: theme.mutedColor }}>
          {activeRows.length.toLocaleString()} rows
        </span>
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-auto rounded-md border min-h-0" style={{ borderColor: theme.widgetBorder }}>
        <table className="w-full text-left border-collapse text-xs">
          <thead
            className="sticky top-0 z-10"
            style={{
              backgroundColor: theme.isDark ? '#0f172a' : '#f8fafc',
              borderBottom: `1px solid ${theme.widgetBorder}`,
            }}
          >
            <tr>
              {activeColumns.map((col) => (
                <th
                  key={col}
                  onClick={() => toggleSort(col)}
                  className="px-3 py-2 font-semibold whitespace-nowrap cursor-pointer select-none hover:opacity-80"
                  style={{ color: theme.textColor }}
                >
                  <div className="inline-flex items-center gap-1">
                    <span>{col}</span>
                    {sortCol === col &&
                      (sortDir === 'asc' ? (
                        <ArrowUp className="w-3 h-3" />
                      ) : (
                        <ArrowDown className="w-3 h-3" />
                      ))}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {groupedSections
              ? groupedSections.map(([groupName, items]) => {
                  const isCollapsed = collapsedGroups.has(groupName);
                  return (
                    <React.Fragment key={groupName}>
                      <tr
                        onClick={() => {
                          const next = new Set(collapsedGroups);
                          if (isCollapsed) next.delete(groupName);
                          else next.add(groupName);
                          setCollapsedGroups(next);
                        }}
                        className="cursor-pointer font-semibold"
                        style={{
                          backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                          borderBottom: `1px solid ${theme.widgetBorder}`,
                        }}
                      >
                        <td colSpan={activeColumns.length} className="px-3 py-1.5" style={{ color: theme.textColor }}>
                          <div className="inline-flex items-center gap-1.5">
                            {isCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            <span>{groupName}</span>
                            <span className="text-[10px] font-normal" style={{ color: theme.mutedColor }}>
                              ({items.length})
                            </span>
                          </div>
                        </td>
                      </tr>
                      {!isCollapsed &&
                        items.slice(0, 50).map(({ row, originalIndex }) => (
                          <tr
                            key={originalIndex}
                            onClick={() => {
                              const dimKey = widget.dimension || activeColumns[0];
                              if (onRowClick && dimKey) onRowClick(String(row[dimKey] ?? ''));
                            }}
                            className="hover:bg-white/5 transition-colors"
                            style={{ borderBottom: `1px solid ${theme.widgetBorder}` }}
                          >
                            {activeColumns.map((col) => (
                              <td key={col} className="px-3 py-1.5 whitespace-nowrap" style={{ color: theme.textColor }}>
                                {renderCellContent(row, originalIndex, col)}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </React.Fragment>
                  );
                })
              : pagedRows.map(({ row, originalIndex }) => (
                  <tr
                    key={originalIndex}
                    onClick={() => {
                      const dimKey = widget.dimension || activeColumns[0];
                      if (onRowClick && dimKey) onRowClick(String(row[dimKey] ?? ''));
                    }}
                    className="hover:bg-white/5 transition-colors"
                    style={{ borderBottom: `1px solid ${theme.widgetBorder}` }}
                  >
                    {activeColumns.map((col) => (
                      <td
                        key={col}
                        onDoubleClick={() => {
                          if (widget.type === 'table-editable') {
                            setEditingCell({
                              rowIdx: originalIndex,
                              col,
                              draft: String(row[col] ?? ''),
                            });
                          }
                        }}
                        className="px-3 py-1.5 whitespace-nowrap"
                        style={{ color: theme.textColor }}
                      >
                        {renderCellContent(row, originalIndex, col)}
                      </td>
                    ))}
                  </tr>
                ))}

            {activeRows.length === 0 && (
              <tr>
                <td
                  colSpan={Math.max(1, activeColumns.length)}
                  className="px-3 py-8 text-center"
                  style={{ color: theme.mutedColor }}
                >
                  No matching records
                </td>
              </tr>
            )}
          </tbody>

          {widget.type === 'table-summary' && activeRows.length > 0 && (
            <tfoot
              className="sticky bottom-0 font-semibold"
              style={{
                backgroundColor: theme.isDark ? '#0f172a' : '#f1f5f9',
                borderTop: `2px solid ${theme.widgetBorder}`,
              }}
            >
              <tr>
                {activeColumns.map((col, idx) => {
                  const stat = numericStats.get(col);
                  return (
                    <td key={col} className="px-3 py-2 whitespace-nowrap" style={{ color: theme.textColor }}>
                      {idx === 0 && !stat
                        ? 'Summary (Sum)'
                        : stat
                          ? formatCell(stat.sum, widget.numberFormat)
                          : ''}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination */}
      {widget.type !== 'table-grouped' && totalPages > 1 && (
        <div className="flex items-center justify-between text-[11px] shrink-0" style={{ color: theme.mutedColor }}>
          <span>
            Page {safePage + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-2 py-0.5 rounded border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: theme.widgetBorder, color: theme.textColor }}
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-2 py-0.5 rounded border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: theme.widgetBorder, color: theme.textColor }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
