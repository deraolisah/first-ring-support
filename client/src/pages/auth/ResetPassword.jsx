import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { authService } from "../../services/authService.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle");

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("submitting");
    try {
      await authService.resetPassword(searchParams.get("token"), password);
      setStatus("reset");
    } catch {
      setStatus("invalid");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold text-navy">Choose a new password</h1>
      {status === "reset" ? (
        <p className="mt-4 text-green-700">
          Password reset complete.{" "}
          <Link className="underline" to="/login">
            Sign in
          </Link>
        </p>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <input
            className="w-full rounded-lg border border-line px-4 py-3"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {status === "invalid" && (
            <p role="alert" className="text-sm text-red-700">
              This reset link is invalid or expired.
            </p>
          )}
          <button
            className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white"
            type="submit"
            disabled={status === "submitting"}
          >
            {status === "submitting" ? "Resetting…" : "Reset password"}
          </button>
        </form>
      )}
    </main>
  );
}
