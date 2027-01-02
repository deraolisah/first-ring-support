import { useCallback, useEffect, useState } from "react";
import { Phone, Search, RefreshCw } from "lucide-react";

import { agentService } from "../../services/agentService.js";
import { phoneNumberService } from "../../services/phoneNumberService.js";

const STATUS_TONES = {
  active: "bg-emerald-100 text-emerald-700",
  purchasing: "bg-amber-100 text-amber-700",
  test_reported: "bg-blue-100 text-blue-700",
  error: "bg-red-100 text-red-700",
};

export default function PhoneNumbers() {
  const [agents, setAgents] = useState([]);
  const [phoneNumbers, setPhoneNumbers] = useState([]);
  const [forwardingSetups, setForwardingSetups] = useState([]);
  const [available, setAvailable] = useState([]);
  const [areaCode, setAreaCode] = useState("");
  const [agentId, setAgentId] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [numbers, receptionistList, setups] = await Promise.all([
        phoneNumberService.list(),
        agentService.list(),
        phoneNumberService.forwardingSetups(),
      ]);
      setPhoneNumbers(numbers);
      setForwardingSetups(setups);
      setAgents(receptionistList);
      setAgentId((current) => current || receptionistList[0]?._id || "");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to load phone setup.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function search(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusyId("search");
    try {
      setAvailable(await phoneNumberService.search(areaCode));
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Phone number search failed.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function purchase(phoneNumberId) {
    setError("");
    setNotice("");
    setBusyId(phoneNumberId);
    try {
      const result = await phoneNumberService.purchase(phoneNumberId, agentId);
      setNotice(
        result.phoneNumber.status === "active"
          ? "Number connected to your receptionist."
          : "Purchase submitted. Refresh status while Vapi finishes connecting the number.",
      );
      await load();
      setAvailable((current) =>
        current.filter((item) => item._id !== phoneNumberId),
      );
    } catch (requestError) {
      const message =
        requestError.response?.data?.error?.message ||
        "Number purchase could not be completed.";
      await load();
      setError(message);
    } finally {
      setBusyId("");
    }
  }

  async function refresh(number) {
    setBusyId(number._id);
    setError("");
    try {
      const updated = await phoneNumberService.refresh(number._id);
      setPhoneNumbers((current) =>
        current.map((item) => (item._id === updated._id ? updated : item)),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to refresh number status.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function retryImport(number) {
    setBusyId(number._id);
    setError("");
    try {
      await phoneNumberService.retryImport(number._id);
      await load();
      setNotice("Vapi import retry submitted.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to reconnect this number.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function startForwarding(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError("");
    setNotice("");
    setBusyId("forwarding");
    try {
      const result = await phoneNumberService.startForwarding(
        formData.get("sourceNumber"),
        formData.get("targetPhoneNumberId"),
        formData.get("carrierName"),
      );
      setForwardingSetups((current) => [
        result.connectionRequest,
        ...current.filter((item) => item._id !== result.connectionRequest._id),
      ]);
      setNotice("Forwarding checklist created. Follow your carrier’s steps, then place a test call.");
      form.reset();
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || "Unable to start the forwarding checklist.");
    } finally { setBusyId(""); }
  }

  async function updateForwarding(request, key, value) {
    setBusyId(request._id);
    setError("");
    try {
      const result = await phoneNumberService.updateForwardingChecklist(request._id, { [key]: value });
      setForwardingSetups((current) => current.map((item) => item._id === result.connectionRequest._id ? result.connectionRequest : item));
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || "Unable to update the forwarding checklist.");
    } finally { setBusyId(""); }
  }

  async function reportForwardingTest(request, outcome) {
    setBusyId(request._id);
    setError("");
    try {
      const result = await phoneNumberService.reportForwardingTest(request._id, outcome);
      setForwardingSetups((current) => current.map((item) => item._id === result.connectionRequest._id ? result.connectionRequest : item));
      setNotice(outcome === "heard_receptionist" ? "Your test result is saved as business-reported. Carrier event confirmation will be added with call webhooks." : "Test result saved. Check your carrier forwarding settings and try again.");
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || "Unable to save the forwarding test result.");
    } finally { setBusyId(""); }
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-4">
        {/* Header */}
        <div className="rounded-[22px] bg-[#f7f9fc] px-6 py-5">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Phone setup
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1b1f2a]">
            Phone numbers
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Search Twilio's live US inventory, then connect a selected number to
            a synced receptionist through Vapi.
          </p>
        </div>

        {error && (
          <p
            className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200"
            role="status"
          >
            {notice}
          </p>
        )}

        {/* Find a new number */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <h2 className="text-lg font-bold tracking-tight text-[#1b1f2a]">
            Find a new number
          </h2>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={search}
          >
            <label className="block flex-1">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
                US area code (optional)
              </span>
              <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-black/[0.06]">
                <Search size={15} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent text-base text-[#1b1f2a] outline-none"
                  inputMode="numeric"
                  maxLength={3}
                  pattern="[0-9]{3}"
                  placeholder="312"
                  value={areaCode}
                  onChange={(event) =>
                    setAreaCode(event.target.value.replace(/\D/g, ""))
                  }
                />
              </div>
            </label>
            <button
              className="rounded-2xl bg-[#1b1f2a] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#2a3040] disabled:opacity-60"
              type="submit"
              disabled={busyId === "search"}
            >
              {busyId === "search" ? "Searching…" : "Search available numbers"}
            </button>
          </form>

          {agents.length > 0 && (
            <label className="mt-4 block max-w-xl">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
                Connect to receptionist
              </span>
              <select
                className="w-full rounded-2xl border border-transparent bg-white px-4 py-3 text-base text-[#1b1f2a] shadow-sm outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-[#9db8e8]"
                value={agentId}
                onChange={(event) => setAgentId(event.target.value)}
              >
                {agents.map((agent) => (
                  <option key={agent._id} value={agent._id}>
                    {agent.name} —{" "}
                    {agent.provider?.assistantId ? "synced" : "needs sync"}
                  </option>
                ))}
              </select>
            </label>
          )}

          {available.length > 0 ? (
            <ul className="mt-5 space-y-2">
              {available.map((number) => (
                <li
                  key={number._id}
                  className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.05] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="flex items-center gap-2 font-bold text-[#1b1f2a]">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-[#cfe0f7] text-[#2f4a7a]">
                        <Phone size={13} />
                      </span>
                      {number.number}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {[number.locality, number.region]
                        .filter(Boolean)
                        .join(", ") || "United States"}{" "}
                      · Voice enabled
                      {number.capabilities.sms ? " · SMS enabled" : ""}
                    </p>
                  </div>
                  <button
                    className="rounded-full bg-[#ffd166] px-4 py-2 text-sm font-semibold text-[#1b1f2a] disabled:opacity-60"
                    type="button"
                    disabled={
                      !agentId ||
                      !agents.find((item) => item._id === agentId)?.provider
                        ?.assistantId ||
                      busyId === number._id
                    }
                    onClick={() => purchase(number._id)}
                  >
                    {busyId === number._id
                      ? "Connecting…"
                      : "Purchase and connect"}
                  </button>
                </li>
              ))}
            </ul>
          ) : !loading ? (
            <p className="mt-5 text-sm text-slate-500">
              Search by area code to see numbers returned by Twilio.
            </p>
          ) : null}
        </div>

        {/* Connect an existing number */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <h2 className="text-lg font-bold tracking-tight text-[#1b1f2a]">
            Connect an existing number
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Keep your current number and forward calls to one of your active First Ring numbers.
          </p>
          <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={startForwarding}>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">Existing US number</span>
              <input className="w-full rounded-2xl border-0 bg-white px-4 py-3 text-[#1b1f2a] shadow-sm ring-1 ring-black/[0.06]" name="sourceNumber" type="tel" autoComplete="tel" placeholder="+1 312 555 0100" required />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">Carrier (optional)</span>
              <input className="w-full rounded-2xl border-0 bg-white px-4 py-3 text-[#1b1f2a] shadow-sm ring-1 ring-black/[0.06]" name="carrierName" maxLength={120} placeholder="e.g. your phone provider" />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">Forward calls to</span>
              <select className="w-full rounded-2xl border-0 bg-white px-4 py-3 text-[#1b1f2a] shadow-sm ring-1 ring-black/[0.06]" name="targetPhoneNumberId" required defaultValue="">
                <option value="" disabled>{phoneNumbers.some((number) => number.status === "active") ? "Choose an active number" : "Connect an active number first"}</option>
                {phoneNumbers.filter((number) => number.status === "active").map((number) => <option key={number._id} value={number._id}>{number.number}</option>)}
              </select>
            </label>
            <button className="rounded-2xl bg-[#1b1f2a] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start" type="submit" disabled={busyId === "forwarding" || !phoneNumbers.some((number) => number.status === "active")}>
              {busyId === "forwarding" ? "Saving…" : "Create forwarding checklist"}
            </button>
          </form>
          <p className="mt-3 text-xs leading-5 text-slate-500">Carrier forwarding options, activation steps, and charges vary. Use your carrier’s current instructions; this checklist does not apply a forwarding code automatically.</p>

          {forwardingSetups.length > 0 && <ul className="mt-5 space-y-3">
            {forwardingSetups.map((setup) => {
              const target = phoneNumbers.find((number) => number._id === setup.targetPhoneNumberId);
              return <li className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]" key={setup._id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><p className="font-bold text-[#1b1f2a]">{setup.sourceNumber}</p><p className="text-xs text-slate-500">Forward to {target?.number || "selected First Ring number"}{setup.carrierName ? ` · ${setup.carrierName}` : ""}</p></div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${STATUS_TONES[setup.status] || "bg-slate-100 text-slate-600"}`}>{setup.status === "test_reported" ? "test reported" : setup.status.replaceAll("_", " ")}</span>
                </div>
                <div className="mt-4 grid gap-2 text-sm">
                  <label className="flex items-start gap-2 text-slate-600"><input className="mt-1 accent-[#1b1f2a]" type="checkbox" checked={Boolean(setup.checklist.carrierInstructionsReviewed)} disabled={busyId === setup._id} onChange={(event) => updateForwarding(setup, "carrierInstructionsReviewed", event.target.checked)} />I reviewed my carrier’s forwarding instructions and any charges.</label>
                  <label className="flex items-start gap-2 text-slate-600"><input className="mt-1 accent-[#1b1f2a]" type="checkbox" checked={Boolean(setup.checklist.forwardingEnabled)} disabled={busyId === setup._id || !setup.checklist.carrierInstructionsReviewed} onChange={(event) => updateForwarding(setup, "forwardingEnabled", event.target.checked)} />I enabled forwarding from the existing number to the destination above.</label>
                </div>
                {setup.checklist.forwardingEnabled && <div className="mt-4 rounded-xl bg-[#f7f9fc] p-3">
                  <p className="text-sm font-semibold text-[#1b1f2a]">Call your existing number from another phone.</p>
                  <p className="mt-1 text-xs text-slate-500">Record what you hear. This is a business-reported result, not a provider webhook confirmation.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="rounded-full bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-800 disabled:opacity-60" type="button" disabled={busyId === setup._id} onClick={() => reportForwardingTest(setup, "heard_receptionist")}>I heard the receptionist</button>
                    <button className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-black/10 disabled:opacity-60" type="button" disabled={busyId === setup._id} onClick={() => reportForwardingTest(setup, "not_reached")}>I didn’t reach it</button>
                  </div>
                  {setup.testReport?.reportedAt && <p className="mt-3 text-xs text-slate-500">Last result: {setup.testReport.outcome === "heard_receptionist" ? "you reported hearing the receptionist" : "you reported the test did not reach the receptionist"}.</p>}
                </div>}
              </li>;
            })}
          </ul>}
        </div>

        {/* Your numbers */}
        <div className="rounded-[22px] bg-[#f7f9fc] p-6">
          <h2 className="text-lg font-bold tracking-tight text-[#1b1f2a]">
            Your numbers
          </h2>
          {loading ? (
            <p className="mt-4 text-slate-500">Loading phone numbers…</p>
          ) : phoneNumbers.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
              No phone numbers are connected yet.
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {phoneNumbers.map((number) => (
                <li
                  className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]"
                  key={number._id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef3fb] text-[#3f5f96]">
                        <Phone size={14} />
                      </span>
                      <div>
                        <p className="font-bold text-[#1b1f2a]">
                          {number.number}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            STATUS_TONES[number.status] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {number.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {number.status === "purchasing" &&
                        number.vapiPhoneNumberId && (
                          <button
                            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#1b1f2a] ring-1 ring-black/[0.08]"
                            type="button"
                            disabled={busyId === number._id}
                            onClick={() => refresh(number)}
                          >
                            <RefreshCw size={12} />
                            {busyId === number._id
                              ? "Checking…"
                              : "Refresh status"}
                          </button>
                        )}
                      {number.status === "error" &&
                        number.twilioIncomingSid && (
                          <button
                            className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200"
                            type="button"
                            disabled={busyId === number._id}
                            onClick={() => retryImport(number)}
                          >
                            {busyId === number._id
                              ? "Retrying…"
                              : "Retry Vapi connection"}
                          </button>
                        )}
                    </div>
                  </div>
                  {number.status === "error" && (
                    <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                      Connection needs attention ({number.provisioningErrorCode}
                      ). The Twilio number is retained; retry reconnects it
                      without purchasing again.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right side help panel */}
      <aside className="rounded-[22px] bg-[#f7f9fc] p-6 lg:sticky lg:top-4 lg:self-start">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
          How it works
        </div>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#1b1f2a]">
          Connecting a number
        </h2>
        <ol className="mt-4 space-y-3 text-sm text-slate-600">
          {[
            "Search Twilio's live inventory by area code.",
            "Pick a number and connect it to a synced receptionist.",
            "Vapi imports the number and routes calls to your AI agent.",
          ].map((step, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-black/[0.04]">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#ffd166] text-xs font-bold text-[#1b1f2a]">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </aside>
    </section>
  );
}
