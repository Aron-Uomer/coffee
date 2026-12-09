import { stepsFor } from "@/lib/order-status";

export function OrderTracker({ step, fulfillment }: { step: number; fulfillment: string }) {
  const steps = stepsFor(fulfillment);
  return (
    <ol className="relative grid grid-cols-4 gap-2">
      <span className="absolute left-[12.5%] right-[12.5%] top-4 h-1 rounded-full bg-border" />
      <span
        className="absolute left-[12.5%] top-4 h-1 rounded-full bg-terracotta transition-all duration-1000"
        style={{ width: `${(step / 3) * 75}%` }}
      />
      {steps.map((label, i) => (
        <li key={label} className="relative flex flex-col items-center text-center">
          <span
            className={`grid size-9 place-items-center rounded-full border-4 border-background text-xs font-bold transition-colors ${i <= step ? "bg-terracotta text-accent-foreground" : "bg-secondary text-muted-foreground"} ${i === step && step < 3 ? "animate-pulse" : ""}`}
          >
            {i + 1}
          </span>
          <span
            className={`mt-2 text-[11px] font-bold uppercase tracking-wider ${i <= step ? "text-foreground" : "text-muted-foreground"}`}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
