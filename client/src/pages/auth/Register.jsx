import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  PhoneCall,
  CheckCircle2,
} from "lucide-react";

import { authService } from "../../services/authService.js";
import { useAuth } from "../../contexts/AuthContext.jsx";

export default function Register() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await authService.register(form);
      await refresh();
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to create your account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="h-screen grid lg:grid-cols-[1.05fr_1fr] bg-white">
      {/* Left Brand Panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-navy p-12 text-white">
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
        
        <div className="relative z-10 my-8 flex flex-col items-center">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 text-navy shadow-2xl ring-1 ring-black/5">
            <div className="absolute -right-3 -top-4 flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-1.5 text-xs font-bold text-white shadow-lg ring-2 ring-white rotate-3">
              <Sparkles size={13} />
              AI Setup
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Workspace Ready
                </span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Step 1 of 3
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 size={15} />
                </div>
                <div className="text-xs font-semibold text-navy">
                  Create your secure identity
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 opacity-60">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-slate-500">
                  <PhoneCall size={15} />
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  Connect your business phone
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Start answering every opportunity.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Create your account in seconds and configure your AI receptionist
            without writing a line of code.
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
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
            Create your account
          </h1>
          <p className="mt-2 text-sm text-muted">
            Start by creating your secure First Ring Support identity.
          </p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <input
                  className="w-full rounded-full border border-line bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-400 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                  placeholder="First name"
                  required
                  value={form.firstName}
                  onChange={(event) =>
                    setForm({ ...form, firstName: event.target.value })
                  }
                />
              </label>
              <label className="block">
                <input
                  className="w-full rounded-full border border-line bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-400 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                  placeholder="Last name"
                  required
                  value={form.lastName}
                  onChange={(event) =>
                    setForm({ ...form, lastName: event.target.value })
                  }
                />
              </label>
            </div>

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

            <label className="block">
              <div className="relative">
                <input
                  className="w-full rounded-full border border-line bg-white px-5 py-3.5 pr-12 text-sm text-navy placeholder:text-slate-400 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                  placeholder="Password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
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
              <span className="mt-2 block text-xs text-muted">
                At least 8 characters with uppercase, lowercase, and a number.
              </span>
            </label>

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
                  Creating account…
                </span>
              ) : (
                "Create account"
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              className="font-semibold text-navy hover:underline"
              to="/login"
            >
              Sign in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}