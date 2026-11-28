import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function EmptyState({
  icon = "bag",
  title,
  text,
  action,
  className = "",
}: {
  icon?: string;
  title: string;
  text?: string;
  action?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={`card flex flex-col items-center px-6 py-14 text-center ${className}`}>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-muted">
        <Icon name={icon} size={26} />
      </span>
      <p className="chrome-text mt-4 text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && (
        <Link href={action.href} className="btn btn-primary mt-6">
          {action.label}
        </Link>
      )}
    </div>
  );
}
