import { useEffect, useState } from "react";
import { Check, ArrowUpRight } from "lucide-react";

import { useBusiness } from "../../contexts/useBusiness.js";
import { businessService } from "../../services/businessService.js";

const STEPS = [
  "businessProfile",
  "hours",
  "knowledge",
  "receptionist",
  "phone",
  "jobber",
  "testCall",
];

export default function Onboarding() {
  const { activeBusiness, refresh } = useBusiness();
  const [draft, setDraft] = useState({});
  const [progress, setProgress] = useState({});
  const [stepIndex, setStepIndex] = useState(0);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    businessService
      .onboarding()
      .then((data) => {
        if (!active) return;
        setDraft(data.draft || {});
        setProgress(data.progress || {});
        const firstIncomplete = STEPS.findIndex(
          (step) => !data.progress?.[step],
        );
        setStepIndex(firstIncomplete < 0 ? STEPS.length - 1 : firstIncomplete);
        setStatus("ready");
      })
      .catch(() => {
        if (active) {
          setError("Unable to load onboarding.");
          setStatus("error");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const step = STEPS[stepIndex];

  async function saveStep(value) {
    setError("");
    setStatus("saving");
    try {
      const data = await businessService.saveOnboardingStep(step, value);
      setDraft(data.draft);
      setProgress(data.progress);
      setStatus("ready");
      if (stepIndex < STEPS.length - 1) {
        setStepIndex((current) => current + 1);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to save this setup step.",
      );
      setStatus("error");
    }
  }

  async function activate() {
    setStatus("saving");
    setError("");
    try {
      await businessService.activateOnboarding();
      await refresh();
      setStatus("activated");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Activation is not available yet.",
      );
      setStatus("ready");
    }
  }

  if (status === "loading") {
    return (
      <div className="grid gap-4">
        <div className="h-12 w-2/3 animate-pulse rounded-full bg-[#f7f9fc]" />
        <div className="h-64 animate-pulse rounded-[22px] bg-[#f7f9fc]" />
      </div>
    );
  }

  if (status === "activated") {
    return (
      <section className="rounded-[22px] bg-[#f7f9fc] p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-emerald-700 ring-1 ring-emerald-200">
          <Check size={12} />
          Activated
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1b1f2a]">
          Workspace activated
        </h1>
        <p className="mt-3 max-w-lg text-slate-500">
          Your workspace setup is complete and your AI receptionist is now live.
        </p>
      </section>
    );
  }

  const completedSteps = STEPS.filter((s) => progress?.[s]).length;

  return (
    <section className="grid gap-4 lg:grid-cols-[280px_1fr]">
      {/* Side summary */}
      <aside className="rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4 lg:self-start">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Profile setup
        </div>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
          {STEP_TITLES[step]}
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {STEP_DESCRIPTIONS[step]}
        </p>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Progress</span>
            <span>
              {completedSteps}/{STEPS.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e6ecf5]">
            <div
              className="h-full rounded-full bg-[#3f5f96] transition-all"
              style={{
                width: `${(completedSteps / STEPS.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </aside>

      <div className="grid gap-4">
        {/* Step pills */}
        <div className="flex flex-wrap items-center gap-2 rounded-[22px] bg-[#f7f9fc] p-3">
          {STEPS.map((s, i) => {
            const done = !!progress?.[s];
            const isCurrent = i === stepIndex;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStepIndex(i)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isCurrent
                    ? "bg-[#1b1f2a] text-white shadow-sm"
                    : done
                      ? "bg-[#cfe0f7] text-[#2f4a7a]"
                      : "bg-white text-slate-500 ring-1 ring-black/[0.05] hover:text-[#1b1f2a]"
                }`}
              >
                {done && !isCurrent && <Check size={12} />}
                {i+1}. {" "}
                {STEP_TITLES[s]}
              </button>
            );
          })}
        </div>

        {/* Form card */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6 sm:p-8">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Step {stepIndex + 1} of {STEPS.length}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
            {STEP_TITLES[step]}
          </h1>
          <p className="mt-2 text-slate-500">{STEP_DESCRIPTIONS[step]}</p>

          {step === "businessProfile" && (
            <BusinessProfileForm
              initial={draft.businessProfile || {}}
              onSave={saveStep}
              disabled={status === "saving"}
            />
          )}
          {step === "hours" && (
            <HoursForm
              initial={draft.hours || {}}
              onSave={(hours) => saveStep(hours)}
              disabled={status === "saving"}
            />
          )}
          {step === "knowledge" && (
            <KnowledgeForm
              initial={draft.knowledge || {}}
              onSave={saveStep}
              disabled={status === "saving"}
            />
          )}
          {step === "receptionist" && (
            <ReceptionistForm
              initial={draft.receptionist || {}}
              onSave={saveStep}
              disabled={status === "saving"}
            />
          )}
          {step === "phone" && (
            <PhoneForm
              initial={draft.phone || {}}
              onSave={saveStep}
              disabled={status === "saving"}
            />
          )}
          {step === "jobber" && (
            <JobberForm
              initial={draft.jobber || {}}
              onSave={saveStep}
              disabled={status === "saving"}
            />
          )}
          {step === "testCall" && (
            <TestCallStep
              onSave={(value) => saveStep(value)}
              disabled={status === "saving"}
            />
          )}

          {error && (
            <p className="mt-5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
              {error}
            </p>
          )}
          {progress.testCall && (
            <div className="mt-8 rounded-[22px] bg-[#ffe8a3] p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[#1b1f2a]">
                    All steps complete
                  </div>
                  <p className="mt-1 text-sm text-[#1b1f2a]/70">
                    Activate your workspace to bring the AI receptionist online.
                  </p>
                </div>
                <button
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1b1f2a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a3040]"
                  type="button"
                  onClick={activate}
                >
                  Activate
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          )}
          {activeBusiness?.onboardingProgress?.activated && (
            <p className="mt-6 text-sm text-emerald-700">
              This workspace is already active.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

const STEP_TITLES = {
  businessProfile: "Business profile",
  hours: "Operating hours",
  knowledge: "Approved knowledge",
  receptionist: "Receptionist identity",
  phone: "Phone setup",
  jobber: "Jobber connection",
  testCall: "Test call",
};

const STEP_DESCRIPTIONS = {
  businessProfile: "Add the business details the receptionist should use.",
  hours: "Define the hours for normal and after-hours routing.",
  knowledge: "Add approved services, FAQs, policies, and prices.",
  receptionist: "Choose the identity, greeting, and communication style.",
  phone: "Select how this workspace will receive calls.",
  jobber: "Connect Jobber now or skip this integration.",
  testCall: "A provider-authorized test call is required before activation.",
};

// --- Forms (logic unchanged; only input/radio styling refreshed) ---

function BusinessProfileForm({ initial, onSave, disabled }) {
  const [form, setForm] = useState({
    name: initial.name || "",
    timezone: initial.timezone || "America/New_York",
    address: initial.address || {},
    serviceAreas: (initial.serviceAreas || []).join(", "),
  });

  function submit(event) {
    event.preventDefault();
    onSave({
      name: form.name,
      timezone: form.timezone,
      address: form.address,
      serviceAreas: form.serviceAreas
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    });
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={submit}>
      <Input
        label="Business name"
        value={form.name}
        onChange={(name) => setForm({ ...form, name })}
      />
      <Input
        label="IANA timezone"
        value={form.timezone}
        onChange={(timezone) => setForm({ ...form, timezone })}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="City"
          value={form.address.city || ""}
          onChange={(city) =>
            setForm({ ...form, address: { ...form.address, city } })
          }
        />
        <Input
          label="State"
          value={form.address.state || ""}
          onChange={(state) =>
            setForm({ ...form, address: { ...form.address, state } })
          }
        />
      </div>
      <Input
        label="Service areas (comma separated)"
        value={form.serviceAreas}
        onChange={(serviceAreas) => setForm({ ...form, serviceAreas })}
      />
      <SaveButton disabled={disabled} />
    </form>
  );
}

function HoursForm({ initial, onSave, disabled }) {
  const [hours, setHours] = useState(
    initial.operatingHours?.length > 0
      ? initial.operatingHours
      : [{ day: "monday", open: "08:00", close: "17:00", closed: false }],
  );
  const [holidayDates, setHolidayDates] = useState(
    (initial.holidays || []).map((holiday) => holiday.date).join(", "),
  );

  function submit(event) {
    event.preventDefault();
    onSave({
      operatingHours: hours,
      holidays: holidayDates
        .split(",")
        .map((date) => date.trim())
        .filter(Boolean)
        .map((date) => ({ date, reason: "Holiday" })),
    });
  }

  return (
    <form className="mt-8 space-y-4" onSubmit={submit}>
      {hours.map((entry, index) => (
        <div
          className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.05] sm:grid-cols-3"
          key={entry.day}
        >
          <Input
            label="Day"
            value={entry.day}
            onChange={(day) =>
              setHours(
                hours.map((item, i) =>
                  i === index ? { ...item, day } : item,
                ),
              )
            }
          />
          <Input
            label="Open"
            value={entry.open}
            onChange={(open) =>
              setHours(
                hours.map((item, i) =>
                  i === index ? { ...item, open } : item,
                ),
              )
            }
          />
          <Input
            label="Close"
            value={entry.close}
            onChange={(close) =>
              setHours(
                hours.map((item, i) =>
                  i === index ? { ...item, close } : item,
                ),
              )
            }
          />
        </div>
      ))}
      <Input
        label="Holiday dates (comma separated YYYY-MM-DD)"
        value={holidayDates}
        onChange={setHolidayDates}
      />
      <SaveButton disabled={disabled} />
    </form>
  );
}

function KnowledgeForm({ initial, onSave, disabled }) {
  const [form, setForm] = useState({
    services: (initial.services || []).join(", "),
    faqs: (initial.faqs || [])
      .map((faq) => `${faq.question}|${faq.answer}`)
      .join("\n"),
    policies: (initial.policies || [])
      .map((policy) => `${policy.name}|${policy.content}`)
      .join("\n"),
    prices: (initial.prices || [])
      .map((price) => `${price.service}:${price.amount}`)
      .join("\n"),
  });

  function submit(event) {
    event.preventDefault();
    onSave({
      services: form.services
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      faqs: form.faqs
        .split("\n")
        .map((item) => item.split("|"))
        .filter(([q, a]) => q?.trim() && a?.trim())
        .map(([question, answer]) => ({
          question: question.trim(),
          answer: answer.trim(),
        })),
      policies: form.policies
        .split("\n")
        .map((item) => item.split("|"))
        .filter(([n, c]) => n?.trim() && c?.trim())
        .map(([name, content]) => ({
          name: name.trim(),
          content: content.trim(),
        })),
      prices: form.prices
        .split("\n")
        .map((item) => item.split(":"))
        .filter(([s, a]) => s?.trim() && a?.trim())
        .map(([service, amount]) => ({
          service: service.trim(),
          amount: Number(amount),
          currency: "USD",
        })),
    });
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={submit}>
      <Input
        label="Approved services (comma separated)"
        value={form.services}
        onChange={(services) => setForm({ ...form, services })}
      />
      <TextArea
        label="FAQs (question|answer, one per line)"
        value={form.faqs}
        onChange={(faqs) => setForm({ ...form, faqs })}
      />
      <TextArea
        label="Policies (name|content, one per line)"
        value={form.policies}
        onChange={(policies) => setForm({ ...form, policies })}
      />
      <TextArea
        label="Prices (service:amount, one per line)"
        value={form.prices}
        onChange={(prices) => setForm({ ...form, prices })}
      />
      <SaveButton disabled={disabled} />
    </form>
  );
}

function ReceptionistForm({ initial, onSave, disabled }) {
  const [form, setForm] = useState({
    identity: initial.identity || "",
    greeting: initial.greeting || "",
    style: initial.style || "professional",
  });
  function submit(event) {
    event.preventDefault();
    onSave(form);
  }
  return (
    <form className="mt-8 space-y-5" onSubmit={submit}>
      <Input
        label="Receptionist identity"
        value={form.identity}
        onChange={(identity) => setForm({ ...form, identity })}
      />
      <Input
        label="Greeting"
        value={form.greeting}
        onChange={(greeting) => setForm({ ...form, greeting })}
      />
      <Input
        label="Style"
        value={form.style}
        onChange={(style) => setForm({ ...form, style })}
      />
      <SaveButton disabled={disabled} />
    </form>
  );
}

function PhoneForm({ initial, onSave, disabled }) {
  const [path, setPath] = useState(initial.path || "");
  function submit(event) {
    event.preventDefault();
    onSave({ path });
  }
  return (
    <form className="mt-8 space-y-3" onSubmit={submit}>
      {[
        ["new_number", "Provision a new US number"],
        ["forward_existing", "Forward an existing number"],
        ["port_existing", "Port an existing number"],
      ].map(([value, label]) => (
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-2xl p-4 ring-1 transition ${
            path === value
              ? "bg-[#cfe0f7]/60 ring-[#9db8e8]"
              : "bg-white ring-black/[0.05] hover:ring-black/[0.1]"
          }`}
          key={value}
        >
          <input
            type="radio"
            className="accent-[#3f5f96]"
            value={value}
            checked={path === value}
            onChange={() => setPath(value)}
          />
          <span className="text-sm font-medium text-[#1b1f2a]">{label}</span>
        </label>
      ))}
      <SaveButton disabled={disabled || !path} />
    </form>
  );
}

function JobberForm({ initial, onSave, disabled }) {
  const [choice, setChoice] = useState(initial.choice || "");
  function submit(event) {
    event.preventDefault();
    onSave({ choice });
  }
  return (
    <form className="mt-8 space-y-3" onSubmit={submit}>
      {[
        ["connect", "Connect Jobber"],
        ["skip", "Skip for now"],
      ].map(([value, label]) => (
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-2xl p-4 ring-1 transition ${
            choice === value
              ? "bg-[#cfe0f7]/60 ring-[#9db8e8]"
              : "bg-white ring-black/[0.05] hover:ring-black/[0.1]"
          }`}
          key={value}
        >
          <input
            type="radio"
            className="accent-[#3f5f96]"
            value={value}
            checked={choice === value}
            onChange={() => setChoice(value)}
          />
          <span className="text-sm font-medium text-[#1b1f2a]">{label}</span>
        </label>
      ))}
      <SaveButton disabled={disabled || !choice} />
    </form>
  );
}

function TestCallStep({ onSave, disabled }) {
  function submit(event) {
    event.preventDefault();
    onSave({ status: "blocked" });
  }
  return (
    <form className="mt-8" onSubmit={submit}>
      <div className="rounded-2xl bg-[#ffe8a3] p-5 text-sm text-[#1b1f2a]">
        Test-call execution requires the voice/telephony provider slice. This
        setup step will remain blocked and cannot activate the workspace.
      </div>
      <button
        className="mt-5 rounded-2xl bg-[#1b1f2a] px-5 py-3 font-semibold text-white disabled:opacity-60"
        type="submit"
        disabled={disabled}
      >
        Mark provider setup required
      </button>
    </form>
  );
}

function Input({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </span>
      <input
        className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] transition focus:ring-2 focus:ring-[#9db8e8]"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextArea({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </span>
      <textarea
        className="min-h-28 w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] transition focus:ring-2 focus:ring-[#9db8e8]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function SaveButton({ disabled }) {
  return (
    <button
      className="rounded-2xl bg-[#1b1f2a] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#2a3040] disabled:opacity-60"
      type="submit"
      disabled={disabled}
    >
      Save and continue
    </button>
  );
}