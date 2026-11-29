import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  SlidersHorizontal,
  Calendar,
  Bell,
  Menu,
} from 'lucide-react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { UniverseStatusModal } from '../Common/UniverseStatusModal';
import { ProviderStatusModal } from '../Common/ProviderStatusModal';

export const MainLayout = ({ children }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);
  const [isUniverseModalOpen, setIsUniverseModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-term-bg text-term-text flex flex-col font-sans selection:bg-[#4F8CFF]/30 selection:text-white transition-colors duration-150">
      <Navbar
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        onToggleProviderModal={() => setIsProviderModalOpen(!isProviderModalOpen)}
        isProviderModalOpen={isProviderModalOpen}
        onToggleUniverseModal={() => setIsUniverseModalOpen(!isUniverseModalOpen)}
        isUniverseModalOpen={isUniverseModalOpen}
      />

      <div className="flex flex-1 relative">
        {/* Desktop Sidebar */}
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          openProviderModal={() => setIsProviderModalOpen(true)}
          openUniverseModal={() => setIsUniverseModalOpen(true)}
        />

        {/* Mobile Sidebar Slide-out Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            <div className="relative z-10 w-72 max-w-[85vw] bg-term-sidebar border-r border-term-border h-full shadow-2xl flex flex-col">
              <Sidebar
                isCollapsed={false}
                setIsCollapsed={() => setMobileMenuOpen(false)}
                isMobile={true}
                closeMobileMenu={() => setMobileMenuOpen(false)}
                openProviderModal={() => {
                  setMobileMenuOpen(false);
                  setIsProviderModalOpen(true);
                }}
                openUniverseModal={() => {
                  setMobileMenuOpen(false);
                  setIsUniverseModalOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* Main Content Area (extra bottom padding on mobile for bottom nav) */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 overflow-y-auto max-w-[1600px] mx-auto w-full pb-20 md:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-term-bg/95 backdrop-blur-md border-t border-term-border md:hidden flex items-center justify-around px-2 py-1.5 shadow-lg">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium transition ${
              isActive ? 'text-[#4F8CFF] font-bold' : 'text-term-muted hover:text-term-text'
            }`
          }
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Overview</span>
        </NavLink>

        <NavLink
          to="/stocks"
          className={({ isActive }) =>
            `flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium transition ${
              isActive ? 'text-[#4F8CFF] font-bold' : 'text-term-muted hover:text-term-text'
            }`
          }
        >
          <Layers className="w-4 h-4 mb-0.5" />
          <span>Stocks</span>
        </NavLink>

        <NavLink
          to="/options"
          className={({ isActive }) =>
            `flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium transition ${
              isActive ? 'text-[#4F8CFF] font-bold' : 'text-term-muted hover:text-term-text'
            }`
          }
        >
          <SlidersHorizontal className="w-4 h-4 mb-0.5" />
          <span>Options</span>
        </NavLink>

        <NavLink
          to="/calendar"
          className={({ isActive }) =>
            `flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium transition ${
              isActive ? 'text-[#4F8CFF] font-bold' : 'text-term-muted hover:text-term-text'
            }`
          }
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span>Events</span>
        </NavLink>

        <NavLink
          to="/alerts"
          className={({ isActive }) =>
            `flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium transition ${
              isActive ? 'text-[#4F8CFF] font-bold' : 'text-term-muted hover:text-term-text'
            }`
          }
        >
          <Bell className="w-4 h-4 mb-0.5" />
          <span>Alerts</span>
        </NavLink>

        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center py-1 px-2.5 rounded text-[10px] font-medium text-term-muted hover:text-term-text transition"
          aria-label="Open full menu"
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>

      <UniverseStatusModal
        isOpen={isUniverseModalOpen}
        onClose={() => setIsUniverseModalOpen(false)}
      />
      <ProviderStatusModal
        isOpen={isProviderModalOpen}
        onClose={() => setIsProviderModalOpen(false)}
      />
    </div>
  );
};
