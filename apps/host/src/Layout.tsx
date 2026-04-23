import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Activity, 
  Network, 
  House,
  Bell, 
  Search, 
  CircleHelp,
  BookOpen,
} from 'lucide-react';
import { cn } from '@aff/shared';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement | null>(null);
  // Provide active tab natively based on url path
  const activeTab = location.pathname.split('/')[1] || 'dashboard';
  const navItems = [
    { id: 'dashboard', label: 'Executive Overview', icon: LayoutDashboard },
    { id: 'catalog', label: 'API Catalog', icon: BookOpen },
    { id: 'health', label: 'Microservices', icon: Activity },
    { id: 'trace', label: 'Transactions', icon: Network },
    { id: 'alerts', label: 'Alert Center', icon: Bell },
  ];

  useEffect(() => {
    // Keep shell rendering deterministic across route changes.
    window.scrollTo({ top: 0, behavior: 'auto' });
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-surface flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-surface-container-low border-r border-outline-variant/20 flex-col p-4 fixed h-full z-50">
        <div className="flex items-center gap-3 px-2 py-6 mb-4">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-primary flex items-center justify-center">
            <img src="/footer.png" alt="Axonect logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <div className="text-primary font-black uppercase text-xs tracking-wider">Axonect FIF</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                  navigate(`/${item.id}`);
              }}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 text-sm font-medium",
                activeTab === item.id 
                  ? "bg-accent/20 text-primary border border-accent/40 shadow-sm scale-[0.98]" 
                  : "text-outline hover:text-primary hover:translate-x-1"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 bg-primary-container rounded-2xl text-white">
          <div className="text-[10px] uppercase font-bold opacity-70 mb-1">System Health</div>
          <div className="text-lg font-bold">Stable</div>
          <div className="w-full bg-white/20 h-1.5 rounded-full mt-2">
            <div className="w-[94%] bg-tertiary-fixed-dim h-full rounded-full"></div>
          </div>
        </div>
      </aside>

      {/* Top Bar - Mobile & Desktop Header */}
      <div className="flex-1 flex flex-col md:ml-64">
        <header className="h-16 bg-surface border-b border-outline-variant/20 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold uppercase tracking-wide hover:opacity-90 transition-opacity shadow-sm ring-2 ring-accent/40"
              aria-label="Go to home dashboard"
              title="Home"
            >
              <House className="w-4 h-4" />
              <span>Home</span>
            </button>
            <h1 className="text-xl font-bold tracking-tighter text-primary">Axonect Fintech Canvas</h1>
            <div className="hidden lg:flex items-center gap-1 bg-surface-container-low border border-outline-variant/30 rounded-lg p-1">
              <button className="px-3 py-1 text-outline font-medium hover:bg-surface-container-high/50 rounded text-xs transition-colors">Local</button>
              <button className="px-3 py-1 text-outline font-medium hover:bg-surface-container-high/50 rounded text-xs transition-colors">UAT</button>
              <button className="px-3 py-1 text-primary font-semibold bg-accent/20 border border-accent/50 shadow-sm rounded text-xs">Prod</button>
            </div>
          </div>

          <div className="flex-1 max-w-xl mx-8 relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
            <input 
              type="text" 
              placeholder="Global search (API, service, correlation ID)..."
              className="w-full bg-surface-container-low border border-outline-variant/20 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary/20 focus:bg-white transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button className="p-2 hover:bg-surface-container-high rounded-full relative transition-colors">
              <Bell className="w-5 h-5 text-outline" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
            </button>
            <button className="p-2 hover:bg-surface-container-high rounded-full hidden sm:block transition-colors">
              <CircleHelp className="w-5 h-5 text-outline" />
            </button>
            <div
              className="w-8 h-8 rounded-full bg-primary text-white border border-outline-variant/20 grid place-items-center text-[10px] font-bold"
              aria-label="User profile"
            >
              AF
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main ref={mainRef} className="flex-1 p-4 md:p-8 overflow-x-hidden">
          <div key={location.pathname}>
            {children}
          </div>
        </main>

        {/* Bottom Nav - Mobile */}
        <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-xl border-t border-outline-variant/20 flex justify-around items-center px-4 pb-6 pt-3 z-50 rounded-t-2xl shadow-[0px_-8px_24px_rgba(26,28,28,0.04)]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                  navigate(`/${item.id}`);
              }}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200",
                activeTab === item.id 
                  ? "text-primary bg-accent/25 px-4 border border-accent/50" 
                  : "text-outline"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-widest mt-1">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
