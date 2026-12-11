import { AggregationType, DashboardProject, WidgetConfig, WidgetType } from '@/types';

export interface DashboardTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  project: Omit<DashboardProject, 'id' | 'createdAt' | 'updatedAt'>;
}

interface WidgetSpec {
  id: string;
  type: WidgetType;
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  datasetId?: string;
  dimension?: string;
  secondaryDimension?: string;
  measures: string[];
  aggregation?: AggregationType;
  numberFormat?: WidgetConfig['numberFormat'];
  targetValue?: number;
  latField?: string;
  lonField?: string;
  geoField?: string;
  sortBy?: 'asc' | 'desc' | 'none';
  limit?: number;
}

function w(spec: WidgetSpec): WidgetConfig {
  return {
    id: spec.id,
    type: spec.type,
    title: spec.title,
    subtitle: spec.subtitle,
    x: spec.x,
    y: spec.y,
    w: spec.w,
    h: spec.h,
    zIndex: spec.zIndex,
    datasetId: spec.datasetId,
    dimension: spec.dimension,
    secondaryDimension: spec.secondaryDimension,
    measures: spec.measures,
    aggregation: spec.aggregation ?? 'sum',
    numberFormat: spec.numberFormat ?? 'compact',
    targetValue: spec.targetValue,
    latField: spec.latField,
    lonField: spec.lonField,
    geoField: spec.geoField,
    sortBy: spec.sortBy ?? 'desc',
    limit: spec.limit,
    showLegend: true,
    showLabels: false,
    showGrid: true,
    showTooltip: true,
    enableCrossFilter: true,
    shadow: 'sm',
    padding: 16,
  };
}

function makeProject(
  name: string,
  description: string,
  category: string,
  tags: string[],
  themeId: string,
  widgets: WidgetConfig[],
  embeddedDatasetIds: string[] = []
): Omit<DashboardProject, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name,
    description,
    category,
    tags,
    layoutMode: 'freeform',
    gridSize: 16,
    snapToGrid: true,
    canvasWidth: 1440,
    canvasHeight: 1120,
    widgetSpacing: 16,
    headerTitle: name,
    headerSubtitle: description,
    footerText: 'VC-Dashboard Maker • Offline BI Studio',
    themeId,
    pages: [
      {
        id: 'page-1',
        name: 'Overview',
        widgets,
      },
    ],
    activePageId: 'page-1',
    parameters: {},
    embeddedDatasetIds,
  };
}

