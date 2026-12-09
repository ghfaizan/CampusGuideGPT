export interface ChoiceQuestion {
  question: string
  options: string[]
}

const FENCE = "```choices"
const MAX_QUESTIONS = 4
const MAX_OPTIONS = 6
const MAX_LEN = 80
const DEFAULT_QUESTION = "Choose one"

function parseLine(line: string, fallback: string): ChoiceQuestion | null {
  const parts = line
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p.length <= MAX_LEN)
  const hasQuestion = parts[0]?.endsWith("?") ?? false
  // options only, question above
  const question = hasQuestion ? parts[0] : fallback
  const options = hasQuestion ? parts.slice(1) : parts
  if (!question || options.length < 2) return null
  return { question, options: [...new Set(options)].slice(0, MAX_OPTIONS) }
}

function lastQuestion(body: string): string {
  const line = body.split("\n").pop() ?? ""
  const text = line.replace(/[*_#>]/g, "").trim()
  return text.endsWith("?") && text.length <= MAX_LEN ? text : ""
}

// hides partial block while streaming
export function splitChoices(content: string): { body: string; choices: ChoiceQuestion[] } {
  const start = content.indexOf(FENCE)
  if (start === -1) return { body: content, choices: [] }

  const rest = content.slice(start + FENCE.length)
  const end = rest.indexOf("```")
  const block = end === -1 ? "" : rest.slice(0, end)
  const body = content.slice(0, start).trimEnd()
  const fallback = lastQuestion(body)
  const lines = block.split("\n").filter((l) => l.trim())
  const choices = lines
    .map((l) => parseLine(l, fallback || DEFAULT_QUESTION))
    .filter((q): q is ChoiceQuestion => q !== null)
    .slice(0, MAX_QUESTIONS)

  const usedFallback = fallback !== "" && choices.some((q) => q.question === fallback)
  const shown = usedFallback ? body.slice(0, body.lastIndexOf("\n") + 1).trimEnd() : body
  return { body: shown, choices }
}

export function choicesToMessage(questions: ChoiceQuestion[], picked: Record<number, string>): string {
  return questions
    .map((q, i) => (picked[i] ? `${q.question.replace(/\?$/, "")}: ${picked[i]}` : null))
    .filter((line): line is string => line !== null)
    .join("\n")
}
