const QUESTIONS = [
  { title: "Prepare my trip", detail: "travelling to Wernigerode soon", ask: "I'm travelling to Wernigerode next week. Can you help me prepare?" },
  { title: "My first week", detail: "what to do after arriving", ask: "What will my first week at Hochschule Harz look like?" },
  { title: "Register my address", detail: "Anmeldung in Wernigerode", ask: "How do I register my address in Wernigerode?" },
  { title: "Find student housing", detail: "dorms and flats near campus", ask: "Where can I find student housing in Wernigerode?" },
]

interface StarterQuestionsProps {
  isDisabled: boolean
  onPick: (question: string) => void
}

export function StarterQuestions({ isDisabled, onPick }: StarterQuestionsProps) {
  return (
    <ul
      aria-label="Example questions"
      className="no-scrollbar mx-auto flex w-full max-w-[768px] snap-x gap-2 overflow-x-auto px-3 sm:px-6 md:grid md:grid-cols-2 md:overflow-visible"
    >
      {QUESTIONS.map((q) => (
        <li key={q.ask} className="shrink-0 snap-start">
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onPick(q.ask)}
            className="flex min-h-14 w-[200px] flex-col justify-center rounded-2xl bg-fg/[0.04] px-4 py-2.5 text-left outline-none transition-colors duration-150 hover:bg-fg/[0.07] focus-visible:ring-2 focus-visible:ring-accent active:bg-fg/[0.09] disabled:opacity-50 motion-reduce:transition-none md:w-full"
          >
            <span className="text-[14px] font-medium text-fg">{q.title}</span>
            <span className="truncate text-[13px] text-muted">{q.detail}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
