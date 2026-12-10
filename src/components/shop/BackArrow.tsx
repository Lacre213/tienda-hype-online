import Link from "next/link";

/** Flecha de regreso: solo el contorno grueso; el centro deja ver el fondo de la página. */
export default function BackArrow({ href, label, section }: { href: string; label: string; section: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="inline-flex h-12 w-16 items-center justify-center transition-transform hover:-translate-x-1"
      style={{ color: section === "men" ? "#0a1a6e" : "#000" }}
    >
      <svg viewBox="0 0 64 48" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinejoin="round" aria-hidden>
        <path d="M4 24 L26 4 V15 H60 V33 H26 V44 Z" />
      </svg>
    </Link>
  );
}
