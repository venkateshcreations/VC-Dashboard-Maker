import { create } from 'zustand';
import {
  AppSettings,
  DashboardPage,
  DashboardProject,
  DashboardTheme,
  Dataset,
  GlobalFilterState,
  NavSection,
  SavedSqlQuery,
  WidgetConfig,
} from '@/types';
import { getSampleDatasets } from '@/services/sampleData';
import { BUILT_IN_THEMES } from '@/services/themes';

const STORAGE_PROJECTS_KEY = 'vc_dash_projects_v1';
const STORAGE_SETTINGS_KEY = 'vc_dash_settings_v1';
const STORAGE_QUERIES_KEY = 'vc_dash_queries_v1';
const STORAGE_THEMES_KEY = 'vc_dash_custom_themes_v1';

function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

export function createStarterProject(datasets: Dataset[]): DashboardProject {
  const sales = datasets[0];
  const page1Id = 'page-overview';
  const page2Id = 'page-geo';

  const widgets: WidgetConfig[] = [
    {
      id: uid('w'),
      type: 'kpi-card',
      title: 'Total Revenue',
      x: 20,
      y: 20,
      w: 270,
      h: 130,
      zIndex: 1,
      datasetId: sales?.id,
      measures: ['Revenue'],
      aggregation: 'sum',
      numberFormat: 'currency',
      targetValue: 380000,
    },
    {
      id: uid('w'),
      type: 'kpi-card',
      title: 'Net Profit',
      x: 310,
      y: 20,
      w: 270,
      h: 130,
      zIndex: 2,
      datasetId: sales?.id,
      measures: ['Profit'],
      aggregation: 'sum',
      numberFormat: 'currency',
      targetValue: 240000,
    },
    {
      id: uid('w'),
      type: 'target-actual',
      title: 'Revenue vs Target',
      x: 600,
      y: 20,
      w: 280,
      h: 130,
      zIndex: 3,
      datasetId: sales?.id,
      measures: ['Revenue'],
      aggregation: 'sum',
      numberFormat: 'currency',
      targetValue: 400000,
    },
    {
      id: uid('w'),
      type: 'gauge',
      title: 'Goal Attainment',
      x: 900,
      y: 20,
      w: 260,
      h: 130,
      zIndex: 4,
      datasetId: sales?.id,
      measures: ['Revenue'],
      aggregation: 'sum',
      targetValue: 420000,
    },
    {
      id: uid('w'),
      type: 'area',
      title: 'Revenue & Profit Trend',
      x: 20,
      y: 170,
      w: 680,
      h: 310,
      zIndex: 5,
      datasetId: sales?.id,
      dimension: 'Date',
      measures: ['Revenue', 'Profit'],
      aggregation: 'sum',
      showLegend: true,
      showGrid: true,
      enableCrossFilter: true,
    },
    {
      id: uid('w'),
      type: 'donut',
      title: 'Revenue by Category',
      x: 720,
      y: 170,
      w: 440,
      h: 310,
      zIndex: 6,
      datasetId: sales?.id,
      dimension: 'Category',
      measures: ['Revenue'],
      aggregation: 'sum',
      showLegend: true,
      enableCrossFilter: true,
    },
    {
      id: uid('w'),
      type: 'bar',
      title: 'Regional Performance',
      x: 20,
      y: 500,
      w: 560,
      h: 290,
      zIndex: 7,
      datasetId: sales?.id,
      dimension: 'Region',
      measures: ['Revenue', 'Cost'],
      aggregation: 'sum',
      showLegend: true,
      enableCrossFilter: true,
    },
    {
      id: uid('w'),
      type: 'table-conditional',
      title: 'Top Transactions',
      x: 600,
      y: 500,
      w: 560,
      h: 290,
      zIndex: 8,
      datasetId: sales?.id,
      dimension: 'Country',
      measures: ['Revenue', 'Profit', 'Quantity'],
      aggregation: 'none',
    },
  ];

  const geoWidgets: WidgetConfig[] = [
    {
      id: uid('w'),
      type: 'map-bubble',
      title: 'Global Revenue Distribution (Offline Vector Map)',
      x: 20,
      y: 20,
      w: 740,
      h: 480,
      zIndex: 1,
      datasetId: sales?.id,
      dimension: 'City',
      geoField: 'Country',
      latField: 'Lat',
      lonField: 'Lon',
      measures: ['Revenue'],
      aggregation: 'sum',
      enableCrossFilter: true,
    },
    {
      id: uid('w'),
      type: 'horizontal-bar',
      title: 'Top Countries by Profit',
      x: 780,
      y: 20,
      w: 380,
      h: 480,
      zIndex: 2,
      datasetId: sales?.id,
      dimension: 'Country',
      measures: ['Profit'],
      aggregation: 'sum',
      sortBy: 'desc',
      enableCrossFilter: true,
    },
  ];

  return {
    id: 'proj-executive-demo',
    name: 'Executive Global Sales',
    description: 'Interactive multi-page BI dashboard with offline geo analytics and cross-filtering.',
    category: 'Executive',
    tags: ['Sales', 'Geo', 'Executive'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    layoutMode: 'freeform',
    gridSize: 10,
    snapToGrid: true,
    canvasWidth: 1200,
    canvasHeight: 840,
    widgetSpacing: 16,
    headerTitle: 'Executive Global Sales Overview',
    headerSubtitle: '100% Offline Local Intelligence · Real-Time Cross-Filtering',
    footerText: 'VC-Dashboard Maker · Confidential Local Analytics',
    themeId: 'modern-dark',
    pages: [
      { id: page1Id, name: 'Executive Overview', widgets },
      { id: page2Id, name: 'Geographic Analytics', widgets: geoWidgets },
    ],
    activePageId: page1Id,
    parameters: { Currency: 'USD', FiscalYear: 2026 },
    embeddedDatasetIds: sales ? [sales.id] : [],
  };
}

function loadSavedProjects(fallback: DashboardProject[]): DashboardProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaultSettings;
}

