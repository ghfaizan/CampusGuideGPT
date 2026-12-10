import { useState, type FormEvent } from "react"
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth"
import { doc, setDoc } from "firebase/firestore"
import { auth, db } from "../../lib/firebase"
import { Button } from "../ui/Button"
import { TextField } from "../ui/TextField"
import { CampusIcon } from "../ui/icons"
import { cn } from "../../lib/cn"

function errCode(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    return String((err as { code: unknown }).code)
  }
  return ""
}

function friendlyError(code: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password"
    case "auth/email-already-in-use":
    case "auth/credential-already-in-use":
      return "An account with this email already exists"
    case "auth/weak-password":
      return "Password should be at least 6 characters"
    case "auth/invalid-email":
      return "Enter a valid email address"
    case "auth/too-many-requests":
      return "Too many attempts. Try again in a bit"
    default:
      return "Something went wrong. Please try again"
  }
}

interface LoginProps {
  onContinueAsGuest: () => void
}

export function Login({ onContinueAsGuest }: LoginProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [isHHStudent, setIsHHStudent] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSignup, setIsSignup] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")

    if (isSignup && !isHHStudent) {
      setError("Please select whether you're a Hochschule Harz student")
      return
    }

    setLoading(true)
    try {
      if (isSignup) {
        const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null
        // keep guest uid
        const cred = guest
          ? await linkWithCredential(guest, EmailAuthProvider.credential(email, password))
          : await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName: `${firstName} ${lastName}` })
        await setDoc(doc(db, "users", cred.user.uid), {
          firstName,
          lastName,
          email,
          isHHStudent,
          createdAt: new Date().toISOString(),
        })
        await sendEmailVerification(cred.user)
        // same uid, wake listeners
        if (guest) await cred.user.getIdToken(true)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (err) {
      setError(friendlyError(errCode(err)))
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    if (!email) {
      setError("Enter your email first, then tap “Forgot password?”")
      return
    }
    setError("")
    try {
      await sendPasswordResetEmail(auth, email)
      setResetSent(true)
    } catch (err) {
      setError(friendlyError(errCode(err)))
    }
  }

  const switchMode = () => {
    setIsSignup((v) => !v)
    setError("")
    setResetSent(false)
  }

  return (
    <main className="pb-safe flex min-h-dvh flex-col bg-canvas px-5">
      <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-8 py-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-surface text-fg">
            <CampusIcon width={24} height={24} />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-serif text-[28px] leading-tight text-fg">
              {isSignup ? "Create your account" : "Welcome back"}
            </h1>
            <p className="text-[15px] text-muted">
              {isSignup ? "Your chats stay with you on every device" : "Sign in to continue to CampusGuideGPT"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {isSignup && (
            <div className="flex gap-3">
              <TextField
                label="First name"
                hideLabel
                placeholder="First name"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <TextField
                label="Last name"
                hideLabel
                placeholder="Last name"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          )}

          <TextField
            label="Email address"
            hideLabel
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <TextField
            label="Password"
            hideLabel
            type={showPassword ? "text" : "password"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                className="min-h-9 rounded-lg px-2.5 text-[13px] text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            }
          />

          {!isSignup && (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-9 self-end rounded-lg px-1 text-[13px] text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {resetSent ? "Reset email sent. Check your inbox" : "Forgot password?"}
            </button>
          )}

          {isSignup && (
            <fieldset className="mt-1 flex flex-col gap-2">
              <legend className="mb-2 px-1 text-[14px] text-muted">Are you a student at Hochschule Harz?</legend>
              <div className="flex gap-2" role="radiogroup">
                {(["yes", "no"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={isHHStudent === v}
                    onClick={() => setIsHHStudent(v)}
                    className={cn(
                      "h-11 flex-1 rounded-full text-[15px] font-medium outline-none ring-1 ring-inset transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent",
                      isHHStudent === v ? "bg-fg text-canvas ring-transparent" : "bg-surface text-muted ring-subtle hover:text-fg",
                    )}
                  >
                    {v === "yes" ? "Yes" : "No"}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {error && (
            <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[14px] text-danger">
              {error}
            </p>
          )}

          <Button type="submit" isLoading={loading} className="mt-2 h-12 w-full rounded-full text-[16px]">
            {isSignup ? "Create account" : "Sign in"}
          </Button>
        </form>

        <div className="flex flex-col items-center gap-1 text-[14px] text-muted">
          <p>
            {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={switchMode}
              className="min-h-11 rounded-lg px-1 font-medium text-fg underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {isSignup ? "Sign in" : "Sign up"}
            </button>
          </p>
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="min-h-11 rounded-lg px-3 text-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Continue as guest
          </button>
        </div>
      </div>
    </main>
  )
}
