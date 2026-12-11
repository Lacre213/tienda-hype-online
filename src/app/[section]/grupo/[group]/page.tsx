import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories } from "@/lib/data";
import { GROUPS } from "@/lib/groups";
import BackArrow from "@/components/shop/BackArrow";

export async function generateMetadata({ params }: { params: Promise<{ group: string }> }): Promise<Metadata> {
  const { group } = await params;
  return { title: GROUPS.find((g) => g.slug === group)?.name ?? "Categorías" };
}

/** Ancho (px) de cada nombre hecho con la letra de rayas en public/brand/categorias/sub-<slug>.png */
const LETTERED: Record<string, number> = {
  playeras: 1327, sudaderas: 1152, camisas: 1223, chamarras: 1596, sueteres: 1345,
  pantalones: 1664, shorts: 993, pants: 820, sneakers: 1368, sandalias: 1487,
};

/** BOCETO: subcategorías de un grupo (por ejemplo, Parte superior → Playeras, Sudaderas…). */
export default async function GroupPage({ params }: { params: Promise<{ section: string; group: string }> }) {
  const { section, group: slug } = await params;
  const group = GROUPS.find((g) => g.slug === slug);
  if (!group) notFound();
  const categories = await getCategories();
  const opt = section === "men" ? "men-option" : "women-option";

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-6xl">{group.name}</h1>
      <div className="mt-5">
        <BackArrow href={`/${section}#categorias`} label="Regresar al inicio" section={section} />
      </div>

      {/* Subcategorías en columnas altas, una junto a otra, con el nombre arriba. Todas miden lo mismo que las 5 de Torso,
          aunque el grupo tenga menos. Al pasar el cursor, la columna crece hasta volverse un cuadro. */}
      <div className="mt-6 flex justify-center gap-[var(--gap)] [--gap:0.5rem] [--h:min(44vw,520px)] sm:[--gap:1rem]" style={{ height: "var(--h)" }}>
        {group.subs.map((s) => {
          const cat = categories.find((c) => c.slug === s.slug);
          // Nombre horizontal arriba; si hay foto, aparece al pasar el cursor (cuando la columna se vuelve cuadro)
          const photo = section === "men" ? s.photoMen : undefined;
          // Nombre con la letra de rayas (mismo tamaño de letra en todas las columnas del grupo)
          const lettered = LETTERED[s.slug];
          const widest = Math.max(...group.subs.map((x) => LETTERED[x.slug] ?? 0));
          const fade = photo ? "group-hover:opacity-0 group-focus-visible:opacity-0" : "";
          const inner = (
            <>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full bg-black object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
              )}
              {lettered ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/brand/categorias/sub-${s.slug}.png`} alt="" className={`relative z-10 block h-auto transition-opacity duration-300 ${fade}`} style={{ width: `${(lettered / widest) * 86}%`, maxWidth: "15rem" }} />
              ) : (
                <span className={`font-display relative z-10 w-full whitespace-nowrap text-center leading-tight transition-opacity duration-300 ${fade}`} style={{ fontSize: "min(1.5rem, 18cqw)" }}>{s.name}</span>
              )}
            </>
          );
          const cls = `card group relative flex min-w-0 flex-[0_1_calc((100%_-_4*var(--gap))/5)] items-start [container-type:inline-size] justify-center overflow-hidden p-2 pt-4 transition-[flex] duration-300 ease-out hover:flex-[0_0_var(--h)] focus-visible:flex-[0_0_var(--h)] sm:p-3 sm:pt-6 ${opt}`;
          // MEN: algodón y marco azul marino vienen de .men-option (globals.css). WOMEN: algodón rosa.
          const cotton = section === "men" ? undefined : { background: "url(/textures/algodon-rosa.jpg) center / cover no-repeat" };
          return cat ? (
            <Link key={s.slug} href={`/${section}/catalogo/${s.slug}`} aria-label={s.name} className={cls} style={cotton}>
              {inner}
            </Link>
          ) : (
            <div key={s.slug} className={cls} style={cotton} aria-label={s.name}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}
