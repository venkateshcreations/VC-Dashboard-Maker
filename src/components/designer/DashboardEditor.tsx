import React from 'react';
import { WidgetPalette } from './WidgetPalette';
import { CanvasWorkspace } from './CanvasWorkspace';
import { PropertiesPanel } from './PropertiesPanel';
import { FloatingPanelWrapper } from './FloatingPanelWrapper';
import { useAppStore } from '@/store/useAppStore';
import { WidgetConfig, WidgetType } from '@/types';

export const DashboardEditor: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const addWidget = useAppStore((s) => s.addWidget);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const paletteOpen = useAppStore((s) => s.paletteOpen);
  const propertiesOpen = useAppStore((s) => s.propertiesOpen);
  const paletteFloating = useAppStore((s) => s.paletteFloating);
  const propertiesFloating = useAppStore((s) => s.propertiesFloating);
  const togglePalette = useAppStore((s) => s.togglePalette);
  const toggleProperties = useAppStore((s) => s.toggleProperties);
  const setPaletteFloating = useAppStore((s) => s.setPaletteFloating);
  const setPropertiesFloating = useAppStore((s) => s.setPropertiesFloating);

  const project = projects.find((p) => p.id === activeProjectId);
  const page = project?.pages.find((pg) => pg.id === project.activePageId);

  const handleAddFromPalette = (item: {
    type: WidgetType;
    label: string;
    defaultW: number;
    defaultH: number;
  }) => {
    const ds = datasets[0];
    const dim = ds?.columns.find((c) => c.role === 'dimension' || c.role === 'date')?.name;
    const meas = ds?.columns.find((c) => c.role === 'measure')?.name;
    const offset = ((page?.widgets.length || 0) % 6) * 24;

    const widget: WidgetConfig = {
      id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: item.type,
      title: item.label,
      x: 30 + offset,
      y: 30 + offset,
      w: item.defaultW,
      h: item.defaultH,
      zIndex: (page?.widgets.length || 0) + 1,
      datasetId: ds?.id,
      dimension: dim,
      measures: meas ? [meas] : [],
      aggregation: 'sum',
      showLegend: true,
      showGrid: true,
      showTooltip: true,
      enableCrossFilter: true,
    };
    addWidget(widget);
  };

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden relative">
      {paletteOpen && (
        <FloatingPanelWrapper
          title="Widget Library"
          floating={paletteFloating}
          onSetFloating={setPaletteFloating}
          onClose={togglePalette}
          defaultPos={{ x: 80, y: 96 }}
          widthClass="w-60"
          dockSide="left"
        >
          <WidgetPalette onAddWidget={handleAddFromPalette} />
        </FloatingPanelWrapper>
      )}

      <CanvasWorkspace />

      {propertiesOpen && (
        <FloatingPanelWrapper
          title="Control Panel"
          floating={propertiesFloating}
          onSetFloating={setPropertiesFloating}
          onClose={toggleProperties}
          defaultPos={{ x: Math.max(360, window.innerWidth - 310), y: 96 }}
          widthClass="w-64"
          dockSide="right"
        >
          <PropertiesPanel />
        </FloatingPanelWrapper>
      )}
    </div>
  );
};
