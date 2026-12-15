interface BrandHeaderProps {
  kicker?: string;
  title?: string;
  subtitle?: string;
}

export default function BrandHeader({
  kicker,
  title = "Direct File Transfer",
  subtitle = "Stream files or folders peer-to-peer without cloud storage.",
}: BrandHeaderProps) {
  return (
    <div className="pb-4 mb-5 border-b border-[var(--border-subtle)]">
      {kicker && (
        <p className="text-[10px] font-mono font-medium uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1">
          {kicker}
        </p>
      )}
      <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
        {title}
      </h2>
      <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
        {subtitle}
      </p>
    </div>
  );
}
