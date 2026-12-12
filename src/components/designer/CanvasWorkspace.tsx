import React, { useEffect, useRef, useState } from 'react';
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
  PanelLeft,
  PanelRight,
  Maximize2,
  Ruler,
  Scan,
} from 'lucide-react';
import { useAppStore, getAllThemes } from '@/store/useAppStore';
import { getThemeById } from '@/services/themes';
import { WidgetConfig } from '@/types';
import { WidgetRenderer } from './WidgetRenderer';

interface SnapGuide {
  orientation: 'v' | 'h';
  pos: number;
}

export const CanvasWorkspace: React.FC = () => {
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const datasets = useAppStore((s) => s.datasets);
  const selectedWidgetIds = useAppStore((s) => s.selectedWidgetIds);
  const globalFilters = useAppStore((s) => s.globalFilters);
  const customThemes = useAppStore((s) => s.customThemes);
  const zoom = useAppStore((s) => s.zoom);
  const paletteOpen = useAppStore((s) => s.paletteOpen);
  const propertiesOpen = useAppStore((s) => s.propertiesOpen);
  const showRulers = useAppStore((s) => s.showRulers);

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
  const togglePalette = useAppStore((s) => s.togglePalette);
  const toggleProperties = useAppStore((s) => s.toggleProperties);
  const toggleRulers = useAppStore((s) => s.toggleRulers);
  const setFocusCanvas = useAppStore((s) => s.setFocusCanvas);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageNameDraft, setPageNameDraft] = useState('');
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [dragCoord, setDragCoord] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; widgetId: string } | null>(null);

  const project = projects.find((p) => p.id === activeProjectId);
  const page = project?.pages.find((pg) => pg.id === project.activePageId);

  const pageW = page?.width ?? project?.canvasWidth ?? 1200;
  const pageH = page?.height ?? project?.canvasHeight ?? 840;

  // Auto-fit zoom helper
  const fitCanvasToViewport = () => {
    if (!viewportRef.current) return;
    const availW = viewportRef.current.clientWidth - 72;
    if (availW > 100) {
      const target = Math.min(1, Math.max(0.35, Number((availW / pageW).toFixed(2))));
      setZoom(target);
    }
  };

  useEffect(() => {
    fitCanvasToViewport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageW, paletteOpen, propertiesOpen]);

  // Keyboard shortcuts for canvas editing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedWidgetIds.length) {
        e.preventDefault();
        copyWidgets(selectedWidgetIds);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteWidgets();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedWidgetIds.length) {
        e.preventDefault();
        duplicateWidgets(selectedWidgetIds);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWidgetIds.length) {
        e.preventDefault();
        deleteWidgets(selectedWidgetIds);
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && selectedWidgetIds.length && page) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        selectedWidgetIds.forEach((id) => {
          const w = page.widgets.find((item) => item.id === id);
          if (!w || w.locked) return;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          updateWidget(id, { x: Math.max(0, w.x + dx), y: Math.max(0, w.y + dy) }, true);
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWidgetIds, page, undo, redo, copyWidgets, pasteWidgets, duplicateWidgets, deleteWidgets, updateWidget]);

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

  // Magnetic alignment against sibling widgets & canvas center
  const computeMagneticSnap = (
    movingId: string,
    rawX: number,
    rawY: number,
    w: number,
    h: number
  ): { x: number; y: number; guides: SnapGuide[] } => {
    const threshold = 7;
    const guides: SnapGuide[] = [];
    let bestX = rawX;
    let bestY = rawY;

    const vTargets: number[] = [pageW / 2];
    const hTargets: number[] = [pageH / 2];
    for (const other of page.widgets) {
      if (other.id === movingId) continue;
      vTargets.push(other.x, other.x + other.w / 2, other.x + other.w);
      hTargets.push(other.y, other.y + other.h / 2, other.y + other.h);
    }

    const xEdges = [
      { val: rawX, offset: 0 },
      { val: rawX + w / 2, offset: -w / 2 },
      { val: rawX + w, offset: -w },
    ];
    for (const edge of xEdges) {
      const hit = vTargets.find((t) => Math.abs(t - edge.val) <= threshold);
      if (hit !== undefined) {
        bestX = hit + edge.offset;
        guides.push({ orientation: 'v', pos: hit });
        break;
      }
    }

    const yEdges = [
      { val: rawY, offset: 0 },
      { val: rawY + h / 2, offset: -h / 2 },
      { val: rawY + h, offset: -h },
    ];
    for (const edge of yEdges) {
      const hit = hTargets.find((t) => Math.abs(t - edge.val) <= threshold);
      if (hit !== undefined) {
        bestY = hit + edge.offset;
        guides.push({ orientation: 'h', pos: hit });
        break;
      }
    }

    return { x: Math.max(0, Math.round(bestX)), y: Math.max(0, Math.round(bestY)), guides };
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
      // ignore
    }
  };

  const startDragWidget = (e: React.MouseEvent, widget: WidgetConfig) => {
    if (widget.locked || e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = widget.x;
    const origY = widget.y;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      const snappedGridX = snap(origX + dx);
      const snappedGridY = snap(origY + dy);
      const mag = computeMagneticSnap(widget.id, snappedGridX, snappedGridY, widget.w, widget.h);
      setSnapGuides(mag.guides);
      setDragCoord({ x: mag.x, y: mag.y, w: widget.w, h: widget.h });
      updateWidget(widget.id, { x: mag.x, y: mag.y }, false);
    };
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setSnapGuides([]);
      setDragCoord(null);
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        const mag = computeMagneticSnap(widget.id, snap(origX + dx), snap(origY + dy), widget.w, widget.h);
        updateWidget(widget.id, { x: mag.x, y: mag.y }, true);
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
      const nw = Math.max(140, snap(origW + dx));
      const nh = Math.max(80, snap(origH + dy));
      setDragCoord({ x: widget.x, y: widget.y, w: nw, h: nh });
      updateWidget(widget.id, { w: nw, h: nh }, false);
    };
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setDragCoord(null);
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

    updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        const arranged = pg.widgets.map((w) => {
          if (curX + w.w > pageW - gap) {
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
  const isFocusMode = !paletteOpen && !propertiesOpen;

  const hTicks = Array.from({ length: Math.floor(pageW / 100) + 1 }, (_, i) => i * 100);
  const vTicks = Array.from({ length: Math.floor(pageH / 100) + 1 }, (_, i) => i * 100);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-900/50 relative">
      {/* Canvas Toolbar */}
      <div className="h-10 shrink-0 px-2.5 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between gap-2 text-xs overflow-x-auto">
        <div className="flex items-center gap-1">
          <button
            onClick={togglePalette}
            className={`p-1.5 rounded transition ${paletteOpen ? 'bg-indigo-600/20 text-cyan-300' : 'hover:bg-slate-800 text-slate-400'}`}
            title="Toggle Widget Library"
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setFocusCanvas(!isFocusMode)}
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 transition ${
              isFocusMode ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'hover:bg-slate-800 text-slate-300'
            }`}
            title="Focus Canvas (Collapse Side Panels)"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden xl:inline">{isFocusMode ? 'Exit Focus' : 'Focus Canvas'}</span>
          </button>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          <button
            onClick={() => selectedWidgetIds.length && copyWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30 text-slate-300"
            title="Copy (Ctrl+C)"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={pasteWidgets}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            title="Paste (Ctrl+V)"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selectedWidgetIds.length && duplicateWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-[11px]"
            title="Duplicate (Ctrl+D)"
          >
            Duplicate
          </button>
          <button
            onClick={() => selectedWidgetIds.length && deleteWidgets(selectedWidgetIds)}
            disabled={selectedWidgetIds.length === 0}
            className="p-1.5 rounded hover:bg-rose-500/20 disabled:opacity-30 text-rose-400"
            title="Delete (Del)"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {primarySelected && (
            <>
              <div className="h-4 w-px bg-slate-800 mx-0.5" />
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
              <button onClick={alignSelectedLeft} className="p-1.5 rounded hover:bg-slate-800 text-slate-300" title="Align Left">
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button onClick={alignSelectedTop} className="p-1.5 rounded hover:bg-slate-800 text-slate-300" title="Align Top">
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button onClick={groupSelectedWidgets} className="px-2 py-1 rounded hover:bg-slate-800 text-slate-300 text-[11px] flex items-center gap-1">
                <Layers className="w-3 h-3" /> Group
              </button>
              <button onClick={ungroupSelectedWidgets} className="px-2 py-1 rounded hover:bg-slate-800 text-slate-400 text-[11px]">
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
            <span className="hidden lg:inline">Auto-Arrange</span>
          </button>
        </div>

        {/* Rulers, Fit & Zoom */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={toggleRulers}
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 ${
              showRulers ? 'bg-indigo-600/20 text-cyan-300' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Toggle Smart Rulers"
          >
            <Ruler className="w-3 h-3" />
            <span className="hidden xl:inline">Rulers</span>
          </button>
          <button
            onClick={fitCanvasToViewport}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] flex items-center gap-1"
            title="Fit Canvas to Screen"
          >
            <Scan className="w-3 h-3" />
            <span>Fit</span>
          </button>
          <button onClick={() => setZoom(zoom - 0.1)} className="p-1 rounded hover:bg-slate-800 text-slate-400" title="Zoom Out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] text-slate-300 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(zoom + 0.1)} className="p-1 rounded hover:bg-slate-800 text-slate-400" title="Zoom In">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleProperties}
            className={`p-1.5 rounded transition ${propertiesOpen ? 'bg-indigo-600/20 text-cyan-300' : 'hover:bg-slate-800 text-slate-400'}`}
            title="Toggle Properties Panel"
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Canvas + Smart Rulers */}
      <div
        ref={viewportRef}
        className="flex-1 overflow-auto p-5 flex flex-col items-center"
        onClick={() => {
          selectWidgets([]);
          setContextMenu(null);
        }}
      >
        <div
          className="relative"
          style={{
            width: pageW * zoom + (showRulers ? 24 : 0),
            height: pageH * zoom + (showRulers ? 24 : 0),
          }}
        >
          {/* Top Horizontal Smart Ruler */}
          {showRulers && (
            <div
              className="absolute top-0 right-0 h-5 bg-slate-950/90 border-b border-slate-800 text-[9px] text-slate-500 select-none overflow-hidden"
              style={{ left: 24, width: pageW * zoom }}
            >
              {hTicks.map((px) => (
                <div
                  key={px}
                  style={{ left: px * zoom }}
                  className="absolute top-0 bottom-0 border-l border-slate-700/80 pl-1 pt-0.5"
                >
                  {px}
                </div>
              ))}
              {dragCoord && (
                <div
                  style={{ left: dragCoord.x * zoom, width: dragCoord.w * zoom }}
                  className="absolute top-0 bottom-0 bg-cyan-500/25 border-x border-cyan-400"
                />
              )}
            </div>
          )}

          {/* Left Vertical Smart Ruler */}
          {showRulers && (
            <div
              className="absolute bottom-0 left-0 w-6 bg-slate-950/90 border-r border-slate-800 text-[9px] text-slate-500 select-none overflow-hidden"
              style={{ top: 24, height: pageH * zoom }}
            >
              {vTicks.map((px) => (
                <div
                  key={px}
                  style={{ top: px * zoom }}
                  className="absolute left-0 right-0 border-t border-slate-700/80 pl-0.5 pt-0.5"
                >
                  {px}
                </div>
              ))}
              {dragCoord && (
                <div
                  style={{ top: dragCoord.y * zoom, height: dragCoord.h * zoom }}
                  className="absolute left-0 right-0 bg-cyan-500/25 border-y border-cyan-400"
                />
              )}
            </div>
          )}

          {/* Scaled Dashboard Canvas */}
          <div
            id="vc-export-canvas"
            ref={canvasRef}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropNewWidget}
            style={{
              position: 'absolute',
              left: showRulers ? 24 : 0,
              top: showRulers ? 24 : 0,
              width: pageW,
              height: pageH,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              background: page.backgroundGradient || page.backgroundColor || theme.canvasBg,
              color: theme.textColor,
              fontFamily: theme.fontFamily,
              backgroundImage: page.backgroundGradient
                ? page.backgroundGradient
                : project.snapToGrid
                ? `radial-gradient(${theme.isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.1)'} 1px, transparent 1px)`
                : undefined,
              backgroundSize: !page.backgroundGradient && project.snapToGrid
                ? `${project.gridSize * 2}px ${project.gridSize * 2}px`
                : undefined,
            }}
            className="rounded-2xl border border-slate-700/60 shadow-2xl transition-colors overflow-hidden"
          >
            {/* Optional Header */}
            {(project.headerTitle || project.headerSubtitle || project.logoDataUrl) && (
              <div className="px-6 pt-5 pb-2 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {project.logoDataUrl && (
                    <img src={project.logoDataUrl} alt="Brand Logo" className="h-9 w-auto object-contain rounded" />
                  )}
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
                </div>
                {project.watermarkText && (
                  <span className="text-[11px] uppercase tracking-widest opacity-40 font-semibold">
                    {project.watermarkText}
                  </span>
                )}
              </div>
            )}

            {/* Widgets Layer */}
            <div className="relative" style={{ height: pageH - 60 }}>
              {page.widgets.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 pointer-events-none">
                  <div className="text-sm font-medium opacity-70">Empty Dashboard Canvas ({pageW} × {pageH})</div>
                  <div className="text-xs opacity-45 mt-1">
                    Drag any chart, KPI, table, or offline map from the left palette or click to add.
                  </div>
                </div>
              )}

              {/* Magnetic Alignment Snap Lines */}
              {snapGuides.map((g, i) =>
                g.orientation === 'v' ? (
                  <div
                    key={`vg-${i}`}
                    style={{ left: g.pos }}
                    className="absolute top-0 bottom-0 w-px bg-cyan-400 shadow-[0_0_8px_#22d3ee] z-50 pointer-events-none"
                  />
                ) : (
                  <div
                    key={`hg-${i}`}
                    style={{ top: g.pos }}
                    className="absolute left-0 right-0 h-px bg-cyan-400 shadow-[0_0_8px_#22d3ee] z-50 pointer-events-none"
                  />
                )
              )}

              {/* Live Coordinate HUD */}
              {dragCoord && (
                <div
                  style={{ left: dragCoord.x, top: Math.max(4, dragCoord.y - 24) }}
                  className="absolute z-50 px-2 py-0.5 rounded bg-cyan-500 text-slate-950 font-mono text-[10px] font-bold shadow pointer-events-none"
                >
                  X:{dragCoord.x} Y:{dragCoord.y} · {dragCoord.w}×{dragCoord.h}
                </div>
              )}

              {page.widgets.map((widget) => {
                const isSelected = selectedWidgetIds.includes(widget.id);
                return (
                  <div
                    key={widget.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setContextMenu(null);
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
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      selectWidgets([widget.id]);
                      setContextMenu({ x: e.clientX, y: e.clientY, widgetId: widget.id });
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
      </div>

      {/* Right-Click Widget Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-44 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl py-1.5 text-xs text-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              duplicateWidgets([contextMenu.widgetId]);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
          >
            Duplicate Widget
          </button>
          <button
            onClick={() => {
              bringForward(contextMenu.widgetId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
          >
            Bring Forward
          </button>
          <button
            onClick={() => {
              sendBackward(contextMenu.widgetId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
          >
            Send Backward
          </button>
          <button
            onClick={() => {
              const w = page.widgets.find((item) => item.id === contextMenu.widgetId);
              if (w) updateWidget(w.id, { locked: !w.locked });
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
          >
            Toggle Lock
          </button>
          <div className="my-1 border-t border-slate-800" />
          <button
            onClick={() => {
              deleteWidgets([contextMenu.widgetId]);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left text-rose-400 hover:bg-rose-500/15"
          >
            Delete Widget
          </button>
        </div>
      )}

      {/* Bottom Page Tabs */}
      <div className="h-9 shrink-0 px-3 bg-slate-950 border-t border-slate-800/80 flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-1.5 overflow-x-auto">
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

        <span className="text-[10px] text-slate-500 shrink-0 hidden sm:inline">
          Page: {pageW} × {pageH}px
        </span>
      </div>
    </div>
  );
};
