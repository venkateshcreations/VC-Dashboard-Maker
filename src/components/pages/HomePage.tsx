import React from 'react';
import {
  UploadCloud,
  Sparkles,
  PlusSquare,
  Layers,
  Database,
  LayoutDashboard,
  ShieldCheck,
  WifiOff,
  ArrowRight,
  Award,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { LogoMark } from '@/components/layout/LogoMark';

export const HomePage: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const projects = useAppStore((s) => s.projects);
  const setActiveNav = useAppStore((s) => s.setActiveNav);
  const openProject = useAppStore((s) => s.openProject);
  const setShowAboutModal = useAppStore((s) => s.setShowAboutModal);

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 bg-gradient-to-br from-slate-950 via-slate-950 to-indigo-950/20">
      {/* Hero Banner */}
      <div className="relative rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 p-6 lg:p-8 overflow-hidden shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <LogoMark size={56} className="shrink-0 mt-1" />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" /> 100% Offline-First · Zero Cloud · Local-First BI
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                Welcome to VC-Dashboard Maker
              </h1>
              <p className="text-sm text-slate-300 max-w-2xl">
                Import CSV, Excel, JSON, SQLite, Parquet, or GeoJSON. Transform data, run local SQL queries,
                auto-generate executive dashboards, and export standalone offline HTML, PDF, and PowerPoint decks.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => setActiveNav('import')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Import Data</span>
            </button>
            <button
              onClick={() => setActiveNav('templates')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs font-semibold transition"
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Smart Generator</span>
            </button>
            <button
              onClick={() => setActiveNav('editor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold transition"
            >
              <PlusSquare className="w-4 h-4 text-cyan-400" />
              <span>Open Designer</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Dashboard Projects</span>
            <LayoutDashboard className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{projects.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">Stored locally (.vcdash)</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Loaded Datasets</span>
            <Database className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{datasets.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {datasets.reduce((s, d) => s + d.rowCount, 0).toLocaleString()} total rows
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Visualizations</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">60+</div>
          <div className="text-[11px] text-slate-500 mt-1">ECharts, KPIs, Tables, Offline Maps</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Privacy &amp; Security</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2">Local Only</div>
          <div className="text-[11px] text-slate-500 mt-1">No telemetry or cloud sync</div>
        </div>
      </div>

      {/* Recent Projects & Datasets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Dashboards</h2>
            <button
              onClick={() => setActiveNav('dashboards')}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {projects.slice(0, 4).map((proj) => (
              <div
                key={proj.id}
                onClick={() => {
                  openProject(proj.id);
                  setActiveNav('editor');
                }}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 cursor-pointer transition"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{proj.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {proj.pages.length} page(s) · {proj.pages.reduce((s, p) => s + p.widgets.length, 0)} widgets
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {proj.category}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Available Local Datasets</h2>
            <button
              onClick={() => setActiveNav('studio')}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              Open Data Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {datasets.map((ds) => (
              <div
                key={ds.id}
                onClick={() => setActiveNav('studio')}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 cursor-pointer transition"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{ds.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {ds.rowCount.toLocaleString()} rows · {ds.columns.length} columns · Quality {ds.qualityScore}%
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {ds.sourceFormat}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Creator Attribution Footer */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-cyan-400" />
          <span>
            Architected &amp; Designed by <strong className="text-slate-200">Venkatesh Ammireddy</strong> (Creative UX Director · AI-Native UX Architect · Design Director)
          </span>
        </div>
        <button
          onClick={() => setShowAboutModal(true)}
          className="text-cyan-400 hover:text-cyan-300 font-medium"
        >
          About &amp; Portfolio →
        </button>
      </div>
    </div>
  );
};
