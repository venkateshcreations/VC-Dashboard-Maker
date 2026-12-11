import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Search,
  Plus,
  Check,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  DashboardTheme,
  Dataset,
  WidgetConfig,
  WidgetType,
} from '@/types';
import { PALETTE_GROUPS } from '@/components/designer/WidgetPalette';
import { WidgetRenderer } from '@/components/designer/WidgetRenderer';
import { BUILT_IN_THEMES } from '@/services/themes';
import { useAppStore } from '@/store/useAppStore';

function buildPreviewWidget(
  type: WidgetType,
  label: string,
  defaultW: number,
  defaultH: number,
  dataset: Dataset | undefined
): WidgetConfig {
  const cols = dataset?.columns || [];
  const measures = cols.filter((c) => c.role === 'measure').map((c) => c.name);
  const dims = cols.filter((c) => c.role === 'dimension').map((c) => c.name);
  const dates = cols.filter((c) => c.role === 'date').map((c) => c.name);
  const geos = cols.filter((c) => c.role === 'geo').map((c) => c.name);

  const primaryMeasure = measures[0] || cols[0]?.name || 'Value';
  const secondaryMeasure = measures[1] || primaryMeasure;
  const thirdMeasure = measures[2] || secondaryMeasure;

  const isTimeType =
    type === 'line' ||
    type === 'area' ||
    type === 'stacked-area' ||
    type === 'candlestick' ||
    type === 'forecast' ||
    type === 'trend' ||
    type === 'calendar-heatmap';

  const primaryDim = (isTimeType ? dates[0] : undefined) || dims[0] || geos[0] || dates[0] || cols[0]?.name;
  const secondaryDim = dims[1] || geos[0] || dims[0] || primaryDim;

  const latField = cols.find((c) => /^(lat|latitude)$/i.test(c.name))?.name;
  const lonField = cols.find((c) => /^(lon|lng|longitude)$/i.test(c.name))?.name;
  const geoField = cols.find((c) => /country|region|state|city/i.test(c.name))?.name || geos[0];

  const multiMeasureTypes: WidgetType[] = [
    'grouped-bar',
    'stacked-bar',
    'stacked-area',
    'scatter',
    'bubble',
    'correlation',
    'regression',
    'parallel',
    'candlestick',
    'table-standard',
    'table-conditional',
    'table-summary',
  ];

  const boundMeasures = multiMeasureTypes.includes(type)
    ? Array.from(new Set([primaryMeasure, secondaryMeasure, thirdMeasure])).slice(0, 3)
    : [primaryMeasure];

  const measureProfile = cols.find((c) => c.name === primaryMeasure);
  const targetValue =
    measureProfile?.mean && dataset
      ? Math.round(measureProfile.mean * Math.max(1, dataset.rowCount * 0.85))
      : 100000;

  return {
    id: `preview-${type}`,
    type,
    title: label,
    x: 24,
    y: 24,
    w: defaultW,
    h: defaultH,
    zIndex: 1,
    datasetId: dataset?.id,
    dimension: primaryDim,
    secondaryDimension: secondaryDim,
    measures: boundMeasures,
    aggregation: type.startsWith('table-') ? 'none' : 'sum',
    latField,
    lonField,
    geoField,
    targetValue,
    showLegend: false,
    showGrid: true,
    showTooltip: true,
    limit: 12,
    textContent: 'Sample Executive Heading',
    shapeKind: 'pill',
    shapeColor: '#6366f1',
  };
}

interface LazyWidgetPreviewProps {
  widget: WidgetConfig;
  datasets: Dataset[];
  theme: DashboardTheme;
}

const LazyWidgetPreview: React.FC<LazyWidgetPreviewProps> = ({ widget, datasets, theme }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-48 w-full rounded-xl overflow-hidden border p-2"
      style={{
        backgroundColor: theme.widgetBg,
        borderColor: theme.widgetBorder,
      }}
    >
      {visible ? (
        <div className="w-full h-full pointer-events-none">
          <WidgetRenderer
            widget={widget}
            datasets={datasets}
            theme={theme}
            globalFilters={[]}
            isEditing={false}
          />
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500">
          Loading preview...
        </div>
      )}
    </div>
  );
};

