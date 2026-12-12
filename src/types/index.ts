export type NavSection =
  | 'home'
  | 'dashboards'
  | 'editor'
  | 'import'
  | 'studio'
  | 'charts'
  | 'templates'
  | 'sql'
  | 'themes'
  | 'export'
  | 'settings'
  | 'help';

export type ColumnDataType = 'string' | 'number' | 'integer' | 'boolean' | 'date' | 'geo';

export interface ColumnProfile {
  name: string;
  originalName: string;
  type: ColumnDataType;
  role: 'dimension' | 'measure' | 'date' | 'geo';
  missingCount: number;
  uniqueCount: number;
  sampleValues: unknown[];
  min?: number;
  max?: number;
  mean?: number;
}

export interface Dataset {
  id: string;
  name: string;
  sourceFormat: string;
  fileName?: string;
  filePath?: string;
  importedAt: string;
  rowCount: number;
  duplicateCount: number;
  qualityScore: number;
  columns: ColumnProfile[];
  rows: Record<string, unknown>[];
  geoJson?: unknown;
}

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'none';

export type WidgetCategory = 'charts' | 'advanced' | 'kpi' | 'tables' | 'maps' | 'filters' | 'elements';

export type WidgetType =
  // Basic Charts
  | 'bar'
  | 'horizontal-bar'
  | 'stacked-bar'
  | 'grouped-bar'
  | 'line'
  | 'area'
  | 'stacked-area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'bubble'
  | 'radar'
  | 'funnel'
  | 'gauge'
  | 'waterfall'
  | 'treemap'
  | 'sunburst'
  // Advanced Analytics
  | 'heatmap'
  | 'calendar-heatmap'
  | 'boxplot'
  | 'violin'
  | 'candlestick'
  | 'histogram'
  | 'pareto'
  | 'sankey'
  | 'chord'
  | 'network'
  | 'tree'
  | 'parallel'
  | 'correlation'
  | 'regression'
  | 'trend'
  | 'forecast'
  | 'distribution'
  // Business & KPI
  | 'kpi-card'
  | 'metric-card'
  | 'progress'
  | 'target-actual'
  | 'bullet'
  | 'scorecard'
  | 'variance'
  | 'yoy'
  | 'mom'
  | 'period-compare'
  // Tables
  | 'table-standard'
  | 'table-pivot'
  | 'table-crosstab'
  | 'table-grouped'
  | 'table-conditional'
  | 'table-summary'
  | 'table-editable'
  // Maps
  | 'map-choropleth'
  | 'map-bubble'
  | 'map-heat'
  | 'map-marker'
  | 'map-cluster'
  | 'map-route'
  // Filters & Elements
  | 'filter-dropdown'
  | 'filter-search'
  | 'filter-date'
  | 'filter-multiselect'
  | 'text-block'
  | 'shape-block'
  | 'image-block';

export interface WidgetFilter {
  column: string;
  operator: 'eq' | 'neq' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'between';
  value: unknown;
  valueEnd?: unknown;
}

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  locked?: boolean;
  groupId?: string;
  // Data bindings
  datasetId?: string;
  dimension?: string;
  secondaryDimension?: string;
  measures: string[];
  aggregation: AggregationType;
  latField?: string;
  lonField?: string;
  geoField?: string;
  targetValue?: number;
  sortBy?: 'asc' | 'desc' | 'none';
  limit?: number;
  // Styling
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  shadow?: 'none' | 'sm' | 'md' | 'lg';
  padding?: number;
  titleColor?: string;
  fontFamily?: string;
  fontSize?: number;
  palette?: string[];
  showLegend?: boolean;
  showLabels?: boolean;
  showGrid?: boolean;
  showTooltip?: boolean;
  numberFormat?: 'auto' | 'currency' | 'percent' | 'compact' | 'decimal';
  // Interactions
  enableCrossFilter?: boolean;
  drillDownDimension?: string;
  drillThroughPageId?: string;
  filters?: WidgetFilter[];
  // Element-specific
  textContent?: string;
  imageDataUrl?: string;
  shapeKind?: 'rect' | 'pill' | 'divider' | 'badge';
  shapeColor?: string;
}

export type CanvasLayoutMode = 'freeform' | 'grid' | 'responsive' | 'fixed' | 'auto' | 'multi-column';

export interface DashboardPage {
  id: string;
  name: string;
  widgets: WidgetConfig[];
  width?: number;
  height?: number;
  backgroundColor?: string;
  backgroundGradient?: string;
}

export interface DashboardTheme {
  id: string;
  name: string;
  isDark: boolean;
  canvasBg: string;
  widgetBg: string;
  widgetBorder: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  fontFamily: string;
  borderRadius: number;
  chartPalette: string[];
}

export interface DashboardProject {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  layoutMode: CanvasLayoutMode;
  gridSize: number;
  snapToGrid: boolean;
  canvasWidth: number;
  canvasHeight: number;
  widgetSpacing: number;
  headerTitle?: string;
  headerSubtitle?: string;
  footerText?: string;
  watermarkText?: string;
  logoDataUrl?: string;
  themeId: string;
  customTheme?: DashboardTheme;
  pages: DashboardPage[];
  activePageId: string;
  parameters: Record<string, string | number>;
  embeddedDatasetIds: string[];
}

export interface GlobalFilterState {
  column: string;
  values: unknown[];
  sourceWidgetId?: string;
}

export interface SavedSqlQuery {
  id: string;
  name: string;
  sql: string;
  createdAt: string;
}

export interface AppSettings {
  maxDatasetRowsWarning: number;
  autosaveEnabled: boolean;
  autosaveIntervalSec: number;
  defaultThemeId: string;
  defaultGridSize: number;
  presentationRotateSec: number;
}
