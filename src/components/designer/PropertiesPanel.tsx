import React, { useState } from 'react';
import { Sliders, Database, Paintbrush, MousePointerClick, Settings2, Lock, Unlock } from 'lucide-react';
import { AggregationType, CanvasLayoutMode, WidgetConfig } from '@/types';
import { useAppStore } from '@/store/useAppStore';

type PropTab = 'data' | 'style' | 'interact' | 'canvas';

export const PropertiesPanel: React.FC = () => {
  const [tab, setTab] = useState<PropTab>('data');
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const selectedWidgetIds = useAppStore((s) => s.selectedWidgetIds);
  const datasets = useAppStore((s) => s.datasets);
  const updateWidget = useAppStore((s) => s.updateWidget);
  const updateActiveProject = useAppStore((s) => s.updateActiveProject);

  const project = projects.find((p) => p.id === activeProjectId);
  const page = project?.pages.find((pg) => pg.id === project.activePageId);
  const widget: WidgetConfig | undefined = page?.widgets.find((w) => w.id === selectedWidgetIds[0]);

  const activeDataset = datasets.find((d) => d.id === (widget?.datasetId || datasets[0]?.id));
  const columns = activeDataset?.columns || [];
  const measureCols = columns.filter((c) => c.type === 'number' || c.type === 'integer');

  if (!project) return null;

  return (
    <div className="w-72 shrink-0 bg-slate-950 border-l border-slate-800/80 flex flex-col select-none">
      <div className="flex border-b border-slate-800/80 text-[11px] font-medium">
        {[
          { id: 'data' as PropTab, label: 'Data', icon: Database },
          { id: 'style' as PropTab, label: 'Style', icon: Paintbrush },
          { id: 'interact' as PropTab, label: 'Interact', icon: MousePointerClick },
          { id: 'canvas' as PropTab, label: 'Canvas', icon: Settings2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 border-b-2 transition ${
                active
                  ? 'border-cyan-400 text-cyan-300 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {tab === 'canvas' || !widget ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-300 font-semibold">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Dashboard Canvas Settings</span>
            </div>
            {!widget && (
              <p className="text-[11px] text-slate-500">
                Select any widget on the canvas to configure its data, styling, and interactions.
              </p>
            )}

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Dashboard Title</label>
              <input
                type="text"
                value={project.headerTitle || ''}
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, headerTitle: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Subtitle</label>
              <input
                type="text"
                value={project.headerSubtitle || ''}
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, headerSubtitle: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Layout Mode</label>
              <select
                value={project.layoutMode}
                onChange={(e) =>
                  updateActiveProject((p) => ({
                    ...p,
                    layoutMode: e.target.value as CanvasLayoutMode,
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              >
                <option value="freeform">Freeform</option>
                <option value="grid">Grid</option>
                <option value="responsive">Responsive</option>
                <option value="fixed">Fixed Size</option>
                <option value="auto">Auto-Arranged</option>
                <option value="multi-column">Multi-Column</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Grid Size (px)</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={project.gridSize}
                  onChange={(e) =>
                    updateActiveProject((p) => ({ ...p, gridSize: Number(e.target.value) || 10 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.snapToGrid}
                    onChange={(e) =>
                      updateActiveProject((p) => ({ ...p, snapToGrid: e.target.checked }))
                    }
                    className="rounded border-slate-700"
                  />
                  <span>Snap to Grid</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Watermark Text</label>
              <input
                type="text"
                value={project.watermarkText || ''}
                placeholder="Optional watermark..."
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, watermarkText: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Footer Text</label>
              <input
                type="text"
                value={project.footerText || ''}
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, footerText: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>
          </div>
        ) : tab === 'data' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 truncate">{widget.title}</span>
              <button
                onClick={() => updateWidget(widget.id, { locked: !widget.locked })}
                className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                title={widget.locked ? 'Unlock widget' : 'Lock widget'}
              >
                {widget.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Widget Title</label>
              <input
                type="text"
                value={widget.title}
                onChange={(e) => updateWidget(widget.id, { title: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Dataset Source</label>
              <select
                value={widget.datasetId || ''}
                onChange={(e) => updateWidget(widget.id, { datasetId: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.rowCount} rows)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Primary Dimension (X / Category)</label>
              <select
                value={widget.dimension || ''}
                onChange={(e) => updateWidget(widget.id, { dimension: e.target.value || undefined })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              >
                <option value="">-- Select Dimension --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Secondary Dimension (Stack / Group)</label>
              <select
                value={widget.secondaryDimension || ''}
                onChange={(e) => updateWidget(widget.id, { secondaryDimension: e.target.value || undefined })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              >
                <option value="">-- None --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Measures (Y-Axis / Values)</label>
              <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900 p-2 space-y-1">
                {measureCols.map((col) => {
                  const checked = widget.measures.includes(col.name);
                  return (
                    <label key={col.name} className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...widget.measures, col.name]
                            : widget.measures.filter((m) => m !== col.name);
                          updateWidget(widget.id, { measures: next });
                        }}
                      />
                      <span>{col.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Aggregation</label>
                <select
                  value={widget.aggregation}
                  onChange={(e) =>
                    updateWidget(widget.id, { aggregation: e.target.value as AggregationType })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                >
                  <option value="sum">Sum</option>
                  <option value="avg">Average</option>
                  <option value="count">Count</option>
                  <option value="min">Min</option>
                  <option value="max">Max</option>
                  <option value="median">Median</option>
                  <option value="none">None (Raw)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Sort</label>
                <select
                  value={widget.sortBy || 'none'}
                  onChange={(e) =>
                    updateWidget(widget.id, { sortBy: e.target.value as 'asc' | 'desc' | 'none' })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                >
                  <option value="none">Default</option>
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
            </div>

            {widget.type.startsWith('map-') && (
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Lat Field</label>
                  <select
                    value={widget.latField || ''}
                    onChange={(e) => updateWidget(widget.id, { latField: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                  >
                    <option value="">Auto</option>
                    {columns.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Lon Field</label>
                  <select
                    value={widget.lonField || ''}
                    onChange={(e) => updateWidget(widget.id, { lonField: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                  >
                    <option value="">Auto</option>
                    {columns.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {widget.type === 'text-block' && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Text Content</label>
                <textarea
                  rows={4}
                  value={widget.textContent || ''}
                  onChange={(e) => updateWidget(widget.id, { textContent: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
            )}
          </div>
        ) : tab === 'style' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Number Format</label>
                <select
                  value={widget.numberFormat || 'auto'}
                  onChange={(e) =>
                    updateWidget(widget.id, {
                      numberFormat: e.target.value as WidgetConfig['numberFormat'],
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                >
                  <option value="auto">Auto</option>
                  <option value="currency">Currency ($)</option>
                  <option value="percent">Percent (%)</option>
                  <option value="compact">Compact (K/M)</option>
                  <option value="decimal">Decimal</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Target Value</label>
                <input
                  type="number"
                  value={widget.targetValue ?? ''}
                  onChange={(e) =>
                    updateWidget(widget.id, {
                      targetValue: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Background</label>
                <input
                  type="color"
                  value={widget.backgroundColor || '#111827'}
                  onChange={(e) => updateWidget(widget.id, { backgroundColor: e.target.value })}
                  className="w-full h-8 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Border Radius</label>
                <input
                  type="number"
                  min={0}
                  max={32}
                  value={widget.borderRadius ?? 12}
                  onChange={(e) => updateWidget(widget.id, { borderRadius: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              {[
                { key: 'showLegend' as const, label: 'Show Legend' },
                { key: 'showLabels' as const, label: 'Show Data Labels' },
                { key: 'showGrid' as const, label: 'Show Gridlines' },
                { key: 'showTooltip' as const, label: 'Interactive Tooltip' },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={widget[opt.key] ?? true}
                    onChange={(e) => updateWidget(widget.id, { [opt.key]: e.target.checked })}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Width (px)</label>
                <input
                  type="number"
                  value={Math.round(widget.w)}
                  onChange={(e) => updateWidget(widget.id, { w: Math.max(120, Number(e.target.value)) })}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Height (px)</label>
                <input
                  type="number"
                  value={Math.round(widget.h)}
                  onChange={(e) => updateWidget(widget.id, { h: Math.max(80, Number(e.target.value)) })}
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-100"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={widget.enableCrossFilter ?? true}
                onChange={(e) => updateWidget(widget.id, { enableCrossFilter: e.target.checked })}
              />
              <span>Enable Click-to-Filter (Cross-Filtering)</span>
            </label>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Drill-Through Target Page</label>
              <select
                value={widget.drillThroughPageId || ''}
                onChange={(e) =>
                  updateWidget(widget.id, { drillThroughPageId: e.target.value || undefined })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              >
                <option value="">-- None --</option>
                {project.pages.map((pg) => (
                  <option key={pg.id} value={pg.id}>
                    {pg.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Row Limit</label>
              <input
                type="number"
                min={1}
                max={5000}
                value={widget.limit ?? ''}
                placeholder="No limit"
                onChange={(e) =>
                  updateWidget(widget.id, {
                    limit: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
