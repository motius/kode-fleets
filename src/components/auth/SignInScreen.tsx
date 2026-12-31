"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const response = await fetch(
        twoFactorRequired
          ? useRecoveryCode
            ? "/api/auth/two-factor/verify-backup-code"
            : "/api/auth/two-factor/verify-totp"
          : "/api/auth/sign-in/email",
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            twoFactorRequired
              ? useRecoveryCode
                ? { code }
                : { code, trustDevice: false }
              : { email: email.trim(), password }
          ),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(
          response.status === 503
            ? "Secure sign-in is unavailable because the PostgreSQL/auth configuration is not connected."
            : "Sign-in failed. Check your credentials or contact your organization administrator."
        );
        return;
      }
      if (!twoFactorRequired && result?.twoFactorRedirect === true) {
        setTwoFactorRequired(true);
        return;
      }
      router.refresh();
    } catch {
      setError("Sign-in could not be completed. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  const inputClassName =
    "min-h-11 w-full rounded-xl border border-[#36516b] bg-[#0b1b2b] px-4 py-3 text-sm text-[#f6f3ea] outline-none placeholder:text-[#aab7c4] focus:border-metallic-gold focus:ring-2 focus:ring-metallic-gold/30";

  return (
    <section className="mt-8 w-full max-w-md rounded-2xl border border-[#183b56] bg-[#102a43] p-6 shadow-sm sm:p-8">
      <h2 className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-[#d4dce4]">
        {twoFactorRequired ? "Two-factor verification" : "Authorized access only"}
      </h2>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {!twoFactorRequired ? (
          <>
            <div>
              <label htmlFor="kf-email" className="mb-2 block text-sm font-medium text-[#f6f3ea]">
                Email address
              </label>
              <input
                id="kf-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="kf-password" className="mb-2 block text-sm font-medium text-[#f6f3ea]">
                Password
              </label>
              <input
                id="kf-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClassName}
              />
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="kf-code" className="mb-2 block text-sm font-medium text-[#f6f3ea]">
              {useRecoveryCode ? "Recovery code" : "Authenticator code"}
            </label>
            <input
              id="kf-code"
              name="code"
              inputMode={useRecoveryCode ? "text" : "numeric"}
              autoComplete="one-time-code"
              required
              maxLength={32}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className={inputClassName}
            />
            <button
              type="button"
              onClick={() => {
                setUseRecoveryCode((current) => !current);
                setCode("");
                setError(null);
              }}
              className="mt-3 min-h-11 text-sm font-medium text-[#e2c77c] underline"
            >
              {useRecoveryCode ? "Use authenticator code" : "Use a recovery code"}
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-[#ffb4ab]">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 w-full rounded-xl bg-metallic-gold px-5 py-3 text-sm font-semibold text-[#0b1b2b] transition-colors hover:bg-[#c5a24b] disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Checking…" : twoFactorRequired ? "Verify and sign in" : "Sign in"}
        </button>
        {twoFactorRequired && (
          <button
            type="button"
            onClick={() => {
              setTwoFactorRequired(false);
              setCode("");
              setError(null);
            }}
            className="min-h-11 w-full text-sm text-[#d4dce4] underline"
          >
            Return to email and password
          </button>
        )}
      </form>
      <p className="mt-5 text-center text-xs leading-relaxed text-[#c0cbd5]">
        Only provisioned accounts can sign in. Account enrollment and password
        recovery are not enabled in this Phase 1 build; no password or identity is
        saved in this browser.
      </p>
    </section>
  );
}
