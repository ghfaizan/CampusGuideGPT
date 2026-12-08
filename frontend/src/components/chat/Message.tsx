import { memo } from "react"
import ReactMarkdown, { type Components, type Options } from "react-markdown"
import remarkGfm from "remark-gfm"
import type { ChatMessage } from "../../types/chat"
import { TypingDots } from "../ui/TypingDots"
import { MessageSources } from "./MessageSources"

const remarkPlugins: Options["remarkPlugins"] = [remarkGfm]

const components: Components = {
  a: (props) => <a {...props} target="_blank" rel="noreferrer noopener" />,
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
        components={components}
      >
        {normalizeSpaces(content)}
      </ReactMarkdown>
    </div>
  )
})

interface MessageProps {
  message: ChatMessage
}

export const Message = memo(function Message({ message }: MessageProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-[1.375rem] bg-bubble px-4 py-2.5 text-[16px] leading-[1.6] text-fg">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-muted">CampusGuideGPT</span>

      {message.status === "pending" && message.content === "" ? (
        <TypingDots />
      ) : message.status === "error" ? (
        <p className="text-[16px] leading-relaxed text-danger">{message.content}</p>
      ) : (
        <MarkdownBody content={message.content} />
      )}

      {message.sources && message.sources.length > 0 && <MessageSources sources={message.sources} />}
    </div>
  )
})
