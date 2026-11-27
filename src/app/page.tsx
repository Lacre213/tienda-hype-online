import type { Metadata } from "next";
import HomeChooser from "@/components/home/HomeChooser";

export const metadata: Metadata = {
  title: { absolute: "HYPE — WOMEN / MEN" },
  alternates: { canonical: "/" },
};

export default function Home() {
  return <HomeChooser />;
}
