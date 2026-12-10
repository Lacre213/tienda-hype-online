/**
 * BOCETO: grupos del inicio (Gorras, Torso, Calzado, Parte inferior, Accesorios) y sus
 * subcategorías. Si una subcategoría ya existe como categoría en la base de datos
 * (mismo "slug"), se enlaza a su catálogo; si no, se muestra como "Próximamente".
 */
/** photoFrom: categoría cuya foto (la del panel) se muestra al pasar el cursor; cutoutMen: producto recortado (sin fondo) para MEN; photoMen / photoWomen: foto completa para cada tienda. */
export type Group = { slug: string; name: string; photoFrom?: string; cutoutMen?: string; photoMen?: string; photoWomen?: string; icon?: "cabeza" | "torso" | "piernas"; iconImg?: string; subs: { slug: string; name: string; photoMen?: string }[] };

export const GROUPS: Group[] = [
  {
    slug: "cabeza",
    name: "Gorras",
    iconImg: "/brand/gorra-icono.png",
    photoFrom: "gorras",
    photoMen: "/muestras/gorras-men-negra.webp",
    subs: [{ slug: "gorras", name: "Gorras" }],
  },
  {
    slug: "parte-superior",
    name: "Torso",
    iconImg: "/brand/playera-icono.png",
    photoMen: "/muestras/superior-men-ia.webp?v=3",
    subs: [
      { slug: "playeras", name: "Playeras", photoMen: "/muestras/playeras-men-ia.webp?v=2" },
      { slug: "sudaderas", name: "Hoodies", photoMen: "/muestras/hoodies-men-ia.webp" },
      { slug: "camisas", name: "Camisas", photoMen: "/muestras/camisas-men-ia.webp?v=2" },
      { slug: "chamarras", name: "Chamarras", photoMen: "/muestras/chamarras-men-ia.webp?v=3" },
      { slug: "sueteres", name: "Suéteres", photoMen: "/muestras/sueteres-men-ia.webp?v=3" },
    ],
  },
  {
    slug: "parte-inferior",
    name: "Parte inferior",
    iconImg: "/brand/pantalon-icono.png",
    photoMen: "/muestras/inferior-men-ia.webp?v=2",
    subs: [
      { slug: "pantalones", name: "Pantalones" },
      { slug: "shorts", name: "Shorts" },
      { slug: "pants", name: "Pants" },
    ],
  },
  {
    slug: "calzado",
    name: "Calzado",
    iconImg: "/brand/tenis-icono.png",
    photoFrom: "sneakers",
    photoMen: "/muestras/calzado-men-ia.webp",
    photoWomen: "/muestras/calzado-women-ia.webp?v=2",
    subs: [
      { slug: "sneakers", name: "Sneakers" },
      { slug: "botas", name: "Botas" },
      { slug: "sandalias", name: "Sandalias" },
    ],
  },
  {
    slug: "accesorios",
    name: "Accesorios",
    iconImg: "/brand/lentes-icono.png",
    photoMen: "/muestras/accesorios-men-lentes.webp",
    subs: [{ slug: "accesorios", name: "Accesorios" }],
  },
];
