import {
  AggregationType,
  ColumnProfile,
  DashboardProject,
  Dataset,
  WidgetConfig,
  WidgetType,
} from '@/types';

export interface SmartSuggestion {
  id: string;
  title: string;
  reason: string;
  widget: WidgetConfig;
  accepted: boolean;
}

export interface SmartDashboardResult {
  domain: string;
  summary: string;
  project: DashboardProject;
  suggestions: SmartSuggestion[];
}

type DomainName =
  | 'Sales'
  | 'Financial'
  | 'HR'
  | 'Inventory'
  | 'Customer'
  | 'Marketing'
  | 'Operations'
  | 'General Analytics';

interface DomainRule {
  domain: DomainName;
  keywords: string[];
  themeId: string;
}

const DOMAIN_RULES: DomainRule[] = [
  {
    domain: 'Sales',
    keywords: ['revenue', 'sales', 'order', 'product', 'price', 'discount', 'profit', 'quota', 'deal', 'pipeline', 'channel'],
    themeId: 'modern-dark',
  },
  {
    domain: 'Financial',
    keywords: ['ebitda', 'opex', 'cogs', 'cashflow', 'cash_flow', 'budget', 'expense', 'ledger', 'balance', 'tax', 'margin', 'asset', 'liability'],
    themeId: 'executive',
  },
  {
    domain: 'HR',
    keywords: ['headcount', 'employee', 'salary', 'attrition', 'turnover', 'engagement', 'hire', 'department', 'tenure', 'absenteeism', 'role'],
    themeId: 'corporate-blue',
  },
  {
    domain: 'Inventory',
    keywords: ['stock', 'sku', 'warehouse', 'inventory', 'reorder', 'bin', 'shelf', 'backorder', 'quantity_on_hand', 'lead_time'],
    themeId: 'midnight',
  },
  {
    domain: 'Customer',
    keywords: ['customer', 'churn', 'nps', 'csat', 'retention', 'ltv', 'clv', 'segment', 'cohort', 'satisfaction', 'ticket'],
    themeId: 'modern-light',
  },
  {
    domain: 'Marketing',
    keywords: ['campaign', 'ctr', 'cpc', 'roas', 'impression', 'click', 'conversion', 'funnel', 'lead', 'cac', 'ad_spend', 'bounce'],
    themeId: 'material',
  },
  {
    domain: 'Operations',
    keywords: ['throughput', 'sla', 'downtime', 'uptime', 'oee', 'defect', 'cycle_time', 'incident', 'delivery', 'shipment', 'utilization'],
    themeId: 'modern-dark',
  },
];

function classifyDataset(dataset: Dataset): { domain: DomainName; themeId: string } {
  const haystack = [
    dataset.name.toLowerCase(),
    ...dataset.columns.map((c) => c.name.toLowerCase()),
  ].join(' ');

  let bestDomain: DomainName = 'General Analytics';
  let bestTheme = 'modern-dark';
  let bestScore = 0;

  for (const rule of DOMAIN_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (haystack.includes(kw)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = rule.domain;
      bestTheme = rule.themeId;
    }
  }

  return { domain: bestDomain, themeId: bestTheme };
}

function inferNumberFormat(colName: string): WidgetConfig['numberFormat'] {
  const lower = colName.toLowerCase();
  if (/revenue|profit|cost|price|budget|opex|cogs|ebitda|cash|salary|spend|sales|amount|income|value|ltv|cac/.test(lower)) {
    return 'currency';
  }
  if (/rate|ratio|pct|percent|margin|ctr|roas|attrition|churn|utilization/.test(lower)) {
    return 'percent';
  }
  return 'compact';
}

function inferAggregation(colName: string): AggregationType {
  const lower = colName.toLowerCase();
  if (/rate|ratio|pct|percent|score|avg|mean|price|salary|age|duration|time|margin|nps|csat/.test(lower)) {
    return 'avg';
  }
  return 'sum';
}

function findGeoFields(columns: ColumnProfile[]): {
  latField?: string;
  lonField?: string;
  geoField?: string;
} {
  let latField: string | undefined;
  let lonField: string | undefined;
  let geoField: string | undefined;

  for (const col of columns) {
    const lower = col.name.toLowerCase();
    if (!latField && (lower === 'lat' || lower === 'latitude' || lower.endsWith('_lat'))) {
      latField = col.name;
    } else if (
      !lonField &&
      (lower === 'lon' || lower === 'lng' || lower === 'longitude' || lower.endsWith('_lon') || lower.endsWith('_lng'))
    ) {
      lonField = col.name;
    } else if (
      !geoField &&
      (col.role === 'geo' || /country|region|city|state|province|territory|location/.test(lower))
    ) {
      geoField = col.name;
    }
  }

  return { latField, lonField, geoField };
}

