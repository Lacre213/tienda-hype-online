import type { Metadata } from "next";
import { getSettings, settingText } from "@/lib/data";
import { publicImage } from "@/lib/format";
import HomeChooser from "@/components/home/HomeChooser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "HYPE — MEN / WOMEN" },
  alternates: { canonical: "/" },
};

export default async function Home() {
  const s = await getSettings();
  return (
    <HomeChooser
      menImage={publicImage("catalogo", settingText(s, "home_men_image"))}
      womenImage={publicImage("catalogo", settingText(s, "home_women_image"))}
    />
  );
}
