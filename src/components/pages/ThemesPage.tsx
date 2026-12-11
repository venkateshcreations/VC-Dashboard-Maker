import React, { useMemo, useState } from 'react';
import {
  Palette,
  Check,
  Download,
  Upload,
  Plus,
  Sparkles,
  Sun,
  Moon,
  Trash2,
  Sliders,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { BUILT_IN_THEMES, getThemeById } from '@/services/themes';
import { DashboardTheme } from '@/types';

const FONT_OPTIONS = [
  { label: 'Segoe UI / Inter', value: 'Segoe UI, Inter, system-ui, sans-serif' },
  { label: 'Inter Sans', value: 'Inter, Segoe UI, sans-serif' },
  { label: 'Roboto', value: 'Roboto, Segoe UI, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, Segoe UI, serif' },
  { label: 'System Monospace', value: 'Consolas, ui-monospace, monospace' },
];

function downloadBlobFallback(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ThemesPage: React.FC = () => {
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const customThemes = useAppStore((s) => s.customThemes);
  const addCustomTheme = useAppStore((s) => s.addCustomTheme);
  const updateActiveProject = useAppStore((s) => s.updateActiveProject);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];
  const currentActiveTheme = activeProject
    ? getThemeById(activeProject.themeId, activeProject.customTheme)
    : BUILT_IN_THEMES[0];

  const [builderTheme, setBuilderTheme] = useState<DashboardTheme>(() => ({
    ...currentActiveTheme,
    id: `custom-${Date.now().toString(36)}`,
    name: `${currentActiveTheme.name} Custom`,
  }));
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const allThemes = useMemo(() => [...BUILT_IN_THEMES, ...customThemes], [customThemes]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3000);
  };

  const applyThemeToDashboard = (theme: DashboardTheme) => {
    if (!activeProject) return;
    const isBuiltIn = BUILT_IN_THEMES.some((b) => b.id === theme.id);
    updateActiveProject((proj) => ({
      ...proj,
      themeId: isBuiltIn ? theme.id : 'custom',
      customTheme: isBuiltIn ? undefined : theme,
    }));
    showToast(`Applied "${theme.name}" to ${activeProject.name}.`);
  };

  const handleLoadIntoBuilder = (theme: DashboardTheme) => {
    setBuilderTheme({
      ...theme,
      id: theme.id.startsWith('custom-') ? theme.id : `custom-${Date.now().toString(36)}`,
      name: theme.id.startsWith('custom-') ? theme.name : `${theme.name} Copy`,
      chartPalette: [...theme.chartPalette],
    });
    showToast(`Loaded "${theme.name}" into Custom Theme Builder.`);
  };

  const handleSaveCustomTheme = () => {
    const cleanName = builderTheme.name.trim() || 'My Custom Theme';
    const themeToSave: DashboardTheme = {
      ...builderTheme,
      id: builderTheme.id.startsWith('custom-') ? builderTheme.id : `custom-${Date.now().toString(36)}`,
      name: cleanName,
    };
    addCustomTheme(themeToSave);
    setBuilderTheme(themeToSave);
    showToast(`Saved "${cleanName}" to Custom Themes.`);
  };

  const handleSaveAndApply = () => {
    const cleanName = builderTheme.name.trim() || 'My Custom Theme';
    const themeToSave: DashboardTheme = {
      ...builderTheme,
      id: builderTheme.id.startsWith('custom-') ? builderTheme.id : `custom-${Date.now().toString(36)}`,
      name: cleanName,
    };
    addCustomTheme(themeToSave);
    setBuilderTheme(themeToSave);
    applyThemeToDashboard(themeToSave);
  };

  const handlePaletteColorChange = (index: number, color: string) => {
    setBuilderTheme((prev) => {
      const nextPalette = [...prev.chartPalette];
      nextPalette[index] = color;
      return { ...prev, chartPalette: nextPalette };
    });
  };

  const handleAddPaletteColor = () => {
    if (builderTheme.chartPalette.length >= 12) return;
    setBuilderTheme((prev) => ({
      ...prev,
      chartPalette: [...prev.chartPalette, '#38bdf8'],
    }));
  };

  const handleRemovePaletteColor = (idx: number) => {
    if (builderTheme.chartPalette.length <= 2) return;
    setBuilderTheme((prev) => ({
      ...prev,
      chartPalette: prev.chartPalette.filter((_, i) => i !== idx),
    }));
  };

  const handleExportThemeJson = async (theme: DashboardTheme) => {
    const json = JSON.stringify(theme, null, 2);
    const safeName = (theme.name || 'theme').toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    const filename = `${safeName}.theme.json`;

    if (window.electronAPI?.isElectron && window.electronAPI.openSaveDialog) {
      const filePath = await window.electronAPI.openSaveDialog({
        title: 'Export Theme JSON',
        defaultPath: filename,
        filters: [{ name: 'Theme JSON', extensions: ['json'] }],
      });
      if (filePath) {
        await window.electronAPI.writeFile(filePath, json);
        showToast(`Exported theme to ${filePath}`);
      }
      return;
    }

    downloadBlobFallback(filename, json);
    showToast(`Downloaded ${filename}`);
  };

  const handleImportThemeJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<DashboardTheme>;
        if (!parsed.canvasBg || !parsed.widgetBg || !parsed.textColor || !Array.isArray(parsed.chartPalette)) {
          showToast('Invalid theme JSON structure.');
          return;
        }
        const imported: DashboardTheme = {
          id: `custom-${Date.now().toString(36)}`,
          name: parsed.name || file.name.replace(/\.json$/i, ''),
          isDark: Boolean(parsed.isDark),
          canvasBg: parsed.canvasBg,
          widgetBg: parsed.widgetBg,
          widgetBorder: parsed.widgetBorder || '#334155',
          textColor: parsed.textColor,
          mutedColor: parsed.mutedColor || '#94a3b8',
          accentColor: parsed.accentColor || '#6366f1',
          fontFamily: parsed.fontFamily || FONT_OPTIONS[0].value,
          borderRadius: typeof parsed.borderRadius === 'number' ? parsed.borderRadius : 12,
          chartPalette: parsed.chartPalette.length > 0 ? parsed.chartPalette : ['#6366f1', '#22d3ee'],
        };
        addCustomTheme(imported);
        setBuilderTheme(imported);
        showToast(`Imported theme "${imported.name}".`);
      } catch {
        showToast('Failed to parse theme JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-medium shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-400" />
            <span>Themes &amp; Visual Appearance</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Apply any of the 8 built-in themes or design your own custom palette for{' '}
            <strong className="text-slate-200">{activeProject?.name || 'Dashboard'}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer transition">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Import Theme JSON</span>
            <input type="file" accept=".json" className="hidden" onChange={handleImportThemeJson} />
          </label>
          <button
            onClick={() => handleExportThemeJson(builderTheme)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Builder JSON</span>
          </button>
        </div>
      </div>

      {/* Section 1: Theme Gallery */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Theme Gallery ({allThemes.length})
          </h2>
          <span className="text-xs text-slate-400">
            Active Theme: <strong className="text-indigo-300">{currentActiveTheme.name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {allThemes.map((theme) => {
            const isActive =
              (activeProject?.themeId === theme.id) ||
              (activeProject?.themeId === 'custom' && activeProject.customTheme?.id === theme.id);

            return (
              <div
                key={theme.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-950/20 ring-1 ring-indigo-500/40'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                {/* Live Mini Preview */}
                <div
                  className="rounded-lg p-3 border transition-all"
                  style={{
                    backgroundColor: theme.canvasBg,
                    borderColor: theme.widgetBorder,
                    fontFamily: theme.fontFamily,
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="text-[11px] font-bold truncate"
                      style={{ color: theme.textColor }}
                    >
                      {theme.name}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: theme.widgetBg,
                        color: theme.mutedColor,
                        border: `1px solid ${theme.widgetBorder}`,
                      }}
                    >
                      {theme.isDark ? <Moon className="w-2.5 h-2.5" /> : <Sun className="w-2.5 h-2.5" />}
                      {theme.isDark ? 'Dark' : 'Light'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div
                      className="p-2 border"
                      style={{
                        backgroundColor: theme.widgetBg,
                        borderColor: theme.widgetBorder,
                        borderRadius: `${Math.min(12, theme.borderRadius)}px`,
                      }}
                    >
                      <div className="text-[9px]" style={{ color: theme.mutedColor }}>
                        Revenue
                      </div>
                      <div
                        className="text-xs font-bold mt-0.5"
                        style={{ color: theme.accentColor }}
                      >
                        $428.5K
                      </div>
                    </div>

                    <div
                      className="p-2 border flex items-end gap-1"
                      style={{
                        backgroundColor: theme.widgetBg,
                        borderColor: theme.widgetBorder,
                        borderRadius: `${Math.min(12, theme.borderRadius)}px`,
                      }}
                    >
                      {theme.chartPalette.slice(0, 5).map((c, idx) => (
                        <div
                          key={idx}
                          className="flex-1 rounded-t"
                          style={{
                            backgroundColor: c,
                            height: `${14 + ((idx * 7) % 18)}px`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Swatches */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Radius: {theme.borderRadius}px</span>
                    <span className="truncate max-w-[140px]">{theme.fontFamily.split(',')[0]}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {theme.chartPalette.slice(0, 8).map((color, idx) => (
                      <span
                        key={idx}
                        title={color}
                        className="h-3.5 flex-1 rounded-sm border border-black/20"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    onClick={() => applyThemeToDashboard(theme)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isActive
                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    <span>{isActive ? 'Active' : 'Apply to Dashboard'}</span>
                  </button>
                  <button
                    onClick={() => handleLoadIntoBuilder(theme)}
                    title="Customize in Builder"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleExportThemeJson(theme)}
                    title="Export Theme JSON"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Custom Theme Builder */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Custom Theme Builder</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fine-tune surface colors, typography, corner radius, and 8-color chart palette.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveCustomTheme}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
            >
              Save Theme
            </button>
            <button
              onClick={handleSaveAndApply}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save &amp; Apply to Dashboard</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Theme Name
                </label>
                <input
                  type="text"
                  value={builderTheme.name}
                  onChange={(e) => setBuilderTheme((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Appearance Mode
                </label>
                <button
                  type="button"
                  onClick={() => setBuilderTheme((p) => ({ ...p, isDark: !p.isDark }))}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 flex items-center justify-center gap-2 hover:border-indigo-500"
                >
                  {builderTheme.isDark ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Dark Mode</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>Light Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Color Pickers */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  { key: 'canvasBg', label: 'Canvas Background' },
                  { key: 'widgetBg', label: 'Widget Background' },
                  { key: 'widgetBorder', label: 'Widget Border' },
                  { key: 'textColor', label: 'Primary Text' },
                  { key: 'mutedColor', label: 'Muted Text' },
                  { key: 'accentColor', label: 'Accent Color' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <label className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider mb-1.5">
                    {label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={builderTheme[key]}
                      onChange={(e) => setBuilderTheme((p) => ({ ...p, [key]: e.target.value }))}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                    />
                    <input
                      type="text"
                      value={builderTheme[key]}
                      onChange={(e) => setBuilderTheme((p) => ({ ...p, [key]: e.target.value }))}
                      className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-slate-200"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Radius & Font */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Border Radius</span>
                  <span className="font-mono text-indigo-300">{builderTheme.borderRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={builderTheme.borderRadius}
                  onChange={(e) =>
                    setBuilderTheme((p) => ({ ...p, borderRadius: Number(e.target.value) }))
                  }
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                <label className="block text-[11px] text-slate-400 mb-1">Font Family</label>
                <select
                  value={builderTheme.fontFamily}
                  onChange={(e) => setBuilderTheme((p) => ({ ...p, fontFamily: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                  {!FONT_OPTIONS.some((f) => f.value === builderTheme.fontFamily) && (
                    <option value={builderTheme.fontFamily}>{builderTheme.fontFamily}</option>
                  )}
                </select>
              </div>
            </div>

            {/* Chart Palette Editor */}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Chart Series Palette ({builderTheme.chartPalette.length} colors)
                </span>
                <button
                  type="button"
                  onClick={handleAddPaletteColor}
                  disabled={builderTheme.chartPalette.length >= 12}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] text-slate-200"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Color</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {builderTheme.chartPalette.map((color, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded px-2 py-1"
                  >
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => handlePaletteColorChange(idx, e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => handlePaletteColorChange(idx, e.target.value)}
                      className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-slate-200 focus:outline-none"
                    />
                    {builderTheme.chartPalette.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePaletteColor(idx)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Theme Preview Canvas */}
          <div className="lg:col-span-5">
            <div
              className="rounded-xl p-5 border h-full flex flex-col justify-between gap-4 transition-all"
              style={{
                backgroundColor: builderTheme.canvasBg,
                borderColor: builderTheme.widgetBorder,
                fontFamily: builderTheme.fontFamily,
              }}
            >
              <div>
                <div className="text-sm font-bold" style={{ color: builderTheme.textColor }}>
                  {builderTheme.name || 'Custom Theme Preview'}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: builderTheme.mutedColor }}>
                  Live interactive preview of KPI cards, borders, and series colors
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-3.5 border"
                  style={{
                    backgroundColor: builderTheme.widgetBg,
                    borderColor: builderTheme.widgetBorder,
                    borderRadius: `${builderTheme.borderRadius}px`,
                  }}
                >
                  <div className="text-[11px]" style={{ color: builderTheme.mutedColor }}>
                    Net Revenue
                  </div>
                  <div
                    className="text-xl font-bold mt-1"
                    style={{ color: builderTheme.accentColor }}
                  >
                    $1.42M
                  </div>
                  <div className="text-[10px] mt-1" style={{ color: builderTheme.mutedColor }}>
                    +14.2% vs prior period
                  </div>
                </div>

                <div
                  className="p-3.5 border"
                  style={{
                    backgroundColor: builderTheme.widgetBg,
                    borderColor: builderTheme.widgetBorder,
                    borderRadius: `${builderTheme.borderRadius}px`,
                  }}
                >
                  <div className="text-[11px]" style={{ color: builderTheme.mutedColor }}>
                    Gross Margin
                  </div>
                  <div
                    className="text-xl font-bold mt-1"
                    style={{ color: builderTheme.textColor }}
                  >
                    64.8%
                  </div>
                  <div className="text-[10px] mt-1" style={{ color: builderTheme.accentColor }}>
                    Target: 62.0%
                  </div>
                </div>
              </div>

              <div
                className="p-4 border flex-1 flex flex-col justify-between"
                style={{
                  backgroundColor: builderTheme.widgetBg,
                  borderColor: builderTheme.widgetBorder,
                  borderRadius: `${builderTheme.borderRadius}px`,
                }}
              >
                <div className="text-xs font-semibold mb-3" style={{ color: builderTheme.textColor }}>
                  Quarterly Performance by Segment
                </div>
                <div className="flex items-end gap-2 h-28 pt-2">
                  {builderTheme.chartPalette.slice(0, 8).map((color, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        className="w-full transition-all"
                        style={{
                          backgroundColor: color,
                          height: `${35 + ((idx * 19) % 60)}%`,
                          borderRadius: `${Math.min(6, builderTheme.borderRadius)}px ${Math.min(6, builderTheme.borderRadius)}px 2px 2px`,
                        }}
                      />
                      <span className="text-[9px]" style={{ color: builderTheme.mutedColor }}>
                        S{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
