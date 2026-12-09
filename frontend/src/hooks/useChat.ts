import { useCallback, useEffect, useRef, useState } from "react"
import type { User } from "firebase/auth"
import { ApiError, OFFLINE_ERROR, askStream, type HistoryTurn } from "../lib/api"
import { appendTurn, createConversation, getConversation } from "../lib/conversations"
import type { ChatMessage, Conversation, Source } from "../types/chat"

const BUSY_RETRY_MS = 3000
const HISTORY_MESSAGES = 6
const HISTORY_CHARS = 1500
const TAIL_CHARS = 300

function clip(text: string): string {
  if (text.length <= HISTORY_CHARS) return text
  // keep closing question
  return `${text.slice(0, HISTORY_CHARS - TAIL_CHARS)}\n…\n${text.slice(-TAIL_CHARS)}`
}

function toHistory(messages: ChatMessage[]): HistoryTurn[] {
  return messages
    .filter((m) => m.status !== "error" && m.status !== "pending" && m.content.trim())
    .slice(-HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: clip(m.content) }))
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        reject(new DOMException("aborted", "AbortError"))
      },
      { once: true },
    )
  })
}

function makeMessage(msg: Omit<ChatMessage, "id" | "ts">): ChatMessage {
  return { id: crypto.randomUUID(), ts: Date.now(), ...msg }
}

export interface ChatController {
  messages: ChatMessage[]
  activeId: string | null
  isSending: boolean
  sendMessage: (text: string) => Promise<void>
  stop: () => void
  openConversation: (conversation: Conversation) => void
  newChat: () => void
}

export function useChat(user: User): ChatController {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  // cancel on unmount
  useEffect(() => () => abortRef.current?.abort(), [])

  const stop = useCallback(() => abortRef.current?.abort(), [])

  const patchLast = useCallback((patch: (m: ChatMessage) => ChatMessage) => {
    setMessages((prev) => {
      if (prev.length === 0) return prev
      const next = prev.slice()
      const last = next[next.length - 1]
      if (last) next[next.length - 1] = patch(last)
      return next
    })
  }, [])

  const newChat = useCallback(() => {
    if (isSending) return
    setActiveId(null)
    setMessages([])
  }, [isSending])

  const openConversation = useCallback(
    (conversation: Conversation) => {
      if (isSending || conversation.id === activeId) return
      setActiveId(conversation.id)
      setMessages(conversation.messages ?? [])
      // metadata list omits messages — hydrate the full doc
      void getConversation(user.uid, conversation.id).then((full) => {
        if (full) setMessages(full.messages ?? [])
      })
    },
    [isSending, activeId, user.uid],
  )

  const sendMessage = useCallback(
    async (text: string) => {
      const question = text.trim()
      if (!question || isSending) return

      const history = toHistory(messages)
      const userMsg = makeMessage({ role: "user", content: question, status: "complete" })
      const pending = makeMessage({ role: "assistant", content: "", status: "pending" })
      setMessages((prev) => [...prev, userMsg, pending])
      setIsSending(true)

      const controller = new AbortController()
      abortRef.current = controller
      let answer = ""
      let sources: Source[] = []

      const finish = async (content: string) => {
        const answerMsg: ChatMessage = { ...pending, content, sources, status: "complete" }
        patchLast(() => answerMsg)
        try {
          let convId = activeId
          if (!convId) {
            convId = await createConversation(user.uid, question)
            setActiveId(convId)
          }
          await appendTurn(user.uid, convId, userMsg, answerMsg)
        } catch (saveErr) {
          console.error("failed to save chat", saveErr)
        }
      }

      try {
        const token = await user.getIdToken()
        const run = () =>
          askStream(
            question,
            history,
            token,
            {
              onSources: (s) => {
                sources = s
              },
              onToken: (text) => {
                answer += text
                const content = answer
                patchLast((m) => ({ ...m, content }))
              },
            },
            controller.signal,
          )
        try {
          await run()
        } catch (err) {
          // retry once if busy
          if (!(err instanceof ApiError && err.status === 503 && !answer)) throw err
          await wait(BUSY_RETRY_MS, controller.signal)
          await run()
        }
        await finish(answer.trim() ? answer : "no answer returned.")
      } catch (err) {
        if (controller.signal.aborted) {
          await finish(answer.trim() ? answer : "stopped.")
          return
        }
        const message = err instanceof ApiError ? err.message : OFFLINE_ERROR
        patchLast((m) => ({ ...m, content: message, status: "error" }))
      } finally {
        abortRef.current = null
        setIsSending(false)
      }
    },
    [isSending, activeId, user, patchLast, messages],
  )

  return { messages, activeId, isSending, sendMessage, stop, openConversation, newChat }
}
