import React from 'react';
import {
  Home,
  LayoutDashboard,
  PlusSquare,
  UploadCloud,
  Wand2,
  BarChart3,
  Layers,
  TerminalSquare,
  Palette,
  Download,
  Settings,
  HelpCircle,
  Info,
  WifiOff,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { NavSection } from '@/types';
import { LogoMark } from './LogoMark';
import { useAppStore } from '@/store/useAppStore';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboards', label: 'My Dashboards', icon: LayoutDashboard },
  { id: 'editor', label: 'Create Dashboard', icon: PlusSquare },
  { id: 'import', label: 'Data Import', icon: UploadCloud },
  { id: 'studio', label: 'Data Studio', icon: Wand2 },
  { id: 'charts', label: 'Chart Library', icon: BarChart3 },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'sql', label: 'SQL Studio', icon: TerminalSquare },
  { id: 'themes', label: 'Themes', icon: Palette },
  { id: 'export', label: 'Export Center', icon: Download },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Docs', icon: HelpCircle },
];

export const SidebarNav: React.FC = () => {
  const activeNav = useAppStore((s) => s.activeNav);
  const setActiveNav = useAppStore((s) => s.setActiveNav);
  const setShowAboutModal = useAppStore((s) => s.setShowAboutModal);
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  return (
    <aside
      className={`${
        sidebarCollapsed ? 'w-14' : 'w-56'
      } shrink-0 bg-slate-950 border-r border-slate-800/80 flex flex-col justify-between select-none transition-all duration-200`}
    >
      <div>
        <div
          className={`${
            sidebarCollapsed ? 'py-2.5 flex flex-col items-center gap-2' : 'h-14 px-2.5 flex items-center justify-between gap-2'
          } border-b border-slate-800/80`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoMark size={28} className="shrink-0" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate tracking-tight">VC-Dashboard</div>
                <div className="text-[10px] text-cyan-400 font-semibold tracking-wider uppercase">Maker Studio</div>
              </div>
            )}
          </div>
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-900 shrink-0"
            title={sidebarCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="p-2 space-y-0.5 overflow-y-auto max-h-[calc(100vh-140px)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                title={item.label}
                className={`w-full flex items-center ${
                  sidebarCollapsed ? 'justify-center px-1.5' : 'gap-2.5 px-3'
                } py-2 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-2 border-t border-slate-800/80 space-y-1.5">
        <div
          title="100% Offline Mode"
          className={`flex items-center ${
            sidebarCollapsed ? 'justify-center px-1' : 'gap-2 px-2.5'
          } py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-medium`}
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          {!sidebarCollapsed && <span>100% Offline Mode</span>}
        </div>
        <button
          onClick={() => setShowAboutModal(true)}
          title="About VC-Dashboard"
          className={`w-full flex items-center ${
            sidebarCollapsed ? 'justify-center px-1' : 'gap-2 px-2.5'
          } py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 text-xs transition`}
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          {!sidebarCollapsed && <span>About VC-Dashboard</span>}
        </button>
      </div>
    </aside>
  );
};
