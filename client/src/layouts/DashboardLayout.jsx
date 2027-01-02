import { useState, useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Settings,
  Bot,
  Phone,
  Bell,
  LogOut,
  ChevronDown,
  PanelLeft,
  Menu,
  X,
} from "lucide-react";

import { BusinessProvider } from "../contexts/BusinessContext.jsx";
import { useBusiness } from "../contexts/useBusiness.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function DashboardLayout() {
  return (
    <BusinessProvider>
      <DashboardShell />
    </BusinessProvider>
  );
}

const NAV_SECTIONS = [
  {
    label: "Overview",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutGrid, end: true },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/dashboard/onboarding", label: "Setup", icon: Settings },
      { to: "/dashboard/receptionist", label: "Receptionist", icon: Bot },
      { to: "/dashboard/phone-numbers", label: "Phone numbers", icon: Phone },
    ],
  },
];

function DashboardShell() {
  const navigate = useNavigate();
  const { activeBusiness, businesses, loading, select } = useBusiness();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(() => {
    return localStorage.getItem("sidebar-expanded") === "true";
  });

  useEffect(() => {
    localStorage.setItem("sidebar-expanded", String(expanded));
  }, [expanded]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#dfe7f2] p-0">
      {/* White rounded "device" surface */}
      <div className="mx-auto flex max-w-375 gap-4 bg-white p-3 shadow-[0_30px_80px_-40px_rgba(24,39,75,0.35)] ring-1 ring-black/4 sm:p-4">
        {/* Sidebar — off-canvas on mobile, collapsible rail on desktop */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col overflow-hidden rounded-none rounded-r-2xl bg-navy text-white py-5 transition-[transform,width] duration-300 ease-out md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:translate-x-0 md:rounded-2xl ${
            expanded || menuOpen ? "md:w-60" : "md:w-16"
          } ${
            menuOpen ? "w-64 translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Logo row */}
          <div
            className={`flex items-center ${
              expanded || menuOpen ? "justify-between px-5" : "justify-center"
            }`}
          >
            <Link
              to="/"
              aria-label="First Ring Support home"
              className={`flex items-center gap-1.5 ${
                expanded || menuOpen ? "" : "justify-center"
              }`}
            >
              <span className="shrink-0">
                <img
                  src="/first-ring-logo.webp"
                  alt=""
                  className="h-6.5 w-7 rounded object-cover"
                />
              </span>
              {(expanded || menuOpen) && (
                <span className="truncate text-sm font-semibold tracking-tight text-white">
                  First Ring Support
                </span>
              )}
            </Link>

            {/* Collapse toggle (desktop only) */}
            {(expanded || menuOpen) && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
                aria-expanded={expanded}
                className="hidden shrink-0 place-items-center text-slate-600 transition hover:text-white cursor-pointer md:grid"
              >
                <PanelLeft
                  size={16}
                  className={`transition-transform duration-300 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}

            {/* Close button (mobile only) */}
            <button
              className="grid h-8 w-8 place-items-center rounded-full text-white/60 md:hidden cursor-pointer"
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          {/* Nav */}
          <nav
            className={`mt-8 flex flex-1 flex-col overflow-y-auto ${
              expanded || menuOpen ? "gap-6 px-3" : "items-center gap-2"
            }`}
          >
            {expanded || menuOpen ? (
              NAV_SECTIONS.map((section) => (
                <div key={section.label}>
                  <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-white/40">
                    {section.label}
                  </div>
                  <div className="space-y-1">
                    {section.items.map((item) => (
                      <RailLink
                        key={item.to}
                        {...item}
                        expanded={expanded || menuOpen}
                        onClick={() => setMenuOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              NAV_SECTIONS.flatMap((s) => s.items).map((item) => (
                <RailLink
                  key={item.to}
                  {...item}
                  expanded={expanded || menuOpen}
                  onClick={() => setMenuOpen(false)}
                />
              ))
            )}
          </nav>

          {/* Footer: logout */}
          <div
            className={
              expanded || menuOpen ? "px-3" : "flex justify-center"
            }
          >
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className={`flex items-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white ${
                expanded || menuOpen
                  ? "w-full gap-3 px-3 py-2.5 text-sm"
                  : "h-10 w-10 justify-center"
              }`}
            >
              <LogOut size={16} className="shrink-0" />
              {(expanded || menuOpen) && <span>Log out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile backdrop */}
        {menuOpen && (
          <button
            className="fixed inset-0 z-30 bg-[#1b1f2a]/40 md:hidden"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          />
        )}

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 pb-6 md:pb-0">
          {/* Top bar */}
          <header className="flex items-center justify-between gap-3 rounded-[22px] bg-[#f7f9fc] px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              {/* Mobile hamburger */}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-black/6 transition hover:text-[#1b1f2a] md:hidden"
              >
                <Menu size={16} />
              </button>

              {/* Desktop expand toggle when collapsed */}
              {!expanded && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-label="Expand sidebar"
                  aria-expanded={expanded}
                  className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-black/6 transition hover:text-[#1b1f2a] md:grid"
                >
                  <PanelLeft size={16} />
                </button>
              )}

              {/* <img
                src="/first-ring-logo.webp"
                alt=""
                className="h-8 w-8 rounded-full md:hidden"
              /> */}
              <div className="min-w-0">
                <div className="truncate text-lg font-bold tracking-tight text-[#1b1f2a]">
                  {activeBusiness?.name || "First Ring Support"}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  AI Receptionist Workspace
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!loading && businesses.length > 1 && (
                <select
                  aria-label="Active business"
                  className="hidden rounded-full border-0 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-black/6 sm:block"
                  value={activeBusiness?._id || ""}
                  onChange={(event) => select(event.target.value)}
                >
                  {businesses.map((business) => (
                    <option key={business._id} value={business._id}>
                      {business.name}
                    </option>
                  ))}
                </select>
              )}

              <span className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-black/6 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>

              <button
                type="button"
                aria-label="Notifications"
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-black/6 transition hover:text-[#1b1f2a]"
              >
                <Bell size={15} />
              </button>

              <button
                type="button"
                className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-2 shadow-sm ring-1 ring-black/6"
              >
                <div className="grid h-7 w-7 place-items-center rounded-full bg-[#ffd166] text-xs font-bold text-[#1b1f2a]">
                  {(activeBusiness?.name || "U").slice(0, 1).toUpperCase()}
                </div>
                <ChevronDown size={14} className="text-slate-500" />
              </button>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function RailLink({ to, icon: Icon, end, label, expanded, onClick }) {
  void Icon;
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={expanded ? undefined : label}
      aria-label={label}
      className={({ isActive }) =>
        `flex items-center rounded-full transition ${
          expanded
            ? "w-full gap-3 px-3 py-2.5 text-sm font-medium"
            : "h-10 w-10 justify-center"
        } ${
          isActive
            ? "bg-white text-[#1b1f2a]"
            : "text-white/55 hover:bg-white/10 hover:text-white"
        }`
      }
    >
      <Icon size={17} className="shrink-0" />
      {expanded && <span className="truncate">{label}</span>}
    </NavLink>
  );
}