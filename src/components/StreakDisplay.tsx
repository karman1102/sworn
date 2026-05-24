export function StreakDisplay({ streak }: { streak: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-6xl font-bold text-amber tabular-nums leading-none">
        {streak}
      </span>
      <span className="text-sm text-muted-foreground">
        {streak === 1 ? "day streak" : "day streak"}
      </span>
    </div>
  );
}
