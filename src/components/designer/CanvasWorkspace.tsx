import React, { useRef, useState } from 'react';
import {
  Copy,
  Trash2,
  ClipboardPaste,
  Lock,
  Unlock,
  ArrowUpToLine,
  ArrowDownToLine,
  Layers,
  AlignLeft,
  AlignCenterHorizontal,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Plus,
  X,
} from 'lucide-react';
import { useAppStore, getAllThemes } from '@/store/useAppStore';
import { getThemeById } from '@/services/themes';
import { WidgetConfig } from '@/types';
import { WidgetRenderer } from './WidgetRenderer';

export const CanvasWorkspace: React.FC = () => {
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const datasets = useAppStore((s) => s.datasets);
  const selectedWidgetIds = useAppStore((s) => s.selectedWidgetIds);
  const globalFilters = useAppStore((s) => s.globalFilters);
  const customThemes = useAppStore((s) => s.customThemes);
  const zoom = useAppStore((s) => s.zoom);

  const selectWidgets = useAppStore((s) => s.selectWidgets);
  const addWidget = useAppStore((s) => s.addWidget);
  const updateWidget = useAppStore((s) => s.updateWidget);
  const deleteWidgets = useAppStore((s) => s.deleteWidgets);
  const duplicateWidgets = useAppStore((s) => s.duplicateWidgets);
  const copyWidgets = useAppStore((s) => s.copyWidgets);
  const pasteWidgets = useAppStore((s) => s.pasteWidgets);
  const bringForward = useAppStore((s) => s.bringForward);
  const sendBackward = useAppStore((s) => s.sendBackward);
  const groupSelectedWidgets = useAppStore((s) => s.groupSelectedWidgets);
  const ungroupSelectedWidgets = useAppStore((s) => s.ungroupSelectedWidgets);
  const addPage = useAppStore((s) => s.addPage);
  const switchPage = useAppStore((s) => s.switchPage);
  const deletePage = useAppStore((s) => s.deletePage);
  const setZoom = useAppStore((s) => s.setZoom);
  const updateActiveProject = useAppStore((s) => s.updateActiveProject);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageNameDraft, setPageNameDraft] = useState('');

  const project = projects.find((p) => p.id === activeProjectId);
  const page = project?.pages.find((pg) => pg.id === project.activePageId);

  if (!project || !page) return null;

  const allThemes = getAllThemes(customThemes);
  const theme =
    allThemes.find((t) => t.id === project.themeId) ||
    getThemeById(project.themeId, project.customTheme);

  const snap = (val: number) => {
    if (!project.snapToGrid) return Math.round(val);
    const g = project.gridSize || 10;
    return Math.round(val / g) * g;
  };

  const handleDropNewWidget = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/vc-widget');
    if (!raw || !canvasRef.current) return;
    try {
      const item = JSON.parse(raw);
      const rect = canvasRef.current.getBoundingClientRect();
      const x = snap(Math.max(0, (e.clientX - rect.left) / zoom - item.defaultW / 2));
      const y = snap(Math.max(0, (e.clientY - rect.top) / zoom - 40));
      const ds = datasets[0];
      const dim = ds?.columns.find((c) => c.role === 'dimension' || c.role === 'date')?.name;
      const meas = ds?.columns.find((c) => c.role === 'measure')?.name;

      const newWidget: WidgetConfig = {
        id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        type: item.type,
        title: item.label,
        x,
        y,
        w: item.defaultW,
        h: item.defaultH,
        zIndex: page.widgets.length + 1,
        datasetId: ds?.id,
        dimension: dim,
        measures: meas ? [meas] : [],
        aggregation: 'sum',
        showLegend: true,
        showGrid: true,
        showTooltip: true,
        enableCrossFilter: true,
      };
      addWidget(newWidget);
    } catch {
      // ignore invalid drag payload
    }
  };

  const startDragWidget = (e: React.MouseEvent, widget: WidgetConfig) => {
    if (widget.locked) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = widget.x;
    const origY = widget.y;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      updateWidget(
        widget.id,
        { x: Math.max(0, snap(origX + dx)), y: Math.max(0, snap(origY + dy)) },
        false
      );
    };
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        updateWidget(
          widget.id,
          { x: Math.max(0, snap(origX + dx)), y: Math.max(0, snap(origY + dy)) },
          true
        );
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeWidget = (e: React.MouseEvent, widget: WidgetConfig) => {
    if (widget.locked) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = widget.w;
    const origH = widget.h;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      updateWidget(
        widget.id,
        { w: Math.max(140, snap(origW + dx)), h: Math.max(80, snap(origH + dy)) },
        false
      );
    };
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      updateWidget(
        widget.id,
        { w: Math.max(140, snap(origW + dx)), h: Math.max(80, snap(origH + dy)) },
        true
      );
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const autoArrangeGrid = () => {
    const gap = project.widgetSpacing || 16;
    let curX = gap;
    let curY = gap;
    let rowMaxH = 0;
    const maxW = project.canvasWidth || 1200;

    updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        const arranged = pg.widgets.map((w) => {
          if (curX + w.w > maxW - gap) {
            curX = gap;
            curY += rowMaxH + gap;
            rowMaxH = 0;
          }
          const next = { ...w, x: curX, y: curY };
          curX += w.w + gap;
          rowMaxH = Math.max(rowMaxH, w.h);
          return next;
        });
        return { ...pg, widgets: arranged };
      }),
    }));
  };

  const alignSelectedLeft = () => {
    if (selectedWidgetIds.length < 2) return;
    const sel = page.widgets.filter((w) => selectedWidgetIds.includes(w.id));
    const minX = Math.min(...sel.map((w) => w.x));
    sel.forEach((w) => updateWidget(w.id, { x: minX }));
  };

  const alignSelectedTop = () => {
    if (selectedWidgetIds.length < 2) return;
    const sel = page.widgets.filter((w) => selectedWidgetIds.includes(w.id));
    const minY = Math.min(...sel.map((w) => w.y));
    sel.forEach((w) => updateWidget(w.id, { y: minY }));
  };

  const primarySelected = page.widgets.find((w) => w.id === selectedWidgetIds[0]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-900/50">
      {/* Canvas Toolbar */}
      <div className="h-10 shrink-0 px-3 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1">
          <button
            onClick={() => selectedWidgetIds.length && copyWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30 text-slate-300"
            title="Copy"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={pasteWidgets}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            title="Paste"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selectedWidgetIds.length && duplicateWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-[11px]"
            title="Duplicate"
          >
            Duplicate
          </button>
          <button
            onClick={() => selectedWidgetIds.length && deleteWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="p-1.5 rounded hover:bg-rose-500/20 disabled:opacity-30 text-rose-400"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1" />

          {primarySelected && (
            <>
              <button
                onClick={() => updateWidget(primarySelected.id, { locked: !primarySelected.locked })}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title={primarySelected.locked ? 'Unlock' : 'Lock'}
              >
                {primarySelected.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => bringForward(primarySelected.id)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Bring Forward"
              >
                <ArrowUpToLine className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => sendBackward(primarySelected.id)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Send Backward"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {selectedWidgetIds.length >= 2 && (
            <>
              <button
                onClick={alignSelectedLeft}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Align Left"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={alignSelectedTop}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                title="Align Top"
              >
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={groupSelectedWidgets}
                className="px-2 py-1 rounded hover:bg-slate-800 text-slate-300 text-[11px] flex items-center gap-1"
              >
                <Layers className="w-3 h-3" /> Group
              </button>
              <button
                onClick={ungroupSelectedWidgets}
                className="px-2 py-1 rounded hover:bg-slate-800 text-slate-400 text-[11px]"
              >
                Ungroup
              </button>
            </>
          )}

          <button
            onClick={autoArrangeGrid}
            className="px-2 py-1 rounded hover:bg-slate-800 text-cyan-400 text-[11px] flex items-center gap-1"
            title="Auto-Arrange Widgets"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Auto-Arrange</span>
          </button>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoom(zoom - 0.1)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] text-slate-300 w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(zoom + 0.1)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Canvas */}
      <div
        className="flex-1 overflow-auto p-6 flex justify-center items-start"
        onClick={() => selectWidgets([])}
      >
        <div
          id="vc-export-canvas"
          ref={canvasRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropNewWidget}
          style={{
            width: project.canvasWidth,
            minHeight: project.canvasHeight,
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            backgroundColor: theme.canvasBg,
            color: theme.textColor,
            fontFamily: theme.fontFamily,
            backgroundImage: project.snapToGrid
              ? `radial-gradient(${theme.isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.1)'} 1px, transparent 1px)`
              : undefined,
            backgroundSize: project.snapToGrid ? `${project.gridSize * 2}px ${project.gridSize * 2}px` : undefined,
          }}
          className="relative rounded-2xl border border-slate-700/60 shadow-2xl transition-colors"
        >
          {/* Optional Header */}
          {(project.headerTitle || project.headerSubtitle) && (
            <div className="px-6 pt-5 pb-2 border-b border-white/5 flex items-center justify-between">
              <div>
                {project.headerTitle && (
                  <h1 className="text-lg font-bold tracking-tight" style={{ color: theme.textColor }}>
                    {project.headerTitle}
                  </h1>
                )}
                {project.headerSubtitle && (
                  <p className="text-xs" style={{ color: theme.mutedColor }}>
                    {project.headerSubtitle}
                  </p>
                )}
              </div>
              {project.watermarkText && (
                <span className="text-[11px] uppercase tracking-widest opacity-40 font-semibold">
                  {project.watermarkText}
                </span>
              )}
            </div>
          )}

          {/* Widgets Layer */}
          <div className="relative" style={{ height: project.canvasHeight - 60 }}>
            {page.widgets.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 pointer-events-none">
                <div className="text-sm font-medium opacity-70">Empty Dashboard Canvas</div>
                <div className="text-xs opacity-45 mt-1">
                  Drag any chart, KPI, table, or offline map from the left palette or click to add.
                </div>
              </div>
            )}

            {page.widgets.map((widget) => {
              const isSelected = selectedWidgetIds.includes(widget.id);
              return (
                <div
                  key={widget.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.ctrlKey || e.shiftKey) {
                      selectWidgets(
                        isSelected
                          ? selectedWidgetIds.filter((id) => id !== widget.id)
                          : [...selectedWidgetIds, widget.id]
                      );
                    } else {
                      selectWidgets([widget.id]);
                    }
                  }}
                  style={{
                    left: widget.x,
                    top: widget.y,
                    width: widget.w,
                    height: widget.h,
                    zIndex: widget.zIndex,
                    backgroundColor: widget.backgroundColor || theme.widgetBg,
                    border: isSelected
                      ? '2px solid #22d3ee'
                      : `1px solid ${widget.borderColor || theme.widgetBorder}`,
                    borderRadius: widget.borderRadius ?? theme.borderRadius,
                    padding: widget.padding ?? 12,
                  }}
                  className={`absolute flex flex-col overflow-hidden transition-shadow ${
                    isSelected ? 'shadow-lg shadow-cyan-500/15' : 'shadow-sm'
                  }`}
                >
                  {/* Drag Handle Header */}
                  <div
                    onMouseDown={(e) => startDragWidget(e, widget)}
                    className={`flex items-center justify-between gap-2 mb-1.5 shrink-0 ${
                      widget.locked ? 'cursor-default' : 'cursor-move'
                    }`}
                  >
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: widget.titleColor || theme.textColor }}
                    >
                      {widget.title}
                    </span>
                    {widget.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                  </div>

                  <div className="flex-1 min-h-0">
                    <WidgetRenderer
                      widget={widget}
                      datasets={datasets}
                      theme={theme}
                      globalFilters={globalFilters}
                      isEditing
                    />
                  </div>

                  {/* SE Resize Handle */}
                  {isSelected && !widget.locked && (
                    <div
                      onMouseDown={(e) => startResizeWidget(e, widget)}
                      className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5"
                      title="Drag to resize"
                    >
                      <div className="w-2.5 h-2.5 border-r-2 border-b-2 border-cyan-400 rounded-br-sm" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Page Tabs */}
      <div className="h-9 shrink-0 px-3 bg-slate-950 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto select-none">
        {project.pages.map((pg) => {
          const active = pg.id === project.activePageId;
          return (
            <div
              key={pg.id}
              className={`group flex items-center gap-1.5 px-3 py-1 rounded-md text-xs cursor-pointer transition ${
                active
                  ? 'bg-indigo-600/25 text-indigo-200 border border-indigo-500/40'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
              onClick={() => switchPage(pg.id)}
              onDoubleClick={() => {
                setEditingPageId(pg.id);
                setPageNameDraft(pg.name);
              }}
            >
              {editingPageId === pg.id ? (
                <input
                  autoFocus
                  value={pageNameDraft}
                  onChange={(e) => setPageNameDraft(e.target.value)}
                  onBlur={() => {
                    if (pageNameDraft.trim()) {
                      useAppStore.getState().renamePage(pg.id, pageNameDraft.trim());
                    }
                    setEditingPageId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (pageNameDraft.trim()) {
                        useAppStore.getState().renamePage(pg.id, pageNameDraft.trim());
                      }
                      setEditingPageId(null);
                    }
                  }}
                  className="bg-slate-900 text-white px-1 rounded w-24 outline-none"
                />
              ) : (
                <span>{pg.name}</span>
              )}
              {project.pages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePage(pg.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 hover:text-rose-400"
                  title="Delete Page"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
        <button
          onClick={() => addPage(`Page ${project.pages.length + 1}`)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-cyan-400 hover:bg-slate-900 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Page</span>
        </button>
      </div>
    </div>
  );
};
