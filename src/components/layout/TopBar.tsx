import React from 'react';
import {
  Save,
  Undo2,
  Redo2,
  Play,
  Download,
  FilterX,
  Plus,
  FolderOpen,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export const TopBar: React.FC = () => {
  const activeNav = useAppStore((s) => s.activeNav);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const historyPast = useAppStore((s) => s.historyPast);
  const historyFuture = useAppStore((s) => s.historyFuture);
  const globalFilters = useAppStore((s) => s.globalFilters);
  const lastSavedAt = useAppStore((s) => s.lastSavedAt);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const saveProjectsToDisk = useAppStore((s) => s.saveProjectsToDisk);
  const setPresentationMode = useAppStore((s) => s.setPresentationMode);
  const setActiveNav = useAppStore((s) => s.setActiveNav);
  const clearAllFilters = useAppStore((s) => s.clearAllFilters);
  const createProject = useAppStore((s) => s.createProject);
  const datasets = useAppStore((s) => s.datasets);

  const activeProject = projects.find((p) => p.id === activeProjectId);

  const handleNewBlank = () => {
    const id = `proj-${Date.now().toString(36)}`;
    const pageId = `page-${Date.now().toString(36)}`;
    createProject({
      id,
      name: `Untitled Dashboard ${projects.length + 1}`,
      description: 'Custom offline dashboard',
      category: 'Custom',
      tags: ['Custom'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      layoutMode: 'freeform',
      gridSize: 10,
      snapToGrid: true,
      canvasWidth: 1200,
      canvasHeight: 840,
      widgetSpacing: 16,
      headerTitle: `Dashboard ${projects.length + 1}`,
      themeId: 'modern-dark',
      pages: [{ id: pageId, name: 'Overview', widgets: [] }],
      activePageId: pageId,
      parameters: {},
      embeddedDatasetIds: datasets[0] ? [datasets[0].id] : [],
    });
    setActiveNav('editor');
  };

  return (
    <header className="h-14 shrink-0 bg-slate-950/95 border-b border-slate-800/80 px-4 flex items-center justify-between gap-4 select-none">
      <div className="flex items-center gap-3 min-w-0">
        <div className="text-sm font-semibold text-white truncate max-w-[260px]">
          {activeProject?.name || 'VC-Dashboard Maker'}
        </div>
        {lastSavedAt && (
          <span className="text-[11px] text-slate-500 hidden md:inline">
            Saved {new Date(lastSavedAt).toLocaleTimeString()}
          </span>
        )}
        {globalFilters.length > 0 && (
          <button
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs hover:bg-amber-500/25 transition"
          >
            <FilterX className="w-3.5 h-3.5" />
            <span>Reset {globalFilters.length} Filter{globalFilters.length > 1 ? 's' : ''}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleNewBlank}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-200 transition"
          title="New Blank Dashboard"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">New</span>
        </button>

        <button
          onClick={() => setActiveNav('dashboards')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-xs text-slate-200 transition"
          title="Open Projects"
        >
          <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Projects</span>
        </button>

        {activeNav === 'editor' && (
          <>
            <div className="h-5 w-px bg-slate-800 mx-0.5" />
            <button
              onClick={undo}
              disabled={historyPast.length === 0}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700/70 text-slate-200 transition"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={redo}
              disabled={historyFuture.length === 0}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700/70 text-slate-200 transition"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          onClick={saveProjectsToDisk}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition shadow-sm"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>

        <button
          onClick={() => {
            setActiveNav('editor');
            setPresentationMode(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-xs font-medium text-white transition"
          title="Full-Screen Presentation Mode"
        >
          <Play className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Present</span>
        </button>

        <button
          onClick={() => setActiveNav('export')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-slate-100 transition"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Export</span>
        </button>

        <button
          onClick={() => setActiveNav('templates')}
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-xs font-medium text-purple-200 transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Smart Gen</span>
        </button>
      </div>
    </header>
  );
};