export const ChartLibraryPage: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const activeDatasetId = useAppStore((s) => s.activeDatasetId);
  const setActiveDatasetId = useAppStore((s) => s.setActiveDatasetId);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const customThemes = useAppStore((s) => s.customThemes);
  const addWidget = useAppStore((s) => s.addWidget);
  const setActiveNav = useAppStore((s) => s.setActiveNav);

  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [addedType, setAddedType] = useState<WidgetType | null>(null);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) || datasets[0],
    [datasets, activeDatasetId]
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const activeTheme = useMemo<DashboardTheme>(() => {
    const allThemes = [...BUILT_IN_THEMES, ...customThemes];
    return (
      activeProject?.customTheme ||
      allThemes.find((t) => t.id === activeProject?.themeId) ||
      BUILT_IN_THEMES[0]
    );
  }, [activeProject, customThemes]);

  const allItems = useMemo(() => {
    return PALETTE_GROUPS.flatMap((group) =>
      group.items.map((item) => ({
        ...item,
        groupId: group.id,
        groupLabel: group.label,
      }))
    );
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (selectedGroup !== 'all' && item.groupId !== selectedGroup) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q)
      );
    });
  }, [allItems, search, selectedGroup]);

  const handleAddToDashboard = (
    type: WidgetType,
    label: string,
    defaultW: number,
    defaultH: number
  ) => {
    const base = buildPreviewWidget(type, label, defaultW, defaultH, activeDataset);
    const activePage = activeProject?.pages.find((p) => p.id === activeProject.activePageId);
    const existing = activePage?.widgets || [];
    const maxY = existing.reduce((acc, w) => Math.max(acc, w.y + w.h), 0);
    const maxZ = existing.reduce((acc, w) => Math.max(acc, w.zIndex), 0);

    const newWidget: WidgetConfig = {
      ...base,
      id: `w-${type}-${Date.now().toString(36)}`,
      x: 24,
      y: existing.length === 0 ? 24 : maxY + 20,
      zIndex: maxZ + 1,
      showLegend: true,
      limit: undefined,
    };

    addWidget(newWidget);
    setAddedType(type);
    setTimeout(() => {
      setAddedType((curr) => (curr === type ? null : curr));
    }, 1800);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-900/50 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-indigo-400" />
            Visualization & Chart Library
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {allItems.length} live offline charts, KPIs, tables, maps, and interactive elements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search charts, maps, KPIs..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-indigo-500 w-56"
            />
          </div>

          <select
            value={activeDataset?.id || ''}
            onChange={(e) => setActiveDatasetId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none"
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                Preview Data: {ds.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setActiveNav('editor')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
          >
            <span>Open Designer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="px-6 py-3 border-b border-slate-800/60 bg-slate-900/20 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedGroup('all')}
          className={`px-3 py-1 rounded-full text-xs font-medium transition ${
            selectedGroup === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          All ({allItems.length})
        </button>
        {PALETTE_GROUPS.map((group) => (
          <button
            key={group.id}
            onClick={() => setSelectedGroup(group.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition ${
              selectedGroup === group.id
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {group.label} ({group.items.length})
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const previewWidget = buildPreviewWidget(
              item.type,
              item.label,
              item.defaultW,
              item.defaultH,
              activeDataset
            );
            const justAdded = addedType === item.type;

            return (
              <div
                key={item.type}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col gap-3 hover:border-indigo-500/50 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">{item.label}</div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-indigo-400" />
                      {item.groupLabel} · {item.type}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleAddToDashboard(item.type, item.label, item.defaultW, item.defaultH)
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                      justAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 hover:text-white'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Added!
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Add to Current Dashboard
                      </>
                    )}
                  </button>
                </div>

                <LazyWidgetPreview
                  widget={previewWidget}
                  datasets={datasets}
                  theme={activeTheme}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
