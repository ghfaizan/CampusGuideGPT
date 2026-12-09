const QUESTIONS = [
  "I'm travelling to Wernigerode next week. Can you help me prepare?",
  "What will my first week at Hochschule Harz look like?",
]

interface StarterQuestionsProps {
  isDisabled: boolean
  onPick: (question: string) => void
}

export function StarterQuestions({ isDisabled, onPick }: StarterQuestionsProps) {
  return (
    <ul aria-label="Example questions" className="mx-auto flex w-full max-w-[768px] flex-wrap justify-center gap-2 px-4 sm:px-6">
      {QUESTIONS.map((question) => (
        <li key={question}>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onPick(question)}
            className="min-h-11 rounded-full bg-fg/[0.04] px-4 py-2 text-left text-[14px] text-muted outline-none transition-colors duration-150 hover:bg-fg/[0.07] hover:text-fg focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 motion-reduce:transition-none"
          >
            {question}
          </button>
        </li>
      ))}
    </ul>
  )
}
