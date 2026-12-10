import { useEffect, useState } from "react"
import { signOut, type User } from "firebase/auth"
import { auth } from "../../lib/firebase"
import { deleteConversation } from "../../lib/conversations"
import { useChat } from "../../hooks/useChat"
import { useConversations } from "../../hooks/useConversations"
import { useMediaQuery } from "../../hooks/useMediaQuery"
import { useFocusTrap } from "../../hooks/useFocusTrap"
import type { Conversation } from "../../types/chat"
import { Header } from "./Header"
import { Sidebar } from "./Sidebar"
import { MessageList } from "./MessageList"
import { Composer } from "./Composer"
import { EmptyState } from "./EmptyState"
import { StarterQuestions } from "./StarterQuestions"

const DESKTOP_QUERY = "(min-width: 768px)"

interface ChatShellProps {
  user: User
  onSignIn: () => void
}

export function ChatShell({ user, onSignIn }: ChatShellProps) {
  const conversations = useConversations(user.uid)
  const { messages, activeId, isSending, sendMessage, stop, openConversation, newChat } = useChat(user)

  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [sidebarOpen, setSidebarOpen] = useState(false) // closed by default

  // collapse the sidebar when the viewport shrinks to mobile; never force it open
  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY)
    const onChange = () => {
      if (!mql.matches) setSidebarOpen(false)
    }
    mql.addEventListener("change", onChange)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  const drawerOpen = !isDesktop && sidebarOpen
  const drawerRef = useFocusTrap<HTMLDivElement>(drawerOpen, () => setSidebarOpen(false))

  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [drawerOpen])

  const closeOnMobile = () => {
    if (!isDesktop) setSidebarOpen(false)
  }

  const handleSelect = (conversation: Conversation) => {
    openConversation(conversation)
    closeOnMobile()
  }

  const handleNew = () => {
    newChat()
    closeOnMobile()
  }

  const handleDelete = (id: string) => {
    void deleteConversation(user.uid, id).catch((err) => console.error("failed to delete chat", err))
    if (id === activeId) newChat()
  }

  const handleSignOut = () => void signOut(auth)
  const firstName = user.displayName?.trim().split(/\s+/)[0]

  const sidebar = (
    <Sidebar
      conversations={conversations}
      activeId={activeId}
      disabled={isSending}
      userName={user.isAnonymous ? "Guest" : user.displayName?.trim() || user.email || "You"}
      isGuest={user.isAnonymous}
      onSelect={handleSelect}
      onNew={handleNew}
      onDelete={handleDelete}
      onSignIn={onSignIn}
      onSignOut={handleSignOut}
    />
  )

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-fg">
      {/* desktop: collapsible rail */}
      <aside
        className="hidden shrink-0 overflow-hidden transition-[width] duration-200 ease-out md:block"
        style={{ width: isDesktop && sidebarOpen ? 260 : 0 }}
      >
        {sidebar}
      </aside>

      {/* mobile: drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="drawer-fade absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Chat history"
            className="drawer-slide absolute inset-y-0 left-0 shadow-xl"
          >
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onNewChat={handleNew}
          isGuest={user.isAnonymous}
          onSignIn={onSignIn}
          onSignOut={handleSignOut}
        />

        {messages.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col md:items-center md:justify-center md:gap-7 md:px-4">
            <div className="flex flex-1 items-center justify-center px-6 md:flex-none">
              <EmptyState name={firstName} />
            </div>
            <div className="flex w-full flex-col gap-3 md:flex-col-reverse">
              <StarterQuestions isDisabled={isSending} onPick={(q) => void sendMessage(q)} />
              <Composer onSend={sendMessage} onStop={stop} isSending={isSending} />
            </div>
          </div>
        ) : (
          <>
            <MessageList messages={messages} isSending={isSending} onSend={(text) => void sendMessage(text)} />
            <Composer onSend={sendMessage} onStop={stop} isSending={isSending} />
          </>
        )}
      </div>
    </div>
  )
}
