import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { briefReadyApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workspace', label: 'AI Workspace', icon: Bot },
  { to: '/new-analysis', label: 'New Analysis', icon: FilePlus2 },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

function getPageTitle(pathname) {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/workspace')) return 'AI Workspace';
  if (pathname.startsWith('/new-analysis')) return 'New Analysis';
  if (pathname.includes('/analysis')) return 'Analysis Report';
  if (pathname.includes('/brief')) return 'Project Brief';
  if (pathname.startsWith('/projects')) return 'My Projects';
  if (pathname.startsWith('/settings')) return 'Settings';
  if (pathname.startsWith('/help')) return 'Help & Documentation';
  return 'BriefReady';
}

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);

  const isWorkspace = location.pathname.startsWith('/workspace');

  useEffect(() => {
    briefReadyApi
      .getDashboardStats()
      .then((data) => setRecentActivity(data.recent_activity || []))
      .catch(() => {});
  }, [location.pathname]);

  const pageTitle = getPageTitle(location.pathname);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-[#F5F5F3] text-[#171717]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/25 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col border-r border-[#E8E8E8] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E8E8E8] px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#171717] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-[#171717]">
              BriefReady
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1 text-[#777777] hover:bg-[#F5F5F3] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#171717] text-white'
                    : 'text-[#454545] hover:bg-[#F0F0EE] hover:text-[#171717]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Profile */}
        <div className="border-t border-[#E8E8E8] p-3.5">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F5F3] p-2.5">
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171717] text-white">
                <User className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#171717]">
                  {user?.full_name || 'User'}
                </p>
                <p className="truncate text-xs text-[#777777]">@{user?.username || 'member'}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Log Out"
              aria-label="Log Out"
              className="rounded-lg p-1.5 text-[#777777] hover:bg-white hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E8E8E8] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#E8E8E8] p-2 text-[#171717] hover:bg-[#F5F5F3] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-xl font-semibold tracking-tight text-[#171717]">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-full border border-[#E8E8E8] bg-white p-2 text-[#454545] transition-colors hover:bg-[#F5F5F3] hover:text-[#171717]"
                aria-label="Recent analysis activity"
              >
                <Bell className="h-4 w-4" />
                {recentActivity.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#5267FF]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E8E8E8] bg-white p-3 shadow-editorial">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#777777]">
                      Recent Analyses
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#777777] hover:text-[#171717]"
                    >
                      Close
                    </button>
                  </div>
                  {recentActivity.length === 0 ? (
                    <p className="px-2 py-4 text-center text-sm text-[#777777]">No analyses yet.</p>
                  ) : (
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {recentActivity.map((item) => (
                        <button
                          key={item.analysis_id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(`/projects/${item.project_id}/analysis`);
                          }}
                          className="w-full rounded-xl p-2.5 text-left transition-colors hover:bg-[#F5F5F3]"
                        >
                          <p className="text-sm font-semibold text-[#171717]">
                            {item.project_name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#777777]">
                            {item.confirmed_count} confirmed • {item.unclear_count} unclear •{' '}
                            {item.missing_count} missing
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={`flex-1 ${isWorkspace ? 'p-0' : 'p-5 sm:p-6 lg:p-8'}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
