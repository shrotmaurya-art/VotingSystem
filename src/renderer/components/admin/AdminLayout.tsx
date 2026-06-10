import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    // Re-engage voter kiosk lockdown when logging out
    if (window.electronAPI?.restoreVoterKiosk) {
      window.electronAPI.restoreVoterKiosk();
    }
    // In the future, this will sign out from Firebase
    navigate('/admin/login');
  };

  const navItems = [
    { label: 'Overview', path: '/admin/dashboard' },
    { label: 'Houses', path: '/admin/houses' },
    { label: 'Candidates', path: '/admin/candidates' },
    { label: 'Election Control', path: '/admin/control' },
    { label: 'Results', path: '/admin/results' }
  ];

  return (
    <div className="flex flex-col h-screen w-full min-w-[1280px] bg-[#F5F0E8] overflow-hidden font-sans">
      {/* Top Saffron Strip */}
      <div className="h-[8px] bg-[#FF6200] shrink-0 w-full" />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav className="w-[240px] bg-[#1A1A2E] flex flex-col shrink-0">
          {/* Header area of sidebar */}
          <div className="p-6 border-b border-[#FF6200] border-b-[3px]">
            <h1 className="font-serif text-[#F5F0E8] text-2xl font-bold tracking-tight">EVM Admin</h1>
          </div>

          {/* Navigation */}
          <div className="flex-1 py-6 flex flex-col gap-2 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center px-6 py-4 uppercase font-bold tracking-wider text-sm ${
                    isActive
                      ? 'border-l-[4px] border-[#FF6200] text-[#FF6200] bg-white/5'
                      : 'text-[#6B7280] hover:text-[#F5F0E8] hover:bg-white/5 border-l-[4px] border-transparent'
                  }`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          {/* Footer Area */}
          <div className="p-6 border-t border-[#334155] flex flex-col gap-4">
            <span className="text-[#6B7280] text-xs uppercase tracking-wider">Logged in as Admin</span>
            <button
              onClick={handleLogout}
              className="w-full bg-white border border-red-600 text-red-600 font-bold uppercase tracking-wider h-[48px] flex items-center justify-center hover:bg-red-50 transition-colors"
            >
              Logout
            </button>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-y-auto relative">
          <Outlet />
        </main>
      </div>

      {/* Bottom Green Strip */}
      <div className="h-[8px] bg-[#138808] shrink-0 w-full" />
    </div>
  );
}
