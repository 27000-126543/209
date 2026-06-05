import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';
import {
  LayoutDashboard,
  Database,
  MapPin,
  Wrench,
  GitBranch,
  Scale,
  CheckCircle,
  ClipboardList,
  Activity,
  AlertTriangle,
  FileText,
  Package,
  Calendar,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react';

interface NavItem {
  label: string;
  path?: string;
  icon: React.ElementType;
  children?: { label: string; path: string }[];
}

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: '综合监控',
    items: [
      { label: '监控大屏', path: '/', icon: LayoutDashboard },
    ],
  },
  {
    title: '基础信息',
    items: [
      {
        label: '基础数据',
        icon: Database,
        children: [
          { label: '水库配置', path: '/basic-info/reservoir' },
          { label: '测站管理', path: '/basic-info/stations' },
          { label: '设备管理', path: '/basic-info/equipment' },
        ],
      },
    ],
  },
  {
    title: '调度决策',
    items: [
      {
        label: '调度方案',
        icon: GitBranch,
        children: [
          { label: '方案生成', path: '/dispatch/generate' },
          { label: '方案比选', path: '/dispatch/compare' },
          { label: '方案审批', path: '/dispatch/approval' },
        ],
      },
    ],
  },
  {
    title: '运行管理',
    items: [
      { label: '任务中心', path: '/tasks', icon: ClipboardList },
      { label: '实时监测', path: '/monitoring', icon: Activity },
      { label: '报警中心', path: '/alarms', icon: AlertTriangle },
    ],
  },
  {
    title: '运维管理',
    items: [
      {
        label: '运维管理',
        icon: Wrench,
        children: [
          { label: '工单管理', path: '/maintenance/workorders' },
          { label: '备品备件', path: '/maintenance/spareparts' },
        ],
      },
    ],
  },
  {
    title: '人员排班',
    items: [
      { label: '排班管理', path: '/schedule', icon: Calendar },
    ],
  },
  {
    title: '统计分析',
    items: [
      { label: '统计报表', path: '/statistics', icon: BarChart3 },
    ],
  },
];

const iconMap: Record<string, React.ElementType> = {
  '水库配置': MapPin,
  '测站管理': Layers,
  '设备管理': Wrench,
  '方案生成': GitBranch,
  '方案比选': Scale,
  '方案审批': CheckCircle,
  '工单管理': FileText,
  '备品备件': Package,
};

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    '基础数据': true,
    '调度方案': true,
    '运维管理': true,
  });

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={`h-full flex flex-col bg-panel/95 border-r border-cyan/10 transition-all duration-300 ${
        sidebarCollapsed ? 'w-16' : 'w-56'
      }`}
    >
      <div className="flex items-center h-14 px-3 border-b border-cyan/10">
        {!sidebarCollapsed && (
          <h1 className="font-orbitron text-cyan text-sm font-bold tracking-wider truncate">
            水利调度监控
          </h1>
        )}
        <button
          onClick={toggleSidebar}
          className={`ml-auto p-1.5 rounded hover:bg-cyan/10 text-lightblue/60 hover:text-cyan transition-colors ${
            sidebarCollapsed ? 'mx-auto' : ''
          }`}
        >
          <ChevronRight
            size={16}
            className={`transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-2 px-1.5">
        {navGroups.map((group) => (
          <div key={group.title} className="mb-3">
            {!sidebarCollapsed && (
              <div className="px-3 py-1 text-[10px] font-orbitron text-lightblue/30 uppercase tracking-widest">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              if (item.children) {
                const expanded = expandedGroups[item.label];
                const hasActive = item.children.some((c) => isActive(c.path));
                return (
                  <div key={item.label}>
                    <button
                      onClick={() => sidebarCollapsed ? navigate(item.children![0].path) : toggleGroup(item.label)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors ${
                        hasActive
                          ? 'text-cyan bg-cyan/10'
                          : 'text-lightblue/70 hover:text-cyan hover:bg-cyan/5'
                      } ${sidebarCollapsed ? 'justify-center' : ''}`}
                    >
                      <item.icon size={16} className="shrink-0" />
                      {!sidebarCollapsed && (
                        <>
                          <span className="flex-1 text-left">{item.label}</span>
                          <ChevronDown
                            size={14}
                            className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                          />
                        </>
                      )}
                    </button>
                    {expanded && !sidebarCollapsed && (
                      <div className="ml-4 border-l border-cyan/10 pl-2">
                        {item.children.map((child) => {
                          const ChildIcon = iconMap[child.label] || Layers;
                          return (
                            <button
                              key={child.path}
                              onClick={() => navigate(child.path)}
                              className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs transition-colors ${
                                isActive(child.path)
                                  ? 'text-cyan bg-cyan/10'
                                  : 'text-lightblue/50 hover:text-cyan hover:bg-cyan/5'
                              }`}
                            >
                              <ChildIcon size={13} className="shrink-0" />
                              <span>{child.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.path!}
                  onClick={() => navigate(item.path!)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors ${
                    isActive(item.path!)
                      ? 'text-cyan bg-cyan/10'
                      : 'text-lightblue/70 hover:text-cyan hover:bg-cyan/5'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <item.icon size={16} className="shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-cyan/10 p-3">
        {!sidebarCollapsed && (
          <div className="text-[10px] text-lightblue/30 font-mono">
            v2.1.0 · 水利枢纽
          </div>
        )}
      </div>
    </aside>
  );
}
