import type { Metadata } from "next";
import { LabSection } from "@/components/sections/lab-section";
import { LabFooterCta } from "@/components/sections/lab-footer-cta";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Laboratorio Técnico & Bitácora de Ingeniería",
  description:
    "Subdominio dedicado a laboratorios, experimentos activos y soluciones a bajo nivel vinculadas a los proyectos de Enrique Becerra (ModLovelace): StarForcesGame (Swift 6/iOS), Catjang (GNOME 50/Wayland), Network JSON DevTools, Web Audio API e IA.",
  alternates: {
    canonical: `https://${siteConfig.labDomain}`,
  },
  openGraph: {
    title: "Laboratorio Técnico & Bitácora de Ingeniería | Enrique Becerra",
    description:
      "Bitácora técnica, arquitectura de software y experimentos de ingeniería en lab.modlovelace.com.",
    url: `https://${siteConfig.labDomain}`,
  },
};

export default function LabPage() {
  return (
    <div className="flex flex-col">
      <LabSection isStandalonePage={true} />
      <LabFooterCta />
    </div>
  );
}
