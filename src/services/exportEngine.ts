import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import Papa from 'papaparse';
import PptxGenJS from 'pptxgenjs';
import * as XLSX from 'xlsx';
import { DashboardProject, DashboardTheme, Dataset } from '@/types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForHtml(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

/**
 * Generates a complete, self-contained offline HTML5 dashboard file with
 * embedded CSS, embedded dataset JSON, interactive filter bar, and SVG charts.
 */
export function exportAsStandaloneHtml(
  project: DashboardProject,
  datasets: Dataset[],
  theme: DashboardTheme
): string {
  const bundle = {
    project,
    datasets: datasets.map((d) => ({
      id: d.id,
      name: d.name,
      columns: d.columns,
      rows: d.rows,
    })),
    theme,
  };

  const title = escapeHtml(project.headerTitle || project.name || 'VC-Dashboard');
  const subtitle = escapeHtml(project.headerSubtitle || project.description || '');
  const footer = escapeHtml(project.footerText || 'Exported offline from VC-Dashboard Maker');
  const watermark = project.watermarkText ? escapeHtml(project.watermarkText) : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    :root {
      --canvas-bg: ${theme.canvasBg};
      --widget-bg: ${theme.widgetBg};
      --widget-border: ${theme.widgetBorder};
      --text-color: ${theme.textColor};
      --muted-color: ${theme.mutedColor};
      --accent-color: ${theme.accentColor};
      --radius: ${theme.borderRadius}px;
      --font-family: ${theme.fontFamily};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--canvas-bg);
      color: var(--text-color);
      font-family: var(--font-family);
      min-height: 100vh;
      padding: 20px 24px 40px;
      line-height: 1.45;
    }
    .vc-shell { max-width: 1440px; margin: 0 auto; position: relative; }
    .vc-header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 16px; padding-bottom: 14px;
      border-bottom: 1px solid var(--widget-border);
    }
    .vc-title { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
    .vc-subtitle { font-size: 13px; color: var(--muted-color); margin-top: 2px; }
    .vc-pages { display: flex; gap: 8px; flex-wrap: wrap; }
    .vc-page-btn {
      background: var(--widget-bg); color: var(--text-color);
      border: 1px solid var(--widget-border); border-radius: 8px;
      padding: 6px 14px; font-size: 13px; cursor: pointer;
    }
    .vc-page-btn.active {
      background: var(--accent-color); color: #ffffff; border-color: var(--accent-color);
    }
    .vc-filter-bar {
      display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end;
      background: var(--widget-bg); border: 1px solid var(--widget-border);
      border-radius: var(--radius); padding: 12px 16px; margin-bottom: 18px;
    }
    .vc-filter-group { display: flex; flex-direction: column; gap: 4px; min-width: 160px; }
    .vc-filter-group label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted-color); }
    .vc-filter-group select, .vc-filter-group input {
      background: var(--canvas-bg); color: var(--text-color);
      border: 1px solid var(--widget-border); border-radius: 6px;
      padding: 6px 10px; font-size: 13px; outline: none;
    }
    .vc-reset-btn {
      background: transparent; color: var(--accent-color);
      border: 1px solid var(--accent-color); border-radius: 6px;
      padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .vc-grid {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: 16px;
    }
    .vc-card {
      background: var(--widget-bg); border: 1px solid var(--widget-border);
      border-radius: var(--radius); padding: 16px;
      display: flex; flex-direction: column; min-height: 130px;
      overflow: hidden; position: relative;
    }
    .vc-card-title { font-size: 14px; font-weight: 600; margin-bottom: 2px; }
    .vc-card-sub { font-size: 11px; color: var(--muted-color); margin-bottom: 10px; }
    .vc-card-body { flex: 1; display: flex; flex-direction: column; justify-content: center; min-height: 0; }
    .vc-kpi-val { font-size: 30px; font-weight: 700; color: var(--accent-color); letter-spacing: -0.02em; }
    .vc-kpi-meta { font-size: 12px; color: var(--muted-color); margin-top: 4px; }
    .vc-table-wrap { overflow: auto; max-height: 280px; width: 100%; }
    table.vc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    table.vc-table th, table.vc-table td {
      text-align: left; padding: 7px 10px; border-bottom: 1px solid var(--widget-border);
      white-space: nowrap;
    }
    table.vc-table th { color: var(--muted-color); font-weight: 600; position: sticky; top: 0; background: var(--widget-bg); }
    .vc-legend { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; font-size: 11px; color: var(--muted-color); }
    .vc-legend-item { display: inline-flex; align-items: center; gap: 5px; }
    .vc-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
    .vc-footer {
      margin-top: 24px; padding-top: 12px; border-top: 1px solid var(--widget-border);
      font-size: 12px; color: var(--muted-color); display: flex; justify-content: space-between;
    }
    .vc-watermark {
      position: fixed; bottom: 14px; right: 20px; opacity: 0.2;
      font-size: 13px; font-weight: 700; pointer-events: none;
    }
    @media (max-width: 900px) {
      .vc-card { grid-column: span 12 !important; }
    }
  </style>
</head>
<body>
  <div class="vc-shell">
    <header class="vc-header">
      <div>
        <div class="vc-title">${title}</div>
        ${subtitle ? `<div class="vc-subtitle">${subtitle}</div>` : ''}
      </div>
      <div id="vc-pages" class="vc-pages"></div>
    </header>

    <section id="vc-filter-bar" class="vc-filter-bar"></section>
    <main id="vc-grid" class="vc-grid"></main>

    <footer class="vc-footer">
      <span>${footer}</span>
      <span id="vc-row-stats"></span>
    </footer>
    ${watermark ? `<div class="vc-watermark">${watermark}</div>` : ''}
  </div>

  <script id="vc-bundle" type="application/json">${safeJsonForHtml(bundle)}</script>
  <script>
    (function() {
      const bundle = JSON.parse(document.getElementById('vc-bundle').textContent);
      const project = bundle.project;
      const datasets = bundle.datasets || [];
      const theme = bundle.theme;
      const palette = theme.chartPalette || ['#6366f1', '#22d3ee', '#10b981', '#f59e0b', '#ec4899'];

      let activePageId = project.activePageId || (project.pages[0] && project.pages[0].id);
      const activeFilters = {};
      let searchQuery = '';

      function getDataset(id) {
        if (id) {
          const found = datasets.find(d => d.id === id);
          if (found) return found;
        }
        return datasets[0] || { id: 'empty', name: 'Empty', columns: [], rows: [] };
      }

      function filterRows(rows) {
        return rows.filter(row => {
          for (const col in activeFilters) {
            const val = activeFilters[col];
            if (val && String(row[col]) !== val) return false;
          }
          if (searchQuery) {
            const q = searchQuery.toLowerCase();
            const match = Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q));
            if (!match) return false;
          }
          return true;
        });
      }

      function aggregateValues(vals, agg) {
        const nums = vals.map(Number).filter(n => !Number.isNaN(n));
        if (agg === 'count') return vals.length;
        if (nums.length === 0) return 0;
        if (agg === 'sum') return nums.reduce((a, b) => a + b, 0);
        if (agg === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
        if (agg === 'min') return Math.min(...nums);
        if (agg === 'max') return Math.max(...nums);
        if (agg === 'median') {
          const s = [...nums].sort((a, b) => a - b);
          const mid = Math.floor(s.length / 2);
          return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
        }
        return nums[0];
      }

      function formatNum(val, fmt) {
        if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
        const n = Number(val);
        if (fmt === 'currency') {
          return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: Math.abs(n) >= 100000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
        }
        if (fmt === 'percent') return n.toFixed(1) + '%';
        if (fmt === 'compact') {
          return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
        }
        if (fmt === 'decimal') return n.toFixed(2);
        return Math.abs(n) >= 1000 ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n) : String(Math.round(n * 100) / 100);
      }

      function groupData(rows, dim, measure, agg, sortBy, limit) {
        if (!dim) return [];
        const groups = new Map();
        for (const r of rows) {
          const key = String(r[dim] ?? 'Unknown');
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(r[measure]);
        }
        let entries = Array.from(groups.entries()).map(([label, vals]) => ({
          label,
          value: aggregateValues(vals, agg || 'sum')
        }));
        if (sortBy === 'asc') entries.sort((a, b) => a.label.localeCompare(b.label));
        else if (sortBy !== 'none') entries.sort((a, b) => b.value - a.value);
        if (limit && limit > 0) entries = entries.slice(0, limit);
        return entries;
      }

      function renderPages() {
        const container = document.getElementById('vc-pages');
        container.innerHTML = '';
        if (project.pages.length <= 1) return;
        project.pages.forEach(p => {
          const btn = document.createElement('button');
          btn.className = 'vc-page-btn' + (p.id === activePageId ? ' active' : '');
          btn.textContent = p.name;
          btn.onclick = () => { activePageId = p.id; renderAll(); };
          container.appendChild(btn);
        });
      }

      function renderFilterBar() {
        const bar = document.getElementById('vc-filter-bar');
        bar.innerHTML = '';
        const ds = getDataset();
        const dims = (ds.columns || []).filter(c => c.role === 'dimension').slice(0, 4);

        const searchGroup = document.createElement('div');
        searchGroup.className = 'vc-filter-group';
        searchGroup.innerHTML = '<label>Search</label>';
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = 'Filter rows...';
        input.value = searchQuery;
        input.oninput = (e) => { searchQuery = e.target.value; renderGrid(); };
        searchGroup.appendChild(input);
        bar.appendChild(searchGroup);

        dims.forEach(col => {
          const group = document.createElement('div');
          group.className = 'vc-filter-group';
          const lbl = document.createElement('label');
          lbl.textContent = col.originalName || col.name;
          const sel = document.createElement('select');
          const optAll = document.createElement('option');
          optAll.value = '';
          optAll.textContent = 'All';
          sel.appendChild(optAll);

          const uniqueVals = Array.from(new Set(ds.rows.map(r => String(r[col.name] ?? '')))).filter(Boolean).sort().slice(0, 60);
          uniqueVals.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v;
            opt.textContent = v;
            if (activeFilters[col.name] === v) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.onchange = (e) => {
            if (e.target.value) activeFilters[col.name] = e.target.value;
            else delete activeFilters[col.name];
            renderGrid();
          };
          group.appendChild(lbl);
          group.appendChild(sel);
          bar.appendChild(group);
        });

        const reset = document.createElement('button');
        reset.className = 'vc-reset-btn';
        reset.textContent = 'Reset Filters';
        reset.onclick = () => {
          for (const k in activeFilters) delete activeFilters[k];
          searchQuery = '';
          renderAll();
        };
        bar.appendChild(reset);
      }

      function renderBarSvg(entries, fmt, horizontal) {
        if (!entries.length) return '<div style="color:var(--muted-color);font-size:12px;">No data available</div>';
        const W = 520, H = 220;
        const maxVal = Math.max(...entries.map(e => Math.abs(e.value)), 1);
        if (horizontal) {
          const rowH = Math.min(28, Math.floor((H - 16) / entries.length));
          const bars = entries.map((e, i) => {
            const bw = Math.max(4, (Math.abs(e.value) / maxVal) * (W - 180));
            const y = 8 + i * rowH;
            const color = palette[i % palette.length];
            return '<text x="4" y="' + (y + rowH * 0.65) + '" fill="' + theme.mutedColor + '" font-size="11">' + e.label.slice(0, 16) + '</text>' +
                   '<rect x="120" y="' + (y + 3) + '" width="' + bw + '" height="' + Math.max(8, rowH - 8) + '" rx="4" fill="' + color + '"><title>' + e.label + ': ' + formatNum(e.value, fmt) + '</title></rect>' +
                   '<text x="' + (126 + bw) + '" y="' + (y + rowH * 0.65) + '" fill="' + theme.textColor + '" font-size="10">' + formatNum(e.value, fmt) + '</text>';
          }).join('');
          return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="220">' + bars + '</svg>';
        }
        const padL = 48, padB = 34, chartW = W - padL - 12, chartH = H - padB - 14;
        const slot = chartW / entries.length;
        const bw = Math.max(8, slot * 0.62);
        const bars = entries.map((e, i) => {
          const bh = Math.max(2, (Math.abs(e.value) / maxVal) * chartH);
          const x = padL + i * slot + (slot - bw) / 2;
          const y = 10 + chartH - bh;
          const color = palette[i % palette.length];
          return '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="4" fill="' + color + '"><title>' + e.label + ': ' + formatNum(e.value, fmt) + '</title></rect>' +
                 '<text x="' + (x + bw / 2) + '" y="' + (H - 10) + '" text-anchor="middle" fill="' + theme.mutedColor + '" font-size="10">' + e.label.slice(0, 9) + '</text>';
        }).join('');
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="220">' +
               '<line x1="' + padL + '" y1="10" x2="' + padL + '" y2="' + (10 + chartH) + '" stroke="' + theme.widgetBorder + '" />' +
               '<line x1="' + padL + '" y1="' + (10 + chartH) + '" x2="' + (W - 12) + '" y2="' + (10 + chartH) + '" stroke="' + theme.widgetBorder + '" />' +
               bars + '</svg>';
      }

      function renderLineSvg(entries, isArea) {
        if (!entries.length) return '<div style="color:var(--muted-color);font-size:12px;">No data available</div>';
        const W = 560, H = 220, padL = 44, padB = 30, chartW = W - padL - 16, chartH = H - padB - 14;
        const maxVal = Math.max(...entries.map(e => e.value), 1);
        const minVal = Math.min(...entries.map(e => e.value), 0);
        const span = Math.max(1, maxVal - minVal);
        const pts = entries.map((e, i) => {
          const x = padL + (entries.length === 1 ? chartW / 2 : (i / (entries.length - 1)) * chartW);
          const y = 10 + chartH - ((e.value - minVal) / span) * chartH;
          return { x, y, label: e.label, value: e.value };
        });
        const poly = pts.map(p => p.x + ',' + p.y).join(' ');
        const areaPath = 'M ' + pts[0].x + ',' + (10 + chartH) + ' L ' + pts.map(p => p.x + ',' + p.y).join(' L ') + ' L ' + pts[pts.length - 1].x + ',' + (10 + chartH) + ' Z';
        const color = palette[0];
        const dots = pts.map(p => '<circle cx="' + p.x + '" cy="' + p.y + '" r="3.5" fill="' + color + '"><title>' + p.label + ': ' + p.value + '</title></circle>').join('');
        const labels = pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 6)) === 0).map(p => '<text x="' + p.x + '" y="' + (H - 8) + '" text-anchor="middle" fill="' + theme.mutedColor + '" font-size="10">' + p.label.slice(0, 10) + '</text>').join('');
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="220">' +
               (isArea ? '<path d="' + areaPath + '" fill="' + color + '" fill-opacity="0.18" />' : '') +
               '<polyline fill="none" stroke="' + color + '" stroke-width="2.5" points="' + poly + '" />' +
               dots + labels + '</svg>';
      }

      function renderPieSvg(entries, isDonut, fmt) {
        if (!entries.length) return '<div style="color:var(--muted-color);font-size:12px;">No data available</div>';
        const total = entries.reduce((s, e) => s + Math.max(0, e.value), 0) || 1;
        let angle = -Math.PI / 2;
        const cx = 105, cy = 105, r = 88, inner = isDonut ? 50 : 0;
        const slices = entries.map((e, i) => {
          const val = Math.max(0, e.value);
          const sliceAngle = (val / total) * Math.PI * 2;
          const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
          const x2 = cx + r * Math.cos(angle + sliceAngle), y2 = cy + r * Math.sin(angle + sliceAngle);
          const large = sliceAngle > Math.PI ? 1 : 0;
          let d;
          if (inner > 0) {
            const ix1 = cx + inner * Math.cos(angle + sliceAngle), iy1 = cy + inner * Math.sin(angle + sliceAngle);
            const ix2 = cx + inner * Math.cos(angle), iy2 = cy + inner * Math.sin(angle);
            d = 'M ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2 +
                ' L ' + ix1 + ' ' + iy1 + ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + ix2 + ' ' + iy2 + ' Z';
          } else {
            d = 'M ' + cx + ' ' + cy + ' L ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2 + ' Z';
          }
          angle += sliceAngle;
          const color = palette[i % palette.length];
          return '<path d="' + d + '" fill="' + color + '"><title>' + e.label + ': ' + formatNum(val, fmt) + '</title></path>';
        }).join('');
        const legend = entries.slice(0, 6).map((e, i) => '<span class="vc-legend-item"><span class="vc-dot" style="background:' + palette[i % palette.length] + '"></span>' + e.label + '</span>').join('');
        return '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">' +
               '<svg viewBox="0 0 210 210" width="185" height="185">' + slices + '</svg>' +
               '<div class="vc-legend" style="flex-direction:column;">' + legend + '</div></div>';
      }

      function renderScatterSvg(rows, m1, m2) {
        const pts = rows.map(r => ({ x: Number(r[m1]), y: Number(r[m2]) })).filter(p => !Number.isNaN(p.x) && !Number.isNaN(p.y)).slice(0, 200);
        if (!pts.length) return '<div style="color:var(--muted-color);font-size:12px;">No numeric pairs</div>';
        const W = 500, H = 220, pad = 32;
        const minX = Math.min(...pts.map(p => p.x)), maxX = Math.max(...pts.map(p => p.x));
        const minY = Math.min(...pts.map(p => p.y)), maxY = Math.max(...pts.map(p => p.y));
        const spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
        const circles = pts.map(p => {
          const cx = pad + ((p.x - minX) / spanX) * (W - pad * 2);
          const cy = H - pad - ((p.y - minY) / spanY) * (H - pad * 2);
          return '<circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="' + palette[1 % palette.length] + '" fill-opacity="0.75"><title>' + m1 + ': ' + p.x + ', ' + m2 + ': ' + p.y + '</title></circle>';
        }).join('');
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="220">' +
               '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + (H - pad) + '" stroke="' + theme.widgetBorder + '" />' +
               '<line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (H - pad) + '" stroke="' + theme.widgetBorder + '" />' +
               circles + '</svg>';
      }

      function renderTableHtml(rows, w) {
        const cols = [];
        if (w.dimension) cols.push(w.dimension);
        if (w.secondaryDimension) cols.push(w.secondaryDimension);
        (w.measures || []).forEach(m => { if (!cols.includes(m)) cols.push(m); });
        const finalCols = cols.length ? cols : (rows[0] ? Object.keys(rows[0]).slice(0, 6) : []);
        const slice = rows.slice(0, w.limit || 40);
        const thead = '<thead><tr>' + finalCols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead>';
        const tbody = '<tbody>' + slice.map(r => '<tr>' + finalCols.map(c => '<td>' + (r[c] ?? '') + '</td>').join('') + '</tr>').join('') + '</tbody>';
        return '<div class="vc-table-wrap"><table class="vc-table">' + thead + tbody + '</table></div>';
      }

      function renderGrid() {
        const grid = document.getElementById('vc-grid');
        grid.innerHTML = '';
        const page = project.pages.find(p => p.id === activePageId) || project.pages[0];
        if (!page) return;

        let totalFiltered = 0;
        page.widgets.forEach(w => {
          const ds = getDataset(w.datasetId);
          const rows = filterRows(ds.rows || []);
          totalFiltered = Math.max(totalFiltered, rows.length);

          const span = Math.max(3, Math.min(12, Math.round((w.w / (project.canvasWidth || 1440)) * 12)));
          const card = document.createElement('div');
          card.className = 'vc-card';
          card.style.gridColumn = 'span ' + span;
          card.style.minHeight = Math.max(120, Math.round(w.h * 0.85)) + 'px';

          const m0 = (w.measures && w.measures[0]) || '';
          const m1 = (w.measures && w.measures[1]) || '';
          let bodyHtml = '';

          if (['kpi-card', 'metric-card', 'scorecard', 'yoy', 'mom', 'variance', 'target-actual', 'progress', 'gauge'].includes(w.type)) {
            const val = aggregateValues(rows.map(r => r[m0]), w.aggregation || 'sum');
            bodyHtml = '<div class="vc-kpi-val">' + formatNum(val, w.numberFormat) + '</div>' +
                       '<div class="vc-kpi-meta">' + (w.aggregation || 'sum').toUpperCase() + (m0 ? ' of ' + m0 : '') + ' • ' + rows.length + ' rows</div>';
          } else if (w.type.startsWith('table-')) {
            bodyHtml = renderTableHtml(rows, w);
          } else if (['line', 'area', 'stacked-area', 'trend', 'forecast'].includes(w.type)) {
            const entries = groupData(rows, w.dimension, m0, w.aggregation, w.sortBy || 'asc', w.limit || 24);
            bodyHtml = renderLineSvg(entries, w.type.includes('area'));
          } else if (['pie', 'donut', 'sunburst'].includes(w.type)) {
            const entries = groupData(rows, w.dimension, m0, w.aggregation, w.sortBy, w.limit || 8);
            bodyHtml = renderPieSvg(entries, w.type !== 'pie', w.numberFormat);
          } else if (['scatter', 'bubble'].includes(w.type) && m0 && m1) {
            bodyHtml = renderScatterSvg(rows, m0, m1);
          } else if (w.type === 'text-block') {
            bodyHtml = '<div style="font-size:14px;">' + (w.textContent || '') + '</div>';
          } else {
            const entries = groupData(rows, w.dimension || w.geoField, m0, w.aggregation, w.sortBy, w.limit || 12);
            bodyHtml = renderBarSvg(entries, w.numberFormat, w.type === 'horizontal-bar' || w.type === 'funnel');
          }

          card.innerHTML =
            '<div class="vc-card-title">' + (w.title || '') + '</div>' +
            (w.subtitle ? '<div class="vc-card-sub">' + w.subtitle + '</div>' : '') +
            '<div class="vc-card-body">' + bodyHtml + '</div>';
          grid.appendChild(card);
        });

        document.getElementById('vc-row-stats').textContent = 'Showing ' + totalFiltered + ' filtered records (100% offline)';
      }

      function renderAll() {
        renderPages();
        renderFilterBar();
        renderGrid();
      }

      renderAll();
    })();
  </script>
