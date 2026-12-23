"use client";

import { ArrowRight, Terminal } from "lucide-react";
import { useDomainUrls } from "@/lib/urls";

export function LabFooterCta() {
  const { portfolioUrl } = useDomainUrls();

  return (
    <section className="py-16 sm:py-20 bg-[var(--background)]">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="p-8 sm:p-10 bg-[var(--card)] border border-[var(--border)] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--emerald)] font-semibold">
              <Terminal className="w-3.5 h-3.5" />
              <span>¿Tienes un reto técnico o quieres intercambiar ideas?</span>
            </div>
            <h2 className="font-poster text-2xl sm:text-3xl uppercase tracking-tight text-[var(--foreground)]">
              Construyamos software sólido juntos
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] max-w-xl leading-relaxed">
              Disponible para liderazgo técnico, arquitectura de soluciones
              (Mobile, Web y Desktop) y flujos con IA.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href={`${portfolioUrl}/#contacto`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--emerald-solid)] hover:bg-[var(--emerald-solid-hover)] text-white font-mono text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
            >
              <span>Iniciar Contacto</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href={portfolioUrl}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--background)] hover:border-[var(--emerald)] border border-[var(--border)] text-[var(--foreground)] font-mono text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
            >
              <span>Ver Portafolio</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
