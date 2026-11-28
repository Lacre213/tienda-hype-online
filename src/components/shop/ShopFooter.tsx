import Link from "next/link";
import type { Section } from "@/lib/types";
import { waLink } from "@/lib/format";

export default function ShopFooter({
  section,
  pages,
  whatsapp,
  email,
  hours,
}: {
  section: Section;
  pages: { slug: string; title: string }[];
  whatsapp: string;
  email: string;
  hours: string;
}) {
  const base = `/${section}`;
  const other = section === "men" ? "women" : "men";
  return (
    <footer className="men-solid shop-black mt-16 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="font-display text-2xl">HYPE {section.toUpperCase()}</p>
          <p className="mt-2 text-sm text-muted">
            ¿No encuentras lo que buscas?{" "}
            <Link href={`${base}/buscar-por-foto`} className="chrome-text font-bold text-fg underline underline-offset-4">
              Envíanos una foto
            </Link>
            .
          </p>
          <div className="mt-4 flex gap-2">
            <Link href={`/${other}`} className="chip text-xs">{other.toUpperCase()}</Link>
            <Link href="/" className="chip text-xs">Portada</Link>
          </div>
        </div>
        <div>
          <p className="chrome-text text-sm font-bold">Información</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {pages.map((p) => (
              <li key={p.slug}>
                <Link href={`${base}/info/${p.slug}`} className="hover:text-fg">{p.title}</Link>
              </li>
            ))}
            <li><Link href={`${base}/referencias`} className="hover:text-fg">Referencias</Link></li>
            <li><Link href={`${base}/mis-pedidos`} className="hover:text-fg">Mis pedidos</Link></li>
          </ul>
        </div>
        <div>
          <p className="chrome-text text-sm font-bold">Atención al cliente</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href={`${base}/atencion`} className="hover:text-fg">Escríbenos</Link></li>
            {whatsapp && (
              <li>
                <a href={waLink(whatsapp, "Hola, tengo una pregunta")} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
                  WhatsApp {whatsapp}
                </a>
              </li>
            )}
            {email && <li><a href={`mailto:${email}`} className="hover:text-fg">{email}</a></li>}
            {hours && <li>{hours}</li>}
          </ul>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-muted">© {new Date().getFullYear()} HYPE</p>
    </footer>
  );
}