function makeWidgetBase(
  id: string,
  type: WidgetType,
  title: string,
  x: number,
  y: number,
  w: number,
  h: number,
  zIndex: number,
  datasetId: string
): WidgetConfig {
  return {
    id,
    type,
    title,
    x,
    y,
    w,
    h,
    zIndex,
    datasetId,
    measures: [],
    aggregation: 'sum',
    showLegend: true,
    showLabels: false,
    showGrid: true,
    showTooltip: true,
    enableCrossFilter: true,
    shadow: 'sm',
    padding: 16,
  };
}

/**
 * Generates an offline rule-based smart dashboard and additional widget suggestions
 * from a profiled Dataset.
 */
export function generateSmartDashboard(dataset: Dataset): SmartDashboardResult {
  const now = new Date().toISOString();
  const { domain, themeId } = classifyDataset(dataset);

  const measures = dataset.columns.filter((c) => c.role === 'measure');
  const dimensions = dataset.columns.filter((c) => c.role === 'dimension');
  const dates = dataset.columns.filter((c) => c.role === 'date');
  const { latField, lonField, geoField } = findGeoFields(dataset.columns);

  const primaryMeasure = measures[0];
  const secondaryMeasure = measures[1];
  const primaryDim = dimensions[0];
  const secondaryDim = dimensions[1];
  const primaryDate = dates[0];

  const widgets: WidgetConfig[] = [];
  const suggestions: SmartSuggestion[] = [];
  let z = 1;

  // 1. KPI Cards across top row (up to 4)
  const kpiMeasures = measures.slice(0, 4);
  if (kpiMeasures.length > 0) {
    const gap = 16;
    const totalW = 1408;
    const kpiW = Math.floor((totalW - gap * (kpiMeasures.length - 1)) / kpiMeasures.length);
    kpiMeasures.forEach((m, idx) => {
      const agg = inferAggregation(m.name);
      const w = makeWidgetBase(
        `smart-kpi-${idx + 1}`,
        'kpi-card',
        `${agg === 'avg' ? 'Avg ' : 'Total '}${m.originalName || m.name}`,
        16 + idx * (kpiW + gap),
        16,
        kpiW,
        130,
        z++,
        dataset.id
      );
      w.measures = [m.name];
      w.aggregation = agg;
      w.numberFormat = inferNumberFormat(m.name);
      w.subtitle = `${dataset.rowCount.toLocaleString()} records`;
      widgets.push(w);
    });
  } else {
    // Fallback record count KPI
    const w = makeWidgetBase(
      'smart-kpi-count',
      'kpi-card',
      'Total Records',
      16,
      16,
      340,
      130,
      z++,
      dataset.id
    );
    w.measures = dataset.columns[0] ? [dataset.columns[0].name] : [];
    w.aggregation = 'count';
    w.numberFormat = 'compact';
    widgets.push(w);
  }

  let currentY = 164;

  // 2. Trend / Area chart if date column exists + primary measure
  if (primaryDate && primaryMeasure) {
    const trendWidget = makeWidgetBase(
      'smart-trend-1',
      'area',
      `${primaryMeasure.originalName || primaryMeasure.name} Over Time`,
      16,
      currentY,
      860,
      330,
      z++,
      dataset.id
    );
    trendWidget.dimension = primaryDate.name;
    trendWidget.measures = secondaryMeasure
      ? [primaryMeasure.name, secondaryMeasure.name]
      : [primaryMeasure.name];
    trendWidget.aggregation = inferAggregation(primaryMeasure.name);
    trendWidget.numberFormat = inferNumberFormat(primaryMeasure.name);
    trendWidget.sortBy = 'asc';
    widgets.push(trendWidget);

    if (primaryDim) {
      const donutWidget = makeWidgetBase(
        'smart-donut-1',
        'donut',
        `${primaryMeasure.originalName || primaryMeasure.name} by ${primaryDim.originalName || primaryDim.name}`,
        892,
        currentY,
        532,
        330,
        z++,
        dataset.id
      );
      donutWidget.dimension = primaryDim.name;
      donutWidget.measures = [primaryMeasure.name];
      donutWidget.aggregation = inferAggregation(primaryMeasure.name);
      donutWidget.numberFormat = inferNumberFormat(primaryMeasure.name);
      donutWidget.sortBy = 'desc';
      donutWidget.limit = 8;
      widgets.push(donutWidget);
    }
    currentY += 346;
  } else if (primaryDim && primaryMeasure) {
    // Bar + Donut side-by-side when no date column exists
    const barWidget = makeWidgetBase(
      'smart-bar-1',
      'bar',
      `${primaryMeasure.originalName || primaryMeasure.name} by ${primaryDim.originalName || primaryDim.name}`,
      16,
      currentY,
      860,
      330,
      z++,
      dataset.id
    );
    barWidget.dimension = primaryDim.name;
    barWidget.measures = secondaryMeasure
      ? [primaryMeasure.name, secondaryMeasure.name]
      : [primaryMeasure.name];
    barWidget.aggregation = inferAggregation(primaryMeasure.name);
    barWidget.numberFormat = inferNumberFormat(primaryMeasure.name);
    barWidget.sortBy = 'desc';
    barWidget.limit = 12;
    widgets.push(barWidget);

    const donutDim = secondaryDim || primaryDim;
    const donutWidget = makeWidgetBase(
      'smart-donut-1',
      'donut',
      `Share by ${donutDim.originalName || donutDim.name}`,
      892,
      currentY,
      532,
      330,
      z++,
      dataset.id
    );
    donutWidget.dimension = donutDim.name;
    donutWidget.measures = [primaryMeasure.name];
    donutWidget.aggregation = inferAggregation(primaryMeasure.name);
    donutWidget.numberFormat = inferNumberFormat(primaryMeasure.name);
    donutWidget.sortBy = 'desc';
    donutWidget.limit = 8;
    widgets.push(donutWidget);

    currentY += 346;
  }

  // 3. Secondary Dimension Breakdown + Scatter/Correlation or Map
  const hasGeoCoords = Boolean(latField && lonField);
  const hasGeo = hasGeoCoords || Boolean(geoField);

  if (hasGeo && primaryMeasure) {
    const mapWidget = makeWidgetBase(
      'smart-map-1',
      hasGeoCoords ? 'map-bubble' : 'map-choropleth',
      `Geographic Distribution (${primaryMeasure.originalName || primaryMeasure.name})`,
      16,
      currentY,
      700,
      340,
      z++,
      dataset.id
    );
    mapWidget.latField = latField;
    mapWidget.lonField = lonField;
    mapWidget.geoField = geoField;
    mapWidget.dimension = geoField || primaryDim?.name;
    mapWidget.measures = [primaryMeasure.name];
    mapWidget.aggregation = inferAggregation(primaryMeasure.name);
    mapWidget.numberFormat = inferNumberFormat(primaryMeasure.name);
    widgets.push(mapWidget);

    if (measures.length >= 2) {
      const scatterWidget = makeWidgetBase(
        'smart-scatter-1',
        'scatter',
        `${primaryMeasure.originalName || primaryMeasure.name} vs ${secondaryMeasure.originalName || secondaryMeasure.name}`,
        732,
        currentY,
        692,
        340,
        z++,
        dataset.id
      );
      scatterWidget.dimension = primaryDim?.name;
      scatterWidget.measures = [primaryMeasure.name, secondaryMeasure.name];
      scatterWidget.aggregation = 'none';
      widgets.push(scatterWidget);
    } else if (secondaryDim) {
      const hBarWidget = makeWidgetBase(
        'smart-hbar-1',
        'horizontal-bar',
        `Top ${secondaryDim.originalName || secondaryDim.name}`,
        732,
        currentY,
        692,
        340,
        z++,
        dataset.id
      );
      hBarWidget.dimension = secondaryDim.name;
      hBarWidget.measures = [primaryMeasure.name];
      hBarWidget.aggregation = inferAggregation(primaryMeasure.name);
      hBarWidget.sortBy = 'desc';
      hBarWidget.limit = 10;
      widgets.push(hBarWidget);
    }
    currentY += 356;
  } else if (measures.length >= 2) {
    const scatterWidget = makeWidgetBase(
      'smart-scatter-1',
      'scatter',
      `${primaryMeasure.originalName || primaryMeasure.name} vs ${secondaryMeasure.originalName || secondaryMeasure.name}`,
      16,
      currentY,
      700,
      330,
      z++,
      dataset.id
    );
    scatterWidget.dimension = primaryDim?.name;
    scatterWidget.measures = [primaryMeasure.name, secondaryMeasure.name];
    scatterWidget.aggregation = 'none';
    widgets.push(scatterWidget);

    if (secondaryDim || primaryDim) {
      const dim = secondaryDim || primaryDim;
      const hBarWidget = makeWidgetBase(
        'smart-hbar-1',
        'horizontal-bar',
        `${primaryMeasure.originalName || primaryMeasure.name} by ${dim.originalName || dim.name}`,
        732,
        currentY,
        692,
        330,
        z++,
        dataset.id
      );
      hBarWidget.dimension = dim.name;
      hBarWidget.measures = [primaryMeasure.name];
      hBarWidget.aggregation = inferAggregation(primaryMeasure.name);
      hBarWidget.sortBy = 'desc';
      hBarWidget.limit = 10;
      widgets.push(hBarWidget);
    }
    currentY += 346;
  }

  // 4. Summary Table at bottom
  const tableWidget = makeWidgetBase(
    'smart-table-1',
    'table-standard',
    `${dataset.name} — Detailed Breakdown`,
    16,
    currentY,
    1408,
    320,
    z++,
    dataset.id
  );
  tableWidget.dimension = primaryDim?.name;
  tableWidget.secondaryDimension = secondaryDim?.name;
  tableWidget.measures = measures.slice(0, 5).map((m) => m.name);
  tableWidget.aggregation = 'none';
  tableWidget.limit = 50;
  widgets.push(tableWidget);
  currentY += 340;

  // 5. Additional Smart Suggestions (not yet placed on canvas, ready to accept)
  if (primaryDim && primaryMeasure) {
    const pareto = makeWidgetBase(
      'suggest-pareto',
      'pareto',
      `Pareto 80/20: ${primaryMeasure.originalName || primaryMeasure.name}`,
      16,
      currentY,
      700,
      320,
      z++,
      dataset.id
    );
    pareto.dimension = primaryDim.name;
    pareto.measures = [primaryMeasure.name];
    pareto.aggregation = inferAggregation(primaryMeasure.name);
    pareto.sortBy = 'desc';
    suggestions.push({
      id: 'sugg-pareto',
      title: 'Pareto 80/20 Analysis',
      reason: `Identify which ${primaryDim.originalName || primaryDim.name} values drive 80% of ${primaryMeasure.originalName || primaryMeasure.name}.`,
      widget: pareto,
      accepted: false,
    });
  }

  if (measures.length >= 3) {
    const corr = makeWidgetBase(
      'suggest-correlation',
      'correlation',
      'Multi-Metric Correlation Matrix',
      732,
      currentY,
      692,
      320,
      z++,
      dataset.id
    );
    corr.measures = measures.slice(0, 5).map((m) => m.name);
    corr.aggregation = 'none';
    suggestions.push({
      id: 'sugg-corr',
      title: 'Correlation Matrix',
      reason: `Detected ${measures.length} numeric measures; visualize pairwise relationships.`,
      widget: corr,
      accepted: false,
    });
  }

  if (primaryDim) {
    const filter = makeWidgetBase(
      'suggest-filter',
      'filter-dropdown',
      `Filter: ${primaryDim.originalName || primaryDim.name}`,
      16,
      currentY,
      340,
      90,
      z++,
      dataset.id
    );
    filter.dimension = primaryDim.name;
    suggestions.push({
      id: 'sugg-filter',
      title: `Interactive ${primaryDim.originalName || primaryDim.name} Slicer`,
      reason: `Add a cross-filtering dropdown slicer for ${primaryDim.uniqueCount} unique values.`,
      widget: filter,
      accepted: false,
    });
  }

  if (primaryDate && primaryMeasure) {
    const forecast = makeWidgetBase(
      'suggest-forecast',
      'forecast',
      `${primaryMeasure.originalName || primaryMeasure.name} Forecast`,
      16,
      currentY,
      700,
      320,
      z++,
      dataset.id
    );
    forecast.dimension = primaryDate.name;
    forecast.measures = [primaryMeasure.name];
    forecast.aggregation = inferAggregation(primaryMeasure.name);
    suggestions.push({
      id: 'sugg-forecast',
      title: 'Time-Series Forecast',
      reason: `Date column "${primaryDate.originalName || primaryDate.name}" supports offline linear trend projection.`,
      widget: forecast,
      accepted: false,
    });
  }

  const project: DashboardProject = {
    id: `proj-smart-${Date.now()}`,
    name: `${dataset.name} — ${domain} Insights`,
    description: `Auto-generated ${domain} dashboard from ${dataset.rowCount.toLocaleString()} rows and ${dataset.columns.length} columns.`,
    category: domain,
    tags: [domain.toLowerCase(), 'smart-generated', 'offline'],
    createdAt: now,
    updatedAt: now,
    layoutMode: 'freeform',
    gridSize: 16,
    snapToGrid: true,
    canvasWidth: 1440,
    canvasHeight: Math.max(960, currentY),
    widgetSpacing: 16,
    headerTitle: `${dataset.name}`,
    headerSubtitle: `${domain} Intelligence • ${dataset.rowCount.toLocaleString()} rows • Quality Score ${dataset.qualityScore}%`,
    footerText: 'Generated offline by VC-Dashboard Maker Smart Engine',
    themeId,
    pages: [
      {
        id: 'page-overview',
        name: 'Overview',
        widgets,
      },
    ],
    activePageId: 'page-overview',
    parameters: {},
    embeddedDatasetIds: [dataset.id],
  };

  const summary = `Classified as ${domain} (${measures.length} measures, ${dimensions.length} dimensions, ${dates.length} date fields${hasGeo ? ', geo-enabled' : ''}). Generated ${widgets.length} widgets and ${suggestions.length} optional recommendations.`;

  return {
    domain,
    summary,
    project,
    suggestions,
  };
}