export const BUILT_IN_TEMPLATES: DashboardTemplate[] = [
  {
    id: 'tpl-executive',
    name: 'Executive Overview',
    category: 'Executive',
    description: 'C-suite command center tracking revenue, profit, target attainment, regional trends, and strategic KPIs.',
    project: makeProject(
      'Executive Command Center',
      'High-level strategic KPIs, revenue trajectory, and global performance',
      'Executive',
      ['executive', 'c-suite', 'kpi', 'strategy'],
      'executive',
      [
        w({ id: 'ex-1', type: 'kpi-card', title: 'Total Revenue', x: 16, y: 16, w: 340, h: 130, zIndex: 1, datasetId: 'sample-sales', measures: ['Revenue'], aggregation: 'sum', numberFormat: 'currency' }),
        w({ id: 'ex-2', type: 'kpi-card', title: 'Net Profit', x: 372, y: 16, w: 340, h: 130, zIndex: 2, datasetId: 'sample-sales', measures: ['Profit'], aggregation: 'sum', numberFormat: 'currency' }),
        w({ id: 'ex-3', type: 'target-actual', title: 'Target Attainment', x: 728, y: 16, w: 340, h: 130, zIndex: 3, datasetId: 'sample-sales', measures: ['Revenue', 'Target'], aggregation: 'sum', numberFormat: 'currency' }),
        w({ id: 'ex-4', type: 'kpi-card', title: 'Units Sold', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, datasetId: 'sample-sales', measures: ['Quantity'], aggregation: 'sum', numberFormat: 'compact' }),
        w({ id: 'ex-5', type: 'area', title: 'Revenue & Profit Trajectory', x: 16, y: 164, w: 860, h: 330, zIndex: 5, datasetId: 'sample-sales', dimension: 'Date', measures: ['Revenue', 'Profit'], sortBy: 'asc', numberFormat: 'currency' }),
        w({ id: 'ex-6', type: 'donut', title: 'Revenue by Region', x: 892, y: 164, w: 532, h: 330, zIndex: 6, datasetId: 'sample-sales', dimension: 'Region', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'ex-7', type: 'map-bubble', title: 'Global Revenue Footprint', x: 16, y: 510, w: 700, h: 340, zIndex: 7, datasetId: 'sample-sales', dimension: 'City', latField: 'Lat', lonField: 'Lon', geoField: 'Country', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'ex-8', type: 'table-summary', title: 'Regional Executive Summary', x: 732, y: 510, w: 692, h: 340, zIndex: 8, datasetId: 'sample-sales', dimension: 'Region', measures: ['Revenue', 'Cost', 'Profit', 'Target'], numberFormat: 'currency' }),
      ],
      ['sample-sales']
    ),
  },
  {
    id: 'tpl-sales',
    name: 'Sales Performance',
    category: 'Sales',
    description: 'Pipeline velocity, product category mix, channel breakdown, and geo-sales distribution.',
    project: makeProject(
      'Sales Performance Studio',
      'Revenue, order volume, channel performance, and geographic sales insights',
      'Sales',
      ['sales', 'revenue', 'geo', 'pipeline'],
      'modern-dark',
      [
        w({ id: 'sl-1', type: 'kpi-card', title: 'Gross Sales', x: 16, y: 16, w: 340, h: 130, zIndex: 1, datasetId: 'sample-sales', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'sl-2', type: 'kpi-card', title: 'Total Profit', x: 372, y: 16, w: 340, h: 130, zIndex: 2, datasetId: 'sample-sales', measures: ['Profit'], numberFormat: 'currency' }),
        w({ id: 'sl-3', type: 'kpi-card', title: 'Avg Deal Size', x: 728, y: 16, w: 340, h: 130, zIndex: 3, datasetId: 'sample-sales', measures: ['Revenue'], aggregation: 'avg', numberFormat: 'currency' }),
        w({ id: 'sl-4', type: 'kpi-card', title: 'Total Quantity', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, datasetId: 'sample-sales', measures: ['Quantity'], numberFormat: 'compact' }),
        w({ id: 'sl-5', type: 'grouped-bar', title: 'Revenue vs Target by Product', x: 16, y: 164, w: 700, h: 330, zIndex: 5, datasetId: 'sample-sales', dimension: 'Product', measures: ['Revenue', 'Target'], numberFormat: 'currency' }),
        w({ id: 'sl-6', type: 'funnel', title: 'Channel Sales Contribution', x: 732, y: 164, w: 692, h: 330, zIndex: 6, datasetId: 'sample-sales', dimension: 'Channel', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'sl-7', type: 'map-bubble', title: 'Sales by City Coordinates', x: 16, y: 510, w: 700, h: 340, zIndex: 7, datasetId: 'sample-sales', dimension: 'City', latField: 'Lat', lonField: 'Lon', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'sl-8', type: 'table-standard', title: 'Order Ledger', x: 732, y: 510, w: 692, h: 340, zIndex: 8, datasetId: 'sample-sales', dimension: 'OrderID', measures: ['Revenue', 'Profit', 'Quantity'], aggregation: 'none', limit: 25 }),
      ],
      ['sample-sales']
    ),
  },
  {
    id: 'tpl-financial',
    name: 'Financial P&L & Cash Flow',
    category: 'Financial',
    description: 'Corporate P&L statement tracking EBITDA, OpEx, COGS, budget variance, and operating cash flow.',
    project: makeProject(
      'Corporate Financial P&L',
      'EBITDA, OpEx, COGS, Budget vs Actuals, and Cash Flow analysis',
      'Financial',
      ['finance', 'pnl', 'ebitda', 'budget'],
      'corporate-blue',
      [
        w({ id: 'fn-1', type: 'kpi-card', title: 'Total Revenue', x: 16, y: 16, w: 340, h: 130, zIndex: 1, datasetId: 'sample-finance', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'fn-2', type: 'kpi-card', title: 'Total EBITDA', x: 372, y: 16, w: 340, h: 130, zIndex: 2, datasetId: 'sample-finance', measures: ['EBITDA'], numberFormat: 'currency' }),
        w({ id: 'fn-3', type: 'kpi-card', title: 'Operating Expenses', x: 728, y: 16, w: 340, h: 130, zIndex: 3, datasetId: 'sample-finance', measures: ['OpEx'], numberFormat: 'currency' }),
        w({ id: 'fn-4', type: 'kpi-card', title: 'Net Cash Flow', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, datasetId: 'sample-finance', measures: ['CashFlow'], numberFormat: 'currency' }),
        w({ id: 'fn-5', type: 'waterfall', title: 'Monthly EBITDA Bridge', x: 16, y: 164, w: 700, h: 330, zIndex: 5, datasetId: 'sample-finance', dimension: 'Month', measures: ['EBITDA'], sortBy: 'asc', numberFormat: 'currency' }),
        w({ id: 'fn-6', type: 'line', title: 'Revenue vs Budget Trend', x: 732, y: 164, w: 692, h: 330, zIndex: 6, datasetId: 'sample-finance', dimension: 'Month', measures: ['Revenue', 'Budget'], sortBy: 'asc', numberFormat: 'currency' }),
        w({ id: 'fn-7', type: 'stacked-bar', title: 'Cost Structure by Department', x: 16, y: 510, w: 700, h: 340, zIndex: 7, datasetId: 'sample-finance', dimension: 'Department', measures: ['OpEx', 'COGS', 'EBITDA'], numberFormat: 'currency' }),
        w({ id: 'fn-8', type: 'table-conditional', title: 'Departmental P&L Matrix', x: 732, y: 510, w: 692, h: 340, zIndex: 8, datasetId: 'sample-finance', dimension: 'Department', measures: ['Revenue', 'OpEx', 'COGS', 'EBITDA', 'CashFlow'], numberFormat: 'currency' }),
      ],
      ['sample-finance']
    ),
  },
  {
    id: 'tpl-hr',
    name: 'HR Workforce Analytics',
    category: 'HR',
    description: 'Headcount distribution, compensation benchmarks, attrition risk, engagement scores, and open roles.',
    project: makeProject(
      'HR Workforce & Talent Analytics',
      'Headcount, compensation, attrition rate, and employee engagement',
      'HR',
      ['hr', 'workforce', 'attrition', 'talent'],
      'modern-light',
      [
        w({ id: 'hr-1', type: 'kpi-card', title: 'Total Headcount', x: 16, y: 16, w: 340, h: 130, zIndex: 1, datasetId: 'sample-hr', measures: ['Headcount'], numberFormat: 'compact' }),
        w({ id: 'hr-2', type: 'kpi-card', title: 'Avg Salary', x: 372, y: 16, w: 340, h: 130, zIndex: 2, datasetId: 'sample-hr', measures: ['AvgSalary'], aggregation: 'avg', numberFormat: 'currency' }),
        w({ id: 'hr-3', type: 'kpi-card', title: 'Avg Attrition Rate', x: 728, y: 16, w: 340, h: 130, zIndex: 3, datasetId: 'sample-hr', measures: ['AttritionRate'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'hr-4', type: 'kpi-card', title: 'Open Positions', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, datasetId: 'sample-hr', measures: ['OpenPositions'], numberFormat: 'compact' }),
        w({ id: 'hr-5', type: 'horizontal-bar', title: 'Headcount by Department', x: 16, y: 164, w: 700, h: 330, zIndex: 5, datasetId: 'sample-hr', dimension: 'Department', measures: ['Headcount'] }),
        w({ id: 'hr-6', type: 'radar', title: 'Engagement Score by Department', x: 732, y: 164, w: 692, h: 330, zIndex: 6, datasetId: 'sample-hr', dimension: 'Department', measures: ['EngagementScore'], aggregation: 'avg' }),
        w({ id: 'hr-7', type: 'scatter', title: 'Salary vs Attrition Correlation', x: 16, y: 510, w: 700, h: 340, zIndex: 7, datasetId: 'sample-hr', dimension: 'Department', measures: ['AvgSalary', 'AttritionRate'], aggregation: 'none' }),
        w({ id: 'hr-8', type: 'table-standard', title: 'Workforce Directory', x: 732, y: 510, w: 692, h: 340, zIndex: 8, datasetId: 'sample-hr', dimension: 'Department', secondaryDimension: 'Location', measures: ['Headcount', 'AvgSalary', 'EngagementScore', 'OpenPositions'], aggregation: 'none' }),
      ],
      ['sample-hr']
    ),
  },
  {
    id: 'tpl-marketing',
    name: 'Marketing Campaign & ROI',
    category: 'Marketing',
    description: 'Campaign attribution, conversion funnel, ROAS, CAC, and channel spend efficiency.',
    project: makeProject(
      'Marketing Growth & Attribution',
      'Ad spend, conversions, ROAS, and multi-channel funnel velocity',
      'Marketing',
      ['marketing', 'campaigns', 'roas', 'funnel'],
      'material',
      [
        w({ id: 'mk-1', type: 'kpi-card', title: 'Ad Spend', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['AdSpend'], numberFormat: 'currency' }),
        w({ id: 'mk-2', type: 'kpi-card', title: 'Conversions', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['Conversions'], numberFormat: 'compact' }),
        w({ id: 'mk-3', type: 'kpi-card', title: 'Avg ROAS', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['ROAS'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'mk-4', type: 'kpi-card', title: 'Avg CTR', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['CTR'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'mk-5', type: 'funnel', title: 'Lead-to-Customer Funnel', x: 16, y: 164, w: 580, h: 330, zIndex: 5, dimension: 'Stage', measures: ['Users'] }),
        w({ id: 'mk-6', type: 'area', title: 'Daily Conversions & Spend', x: 612, y: 164, w: 812, h: 330, zIndex: 6, dimension: 'Date', measures: ['Conversions', 'AdSpend'], sortBy: 'asc' }),
        w({ id: 'mk-7', type: 'bar', title: 'ROAS by Channel', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Channel', measures: ['ROAS'], aggregation: 'avg' }),
        w({ id: 'mk-8', type: 'table-standard', title: 'Campaign Performance Table', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'Campaign', measures: ['Impressions', 'Clicks', 'Conversions', 'AdSpend', 'ROAS'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-inventory',
    name: 'Inventory & Warehouse Control',
    category: 'Inventory',
    description: 'Stock-on-hand, reorder alerts, warehouse capacity utilization, and SKU turnover.',
    project: makeProject(
      'Inventory & Stock Control',
      'SKU stock levels, reorder thresholds, and warehouse valuation',
      'Inventory',
      ['inventory', 'warehouse', 'sku', 'stock'],
      'midnight',
      [
        w({ id: 'iv-1', type: 'kpi-card', title: 'Total Stock Value', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['StockValue'], numberFormat: 'currency' }),
        w({ id: 'iv-2', type: 'kpi-card', title: 'Units On Hand', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['QuantityOnHand'], numberFormat: 'compact' }),
        w({ id: 'iv-3', type: 'kpi-card', title: 'Backorder Units', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['BackorderQty'], numberFormat: 'compact' }),
        w({ id: 'iv-4', type: 'gauge', title: 'Warehouse Utilization', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['UtilizationPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'iv-5', type: 'treemap', title: 'Stock Value by Category', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'Category', measures: ['StockValue'], numberFormat: 'currency' }),
        w({ id: 'iv-6', type: 'bar', title: 'Stock by Warehouse', x: 732, y: 164, w: 692, h: 330, zIndex: 6, dimension: 'Warehouse', measures: ['QuantityOnHand', 'ReorderLevel'] }),
        w({ id: 'iv-7', type: 'pareto', title: 'ABC Inventory Pareto', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'SKU', measures: ['StockValue'], numberFormat: 'currency' }),
        w({ id: 'iv-8', type: 'table-conditional', title: 'SKU Reorder Watchlist', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'SKU', secondaryDimension: 'Warehouse', measures: ['QuantityOnHand', 'ReorderLevel', 'LeadTimeDays'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-customer',
    name: 'Customer Analytics & Retention',
    category: 'Customer Analytics',
    description: 'Customer lifetime value, churn risk, NPS sentiment, and cohort segmentation.',
    project: makeProject(
      'Customer 360 & Retention',
      'LTV, churn rate, NPS scores, and customer segment health',
      'Customer Analytics',
      ['customer', 'churn', 'nps', 'ltv', 'retention'],
      'modern-light',
      [
        w({ id: 'cu-1', type: 'kpi-card', title: 'Active Customers', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['Customers'], numberFormat: 'compact' }),
        w({ id: 'cu-2', type: 'kpi-card', title: 'Avg LTV', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['LTV'], aggregation: 'avg', numberFormat: 'currency' }),
        w({ id: 'cu-3', type: 'kpi-card', title: 'Churn Rate', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['ChurnRate'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'cu-4', type: 'kpi-card', title: 'Net Promoter Score', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['NPS'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'cu-5', type: 'donut', title: 'Customers by Segment', x: 16, y: 164, w: 532, h: 330, zIndex: 5, dimension: 'Segment', measures: ['Customers'] }),
        w({ id: 'cu-6', type: 'line', title: 'Monthly Retention & Churn', x: 564, y: 164, w: 860, h: 330, zIndex: 6, dimension: 'Month', measures: ['RetentionRate', 'ChurnRate'], aggregation: 'avg', sortBy: 'asc', numberFormat: 'percent' }),
        w({ id: 'cu-7', type: 'scatter', title: 'LTV vs Engagement Score', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Segment', measures: ['EngagementScore', 'LTV'], aggregation: 'none' }),
        w({ id: 'cu-8', type: 'table-standard', title: 'Top Accounts Health', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'Account', secondaryDimension: 'Segment', measures: ['LTV', 'NPS', 'SupportTickets'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-project',
    name: 'Project Management & Delivery',
    category: 'Project Management',
    description: 'Sprint velocity, milestone completion, resource allocation, and budget burn tracking.',
    project: makeProject(
      'PMO & Delivery Tracker',
      'Project milestones, sprint velocity, budget burn, and risk status',
      'Project Management',
      ['pmo', 'agile', 'projects', 'milestones'],
      'minimal',
      [
        w({ id: 'pm-1', type: 'kpi-card', title: 'Active Projects', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['ProjectCount'], numberFormat: 'compact' }),
        w({ id: 'pm-2', type: 'progress', title: 'On-Time Delivery', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['OnTimePct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'pm-3', type: 'kpi-card', title: 'Budget Utilized', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['ActualCost'], numberFormat: 'currency' }),
        w({ id: 'pm-4', type: 'kpi-card', title: 'Story Points Done', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['CompletedPoints'], numberFormat: 'compact' }),
        w({ id: 'pm-5', type: 'stacked-bar', title: 'Tasks by Status & Team', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'Team', measures: ['CompletedTasks', 'InProgressTasks', 'BlockedTasks'] }),
        w({ id: 'pm-6', type: 'area', title: 'Sprint Velocity Burnup', x: 732, y: 164, w: 692, h: 330, zIndex: 6, dimension: 'Sprint', measures: ['PlannedPoints', 'CompletedPoints'], sortBy: 'asc' }),
        w({ id: 'pm-7', type: 'bullet', title: 'Budget vs Forecast by Initiative', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Initiative', measures: ['ActualCost', 'PlannedBudget'], numberFormat: 'currency' }),
        w({ id: 'pm-8', type: 'table-standard', title: 'Milestone Register', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'Project', secondaryDimension: 'Owner', measures: ['ProgressPct', 'ActualCost', 'DaysRemaining'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-manufacturing',
    name: 'Manufacturing & OEE',
    category: 'Manufacturing',
    description: 'Overall Equipment Effectiveness (OEE), defect rates, line throughput, and downtime root causes.',
    project: makeProject(
      'Smart Factory & OEE Monitor',
      'Production throughput, OEE efficiency, defect rate, and machine downtime',
      'Manufacturing',
      ['manufacturing', 'oee', 'quality', 'factory'],
      'high-contrast',
      [
        w({ id: 'mf-1', type: 'gauge', title: 'Plant OEE', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['OEE'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'mf-2', type: 'kpi-card', title: 'Units Produced', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['UnitsProduced'], numberFormat: 'compact' }),
        w({ id: 'mf-3', type: 'kpi-card', title: 'Defect Rate', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['DefectRate'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'mf-4', type: 'kpi-card', title: 'Downtime Hours', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['DowntimeHours'], numberFormat: 'decimal' }),
        w({ id: 'mf-5', type: 'bar', title: 'Output by Production Line', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'Line', measures: ['UnitsProduced', 'TargetUnits'] }),
        w({ id: 'mf-6', type: 'pareto', title: 'Downtime Root Causes', x: 732, y: 164, w: 692, h: 330, zIndex: 6, dimension: 'DowntimeReason', measures: ['DowntimeHours'] }),
        w({ id: 'mf-7', type: 'heatmap', title: 'Shift Quality Heatmap', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Line', secondaryDimension: 'Shift', measures: ['OEE'], aggregation: 'avg' }),
        w({ id: 'mf-8', type: 'table-standard', title: 'Machine Telemetry Log', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'MachineID', secondaryDimension: 'Line', measures: ['OEE', 'UnitsProduced', 'DefectRate'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-supply-chain',
    name: 'Supply Chain & Logistics',
    category: 'Supply Chain',
    description: 'On-time-in-full (OTIF) delivery, freight cost per mile, supplier lead times, and route tracking.',
    project: makeProject(
      'Global Supply Chain Control Tower',
      'OTIF performance, freight spend, carrier reliability, and shipping routes',
      'Supply Chain',
      ['supply-chain', 'logistics', 'freight', 'otif'],
      'midnight',
      [
        w({ id: 'sc-1', type: 'kpi-card', title: 'OTIF Delivery Rate', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['OTIFPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'sc-2', type: 'kpi-card', title: 'Total Freight Cost', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['FreightCost'], numberFormat: 'currency' }),
        w({ id: 'sc-3', type: 'kpi-card', title: 'Avg Lead Time (Days)', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['LeadTimeDays'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'sc-4', type: 'kpi-card', title: 'Active Shipments', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['Shipments'], numberFormat: 'compact' }),
        w({ id: 'sc-5', type: 'map-route', title: 'Global Distribution Corridors', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'Hub', latField: 'Lat', lonField: 'Lon', measures: ['Shipments'] }),
        w({ id: 'sc-6', type: 'horizontal-bar', title: 'Carrier On-Time Performance', x: 732, y: 164, w: 692, h: 330, zIndex: 6, dimension: 'Carrier', measures: ['OTIFPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'sc-7', type: 'boxplot', title: 'Supplier Lead Time Variance', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Supplier', measures: ['LeadTimeDays'], aggregation: 'none' }),
        w({ id: 'sc-8', type: 'table-standard', title: 'Shipment Manifest', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'ShipmentID', secondaryDimension: 'Carrier', measures: ['FreightCost', 'LeadTimeDays', 'OTIFPct'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-operations',
    name: 'Operations & SLA Monitoring',
    category: 'Operations',
    description: 'Service level agreement compliance, incident resolution time, capacity utilization, and backlog trends.',
    project: makeProject(
      'Operations & SLA Command',
      'SLA compliance, incident MTTR, ticket backlog, and team throughput',
      'Operations',
      ['operations', 'sla', 'incidents', 'mttr'],
      'modern-dark',
      [
        w({ id: 'op-1', type: 'kpi-card', title: 'SLA Compliance', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['SLACompliance'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'op-2', type: 'kpi-card', title: 'Avg MTTR (Hrs)', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['MTTR'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'op-3', type: 'kpi-card', title: 'Open Incidents', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['OpenIncidents'], numberFormat: 'compact' }),
        w({ id: 'op-4', type: 'kpi-card', title: 'Capacity Utilization', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['Utilization'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'op-5', type: 'stacked-area', title: 'Incident Volume by Severity', x: 16, y: 164, w: 860, h: 330, zIndex: 5, dimension: 'Date', measures: ['Critical', 'High', 'Medium'], sortBy: 'asc' }),
        w({ id: 'op-6', type: 'donut', title: 'Tickets by Queue', x: 892, y: 164, w: 532, h: 330, zIndex: 6, dimension: 'Queue', measures: ['TicketCount'] }),
        w({ id: 'op-7', type: 'bar', title: 'MTTR by Service Tier', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Service', measures: ['MTTR'], aggregation: 'avg' }),
        w({ id: 'op-8', type: 'table-standard', title: 'Active Incident Queue', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'IncidentID', secondaryDimension: 'Service', measures: ['MTTR', 'SLACompliance'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-bi',
    name: 'Business Intelligence Explorer',
    category: 'Business Intelligence',
    description: 'Multi-dimensional analytical workbench with correlation, distribution, pivot table, and YoY variance.',
    project: makeProject(
      'BI Analytical Workbench',
      'Cross-dimensional exploration, correlation matrix, and pivot analysis',
      'Business Intelligence',
      ['bi', 'analytics', 'pivot', 'correlation'],
      'modern-dark',
      [
        w({ id: 'bi-1', type: 'kpi-card', title: 'Primary Metric', x: 16, y: 16, w: 340, h: 130, zIndex: 1, datasetId: 'sample-sales', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'bi-2', type: 'yoy', title: 'YoY Growth', x: 372, y: 16, w: 340, h: 130, zIndex: 2, datasetId: 'sample-sales', measures: ['Profit'], numberFormat: 'currency' }),
        w({ id: 'bi-3', type: 'variance', title: 'Budget Variance', x: 728, y: 16, w: 340, h: 130, zIndex: 3, datasetId: 'sample-sales', measures: ['Revenue', 'Target'], numberFormat: 'currency' }),
        w({ id: 'bi-4', type: 'scorecard', title: 'Margin Scorecard', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, datasetId: 'sample-sales', measures: ['Profit'], numberFormat: 'currency' }),
        w({ id: 'bi-5', type: 'correlation', title: 'Measure Correlation Matrix', x: 16, y: 164, w: 700, h: 330, zIndex: 5, datasetId: 'sample-sales', measures: ['Quantity', 'Price', 'Revenue', 'Cost', 'Profit'], aggregation: 'none' }),
        w({ id: 'bi-6', type: 'histogram', title: 'Revenue Distribution', x: 732, y: 164, w: 692, h: 330, zIndex: 6, datasetId: 'sample-sales', measures: ['Revenue'], aggregation: 'none' }),
        w({ id: 'bi-7', type: 'sunburst', title: 'Region > Category > Product Hierarchy', x: 16, y: 510, w: 560, h: 340, zIndex: 7, datasetId: 'sample-sales', dimension: 'Region', secondaryDimension: 'Category', measures: ['Revenue'], numberFormat: 'currency' }),
        w({ id: 'bi-8', type: 'table-pivot', title: 'Cross-Tab Pivot Explorer', x: 592, y: 510, w: 832, h: 340, zIndex: 8, datasetId: 'sample-sales', dimension: 'Region', secondaryDimension: 'Category', measures: ['Revenue', 'Profit'], numberFormat: 'currency' }),
      ],
      ['sample-sales']
    ),
  },
  {
    id: 'tpl-healthcare',
    name: 'Healthcare Analytics',
    category: 'Healthcare Analytics',
    description: 'Patient admissions, bed occupancy, average length of stay, readmission rate, and department triage.',
    project: makeProject(
      'Hospital & Clinical Analytics',
      'Bed occupancy, patient admissions, ALOS, and 30-day readmission rates',
      'Healthcare Analytics',
      ['healthcare', 'hospital', 'clinical', 'patients'],
      'corporate-blue',
      [
        w({ id: 'hc-1', type: 'kpi-card', title: 'Total Admissions', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['Admissions'], numberFormat: 'compact' }),
        w({ id: 'hc-2', type: 'gauge', title: 'Bed Occupancy Rate', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['BedOccupancyPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'hc-3', type: 'kpi-card', title: 'Avg Length of Stay', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['ALOSDays'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'hc-4', type: 'kpi-card', title: 'Readmission Rate', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['ReadmissionPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'hc-5', type: 'area', title: 'Daily ER & Inpatient Admissions', x: 16, y: 164, w: 860, h: 330, zIndex: 5, dimension: 'Date', measures: ['ERVisits', 'InpatientAdmissions'], sortBy: 'asc' }),
        w({ id: 'hc-6', type: 'donut', title: 'Cases by Department', x: 892, y: 164, w: 532, h: 330, zIndex: 6, dimension: 'Department', measures: ['Admissions'] }),
        w({ id: 'hc-7', type: 'horizontal-bar', title: 'Avg Wait Time by Triage Level', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'TriageLevel', measures: ['WaitMinutes'], aggregation: 'avg' }),
        w({ id: 'hc-8', type: 'table-standard', title: 'Ward Capacity & Staffing', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'Department', measures: ['Admissions', 'BedOccupancyPct', 'ALOSDays'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-education',
    name: 'Education & Student Outcomes',
    category: 'Education Analytics',
    description: 'Enrollment trends, graduation rates, GPA distributions, attendance, and course completion.',
    project: makeProject(
      'Academic Performance & Outcomes',
      'Student enrollment, GPA distribution, attendance, and graduation metrics',
      'Education Analytics',
      ['education', 'students', 'academic', 'outcomes'],
      'modern-light',
      [
        w({ id: 'ed-1', type: 'kpi-card', title: 'Total Enrollment', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['EnrolledStudents'], numberFormat: 'compact' }),
        w({ id: 'ed-2', type: 'kpi-card', title: 'Graduation Rate', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['GraduationRate'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'ed-3', type: 'kpi-card', title: 'Average GPA', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['GPA'], aggregation: 'avg', numberFormat: 'decimal' }),
        w({ id: 'ed-4', type: 'kpi-card', title: 'Attendance Rate', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['AttendancePct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 'ed-5', type: 'bar', title: 'Enrollment by Faculty', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'Faculty', measures: ['EnrolledStudents'] }),
        w({ id: 'ed-6', type: 'histogram', title: 'GPA Score Distribution', x: 732, y: 164, w: 692, h: 330, zIndex: 6, measures: ['GPA'], aggregation: 'none' }),
        w({ id: 'ed-7', type: 'line', title: 'Semester Retention Trend', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'Semester', measures: ['RetentionPct', 'GraduationRate'], aggregation: 'avg', sortBy: 'asc', numberFormat: 'percent' }),
        w({ id: 'ed-8', type: 'table-standard', title: 'Program Outcomes Summary', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'Program', secondaryDimension: 'Faculty', measures: ['EnrolledStudents', 'GPA', 'GraduationRate'], aggregation: 'none' }),
      ]
    ),
  },
  {
    id: 'tpl-real-estate',
    name: 'Real Estate & Portfolio Analytics',
    category: 'Real Estate Analytics',
    description: 'Property portfolio valuation, rental yield, occupancy rates, price per sq ft, and geo-listings.',
    project: makeProject(
      'Real Estate Portfolio Studio',
      'Asset valuation, rental yield, occupancy, and regional market pricing',
      'Real Estate Analytics',
      ['real-estate', 'property', 'yield', 'occupancy'],
      'executive',
      [
        w({ id: 're-1', type: 'kpi-card', title: 'Portfolio Value', x: 16, y: 16, w: 340, h: 130, zIndex: 1, measures: ['Valuation'], numberFormat: 'currency' }),
        w({ id: 're-2', type: 'kpi-card', title: 'Avg Rental Yield', x: 372, y: 16, w: 340, h: 130, zIndex: 2, measures: ['RentalYield'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 're-3', type: 'kpi-card', title: 'Occupancy Rate', x: 728, y: 16, w: 340, h: 130, zIndex: 3, measures: ['OccupancyPct'], aggregation: 'avg', numberFormat: 'percent' }),
        w({ id: 're-4', type: 'kpi-card', title: 'Avg Price / SqFt', x: 1084, y: 16, w: 340, h: 130, zIndex: 4, measures: ['PricePerSqFt'], aggregation: 'avg', numberFormat: 'currency' }),
        w({ id: 're-5', type: 'map-bubble', title: 'Property Portfolio Map', x: 16, y: 164, w: 700, h: 330, zIndex: 5, dimension: 'City', latField: 'Lat', lonField: 'Lon', measures: ['Valuation'], numberFormat: 'currency' }),
        w({ id: 're-6', type: 'bar', title: 'Valuation by Property Type', x: 732, y: 164, w: 692, h: 330, zIndex: 6, dimension: 'PropertyType', measures: ['Valuation'], numberFormat: 'currency' }),
        w({ id: 're-7', type: 'scatter', title: 'Price/SqFt vs Rental Yield', x: 16, y: 510, w: 700, h: 340, zIndex: 7, dimension: 'PropertyType', measures: ['PricePerSqFt', 'RentalYield'], aggregation: 'none' }),
        w({ id: 're-8', type: 'table-standard', title: 'Property Asset Ledger', x: 732, y: 510, w: 692, h: 340, zIndex: 8, dimension: 'PropertyName', secondaryDimension: 'City', measures: ['Valuation', 'OccupancyPct', 'RentalYield'], aggregation: 'none' }),
      ]
    ),
  },
];
