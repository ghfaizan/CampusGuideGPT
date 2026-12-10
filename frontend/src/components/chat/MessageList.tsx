import { useAutoScroll } from "../../hooks/useAutoScroll"
import type { ChatMessage } from "../../types/chat"
import { ArrowDownIcon } from "../ui/icons"
import { Message } from "./Message"

interface MessageListProps {
  messages: ChatMessage[]
  isSending: boolean
  onSend: (text: string) => void
}

export function MessageList({ messages, isSending, onSend }: MessageListProps) {
  const last = messages[messages.length - 1]
  const signature = `${messages.length}:${last?.content.length ?? 0}:${last?.status ?? ""}`
  const { containerRef, bottomRef, handleScroll, isPinned, scrollToBottom } = useAutoScroll(signature)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overscroll-contain"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        <div className="mx-auto flex w-full max-w-[768px] flex-col gap-7 px-4 pb-8 pt-4 sm:px-6 md:gap-9 md:pt-10">
          {messages.map((message) => (
            <Message
              key={message.id}
              message={message}
              onChoose={message === last && !isSending ? onSend : undefined}
            />
          ))}
          <div ref={bottomRef} className="h-2" />
        </div>
      </div>

      {!isPinned && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          className="msg-in absolute bottom-6 left-1/2 z-20 flex size-10 -translate-x-1/2 items-center justify-center rounded-full bg-canvas text-fg shadow-[var(--composer-shadow)] transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowDownIcon />
        </button>
      )}
    </div>
  )
}
