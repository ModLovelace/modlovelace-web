"use client";

import { ArrowRight } from "lucide-react";

const FORMATS = [
  {
    index: "01",
    tag: "FORMATO #1",
    title: "Revisión puntual",
    description:
      "Tienes una app móvil, un sistema web/desktop o una idea con IA y necesitas una auditoría técnica externa y honesta.",
    usdPrice: "USD 50–100",
    penPrice: "≈ S/ 190–375",
    duration: "60–90 min",
    payment: "100 % adelantado",
    featured: false,
    bullets: [
      "Revisión de arquitectura, código o flujos de IA.",
      "Diagnóstico de causa raíz y 3 pasos concretos.",
      "100 % descontable si luego contratas un mini proyecto.",
    ],
    cta: "Pedir revisión",
    subject: "Revisión puntual (USD 50–100)",
    hint: "Hola Enrique, me gustaría coordinar una revisión puntual para mi proyecto sobre...",
  },
  {
    index: "02",
    tag: "FORMATO #2 · RECOMENDADO",
    title: "Mini proyecto",
    description:
      "Necesitas algo construido y funcionando en producción: un prototipo, una extensión de tooling o una integración robusta.",
    usdPrice: "USD 200–400",
    penPrice: "≈ S/ 750–1,500",
    duration: "1 a 3 semanas",
    payment: "50 % inicio / 50 % entrega",
    featured: true,
    bullets: [
      "Alcance y entregable medible acordados por escrito.",
      "Avances funcionales visibles durante el desarrollo.",
      "Código probado, limpio y documentación técnica.",
    ],
    cta: "Contar mi proyecto",
    subject: "Mini proyecto (USD 200–400)",
    hint: "Hola Enrique, tengo en mente un mini proyecto con las siguientes características...",
  },
  {
    index: "03",
    tag: "FORMATO #3",
    title: "Acompañamiento",
    description:
      "Tu equipo ya está construyendo y buscas una mirada senior externa para decisiones de arquitectura, entregas o agentes de IA.",
    usdPrice: "USD 350/mes",
    penPrice: "≈ S/ 1,300/mes",
    duration: "Mensual, sin permanencia",
    payment: "Mes por adelantado",
    featured: false,
    bullets: [
      "Sesiones periódicas 1 a 1 o con tu equipo técnico.",
      "Revisión de decisiones, cuellos de botella y uso de IA.",
      "Lineamientos y notas escritas tras cada sesión.",
    ],
    cta: "Hablar del acompañamiento",
    subject: "Acompañamiento mensual (Desde USD 350/mes)",
    hint: "Hola Enrique, nos interesa contar con acompañamiento técnico mensual para nuestro equipo...",
  },
];

export function EditorialFormats() {
  const openContact = (subject: string, hint: string) => {
    window.dispatchEvent(
      new CustomEvent("modlovelace:open-contact", {
        detail: { subject, hint },
      })
    );
  };

  return (
    <section
      id="formatos"
      className="bg-[var(--background)] border-b border-[var(--border)] py-16 sm:py-20 lg:py-24"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 space-y-10">
        {/* Encabezado editorial */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
          <div className="space-y-3">
            <h2 className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]">
              Formatos de Colaboración
            </h2>
            <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
            <p className="text-xs sm:text-[13px] text-[var(--muted)] max-w-lg leading-relaxed">
              Tres maneras claras de empezar, de menor a mayor compromiso. Si no
              sabes cuál encaja con tu caso, la primera conversación es para
              definirlo.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              openContact(
                "Primera conversación (20 min, gratis)",
                "Hola Enrique, me gustaría agendar la primera conversación gratuita de 20 minutos sobre..."
              )
            }
            className="inline-flex items-center gap-3 px-4 py-3 border border-[var(--emerald)] bg-[var(--background)] hover:bg-[var(--emerald-solid)] hover:border-[var(--emerald-solid)] text-[var(--foreground)] hover:text-white text-[11px] font-mono uppercase tracking-[0.14em] transition-colors cursor-pointer shrink-0 group"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--emerald)] group-hover:bg-white transition-colors" />
            <span>Primera conversación · Gratis (20 min)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Grid de 3 columnas Swiss */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {FORMATS.map((fmt) => (
            <article
              key={fmt.index}
              className={`flex flex-col justify-between p-6 sm:p-7 bg-[var(--card)] transition-colors ${
                fmt.featured
                  ? "border-2 border-[var(--emerald)]"
                  : "border border-[var(--border)] hover:border-[var(--emerald)]/60"
              }`}
            >
              <div className="space-y-5">
                <div className="space-y-2">
                  <span
                    className={`block font-mono text-[10px] tracking-[0.18em] uppercase ${
                      fmt.featured
                        ? "text-[var(--emerald)] font-semibold"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {fmt.tag}
                  </span>
                  <h3 className="font-serif-editorial text-2xl sm:text-[26px] text-[var(--foreground)] leading-tight">
                    {fmt.title}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed min-h-[58px]">
                    {fmt.description}
                  </p>
                </div>

                {/* Precio USD + Soles alineado */}
                <div className="flex items-baseline justify-between gap-2 pt-3 pb-4 border-y border-[var(--border)]">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-[var(--foreground)] tracking-tight whitespace-nowrap">
                    {fmt.usdPrice}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--muted)] whitespace-nowrap">
                    {fmt.penPrice}
                  </span>
                </div>

                {/* Duración / Pago */}
                <div className="grid grid-cols-2 gap-3 text-[11px] min-h-[44px]">
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)] mb-0.5">
                      Duración
                    </span>
                    <span className="font-medium text-[var(--foreground)]">
                      {fmt.duration}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)] mb-0.5">
                      Pago
                    </span>
                    <span className="font-medium text-[var(--foreground)]">
                      {fmt.payment}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--muted)] leading-relaxed">
                  {fmt.bullets.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-[1.5px] bg-[var(--emerald)] shrink-0 mt-2"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openContact(fmt.subject, fmt.hint)}
                className={`mt-8 w-full py-3 px-4 font-mono text-[11px] uppercase tracking-[0.14em] font-semibold flex items-center justify-between transition-colors cursor-pointer group ${
                  fmt.featured
                    ? "bg-[var(--emerald-solid)] hover:bg-[var(--emerald-solid-hover)] text-white"
                    : "border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)]"
                }`}
              >
                <span>{fmt.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
