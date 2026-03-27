import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, TrendingUp, AlertTriangle, Brain,
  Trophy, LogOut, ChevronLeft, ChevronRight, User, PanelLeftClose, PanelLeft,
  Building, DollarSign
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/ui/tooltip';

const managerNav = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { path: '/directory', icon: Users, label: 'Employee Directory' },
  { path: '/performance', icon: TrendingUp, label: 'Performance Trends' },
  { path: '/attrition', icon: AlertTriangle, label: 'Attrition Risk' },
  { path: '/workforce', icon: Building, label: 'Workforce Analytics' },
  { path: '/compensation', icon: DollarSign, label: 'Compensation' },
  { path: '/ml-insights', icon: Brain, label: 'Model Insights' },
  { path: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
];

const employeeNav = [
  { path: '/my-performance', icon: User, label: 'My Performance' },
  { path: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
];

export default function Sidebar() {
  const { user, logout, isManager } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const navItems = isManager ? managerNav : employeeNav;

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        data-testid="sidebar-nav"
        className={`h-screen sticky top-0 flex flex-col bg-[#1A1D23] transition-all duration-300 ease-in-out ${collapsed ? 'w-[60px]' : 'w-[220px]'}`}
      >
        {/* Nav - starts right from top */}
        <nav className="flex-1 pt-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map((item, idx) => (
            <Tooltip key={item.path}>
              <TooltipTrigger asChild>
                <NavLink
                  to={item.path}
                  data-testid={`nav-${item.path.slice(1)}`}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-200 animate-slide-in ${
                      isActive
                        ? 'bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-lg shadow-teal-600/20'
                        : 'text-[#8B8F97] hover:text-white hover:bg-white/[0.06]'
                    } ${collapsed ? 'justify-center px-0' : ''}`
                  }
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <item.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right" className="bg-[#1A1D23] text-white border-[#2A2D35] text-xs">
                  <p>{item.label}</p>
                </TooltipContent>
              )}
            </Tooltip>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/[0.06] p-2.5 space-y-1.5">
          {!collapsed && (
            <div className="px-2.5 py-2 rounded-lg bg-white/[0.04]">
              <p className="text-xs font-semibold text-white/90 truncate">{user?.name}</p>
              <p className="text-[11px] text-[#8B8F97] capitalize">{user?.role}</p>
            </div>
          )}
          <div className="flex items-center gap-1">
            <button
              onClick={handleLogout}
              data-testid="logout-btn"
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#8B8F97] hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 text-xs ${collapsed ? 'justify-center w-full' : 'flex-1'}`}
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              {!collapsed && <span>Sign Out</span>}
            </button>
            <button
              onClick={() => setCollapsed(!collapsed)}
              data-testid="toggle-sidebar"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8B8F97] hover:text-white hover:bg-white/[0.06] transition-all duration-200"
            >
              {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
