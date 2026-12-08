import type { Role, Source } from "../types/chat"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

const SERVER_ERROR = "something went wrong on our end. try again."
export const OFFLINE_ERROR = "can't reach the server. check your connection and try again."

/** Non-2xx response from /ask/stream, or a network failure (status 0). */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export function warmUp(): void {
  fetch(`${API_URL}/health`).catch(() => {}) // best effort
}

export interface HistoryTurn {
  role: Role
  content: string
}

export interface StreamHandlers {
  onSources: (sources: Source[]) => void
  onToken: (text: string) => void
}

type StreamEvent =
  | { type: "sources"; sources: Source[] }
  | { type: "token"; text: string }
  | { type: "done" }
  | { type: "error"; message: string; isBusy: boolean }

function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError"
}

function readError(data: unknown): string | null {
  if (data && typeof data === "object" && "error" in data) {
    const e = (data as { error: unknown }).error
    if (typeof e === "string" && e.trim()) return e
  }
  return null
}

function safeUrl(raw: unknown): string {
  if (typeof raw !== "string") return ""
  try {
    const u = new URL(raw)
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""
  } catch {
    return ""
  }
}

export function toSources(raw: unknown): Source[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const sources: Source[] = []
  for (const hit of raw) {
    const h = (hit ?? {}) as Record<string, unknown>
    const source = {
      score: typeof h.score === "number" && Number.isFinite(h.score) ? h.score : 0,
      question: typeof h.question === "string" ? h.question : "",
      url: safeUrl(h.url),
    }
    const key = `${source.question}|${source.url}`
    if (seen.has(key)) continue
    seen.add(key)
    sources.push(source)
  }
  return sources
}

async function failureFrom(res: Response): Promise<ApiError> {
  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // non-JSON body
  }
  const message =
    readError(data) ??
    (res.status === 429
      ? "too many requests. please slow down or come back tomorrow."
      : res.status >= 500
        ? SERVER_ERROR
        : "request failed")
  return new ApiError(res.status, message)
}

function parseEvent(line: string): StreamEvent | null {
  let raw: unknown
  try {
    raw = JSON.parse(line)
  } catch {
    return null
  }
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  switch (o.type) {
    case "sources":
      return { type: "sources", sources: toSources(o.sources) }
    case "token":
      return typeof o.text === "string" ? { type: "token", text: o.text } : null
    case "done":
      return { type: "done" }
    case "error":
      return {
        type: "error",
        message: typeof o.message === "string" && o.message.trim() ? o.message : SERVER_ERROR,
        isBusy: o.code === "busy",
      }
    default:
      return null
  }
}

export async function askStream(
  question: string,
  history: HistoryTurn[],
  token: string,
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/ask/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question, history }),
      signal,
    })
  } catch (err) {
    if (isAbort(err)) throw err
    throw new ApiError(0, OFFLINE_ERROR)
  }

  if (!res.ok) throw await failureFrom(res)
  if (!res.body) throw new ApiError(0, SERVER_ERROR)

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ""

  for (;;) {
    let chunk: ReadableStreamReadResult<string>
    try {
      chunk = await reader.read()
    } catch (err) {
      if (isAbort(err)) throw err
      throw new ApiError(0, "the connection dropped. try again.")
    }
    if (chunk.done) break

    buffer += chunk.value
    const lines = buffer.split("\n")
    buffer = lines.pop() ?? "" // keep partial line

    for (const line of lines) {
      if (!line.trim()) continue
      const event = parseEvent(line)
      if (!event) continue
      if (event.type === "sources") handlers.onSources(event.sources)
      else if (event.type === "token") handlers.onToken(event.text)
      else if (event.type === "error") throw new ApiError(event.isBusy ? 503 : 500, event.message)
      else return
    }
  }

  throw new ApiError(0, "the answer was cut off. try again.")
}
