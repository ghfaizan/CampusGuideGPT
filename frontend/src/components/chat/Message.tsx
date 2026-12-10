import { memo } from "react"
import ReactMarkdown, { type Components, type Options } from "react-markdown"
import remarkGfm from "remark-gfm"
import { useCopy } from "../../hooks/useCopy"
import { splitChoices } from "../../lib/choices"
import { rehypeCards } from "../../lib/rehypeCards"
import type { ChatMessage } from "../../types/chat"
import { IconButton } from "../ui/IconButton"
import { CampusIcon, CheckIcon, CopyIcon } from "../ui/icons"
import { TypingDots } from "../ui/TypingDots"
import { ChoicePicker } from "./ChoicePicker"
import { EmailDraft } from "./EmailDraft"
import { MessageSources } from "./MessageSources"

const remarkPlugins: Options["remarkPlugins"] = [remarkGfm]
const rehypePlugins: Options["rehypePlugins"] = [rehypeCards]

const components: Components = {
  a: (props) => <a {...props} target="_blank" rel="noreferrer noopener" />,
  pre: ({ node, ...props }) => {
    const code = node?.children[0]
    if (code?.type === "element" && String(code.properties.className) === "language-email") {
      const text = code.children.map((c) => (c.type === "text" ? c.value : "")).join("")
      return <EmailDraft text={text} />
    }
    return <pre {...props} />
  },
  table: (props) => (
    <div className="md-table-wrap">
      <table {...props} />
    </div>
  ),
}

/** Memoized so appending or editing another message never re-parses this one. */
// model emits narrow nbsp
function normalizeSpaces(text: string): string {
  return text.replace(/[\u202f\u00a0]/g, " ").replace(/[\u2010\u2011]/g, "-")
}

const MarkdownBody = memo(function MarkdownBody({ content }: { content: string }) {
  return (
    <div className="message-markdown text-fg">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {normalizeSpaces(content)}
      </ReactMarkdown>
    </div>
  )
})

function CopyAnswer({ text }: { text: string }) {
  const { isCopied, copy } = useCopy()
  return (
    <IconButton label={isCopied ? "Copied" : "Copy answer"} className="-ml-3" onClick={() => copy(text)}>
      {isCopied ? <CheckIcon /> : <CopyIcon />}
    </IconButton>
  )
}

interface MessageProps {
  message: ChatMessage
  onChoose?: (text: string) => void
}

export const Message = memo(function Message({ message, onChoose }: MessageProps) {
  if (message.role === "user") {
    return (
      <div className="msg-in flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1.375rem] bg-bubble px-4 py-2.5 text-[16px] leading-[1.6] text-fg sm:max-w-[75%]">
          {message.content}
        </div>
      </div>
    )
  }

  const { body, choices } = splitChoices(message.content)
  const showChoices = onChoose && message.status !== "pending" && message.status !== "error" && choices.length > 0

  return (
    <div className="msg-in flex min-w-0 flex-col gap-2">
      <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
        <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-surface text-fg">
          <CampusIcon width={14} height={14} />
        </span>
        CampusGuideGPT
      </span>

      {message.status === "pending" && message.content === "" ? (
        <TypingDots />
      ) : message.status === "error" ? (
        <p className="text-[16px] leading-relaxed text-danger">{message.content}</p>
      ) : (
        <MarkdownBody content={body} />
      )}

      {showChoices && <ChoicePicker questions={choices} onSubmit={onChoose} />}

      {message.sources && message.sources.length > 0 && <MessageSources sources={message.sources} />}

      {message.status !== "pending" && message.status !== "error" && body && <CopyAnswer text={body} />}
    </div>
  )
})
