import {
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Users,
  X,
  ChevronsLeft,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import { useAuth } from "../contexts/AuthContext.jsx";   // ← add

const NAV_SECTIONS = [
  {
    label: "Work zone",
    items: [
      { label: "Overview", to: "/admin", icon: LayoutDashboard, end: true },
      { label: "Businesses", to: "/admin/businesses", icon: Building2 },
      { label: "Users", to: "/admin/users", icon: Users },
    ],
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const { user } = useOutletContext();
  const { logout } = useAuth();                            // ← add
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();                                        // clears context state
    navigate("/login", { replace: true });
  }

  return (
    // <div className="min-h-screen bg-[#eef1f6]">
    <div className="min-h-screen">
      {/* White rounded "device" surface */}
      <div className="mx-auto flex max-w-[1600px] gap-4 bg-white p-3 sm:p-4">
        {/* Sidebar (light) */}
        {/* <aside
          className={`md:sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col rounded-2xl bg-ink text-white md:flex fixed inset-y-0 left-0 z-40 p-4 transition-transform md:translate-x-0 ${
            menuOpen ? "md:flex! translate-x-0" : "-translate-x-full"
          }`}
        > */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 md:h-[calc(100vh-2rem)] shrink-0 flex-col rounded-none rounded-r-2xl md:rounded-2xl bg-[#f7f9fc] p-4 transition-transform md:sticky md:top-4 md:flex md:translate-x-0 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-0 py-2">
            <Link
              to="/"
              aria-label="First Ring Support home"
              className="flex items-center gap-2"
            >
              <img
                src="/first-ring-logo.webp"
                alt=""
                className="h-9 w-9 rounded-xl"
              />
              <span className="text-sm font-bold tracking-tight text-[#1b1f2a]">
                First Ring Support
                <span className="mt-px block text-[9px] font-semibold uppercase tracking-widest text-slate-400">
                  Admin console
                </span>
              </span>
            </Link>
            <button
              className="grid h-8 w-8 place-items-center rounded-full text-slate-500 md:hidden cursor-pointer"
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          {/* Search box */}
          <div className="mt-4 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm text-slate-500 ring-1 ring-black/[0.06]">
            <Search size={14} />
            <span>Search</span>
            <span className="ml-auto rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
              ⌘K
            </span>
          </div>

          {/* Nav */}
          <nav className="mt-6 flex-1 space-y-6 overflow-y-auto">
            {NAV_SECTIONS.map((section) => (
              <div key={section.label}>
                <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {section.label}
                </div>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <AdminNavLink
                      key={item.to}
                      {...item}
                      onClick={() => setMenuOpen(false)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Footer: approval card + logout */}
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.04]">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#cfe0f7] text-[#2f4a7a]">
                  <ShieldCheck size={15} />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#1b1f2a]">
                    Platform access
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {user.platformRole === "platform_super_admin"
                      ? "Super admin"
                      : "Support admin"}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-slate-500">
                Role changes and status updates are audited.
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white cursor-pointer"
            >
              <LogOut size={16} />
              Log out
            </button>
          </div>
        </aside>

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
              <button
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-black/[0.06] md:hidden cursor-pointer"
                type="button"
                aria-label="Open navigation"
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={16} />
              </button>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold tracking-tight text-[#1b1f2a]">
                  Admin console
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  Control center · Overview
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-black/[0.06] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                API online
              </span>

              <div className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-sm ring-1 ring-black/[0.06] cursor-pointer">
                <div className="grid h-7 w-7 place-items-center rounded-full bg-[#ffd166] text-xs font-bold text-[#1b1f2a]">
                  {user.firstName?.[0]}
                  {user.lastName?.[0]}
                </div>
                <div className="hidden text-right leading-tight sm:block">
                  <div className="text-xs font-semibold text-[#1b1f2a]">
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="text-[10px] text-slate-500">{user.email}</div>
                </div>
              </div>

              <button
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-black/[0.06] transition hover:text-[#1b1f2a] cursor-pointer"
                type="button"
                aria-label="Log out"
                onClick={handleLogout}
              >
                <LogOut size={15} />
              </button>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <Outlet context={{ user }} />
          </main>
        </div>
      </div>
    </div>
  );
}

function AdminNavLink({ to, icon: Icon, label, end, onClick }) {
  void Icon;
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
          isActive
            ? "bg-white text-[#1b1f2a] border border-black/5"
            : "text-slate-500 hover:bg-white hover:text-[#1b1f2a]"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isActive ? "bg-[#3f5f96]" : "bg-transparent"
            }`}
          />
          <Icon size={16} className="shrink-0" />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}
