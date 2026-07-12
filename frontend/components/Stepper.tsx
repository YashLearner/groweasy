import { Step } from "@/lib/types";

const STEPS: { key: Step; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "preview", label: "Preview" },
  { key: "processing", label: "Processing" },
  { key: "result", label: "Result" },
];

export function Stepper({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <ol className="flex w-full items-center">
      {STEPS.map((step, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <li key={step.key} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-medium ${
                  done
                    ? "bg-accent text-white"
                    : active
                    ? "border-2 border-accent text-accent"
                    : "border border-line text-muted dark:border-lineDark"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span
                className={`hidden text-sm font-medium sm:inline ${
                  active
                    ? "text-ink dark:text-inkDark"
                    : done
                    ? "text-muted"
                    : "text-muted/50"
                }`}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                className={`mx-3 h-px flex-1 ${
                  done ? "bg-accent" : "bg-line dark:bg-lineDark"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
