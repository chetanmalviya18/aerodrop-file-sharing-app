interface BrandHeaderProps {
  title?: string;
  subtitle?: string;
}

export default function BrandHeader({
  title = "Send Files",
  subtitle = "Share files or folders directly between devices.",
}: BrandHeaderProps) {
  return (
    <div className="pb-4 mb-5 border-b border-[var(--border-subtle)]">
      <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
        {title}
      </h1>
      <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
        {subtitle}
      </p>
    </div>
  );
}
