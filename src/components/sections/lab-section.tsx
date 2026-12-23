"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FlaskConical,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ExternalLink,
  Layers,
} from "lucide-react";

import { LAB_ENTRIES } from "@/data/lab";
import { buildLabHref, useDomainUrls } from "@/lib/urls";

interface LabSectionProps {
  isStandalonePage?: boolean;
}

const FILTER_TABS = [
  { id: "todos", label: "Todos los Avances" },
  { id: "gaming", label: "Videojuegos (iOS / SceneKit)" },
  { id: "gatito", label: "Catjang Lab (Linux / Wayland)" },
  { id: "devtools", label: "Flutter & DevTools" },
  { id: "ia", label: "Agentes de IA" },
  { id: "audio", label: "Web Audio & Síntesis" },
  { id: "movil", label: "Arquitectura Móvil" },
];

export function LabSection({ isStandalonePage = false }: LabSectionProps) {
  const { portfolioUrl, labUrl } = useDomainUrls();
  const [activeFilter, setActiveFilter] = useState<string>("todos");
  const [expandedId, setExpandedId] = useState<string | null>("starforces-game");

  useEffect(() => {
    if (!isStandalonePage) return;
    const syncFromHash = () => {
      if (typeof window === "undefined" || !window.location.hash) return;
      const hashId = window.location.hash.replace("#", "");
      if (LAB_ENTRIES.some((e) => e.id === hashId)) {
        setActiveFilter("todos");
        setExpandedId(hashId);
      }
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [isStandalonePage]);

  // Modo resumen para el landing page: SOLO los 2 últimos temas actualizados
  if (!isStandalonePage) {
    const latestTwo = LAB_ENTRIES.slice(0, 2);

    return (
      <section
        id="lab"
        className="bg-[var(--surface-alt)] border-b border-[var(--border)] py-16 sm:py-20 lg:py-24 scroll-mt-24"
      >
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
          {/* Encabezado Editorial */}
          <div className="flex flex-col md:flex-row md:items-end justify-between pb-8 mb-8 border-b border-[var(--border)] gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold text-[var(--emerald)] uppercase tracking-[0.2em]">
                <FlaskConical className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Lab / Bitácora Técnica · Últimos Avances</span>
              </div>
              <h2 className="font-poster text-3xl sm:text-5xl tracking-[-0.01em] uppercase text-[var(--foreground)] leading-[0.95]">
                Experimentos, Bitácora &amp; Avances
              </h2>
              <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
              <p className="text-xs sm:text-[13px] text-[var(--muted)] max-w-2xl leading-[1.7]">
                Resumen de los 2 últimos temas actualizados sobre los proyectos
                que construyo e investigo. El archivo completo de laboratorios
                especiales vive en su subdominio dedicado.
              </p>
            </div>

            <a
              href={labUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-3 border border-[var(--emerald)] bg-[var(--background)] hover:bg-[var(--emerald-solid)] hover:border-[var(--emerald-solid)] text-[var(--foreground)] hover:text-white font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors shrink-0 group w-fit"
            >
              <span>Ir al Laboratorio · lab.modlovelace.com</span>
              <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>

          {/* Grilla de resumen: únicamente los 2 últimos temas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {latestTwo.map((entry, idx) => (
              <article
                key={entry.id}
                className="group bg-[var(--card)] border border-[var(--border)] hover:border-[var(--emerald)] p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors"
              >
                <div className="space-y-4">
                  {/* Metadatos superiores */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px] font-mono">
                      <span className="font-semibold text-[var(--emerald)] uppercase tracking-[0.12em]">
                        {entry.categoryLabel}
                      </span>
                      <span className="text-[var(--border)]">/</span>
                      <span className="text-[var(--muted)] uppercase tracking-[0.1em]">
                        {entry.date}
                      </span>
                    </div>

                    <span
                      className={`text-[9px] sm:text-[10px] font-mono font-semibold uppercase tracking-[0.16em] px-2.5 py-0.5 border shrink-0 ${
                        entry.status === "Completado"
                          ? "border-[var(--emerald)]/40 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                          : "border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)]"
                      }`}
                    >
                      {entry.status}
                    </span>
                  </div>

                  {/* Vínculo explícito con proyecto */}
                  {entry.relatedProject && (
                    <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 border border-[var(--emerald)]/35 bg-[var(--emerald-soft)] text-[10px] font-mono text-[var(--foreground)]">
                      <Layers className="w-3 h-3 text-[var(--emerald)] shrink-0" />
                      <span className="text-[var(--muted)] uppercase tracking-[0.08em]">
                        Proyecto vinculado:
                      </span>
                      <span className="font-semibold text-[var(--emerald)]">
                        {entry.relatedProject.name}
                      </span>
                      <span className="text-[var(--muted)]">
                        · {entry.relatedProject.role}
                      </span>
                    </div>
                  )}

                  {/* Título & Resumen */}
                  <div className="space-y-2.5">
                    <h3 className="font-serif-editorial text-xl sm:text-2xl text-[var(--foreground)] group-hover:text-[var(--emerald)] transition-colors leading-snug">
                      {entry.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.7] line-clamp-3">
                      {entry.summary}
                    </p>
                  </div>

                  {/* Tags compactos */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 border border-[var(--border)] bg-[var(--surface-alt)] text-[10px] font-mono text-[var(--muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Métricas clave + enlace directo al subdominio */}
                <div className="space-y-4 pt-4 border-t border-[var(--border)]/70">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono">
                    {entry.metrics.slice(0, 3).map((m) => (
                      <div key={m.label} className="flex items-center gap-1.5">
                        <span className="text-[var(--muted)]">{m.label}:</span>
                        <span className="font-semibold text-[var(--foreground)]">
                          {m.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <a
                      href={buildLabHref(labUrl, entry.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--emerald)] hover:text-[var(--foreground)] transition-colors"
                    >
                      <span>Abrir experimento en Lab</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      {`0${idx + 1} / RECIENTE`}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Barra inferior discreta hacia el archivo completo */}
          <div className="mt-7 pt-5 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
            <span>
              Mostrando los 2 últimos avances de {LAB_ENTRIES.length} laboratorios
              vinculados a proyectos reales
            </span>
            <a
              href={labUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--emerald)] hover:text-[var(--foreground)] font-semibold transition-colors whitespace-nowrap"
            >
              <span>Ver archivo completo en lab.modlovelace.com</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Modo subdominio completo (lab.modlovelace.com / lab.localhost:3000)
  const filteredEntries =
    activeFilter === "todos"
      ? LAB_ENTRIES
      : LAB_ENTRIES.filter((entry) => entry.category === activeFilter);

  return (
    <section
      id="lab"
      className="bg-[var(--surface-alt)] border-b border-[var(--border)] py-16 sm:py-20 lg:py-24 scroll-mt-24"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* Barra superior de retorno al portafolio principal */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border)] text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
          <a
            href={portfolioUrl}
            className="inline-flex items-center gap-2 text-[var(--emerald)] hover:text-[var(--foreground)] font-semibold transition-colors"
          >
            <span>← Volver al Portafolio (modlovelace.com)</span>
          </a>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--emerald)]" />
            <span>lab.modlovelace.com · Subdominio de Investigación &amp; Proyectos</span>
          </div>
        </div>

        {/* Encabezado Editorial */}
        <div className="flex flex-col md:flex-row md:items-end justify-between pb-8 mb-8 border-b border-[var(--border)] gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold text-[var(--emerald)] uppercase tracking-[0.2em]">
              <FlaskConical className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Lab / Bitácora Técnica</span>
            </div>
            <h1 className="font-poster text-3xl sm:text-5xl tracking-[-0.01em] uppercase text-[var(--foreground)] leading-[0.95]">
              Experimentos, Bitácora &amp; Avances
            </h1>
            <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
            <p className="text-xs sm:text-[13px] text-[var(--muted)] max-w-2xl leading-[1.7]">
              Investigaciones técnicas, prototipos de bajo nivel y decisiones de
              arquitectura vinculadas a los proyectos que construí y estoy
              construyendo, documentadas con métricas reales.
            </p>
          </div>
        </div>

        {/* Filtros de Categoría */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-[var(--emerald-solid)] border-[var(--emerald-solid)] text-white font-semibold"
                    : "bg-[var(--card)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--emerald)] hover:text-[var(--foreground)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Lista Acordeón de Experimentos / Artículos */}
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const isExpanded = expandedId === entry.id;

            return (
              <article
                key={entry.id}
                id={entry.id}
                className={`border transition-colors bg-[var(--card)] scroll-mt-28 ${
                  isExpanded
                    ? "border-[var(--emerald)]"
                    : "border-[var(--border)] hover:border-[var(--emerald)]/60"
                }`}
              >
                {/* Cabecera del Experimento */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  aria-expanded={isExpanded}
                  className="w-full p-5 sm:p-7 text-left cursor-pointer space-y-4 focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:-outline-offset-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px] font-mono">
                      <span className="font-semibold text-[var(--emerald)] uppercase tracking-[0.12em]">
                        {entry.categoryLabel}
                      </span>
                      <span className="text-[var(--border)]">/</span>
                      <span className="text-[var(--muted)] uppercase tracking-[0.1em]">
                        {entry.date}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-[9px] sm:text-[10px] font-mono font-semibold uppercase tracking-[0.16em] px-2.5 py-0.5 border ${
                          entry.status === "Completado"
                            ? "border-[var(--emerald)]/40 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                            : "border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)]"
                        }`}
                      >
                        {entry.status}
                      </span>

                      <span className="w-7 h-7 border border-[var(--border)] bg-[var(--background)] flex items-center justify-center text-[var(--muted)]">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Badge de proyecto vinculado */}
                  {entry.relatedProject && (
                    <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 border border-[var(--emerald)]/35 bg-[var(--emerald-soft)] text-[10px] font-mono text-[var(--foreground)]">
                      <Layers className="w-3 h-3 text-[var(--emerald)] shrink-0" />
                      <span className="text-[var(--muted)] uppercase tracking-[0.08em]">
                        Proyecto vinculado:
                      </span>
                      <span className="font-semibold text-[var(--emerald)]">
                        {entry.relatedProject.name}
                      </span>
                      <span className="text-[var(--muted)]">
                        · {entry.relatedProject.role}
                      </span>
                    </div>
                  )}

                  {/* Título & Resumen */}
                  <div className="space-y-2">
                    <h2 className="font-serif-editorial text-xl sm:text-2xl text-[var(--foreground)] leading-snug">
                      {entry.title}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.7] max-w-4xl">
                      {entry.summary}
                    </p>
                  </div>

                  {/* Tags & Métricas */}
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)]/70">
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 border border-[var(--border)] bg-[var(--surface-alt)] text-[10px] font-mono text-[var(--muted)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono min-w-0">
                      {entry.metrics.map((m) => (
                        <div key={m.label} className="flex items-center gap-1.5">
                          <span className="text-[var(--muted)]">{m.label}:</span>
                          <span className="font-semibold text-[var(--foreground)]">
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </button>

                {/* Contenido Extendido */}
                {isExpanded && (
                  <div className="px-5 pb-6 sm:px-7 sm:pb-7 pt-5 border-t border-[var(--border)] bg-[var(--background)]/60 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="p-5 bg-[var(--card)] border border-[var(--border)] space-y-2">
                        <span className="block text-[10px] font-mono font-semibold text-[var(--emerald)] uppercase tracking-[0.16em]">
                          El Reto Técnico / Desafío
                        </span>
                        <p className="text-xs text-[var(--muted)] leading-[1.7]">
                          {entry.details.problem}
                        </p>
                      </div>

                      <div className="p-5 bg-[var(--card)] border border-[var(--border)] space-y-2">
                        <span className="block text-[10px] font-mono font-semibold text-[var(--emerald)] uppercase tracking-[0.16em]">
                          Solución Arquitectónica
                        </span>
                        <p className="text-xs text-[var(--muted)] leading-[1.7]">
                          {entry.details.solution}
                        </p>
                      </div>
                    </div>

                    {/* Conclusión de Ingeniería */}
                    <div className="p-4 bg-[var(--emerald-soft)] border border-[var(--emerald)]/35 flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-[var(--emerald)] shrink-0 mt-0.5" />
                      <p className="text-xs text-[var(--foreground)] leading-[1.65]">
                        <strong>Conclusión de ingeniería:</strong>{" "}
                        {entry.details.keyTakeaway}
                      </p>
                    </div>

                    {/* Fragmento de Código */}
                    {entry.details.codeSnippet && (
                      <div className="space-y-2 min-w-0 max-w-full">
                        <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
                          Fragmento de implementación
                        </span>
                        <pre className="max-w-full p-4 bg-[#0d110f] text-[#e5ece8] text-[11px] sm:text-xs font-mono overflow-x-auto border border-[#252f2a] leading-relaxed">
                          <code>{entry.details.codeSnippet}</code>
                        </pre>
                      </div>
                    )}

                    {/* Enlaces externos / proyecto vinculado */}
                    {(entry.link || entry.relatedProject?.url) && (
                      <div className="pt-1 flex flex-wrap items-center justify-end gap-3">
                        {entry.relatedProject?.url &&
                          entry.relatedProject.url !== entry.link?.url && (
                            <Link
                              href={entry.relatedProject.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--border)] hover:border-[var(--emerald)] bg-[var(--card)] text-[var(--foreground)] hover:text-[var(--emerald)] font-mono text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
                            >
                              <span>Ver proyecto: {entry.relatedProject.name}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        {entry.link && (
                          <Link
                            href={entry.link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--emerald-solid)] bg-[var(--emerald-solid)] hover:bg-[var(--emerald-solid-hover)] text-white font-mono text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
                          >
                            <span>{entry.link.label}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
