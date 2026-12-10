import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { cn } from "../../lib/cn"
import { ArrowUpIcon, StopIcon } from "../ui/icons"

// match backend MAX_QUESTION_LEN
const MAX_LENGTH = Number(import.meta.env.VITE_MAX_QUESTION_LEN) || 500
const COUNTER_FROM = MAX_LENGTH - 100

// enter = newline on phones
const isTouch = () => window.matchMedia("(pointer: coarse)").matches

interface ComposerProps {
  onSend: (text: string) => void
  onStop: () => void
  isSending: boolean
}

export function Composer({ onSend, onStop, isSending }: ComposerProps) {
  const [value, setValue] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const labelId = useId()

  const trimmed = value.trim()
  const overLimit = value.length > MAX_LENGTH
  const canSend = trimmed.length > 0 && !isSending && !overLimit

  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [value])

  const submit = () => {
    if (!canSend) return
    onSend(trimmed)
    setValue("")
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isTouch()) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="pointer-events-none sticky bottom-0 z-10 -mt-4 bg-gradient-to-t from-canvas from-60% to-transparent pt-4">
      <div className="pb-safe pointer-events-auto mx-auto w-full max-w-[768px] px-3 sm:px-6">
        <div
          className="flex items-end gap-1.5 rounded-[1.75rem] bg-[var(--composer-bg)] p-2 pl-4 shadow-[var(--composer-shadow)] backdrop-blur-md transition-shadow duration-150 focus-within:shadow-[var(--composer-shadow),0_0_0_1px_var(--text-tertiary)]"
        >
          <span id={labelId} className="sr-only">
            Message CampusGuideGPT
          </span>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            aria-labelledby={labelId}
            enterKeyHint="enter"
            placeholder="Ask anything about Hochschule Harz"
            className="max-h-[200px] min-w-0 flex-1 resize-none self-center bg-transparent py-2 text-[16px] leading-relaxed text-fg outline-none placeholder:text-faint"
          />
          <button
            type="button"
            onClick={isSending ? onStop : submit}
            disabled={!isSending && !canSend}
            aria-label={isSending ? "Stop answer" : "Send message"}
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-95",
              isSending || canSend ? "bg-fg text-canvas hover:opacity-90" : "bg-fg/10 text-faint",
            )}
          >
            {isSending ? <StopIcon /> : <ArrowUpIcon />}
          </button>
        </div>

        <div className="mt-2 flex items-center justify-center gap-3 px-3 text-center text-[11px] text-faint">
          <span>Answers can be wrong. Check important info.</span>
          <span className="hidden opacity-70 md:[@media(pointer:fine)]:inline">Shift+Enter for a new line</span>
          {value.length > COUNTER_FROM && (
            <span className={cn("tabular-nums", overLimit && "text-danger")} aria-live="polite">
              {MAX_LENGTH - value.length}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
