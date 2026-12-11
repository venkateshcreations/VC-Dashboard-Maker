import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Search,
  LayoutTemplate,
  Check,
  X,
  Plus,
  BookmarkPlus,
  Trash2,
  ArrowRight,
  Database,
  BarChart3,
  Calendar,
  MapPin,
  Hash,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { BUILT_IN_TEMPLATES, DashboardTemplate } from '@/services/templates';
import { generateSmartDashboard, SmartDashboardResult, SmartSuggestion } from '@/services/smartGenerator';
import { AggregationType, DashboardProject, WidgetConfig, WidgetType } from '@/types';

const CUSTOM_TEMPLATES_KEY = 'vc_dash_custom_templates_v1';

const WIDGET_TYPE_OPTIONS: { value: WidgetType; label: string }[] = [
  { value: 'kpi-card', label: 'KPI Card' },
  { value: 'bar', label: 'Bar Chart' },
  { value: 'horizontal-bar', label: 'Horizontal Bar' },
  { value: 'stacked-bar', label: 'Stacked Bar' },
  { value: 'line', label: 'Line Chart' },
  { value: 'area', label: 'Area Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'donut', label: 'Donut Chart' },
  { value: 'scatter', label: 'Scatter Plot' },
  { value: 'pareto', label: 'Pareto 80/20' },
  { value: 'correlation', label: 'Correlation Matrix' },
  { value: 'forecast', label: 'Forecast' },
  { value: 'map-bubble', label: 'Bubble Map' },
  { value: 'map-choropleth', label: 'Choropleth Map' },
  { value: 'table-standard', label: 'Data Table' },
  { value: 'table-summary', label: 'Summary Table' },
  { value: 'filter-dropdown', label: 'Dropdown Slicer' },
];

const AGGREGATION_OPTIONS: AggregationType[] = ['sum', 'avg', 'count', 'min', 'max', 'median', 'none'];

function loadCustomTemplates(): DashboardTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveCustomTemplates(templates: DashboardTemplate[]): void {
  try {
    localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(templates));
  } catch {
    // ignore quota errors
  }
}

