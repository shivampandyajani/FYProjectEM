import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, TrendingUp, AlertTriangle, Brain,
  Trophy, LogOut, ChevronLeft, ChevronRight, Activity, User
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/ui/tooltip';

const managerNav = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { path: '/directory', icon: Users, label: 'Employee Directory' },
  { path: '/performance', icon: TrendingUp, label: 'Performance Trends' },
  { path: '/attrition', icon: AlertTriangle, label: 'Attrition Risk' },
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
        className={`h-screen sticky top-0 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 h-16 border-b border-slate-200 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-900 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          {!collapsed && <span className="font-bold text-lg tracking-tight text-slate-900" style={{fontFamily:'Manrope'}}>PerforML</span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <Tooltip key={item.path}>
              <TooltipTrigger asChild>
                <NavLink
                  to={item.path}
                  data-testid={`nav-${item.path.slice(1)}`}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-900 text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${collapsed ? 'justify-center' : ''}`
                  }
                >
                  <item.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              </TooltipTrigger>
              {collapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
            </Tooltip>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-200 p-3 space-y-2">
          {!collapsed && (
            <div className="px-2 py-1.5">
              <p className="text-xs font-semibold text-slate-800 truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost" size="sm"
              onClick={handleLogout}
              data-testid="logout-btn"
              className="flex-1 justify-start text-slate-500 hover:text-red-600 hover:bg-red-50 text-xs"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              {!collapsed && 'Sign Out'}
            </Button>
            <Button
              variant="ghost" size="icon"
              onClick={() => setCollapsed(!collapsed)}
              className="w-7 h-7 text-slate-400"
              data-testid="toggle-sidebar"
            >
              {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
