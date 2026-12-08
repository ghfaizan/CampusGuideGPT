import { useEffect, useRef, useState } from "react"

export function useCopy(): { isCopied: boolean; copy: (text: string) => void } {
  const [isCopied, setIsCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setIsCopied(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setIsCopied(false), 1500)
      })
      .catch(() => setIsCopied(false))
  }

  return { isCopied, copy }
}
