"use client";

import { useState } from "react";

interface SignInScreenProps {
  onSignIn: (email: string) => void;
}

export function SignInScreen({ onSignIn }: SignInScreenProps) {
  const [email, setEmail] = useState("admin@motius.co.ke");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.trim().length < 4) {
      setError("Enter your password (min. 4 chars in local preview mode).");
      return;
    }
    onSignIn(email.trim());
  }

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col items-center justify-center px-5 py-12 text-imperial-deep">
      <div className="w-full max-w-[390px] flex flex-col items-center">
        {/* Icon Badge */}
        <img
          src="/branding/kode-fleets-app-icon.jpg"
          alt="KODE Fleets balance scale emblem"
          width={76}
          height={76}
          className="h-[76px] w-[76px] rounded-[20px] shadow-[0_10px_28px_rgba(11,27,43,0.22)] border border-metallic-gold/30 object-cover"
        />

        {/* Wordmark */}
        <h1 className="mt-5 font-serif text-[32px] font-semibold tracking-tight text-imperial-deep leading-none">
          KODE Fleets
        </h1>
        <div className="mt-3.5 h-[1.5px] w-14 bg-metallic-gold/80" />
        <p className="mt-3.5 text-center text-[13px] text-muted-grey">
          Every shilling in, every shilling out — weighed per asset.
        </p>

        {/* Auth Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-7 w-full rounded-2xl bg-surface-white border border-border-ivory p-6 sm:p-7 shadow-[0_2px_12px_rgba(11,27,43,0.04)] space-y-5"
        >
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-grey">
            Authorised Access Only
          </p>

          <div>
            <label
              htmlFor="kf-email"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-imperial-secondary mb-2"
            >
              Email Address
            </label>
            <input
              id="kf-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="you@company.com"
              className="w-full rounded-xl border border-border-ivory bg-surface-white px-4 py-3 text-sm text-imperial-deep placeholder:text-muted-grey/70 outline-none focus:border-imperial-blue"
            />
          </div>

          <div>
            <label
              htmlFor="kf-password"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-imperial-secondary mb-2"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="kf-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-ivory bg-surface-white pl-4 pr-16 py-3 text-sm text-imperial-deep placeholder:text-muted-grey/70 outline-none focus:border-imperial-blue"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-grey hover:text-imperial-blue"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-financial-red">{error}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-imperial-deep hover:bg-imperial-blue text-white py-3.5 text-sm font-semibold transition-colors"
          >
            Sign in
          </button>

          <p className="text-center text-xs text-muted-grey leading-relaxed">
            Accounts are issued by KODE. There is no public sign-up — ask the
            administrator if you need access.
          </p>
          <p className="text-center text-[10px] text-muted-grey/80">
            Local preview session — connect PostgreSQL + Auth.js in Phase 1 for
            server-verified authentication.
          </p>
        </form>

        <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.22em] text-muted-grey/80">
          KODE · FLEET LEDGER
        </p>
      </div>
    </div>
  );
}
