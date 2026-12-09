import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  ChevronRight,
  ExternalLink,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';

// Color Meaning:
// Purple (#8B5CF6/#A78BFA) = Academic Intelligence
// Blue (#38BDF8/#22D3EE) = Student Operations
// Green (#10B981/#34D399) = Attendance & Success
// Gold (#FACC15) = Achievements
// Pink (#FB7185) = Alerts & Attention Items
const NAV_ITEMS = [
  { to: '/app', label: 'Command Center', icon: LayoutDashboard, color: 'text-[#A78BFA]', end: true },
  { to: '/app/students', label: 'Students', icon: Users, color: 'text-[#38BDF8]', end: false },
  { to: '/app/attendance', label: 'Attendance Hub', icon: CalendarCheck, color: 'text-[#10B981]', end: false },
  { to: '/app/academics', label: 'Academic Performance', icon: BookOpen, color: 'text-[#8B5CF6]', end: false },
  { to: '/app/portfolio', label: 'Achievement Portfolio', icon: Award, color: 'text-[#FACC15]', end: false },
  { to: '/app/communications', label: 'Communication Center', icon: Bell, color: 'text-[#22D3EE]', end: false },
  { to: '/app/departments', label: 'Department Intelligence', icon: Building2, color: 'text-[#A78BFA]', end: false },
  { to: '/app/interventions', label: 'Intervention Center', icon: ShieldAlert, color: 'text-[#FB7185]', end: false },
  { to: '/app/placement', label: 'Placement Readiness', icon: Briefcase, color: 'text-[#34D399]', end: false },
];

const ROUTE_TITLES: Record<string, string> = {
  '/app': 'Command Center',
  '/app/students': 'Student Management & Success Engine',
  '/app/attendance': 'Attendance Hub',
  '/app/academics': 'Academic Performance',
  '/app/portfolio': 'Achievement Portfolio',
  '/app/communications': 'Communication Center',
  '/app/departments': 'Department Intelligence',
  '/app/interventions': 'Intervention Center',
  '/app/placement': 'Placement Readiness',
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Command Center';

  const avatarSrc =
    user?.role === 'admin'
      ? '/src/assets/images/avatar_admin_dean_1796788275252.jpg'
      : user?.role === 'faculty'
        ? '/src/assets/images/avatar_faculty_lead_1796788276561.jpg'
        : '/src/assets/images/avatar_student_scholar_1796788275275.jpg';

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'faculty'
        ? 'Faculty'
        : 'Student';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111827] text-[#F8FAFC] border-r border-white/[0.08] w-[260px]">
      <div className="h-16 px-5 border-b border-white/[0.08] flex items-center justify-between">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          CampusOS
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#CBD5E1] hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#161F33] text-[#F8FAFC] border border-white/[0.1]'
                    : 'text-[#CBD5E1] hover:bg-white/[0.05] hover:text-[#F8FAFC] border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                  <span className={`truncate ${isActive ? 'font-semibold' : ''}`}>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/[0.08]">
          <a
            href="/api-docs"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05] hover:text-[#F8FAFC] transition-colors"
          >
            <span className="flex items-center gap-3">
              <HeartPulse className="w-4 h-4 shrink-0 text-[#34D399]" />
              <span>Swagger API Docs</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </nav>

      <div className="p-4 border-t border-white/[0.08] bg-[#0A0F1C]/60">
        <div className="flex items-center gap-3">
          <img
            src={avatarSrc}
            alt={user?.name || 'User avatar'}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#F8FAFC] truncate">
              {user?.name || 'Institutional User'}
            </div>
            <div className="text-xs text-[#CBD5E1] truncate">
              {roleLabel} · {user?.departmentId?.replace('dept_', '').toUpperCase() || 'CORE'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-white/10 bg-[#161F33] text-xs font-medium text-[#F8FAFC] hover:bg-white/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen dark-workspace-canvas text-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
          />
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 h-full"
          >
            {sidebarContent}
          </motion.aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#0A0F1C]/85 backdrop-blur-md border-b border-white/[0.08] px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#CBD5E1] hover:bg-white/10"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <Link to="/app" className="text-[#CBD5E1] hover:text-[#38BDF8] whitespace-nowrap font-medium">
                CampusOS
              </Link>
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="font-semibold text-[#F8FAFC] truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/app/interventions"
              className="px-3.5 py-1.5 rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/10 text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/20 transition-colors whitespace-nowrap"
            >
              Intervention Queue
            </Link>
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex-1 p-6 max-w-[1360px] w-full mx-auto"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
