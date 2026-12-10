import { useCallback, useEffect, useRef, useState } from "react"

const NEAR_BOTTOM_PX = 120

/**
 * Keeps a scroll container pinned to the bottom as content grows, but only while
 * the user hasn't scrolled up. Pass a signature string that changes whenever the
 * content height might have changed.
 */
export function useAutoScroll(signature: string) {
  const containerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const pinnedRef = useRef(true)
  const [isPinned, setIsPinned] = useState(true)

  const handleScroll = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const pinned = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX
    pinnedRef.current = pinned
    setIsPinned(pinned)
  }, [])

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" })
  }, [])

  useEffect(() => {
    if (pinnedRef.current) scrollToBottom()
  }, [signature, scrollToBottom])

  return { containerRef, bottomRef, handleScroll, isPinned, scrollToBottom }
}
