import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSection, SECTION_LABEL } from "@/lib/constants";
import { getCategories, getPublishedInfoPages, getSettings, settingText } from "@/lib/data";
import { CartProvider } from "@/components/shop/cart";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  if (!isSection(section)) return {};
  return {
    title: { absolute: `HYPE ${SECTION_LABEL[section]}`, template: `%s · HYPE ${SECTION_LABEL[section]}` },
  };
}

export default async function SectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  const [categories, settings, pages] = await Promise.all([getCategories(), getSettings(), getPublishedInfoPages()]);

  return (
    <CartProvider>
      <div
        data-section={section}
        className={`flex min-h-dvh flex-col bg-bg text-fg ${section === "men" ? "men-grain" : ""}`}
      >
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-surface focus:p-3">
          Saltar al contenido
        </a>
        <ShopHeader section={section} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <ShopFooter
          section={section}
          pages={pages}
          whatsapp={settingText(settings, "whatsapp_number")}
          email={settingText(settings, "contact_email")}
          hours={settingText(settings, "business_hours")}
        />
      </div>
    </CartProvider>
  );
}
