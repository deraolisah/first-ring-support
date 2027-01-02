import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  PhoneCall,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Check,
} from "lucide-react";

import { useBusiness } from "../../contexts/useBusiness.js";

const STEP_LABELS = [
  ["businessProfile", "Profile"],
  ["hours", "Hours"],
  ["knowledge", "Knowledge"],
  ["receptionist", "Receptionist"],
  ["phone", "Phone"],
  ["jobber", "Jobber"],
  ["testCall", "Test call"],
];

export default function AppOverview() {
  const navigate = useNavigate();
  const { activeBusiness, create, loading, error } = useBusiness();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await create({ name });
      navigate("/dashboard/onboarding");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4">
        <div className="h-32 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-[22px] bg-[#f7f9fc]"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
      </div>
    );
  }

  if (!activeBusiness) {
    return (
      <section className="grid gap-4">
        <div className="rounded-[22px] bg-[#f7f9fc] p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#f3d9fa] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#7a3d9a]">
            <Sparkles size={12} />
            Getting started
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1b1f2a]">
            Create your AI workspace
          </h1>
          <p className="mt-3 max-w-lg text-slate-500">
            One workspace configures your AI receptionist, knowledge base, and
            phone routing.
          </p>

          <form className="mt-8 max-w-xl space-y-4" onSubmit={handleCreate}>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
                Business name
              </span>
              <input
                className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] transition focus:ring-2 focus:ring-[#9db8e8]"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Acme Home Services"
              />
            </label>
            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
                {error}
              </p>
            )}
            <button
              className="inline-flex items-center gap-2 rounded-2xl bg-[#1b1f2a] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#2a3040] disabled:opacity-60"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Creating…" : "Create workspace"}
              <ArrowUpRight size={16} />
            </button>
          </form>
        </div>
      </section>
    );
  }

  const progress = activeBusiness.onboardingProgress || {};
  const activated = !!progress.activated;
  const completedSteps = STEP_LABELS.filter(([k]) => progress[k]).length;

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Left column */}
      <div className="grid gap-4">
        {/* Greeting */}
        <div className="rounded-[22px] bg-[#f7f9fc] px-6 py-5">
          <h1 className="text-2xl font-bold tracking-tight text-[#1b1f2a]">
            Hi, {activeBusiness.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {activated
              ? "Your AI receptionist is live and answering calls."
              : "Finish setup to bring your AI receptionist online."}
          </p>
        </div>

        {/* Pastel "Check" stat cards */}
        <div className="grid gap-3 sm:grid-cols-3">
          <ToneCard
            tone="lilac"
            label="Calls answered"
            value="0"
            action="Check"
            actionTo="/dashboard/receptionist/test"
          />
          <ToneCard
            tone="sky"
            label="Setup steps"
            value={`${completedSteps}/7`}
            action="Check"
            actionTo="/dashboard/onboarding"
          />
          <ToneCard
            tone="butter"
            label="Account status"
            value={activated ? "Active" : "Pending"}
            action="Check"
            actionTo="/dashboard/onboarding"
          />
        </div>

        {/* Setup timeline "chart" card */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Onboarding
              </div>
              <h2 className="text-lg font-bold tracking-tight text-[#1b1f2a]">
                Setup progress
              </h2>
            </div>
            <Link
              to="/dashboard/onboarding"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#1b1f2a] shadow-sm ring-1 ring-black/[0.06]"
            >
              Continue setup
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="mt-6 flex items-end gap-2 overflow-x-auto pb-1 sm:gap-3">
            {STEP_LABELS.map(([key, label], index) => {
              const done = !!progress[key];
              const current = !done && index === completedSteps;
              const height = done ? "h-24" : current ? "h-16" : "h-10";
              return (
                <div
                  key={key}
                  className="flex min-w-[52px] flex-1 flex-col items-center gap-2"
                >
                  <div
                    className={`w-full rounded-full transition-all ${
                      done
                        ? "bg-[#ffd166]"
                        : current
                          ? "bg-[#cfe0f7]"
                          : "bg-[#e6ecf5]"
                    } ${height}`}
                  />
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      done
                        ? "text-[#1b1f2a]"
                        : current
                          ? "text-[#3f5f96]"
                          : "text-slate-400"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          {!activated && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-black/[0.04]">
              <CheckCircle2 size={16} className="text-[#3f5f96]" />
              <span>
                {completedSteps} of {STEP_LABELS.length} steps complete. Finish
                the rest to activate your receptionist.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right detail panel */}
      <aside className="rounded-[22px] bg-[#f7f9fc] p-6">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </div>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
          {activeBusiness.name}
        </h2>

        <div className="mt-4 space-y-2">
          <PanelRow
            icon={<PhoneCall size={15} />}
            label="Receptionist"
            value={activated ? "Live" : "Setup"}
            ok={activated}
          />
          <PanelRow
            icon={<CheckCircle2 size={15} />}
            label="Knowledge base"
            value={progress.knowledge ? "Ready" : "Empty"}
            ok={!!progress.knowledge}
          />
          <PanelRow
            icon={<ShieldCheck size={15} />}
            label="Phone routing"
            value={progress.phone ? "Connected" : "Not set"}
            ok={!!progress.phone}
          />
        </div>

        <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-black/[0.04]">
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Next up
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {activated
              ? "Your receptionist is answering. Monitor calls and refine knowledge."
              : "Complete the remaining setup steps to activate your receptionist."}
          </p>
          <Link
            to={activated ? "/dashboard/receptionist" : "/dashboard/onboarding"}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ffd166] px-3 py-1.5 text-xs font-semibold text-[#1b1f2a]"
          >
            {activated ? "Open receptionist" : "Continue setup"}
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </aside>
    </section>
  );
}

const TONE_STYLES = {
  lilac: "bg-[#f3d9fa]",
  sky: "bg-[#cfe0f7]",
  butter: "bg-[#ffe8a3]",
};

function ToneCard({ tone, label, value, action, actionTo }) {
  return (
    <div className={`rounded-[22px] p-5 ${TONE_STYLES[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-[#1b1f2a]/70">{label}</div>
        <Link
          to={actionTo}
          className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1b1f2a]"
        >
          {action}
        </Link>
      </div>
      <div className="mt-3 text-3xl font-bold tracking-tight text-[#1b1f2a]">
        {value}
      </div>
    </div>
  );
}

function PanelRow({ icon, label, value, ok }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-black/[0.04]">
      <span className="flex items-center gap-2 text-sm font-medium text-[#1b1f2a]">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#eef3fb] text-[#3f5f96]">
          {icon}
        </span>
        {label}
      </span>
      <span
        className={`text-xs font-semibold ${
          ok ? "text-emerald-700" : "text-amber-700"
        }`}
      >
        {value}
      </span>
    </div>
  );
}