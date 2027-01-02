import { useState } from "react";
import { Link } from "react-router-dom";

import { authService } from "../../services/authService.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const data = await authService.forgotPassword(email);
      setMessage(data.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Unable to send reset instructions.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold text-navy">Reset your password</h1>
      <p className="mt-2 text-muted">
        Enter your account email to receive reset instructions.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-navy">
            Email
          </span>
          <input
            className="w-full rounded-lg border border-line px-4 py-3"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        {message && <p className="text-sm text-green-700">{message}</p>}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-60"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Sending…" : "Send reset instructions"}
        </button>
      </form>

      <p className="mt-6 text-sm">
        <Link className="text-navy underline" to="/login">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
