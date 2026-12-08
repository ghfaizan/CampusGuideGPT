import { useState } from "react"
import type { Source } from "../../types/chat"
import { ChevronRightIcon } from "../ui/icons"

interface MessageSourcesProps {
  sources: Source[]
}

function domainOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "")
}

function SourceRow({ source }: { source: Source }) {
  if (!source.url) {
    return (
      <li className="flex min-h-11 items-center px-2 text-[13px] leading-snug text-muted">
        {source.question}
      </li>
    )
  }

  return (
    <li>
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer noopener"
        className="flex min-h-11 flex-col justify-center rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="text-[13px] leading-snug text-accent">{source.question}</span>
        <span className="text-xs text-faint">{domainOf(source.url)}</span>
      </a>
    </li>
  )
}

export function MessageSources({ sources }: MessageSourcesProps) {
  const [open, setOpen] = useState(false)
  if (sources.length === 0) return null

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group -ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[13px] text-faint transition-colors hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ChevronRightIcon
          className={`transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
        />
        {sources.length} source{sources.length === 1 ? "" : "s"}
      </button>

      {open && (
        <ul className="-ml-2 mt-1 flex flex-col gap-0.5">
          {sources.map((source) => (
            <SourceRow key={`${source.question}|${source.url}`} source={source} />
          ))}
        </ul>
      )}
    </div>
  )
}