const defaultSettings: AppSettings = {
  maxDatasetRowsWarning: 250000,
  autosaveEnabled: true,
  autosaveIntervalSec: 30,
  defaultThemeId: 'modern-dark',
  defaultGridSize: 10,
  presentationRotateSec: 12,
};

interface AppState {
  activeNav: NavSection;
  datasets: Dataset[];
  activeDatasetId: string;
  projects: DashboardProject[];
  activeProjectId: string;
  selectedWidgetIds: string[];
  clipboardWidgets: WidgetConfig[];
  historyPast: DashboardProject[];
  historyFuture: DashboardProject[];
  globalFilters: GlobalFilterState[];
  customThemes: DashboardTheme[];
  savedQueries: SavedSqlQuery[];
  settings: AppSettings;
  isPresentationMode: boolean;
  showAboutModal: boolean;
  zoom: number;
  lastSavedAt: string | null;
  sidebarCollapsed: boolean;
  paletteOpen: boolean;
  propertiesOpen: boolean;
  paletteFloating: boolean;
  propertiesFloating: boolean;
  showRulers: boolean;

  setActiveNav: (nav: NavSection) => void;
  setShowAboutModal: (open: boolean) => void;
  setPresentationMode: (active: boolean) => void;
  setZoom: (zoom: number) => void;
  toggleSidebar: () => void;
  togglePalette: () => void;
  toggleProperties: () => void;
  setPaletteFloating: (floating: boolean) => void;
  setPropertiesFloating: (floating: boolean) => void;
  toggleRulers: () => void;
  setFocusCanvas: (focus: boolean) => void;

  // Datasets
  addDatasets: (newDatasets: Dataset[]) => void;
  updateDataset: (dataset: Dataset) => void;
  removeDataset: (id: string) => void;
  setActiveDatasetId: (id: string) => void;