export const TemplatesPage: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const activeDatasetId = useAppStore((s) => s.activeDatasetId);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const createProject = useAppStore((s) => s.createProject);
  const setActiveNav = useAppStore((s) => s.setActiveNav);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  // Smart Generator state
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(
    activeDatasetId || datasets[0]?.id || ''
  );
  const [smartResult, setSmartResult] = useState<SmartDashboardResult | null>(null);
  const [coreWidgets, setCoreWidgets] = useState<(WidgetConfig & { accepted: boolean })[]>([]);
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([]);
  const [smartTitle, setSmartTitle] = useState('');
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);

  // Template Gallery state
  const [customTemplates, setCustomTemplates] = useState<DashboardTemplate[]>(loadCustomTemplates);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('Custom');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedDataset = useMemo(
    () => datasets.find((d) => d.id === selectedDatasetId) || datasets[0],
    [datasets, selectedDatasetId]
  );

  const datasetProfileSummary = useMemo(() => {
    if (!selectedDataset) return null;
    const dimensions = selectedDataset.columns.filter((c) => c.role === 'dimension');
    const measures = selectedDataset.columns.filter((c) => c.role === 'measure');
    const dates = selectedDataset.columns.filter((c) => c.role === 'date');
    const geos = selectedDataset.columns.filter(
      (c) => c.role === 'geo' || /^(lat|lon|lng|latitude|longitude|country|city|region|state)$/i.test(c.name)
    );
    return { dimensions, measures, dates, geos };
  }, [selectedDataset]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3200);
  };

  const handleAnalyzeDataset = () => {
    if (!selectedDataset) return;
    const result = generateSmartDashboard(selectedDataset);
    setSmartResult(result);
    setSmartTitle(result.project.name);
    const initialWidgets = (result.project.pages[0]?.widgets || []).map((w) => ({
      ...w,
      accepted: true,
    }));
    setCoreWidgets(initialWidgets);
    setSuggestions(result.suggestions.map((s) => ({ ...s })));
    setEditingWidgetId(null);
  };

  const toggleCoreWidget = (id: string) => {
    setCoreWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, accepted: !w.accepted } : w)));
  };

  const updateCoreWidget = (id: string, patch: Partial<WidgetConfig>) => {
    setCoreWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const toggleSuggestion = (id: string) => {
    setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, accepted: !s.accepted } : s)));
  };

  const updateSuggestionWidget = (id: string, patch: Partial<WidgetConfig>) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, widget: { ...s.widget, ...patch } } : s))
    );
  };

  const handleCreateSmartDashboard = () => {
    if (!smartResult) return;
    const acceptedCore: WidgetConfig[] = coreWidgets
      .filter((w) => w.accepted)
      .map(({ accepted: _accepted, ...rest }) => rest);
    const acceptedSugg: WidgetConfig[] = suggestions
      .filter((s) => s.accepted)
      .map((s) => s.widget);

    const finalWidgets = [...acceptedCore, ...acceptedSugg];
    if (finalWidgets.length === 0) {
      showToast('Select at least one widget to create the dashboard.');
      return;
    }

    const now = new Date().toISOString();
    const project: DashboardProject = {
      ...smartResult.project,
      id: `proj-smart-${Date.now().toString(36)}`,
      name: smartTitle.trim() || smartResult.project.name,
      headerTitle: smartTitle.trim() || smartResult.project.headerTitle,
      createdAt: now,
      updatedAt: now,
      pages: [
        {
          id: 'page-overview',
          name: 'Overview',
          widgets: finalWidgets,
        },
      ],
      activePageId: 'page-overview',
    };

    createProject(project);
    setActiveNav('editor');
  };

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILT_IN_TEMPLATES],
    [customTemplates]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(allTemplates.map((t) => t.category)))],
    [allTemplates]
  );

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTemplates.filter((tpl) => {
      const matchesCat = categoryFilter === 'All' || tpl.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.project.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [allTemplates, search, categoryFilter]);

  const handleUseTemplate = (tpl: DashboardTemplate) => {
    const now = new Date().toISOString();
    const clonedProject: DashboardProject = JSON.parse(JSON.stringify(tpl.project));
    const fallbackDsId = selectedDataset?.id || datasets[0]?.id;

    // Bind widgets to an available dataset if their template datasetId is missing locally
    const availableDsIds = new Set(datasets.map((d) => d.id));
    clonedProject.pages = clonedProject.pages.map((pg) => ({
      ...pg,
      widgets: pg.widgets.map((w) => ({
        ...w,
        datasetId:
          w.datasetId && availableDsIds.has(w.datasetId) ? w.datasetId : fallbackDsId,
      })),
    }));

    const newProj: DashboardProject = {
      ...clonedProject,
      id: `proj-${Date.now().toString(36)}`,
      name: tpl.name,
      createdAt: now,
      updatedAt: now,
      embeddedDatasetIds: fallbackDsId ? [fallbackDsId] : clonedProject.embeddedDatasetIds,
    };

    createProject(newProj);
    setActiveNav('editor');
  };

  const handleOpenSaveModal = () => {
    if (!activeProject) return;
    setNewTplName(`${activeProject.name} Template`);
    setNewTplCategory(activeProject.category || 'Custom');
    setNewTplDesc(activeProject.description || 'Saved from active dashboard project.');
    setShowSaveModal(true);
  };

  const handleSaveCurrentAsTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTplName.trim()) return;

    const { id: _id, createdAt: _c, updatedAt: _u, ...projectBody } = JSON.parse(
      JSON.stringify(activeProject)
    ) as DashboardProject;

    const newTpl: DashboardTemplate = {
      id: `tpl-custom-${Date.now().toString(36)}`,
      name: newTplName.trim(),
      category: newTplCategory.trim() || 'Custom',
      description: newTplDesc.trim() || 'Custom user template',
      project: {
        ...projectBody,
        name: newTplName.trim(),
        category: newTplCategory.trim() || 'Custom',
        description: newTplDesc.trim(),
      },
    };

    const next = [newTpl, ...customTemplates];
    setCustomTemplates(next);
    saveCustomTemplates(next);
    setShowSaveModal(false);
    showToast(`Saved "${newTpl.name}" to Templates.`);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const next = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(next);
    saveCustomTemplates(next);
    showToast('Removed custom template.');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-medium shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-indigo-400" />
            <span>Templates &amp; Smart Dashboard Generator</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            100% offline rule-based dashboard synthesis + 15 industry-ready BI templates.
          </p>
        </div>

        <button
          onClick={handleOpenSaveModal}
          disabled={!activeProject}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition disabled:opacity-50"
        >
          <BookmarkPlus className="w-4 h-4 text-cyan-400" />
          <span>Save Current Dashboard as Template</span>
        </button>
      </div>

      {/* Section 1: AI-Free Smart Dashboard Generator */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-[11px] font-semibold text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI-Free Local Rule Engine · Zero Cloud</span>
            </div>
            <h2 className="text-lg font-bold text-white">Smart Dashboard Generator</h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Automatically profiles your dataset&apos;s schema, detects the business domain, classifies
              measures, dimensions, dates, and geo coordinates, and proposes an editable widget layout.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-700 rounded-lg px-3 py-1.5">
              <Database className="w-4 h-4 text-cyan-400 shrink-0" />
              <select
                value={selectedDataset?.id || ''}
                onChange={(e) => {
                  setSelectedDatasetId(e.target.value);
                  setSmartResult(null);
                }}
                className="bg-transparent text-xs text-slate-100 focus:outline-none min-w-[180px]"
              >
                {datasets.length === 0 && <option value="">No datasets loaded</option>}
                {datasets.map((ds) => (
                  <option key={ds.id} value={ds.id} className="bg-slate-900 text-slate-100">
                    {ds.name} ({ds.rowCount.toLocaleString()} rows)
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleAnalyzeDataset}
              disabled={!selectedDataset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white transition shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Analyze &amp; Generate Dashboard</span>
            </button>
          </div>
        </div>

        {/* Dataset Schema Preview */}
        {selectedDataset && datasetProfileSummary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 uppercase tracking-wider mb-1.5">
                <Hash className="w-3.5 h-3.5" />
                <span>Measures ({datasetProfileSummary.measures.length})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {datasetProfileSummary.measures.length > 0 ? (
                  datasetProfileSummary.measures.map((m) => (
                    <span
                      key={m.name}
                      className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300"
                    >
                      {m.originalName || m.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-500">None detected</span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-400 uppercase tracking-wider mb-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Dimensions ({datasetProfileSummary.dimensions.length})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {datasetProfileSummary.dimensions.length > 0 ? (
                  datasetProfileSummary.dimensions.map((d) => (
                    <span
                      key={d.name}
                      className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-[11px] text-sky-300"
                    >
                      {d.originalName || d.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-500">None detected</span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-400 uppercase tracking-wider mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Date Columns ({datasetProfileSummary.dates.length})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {datasetProfileSummary.dates.length > 0 ? (
                  datasetProfileSummary.dates.map((dt) => (
                    <span
                      key={dt.name}
                      className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300"
                    >
                      {dt.originalName || dt.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-500">No date columns</span>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-400 uppercase tracking-wider mb-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Geo Columns ({datasetProfileSummary.geos.length})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {datasetProfileSummary.geos.length > 0 ? (
                  datasetProfileSummary.geos.map((g) => (
                    <span
                      key={g.name}
                      className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-[11px] text-purple-300"
                    >
                      {g.originalName || g.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-slate-500">No geo fields</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Smart Analysis Result & Interactive Widget Review */}
        {smartResult && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[11px] font-semibold text-cyan-300">
                    Detected Domain: {smartResult.domain}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Theme: <strong className="text-slate-200">{smartResult.project.themeId}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-300">{smartResult.summary}</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={smartTitle}
                  onChange={(e) => setSmartTitle(e.target.value)}
                  placeholder="Dashboard name..."
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 min-w-[220px]"
                />
                <button
                  onClick={handleCreateSmartDashboard}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    Create Dashboard (
                    {coreWidgets.filter((w) => w.accepted).length +
                      suggestions.filter((s) => s.accepted).length}{' '}
                    widgets)
                  </span>
                </button>
              </div>
            </div>

            {/* Core Generated Widgets */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Generated Core Widgets ({coreWidgets.filter((w) => w.accepted).length}/
                {coreWidgets.length} selected)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {coreWidgets.map((w) => {
                  const isEditing = editingWidgetId === w.id;
                  return (
                    <div
                      key={w.id}
                      className={`rounded-lg border p-3 transition ${
                        w.accepted
                          ? 'border-indigo-500/40 bg-slate-900/90'
                          : 'border-slate-800 bg-slate-900/30 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <BarChart3 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span className="text-xs font-semibold text-white truncate">
                              {w.title}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Type: <span className="text-slate-200">{w.type}</span> · Agg:{' '}
                            <span className="text-slate-200">{w.aggregation}</span>
                            {w.dimension ? ` · Dim: ${w.dimension}` : ''}
                          </div>
                          {w.measures.length > 0 && (
                            <div className="text-[11px] text-slate-500 truncate">
                              Measures: {w.measures.join(', ')}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => setEditingWidgetId(isEditing ? null : w.id)}
                            title="Modify widget"
                            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleCoreWidget(w.id)}
                            title={w.accepted ? 'Reject widget' : 'Accept widget'}
                            className={`p-1.5 rounded text-xs font-medium ${
                              w.accepted
                                ? 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30'
                                : 'bg-rose-600/20 text-rose-300 hover:bg-rose-600/30'
                            }`}
                          >
                            {w.accepted ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-2">
                          <input
                            type="text"
                            value={w.title}
                            onChange={(e) => updateCoreWidget(w.id, { title: e.target.value })}
                            className="w-full px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                            placeholder="Widget title"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={w.type}
                              onChange={(e) =>
                                updateCoreWidget(w.id, { type: e.target.value as WidgetType })
                              }
                              className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200"
                            >
                              {WIDGET_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={w.aggregation}
                              onChange={(e) =>
                                updateCoreWidget(w.id, {
                                  aggregation: e.target.value as AggregationType,
                                })
                              }
                              className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200"
                            >
                              {AGGREGATION_OPTIONS.map((agg) => (
                                <option key={agg} value={agg}>
                                  {agg.toUpperCase()}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Smart Suggestions */}
            {suggestions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Optional Smart Recommendations ({suggestions.filter((s) => s.accepted).length}/
                  {suggestions.length} accepted)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {suggestions.map((s) => {
                    const isEditing = editingWidgetId === s.id;
                    return (
                      <div
                        key={s.id}
                        className={`rounded-lg border p-3 transition ${
                          s.accepted
                            ? 'border-cyan-500/50 bg-cyan-950/20'
                            : 'border-slate-800 bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white">{s.title}</div>
                            <p className="text-[11px] text-slate-400 mt-0.5">{s.reason}</p>
                            <div className="text-[11px] text-cyan-300 mt-1">
                              Widget: {s.widget.type} · Title: &ldquo;{s.widget.title}&rdquo;
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => setEditingWidgetId(isEditing ? null : s.id)}
                              title="Modify suggested widget"
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => toggleSuggestion(s.id)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                                s.accepted
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              {s.accepted ? 'Accepted' : 'Accept'}
                            </button>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="mt-2.5 pt-2.5 border-t border-slate-800 grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={s.widget.title}
                              onChange={(e) =>
                                updateSuggestionWidget(s.id, { title: e.target.value })
                              }
                              className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white"
                            />
                            <select
                              value={s.widget.type}
                              onChange={(e) =>
                                updateSuggestionWidget(s.id, {
                                  type: e.target.value as WidgetType,
                                })
                              }
                              className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-200"
                            >
                              {WIDGET_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Built-in & Custom Template Gallery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Dashboard Template Gallery ({allTemplates.length})
            </h2>
            <p className="text-xs text-slate-400">
              15 built-in domain templates plus your saved custom templates.
            </p>
          </div>

          <div className="relative min-w-[240px] max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates, metrics, tags..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTemplates.map((tpl) => {
            const widgetCount = tpl.project.pages.reduce((acc, p) => acc + p.widgets.length, 0);
            const isCustom = tpl.id.startsWith('tpl-custom-');

            return (
              <div
                key={tpl.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 hover:border-indigo-500/40 p-4 flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/25 text-[10px] font-semibold text-indigo-300 uppercase tracking-wider">
                      {tpl.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">{widgetCount} widgets</span>
                      {isCustom && (
                        <button
                          onClick={() => handleDeleteCustomTemplate(tpl.id)}
                          title="Delete custom template"
                          className="p-1 rounded hover:bg-rose-950/60 text-slate-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">{tpl.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{tpl.description}</p>
                  </div>

                  {/* Mini Wireframe Preview */}
                  <div className="rounded-lg bg-slate-950 border border-slate-800/80 p-2.5 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-3 rounded bg-slate-800/90" />
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="col-span-2 h-8 rounded bg-indigo-500/15 border border-indigo-500/20" />
                      <div className="h-8 rounded bg-cyan-500/15 border border-cyan-500/20" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {tpl.project.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-500">
                    Theme: <span className="text-slate-300">{tpl.project.themeId}</span>
                  </span>
                  <button
                    onClick={() => handleUseTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
                  >
                    <span>Use Template</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredTemplates.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            No templates matched &ldquo;{search}&rdquo;. Try clearing your search or category filter.
          </div>
        )}
      </section>

      {/* Save Current Dashboard as Template Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCurrentAsTemplate}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Save Current Dashboard as Template</h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={newTplCategory}
                  onChange={(e) => setNewTplCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newTplDesc}
                  onChange={(e) => setNewTplDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Save Template
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
