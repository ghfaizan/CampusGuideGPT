import { useState } from "react"
import { cn } from "../../lib/cn"
import { choicesToMessage, type ChoiceQuestion } from "../../lib/choices"
import { Button } from "../ui/Button"

interface ChoicePickerProps {
  questions: ChoiceQuestion[]
  onSubmit: (text: string) => void
}

export function ChoicePicker({ questions, onSubmit }: ChoicePickerProps) {
  const [picked, setPicked] = useState<Record<number, string>>({})
  const answered = Object.keys(picked).length

  const toggle = (index: number, option: string) =>
    setPicked((prev) => {
      const next = { ...prev }
      if (next[index] === option) delete next[index]
      else next[index] = option
      return next
    })

  return (
    <div className="mt-1 flex flex-col gap-5 rounded-2xl bg-surface p-4 sm:p-5">
      {questions.map((q, i) => (
        <fieldset key={q.question} className="flex flex-col gap-2.5">
          <legend className="mb-2.5 text-[14px] font-medium text-fg">{q.question}</legend>
          <div className="flex flex-wrap gap-2">
            {q.options.map((option) => {
              const isPicked = picked[i] === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => toggle(i, option)}
                  className={cn(
                    "min-h-11 rounded-full px-4 text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none",
                    isPicked ? "bg-fg text-canvas" : "bg-fg/[0.05] text-muted hover:bg-fg/[0.09] hover:text-fg",
                  )}
                >
                  {option}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-muted">
          {answered} of {questions.length} answered
        </span>
        <Button disabled={answered === 0} onClick={() => onSubmit(choicesToMessage(questions, picked))}>
          Send answers
        </Button>
      </div>
    </div>
  )
}
