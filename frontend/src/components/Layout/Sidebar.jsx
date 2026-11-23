import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  TrendingUp,
  PieChart,
  Activity,
  SlidersHorizontal,
  Flame,
  Calendar,
  DollarSign,
  Users,
  Briefcase,
  Megaphone,
  Newspaper,
  Bookmark,
  BellRing,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export const Sidebar = ({ isCollapsed, setIsCollapsed, openProviderModal }) => {
  const sections = [
    {
      title: 'MARKET OVERVIEW',
      items: [
        { name: 'Dashboard', to: '/', icon: LayoutDashboard },
        { name: 'All F&O Stocks', to: '/stocks', icon: Layers },
        { name: 'Large Cap', to: '/stocks/large-cap', icon: TrendingUp, badge: 'Top 100' },
        { name: 'Mid Cap', to: '/stocks/mid-cap', icon: PieChart, badge: '101-250' },
        { name: 'Small Cap', to: '/stocks/small-cap', icon: Activity, badge: '251+' },
      ],
    },
    {
      title: 'OPTIONS INTELLIGENCE',
      items: [
        { name: 'Option Chain Matrix', to: '/options', icon: SlidersHorizontal },
        { name: 'Options Screener', to: '/screener', icon: Activity },
        { name: 'Market Movers', to: '/stocks?sort=pChange&order=desc', icon: Flame },
      ],
    },
    {
      title: 'CORPORATE INTELLIGENCE',
      items: [
        { name: 'Results Calendar', to: '/calendar?category=Quarterly%20Results', icon: Calendar },
        { name: 'Dividend Tracker', to: '/calendar?category=Interim%20Dividend', icon: DollarSign },
        { name: 'Board Meetings', to: '/calendar?category=Board%20Meeting', icon: Users },
        { name: 'Corporate Actions', to: '/calendar', icon: Briefcase },
        { name: 'Announcements', to: '/news?category=announcements', icon: Megaphone },
        { name: 'Financial News', to: '/news', icon: Newspaper },
      ],
    },
    {
      title: 'PERSONAL',
      items: [
        { name: 'My Watchlist', to: '/watchlist', icon: Bookmark },
        { name: 'My Alerts', to: '/alerts', icon: BellRing },
      ],
    },
  ];

  return (
    <aside
      className={`bg-[#0A111E] border-r border-[#223148] flex flex-col justify-between shrink-0 select-none hidden md:flex transition-all duration-200 z-30 min-h-[calc(100vh-53px)] ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Top Header Logo */}
      <div className="p-3.5 border-b border-[#223148] flex items-center justify-between">
        <NavLink to="/" className="flex items-center space-x-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-[#4F8CFF] to-[#3B7BF6] flex items-center justify-center font-bold text-white text-xs tracking-wider shadow-md shrink-0">
            NSE
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <span className="font-bold text-xs tracking-wide text-[#F1F5F9] block leading-tight">
                OPTIONS INTELLIGENCE
              </span>
              <span className="text-[9px] text-[#94A3B8] font-mono tracking-wider block">
                INSTITUTIONAL RESEARCH
              </span>
            </div>
          )}
        </NavLink>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-[#94A3B8] hover:text-white p-1 rounded hover:bg-[#152236] transition"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-2.5 px-2 space-y-4">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-0.5">
            {!isCollapsed && (
              <div className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#94A3B8]/80 font-mono">
                {section.title}
              </div>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.to}
                  end={item.to === '/'}
                  title={isCollapsed ? item.name : undefined}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-2.5 py-1.5 rounded text-xs font-medium transition ${
                      isActive
                        ? 'bg-[#4F8CFF]/15 text-[#4F8CFF] border-l-2 border-[#4F8CFF] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#152236]/60 border-l-2 border-transparent'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`
                  }
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.name}</span>}
                  </div>
                  {!isCollapsed && item.badge && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-[#111C2C] border border-[#223148] text-[#94A3B8] font-mono">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Status / Settings */}
      <div className="p-2.5 border-t border-[#223148] space-y-2 bg-[#080D17]/60">
        <button
          onClick={openProviderModal}
          className={`w-full flex items-center text-xs text-[#94A3B8] hover:text-white px-2 py-1.5 rounded hover:bg-[#152236] transition ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
          title="Exchange Feed Architecture"
        >
          <div className="flex items-center space-x-2">
            <Settings className="w-3.5 h-3.5 text-[#4F8CFF]" />
            {!isCollapsed && <span>Feed Provider Settings</span>}
          </div>
          {!isCollapsed && (
            <span className="text-[9px] text-[#00C087] font-mono font-bold bg-[#00C087]/10 px-1 py-0.2 rounded">
              VERIFIED
            </span>
          )}
        </button>

        {!isCollapsed && (
          <div className="px-2 py-1 text-[10px] text-[#94A3B8] space-y-0.5 border-t border-[#223148]/60 pt-1.5">
            <div className="flex items-center justify-between">
              <span>Coverage:</span>
              <span className="font-mono text-[#F1F5F9] font-medium">27 F&O Stocks</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Engine:</span>
              <span className="text-[#4F8CFF] font-mono">Black-Scholes</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
