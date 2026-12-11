import React, { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { TopBar } from '@/components/layout/TopBar';
import { AboutModal } from '@/components/layout/AboutModal';
import { DashboardEditor } from '@/components/designer/DashboardEditor';
import { PresentationMode } from '@/components/designer/PresentationMode';
import { HomePage } from '@/components/pages/HomePage';
import { MyDashboardsPage } from '@/components/pages/MyDashboardsPage';
import { DataImportPage } from '@/components/pages/DataImportPage';
import { DataStudioPage } from '@/components/pages/DataStudioPage';
import { ChartLibraryPage } from '@/components/pages/ChartLibraryPage';
import { TemplatesPage } from '@/components/pages/TemplatesPage';
import { SqlStudioPage } from '@/components/pages/SqlStudioPage';
import { ThemesPage } from '@/components/pages/ThemesPage';
import { ExportCenterPage } from '@/components/pages/ExportCenterPage';
import { SettingsPage } from '@/components/pages/SettingsPage';
import { HelpPage } from '@/components/pages/HelpPage';

export const App: React.FC = () => {
  const activeNav = useAppStore((s) => s.activeNav);
  const showAboutModal = useAppStore((s) => s.showAboutModal);
  const setShowAboutModal = useAppStore((s) => s.setShowAboutModal);
  const settings = useAppStore((s) => s.settings);
  const saveProjectsToDisk = useAppStore((s) => s.saveProjectsToDisk);

  // Automatic local autosave loop
  useEffect(() => {
    if (!settings.autosaveEnabled) return;
    const ms = Math.max(10, settings.autosaveIntervalSec || 30) * 1000;
    const timer = setInterval(() => {
      saveProjectsToDisk();
    }, ms);
    return () => clearInterval(timer);
  }, [settings.autosaveEnabled, settings.autosaveIntervalSec, saveProjectsToDisk]);

  const renderMainContent = () => {
    switch (activeNav) {
      case 'home':
        return <HomePage />;
      case 'dashboards':
        return <MyDashboardsPage />;
      case 'editor':
        return <DashboardEditor />;
      case 'import':
        return <DataImportPage />;
      case 'studio':
        return <DataStudioPage />;
      case 'charts':
        return <ChartLibraryPage />;
      case 'templates':
        return <TemplatesPage />;
      case 'sql':
        return <SqlStudioPage />;
      case 'themes':
        return <ThemesPage />;
      case 'export':
        return <ExportCenterPage />;
      case 'settings':
        return <SettingsPage />;
      case 'help':
        return <HelpPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="h-screen w-screen flex bg-slate-950 text-slate-100 overflow-hidden">
      <SidebarNav />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />
        <main className="flex-1 flex min-h-0 overflow-hidden">{renderMainContent()}</main>
      </div>

      <PresentationMode />
      <AboutModal open={showAboutModal} onClose={() => setShowAboutModal(false)} />
    </div>
  );
};

export default App;
