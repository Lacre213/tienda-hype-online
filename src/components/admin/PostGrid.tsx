"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Icon from "@/components/ui/Icon";
import { Empty, Loading, PageHeader, Segmented, useToast } from "./ui";
import { useDndSensors, removeUnreferenced } from "./ImageManager";
import { PUBLISH_LABEL } from "@/lib/constants";
import { friendlyError, money, publicImage } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { PublishStatus, Section } from "@/lib/types";

type Row = {
  id: string;
  section: Section;
  name: string;
  brand: string | null;
  status: PublishStatus;
  featured: boolean;
  sort: number;
  price?: number | null;
  images: { path: string; thumb_path: string | null; sort: number }[];
};

type Kind = "products" | "sold_references";
const CFG = {
  products: { imgTable: "product_images", bucket: "catalogo", base: "/admin/catalogo", title: "Catálogo", newLabel: "Crear publicación" },
  sold_references: { imgTable: "reference_images", bucket: "referencias", base: "/admin/referencias", title: "Referencias", newLabel: "Crear referencia" },
} as const;

const STATUS_DOT: Record<PublishStatus, string> = { publicado: "bg-[#1f7a3d]", borrador: "bg-[#8a5a00]", oculto: "bg-[#6b6b6b]" };

function Tile({ row, bucket, base, selecting, selected, onToggle, sortable }: {
  row: Row; bucket: string; base: string; selecting: boolean; selected: boolean; onToggle: () => void; sortable: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id, disabled: !sortable });
  const cover = [...row.images].sort((a, b) => a.sort - b.sort)[0];
  const src = publicImage(bucket, cover?.thumb_path ?? cover?.path);
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden rounded-ui bg-surface-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="pointer-events-none h-full w-full object-cover" loading="lazy" draggable={false} />
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-muted">Sin foto</span>
        )}
        <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold">
          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[row.status]}`} /> {PUBLISH_LABEL[row.status]}
        </span>
        {row.featured && <span className="absolute right-1.5 top-1.5 rounded-full bg-[#0a0a0a] p-1 text-white"><Icon name="star" size={12} /></span>}
        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">{row.section.toUpperCase()}</span>
        {selecting && (
          <span className={`absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white ${selected ? "bg-[#0a0a0a] text-white" : "bg-black/30"}`}>
            {selected && <Icon name="check" size={16} />}
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-1 text-xs font-semibold">{row.name || "Sin nombre"}</p>
      {row.price !== undefined && <p className="text-xs text-muted">{money(row.price) ?? "A consultar"}</p>}
    </>
  );
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }} className={isDragging ? "opacity-80" : ""}>
      {selecting ? (
        <button type="button" onClick={onToggle} className="block w-full text-left" aria-pressed={selected}>{body}</button>
      ) : sortable ? (
        <div {...attributes} {...listeners} className="touch-manipulation">
          <div className="cursor-grab">{body}</div>
          <Link href={`${base}/${row.id}`} className="mt-1 block text-xs font-bold underline">Editar</Link>
        </div>
      ) : (
        <Link href={`${base}/${row.id}`} className="block">{body}</Link>
      )}
    </li>
  );
}

export default function PostGrid({ kind }: { kind: Kind }) {
  const cfg = CFG[kind];
  const sb = supabaseBrowser();
  const toast = useToast();
  const sensors = useDndSensors();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [section, setSection] = useState<"all" | Section>("all");
  const [status, setStatus] = useState<"all" | PublishStatus>("all");
  const [q, setQ] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ordering, setOrdering] = useState(false);

  const load = useCallback(async () => {
    const cols = kind === "products" ? "id,section,name,brand,status,featured,sort,price,created_at" : "id,section,name,brand,status,featured,sort,created_at";
    const { data, error } = await sb
      .from(kind)
      .select(`${cols}, images:${cfg.imgTable}(path,thumb_path,sort)`)
      .order("sort")
      .order("created_at", { ascending: false });
    if (error) toast(friendlyError(error), "bad");
    setRows((data as unknown as Row[]) ?? []);
  }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) =>
        (section === "all" || r.section === section) &&
        (status === "all" || r.status === status) &&
        (!term || `${r.name} ${r.brand ?? ""}`.toLowerCase().includes(term)),
    );
  }, [rows, section, status, q]);

  const canSort = ordering && section !== "all" && status === "all" && !q && !selecting;

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id || !rows) return;
    const from = visible.findIndex((r) => r.id === active.id);
    const to = visible.findIndex((r) => r.id === over.id);
    const reordered = arrayMove(visible, from, to);
    const others = rows.filter((r) => !reordered.includes(r));
    setRows([...reordered, ...others]);
    const { error } = await sb.rpc("admin_reorder", { p_table: kind, p_ids: reordered.map((r) => r.id) });
    if (error) toast(friendlyError(error), "bad");
  }

  async function bulk(action: "publicar" | "ocultar" | "destacar" | "quitar" | "eliminar") {
    const ids = [...sel];
    if (!ids.length) return;
    if (action === "eliminar" && !confirm(`¿Eliminar ${ids.length} elemento(s)? Esta acción no se puede deshacer.`)) return;
    let error = null;
    if (action === "publicar") {
      const withPhotos = (rows ?? []).filter((r) => ids.includes(r.id) && r.images.length).map((r) => r.id);
      if (withPhotos.length < ids.length) toast("Las publicaciones sin foto no se publicaron", "bad");
      if (withPhotos.length) ({ error } = await sb.from(kind).update({ status: "publicado" }).in("id", withPhotos));
    } else if (action === "ocultar") ({ error } = await sb.from(kind).update({ status: "oculto" }).in("id", ids));
    else if (action === "destacar") ({ error } = await sb.from(kind).update({ featured: true }).in("id", ids));
    else if (action === "quitar") ({ error } = await sb.from(kind).update({ featured: false }).in("id", ids));
    else {
      const paths = (rows ?? []).filter((r) => ids.includes(r.id)).flatMap((r) => r.images.map((i) => i.path));
      ({ error } = await sb.from(kind).delete().in("id", ids));
      if (!error) await removeUnreferenced(cfg.imgTable, cfg.bucket, paths);
    }
    if (error) return toast(friendlyError(error), "bad");
    toast("Listo");
    setSel(new Set());
    setSelecting(false);
    load();
  }

  return (
    <div>
      <PageHeader
        title={cfg.title}
        subtitle={kind === "sold_references" ? "Productos que ya vendiste. No son comprables: solo generan confianza." : undefined}
        actions={<Link href={`${cfg.base}/nuevo`} className="btn btn-primary"><Icon name="plus" size={18} /> {cfg.newLabel}</Link>}
      />

      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap gap-3">
          <Segmented value={section} onChange={setSection} options={[{ value: "all", label: "Todo" }, { value: "men", label: "MEN" }, { value: "women", label: "WOMEN" }]} />
          <Segmented value={status} onChange={setStatus} options={[{ value: "all", label: "Todos" }, { value: "publicado", label: "Publicados" }, { value: "borrador", label: "Borradores" }, { value: "oculto", label: "Ocultos" }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="field max-w-xs" placeholder="Buscar por nombre o marca" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="btn btn-ghost" aria-pressed={selecting} onClick={() => { setSelecting(!selecting); setSel(new Set()); setOrdering(false); }}>
            {selecting ? "Cancelar selección" : "Seleccionar varios"}
          </button>
          <button type="button" className="btn btn-ghost" aria-pressed={ordering} onClick={() => { setOrdering(!ordering); setSelecting(false); }}>
            <Icon name="drag" size={18} /> {ordering ? "Terminar de ordenar" : "Ordenar"}
          </button>
        </div>
        {ordering && !canSort && <p className="hint">Para ordenar, elige MEN o WOMEN, “Todos” los estados y deja vacía la búsqueda.</p>}
        {canSort && <p className="hint">Mantén presionada una foto y arrástrala a su nuevo lugar. El orden se guarda solo.</p>}
      </div>

      {!rows ? (
        <Loading />
      ) : !visible.length ? (
        <Empty text={rows.length ? "No hay resultados con estos filtros." : "Todavía no hay nada aquí."} action={<Link href={`${cfg.base}/nuevo`} className="btn btn-primary">{cfg.newLabel}</Link>} />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={visible.map((r) => r.id)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
              {visible.map((r) => (
                <Tile
                  key={r.id}
                  row={r}
                  bucket={cfg.bucket}
                  base={cfg.base}
                  selecting={selecting}
                  selected={sel.has(r.id)}
                  sortable={canSort}
                  onToggle={() => setSel((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {selecting && sel.size > 0 && (
        <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-white p-3 lg:bottom-0 lg:left-60">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <b className="mr-2 text-sm">{sel.size} seleccionado(s)</b>
            <button className="btn btn-ghost min-h-10 text-sm" onClick={() => bulk("publicar")}>Publicar</button>
            <button className="btn btn-ghost min-h-10 text-sm" onClick={() => bulk("ocultar")}>Ocultar</button>
            <button className="btn btn-ghost min-h-10 text-sm" onClick={() => bulk("destacar")}>Destacar</button>
            <button className="btn btn-ghost min-h-10 text-sm" onClick={() => bulk("quitar")}>Quitar destacado</button>
            <button className="btn btn-danger min-h-10 text-sm" onClick={() => bulk("eliminar")}>Eliminar</button>
          </div>
        </div>
      )}
    </div>
  );
}
