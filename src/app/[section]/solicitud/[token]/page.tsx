import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabasePublic } from "@/lib/supabase/server";
import { dateShort } from "@/lib/format";
import type { FlowStatus, HistoryEntry, Section } from "@/lib/types";
import Timeline, { StatusPill } from "@/components/shop/Timeline";
import ProposalView, { type Alternative } from "@/components/shop/ProposalView";
import RememberToken from "@/components/shop/RememberToken";

export const metadata: Metadata = { title: "Mi solicitud", robots: { index: false, follow: false } };

type Req = {
  code: string;
  token: string;
  section: Section;
  status: FlowStatus;
  created_at: string;
  category: string | null;
  brand: string | null;
  model: string | null;
  description: string | null;
  size: string | null;
  size_system: string | null;
  color: string | null;
  customer_name: string;
  customer_response: string | null;
  proposal_sent_at: string | null;
  alternatives: Alternative[];
  order_token: string | null;
  history: HistoryEntry[];
};

export default async function RequestPage({ params }: { params: Promise<{ section: string; token: string }> }) {
  const { section, token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const { data } = await supabasePublic().rpc("get_request", { p_token: token });
  const r = data as Req | null;
  if (!r) notFound();

  const closed = ["cancelado", "cerrado", "pagado", "en_preparacion", "en_transito", "entregado"].includes(r.status);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <RememberToken kind="requests" token={r.token} />
      <p className="text-sm text-muted">Solicitud por fotografía · {dateShort(r.created_at)}</p>
      <h1 className="font-display mt-1 text-4xl sm:text-5xl">{r.code}</h1>
      <div className="mt-3"><StatusPill status={r.status} /></div>

      <div className="card mt-6 grid gap-2 p-4 text-sm sm:grid-cols-2">
        {r.category && <p><span className="text-muted">Categoría:</span> <b>{r.category}</b></p>}
        {r.brand && <p><span className="text-muted">Marca:</span> <b>{r.brand}</b></p>}
        {r.model && <p><span className="text-muted">Modelo:</span> <b>{r.model}</b></p>}
        {r.size && <p><span className="text-muted">Talla:</span> <b>{r.size} {r.size_system}</b></p>}
        {r.color && <p><span className="text-muted">Color:</span> <b>{r.color}</b></p>}
        {r.description && <p className="sm:col-span-2 text-muted">{r.description}</p>}
      </div>

      {r.order_token && (
        <Link href={`/${r.section}/pedido/${r.order_token}`} className="btn btn-primary mt-6 w-full">
          Ver mi pedido y pagar
        </Link>
      )}

      {r.proposal_sent_at && r.alternatives.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-3xl">Tu propuesta</h2>
          <p className="mt-1 text-sm text-muted">
            Hola {r.customer_name}, estas son las opciones que encontramos para ti. Elige la que te interese o pídenos más información.
          </p>
          <ProposalView token={r.token} alternatives={r.alternatives} response={r.customer_response} closed={closed || !!r.order_token} />
        </section>
      ) : (
        <div className="card mt-8 p-5 text-sm">
          <p className="font-bold">Estamos buscando tu producto</p>
          <p className="mt-1 text-muted">
            Cuando tengamos opciones confirmadas te avisaremos y las verás en esta página.
          </p>
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-bold">Seguimiento</h2>
        <Timeline items={r.history} />
      </section>

      <p className="mt-10 text-sm text-muted">
        ¿Tienes dudas? <Link href={`/${section}/atencion`} className="font-bold text-fg underline underline-offset-4">Escríbenos</Link>.
      </p>
    </div>
  );
}
