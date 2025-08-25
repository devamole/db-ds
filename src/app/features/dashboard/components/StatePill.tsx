type CycleState = "pending_morning" | "pending_update" | "needs_followup" | "done" | "expired";

const LABEL: Record<CycleState, string> = {
  pending_morning: "Pendiente (AM)",
  pending_update: "Pendiente (PM)",
  needs_followup: "Follow-up",
  done: "Done",
  expired: "Expirado",
};

const STYLE: Record<CycleState, string> = {
  pending_morning:
    "border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10",
  pending_update:
    "border-sky-500/40 text-sky-700 dark:text-sky-300 bg-sky-500/10",
  needs_followup:
    "border-fuchsia-500/40 text-fuchsia-700 dark:text-fuchsia-300 bg-fuchsia-500/10",
  done:
    "border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10",
  expired:
    "border-rose-500/40 text-rose-700 dark:text-rose-300 bg-rose-500/10",
};

export default function StatePill({
  state,
  className,
  size = "sm",
  title,
}: {
  state: CycleState;
  className?: string;
  size?: "sm" | "md";
  title?: string; // tooltip opcional
}) {
  const base =
    "inline-flex items-center rounded-full border px-2 py-0.5 align-middle";
  const sz = size === "md" ? "text-sm" : "text-xs";
  const cls = [base, sz, STYLE[state], className].filter(Boolean).join(" ");

  return (
    <span className={cls} title={title ?? LABEL[state]} aria-label={LABEL[state]} role="status">
      {LABEL[state]}
    </span>
  );
}
