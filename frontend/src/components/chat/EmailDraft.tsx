import { useCopy } from "../../hooks/useCopy"
import { CheckIcon, CopyIcon } from "../ui/icons"

interface EmailDraftProps {
  text: string
}

function splitSubject(text: string): { subject: string; body: string } {
  const [first = "", ...rest] = text.trim().split("\n")
  const match = /^subject:\s*(.*)$/i.exec(first)
  if (!match) return { subject: "", body: text.trim() }
  return { subject: match[1] ?? "", body: rest.join("\n").trim() }
}

export function EmailDraft({ text }: EmailDraftProps) {
  const { isCopied, copy } = useCopy()
  const { subject, body } = splitSubject(text)

  return (
    <div className="my-5 flex flex-col gap-3 rounded-2xl bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Email draft</span>
          {subject && <span className="text-[15px] font-semibold text-fg">{subject}</span>}
        </div>
        <button
          type="button"
          onClick={() => copy(subject ? `Subject: ${subject}\n\n${body}` : body)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] text-muted transition-colors duration-150 hover:bg-fg/[0.06] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          {isCopied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{body}</p>
    </div>
  )
}
