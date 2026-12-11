import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Presentation,
  FolderArchive,
  FileJson,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
  Database,
  Layers,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getThemeById } from '@/services/themes';
import {
  exportAsJson,
  exportAsStandaloneHtml,
  exportDashboardAsJpeg,
  exportDashboardAsPdf,
  exportDashboardAsPng,
  exportDashboardAsPptx,
  exportDatasetAsCsv,
  exportDatasetAsXlsx,
} from '@/services/exportEngine';
import { DashboardProject, DashboardTheme, Dataset, WidgetConfig } from '@/types';

type ExportFormatId =
  | 'html'
  | 'pdf'
  | 'png'
  | 'jpeg'
  | 'svg'
  | 'pptx'
  | 'xlsx'
  | 'csv'
  | 'json'
  | 'vcdash';

interface FormatOption {
  id: ExportFormatId;
  label: string;
  ext: string;
  badge: string;
  description: string;
  kind: 'dashboard' | 'dataset' | 'project';
  icon: React.FC<{ className?: string }>;
}

const FORMAT_OPTIONS: FormatOption[] = [
  {
    id: 'html',
    label: 'Standalone Offline HTML',
    ext: 'html',
    badge: 'Interactive',
    description: 'Self-contained HTML5 dashboard with embedded data, filters & SVG charts.',
    kind: 'dashboard',
    icon: FileCode2,
  },
  {
    id: 'pdf',
    label: 'PDF Document',
    ext: 'pdf',
    badge: 'Print Ready',
    description: 'Vector/raster PDF report with configurable page size & orientation.',
    kind: 'dashboard',
    icon: FileText,
  },
  {
    id: 'png',
    label: 'PNG Image',
    ext: 'png',
    badge: '2x Retina',
    description: 'High-resolution lossless PNG snapshot of the active dashboard.',
    kind: 'dashboard',
    icon: ImageIcon,
  },
  {
    id: 'jpeg',
    label: 'JPEG Image',
    ext: 'jpg',
    badge: 'Compressed',
    description: 'Lightweight JPEG image ideal for email and quick sharing.',
    kind: 'dashboard',
    icon: ImageIcon,
  },
  {
    id: 'svg',
    label: 'SVG Vector',
    ext: 'svg',
    badge: 'Scalable',
    description: 'Crisp, resolution-independent vector graphic of the dashboard layout.',
    kind: 'dashboard',
    icon: Sparkles,
  },
  {
    id: 'pptx',
    label: 'PowerPoint (PPTX)',
    ext: 'pptx',
    badge: '16:9 Slide',
    description: 'Widescreen presentation slide with dashboard title and visual capture.',
    kind: 'dashboard',
    icon: Presentation,
  },
  {
    id: 'xlsx',
    label: 'Excel Workbook (XLSX)',
    ext: 'xlsx',
    badge: 'Spreadsheet',
    description: 'Export the selected dataset rows into a native Excel .xlsx sheet.',
    kind: 'dataset',
    icon: FileSpreadsheet,
  },
  {
    id: 'csv',
    label: 'CSV Data',
    ext: 'csv',
    badge: 'RFC-4180',
    description: 'Universal comma-separated values file for any spreadsheet or tool.',
    kind: 'dataset',
    icon: FileSpreadsheet,
  },
  {
    id: 'json',
    label: 'JSON Data',
    ext: 'json',
    badge: 'Structured',
    description: 'Raw dataset records formatted as clean, indented JSON.',
    kind: 'dataset',
    icon: FileJson,
  },
  {
    id: 'vcdash',
    label: '.vcdash Project File',
    ext: 'vcdash',
    badge: 'Portable',
    description: 'Complete portable project bundle including pages, widgets, and datasets.',
    kind: 'project',
    icon: FolderArchive,
  },
];

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function triggerBrowserDownload(filename: string, data: string | Uint8Array, mimeType: string) {
  const blobPart: BlobPart = typeof data === 'string' ? data : new Uint8Array(data).buffer;
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function computeWidgetScalar(widget: WidgetConfig, dataset?: Dataset): string {
  if (!dataset || dataset.rows.length === 0) return '—';
  const measure = widget.measures[0];
  if (!measure) return `${dataset.rowCount.toLocaleString()}`;
  const nums = dataset.rows
    .map((r) => Number(r[measure]))
    .filter((n) => !Number.isNaN(n));

  if (widget.aggregation === 'count') return dataset.rows.length.toLocaleString();
  if (nums.length === 0) return '—';

  let val = 0;
  if (widget.aggregation === 'avg') {
    val = nums.reduce((a, b) => a + b, 0) / nums.length;
  } else if (widget.aggregation === 'min') {
    val = Math.min(...nums);
  } else if (widget.aggregation === 'max') {
    val = Math.max(...nums);
  } else {
    val = nums.reduce((a, b) => a + b, 0);
  }

  if (widget.numberFormat === 'currency') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: Math.abs(val) >= 100000 ? 'compact' : 'standard',
      maximumFractionDigits: 1,
    }).format(val);
  }
  if (widget.numberFormat === 'percent') return `${val.toFixed(1)}%`;
  if (widget.numberFormat === 'decimal') return val.toFixed(2);
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(
    val
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildDashboardSvg(
  project: DashboardProject,
  datasets: Dataset[],
  theme: DashboardTheme
): string {
  const page = project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const widgets = page?.widgets || [];
  const W = 1200;
  const cols = 12;
  const pad = 28;
  const gap = 16;
  const cellW = (W - pad * 2 - gap * (cols - 1)) / cols;

  let curY = 96;
  let colOffset = 0;
  let rowMaxH = 0;
  const cardSvgs: string[] = [];

  widgets.slice(0, 12).forEach((w, idx) => {
    const span = Math.max(3, Math.min(12, Math.round((w.w / (project.canvasWidth || 1440)) * 12)));
    if (colOffset + span > 12) {
      curY += rowMaxH + gap;
      colOffset = 0;
      rowMaxH = 0;
    }
    const x = pad + colOffset * (cellW + gap);
    const cardW = span * cellW + (span - 1) * gap;
    const cardH = w.type.includes('kpi') || w.type === 'gauge' || w.type === 'target-actual' ? 120 : 210;
    rowMaxH = Math.max(rowMaxH, cardH);
    colOffset += span;

    const ds = datasets.find((d) => d.id === w.datasetId) || datasets[0];
    const scalar = computeWidgetScalar(w, ds);
    const accent = theme.chartPalette[idx % theme.chartPalette.length] || theme.accentColor;

    let innerSvg = '';
    if (cardH <= 130) {
      innerSvg = `<text x="${x + 18}" y="${curY + 78}" fill="${accent}" font-size="28" font-weight="700" font-family="Segoe UI, sans-serif">${escapeXml(scalar)}</text>
        <text x="${x + 18}" y="${curY + 102}" fill="${theme.mutedColor}" font-size="11" font-family="Segoe UI, sans-serif">${escapeXml((w.aggregation || 'sum').toUpperCase())} · ${escapeXml(w.measures[0] || 'Records')}</text>`;
    } else {
      const bars = [0.55, 0.85, 0.65, 0.95, 0.45, 0.75]
        .map((ratio, bi) => {
          const bw = Math.max(14, (cardW - 60) / 8);
          const bh = Math.round(ratio * 110);
          const bx = x + 22 + bi * (bw + 10);
          const by = curY + 175 - bh;
          const bColor = theme.chartPalette[bi % theme.chartPalette.length] || accent;
          return `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="${bColor}" />`;
        })
        .join('');
      innerSvg = bars;
    }

    cardSvgs.push(`
      <g>
        <rect x="${x}" y="${curY}" width="${cardW}" height="${cardH}" rx="${theme.borderRadius}" fill="${theme.widgetBg}" stroke="${theme.widgetBorder}" stroke-width="1.2" />
        <text x="${x + 18}" y="${curY + 28}" fill="${theme.textColor}" font-size="13" font-weight="600" font-family="Segoe UI, sans-serif">${escapeXml(w.title)}</text>
        ${innerSvg}
      </g>
    `);
  });

  const totalH = Math.max(680, curY + rowMaxH + 48);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${totalH}" width="${W}" height="${totalH}">
  <rect width="${W}" height="${totalH}" fill="${theme.canvasBg}" />
  <text x="${pad}" y="42" fill="${theme.textColor}" font-size="22" font-weight="700" font-family="Segoe UI, sans-serif">${escapeXml(project.headerTitle || project.name)}</text>
  <text x="${pad}" y="64" fill="${theme.mutedColor}" font-size="12" font-family="Segoe UI, sans-serif">${escapeXml(project.headerSubtitle || project.description || '')}</text>
  <line x1="${pad}" y1="78" x2="${W - pad}" y2="78" stroke="${theme.widgetBorder}" stroke-width="1" />
  ${cardSvgs.join('\n')}
  <text x="${pad}" y="${totalH - 18}" fill="${theme.mutedColor}" font-size="11" font-family="Segoe UI, sans-serif">${escapeXml(project.footerText || 'Exported offline from VC-Dashboard Maker')}</text>
</svg>`;
}

export const ExportCenterPage: React.FC = () => {
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const datasets = useAppStore((s) => s.datasets);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];
  const activeTheme = activeProject
    ? getThemeById(activeProject.themeId, activeProject.customTheme)
    : getThemeById('modern-dark');

  const [selectedFormat, setSelectedFormat] = useState<ExportFormatId>('html');
  const [pdfPageSize, setPdfPageSize] = useState<'a4' | 'letter' | 'a3'>('a4');
  const [pdfLandscape, setPdfLandscape] = useState(true);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(datasets[0]?.id || '');
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const previewRef = useRef<HTMLDivElement>(null);

  const selectedFormatMeta =
    FORMAT_OPTIONS.find((f) => f.id === selectedFormat) || FORMAT_OPTIONS[0];

  const selectedDataset = useMemo(
    () => datasets.find((d) => d.id === selectedDatasetId) || datasets[0],
    [datasets, selectedDatasetId]
  );

  const activePage = useMemo(() => {
    if (!activeProject) return undefined;
    return (
      activeProject.pages.find((p) => p.id === activeProject.activePageId) ||
      activeProject.pages[0]
    );
  }, [activeProject]);

  const projectDatasets = useMemo(() => {
    if (!activeProject) return datasets;
    const ids = new Set<string>(activeProject.embeddedDatasetIds || []);
    activeProject.pages.forEach((pg) =>
      pg.widgets.forEach((w) => {
        if (w.datasetId) ids.add(w.datasetId);
      })
    );
    const matched = datasets.filter((d) => ids.has(d.id));
    return matched.length > 0 ? matched : datasets;
  }, [activeProject, datasets]);

  const saveExportOutput = async (
    defaultFilename: string,
    filterName: string,
    ext: string,
    data: string | Uint8Array,
    mimeType: string
  ) => {
    if (window.electronAPI?.isElectron && window.electronAPI.openSaveDialog) {
      const filePath = await window.electronAPI.openSaveDialog({
        title: `Export as ${filterName}`,
        defaultPath: defaultFilename,
        filters: [{ name: filterName, extensions: [ext] }],
      });
      if (!filePath) {
        return null;
      }
      const ok = await window.electronAPI.writeFile(filePath, data);
      if (!ok) throw new Error('Electron writeFile failed.');
      return filePath;
    }

    triggerBrowserDownload(defaultFilename, data, mimeType);
    return defaultFilename;
  };

  const handleExport = async () => {
    if (!activeProject) return;
    setIsExporting(true);
    setStatusMessage(null);

    const safeSlug = (activeProject.name || 'dashboard')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');

    try {
      let savedTarget: string | null = null;

      switch (selectedFormat) {
        case 'html': {
          const html = exportAsStandaloneHtml(activeProject, projectDatasets, activeTheme);
          savedTarget = await saveExportOutput(
            `${safeSlug}.html`,
            'Standalone Offline HTML',
            'html',
            html,
            'text/html;charset=utf-8'
          );
          break;
        }
        case 'pdf': {
          if (!previewRef.current) throw new Error('Preview element not ready.');
          const pdfBytes = await exportDashboardAsPdf(
            previewRef.current,
            pdfLandscape,
            pdfPageSize
          );
          savedTarget = await saveExportOutput(
            `${safeSlug}.pdf`,
            'PDF Document',
            'pdf',
            pdfBytes,
            'application/pdf'
          );
          break;
        }
        case 'png': {
          if (!previewRef.current) throw new Error('Preview element not ready.');
          const dataUrl = await exportDashboardAsPng(previewRef.current, 2);
          const bytes = dataUrlToUint8Array(dataUrl);
          savedTarget = await saveExportOutput(
            `${safeSlug}.png`,
            'PNG Image',
            'png',
            bytes,
            'image/png'
          );
          break;
        }
        case 'jpeg': {
          if (!previewRef.current) throw new Error('Preview element not ready.');
          const dataUrl = await exportDashboardAsJpeg(previewRef.current, 2);
          const bytes = dataUrlToUint8Array(dataUrl);
          savedTarget = await saveExportOutput(
            `${safeSlug}.jpg`,
            'JPEG Image',
            'jpg',
            bytes,
            'image/jpeg'
          );
          break;
        }
        case 'svg': {
          const svg = buildDashboardSvg(activeProject, projectDatasets, activeTheme);
          savedTarget = await saveExportOutput(
            `${safeSlug}.svg`,
            'SVG Vector',
            'svg',
            svg,
            'image/svg+xml;charset=utf-8'
          );
          break;
        }
        case 'pptx': {
          if (!previewRef.current) throw new Error('Preview element not ready.');
          const pptxBytes = await exportDashboardAsPptx(activeProject, previewRef.current);
          savedTarget = await saveExportOutput(
            `${safeSlug}.pptx`,
            'PowerPoint Presentation',
            'pptx',
            pptxBytes,
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          );
          break;
        }
        case 'xlsx': {
          if (!selectedDataset) throw new Error('No dataset selected.');
          const xlsxBytes = exportDatasetAsXlsx(selectedDataset);
          const dsSlug = (selectedDataset.name || 'dataset')
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-');
          savedTarget = await saveExportOutput(
            `${dsSlug}.xlsx`,
            'Excel Workbook',
            'xlsx',
            xlsxBytes,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );
          break;
        }
        case 'csv': {
          if (!selectedDataset) throw new Error('No dataset selected.');
          const csv = exportDatasetAsCsv(selectedDataset);
          const dsSlug = (selectedDataset.name || 'dataset')
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-');
          savedTarget = await saveExportOutput(
            `${dsSlug}.csv`,
            'CSV File',
            'csv',
            csv,
            'text/csv;charset=utf-8'
          );
          break;
        }
        case 'json': {
          if (!selectedDataset) throw new Error('No dataset selected.');
          const json = JSON.stringify(selectedDataset.rows, null, 2);
          const dsSlug = (selectedDataset.name || 'dataset')
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-');
          savedTarget = await saveExportOutput(
            `${dsSlug}.json`,
            'JSON Data',
            'json',
            json,
            'application/json;charset=utf-8'
          );
          break;
        }
        case 'vcdash': {
          const bundle = exportAsJson(activeProject, projectDatasets);
          savedTarget = await saveExportOutput(
            `${safeSlug}.vcdash`,
            'VC-Dashboard Project',
            'vcdash',
            bundle,
            'application/json;charset=utf-8'
          );
          break;
        }
      }

      if (savedTarget) {
        setStatusMessage({
          type: 'success',
          text: `Exported ${selectedFormatMeta.label} to ${savedTarget}`,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-400" />
            <span>Export Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Export{' '}
            <strong className="text-slate-200">{activeProject?.name || 'Dashboard'}</strong>{' '}
            offline to HTML, PDF, Images, PowerPoint, Excel, CSV, JSON, or portable .vcdash.
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={isExporting || !activeProject}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white transition shadow-lg shadow-indigo-950/50"
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>
            {isExporting ? 'Exporting...' : `Export as ${selectedFormatMeta.label}`}
          </span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2.5 ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
              : 'border-rose-500/40 bg-rose-950/30 text-rose-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{statusMessage.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Format Selector & Options */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Select Export Format
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FORMAT_OPTIONS.map((fmt) => {
                const Icon = fmt.icon;
                const active = selectedFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    onClick={() => setSelectedFormat(fmt.id)}
                    className={`text-left rounded-xl border p-3 transition flex flex-col gap-1.5 ${
                      active
                        ? 'border-indigo-500 bg-indigo-950/30 ring-1 ring-indigo-500/40'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-indigo-400' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-semibold text-white truncate">
                          {fmt.label}
                        </span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-slate-300 uppercase shrink-0">
                        .{fmt.ext}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{fmt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contextual Options */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Export Configuration
            </h2>

            {selectedFormat === 'pdf' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Page Size</label>
                  <select
                    value={pdfPageSize}
                    onChange={(e) => setPdfPageSize(e.target.value as 'a4' | 'letter' | 'a3')}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
                  >
                    <option value="a4">A4 (210 × 297 mm)</option>
                    <option value="letter">US Letter (8.5 × 11 in)</option>
                    <option value="a3">A3 (297 × 420 mm)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Orientation</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPdfLandscape(true)}
                      className={`py-1.5 rounded-lg text-xs font-medium border ${
                        pdfLandscape
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      Landscape
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfLandscape(false)}
                      className={`py-1.5 rounded-lg text-xs font-medium border ${
                        !pdfLandscape
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      Portrait
                    </button>
                  </div>
                </div>
              </div>
            )}

            {selectedFormatMeta.kind === 'dataset' && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Target Dataset to Export
                </label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5">
                  <Database className="w-4 h-4 text-cyan-400 shrink-0" />
                  <select
                    value={selectedDataset?.id || ''}
                    onChange={(e) => setSelectedDatasetId(e.target.value)}
                    className="w-full bg-transparent text-xs text-slate-100 focus:outline-none"
                  >
                    {datasets.map((ds) => (
                      <option key={ds.id} value={ds.id} className="bg-slate-900">
                        {ds.name} ({ds.rowCount.toLocaleString()} rows × {ds.columns.length} cols)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {selectedFormatMeta.kind !== 'dataset' && selectedFormat !== 'pdf' && (
              <div className="text-xs text-slate-400 space-y-1">
                <div className="flex items-center gap-2 text-slate-200">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>
                    Active Page: <strong>{activePage?.name || 'Overview'}</strong> (
                    {activePage?.widgets.length || 0} widgets)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {selectedFormat === 'html' &&
                    'Includes all pages, embedded datasets, interactive filter dropdowns, and offline SVG charts.'}
                  {selectedFormat === 'vcdash' &&
                    'Includes full project layout, custom theme, parameters, and all linked datasets.'}
                  {(selectedFormat === 'png' ||
                    selectedFormat === 'jpeg' ||
                    selectedFormat === 'pptx' ||
                    selectedFormat === 'svg') &&
                    'Captures the live themed preview card on the right.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Export Preview Card (hex-only inline styles for html2canvas safety) */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Export Preview Card
            </h2>
            <span className="text-[11px] text-slate-500">
              Theme: {activeTheme.name} · {window.electronAPI?.isElectron ? 'Electron Native Save' : 'Browser Download'}
            </span>
          </div>

          <div
            ref={previewRef}
            style={{
              backgroundColor: activeTheme.canvasBg,
              color: activeTheme.textColor,
              borderColor: activeTheme.widgetBorder,
              fontFamily: activeTheme.fontFamily,
              borderRadius: '14px',
              borderWidth: '1px',
              borderStyle: 'solid',
              padding: '20px',
            }}
          >
            {/* Preview Header */}
            <div
              style={{
                borderBottom: `1px solid ${activeTheme.widgetBorder}`,
                paddingBottom: '12px',
                marginBottom: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: activeTheme.textColor }}>
                  {activeProject?.headerTitle || activeProject?.name || 'Dashboard'}
                </div>
                <div style={{ fontSize: '11px', color: activeTheme.mutedColor, marginTop: '2px' }}>
                  {activeProject?.headerSubtitle || activeProject?.description}
                </div>
              </div>
              <div
                style={{
                  fontSize: '10px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: activeTheme.widgetBg,
                  border: `1px solid ${activeTheme.widgetBorder}`,
                  color: activeTheme.accentColor,
                  fontWeight: 600,
                }}
              >
                {activePage?.name || 'Overview'}
              </div>
            </div>

            {/* Preview Widget Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                gap: '12px',
              }}
            >
              {(activePage?.widgets || []).slice(0, 8).map((w, idx) => {
                const span = Math.max(
                  3,
                  Math.min(12, Math.round((w.w / (activeProject?.canvasWidth || 1440)) * 12))
                );
                const ds = datasets.find((d) => d.id === w.datasetId) || datasets[0];
                const scalar = computeWidgetScalar(w, ds);
                const isKpi = [
                  'kpi-card',
                  'metric-card',
                  'target-actual',
                  'gauge',
                  'progress',
                  'scorecard',
                  'yoy',
                  'mom',
                  'variance',
                ].includes(w.type);
                const seriesColor =
                  activeTheme.chartPalette[idx % activeTheme.chartPalette.length] ||
                  activeTheme.accentColor;

                return (
                  <div
                    key={w.id}
                    style={{
                      gridColumn: `span ${span} / span ${span}`,
                      backgroundColor: activeTheme.widgetBg,
                      borderColor: activeTheme.widgetBorder,
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderRadius: `${activeTheme.borderRadius}px`,
                      padding: '12px',
                      minHeight: isKpi ? '92px' : '150px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: activeTheme.textColor,
                          marginBottom: '4px',
                        }}
                      >
                        {w.title}
                      </div>
                      <div style={{ fontSize: '10px', color: activeTheme.mutedColor }}>
                        {w.type} {w.dimension ? `· ${w.dimension}` : ''}
                      </div>
                    </div>

                    {isKpi ? (
                      <div style={{ marginTop: '8px' }}>
                        <div
                          style={{
                            fontSize: '22px',
                            fontWeight: 700,
                            color: seriesColor,
                            letterSpacing: '-0.02em',
                          }}
                        >
                          {scalar}
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: '6px',
                          height: '76px',
                          marginTop: '10px',
                          paddingTop: '8px',
                        }}
                      >
                        {[0.45, 0.78, 0.62, 0.92, 0.54, 0.84].map((ratio, bi) => (
                          <div
                            key={bi}
                            style={{
                              flex: 1,
                              height: `${Math.round(ratio * 100)}%`,
                              backgroundColor:
                                activeTheme.chartPalette[bi % activeTheme.chartPalette.length] ||
                                seriesColor,
                              borderRadius: '3px 3px 1px 1px',
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {(activePage?.widgets.length || 0) === 0 && (
                <div
                  style={{
                    gridColumn: 'span 12 / span 12',
                    padding: '32px',
                    textAlign: 'center',
                    color: activeTheme.mutedColor,
                    fontSize: '12px',
                    border: `1px dashed ${activeTheme.widgetBorder}`,
                    borderRadius: `${activeTheme.borderRadius}px`,
                  }}
                >
                  No widgets on the active page yet. Add widgets in the Dashboard Editor or pick a
                  template.
                </div>
              )}
            </div>

            {/* Preview Footer */}
            <div
              style={{
                borderTop: `1px solid ${activeTheme.widgetBorder}`,
                marginTop: '16px',
                paddingTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: activeTheme.mutedColor,
              }}
            >
              <span>{activeProject?.footerText || 'VC-Dashboard Maker · 100% Offline'}</span>
              <span>
                {projectDatasets.length} dataset(s) ·{' '}
                {projectDatasets.reduce((a, d) => a + d.rowCount, 0).toLocaleString()} total rows
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
