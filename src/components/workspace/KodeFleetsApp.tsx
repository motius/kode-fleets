import { SignInScreen } from "@/components/auth/SignInScreen";
import { getRequestSession } from "@/lib/auth/session";
import Image from "next/image";

export async function KodeFleetsApp() {
  const session = await getRequestSession();

  return (
    <main className="min-h-screen bg-[#0b1b2b] px-5 py-12 text-[#f6f3ea]">
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
        <Image
          src="/branding/kode-fleets-app-icon.jpg"
          alt="KODE Fleets balance scale emblem"
          width={64}
          height={64}
          unoptimized
          className="h-16 w-16 rounded-2xl border border-metallic-gold/30 object-cover shadow-sm"
        />
        <h1 className="mt-4 font-serif text-3xl font-semibold">KODE Fleets</h1>
        <p className="mt-2 text-center text-sm text-[#c0cbd5]">
          Secure foundation · Phase 1
        </p>

        {session ? (
          <section className="mt-8 w-full rounded-2xl border border-[#183b56] bg-[#102a43] p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9adbb7]">
              Server-verified session
            </p>
            <h2 className="mt-2 text-xl font-semibold">Authentication confirmed</h2>
            <p className="mt-2 text-sm text-[#c0cbd5]">
              Signed in as {session.user.email}. Business services are not enabled in
              Phase 1; no browser-stored workspace data is being displayed or migrated.
            </p>
            <form action="/api/account/sessions/revoke-all" method="post" className="mt-6">
              <button
                type="submit"
                className="min-h-11 rounded-xl bg-metallic-gold px-5 py-3 text-sm font-semibold text-[#0b1b2b] hover:bg-[#c5a24b]"
              >
                Revoke all sessions and sign out
              </button>
            </form>
          </section>
        ) : (
          <SignInScreen />
        )}

        <aside className="mt-5 w-full rounded-xl border border-[#183b56] bg-[#102a43] p-4 text-sm leading-relaxed text-[#c0cbd5]">
          <p className="font-semibold text-metallic-gold">Phase 1 status</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Authentication is server-verified; public sign-up is disabled.</li>
            <li>Invitation and password-reset flows are not enabled; mail-provider setup and provisioning routes remain outstanding.</li>
            <li>PostgreSQL is not connected in this environment. No operational sample records are loaded.</li>
            <li>Existing browser workspace data is left untouched and has not been migrated.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
