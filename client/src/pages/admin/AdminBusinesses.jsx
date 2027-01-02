import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Building2, X, ChevronRight } from "lucide-react";

import { adminService } from "../../services/adminService.js";

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "suspended", label: "Suspended" },
];

export default function AdminBusinesses() {
  const { user: currentUser } = useOutletContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setError("");
    adminService
      .businesses({ q: query, status, page, limit: 20 })
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError("Unable to load businesses.");
      });
    return () => {
      active = false;
    };
  }, [query, status, page]);

  async function changeStatus(businessId, nextStatus) {
    try {
      await adminService.updateBusinessStatus(businessId, nextStatus);
      setData((current) => ({
        ...current,
        businesses: current.businesses.map((business) =>
          business._id === businessId
            ? { ...business, status: nextStatus }
            : business,
        ),
      }));
      setSelected((current) =>
        current && current._id === businessId
          ? { ...current, status: nextStatus }
          : current,
      );
    } catch {
      setError("Unable to update the business status.");
    }
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="grid gap-4">
        {/* Header */}
        <div className="rounded-[22px] bg-[#f7f9fc] px-6 py-5">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Businesses
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
            Customer workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review and manage every business on the platform.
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
              placeholder="Search businesses"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatus(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    status === tab.key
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

        {/* Table */}
        {!data && !error && (
          <p className="text-sm text-slate-500">Loading businesses…</p>
        )}

        {data && (
          <>
            <div className="overflow-hidden rounded-[22px] bg-[#f7f9fc]">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/60 text-[10px] uppercase tracking-widest text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Business</th>
                    <th className="px-6 py-3 font-semibold">Owner</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">Created</th>
                    <th className="px-6 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {data.businesses.map((business) => (
                    <tr
                      key={business._id}
                      className={`cursor-pointer border-t border-black/[0.05] transition hover:bg-white ${
                        selected?._id === business._id ? "bg-white" : ""
                      }`}
                      onClick={() => setSelected(business)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef3fb] text-[#3f5f96]">
                            <Building2 size={14} />
                          </span>
                          <span className="font-semibold text-[#1b1f2a]">
                            {business.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {business.createdBy?.email || "Unknown"}
                      </td>
                      <td className="px-6 py-4">
                        <StatusChip status={business.status} />
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(business.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <ChevronRight
                          size={16}
                          className="inline text-slate-400"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {data.businesses.length === 0 && (
                <p className="px-6 py-6 text-sm text-slate-500">
                  No businesses match this filter.
                </p>
              )}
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
                  Business
                </div>
                <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
                  {selected.name}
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
              <DetailRow label="Status">
                <StatusChip status={selected.status} />
              </DetailRow>
              <DetailRow label="Owner">
                <span className="text-[#1b1f2a]">
                  {selected.createdBy?.email || "Unknown"}
                </span>
              </DetailRow>
              <DetailRow label="Created">
                <span className="text-[#1b1f2a]">
                  {formatDate(selected.createdAt)}
                </span>
              </DetailRow>
            </div>

            <div className="mt-6">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Update status
              </div>
              <select
                className="mt-2 w-full rounded-2xl border-0 bg-white px-4 py-3 text-sm text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8] disabled:opacity-60"
                value={selected.status}
                disabled={currentUser.platformRole !== "platform_super_admin"}
                onChange={(event) =>
                  changeStatus(selected._id, event.target.value)
                }
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
              {currentUser.platformRole !== "platform_super_admin" && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Only super admins can change business status.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">
            Select a business row to see its details and update its status.
          </div>
        )}
      </aside>
    </section>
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

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(
    new Date(value),
  );
}