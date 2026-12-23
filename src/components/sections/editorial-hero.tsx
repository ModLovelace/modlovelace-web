import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";

export function EditorialHero() {
  return (
    <section
      aria-label="Presentación"
      className="bg-[var(--background)] border-b border-[var(--border)] overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 pt-12 sm:pt-16 lg:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-end">
          {/* Columna Izquierda: Nombre Monumental + Rol + Manifiesto */}
          <div className="lg:col-span-7 pb-6 lg:pb-16 space-y-6 lg:space-y-8">
            <h1 className="font-poster uppercase text-[var(--foreground)] text-[clamp(4.4rem,13vw,9.2rem)] leading-[0.98] tracking-[-0.015em] select-none">
              <span className="block">Enrique</span>
              <span className="block">Becerra</span>
            </h1>

            <p className="text-[11px] sm:text-xs font-mono font-medium tracking-[0.22em] uppercase text-[var(--emerald)]">
              Ingeniero de Soluciones &amp; Tech Lead · Mobile, Web &amp; Desktop
            </p>

            <p className="max-w-md text-sm sm:text-[15px] text-[var(--muted)] leading-[1.7]">
              Diseño y lidero soluciones de software de extremo a extremo,
              guiando equipos medianos de desarrolladores desde la arquitectura
              inicial hasta entregas en producción claras, probadas y sin deuda
              oculta.
            </p>

            <div className="pt-2 space-y-6">
              <div className="w-14 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />

              <div className="flex flex-wrap items-center gap-6 text-[11px] font-mono uppercase tracking-[0.16em]">
                <Link
                  href="#proyectos"
                  className="inline-flex items-center gap-2 text-[var(--foreground)] hover:text-[var(--emerald)] font-semibold transition-colors group"
                >
                  <span>Ver proyectos</span>
                  <ArrowDown className="w-3.5 h-3.5 text-[var(--emerald)] group-hover:translate-y-0.5 transition-transform" />
                </Link>
                <Link
                  href="#contacto"
                  className="inline-flex items-center gap-2 text-[var(--muted)] hover:text-[var(--emerald)] transition-colors group"
                >
                  <span>Conversemos</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Círculo Esmeralda + Retrato Editorial B&N */}
          <div className="lg:col-span-5 relative flex items-end justify-center lg:justify-end min-h-[360px] sm:min-h-[440px] lg:min-h-[520px]">
            {/* Círculo sólido verde esmeralda */}
            <div
              aria-hidden="true"
              className="absolute right-1/2 translate-x-1/2 lg:right-0 lg:translate-x-0 top-10 sm:top-12 lg:top-14 w-[270px] h-[270px] sm:w-[330px] sm:h-[330px] lg:w-[370px] lg:h-[370px] rounded-full bg-[var(--emerald)]"
            />

            {/* Retrato editorial B&N recortado descansando sobre el borde inferior */}
            <div className="relative z-10 w-[300px] sm:w-[370px] lg:w-[420px] aspect-[4/5] flex items-end justify-center">
              <Image
                src="/images/enrique-editorial-portrait-v2.png"
                alt="Enrique Becerra — Ingeniero de Soluciones"
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 640px) 300px, (max-width: 1024px) 370px, 420px"
                className="object-contain object-bottom grayscale contrast-[1.08] select-none pointer-events-none"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
