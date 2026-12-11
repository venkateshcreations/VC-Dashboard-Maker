import React from 'react';
import { Settings, HardDrive, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export const SettingsPage: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-400" />
          <span>Application Settings</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure autosave, performance thresholds, and default workspace behavior.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-white">Automatic Project Autosave</div>
            <div className="text-slate-400">Periodically save active dashboard state locally</div>
          </div>
          <input
            type="checkbox"
            checked={settings.autosaveEnabled}
            onChange={(e) => updateSettings({ autosaveEnabled: e.target.checked })}
            className="w-4 h-4"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
          <div>
            <label className="block text-slate-400 mb-1">Autosave Interval (seconds)</label>
            <input
              type="number"
              min={10}
              max={300}
              value={settings.autosaveIntervalSec}
              onChange={(e) => updateSettings({ autosaveIntervalSec: Number(e.target.value) || 30 })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Large Dataset Warning (rows)</label>
            <input
              type="number"
              min={10000}
              max={2000000}
              step={10000}
              value={settings.maxDatasetRowsWarning}
              onChange={(e) => updateSettings({ maxDatasetRowsWarning: Number(e.target.value) || 250000 })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Default Grid Size (px)</label>
            <input
              type="number"
              min={5}
              max={40}
              value={settings.defaultGridSize}
              onChange={(e) => updateSettings({ defaultGridSize: Number(e.target.value) || 10 })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Presentation Auto-Rotate (sec)</label>
            <input
              type="number"
              min={3}
              max={120}
              value={settings.presentationRotateSec}
              onChange={(e) => updateSettings({ presentationRotateSec: Number(e.target.value) || 12 })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 space-y-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-emerald-300">
          <ShieldCheck className="w-4 h-4" />
          <span>Offline &amp; Privacy Guarantee</span>
        </div>
        <p className="text-slate-300 leading-relaxed">
          VC-Dashboard Maker operates 100% offline. No telemetry, no external font/script CDNs,
          no cloud uploads, and no account sign-in are ever used.
        </p>
      </div>
    </div>
  );
};
