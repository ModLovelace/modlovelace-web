import { ArrowUpRight, TreePine } from "lucide-react";
import { LockerHero } from "@/components/sections/locker-hero";
import { NowSection } from "@/components/sections/now-section";
import { ProjectsSection } from "@/components/sections/projects-section";
import { InvestigationsSection } from "@/components/sections/investigations-section";
import { AboutSection } from "@/components/sections/about-section";
import { WorkFormatsSection } from "@/components/sections/work-formats-section";
import { ContactSection } from "@/components/sections/contact-section";

export default function Home() {
  return (
    <div className="flex flex-col space-y-0">
      <LockerHero />
      <NowSection />
      <ProjectsSection />
      <InvestigationsSection />
      <AboutSection />
      <WorkFormatsSection />
      <ContactSection />
      <div className="flex justify-center border-b border-border bg-background px-4 py-6">
        <a
          href="https://arbol-navidad.modlovelace.com"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <TreePine aria-hidden="true" className="size-4 text-accent" />
          Árbol de Navidad
          <ArrowUpRight aria-hidden="true" className="size-3.5 text-muted" />
        </a>
      </div>
    </div>
  );
}
