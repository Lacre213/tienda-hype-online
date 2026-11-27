import type { Metadata } from "next";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase/server";
import { getSettings, settingText } from "@/lib/data";
import { waLink } from "@/lib/format";
import type { Section } from "@/lib/types";
import ChatBox from "@/components/shop/ChatBox";
import Icon from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Atención al cliente" };

export default async function SupportPage({ params }: { params: Promise<{ section: string }> }) {
  const section = (await params).section as Section;
  const [settings, { data: faqs }] = await Promise.all([
    getSettings(),
    supabasePublic().from("faq_entries").select("id,question,answer").eq("active", true).order("sort"),
  ]);
  const whatsapp = settingText(settings, "whatsapp_number");
  const hours = settingText(settings, "business_hours");

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6">
      <h1 className="font-display text-4xl sm:text-5xl">Atención al cliente</h1>
      {hours && <p className="mt-2 text-muted">Horario: {hours}</p>}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <ChatBox section={section} />

        <aside className="space-y-4">
          <Link href={`/${section}/buscar-por-foto`} className="card flex items-center gap-3 p-4 hover:border-accent">
            <Icon name="camera" /> <span className="font-bold">Buscar un producto por foto</span>
          </Link>
          <Link href={`/${section}/mis-pedidos`} className="card flex items-center gap-3 p-4 hover:border-accent">
            <Icon name="box" /> <span className="font-bold">Seguimiento de mis pedidos</span>
          </Link>
          {whatsapp && (
            <a href={waLink(whatsapp, "Hola, tengo una pregunta")} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 p-4 hover:border-accent">
              <Icon name="whatsapp" /> <span className="font-bold">WhatsApp</span>
            </a>
          )}

          {faqs && faqs.length > 0 && (
            <div>
              <h2 className="mb-2 mt-6 text-lg font-bold">Preguntas frecuentes</h2>
              <div className="space-y-2">
                {faqs.map((f) => (
                  <details key={f.id} className="card p-4">
                    <summary className="cursor-pointer font-bold">{f.question}</summary>
                    <p className="mt-2 whitespace-pre-line text-sm text-muted">{f.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
