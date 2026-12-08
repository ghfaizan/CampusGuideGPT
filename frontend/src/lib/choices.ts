export interface ChoiceQuestion {
  question: string
  options: string[]
}

const FENCE = "```choices"
const MAX_QUESTIONS = 4
const MAX_OPTIONS = 6
const MAX_LEN = 80

function parseLine(line: string): ChoiceQuestion | null {
  const parts = line
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p.length <= MAX_LEN)
  const [question, ...options] = parts
  if (question === undefined || options.length < 2) return null
  return { question, options: [...new Set(options)].slice(0, MAX_OPTIONS) }
}

// hides partial block while streaming
export function splitChoices(content: string): { body: string; choices: ChoiceQuestion[] } {
  const start = content.indexOf(FENCE)
  if (start === -1) return { body: content, choices: [] }

  const rest = content.slice(start + FENCE.length)
  const end = rest.indexOf("```")
  const block = end === -1 ? "" : rest.slice(0, end)
  const choices = block
    .split("\n")
    .map(parseLine)
    .filter((q): q is ChoiceQuestion => q !== null)
    .slice(0, MAX_QUESTIONS)

  return { body: content.slice(0, start).trimEnd(), choices }
}

export function choicesToMessage(questions: ChoiceQuestion[], picked: Record<number, string>): string {
  return questions
    .map((q, i) => (picked[i] ? `${q.question.replace(/\?$/, "")}: ${picked[i]}` : null))
    .filter((line): line is string => line !== null)
    .join("\n")
}
