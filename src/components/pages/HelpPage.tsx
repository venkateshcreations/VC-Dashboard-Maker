import React from 'react';
import { HelpCircle, Award, ExternalLink, BookOpen, Keyboard, ShieldCheck } from 'lucide-react';
import { LogoMark } from '@/components/layout/LogoMark';

export const HelpPage: React.FC = () => {
  const handleOpenPortfolio = () => {
    const url = 'https://venkateshcreations.github.io/portfolio/';
    if (window.electronAPI?.openExternalSafe) {
      window.electronAPI.openExternalSafe(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-cyan-400" />
          <span>Help, Documentation &amp; About</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Offline User Manual, Keyboard Shortcuts, and Creator Information.
        </p>
      </div>

      {/* About Section with Requested Creator Details */}
      <div className="rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-indigo-950/50 via-slate-900 to-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-4">
          <LogoMark size={56} />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Award className="w-4 h-4" /> About VC-Dashboard Maker
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">Venkatesh Ammireddh</h2>
            <p className="text-xs text-slate-300">
              Creative UX Director · AI-Native UX Architect · Design Director
            </p>
            <button
              onClick={handleOpenPortfolio}
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-4"
            >
              <span>https://venkateshcreations.github.io/portfolio/</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Start Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
          <div className="font-semibold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>Quick Start Workflow</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
            <li>Go to <strong>Data Import</strong> to load CSV, Excel, JSON, SQLite, Parquet, or GeoJSON files.</li>
            <li>Clean, join, pivot, or add calculated formulas in <strong>Data Studio</strong>.</li>
            <li>Use <strong>Templates → Smart Generator</strong> for instant AI-free dashboard creation, or build manually in <strong>Create Dashboard</strong>.</li>
            <li>Click any chart segment to cross-filter linked widgets across the page.</li>
            <li>Open <strong>Export Center</strong> to publish standalone offline HTML, PDF, PNG, or PPTX.</li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
          <div className="font-semibold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-cyan-400" />
            <span>Keyboard &amp; Canvas Shortcuts</span>
          </div>
          <ul className="space-y-1.5 text-slate-300">
            <li><strong>Ctrl/Shift + Click</strong>: Multi-select widgets for alignment or grouping.</li>
            <li><strong>Double-Click Page Tab</strong>: Rename dashboard page inline.</li>
            <li><strong>Drag SE Corner</strong>: Resize widget with snap-to-grid precision.</li>
            <li><strong>Esc / Arrow Keys</strong>: Exit or navigate pages in Presentation Mode.</li>
            <li><strong>Ctrl + Enter</strong>: Execute SQL query in SQL Studio.</li>
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-white">100% Self-Contained Offline Architecture</div>
          <p className="mt-1 text-slate-400">
            All vector map boundaries, Apache ECharts rendering, SQLite WASM query execution, and HTML export bundles
            are packaged locally inside VC-Dashboard Maker. Your data never leaves your machine.
          </p>
        </div>
      </div>
    </div>
  );
};
