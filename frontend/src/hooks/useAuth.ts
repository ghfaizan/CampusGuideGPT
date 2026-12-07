import { useEffect, useState } from "react"
import { onAuthStateChanged, signInAnonymously, type User } from "firebase/auth"
import { auth } from "../lib/firebase"

export interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, loading: true, error: null })

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        setState({ user, loading: false, error: null })
        return
      }
      // silent guest session
      signInAnonymously(auth).catch((err: unknown) => {
        console.error("guest sign-in failed", err)
        setState({ user: null, loading: false, error: "couldn't start a session. try reloading." })
      })
    })
  }, [])

  return state
}
