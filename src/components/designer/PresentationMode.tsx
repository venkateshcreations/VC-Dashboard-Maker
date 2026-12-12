import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Pause, Play, FilterX, Scan } from 'lucide-react';
import { useAppStore, getAllThemes } from '@/store/useAppStore';
import { getThemeById } from '@/services/themes';
import { WidgetRenderer } from './WidgetRenderer';

export const PresentationMode: React.FC = () => {
  const isPresentationMode = useAppStore((s) => s.isPresentationMode);
  const setPresentationMode = useAppStore((s) => s.setPresentationMode);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const switchPage = useAppStore((s) => s.switchPage);
  const datasets = useAppStore((s) => s.datasets);
  const globalFilters = useAppStore((s) => s.globalFilters);
  const clearAllFilters = useAppStore((s) => s.clearAllFilters);
  const customThemes = useAppStore((s) => s.customThemes);
  const settings = useAppStore((s) => s.settings);

  const [autoRotate, setAutoRotate] = useState(false);
  const [fitToScreen, setFitToScreen] = useState(true);
  const [winSize, setWinSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const onResize = () => setWinSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const project = projects.find((p) => p.id === activeProjectId);
  const pageIdx = project ? project.pages.findIndex((pg) => pg.id === project.activePageId) : 0;
  const page = project?.pages[Math.max(0, pageIdx)];

  useEffect(() => {
    if (!isPresentationMode || !project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresentationMode(false);
      if (e.key === 'ArrowRight' && project.pages.length > 1) {
        const next = project.pages[(pageIdx + 1) % project.pages.length];
        switchPage(next.id);
      }
      if (e.key === 'ArrowLeft' && project.pages.length > 1) {
        const prev = project.pages[(pageIdx - 1 + project.pages.length) % project.pages.length];
        switchPage(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPresentationMode, project, pageIdx, setPresentationMode, switchPage]);

  useEffect(() => {
    if (!isPresentationMode || !autoRotate || !project || project.pages.length <= 1) return;
    const timer = setInterval(() => {
      const next = project.pages[(pageIdx + 1) % project.pages.length];
      switchPage(next.id);
    }, (settings.presentationRotateSec || 12) * 1000);
    return () => clearInterval(timer);
  }, [isPresentationMode, autoRotate, project, pageIdx, settings.presentationRotateSec, switchPage]);

  if (!isPresentationMode || !project || !page) return null;

  const allThemes = getAllThemes(customThemes);
  const theme =
    allThemes.find((t) => t.id === project.themeId) ||
    getThemeById(project.themeId, project.customTheme);

  const pageW = page.width ?? project.canvasWidth;
  const pageH = page.height ?? project.canvasHeight;
  const scale = fitToScreen
    ? Math.min(1, Math.max(0.45, (winSize.w - 48) / pageW), Math.max(0.45, (winSize.h - 90) / pageH))
    : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{
        background: page.backgroundGradient || page.backgroundColor || theme.canvasBg,
        color: theme.textColor,
        fontFamily: theme.fontFamily,
      }}
    >
      <div className="h-12 px-6 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          {project.logoDataUrl && (
            <img src={project.logoDataUrl} alt="Logo" className="h-7 w-auto object-contain rounded" />
          )}
          <span className="font-bold text-base">{project.headerTitle || project.name}</span>
          <span className="text-xs opacity-70">{page.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {globalFilters.length > 0 && (
            <button
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs transition"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Reset Filters ({globalFilters.length})</span>
            </button>
          )}
          <button
            onClick={() => setFitToScreen(!fitToScreen)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs transition"
            title="Toggle Fit-to-Screen / 100%"
          >
            <Scan className="w-3.5 h-3.5" />
            <span>{fitToScreen ? `Fit (${Math.round(scale * 100)}%)` : '100%'}</span>
          </button>
          {project.pages.length > 1 && (
            <>
              <button
                onClick={() =>
                  switchPage(project.pages[(pageIdx - 1 + project.pages.length) % project.pages.length].id)
                }
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs px-2">
                {pageIdx + 1} / {project.pages.length}
              </span>
              <button
                onClick={() => switchPage(project.pages[(pageIdx + 1) % project.pages.length].id)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setAutoRotate(!autoRotate)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs transition"
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoRotate ? 'Pause' : 'Auto Rotate'}</span>
              </button>
            </>
          )}
          <button
            onClick={() => setPresentationMode(false)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-500/80 hover:bg-rose-500 text-white text-xs font-medium transition"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit (Esc)</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 flex justify-center items-start">
        <div
          style={{
            width: pageW * scale,
            height: pageH * scale,
          }}
        >
          <div
            className="relative"
            style={{
              width: pageW,
              height: pageH,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
          {page.widgets.map((w) => (
            <div
              key={w.id}
              className="absolute flex flex-col overflow-hidden"
              style={{
                left: w.x,
                top: w.y,
                width: w.w,
                height: w.h,
                zIndex: w.zIndex,
                backgroundColor: w.backgroundColor || theme.widgetBg,
                border: `1px solid ${w.borderColor || theme.widgetBorder}`,
                borderRadius: w.borderRadius ?? theme.borderRadius,
                padding: w.padding ?? 12,
              }}
            >
              {w.type !== 'text-block' && w.type !== 'shape-block' && (
                <div className="text-xs font-semibold mb-1.5 truncate" style={{ color: w.titleColor || theme.textColor }}>
                  {w.title}
                </div>
              )}
              <div className="flex-1 min-h-0">
                <WidgetRenderer
                  widget={w}
                  datasets={datasets}
                  theme={theme}
                  globalFilters={globalFilters}
                />
              </div>
            </div>
          ))}
          </div>
        </div>
      </div>
    </div>
  );
};
