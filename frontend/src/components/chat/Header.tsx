import { Button } from "../ui/Button"
import { IconButton } from "../ui/IconButton"
import { EditIcon, MenuIcon, SidebarIcon } from "../ui/icons"
import { ThemeToggle } from "./ThemeToggle"

interface HeaderProps {
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onNewChat: () => void
  isGuest: boolean
  onSignIn: () => void
  onSignOut: () => void
}

export function Header({ sidebarOpen, onToggleSidebar, onNewChat, isGuest, onSignIn, onSignOut }: HeaderProps) {
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between bg-canvas px-1.5 md:px-3">
      <div className="flex items-center gap-0.5">
        <IconButton
          label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          aria-expanded={sidebarOpen}
          onClick={onToggleSidebar}
        >
          <MenuIcon className="md:hidden" />
          <SidebarIcon className="hidden md:block" />
        </IconButton>
        {!sidebarOpen && (
          <IconButton label="New chat" className="hidden md:inline-flex" onClick={onNewChat}>
            <EditIcon />
          </IconButton>
        )}
      </div>

      <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[16px] font-medium text-fg md:hidden">
        CampusGuideGPT
      </span>

      <IconButton label="New chat" className="md:hidden" onClick={onNewChat}>
        <EditIcon />
      </IconButton>

      <div className="hidden items-center gap-0.5 md:flex">
        <ThemeToggle />
        <Button variant="ghost" size="sm" className="text-muted hover:text-fg" onClick={isGuest ? onSignIn : onSignOut}>
          {isGuest ? "Sign in" : "Sign out"}
        </Button>
      </div>
    </header>
  )
}
