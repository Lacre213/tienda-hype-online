import Link from "next/link";
import Icon from "@/components/ui/Icon";
import type { Section } from "@/lib/types";

export default function PhotoSearchCTA({ section, category, compact = false }: { section: Section; category?: string; compact?: boolean }) {
  const href = `/${section}/buscar-por-foto${category ? `?categoria=${category}` : ""}`;
  if (compact) {
    return (
      <Link href={href} className="card flex items-center gap-4 p-4 transition-colors hover:border-accent">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ui bg-accent text-accent-fg">
          <Icon name="camera" />
        </span>
        <span>
          <span className="block font-bold">¿No encuentras lo que buscas?</span>
          <span className="block text-sm text-muted">Envíanos una fotografía y nosotros lo buscamos por ti.</span>
        </span>
        <Icon name="arrow" className="ml-auto shrink-0 text-muted" />
      </Link>
    );
  }
  return (
    <section
      className={`overflow-hidden rounded-card ${section === "men" ? "men-brushed border border-line" : "women-candy women-iridescent"} px-6 py-10 sm:px-10 sm:py-14`}
    >
      <p className="font-display text-4xl leading-none sm:text-6xl">¿No encuentras lo que buscas?</p>
      <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">Envíanos una fotografía y nosotros lo buscamos por ti.</p>
      <Link href={href} className="btn btn-primary mt-6">
        <Icon name="camera" size={20} /> Buscar por fotografía
      </Link>
    </section>
  );
}
