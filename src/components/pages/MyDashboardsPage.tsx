import React, { useState } from 'react';
import { Search, Plus, Copy, Trash2, FolderOpen, Upload } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { DashboardProject } from '@/types';

export const MyDashboardsPage: React.FC = () => {
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const openProject = useAppStore((s) => s.openProject);
  const duplicateProject = useAppStore((s) => s.duplicateProject);
  const deleteProject = useAppStore((s) => s.deleteProject);
  const createProject = useAppStore((s) => s.createProject);
  const setActiveNav = useAppStore((s) => s.setActiveNav);
  const datasets = useAppStore((s) => s.datasets);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category)))];
  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleImportVcDash = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const proj: DashboardProject = parsed.project || parsed;
        if (proj && proj.pages) {
          proj.id = `proj-${Date.now().toString(36)}`;
          createProject(proj);
          setActiveNav('editor');
        }
      } catch {
        alert('Invalid .vcdash project file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">My Dashboards</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage local .vcdash projects, categories, tags, and backups.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer transition">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Open .vcdash File</span>
            <input type="file" accept=".vcdash,.json" className="hidden" onChange={handleImportVcDash} />
          </label>
          <button
            onClick={() => {
              const id = `proj-${Date.now().toString(36)}`;
              const pageId = `page-${Date.now().toString(36)}`;
              createProject({
                id,
                name: `New Dashboard ${projects.length + 1}`,
                description: 'Custom dashboard project',
                category: 'Custom',
                tags: ['BI'],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                layoutMode: 'freeform',
                gridSize: 10,
                snapToGrid: true,
                canvasWidth: 1200,
                canvasHeight: 840,
                widgetSpacing: 16,
                headerTitle: `New Dashboard ${projects.length + 1}`,
                themeId: 'modern-dark',
                pages: [{ id: pageId, name: 'Overview', widgets: [] }],
                activePageId: pageId,
                parameters: {},
                embeddedDatasetIds: datasets[0] ? [datasets[0].id] : [],
              });
              setActiveNav('editor');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Dashboard</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or tags..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
          />
        </div>
        <div className="flex gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((proj) => {
          const isCurrent = proj.id === activeProjectId;
          return (
            <div
              key={proj.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 bg-slate-900/70 transition ${
                isCurrent ? 'border-cyan-500/60 shadow-lg shadow-cyan-500/10' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{proj.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    {proj.category}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">{proj.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {proj.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {proj.pages.length} page(s) · Updated {new Date(proj.updatedAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      openProject(proj.id);
                      setActiveNav('editor');
                    }}
                    className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white transition"
                    title="Open in Editor"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => duplicateProject(proj.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteProject(proj.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