  // Projects
  createProject: (project: DashboardProject) => void;
  openProject: (id: string) => void;
  updateActiveProject: (updater: (proj: DashboardProject) => DashboardProject, recordHistory?: boolean) => void;
  duplicateProject: (id: string) => void;
  deleteProject: (id: string) => void;
  saveProjectsToDisk: () => void;

  // Canvas & Widgets
  selectWidgets: (ids: string[]) => void;
  addWidget: (widget: WidgetConfig) => void;
  updateWidget: (widgetId: string, patch: Partial<WidgetConfig>, recordHistory?: boolean) => void;
  deleteWidgets: (ids: string[]) => void;
  duplicateWidgets: (ids: string[]) => void;
  copyWidgets: (ids: string[]) => void;
  pasteWidgets: () => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  groupSelectedWidgets: () => void;
  ungroupSelectedWidgets: () => void;
  addPage: (name?: string) => void;
  switchPage: (pageId: string) => void;
  renamePage: (pageId: string, name: string) => void;
  deletePage: (pageId: string) => void;
  undo: () => void;
  redo: () => void;

  // Filters
  toggleGlobalFilter: (column: string, value: unknown, sourceWidgetId?: string) => void;
  setGlobalFilterValues: (column: string, values: unknown[], sourceWidgetId?: string) => void;
  clearAllFilters: () => void;

