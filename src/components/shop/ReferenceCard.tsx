import Link from "next/link";
import type { SoldReference } from "@/lib/types";
import { publicImage } from "@/lib/format";

export default function ReferenceCard({ item }: { item: SoldReference }) {
  const img = item.reference_images?.[0];
  const src = publicImage("referencias", img?.thumb_path ?? img?.path);
  return (
    <Link href={`/${item.section}/referencias/${item.id}`} className="group relative block aspect-square overflow-hidden rounded-card bg-surface-2">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={item.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-10 text-white">
        {item.brand && <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">{item.brand}</p>}
        <p className="line-clamp-1 text-sm font-bold">{item.name}</p>
      </div>
    </Link>
  );
}