</body>
</html>`;
}

/**
 * Exports a dashboard project and its datasets in portable .vcdash JSON format.
 */
export function exportAsJson(project: DashboardProject, datasets: Dataset[]): string {
  return JSON.stringify(
    {
      format: 'vcdash',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      project,
      datasets,
    },
    null,
    2
  );
}

/**
 * Exports a dataset's rows to an RFC-4180 CSV string.
 */
export function exportDatasetAsCsv(dataset: Dataset): string {
  return Papa.unparse(dataset.rows);
}

/**
 * Exports a dataset's rows to an Excel (.xlsx) binary buffer.
 */
export function exportDatasetAsXlsx(dataset: Dataset): Uint8Array {
  const worksheet = XLSX.utils.json_to_sheet(dataset.rows);
  const workbook = XLSX.utils.book_new();
  const safeSheetName = (dataset.name || 'Sheet1').replace(/[\\/?*[\]]/g, '').slice(0, 31) || 'Sheet1';
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(buffer);
}

/**
 * Captures a DOM element as a PNG data URL.
 */
export async function exportDashboardAsPng(element: HTMLElement, scale = 2): Promise<string> {
  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    backgroundColor: null,
    logging: false,
  });
  return canvas.toDataURL('image/png');
}

/**
 * Captures a DOM element as a JPEG data URL.
 */
export async function exportDashboardAsJpeg(element: HTMLElement, scale = 2): Promise<string> {
  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Captures a DOM element and packages it into a multi-platform PDF binary buffer.
 */
export async function exportDashboardAsPdf(
  element: HTMLElement,
  landscape: boolean,
  pageSize: string
): Promise<Uint8Array> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });
  const imgData = canvas.toDataURL('image/png');

  const pdf = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: pageSize || 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
  const renderW = canvas.width * ratio;
  const renderH = canvas.height * ratio;
  const offsetX = (pageWidth - renderW) / 2;
  const offsetY = (pageHeight - renderH) / 2;

  pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH);
  const arrayBuffer = pdf.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}

/**
 * Captures a DOM element and packages it into a PowerPoint (.pptx) binary buffer.
 */
export async function exportDashboardAsPptx(
  project: DashboardProject,
  element: HTMLElement
): Promise<Uint8Array> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#090d16',
    logging: false,
  });
  const imgData = canvas.toDataURL('image/png');

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = project.name;
  pptx.subject = project.description || 'VC-Dashboard Maker Export';

  const slide = pptx.addSlide();
  slide.addText(project.headerTitle || project.name, {
    x: 0.4,
    y: 0.2,
    w: 9.2,
    h: 0.45,
    fontSize: 18,
    bold: true,
    color: '1E293B',
  });

  if (project.headerSubtitle || project.description) {
    slide.addText(project.headerSubtitle || project.description, {
      x: 0.4,
      y: 0.62,
      w: 9.2,
      h: 0.28,
      fontSize: 10,
      color: '64748B',
    });
  }

  const maxW = 9.2;
  const maxH = 4.45;
  const aspect = canvas.width / Math.max(1, canvas.height);
  let imgW = maxW;
  let imgH = imgW / aspect;
  if (imgH > maxH) {
    imgH = maxH;
    imgW = imgH * aspect;
  }

  slide.addImage({
    data: imgData,
    x: (10 - imgW) / 2,
    y: 0.98,
    w: imgW,
    h: imgH,
  });

  const output = (await pptx.write({ outputType: 'uint8array' })) as Uint8Array;
  return output;
}
