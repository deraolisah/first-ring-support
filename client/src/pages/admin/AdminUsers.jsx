import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { UserRound, X } from "lucide-react";

import { adminService } from "../../services/adminService.js";

const ROLE_TABS = [
  { key: "", label: "All" },
  { key: "platform_super_admin", label: "Super admin" },
  { key: "platform_support_admin", label: "Support admin" },
  { key: "none", label: "Customer" },
];

export default function AdminUsers() {
  const { user: currentUser } = useOutletContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setError("");
    adminService
      .users({ q: query, platformRole: role, page, limit: 20 })
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError("Unable to load users.");
      });
    return () => {
      active = false;
    };
  }, [query, role, page]);

  async function changeRole(userId, platformRole) {
    try {
      await adminService.updateUserPlatformRole(userId, platformRole || null);
      setData((current) => ({
        ...current,
        users: current.users.map((user) =>
          user._id === userId
            ? { ...user, platformRole: platformRole || null }
            : user,
        ),
      }));
      setSelected((current) =>
        current && current._id === userId
          ? { ...current, platformRole: platformRole || null }
          : current,
      );
    } catch {
      setError("Unable to update the platform role.");
    }
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="grid gap-4">
        {/* Header */}
        <div className="rounded-[22px] bg-[#f7f9fc] px-6 py-5">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Users
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
            Platform accounts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review accounts and platform access.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200"
          >
            {error}
          </p>
        )}

        {/* Filters + tabs */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              className="w-full rounded-full border-0 bg-white px-4 py-2.5 text-sm text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
              placeholder="Search users"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
            <div className="flex flex-wrap gap-1.5">
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setRole(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    role === tab.key
                      ? "bg-[#1b1f2a] text-white"
                      : "bg-white text-slate-600 ring-1 ring-black/[0.06] hover:text-[#1b1f2a]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!data && !error && (
          <p className="text-sm text-slate-500">Loading users…</p>
        )}

        {data && (
          <>
            <div className="overflow-hidden rounded-[22px] bg-[#f7f9fc]">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/60 text-[10px] uppercase tracking-widest text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Name</th>
                    <th className="px-6 py-3 font-semibold">Email</th>
                    <th className="px-6 py-3 font-semibold">Memberships</th>
                    <th className="px-6 py-3 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((user) => (
                    <tr
                      key={user._id}
                      className={`cursor-pointer border-t border-black/[0.05] transition hover:bg-white ${
                        selected?._id === user._id ? "bg-white" : ""
                      }`}
                      onClick={() => setSelected(user)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef3fb] text-[#3f5f96]">
                            <UserRound size={14} />
                          </span>
                          <span className="font-semibold text-[#1b1f2a]">
                            {user.firstName} {user.lastName}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {user.email}
                      </td>
                      <td className="px-6 py-4 text-[#1b1f2a]">
                        {user.membershipCount}
                      </td>
                      <td className="px-6 py-4">
                        <RoleChip role={user.platformRole} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data.pagination.page}
              pages={data.pagination.pages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Detail drawer */}
      <aside className="h-fit rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4">
        {selected ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  User
                </div>
                <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
                  {selected.firstName} {selected.lastName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelected(null)}
                className="grid h-8 w-8 place-items-center rounded-full bg-white text-slate-500 ring-1 ring-black/[0.06]"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <DetailRow label="Email">
                <span className="truncate text-[#1b1f2a]">
                  {selected.email}
                </span>
              </DetailRow>
              <DetailRow label="Memberships">
                <span className="text-[#1b1f2a]">
                  {selected.membershipCount}
                </span>
              </DetailRow>
              <DetailRow label="Role">
                <RoleChip role={selected.platformRole} />
              </DetailRow>
            </div>

            <div className="mt-6">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Update role
              </div>
              <select
                className="mt-2 w-full rounded-2xl border-0 bg-white px-4 py-3 text-sm text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8] disabled:opacity-60"
                value={selected.platformRole || ""}
                disabled={
                  currentUser.platformRole !== "platform_super_admin" ||
                  selected._id === currentUser._id
                }
                onChange={(event) =>
                  changeRole(selected._id, event.target.value)
                }
              >
                <option value="">Customer account</option>
                <option value="platform_super_admin">Super admin</option>
                <option value="platform_support_admin">Support admin</option>
              </select>
              {(currentUser.platformRole !== "platform_super_admin" ||
                selected._id === currentUser._id) && (
                <p className="mt-2 text-[11px] text-slate-500">
                  {selected._id === currentUser._id
                    ? "You can't change your own role."
                    : "Only super admins can change roles."}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">
            Select a user row to see details and update their platform role.
          </div>
        )}
      </aside>
    </section>
  );
}

function RoleChip({ role }) {
  if (!role) {
    return (
      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
        Customer
      </span>
    );
  }
  const isSuper = role === "platform_super_admin";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
        isSuper
          ? "bg-[#f3d9fa] text-[#7a3d9a]"
          : "bg-[#cfe0f7] text-[#2f4a7a]"
      }`}
    >
      {isSuper ? "Super admin" : "Support admin"}
    </span>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-black/[0.04]">
      <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </span>
      {children}
    </div>
  );
}

function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center gap-3">
      <button
        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1b1f2a] ring-1 ring-black/[0.06] disabled:opacity-50"
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm text-slate-500">
        Page {page} of {pages}
      </span>
      <button
        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1b1f2a] ring-1 ring-black/[0.06] disabled:opacity-50"
        type="button"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </div>
  );
}