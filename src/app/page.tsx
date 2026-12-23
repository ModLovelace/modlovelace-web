import { EditorialHero } from "@/components/sections/editorial-hero";
import { EditorialProjects } from "@/components/sections/editorial-projects";
import { EditorialSkillsImpact } from "@/components/sections/editorial-skills-impact";
import { LabSection } from "@/components/sections/lab-section";
import { EditorialFormats } from "@/components/sections/editorial-formats";
import { EditorialConnect } from "@/components/sections/editorial-connect";

export default function Home() {
  return (
    <div className="flex flex-col">
      <EditorialHero />
      <EditorialProjects />
      <EditorialSkillsImpact />
      <LabSection />
      <EditorialFormats />
      <EditorialConnect />
    </div>
  );
}
