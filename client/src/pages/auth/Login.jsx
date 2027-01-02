import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  PhoneCall,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext.jsx";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(form);
      const isAdmin =
        user?.platformRole === "platform_super_admin" ||
        user?.platformRole === "platform_support_admin";
      // Fixed typo: was "dashboard", should be "/dashboard"
      navigate(isAdmin ? "/admin" : "/dashboard", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to sign in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="h-screen grid lg:grid-cols-[1.05fr_1fr] bg-white">
      {/* Left Brand Panel */}
      <aside className="h-full relative hidden lg:flex flex-col justify-between overflow-hidden bg-navy p-12 text-white">
        {/* Subtle repeating logo pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, white 1.5px, transparent 0)",
            backgroundSize: "36px 36px",
          }}
        />

        {/* Brand Logo */}
        <Link to="/" onClick={() => { scrollTo(0,0); }} aria-label="First Ring Support Logo" className="flex items-center gap-2 font-semibold text-white">
          <img
            src="/first-ring-logo.webp"
            alt=""
            className="h-7.5 w-7.5 rounded"
          />
          <span className="font-display text-lg font-bold tracking-tight">
            First Ring Support
          </span>
        </Link>

        {/* Center visual mockup */}
        <div className="relative z-10 my-8 flex flex-col items-center">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 text-navy shadow-2xl ring-1 ring-black/5">
            {/* Floating badge */}
            <div className="absolute -right-3 -top-4 flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-1.5 text-xs font-bold text-white shadow-lg ring-2 ring-white rotate-3">
              <Sparkles size={13} />
              AI Receptionist
            </div>

            {/* Fake top bar */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Call Handled
                </span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Just now
              </span>
            </div>

            {/* Fake call card */}
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-3.5">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-100 text-yellow">
                  <PhoneCall size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-navy">
                      Avery Johnson
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      +1 (527) 315-0192
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    Water heater leaking at 18 Maple Lane
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                <span className="font-bold text-navy">AI Summary: </span>
                Captured address, marked urgent, and sent callback reminder to
                Lee for 3:00 PM. No human pickup required.
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copy */}
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Every call deserves a first response.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            We help your business answer inbound calls, capture job
            details, and route work without missing any opportunities.
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile brand header */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <img
              src="/first-ring-logo.webp"
              alt=""
              className="h-9 w-9 rounded-lg"
            />
            <span className="font-display text-base font-bold text-navy">
              First Ring Support
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-navy">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted">
            Log in to continue to your dashboard.
          </p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <input
                className="w-full rounded-full border border-line bg-white px-5 py-3.5 text-sm text-navy placeholder:text-slate-400 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                placeholder="Email address"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </label>

            <div>
              <div className="relative">
                <input
                  className="w-full rounded-full border border-line bg-white px-5 py-3.5 pr-12 text-sm text-navy placeholder:text-slate-400 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                  placeholder="Password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
                <button
                  type="button"
                  title={showPassword ? "Hide Password" : "Show Password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy transition"
                >
                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
              <div className="mt-2 flex justify-end">
                <Link
                  className="text-xs font-semibold text-navy hover:underline"
                  to="/forgot-password"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
              >
                {error}
              </p>
            )}

            <button
              className="mt-2 w-full rounded-full bg-yellow px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-navy disabled:opacity-60"
              type="submit"
              disabled={submitting}
            >
              {submitting ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Signing in…
                </span>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-muted">
            Don't have an account?{" "}
            <Link
              className="font-semibold text-navy hover:underline"
              to="/register"
            >
              Sign up free
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}