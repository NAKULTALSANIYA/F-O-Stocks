import React, { useState } from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { AuthModal } from '../Common/AuthModal';

export const MainLayout = ({ children }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080D17] text-[#F1F5F9] flex flex-col font-sans selection:bg-[#4F8CFF]/30 selection:text-white">
      <Navbar
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        onToggleProviderModal={() => setIsProviderModalOpen(!isProviderModalOpen)}
        isProviderModalOpen={isProviderModalOpen}
      />

      <div className="flex flex-1 relative">
        {/* Desktop Sidebar */}
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          openProviderModal={() => setIsProviderModalOpen(true)}
        />

        {/* Mobile Sidebar Overlay Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            <div className="relative z-10 w-64 bg-[#0A111E] border-r border-[#223148] h-full overflow-y-auto">
              <Sidebar
                isCollapsed={false}
                setIsCollapsed={() => setMobileMenuOpen(false)}
                openProviderModal={() => {
                  setMobileMenuOpen(false);
                  setIsProviderModalOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 overflow-y-auto max-w-[1600px] mx-auto w-full">
          {children}
        </main>
      </div>

      <AuthModal />
    </div>
  );
};
