import React from 'react';
import { WidgetPalette } from './WidgetPalette';
import { CanvasWorkspace } from './CanvasWorkspace';
import { PropertiesPanel } from './PropertiesPanel';
import { useAppStore } from '@/store/useAppStore';
import { WidgetConfig, WidgetType } from '@/types';

export const DashboardEditor: React.FC = () => {
  const datasets = useAppStore((s) => s.datasets);
  const addWidget = useAppStore((s) => s.addWidget);
  const projects = useAppStore((s) => s.projects);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const paletteOpen = useAppStore((s) => s.paletteOpen);
  const propertiesOpen = useAppStore((s) => s.propertiesOpen);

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
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {paletteOpen && <WidgetPalette onAddWidget={handleAddFromPalette} />}
      <CanvasWorkspace />
      {propertiesOpen && <PropertiesPanel />}
    </div>
  );
};
