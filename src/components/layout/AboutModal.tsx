import React from 'react';
import { X, ShieldCheck, WifiOff, Cpu, ExternalLink, Award, Sparkles } from 'lucide-react';
import { LogoMark } from './LogoMark';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  const handleOpenPortfolio = () => {
    const url = 'https://venkateshcreations.github.io/portfolio/';
    if (window.electronAPI?.openExternalSafe) {
      window.electronAPI.openExternalSafe(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500" />
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          aria-label="Close About dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <LogoMark size={64} className="shrink-0 drop-shadow-lg" />
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">VC-Dashboard Maker</h2>
              <p className="text-xs text-cyan-400 font-medium uppercase tracking-wider mt-0.5">
                Version 1.0.0 · Offline Business Intelligence Studio
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                  <WifiOff className="w-3 h-3" /> 100% Offline
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                  <ShieldCheck className="w-3 h-3" /> Local-First Privacy
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30">
                  <Cpu className="w-3 h-3" /> SQLite WASM + ECharts
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              <Award className="w-4 h-4 text-cyan-400" />
              Creator &amp; Design Architect
            </div>
            <div className="text-base font-bold text-white">Venkatesh Ammireddh</div>
            <div className="text-xs text-slate-300">
              Creative UX Director · AI-Native UX Architect · Design Director
            </div>
            <div className="pt-1">
              <button
                onClick={handleOpenPortfolio}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-4 transition"
              >
                <span>https://venkateshcreations.github.io/portfolio/</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-400 leading-relaxed space-y-1.5">
            <p className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Zero Cloud · Zero Telemetry · Zero Subscriptions
            </p>
            <p>
              All data imports, SQL queries, transformations, geographic maps, and standalone HTML/PDF/PPTX exports
              execute 100% locally on your Windows workstation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
