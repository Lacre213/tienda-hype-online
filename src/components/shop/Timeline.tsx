import { STATUS_LABEL } from "@/lib/constants";
import { dateTime } from "@/lib/format";
import type { HistoryEntry } from "@/lib/types";

export function StatusPill({ status }: { status: keyof typeof STATUS_LABEL }) {
  return (
    <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-fg">
      {STATUS_LABEL[status]}
    </span>
  );
}

export default function Timeline({ items }: { items: HistoryEntry[] }) {
  if (!items.length) return null;
  return (
    <ol className="relative ml-2 border-l-2 border-line">
      {[...items].reverse().map((h, i) => (
        <li key={i} className="mb-5 ml-5 last:mb-0">
          <span className={`absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full ${i === 0 ? "bg-accent" : "bg-line"}`} aria-hidden />
          <p className="text-sm font-bold">{STATUS_LABEL[h.status]}</p>
          {h.note && <p className="text-sm text-muted">{h.note}</p>}
          <p className="text-xs text-muted">{dateTime(h.at)}</p>
        </li>
      ))}
    </ol>
  );
}
