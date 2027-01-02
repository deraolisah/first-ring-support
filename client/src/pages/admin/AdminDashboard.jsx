import {
  Building2,
  Users,
  UserRoundCheck,
  ChevronRight,
  Activity,
} from "lucide-react";
import { useEffect, useState } from "react";

import { adminService } from "../../services/adminService.js";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminService
      .dashboard()
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError("Unable to load platform data.");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-200"
      >
        {error}
      </p>
    );
  }

  if (!data) {
    return (
      <div className="grid gap-4">
        <div className="h-24 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-72 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
          <div className="h-72 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
        </div>
      </div>
    );
  }

  const summary = [
    {
      label: "Businesses",
      value: data.totals.businesses,
      hint: "Registered workspaces",
      tone: "lilac",
    },
    {
      label: "Users",
      value: data.totals.users,
      hint: "Accounts on the platform",
      tone: "sky",
    },
    {
      label: "Active memberships",
      value: data.totals.activeMemberships,
      hint: "Members with active access",
      tone: "butter",
    },
  ];

  // Build a tiny "composition" bar per recent business (illustrative only).
  const bars = data.recentBusinesses.slice(0, 12).map((b) => ({
    label: b.name.slice(0, 1).toUpperCase(),
    status: b.status,
  }));

  return (
    <section className="grid gap-4">
      {/* Header */}
      <div className="rounded-[22px] bg-[#f7f9fc] px-6 py-5">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Operational summary
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
          Platform overview
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Live workspace and account data from the First Ring Support API.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {summary.map(({ label, value, hint, tone }) => (
          <div
            key={label}
            className={`rounded-[22px] p-5 ${TONE_BG[tone]}`}
          >
            <div className="text-xs font-semibold text-[#1b1f2a]/70">
              {label}
            </div>
            <div className="mt-2 text-3xl font-bold tracking-tight text-[#1b1f2a]">
              {value}
            </div>
            <div className="mt-1 text-[11px] font-medium text-[#1b1f2a]/60">
              {hint}
            </div>
          </div>
        ))}
      </div>

      {/* Chart + activity */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Composition chart */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Recent businesses
              </div>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
                Status composition
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
              <LegendChip color="bg-[#cfe0f7]" label="Active" />
              <LegendChip color="bg-[#ffe8a3]" label="Draft" />
              <LegendChip color="bg-[#f3d9fa]" label="Suspended" />
            </div>
          </div>

          <div className="mt-6 flex h-44 items-end gap-2 overflow-x-auto pb-1">
            {bars.length === 0 && (
              <div className="flex w-full items-center justify-center text-sm text-slate-400">
                No recent businesses yet.
              </div>
            )}
            {bars.map((bar, i) => {
              const active = bar.status === "active";
              const draft = bar.status === "draft";
              const height = active ? "h-32" : draft ? "h-20" : "h-12";
              const color = active
                ? "bg-[#cfe0f7]"
                : draft
                  ? "bg-[#ffe8a3]"
                  : "bg-[#f3d9fa]";
              return (
                <div
                  key={i}
                  className="flex min-w-[26px] flex-1 flex-col items-center gap-2"
                >
                  <div
                    className={`w-full rounded-full ${color} ${height}`}
                  />
                  <span className="text-[10px] font-semibold text-slate-500">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Side: recent users */}
        <aside className="rounded-[22px] bg-[#f7f9fc] p-6">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Recent accounts
            </div>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 ring-1 ring-black/[0.05]">
              Last {data.recentUsers.length}
            </span>
          </div>
          <ul className="mt-4 space-y-2">
            {data.recentUsers.slice(0, 5).map((user) => (
              <li
                key={user._id}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#eef3fb] text-xs font-bold text-[#3f5f96]">
                  {user.firstName?.[0]}
                  {user.lastName?.[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-[#1b1f2a]">
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {user.platformRole || "Customer"}
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-slate-400">
                  {formatDate(user.createdAt)}
                </span>
              </li>
            ))}
            {data.recentUsers.length === 0 && (
              <li className="rounded-2xl bg-white p-4 text-sm text-slate-500 ring-1 ring-black/[0.04]">
                No users yet.
              </li>
            )}
          </ul>
        </aside>
      </div>

      {/* Activity tables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <DataTable
          title="Recent businesses"
          headers={["Business", "Status", "Created"]}
          rows={data.recentBusinesses.map((business) => [
            business.name,
            <StatusChip key={business._id} status={business.status} />,
            formatDate(business.createdAt),
          ])}
          empty="No businesses yet."
        />
        <DataTable
          title="Recent users"
          headers={["User", "Role", "Created"]}
          rows={data.recentUsers.map((user) => [
            `${user.firstName} ${user.lastName}`,
            <RoleChip key={user._id} role={user.platformRole} />,
            formatDate(user.createdAt),
          ])}
          empty="No users yet."
        />
      </div>
    </section>
  );
}

const TONE_BG = {
  lilac: "bg-[#f3d9fa]",
  sky: "bg-[#cfe0f7]",
  butter: "bg-[#ffe8a3]",
};

function LegendChip({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}

function StatusChip({ status }) {
  const tone =
    status === "active"
      ? "bg-emerald-100 text-emerald-700"
      : status === "suspended"
        ? "bg-red-100 text-red-700"
        : "bg-amber-100 text-amber-700";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tone}`}
    >
      {status}
    </span>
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

function DataTable({ title, headers, rows, empty }) {
  return (
    <article className="overflow-hidden rounded-[22px] bg-[#f7f9fc]">
      <h2 className="flex items-center gap-2 px-6 py-4 text-sm font-bold text-[#1b1f2a]">
        <Activity size={15} className="text-[#3f5f96]" />
        {title}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/60 text-[10px] uppercase tracking-widest text-slate-500">
            <tr>
              {headers.map((header) => (
                <th key={header} className="px-6 py-3 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-6 py-6 text-sm text-slate-500"
                >
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={index} className="border-t border-black/[0.05]">
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className="px-6 py-3 text-[#1b1f2a]"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}