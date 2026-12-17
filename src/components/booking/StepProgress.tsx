type Stage = "pick" | "details" | "verify" | "confirmed";

const steps = [
  { stage: "pick", number: 1, label: "Choose time" },
  { stage: "details", number: 2, label: "Your details" },
  { stage: "verify", number: 3, label: "Verify email" },
] as const;

const order: Record<Stage, number> = { pick: 0, details: 1, verify: 2, confirmed: 3 };

export function StepProgress({ stage }: { stage: Stage }) {
  const current = order[stage];
  return <nav className="book-steps" aria-label="Booking progress">
    <ol role="list">
      {steps.map((step, index) => {
        const state = index < current ? "complete" : index === current ? "current" : "upcoming";
        return <li key={step.stage} data-state={state} aria-current={state === "current" ? "step" : undefined}>
          <span className="book-step-number">{state === "complete" ? <span aria-hidden="true">✓</span> : step.number}</span>
          <span className="book-step-label">{step.label}</span>
          {state === "complete" && <span className="bk:sr-only"> completed</span>}
        </li>;
      })}
    </ol>
  </nav>;
}
