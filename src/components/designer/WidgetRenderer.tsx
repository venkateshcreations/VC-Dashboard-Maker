import React, { useMemo } from 'react';
import { DashboardTheme, Dataset, GlobalFilterState, WidgetConfig } from '@/types';
import { EChartRenderer } from '@/components/charts/EChartRenderer';
import { KpiWidget } from '@/components/charts/KpiWidget';
import { TableWidget } from '@/components/charts/TableWidget';
import { OfflineMapWidget } from '@/components/maps/OfflineMapWidget';
import { useAppStore } from '@/store/useAppStore';

interface WidgetRendererProps {
  widget: WidgetConfig;
  datasets: Dataset[];
  theme: DashboardTheme;
  globalFilters: GlobalFilterState[];
  isEditing?: boolean;
}

export const WidgetRenderer: React.FC<WidgetRendererProps> = ({
  widget,
  datasets,
  theme,
  globalFilters,
}) => {
  const toggleGlobalFilter = useAppStore((s) => s.toggleGlobalFilter);
  const setGlobalFilterValues = useAppStore((s) => s.setGlobalFilterValues);
  const updateDataset = useAppStore((s) => s.updateDataset);
  const switchPage = useAppStore((s) => s.switchPage);

  const dataset = useMemo(
    () => datasets.find((d) => d.id === widget.datasetId) || datasets[0],
    [datasets, widget.datasetId]
  );

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    let rows = dataset.rows;

    // Apply global cross-filters (excluding filters sourced from this same widget)
    for (const gf of globalFilters) {
      if (gf.sourceWidgetId === widget.id) continue;
      if (gf.values.length === 0) continue;
      const valSet = new Set(gf.values.map((v) => String(v)));
      rows = rows.filter((r) => valSet.has(String(r[gf.column])));
    }

    // Apply widget-local filters
    if (widget.filters && widget.filters.length > 0) {
      for (const wf of widget.filters) {
        rows = rows.filter((r) => {
          const cell = r[wf.column];
          if (wf.operator === 'eq') return String(cell) === String(wf.value);
          if (wf.operator === 'contains')
            return String(cell ?? '').toLowerCase().includes(String(wf.value ?? '').toLowerCase());
          if (wf.operator === 'gt') return Number(cell) > Number(wf.value);
          if (wf.operator === 'lt') return Number(cell) < Number(wf.value);
          return true;
        });
      }
    }

    if (widget.limit && widget.limit > 0) {
      rows = rows.slice(0, widget.limit);
    }
    return rows;
  }, [dataset, globalFilters, widget]);

  const handleDataClick = (dimVal: string) => {
    if (widget.drillThroughPageId) {
      if (widget.dimension) {
        setGlobalFilterValues(widget.dimension, [dimVal], widget.id);
      }
      switchPage(widget.drillThroughPageId);
      return;
    }
    if (widget.enableCrossFilter !== false && widget.dimension) {
      toggleGlobalFilter(widget.dimension, dimVal, widget.id);
    }
  };

  // Filter Widgets
  if (widget.type.startsWith('filter-')) {
    const col = widget.dimension || dataset?.columns[0]?.name || '';
    const uniqueVals = Array.from(
      new Set((dataset?.rows || []).map((r) => String(r[col] ?? '')).filter(Boolean))
    ).slice(0, 100);
    const activeFilter = globalFilters.find((f) => f.column === col);
    const selected = activeFilter?.values.map(String) || [];

    if (widget.type === 'filter-search') {
      return (
        <div className="h-full flex flex-col justify-center gap-1.5 px-1">
          <input
            type="text"
            placeholder={`Filter ${col}...`}
            value={selected[0] || ''}
            onChange={(e) => {
              const v = e.target.value.trim();
              if (!v) setGlobalFilterValues(col, [], widget.id);
              else {
                const matches = uniqueVals.filter((u) => u.toLowerCase().includes(v.toLowerCase()));
                setGlobalFilterValues(col, matches.length ? matches : ['__NO_MATCH__'], widget.id);
              }
            }}
            className="w-full px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-xs text-slate-100"
          />
        </div>
      );
    }

    if (widget.type === 'filter-multiselect') {
      return (
        <div className="h-full overflow-y-auto space-y-1 pr-1 text-xs">
          {uniqueVals.map((val) => {
            const checked = selected.includes(val);
            return (
              <label key={val} className="flex items-center gap-2 cursor-pointer text-slate-200 hover:text-white">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleGlobalFilter(col, val, widget.id)}
                />
                <span className="truncate">{val}</span>
              </label>
            );
          })}
        </div>
      );
    }

    return (
      <div className="h-full flex items-center px-1">
        <select
          value={selected[0] || ''}
          onChange={(e) => {
            const val = e.target.value;
            setGlobalFilterValues(col, val ? [val] : [], widget.id);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-xs text-slate-100"
        >
          <option value="">All {col}</option>
          {uniqueVals.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>
    );
  }

  // Element Widgets
  if (widget.type === 'text-block') {
    return (
      <div
        className="h-full flex items-center text-sm leading-relaxed whitespace-pre-wrap"
        style={{ color: widget.titleColor || theme.textColor }}
      >
        {widget.textContent || 'Double-click or edit in Properties panel to customize this heading.'}
      </div>
    );
  }

  if (widget.type === 'shape-block') {
    return (
      <div
        className="w-full h-full rounded-xl border"
        style={{
          backgroundColor: widget.shapeColor || `${theme.accentColor}22`,
          borderColor: widget.shapeColor || theme.accentColor,
        }}
      />
    );
  }

  if (widget.type === 'image-block') {
    return widget.imageDataUrl ? (
      <img src={widget.imageDataUrl} alt={widget.title} className="w-full h-full object-contain rounded-lg" />
    ) : (
      <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-700 rounded-lg">
        No image selected
      </div>
    );
  }

  // KPI & Business Widgets
  const kpiTypes = [
    'kpi-card',
    'metric-card',
    'progress',
    'target-actual',
    'bullet',
    'scorecard',
    'variance',
    'yoy',
    'mom',
    'period-compare',
  ];
  if (kpiTypes.includes(widget.type)) {
    return <KpiWidget widget={widget} rows={filteredRows} theme={theme} />;
  }

  // Table Widgets
  if (widget.type.startsWith('table-')) {
    return (
      <TableWidget
        widget={widget}
        rows={filteredRows}
        theme={theme}
        onRowClick={handleDataClick}
        onCellEdit={(rowIndex, col, value) => {
          if (!dataset) return;
          const nextRows = dataset.rows.map((r, idx) => (idx === rowIndex ? { ...r, [col]: value } : r));
          updateDataset({ ...dataset, rows: nextRows });
        }}
      />
    );
  }

  // Offline Map Widgets
  if (widget.type.startsWith('map-')) {
    return (
      <OfflineMapWidget
        widget={widget}
        rows={filteredRows}
        theme={theme}
        geoJson={dataset?.geoJson}
        onRegionClick={handleDataClick}
      />
    );
  }

  // ECharts Visualizations (Basic & Advanced)
  return (
    <EChartRenderer
      widget={widget}
      rows={filteredRows}
      theme={theme}
      onDataClick={handleDataClick}
    />
  );
};
