import { useState } from "react"
import { useAuth } from "./hooks/useAuth"
import { Login } from "./components/auth/Login"
import { VerifyEmail } from "./components/auth/VerifyEmail"
import { ChatShell } from "./components/chat/ChatShell"

export default function App() {
  const { user, loading, error } = useAuth()
  const [loginFor, setLoginFor] = useState<string | null>(null) // guest wanting login

  if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-sm text-muted" role="alert">
        {error}
      </main>
    )
  }
  if (loading || !user) return null

  if (loginFor === user.uid && user.isAnonymous) return <Login onContinueAsGuest={() => setLoginFor(null)} />
  if (!user.isAnonymous && !user.emailVerified) return <VerifyEmail />

  // key by uid so all chat state resets cleanly on account switch
  return <ChatShell key={user.uid} user={user} onSignIn={() => setLoginFor(user.uid)} />
}
