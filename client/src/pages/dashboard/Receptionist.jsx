import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, CircleDot, ArrowUpRight } from "lucide-react";

import { agentService } from "../../services/agentService.js";

const NAV_ITEMS = [
  ["overview", "/dashboard/receptionist", "Overview"],
  ["configuration", "/dashboard/receptionist/configuration", "Configuration"],
  ["voice", "/dashboard/receptionist/voice", "Voice"],
  ["knowledge", "/dashboard/receptionist/knowledge", "Knowledge"],
  ["instructions", "/dashboard/receptionist/instructions", "Instructions"],
  ["test", "/dashboard/receptionist/test", "Test call"],
];

export default function Receptionist() {
  const location = useLocation();
  const [agent, setAgent] = useState(null);
  const [knowledge, setKnowledge] = useState([]);
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  const section = useMemo(() => {
    const match = NAV_ITEMS.find(([, path]) => path === location.pathname);
    return match?.[0] || "overview";
  }, [location.pathname]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const agents = await agentService.list();
        if (!active) return;
        let current = agents[0];
        if (!current) {
          current = await agentService.create("AI Receptionist");
        }
        setAgent(current);
        const knowledgeData = await agentService.knowledge(current._id);
        if (!active) return;
        setKnowledge(knowledgeData.items || []);
        if (section === "overview") {
          setPreview(await agentService.preview(current._id));
        }
        setStatus("ready");
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError.response?.data?.error?.message ||
            "Unable to load the receptionist.",
        );
        setStatus("error");
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [section]);

  async function saveConfiguration(configuration) {
    setStatus("saving");
    setError("");
    try {
      const saved = await agentService.update(agent._id, configuration);
      setAgent(saved.agent);
      setStatus("ready");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to save the receptionist configuration.",
      );
      setStatus("error");
    }
  }

  async function saveKnowledge(items) {
    setStatus("saving");
    setError("");
    try {
      const saved = await agentService.saveKnowledge(agent._id, items);
      setKnowledge(saved.knowledge.items);
      setStatus("ready");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to save approved knowledge.",
      );
      setStatus("error");
    }
  }

  async function activate() {
    setStatus("saving");
    setError("");
    try {
      const saved = await agentService.activate(agent._id);
      setAgent(saved.agent);
      setStatus("ready");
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

  if (status === "error" && !agent) {
    return (
      <p
        role="alert"
        className="rounded-2xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-200"
      >
        {error}
      </p>
    );
  }

  return (
    <section className="grid gap-4">
      {/* Segmented pill tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-[22px] bg-[#f7f9fc] p-2">
        {NAV_ITEMS.map(([key, path, label]) => (
          <Link
            key={key}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              section === key
                ? "bg-[#1b1f2a] text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-black/[0.05] hover:text-[#1b1f2a]"
            }`}
            to={path}
          >
            {label}
          </Link>
        ))}
      </div>

      {section === "overview" && (
        <Overview
          agent={agent}
          preview={preview}
          onActivate={activate}
          disabled={status === "saving"}
        />
      )}
      {section === "configuration" && (
        <ConfigurationForm
          configuration={agent.configuration}
          onSave={saveConfiguration}
          disabled={status === "saving"}
        />
      )}
      {section === "voice" && (
        <VoiceForm
          configuration={agent.configuration}
          onSave={saveConfiguration}
          disabled={status === "saving"}
        />
      )}
      {section === "knowledge" && (
        <KnowledgeForm
          items={knowledge}
          onSave={saveKnowledge}
          disabled={status === "saving"}
        />
      )}
      {section === "instructions" && (
        <InstructionsForm
          configuration={agent.configuration}
          onSave={saveConfiguration}
          disabled={status === "saving"}
        />
      )}
      {section === "test" && (
        <TestCallPanel
          agent={agent}
          disabled={status === "saving"}
          onAgentUpdate={setAgent}
        />
      )}

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200"
        >
          {error}
        </p>
      )}
    </section>
  );
}

/* ---------- Overview ---------- */

function Overview({ agent, preview, onActivate, disabled }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-4">
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                AI receptionist
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
                {agent.configuration?.identity?.name || "AI Receptionist"}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Status:{" "}
                <strong
                  className={
                    agent.status === "active"
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }
                >
                  {agent.status}
                </strong>
              </p>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-full bg-[#ffd166] px-4 py-2 text-sm font-semibold text-[#1b1f2a] shadow-sm disabled:opacity-60"
              type="button"
              disabled={disabled}
              onClick={onActivate}
            >
              Attempt activation
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <StatusCard label="Configuration" ready={agent.configurationComplete} />
            <StatusCard label="Phone routing" ready={agent.routingReady} />
          </div>
        </div>

        {preview && (
          <div className="rounded-[22px] bg-[#f7f9fc] p-6">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Grounded preview
            </div>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-white p-4 text-sm text-[#1b1f2a] ring-1 ring-black/[0.05]">
              {preview.instructions}
            </pre>
          </div>
        )}
      </div>

      {/* Right: waveform-style detail panel (reference-inspired) */}
      <aside className="rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4 lg:self-start">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Voice preview
          </div>
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1b1f2a] ring-1 ring-black/[0.05]">
            1x
          </span>
        </div>
        <div className="mt-4 flex h-16 items-end gap-0.5 rounded-2xl bg-white px-3 py-3 ring-1 ring-black/[0.05]">
          {Array.from({ length: 40 }).map((_, i) => {
            const h = 20 + Math.abs(Math.sin(i * 0.7)) * 70;
            return (
              <span
                key={i}
                className="flex-1 rounded-full bg-[#cfe0f7]"
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-slate-400">
          <span>0:00</span>
          <span>0:30</span>
        </div>

        <div className="mt-5 space-y-2 text-sm">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]">
            <CircleDot size={14} className="text-[#3f5f96]" />
            <span className="text-slate-600">
              {agent.configuration?.identity?.voiceName || "Default voice"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]">
            <CircleDot size={14} className="text-[#3f5f96]" />
            <span className="text-slate-600">
              {agent.configuration?.identity?.language || "English"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]">
            <CircleDot size={14} className="text-[#3f5f96]" />
            <span className="text-slate-600">
              Style: {agent.configuration?.identity?.style || "professional"}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function StatusCard({ label, ready }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
      <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </div>
      <div
        className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
          ready
            ? "bg-emerald-100 text-emerald-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {ready ? <Check size={12} /> : null}
        {ready ? "Ready" : "Not ready"}
      </div>
    </div>
  );
}

/* ---------- Forms ---------- */

function ConfigurationForm({ configuration, onSave, disabled }) {
  const [form, setForm] = useState({
    identity: {
      name: configuration.identity?.name || "",
      language: configuration.identity?.language || "English",
      greeting: configuration.identity?.greeting || "",
      disclosure: configuration.identity?.disclosure || "",
      style: configuration.identity?.style || "professional",
      voiceName: configuration.identity?.voiceName || "",
    },
    businessContext: {
      description: configuration.businessContext?.description || "",
      services: (configuration.businessContext?.services || []).join(", "),
      serviceAreas: (configuration.businessContext?.serviceAreas || []).join(
        ", ",
      ),
    },
    requiredFields: (configuration.requiredFields || []).join(", "),
    prohibitedActions: (configuration.prohibitedActions || []).join(", "),
    escalation: configuration.escalation || {},
    bookingPolicy: configuration.bookingPolicy || {},
  });

  function submit(event) {
    event.preventDefault();
    onSave({
      ...form,
      businessContext: {
        description: form.businessContext.description,
        services: split(form.businessContext.services),
        serviceAreas: split(form.businessContext.serviceAreas),
      },
      requiredFields: split(form.requiredFields),
      prohibitedActions: split(form.prohibitedActions),
    });
  }

  return (
    <FormCard
      title="Receptionist configuration"
      onSubmit={submit}
      disabled={disabled}
    >
      <Input
        label="Receptionist name"
        value={form.identity.name}
        onChange={(name) =>
          setForm({ ...form, identity: { ...form.identity, name } })
        }
      />
      <Input
        label="Language"
        value={form.identity.language}
        onChange={(language) =>
          setForm({ ...form, identity: { ...form.identity, language } })
        }
      />
      <TextArea
        label="Greeting"
        value={form.identity.greeting}
        onChange={(greeting) =>
          setForm({ ...form, identity: { ...form.identity, greeting } })
        }
      />
      <TextArea
        label="AI disclosure"
        value={form.identity.disclosure}
        onChange={(disclosure) =>
          setForm({ ...form, identity: { ...form.identity, disclosure } })
        }
      />
      <TextArea
        label="Business context"
        value={form.businessContext.description}
        onChange={(description) =>
          setForm({
            ...form,
            businessContext: { ...form.businessContext, description },
          })
        }
      />
      <Input
        label="Services (comma separated)"
        value={form.businessContext.services}
        onChange={(services) =>
          setForm({
            ...form,
            businessContext: { ...form.businessContext, services },
          })
        }
      />
      <Input
        label="Service areas (comma separated)"
        value={form.businessContext.serviceAreas}
        onChange={(serviceAreas) =>
          setForm({
            ...form,
            businessContext: { ...form.businessContext, serviceAreas },
          })
        }
      />
      <Input
        label="Required fields (comma separated)"
        value={form.requiredFields}
        onChange={(requiredFields) => setForm({ ...form, requiredFields })}
      />
      <Input
        label="Prohibited actions (comma separated)"
        value={form.prohibitedActions}
        onChange={(prohibitedActions) =>
          setForm({ ...form, prohibitedActions })
        }
      />
    </FormCard>
  );
}

function VoiceForm({ configuration, onSave, disabled }) {
  const [form, setForm] = useState({
    language: configuration.identity?.language || "English",
    voiceName: configuration.identity?.voiceName || "",
    style: configuration.identity?.style || "professional",
  });

  function submit(event) {
    event.preventDefault();
    onSave({
      ...configuration,
      identity: {
        ...configuration.identity,
        ...form,
      },
    });
  }

  return (
    <FormCard title="Voice and style" onSubmit={submit} disabled={disabled}>
      <Input
        label="Language"
        value={form.language}
        onChange={(language) => setForm({ ...form, language })}
      />
      <Input
        label="Voice name"
        value={form.voiceName}
        onChange={(voiceName) => setForm({ ...form, voiceName })}
      />
      <Select
        label="Communication style"
        value={form.style}
        options={["professional", "friendly", "concise"]}
        onChange={(style) => setForm({ ...form, style })}
      />
    </FormCard>
  );
}

function KnowledgeForm({ items, onSave, disabled }) {
  const [form, setForm] = useState(
    items.map((item) => ({
      type: item.type,
      title: item.title,
      content: item.content,
      status: item.status,
      amountMinor: item.amountMinor ?? "",
      currency: item.currency || "USD",
      source: item.source || "",
    })),
  );

  function addItem() {
    setForm([
      ...form,
      {
        type: "service",
        title: "",
        content: "",
        status: "draft",
        amountMinor: "",
        currency: "USD",
        source: "",
      },
    ]);
  }

  function update(index, field, value) {
    setForm(
      form.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function submit(event) {
    event.preventDefault();
    onSave(
      form.map((item) => ({
        ...item,
        amountMinor:
          item.type === "price" && item.amountMinor !== ""
            ? Number(item.amountMinor)
            : null,
      })),
    );
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="rounded-[22px] bg-[#f7f9fc] p-6">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Approved knowledge
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
          Knowledge base
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Only approved items are included in the grounded preview.
        </p>
      </div>

      <div className="grid gap-3">
        {form.map((item, index) => (
          <div
            className="rounded-[22px] bg-[#f7f9fc] p-5"
            key={index}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Type"
                value={item.type}
                options={["service", "faq", "policy", "price", "hours", "area"]}
                onChange={(value) => update(index, "type", value)}
              />
              <Select
                label="Status"
                value={item.status}
                options={["draft", "approved"]}
                onChange={(value) => update(index, "status", value)}
              />
            </div>
            <div className="mt-3 space-y-3">
              <Input
                label="Title"
                value={item.title}
                onChange={(value) => update(index, "title", value)}
              />
              <TextArea
                label="Approved content"
                value={item.content}
                onChange={(value) => update(index, "content", value)}
              />
              {item.type === "price" && (
                <Input
                  label="Amount in minor units"
                  value={item.amountMinor}
                  onChange={(value) => update(index, "amountMinor", value)}
                />
              )}
              <Input
                label="Source"
                value={item.source}
                onChange={(value) => update(index, "source", value)}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1b1f2a] ring-1 ring-black/[0.08]"
          type="button"
          onClick={addItem}
        >
          Add knowledge item
        </button>
        <SaveButton disabled={disabled} />
      </div>
    </form>
  );
}

function InstructionsForm({ configuration, onSave, disabled }) {
  const [form, setForm] = useState({
    escalation: configuration.escalation || {},
    bookingPolicy: configuration.bookingPolicy || {},
  });

  function submit(event) {
    event.preventDefault();
    onSave({ ...configuration, ...form });
  }

  return (
    <FormCard
      title="Escalation and booking policy"
      onSubmit={submit}
      disabled={disabled}
    >
      <TextArea
        label="Fallback message"
        value={form.escalation.fallbackMessage || ""}
        onChange={(fallbackMessage) =>
          setForm({
            ...form,
            escalation: { ...form.escalation, fallbackMessage },
          })
        }
      />
      <Select
        label="Booking policy"
        value={form.bookingPolicy.mode || "disabled"}
        options={["disabled", "availability_only", "confirm_after_backend"]}
        onChange={(mode) =>
          setForm({
            ...form,
            bookingPolicy: { ...form.bookingPolicy, mode },
          })
        }
      />
    </FormCard>
  );
}

function TestCallPanel({ agent, disabled, onAgentUpdate }) {
  const [destination, setDestination] = useState("");
  const [testCall, setTestCall] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function syncAssistant() {
    setBusy(true);
    setMessage("");
    try {
      const result = await agentService.sync(agent._id);
      onAgentUpdate(result.agent);
      setMessage("Receptionist synced with Vapi.");
    } catch (error) {
      setMessage(
        error.response?.data?.error?.message ||
          "Could not sync the receptionist.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function startCall(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result = await agentService.startTestCall(agent._id, destination);
      setTestCall(result.testCall);
      setMessage(
        "Test call requested. The provider may take a moment to connect.",
      );
    } catch (error) {
      setMessage(
        error.response?.data?.error?.message ||
          "Could not start the test call.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function refreshCall() {
    if (!testCall) return;
    setBusy(true);
    setMessage("");
    try {
      const updated = await agentService.refreshTestCall(
        agent._id,
        testCall._id,
      );
      setTestCall(updated);
      setMessage(
        updated.status === "completed"
          ? "The provider reports that the test call ended."
          : "Test call status updated.",
      );
    } catch (error) {
      setMessage(
        error.response?.data?.error?.message ||
          "Could not refresh the test call status.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="rounded-[22px] bg-[#f7f9fc] p-6">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Test call
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
          Test your receptionist
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sync the saved configuration, then ask Vapi to call a US phone you can
          answer.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
          <span className="text-sm text-slate-600">
            Provider assistant:{" "}
            <strong
              className={
                agent.provider?.assistantId
                  ? "text-emerald-700"
                  : "text-amber-700"
              }
            >
              {agent.provider?.assistantId ? "synced" : "not synced"}
            </strong>
          </span>
          <button
            className="ml-auto rounded-full bg-[#1b1f2a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            type="button"
            onClick={syncAssistant}
            disabled={disabled || busy || !agent.configurationComplete}
          >
            {busy ? "Working…" : "Sync receptionist"}
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={startCall}>
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
              Your US phone number
            </span>
            <input
              className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 123 4567"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              required
            />
          </label>
          <button
            className="rounded-2xl bg-[#ffd166] px-5 py-3 font-semibold text-[#1b1f2a] shadow-sm disabled:opacity-60"
            type="submit"
            disabled={disabled || busy || !agent.provider?.assistantId}
          >
            Start test call
          </button>
        </form>

        {testCall && (
          <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
            <p className="text-sm">
              Test call status:{" "}
              <strong className="text-[#1b1f2a]">{testCall.status}</strong>
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Destination ending in {testCall.destinationLast4}
            </p>
            {!["completed", "failed"].includes(testCall.status) && (
              <button
                className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1b1f2a] ring-1 ring-black/[0.08]"
                type="button"
                disabled={busy}
                onClick={refreshCall}
              >
                Refresh status
              </button>
            )}
          </div>
        )}

        {message && (
          <p
            className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {message}
          </p>
        )}
      </div>

      {/* Waveform detail card */}
      <aside className="rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4 lg:self-start">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Call preview
        </div>
        <div className="mt-4 flex h-16 items-end gap-0.5 rounded-2xl bg-white px-3 py-3 ring-1 ring-black/[0.05]">
          {Array.from({ length: 32 }).map((_, i) => {
            const h = 15 + Math.abs(Math.cos(i * 0.9)) * 75;
            return (
              <span
                key={i}
                className="flex-1 rounded-full bg-[#ffe8a3]"
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Waveform is illustrative. Real recordings appear here once a test
          call completes.
        </p>
      </aside>
    </div>
  );
}

function FormCard({ title, onSubmit, disabled, children }) {
  return (
    <form className="grid gap-4 lg:grid-cols-[1fr_280px]" onSubmit={onSubmit}>
      <div className="rounded-[22px] bg-[#f7f9fc] p-6 sm:p-8">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Receptionist
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
          {title}
        </h1>
        <div className="mt-6 space-y-5">{children}</div>
        <div className="mt-8">
          <SaveButton disabled={disabled} />
        </div>
      </div>

      <aside className="hidden rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4 lg:block lg:self-start">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          Tip
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Changes are saved to your receptionist configuration and are used in
          the grounded preview immediately after saving.
        </p>
      </aside>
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
        className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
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
        className="min-h-28 w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
        {label}
      </span>
      <select
        className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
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
      Save configuration
    </button>
  );
}

function split(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}