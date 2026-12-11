import React, { useState } from 'react';
import {
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  Activity,
  Gauge,
  Table2,
  MapPin,
  Filter,
  Type,
  Image as ImageIcon,
  Square,
  Search,
  ChevronDown,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { WidgetType } from '@/types';

interface PaletteItem {
  type: WidgetType;
  label: string;
  defaultW: number;
  defaultH: number;
}

interface PaletteGroup {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  items: PaletteItem[];
}

export const PALETTE_GROUPS: PaletteGroup[] = [
  {
    id: 'basic-charts',
    label: 'Basic Charts',
    icon: BarChart3,
    items: [
      { type: 'bar', label: 'Bar Chart', defaultW: 460, defaultH: 300 },
      { type: 'horizontal-bar', label: 'Horizontal Bar', defaultW: 460, defaultH: 300 },
      { type: 'stacked-bar', label: 'Stacked Bar', defaultW: 460, defaultH: 300 },
      { type: 'grouped-bar', label: 'Grouped Bar', defaultW: 460, defaultH: 300 },
      { type: 'line', label: 'Line Chart', defaultW: 480, defaultH: 300 },
      { type: 'area', label: 'Area Chart', defaultW: 480, defaultH: 300 },
      { type: 'stacked-area', label: 'Stacked Area', defaultW: 480, defaultH: 300 },
      { type: 'pie', label: 'Pie Chart', defaultW: 380, defaultH: 300 },
      { type: 'donut', label: 'Donut Chart', defaultW: 380, defaultH: 300 },
      { type: 'scatter', label: 'Scatter Plot', defaultW: 460, defaultH: 300 },
      { type: 'bubble', label: 'Bubble Chart', defaultW: 460, defaultH: 300 },
      { type: 'radar', label: 'Radar Chart', defaultW: 380, defaultH: 300 },
      { type: 'funnel', label: 'Funnel Chart', defaultW: 400, defaultH: 300 },
      { type: 'gauge', label: 'Gauge Chart', defaultW: 300, defaultH: 250 },
      { type: 'waterfall', label: 'Waterfall Chart', defaultW: 460, defaultH: 300 },
      { type: 'treemap', label: 'Treemap', defaultW: 460, defaultH: 320 },
      { type: 'sunburst', label: 'Sunburst', defaultW: 400, defaultH: 320 },
    ],
  },
  {
    id: 'advanced-charts',
    label: 'Advanced Analytics',
    icon: Activity,
    items: [
      { type: 'heatmap', label: 'Heatmap', defaultW: 480, defaultH: 320 },
      { type: 'calendar-heatmap', label: 'Calendar Heatmap', defaultW: 540, defaultH: 260 },
      { type: 'boxplot', label: 'Box Plot', defaultW: 460, defaultH: 300 },
      { type: 'violin', label: 'Violin Plot', defaultW: 460, defaultH: 300 },
      { type: 'candlestick', label: 'Candlestick', defaultW: 480, defaultH: 300 },
      { type: 'histogram', label: 'Histogram', defaultW: 460, defaultH: 300 },
      { type: 'pareto', label: 'Pareto Chart', defaultW: 480, defaultH: 300 },
      { type: 'sankey', label: 'Sankey Diagram', defaultW: 520, defaultH: 320 },
      { type: 'chord', label: 'Chord Diagram', defaultW: 420, defaultH: 320 },
      { type: 'network', label: 'Network Graph', defaultW: 480, defaultH: 320 },
      { type: 'tree', label: 'Tree Diagram', defaultW: 500, defaultH: 320 },
      { type: 'parallel', label: 'Parallel Coordinates', defaultW: 520, defaultH: 300 },
      { type: 'correlation', label: 'Correlation Matrix', defaultW: 460, defaultH: 320 },
      { type: 'regression', label: 'Regression Analysis', defaultW: 480, defaultH: 300 },
      { type: 'trend', label: 'Trend Analysis', defaultW: 480, defaultH: 300 },
      { type: 'forecast', label: 'Forecasting', defaultW: 500, defaultH: 300 },
      { type: 'distribution', label: 'Distribution Curve', defaultW: 460, defaultH: 300 },
    ],
  },
  {
    id: 'kpis',
    label: 'Business & KPIs',
    icon: Gauge,
    items: [
      { type: 'kpi-card', label: 'KPI Card', defaultW: 260, defaultH: 130 },
      { type: 'metric-card', label: 'Metric Card', defaultW: 260, defaultH: 130 },
      { type: 'progress', label: 'Progress Indicator', defaultW: 280, defaultH: 130 },
      { type: 'target-actual', label: 'Target vs Actual', defaultW: 280, defaultH: 140 },
      { type: 'bullet', label: 'Bullet Chart', defaultW: 320, defaultH: 140 },
      { type: 'scorecard', label: 'Scorecard', defaultW: 300, defaultH: 150 },
      { type: 'variance', label: 'Variance Analysis', defaultW: 280, defaultH: 140 },
      { type: 'yoy', label: 'YoY Comparison', defaultW: 280, defaultH: 140 },
      { type: 'mom', label: 'MoM Comparison', defaultW: 280, defaultH: 140 },
      { type: 'period-compare', label: 'Period Comparison', defaultW: 300, defaultH: 140 },
    ],
  },
  {
    id: 'tables',
    label: 'Tables',
    icon: Table2,
    items: [
      { type: 'table-standard', label: 'Standard Table', defaultW: 560, defaultH: 300 },
      { type: 'table-pivot', label: 'Pivot Table', defaultW: 580, defaultH: 320 },
      { type: 'table-crosstab', label: 'Cross-Tabulation', defaultW: 560, defaultH: 300 },
      { type: 'table-grouped', label: 'Grouped Table', defaultW: 560, defaultH: 300 },
      { type: 'table-conditional', label: 'Conditional Format', defaultW: 560, defaultH: 300 },
      { type: 'table-summary', label: 'Summary Table', defaultW: 520, defaultH: 280 },
      { type: 'table-editable', label: 'Editable Table', defaultW: 580, defaultH: 320 },
    ],
  },
  {
    id: 'maps',
    label: 'Maps & Geo (Offline)',
    icon: MapPin,
    items: [
      { type: 'map-choropleth', label: 'Choropleth Map', defaultW: 600, defaultH: 380 },
      { type: 'map-bubble', label: 'Bubble Map', defaultW: 600, defaultH: 380 },
      { type: 'map-heat', label: 'Geo Heatmap', defaultW: 600, defaultH: 380 },
      { type: 'map-marker', label: 'Marker Map', defaultW: 600, defaultH: 380 },
      { type: 'map-cluster', label: 'Point Cluster Map', defaultW: 600, defaultH: 380 },
      { type: 'map-route', label: 'Route Map', defaultW: 600, defaultH: 380 },
    ],
  },
  {
    id: 'filters',
    label: 'Filters & Elements',
    icon: Filter,
    items: [
      { type: 'filter-dropdown', label: 'Dropdown Filter', defaultW: 240, defaultH: 90 },
      { type: 'filter-search', label: 'Search Filter', defaultW: 260, defaultH: 90 },
      { type: 'filter-multiselect', label: 'Multi-Select Filter', defaultW: 260, defaultH: 150 },
      { type: 'filter-date', label: 'Date Range Filter', defaultW: 280, defaultH: 110 },
      { type: 'text-block', label: 'Text / Heading', defaultW: 360, defaultH: 90 },
      { type: 'shape-block', label: 'Shape / Divider', defaultW: 300, defaultH: 70 },
      { type: 'image-block', label: 'Image / Logo', defaultW: 220, defaultH: 160 },
    ],
  },
];

interface WidgetPaletteProps {
  onAddWidget: (item: PaletteItem) => void;
}

export const WidgetPalette: React.FC<WidgetPaletteProps> = ({ onAddWidget }) => {
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'basic-charts': true,
    kpis: true,
    maps: true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="w-60 shrink-0 bg-slate-950 border-r border-slate-800/80 flex flex-col select-none">
      <div className="p-3 border-b border-slate-800/80 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Widget Library
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 60+ widgets..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {PALETTE_GROUPS.map((group) => {
          const Icon = group.icon;
          const filtered = q
            ? group.items.filter((it) => it.label.toLowerCase().includes(q) || it.type.includes(q))
            : group.items;
          if (filtered.length === 0) return null;
          const isOpen = q ? true : !!openGroups[group.id];

          return (
            <div key={group.id} className="rounded-lg border border-slate-800/60 bg-slate-900/40 overflow-hidden">
              <button
                onClick={() => toggleGroup(group.id)}
                className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-900 transition"
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{group.label}</span>
                </span>
                <span className="flex items-center gap-1 text-[10px] text-slate-500">
                  {filtered.length}
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </span>
              </button>

              {isOpen && (
                <div className="p-1.5 pt-0 grid grid-cols-1 gap-1">
                  {filtered.map((item) => (
                    <button
                      key={item.type}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/vc-widget', JSON.stringify(item));
                      }}
                      onClick={() => onAddWidget(item)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] text-slate-300 bg-slate-900/80 hover:bg-indigo-600/20 hover:text-white border border-transparent hover:border-indigo-500/40 transition text-left cursor-grab active:cursor-grabbing"
                      title="Drag onto canvas or click to add"
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="text-[10px] text-slate-500">+</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
