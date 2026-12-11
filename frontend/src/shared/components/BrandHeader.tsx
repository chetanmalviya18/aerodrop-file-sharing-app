interface BrandHeaderProps {
  title?: string;
  subtitle?: string;
}

export default function BrandHeader({
  title = "Direct File Transfer",
  subtitle = "Stream files or folders peer-to-peer without cloud storage.",
}: BrandHeaderProps) {
  return (
    <div className="mb-5">
      <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
        {title}
      </h1>
      <p className="text-xs text-[var(--text-secondary)] mt-1">{subtitle}</p>
    </div>
  );
}
