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
  Target,
  Calendar,
  DollarSign,
  Users,
  Briefcase,
  Megaphone,
  Newspaper,
  BellRing,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export const Sidebar = ({
  isCollapsed,
  setIsCollapsed,
  openProviderModal,
  openUniverseModal,
  totalUniverseCount,
  isMobile = false,
  closeMobileMenu,
}) => {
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
        { name: 'Straddle Radar', to: '/straddles', icon: Target, badge: 'HOT' },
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
      title: 'ALERTS & MONITORING',
      items: [
        { name: 'My Alerts', to: '/alerts', icon: BellRing },
      ],
    },
  ];

  return (
    <aside
      className={`bg-term-sidebar border-r border-term-border flex flex-col justify-between shrink-0 select-none transition-all duration-200 z-30 ${
        isMobile
          ? 'w-full h-full'
          : `hidden md:flex min-h-[calc(100vh-53px)] ${isCollapsed ? 'w-16' : 'w-60'}`
      }`}
    >
      {/* Top Header Logo */}
      <div className="p-3.5 border-b border-term-border flex items-center justify-between">
        <NavLink
          to="/"
          onClick={() => isMobile && closeMobileMenu?.()}
          className="flex items-center space-x-2.5 overflow-hidden"
        >
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-[#4F8CFF] to-[#3B7BF6] flex items-center justify-center font-bold text-white text-xs tracking-wider shadow-md shrink-0">
            NSE
          </div>
          {(!isCollapsed || isMobile) && (
            <div className="truncate">
              <span className="font-bold text-xs tracking-wide text-term-text block leading-tight">
                OPTIONS INTELLIGENCE
              </span>
              <span className="text-[9px] text-term-muted font-mono tracking-wider block">
                INSTITUTIONAL RESEARCH
              </span>
            </div>
          )}
        </NavLink>

        {isMobile ? (
          <button
            onClick={closeMobileMenu}
            className="text-term-muted hover:text-term-text p-1.5 rounded hover:bg-term-elevated transition"
            title="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-term-muted hover:text-term-text p-1 rounded hover:bg-term-elevated transition"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-2.5 px-2 space-y-4">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-0.5">
            {(!isCollapsed || isMobile) && (
              <div className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-term-muted font-mono">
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
                  onClick={() => isMobile && closeMobileMenu?.()}
                  title={isCollapsed && !isMobile ? item.name : undefined}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-2.5 py-1.5 rounded text-xs font-medium transition ${
                      isActive
                        ? 'bg-[#4F8CFF]/15 text-[#4F8CFF] border-l-2 border-[#4F8CFF] font-semibold'
                        : 'text-term-muted hover:text-term-text hover:bg-term-elevated border-l-2 border-transparent'
                    } ${isCollapsed && !isMobile ? 'justify-center px-0' : ''}`
                  }
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!isCollapsed || isMobile) && <span className="truncate">{item.name}</span>}
                  </div>
                  {(!isCollapsed || isMobile) && item.badge && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-term-card border border-term-border text-term-muted font-mono">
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
      <div className="p-2.5 border-t border-term-border space-y-2 bg-term-bg/60">
        {/* Feed Provider Settings / VERIFIED (Temporarily commented out for future use) */}
        {/*
        <button
          onClick={() => {
            if (isMobile) closeMobileMenu?.();
            openProviderModal?.();
          }}
          className={`w-full flex items-center text-xs text-term-muted hover:text-term-text px-2 py-1.5 rounded hover:bg-term-elevated transition ${
            isCollapsed && !isMobile ? 'justify-center' : 'justify-between'
          }`}
          title="Exchange Feed Architecture"
        >
          <div className="flex items-center space-x-2">
            <Settings className="w-3.5 h-3.5 text-[#4F8CFF]" />
            {(!isCollapsed || isMobile) && <span>Feed Provider Settings</span>}
          </div>
          {(!isCollapsed || isMobile) && (
            <span className="text-[9px] text-[#00C087] font-mono font-bold bg-[#00C087]/10 px-1 py-0.2 rounded">
              VERIFIED
            </span>
          )}
        </button>
        */}

        {/* Stock Universe Management Trigger */}
        <button
          onClick={() => {
            if (isMobile) closeMobileMenu?.();
            openUniverseModal?.();
          }}
          className={`w-full flex items-center text-xs text-term-muted hover:text-term-text px-2 py-1.5 rounded hover:bg-term-elevated transition ${
            isCollapsed && !isMobile ? 'justify-center' : 'justify-between'
          }`}
          title="Stock Universe & AMFI Matrix"
        >
          <div className="flex items-center space-x-2">
            <Layers className="w-3.5 h-3.5 text-[#4F8CFF]" />
            {(!isCollapsed || isMobile) && <span>Stock Universe</span>}
          </div>
          {(!isCollapsed || isMobile) && (
            <span className="text-[10px] text-[#4F8CFF] font-mono font-bold bg-[#4F8CFF]/10 px-1.5 py-0.5 rounded">
              {totalUniverseCount || 166}
            </span>
          )}
        </button>

        {(!isCollapsed || isMobile) && (
          <div className="px-2 py-1 text-[10px] text-term-muted space-y-0.5 border-t border-term-border/60 pt-1.5">
            <div className="flex items-center justify-between">
              <span>Coverage:</span>
              <span className="font-mono text-term-text font-medium">{totalUniverseCount || 166} F&O Stocks</span>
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
