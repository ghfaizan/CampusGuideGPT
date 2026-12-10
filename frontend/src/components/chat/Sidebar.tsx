import { Button } from "../ui/Button"
import { IconButton } from "../ui/IconButton"
import { EditIcon } from "../ui/icons"
import { LogoMark } from "../ui/LogoMark"
import { SidebarItem } from "./SidebarItem"
import { ThemeToggle } from "./ThemeToggle"
import type { Conversation } from "../../types/chat"

interface SidebarProps {
  conversations: Conversation[]
  activeId: string | null
  disabled: boolean
  userName: string
  isGuest: boolean
  onSelect: (conversation: Conversation) => void
  onNew: () => void
  onDelete: (id: string) => void
  onSignIn: () => void
  onSignOut: () => void
}

export function Sidebar({
  conversations,
  activeId,
  disabled,
  userName,
  isGuest,
  onSelect,
  onNew,
  onDelete,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  return (
    <div className="pb-safe flex h-full w-[min(85vw,280px)] flex-col bg-sidebar md:w-[260px]">
      <div className="flex h-14 shrink-0 items-center justify-between pl-4 pr-1.5">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-fg">
          <LogoMark width={26} height={26} />
          CampusGuideGPT
        </span>
        <IconButton label="New chat" onClick={onNew} disabled={disabled}>
          <EditIcon />
        </IconButton>
      </div>

      <nav aria-label="Chat history" className="flex-1 overflow-y-auto px-2 pb-3 pt-2">
        <p className="px-2.5 pb-1.5 text-[12px] font-medium text-faint">Chats</p>
        {conversations.length === 0 ? (
          <p className="px-2.5 py-2 text-[13px] leading-relaxed text-faint">
            {isGuest ? "Sign in to keep your chats across devices." : "Your chats will show up here."}
          </p>
        ) : (
          <ul className="flex flex-col gap-px">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <SidebarItem
                  title={conversation.title}
                  isActive={conversation.id === activeId}
                  disabled={disabled}
                  onSelect={() => onSelect(conversation)}
                  onDelete={() => {
                    if (window.confirm("Delete this chat?")) onDelete(conversation.id)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="flex shrink-0 items-center gap-2 px-2 pt-2">
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-medium text-fg"
        >
          {userName.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{userName}</span>
        <ThemeToggle />
        <Button variant="ghost" size="sm" className="text-muted hover:text-fg" onClick={isGuest ? onSignIn : onSignOut}>
          {isGuest ? "Sign in" : "Sign out"}
        </Button>
      </div>
    </div>
  )
}
