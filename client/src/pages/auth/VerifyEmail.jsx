import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { authService } from "../../services/authService.js";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("missing");
      return;
    }

    authService
      .verifyEmail(token)
      .then(() => setStatus("verified"))
      .catch(() => setStatus("invalid"));
  }, [searchParams]);

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      {status === "checking" && <p>Verifying your email…</p>}
      {status === "verified" && (
        <>
          <h1 className="text-3xl font-bold text-navy">Email verified</h1>
          <p className="mt-3 text-muted">
            Your account is ready for the next setup step.
          </p>
        </>
      )}
      {status === "invalid" && (
        <>
          <h1 className="text-3xl font-bold text-navy">
            Verification link expired
          </h1>
          <p className="mt-3 text-muted">
            Request a new verification email after signing in.
          </p>
        </>
      )}
      {status === "missing" && (
        <>
          <h1 className="text-3xl font-bold text-navy">
            Verification token missing
          </h1>
          <p className="mt-3 text-muted">
            Use the full link from your verification email.
          </p>
        </>
      )}
      <Link className="mt-8 inline-block text-navy underline" to="/login">
        Continue to sign in
      </Link>
    </main>
  );
}