  // Themes, Queries, Settings
  addCustomTheme: (theme: DashboardTheme) => void;
  saveSqlQuery: (name: string, sql: string) => void;
  deleteSqlQuery: (id: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const initialDatasets = getSampleDatasets();
const starterProject = createStarterProject(initialDatasets);
const initialProjects = loadSavedProjects([starterProject]);

export const useAppStore = create<AppState>((set, get) => ({
  activeNav: 'home',
  datasets: initialDatasets,
  activeDatasetId: initialDatasets[0]?.id || '',
  projects: initialProjects,
  activeProjectId: initialProjects[0]?.id || starterProject.id,
  selectedWidgetIds: [],
  clipboardWidgets: [],
  historyPast: [],
  historyFuture: [],
  globalFilters: [],
  customThemes: (() => {
    try {
      const raw = localStorage.getItem(STORAGE_THEMES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  })(),
  savedQueries: (() => {
    try {
      const raw = localStorage.getItem(STORAGE_QUERIES_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      {
        id: 'q-default-1',
        name: 'Top Regions by Revenue',
        sql: 'SELECT Region, COUNT(*) AS Orders, SUM(Revenue) AS TotalRevenue, SUM(Profit) AS TotalProfit\nFROM global_sales_2026\nGROUP BY Region\nORDER BY TotalRevenue DESC;',
        createdAt: new Date().toISOString(),
      },
    ];
  })(),
  settings: loadSettings(),
  isPresentationMode: false,
  showAboutModal: false,
  zoom: 0.85,
  lastSavedAt: null,
  sidebarCollapsed: false,
  paletteOpen: true,
  propertiesOpen: true,
  paletteFloating: false,
  propertiesFloating: false,
  showRulers: true,

  setActiveNav: (activeNav) =>
    set((state) => ({
      activeNav,
      sidebarCollapsed: activeNav === 'editor' ? true : state.sidebarCollapsed,
    })),
  setShowAboutModal: (showAboutModal) => set({ showAboutModal }),
  setPresentationMode: (isPresentationMode) => set({ isPresentationMode }),
  setZoom: (zoom) => set({ zoom: Math.max(0.3, Math.min(1.6, zoom)) }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  togglePalette: () => set((s) => ({ paletteOpen: !s.paletteOpen })),
  toggleProperties: () => set((s) => ({ propertiesOpen: !s.propertiesOpen })),
  setPaletteFloating: (paletteFloating) => set({ paletteFloating, paletteOpen: true }),
  setPropertiesFloating: (propertiesFloating) => set({ propertiesFloating, propertiesOpen: true }),
  toggleRulers: () => set((s) => ({ showRulers: !s.showRulers })),
  setFocusCanvas: (focus) =>
    set({
      sidebarCollapsed: focus,
      paletteOpen: !focus,
      propertiesOpen: !focus,
    }),

  addDatasets: (newDatasets) =>
    set((state) => ({
      datasets: [...state.datasets, ...newDatasets],
      activeDatasetId: newDatasets[0]?.id || state.activeDatasetId,
    })),

  updateDataset: (dataset) =>
    set((state) => ({
      datasets: state.datasets.map((d) => (d.id === dataset.id ? dataset : d)),
    })),

  removeDataset: (id) =>
    set((state) => {
      const remaining = state.datasets.filter((d) => d.id !== id);
      return {
        datasets: remaining,
        activeDatasetId: state.activeDatasetId === id ? remaining[0]?.id || '' : state.activeDatasetId,
      };
    }),

  setActiveDatasetId: (activeDatasetId) => set({ activeDatasetId }),

  createProject: (project) =>
    set((state) => {
      const next = [project, ...state.projects];
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return {
        projects: next,
        activeProjectId: project.id,
        selectedWidgetIds: [],
        historyPast: [],
        historyFuture: [],
      };
    }),

  openProject: (id) =>
    set({
      activeProjectId: id,
      selectedWidgetIds: [],
      historyPast: [],
      historyFuture: [],
      globalFilters: [],
    }),

  updateActiveProject: (updater, recordHistory = true) =>
    set((state) => {
      const current = state.projects.find((p) => p.id === state.activeProjectId);
      if (!current) return state;
      const updated = { ...updater(current), updatedAt: new Date().toISOString() };
      const projects = state.projects.map((p) => (p.id === updated.id ? updated : p));
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
      } catch {
        // ignore
      }
      return {
        projects,
        historyPast: recordHistory ? [...state.historyPast.slice(-29), current] : state.historyPast,
        historyFuture: recordHistory ? [] : state.historyFuture,
        lastSavedAt: new Date().toISOString(),
      };
    }),

  duplicateProject: (id) =>
    set((state) => {
      const src = state.projects.find((p) => p.id === id);
      if (!src) return state;
      const copy: DashboardProject = {
        ...JSON.parse(JSON.stringify(src)),
        id: uid('proj'),
        name: `${src.name} (Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const projects = [copy, ...state.projects];
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
      } catch {
        // ignore
      }
      return { projects, activeProjectId: copy.id };
    }),

  deleteProject: (id) =>
    set((state) => {
      const remaining = state.projects.filter((p) => p.id !== id);
      const fallback = remaining.length > 0 ? remaining : [createStarterProject(state.datasets)];
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(fallback));
      } catch {
        // ignore
      }
      return {
        projects: fallback,
        activeProjectId: state.activeProjectId === id ? fallback[0].id : state.activeProjectId,
      };
    }),

  saveProjectsToDisk: () => {
    const state = get();
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(state.projects));
    } catch {
      // ignore
    }
    const active = state.projects.find((p) => p.id === state.activeProjectId);
    if (active && window.electronAPI?.saveAutosave) {
      window.electronAPI.saveAutosave(active.id, JSON.stringify(active));
    }
    set({ lastSavedAt: new Date().toISOString() });
  },

  selectWidgets: (selectedWidgetIds) => set({ selectedWidgetIds }),

  addWidget: (widget) => {
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) =>
        pg.id === proj.activePageId ? { ...pg, widgets: [...pg.widgets, widget] } : pg
      ),
    }));
    set({ selectedWidgetIds: [widget.id] });
  },

  updateWidget: (widgetId, patch, recordHistory = true) => {
    get().updateActiveProject(
      (proj) => ({
        ...proj,
        pages: proj.pages.map((pg) =>
          pg.id === proj.activePageId
            ? {
                ...pg,
                widgets: pg.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
              }
            : pg
        ),
      }),
      recordHistory
    );
  },

  deleteWidgets: (ids) => {
    const idSet = new Set(ids);
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) =>
        pg.id === proj.activePageId
          ? { ...pg, widgets: pg.widgets.filter((w) => !idSet.has(w.id) || w.locked) }
          : pg
      ),
    }));
    set({ selectedWidgetIds: [] });
  },

  duplicateWidgets: (ids) => {
    const idSet = new Set(ids);
    const createdIds: string[] = [];
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        const clones = pg.widgets
          .filter((w) => idSet.has(w.id))
          .map((w) => {
            const newId = uid('w');
            createdIds.push(newId);
            return {
              ...JSON.parse(JSON.stringify(w)),
              id: newId,
              x: w.x + 24,
              y: w.y + 24,
              zIndex: pg.widgets.length + createdIds.length,
              locked: false,
            };
          });
        return { ...pg, widgets: [...pg.widgets, ...clones] };
      }),
    }));
    if (createdIds.length > 0) set({ selectedWidgetIds: createdIds });
  },

  copyWidgets: (ids) => {
    const state = get();
    const proj = state.projects.find((p) => p.id === state.activeProjectId);
    const page = proj?.pages.find((pg) => pg.id === proj.activePageId);
    if (!page) return;
    const idSet = new Set(ids);
    set({ clipboardWidgets: JSON.parse(JSON.stringify(page.widgets.filter((w) => idSet.has(w.id)))) });
  },

  pasteWidgets: () => {
    const { clipboardWidgets } = get();
    if (clipboardWidgets.length === 0) return;
    const newIds: string[] = [];
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        const pasted = clipboardWidgets.map((w, i) => {
          const id = uid('w');
          newIds.push(id);
          return { ...JSON.parse(JSON.stringify(w)), id, x: w.x + 30, y: w.y + 30, zIndex: pg.widgets.length + i + 1 };
        });
        return { ...pg, widgets: [...pg.widgets, ...pasted] };
      }),
    }));
    set({ selectedWidgetIds: newIds });
  },

  bringForward: (id) => {
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        const maxZ = Math.max(1, ...pg.widgets.map((w) => w.zIndex));
        return {
          ...pg,
          widgets: pg.widgets.map((w) => (w.id === id ? { ...w, zIndex: maxZ + 1 } : w)),
        };
      }),
    }));
  },

  sendBackward: (id) => {
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => {
        if (pg.id !== proj.activePageId) return pg;
        return {
          ...pg,
          widgets: pg.widgets.map((w) => (w.id === id ? { ...w, zIndex: Math.max(0, w.zIndex - 1) } : w)),
        };
      }),
    }));
  },

  groupSelectedWidgets: () => {
    const { selectedWidgetIds } = get();
    if (selectedWidgetIds.length < 2) return;
    const gid = uid('grp');
    const setIds = new Set(selectedWidgetIds);
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) =>
        pg.id === proj.activePageId
          ? { ...pg, widgets: pg.widgets.map((w) => (setIds.has(w.id) ? { ...w, groupId: gid } : w)) }
          : pg
      ),
    }));
  },

  ungroupSelectedWidgets: () => {
    const { selectedWidgetIds } = get();
    const setIds = new Set(selectedWidgetIds);
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) =>
        pg.id === proj.activePageId
          ? { ...pg, widgets: pg.widgets.map((w) => (setIds.has(w.id) ? { ...w, groupId: undefined } : w)) }
          : pg
      ),
    }));
  },

  addPage: (name) => {
    const newPage: DashboardPage = {
      id: uid('page'),
      name: name || `Page ${Date.now().toString().slice(-3)}`,
      widgets: [],
    };
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: [...proj.pages, newPage],
      activePageId: newPage.id,
    }));
    set({ selectedWidgetIds: [] });
  },

  switchPage: (pageId) => {
    get().updateActiveProject((proj) => ({ ...proj, activePageId: pageId }), false);
    set({ selectedWidgetIds: [] });
  },

  renamePage: (pageId, name) => {
    get().updateActiveProject((proj) => ({
      ...proj,
      pages: proj.pages.map((pg) => (pg.id === pageId ? { ...pg, name } : pg)),
    }));
  },

  deletePage: (pageId) => {
    get().updateActiveProject((proj) => {
      if (proj.pages.length <= 1) return proj;
      const pages = proj.pages.filter((pg) => pg.id !== pageId);
      return {
        ...proj,
        pages,
        activePageId: proj.activePageId === pageId ? pages[0].id : proj.activePageId,
      };
    });
  },

  undo: () =>
    set((state) => {
      if (state.historyPast.length === 0) return state;
      const prev = state.historyPast[state.historyPast.length - 1];
      const current = state.projects.find((p) => p.id === state.activeProjectId);
      const projects = state.projects.map((p) => (p.id === prev.id ? prev : p));
      return {
        projects,
        historyPast: state.historyPast.slice(0, -1),
        historyFuture: current ? [current, ...state.historyFuture] : state.historyFuture,
      };
    }),

  redo: () =>
    set((state) => {
      if (state.historyFuture.length === 0) return state;
      const next = state.historyFuture[0];
      const current = state.projects.find((p) => p.id === state.activeProjectId);
      const projects = state.projects.map((p) => (p.id === next.id ? next : p));
      return {
        projects,
        historyPast: current ? [...state.historyPast, current] : state.historyPast,
        historyFuture: state.historyFuture.slice(1),
      };
    }),

  toggleGlobalFilter: (column, value, sourceWidgetId) =>
    set((state) => {
      const existing = state.globalFilters.find((f) => f.column === column);
      if (!existing) {
        return { globalFilters: [...state.globalFilters, { column, values: [value], sourceWidgetId }] };
      }
      const hasVal = existing.values.includes(value);
      const nextVals = hasVal ? existing.values.filter((v) => v !== value) : [...existing.values, value];
      if (nextVals.length === 0) {
        return { globalFilters: state.globalFilters.filter((f) => f.column !== column) };
      }
      return {
        globalFilters: state.globalFilters.map((f) =>
          f.column === column ? { ...f, values: nextVals, sourceWidgetId } : f
        ),
      };
    }),

  setGlobalFilterValues: (column, values, sourceWidgetId) =>
    set((state) => {
      if (values.length === 0) {
        return { globalFilters: state.globalFilters.filter((f) => f.column !== column) };
      }
      const exists = state.globalFilters.some((f) => f.column === column);
      if (!exists) {
        return { globalFilters: [...state.globalFilters, { column, values, sourceWidgetId }] };
      }
      return {
        globalFilters: state.globalFilters.map((f) =>
          f.column === column ? { ...f, values, sourceWidgetId } : f
        ),
      };
    }),

  clearAllFilters: () => set({ globalFilters: [] }),

  addCustomTheme: (theme) =>
    set((state) => {
      const next = [...state.customThemes.filter((t) => t.id !== theme.id), theme];
      try {
        localStorage.setItem(STORAGE_THEMES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { customThemes: next };
    }),

  saveSqlQuery: (name, sql) =>
    set((state) => {
      const q: SavedSqlQuery = { id: uid('sql'), name, sql, createdAt: new Date().toISOString() };
      const next = [q, ...state.savedQueries];
      try {
        localStorage.setItem(STORAGE_QUERIES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { savedQueries: next };
    }),

  deleteSqlQuery: (id) =>
    set((state) => {
      const next = state.savedQueries.filter((q) => q.id !== id);
      try {
        localStorage.setItem(STORAGE_QUERIES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { savedQueries: next };
    }),

  updateSettings: (patch) =>
    set((state) => {
      const settings = { ...state.settings, ...patch };
      try {
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // ignore
      }
      return { settings };
    }),
}));

export function getAllThemes(customThemes: DashboardTheme[]): DashboardTheme[] {
  return [...BUILT_IN_THEMES, ...customThemes];
}
