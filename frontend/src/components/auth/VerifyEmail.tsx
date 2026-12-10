import { useState } from "react"
import { sendEmailVerification, signOut } from "firebase/auth"
import { auth } from "../../lib/firebase"
import { Button } from "../ui/Button"
import { MailIcon } from "../ui/icons"

export function VerifyEmail() {
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const resend = async () => {
    const current = auth.currentUser
    if (!current) return
    setLoading(true)
    try {
      await sendEmailVerification(current)
      setSent(true)
    } catch {
      // firebase rate-limits resends — safe to ignore
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="pb-safe flex min-h-dvh flex-col bg-canvas px-5">
      <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col items-center justify-center gap-8 py-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-surface text-fg">
            <MailIcon />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="font-serif text-[28px] leading-tight text-fg">Check your inbox</h1>
            <p className="text-[15px] leading-relaxed text-muted">
              We sent a verification link to{" "}
              <span className="break-all text-fg">{auth.currentUser?.email}</span>. Open it, then come back here.
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col items-center gap-1">
          <Button className="h-12 w-full rounded-full text-[16px]" onClick={() => window.location.reload()}>
            I&apos;ve verified, continue
          </Button>
          <button
            type="button"
            onClick={resend}
            disabled={loading || sent}
            className="mt-2 min-h-11 rounded-lg px-3 text-[14px] text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-70"
          >
            {sent ? "Verification email sent" : loading ? "Sending…" : "Resend email"}
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="min-h-11 rounded-lg px-3 text-[13px] text-faint transition-colors hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  )
}
