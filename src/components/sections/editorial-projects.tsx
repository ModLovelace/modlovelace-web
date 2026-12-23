"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, FlaskConical, Globe, Package, Play, X } from "lucide-react";
import { buildLabHref, useDomainUrls } from "@/lib/urls";
import {
  GithubIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "@/components/icons";

type ProjectIconKey =
  | "instagram"
  | "youtube"
  | "linkedin"
  | "github"
  | "globe"
  | "package"
  | "download"
  | "play"
  | "lab";

interface ProjectLink {
  label: string;
  href: string;
  external?: boolean;
  icon: ProjectIconKey;
}

interface EditorialProject {
  index: string;
  title: string;
  subtitle: string;
  status: string;
  image: string;
  problem: string;
  solution: string;
  result: string;
  tech: string[];
  links: ProjectLink[];
}

const INDEPENDENT_PROJECTS: EditorialProject[] = [
  {
    index: "01",
    title: "Modfin",
    subtitle: "I+D Multiplataforma & Divulgación Técnica",
    status: "Activo · Semanal",
    image: "/images/projects/modfin.jpg",
    problem:
      "Muchas preguntas de ingeniería fuera de lo común quedan en teoría sin prototipos reales ni trazabilidad multiplataforma.",
    solution:
      "Laboratorio propio (@modfin_lovelace) donde construyo aplicaciones curiosas en código real (Mobile, Web y Desktop) con pipeline semanal automatizado e idempotente en Python y GitHub Actions (APIs oficiales de LinkedIn e Instagram).",
    result:
      "Experimentos técnicos semanales publicados con arquitectura limpia, escaneo automatizado de secretos y código verificable.",
    tech: [
      "Mobile · Web · Desktop",
      "Python",
      "GitHub Actions",
      "Graph & REST APIs",
      "R&D",
    ],
    links: [
      {
        label: "Instagram",
        href: "https://www.instagram.com/modfin_lovelace/",
        external: true,
        icon: "instagram",
      },
      {
        label: "YouTube",
        href: "https://www.youtube.com/@modlovelace",
        external: true,
        icon: "youtube",
      },
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/enrique-becerra-bo/",
        external: true,
        icon: "linkedin",
      },
      {
        label: "Lab Técnico",
        href: "lab:ai-lifecycle-hooks",
        external: true,
        icon: "lab",
      },
    ],
  },
  {
    index: "02",
    title: "Network JSON · DevTools",
    subtitle: "Dart DevTools · Open Source",
    status: "Open Source",
    image: "/images/projects/network-json-devtools.jpg",
    problem:
      "Inspeccionar tráfico HTTPS cifrado en Flutter durante depuración exponía credenciales en logs o obligaba a alterar código antes de compilar.",
    solution:
      "Extensión oficial para Dart DevTools con captura HTTP en tiempo real (dart:io, http, Dio), árbol JSON reactivo y descifrado local RSA-OAEP / AES-CBC en memoria.",
    result:
      "Publicada en pub.dev (v0.1.4) bajo licencia MIT como dev_dependency, con cero impacto en binarios release.",
    tech: ["Dart 3.11+", "DevTools Extension", "RSA-OAEP", "AES-CBC", "MIT"],
    links: [
      {
        label: "pub.dev",
        href: "https://pub.dev/packages/network_json_devtools",
        external: true,
        icon: "package",
      },
      {
        label: "GitHub",
        href: "https://github.com/ModLovelace/network_json_devtools",
        external: true,
        icon: "github",
      },
      {
        label: "Lab",
        href: "lab:network-json-devtools",
        external: true,
        icon: "lab",
      },
    ],
  },
  {
    index: "03",
    title: "Catjang-Sue",
    subtitle: "Desktop Multi-OS · Wayland & IA",
    status: "Open Source",
    image: "/images/projects/catjang.jpg",
    problem:
      "Las mascotas de escritorio consumían demasiada CPU y en Linux Wayland el seguimiento de cursor se congelaba fuera de la ventana.",
    solution:
      "Arquitectura en Electron con recorte transparente setShape(), física elástica de 16 segmentos y daemon nativo DBus contra GNOME Shell a 50Hz.",
    result:
      "54/54 tests de equivalencia aprobados, 0.2ms de latencia y empaquetado nativo para Linux, Windows y macOS.",
    tech: ["Electron", "Linux Wayland", "DBus 50Hz", "Node.js", "AI Hooks"],
    links: [
      {
        label: "Web Oficial",
        href: "https://catjang.modlovelace.com",
        external: true,
        icon: "globe",
      },
      {
        label: "GitHub",
        href: "https://github.com/ModLovelace/catjang-sue",
        external: true,
        icon: "github",
      },
      {
        label: "Releases",
        href: "https://github.com/ModLovelace/catjang-sue/releases/latest",
        external: true,
        icon: "download",
      },
    ],
  },
  {
    index: "04",
    title: "Regala Flores",
    subtitle: "Web Interactiva · Web Audio API",
    status: "Open Source",
    image: "/images/projects/regala-flores-v2.jpg",
    problem:
      "Las tarjetas digitales dependían de vídeos pesados o mezclaban controles de edición dentro del regalo que recibía el destinatario.",
    solution:
      "Separación entre configurador oficial (regalaflores.modlovelace.com) y vista limpia /s con 4 temáticas y síntesis Web Audio API continua.",
    result:
      "Carga instantánea sin archivos MP4/MP3, animaciones optimizadas para Safari/iOS y exportación rápida 9:16 y 1:1.",
    tech: ["React 19", "Vite", "Web Audio API", "Tailwind CSS", "Vercel"],
    links: [
      {
        label: "Configurar",
        href: "https://regalaflores.modlovelace.com",
        external: true,
        icon: "globe",
      },
      {
        label: "Demo",
        href: "https://flores.modlovelace.com",
        external: true,
        icon: "play",
      },
      {
        label: "GitHub",
        href: "https://github.com/ModLovelace/flores-amarillas-primavera",
        external: true,
        icon: "github",
      },
    ],
  },
  {
    index: "05",
    title: "StarForces Game",
    subtitle: "Motor Nativo Swift 6 · iOS 2.5D",
    status: "En Desarrollo",
    image: "/images/projects/starforces-game.jpg",
    problem:
      "Crear videojuegos nativos iOS suele exigir macOS/Xcode y motores pesados de propósito general con alto consumo de memoria.",
    solution:
      "Motor híbrido desacoplado en Swift 6: físicas puras a 60 FPS con colisiones OBB y SceneKit (Metal) 2.5D desplegado por USB desde Linux vía xtool.",
    result:
      "60 FPS estables (<1.5ms de loop budget), 32/32 tests aprobados e instalación directa en iPhone en <2 segundos.",
    tech: ["Swift 6", "iOS 17+", "SceneKit", "Metal", "xtool (Linux)"],
    links: [
      {
        label: "Ver en Lab",
        href: "lab:starforces-game",
        external: true,
        icon: "lab",
      },
    ],
  },
];

export function EditorialProjects() {
  const { labUrl } = useDomainUrls();
  const [activeProject, setActiveProject] = useState<EditorialProject | null>(
    null
  );
  const dialogRef = useRef<HTMLDialogElement>(null);

  const resolveLinkHref = (href: string) =>
    href.startsWith("lab:") ? buildLabHref(labUrl, href.slice(4)) : href;

  const renderLinkIcon = (icon: ProjectIconKey) => {
    switch (icon) {
      case "instagram":
        return <InstagramIcon className="w-3.5 h-3.5" />;
      case "youtube":
        return <YoutubeIcon className="w-3.5 h-3.5" />;
      case "linkedin":
        return <LinkedinIcon className="w-3.5 h-3.5" />;
      case "github":
        return <GithubIcon className="w-3.5 h-3.5" />;
      case "globe":
        return <Globe className="w-3.5 h-3.5" strokeWidth={1.7} />;
      case "package":
        return <Package className="w-3.5 h-3.5" strokeWidth={1.7} />;
      case "download":
        return <Download className="w-3.5 h-3.5" strokeWidth={1.7} />;
      case "play":
        return <Play className="w-3.5 h-3.5" strokeWidth={1.7} />;
      case "lab":
        return <FlaskConical className="w-3.5 h-3.5" strokeWidth={1.7} />;
    }
  };

  const renderIconActionBar = (project: EditorialProject) => (
    <div className="flex items-center gap-1.5">
      {project.links.map((link) => (
        <Link
          key={link.href}
          href={resolveLinkHref(link.href)}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noreferrer" : undefined}
          title={link.label}
          className="group/icon relative w-8 h-8 border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)] bg-[var(--background)] inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:outline-offset-2"
        >
          {renderLinkIcon(link.icon)}
          <span className="sr-only">{link.label}</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[var(--foreground)] text-[var(--background)] font-mono text-[9px] uppercase tracking-[0.12em] whitespace-nowrap opacity-0 group-hover/icon:opacity-100 group-focus-visible/icon:opacity-100 transition-opacity z-20"
          >
            {link.label}
          </span>
        </Link>
      ))}
    </div>
  );

  const openProject = (project: EditorialProject) => {
    setActiveProject(project);
    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.showModal();
      }
    });
  };

  const closeDialog = () => {
    dialogRef.current?.close();
  };

  // Fallback de clic en backdrop para navegadores sin <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
    };
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener("close", handleClose);
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  return (
    <section
      id="proyectos"
      className="bg-[var(--surface-alt)] border-b border-[var(--border)] py-16 sm:py-20 lg:py-24"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Columna Izquierda: Cabecera editorial de la sección */}
          <div className="lg:col-span-3 flex flex-col justify-between lg:min-h-[340px] space-y-6">
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-semibold uppercase tracking-[0.2em] leading-[1.4] text-[var(--foreground)]">
                Proyectos
                <br />
                Independientes
              </h2>
              <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
              <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.7] max-w-[240px]">
                Cinco iniciativas propias y open source diseñadas, construidas y
                mantenidas de forma independiente con código abierto, demos en
                vivo y divulgación técnica.
              </p>
            </div>

            <a
              href={labUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[var(--emerald)] hover:text-[var(--foreground)] transition-colors group w-fit"
            >
              <span>Explorar lab técnico</span>
              <span aria-hidden="true" className="group-hover:translate-x-0.5 transition-transform">
                ↗
              </span>
            </a>
          </div>

          {/* Columnas Derechas: Modfin (#01) destacado + Grid 2×2 simétrico (02–05) */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-7">
            {INDEPENDENT_PROJECTS.map((project, idx) =>
              idx === 0 ? (
                <article
                  key={project.index}
                  className="group sm:col-span-2 grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch pb-7 border-b border-[var(--border)]"
                >
                  <button
                    type="button"
                    onClick={() => openProject(project)}
                    className="md:col-span-7 relative w-full aspect-[16/10] bg-[var(--surface-frame)] border border-[var(--border)] group-hover:border-[var(--emerald)] p-2.5 flex items-center justify-center overflow-hidden transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:outline-offset-4"
                  >
                    <div className="relative w-full aspect-video overflow-hidden shadow-sm bg-neutral-900">
                      <Image
                        src={project.image}
                        alt={`${project.title} — ${project.subtitle}`}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 60vw, 560px"
                        className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  </button>

                  <div className="md:col-span-5 flex flex-col justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => openProject(project)}
                      className="text-left space-y-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:outline-offset-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="font-mono text-2xl leading-none text-[var(--emerald)] font-light pt-0.5 shrink-0">
                            {project.index}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <h3 className="text-sm sm:text-base font-semibold uppercase tracking-[0.14em] text-[var(--foreground)] group-hover:text-[var(--emerald)] transition-colors">
                              {project.title}
                            </h3>
                            <p className="text-[11px] text-[var(--muted)] leading-snug">
                              {project.subtitle}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[var(--emerald)]/40 bg-[var(--emerald-soft)] text-[var(--emerald)] font-semibold">
                          {project.status}
                        </span>
                      </div>

                      <span
                        aria-hidden="true"
                        className="block w-10 h-[2px] bg-[var(--emerald)] transition-all duration-300 group-hover:w-16"
                      />

                      <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.65]">
                        {project.solution}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {project.tech.slice(0, 4).map((item) => (
                          <span
                            key={item}
                            className="px-2 py-0.5 border border-[var(--border)] bg-[var(--background)] font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--muted)]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </button>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2.5">
                      {renderIconActionBar(project)}

                      <button
                        type="button"
                        onClick={() => openProject(project)}
                        className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Detalles +
                      </button>
                    </div>
                  </div>
                </article>
              ) : (
                <article
                  key={project.index}
                  className="group flex flex-col h-full justify-between"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => openProject(project)}
                      className="w-full flex flex-col text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:outline-offset-4"
                    >
                      {/* Encabezado numerado */}
                      <div className="flex items-start justify-between gap-3 mb-3 min-h-[54px]">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="font-mono text-lg leading-none text-[var(--foreground)]/80 font-light pt-0.5 shrink-0">
                            {project.index}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--foreground)] group-hover:text-[var(--emerald)] transition-colors">
                              {project.title}
                            </h3>
                            <p className="text-[11px] text-[var(--muted)] leading-snug">
                              {project.subtitle}
                            </p>
                            <span
                              aria-hidden="true"
                              className="block w-6 h-[1.5px] bg-[var(--emerald)] mt-2 transition-all duration-300 group-hover:w-10"
                            />
                          </div>
                        </div>

                        <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[var(--border)] bg-[var(--background)] text-[var(--muted)]">
                          {project.status}
                        </span>
                      </div>

                      {/* Marco limpio con vista completa 16:9 */}
                      <div className="relative w-full aspect-[16/10] bg-[var(--surface-frame)] border border-[var(--border)] group-hover:border-[var(--emerald)] p-2.5 flex items-center justify-center overflow-hidden transition-colors">
                        <div className="relative w-full aspect-video overflow-hidden shadow-sm bg-neutral-900">
                          <Image
                            src={project.image}
                            alt={`${project.title} — ${project.subtitle}`}
                            fill
                            loading="lazy"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 440px"
                            className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Barra inferior visible con iconos uniformes + Detalles */}
                  <div className="pt-3 mt-3 border-t border-[var(--border)] flex items-center justify-between gap-2.5">
                    {renderIconActionBar(project)}

                    <button
                      type="button"
                      onClick={() => openProject(project)}
                      className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Detalles +
                    </button>
                  </div>
                </article>
              )
            )}
          </div>
        </div>
      </div>

      {/* Modal nativo <dialog> con ficha técnica del caso */}
      <dialog
        ref={dialogRef}
        aria-labelledby="project-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(92vw,720px)] max-h-[90vh] overflow-y-auto p-0 bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-2xl"
      >
        {activeProject && (
          <div>
            <div className="relative w-full aspect-video bg-[var(--surface-frame)] border-b border-[var(--border)]">
              <Image
                src={activeProject.image}
                alt={activeProject.title}
                fill
                sizes="720px"
                className="object-cover object-center"
              />
              <button
                type="button"
                onClick={closeDialog}
                autoFocus
                aria-label="Cerrar caso técnico"
                className="absolute top-3 right-3 w-9 h-9 bg-[var(--card)]/92 text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="space-y-2 border-b border-[var(--border)] pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.18em]">
                  <span className="text-[var(--emerald)] font-semibold">
                    {activeProject.index} / {activeProject.subtitle}
                  </span>
                  <span className="px-2.5 py-0.5 border border-[var(--border)] text-[var(--muted)]">
                    {activeProject.status}
                  </span>
                </div>
                <h2
                  id="project-dialog-title"
                  className="font-poster uppercase text-3xl sm:text-4xl tracking-tight text-[var(--foreground)]"
                >
                  {activeProject.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs leading-relaxed">
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--emerald)]">
                    Problema
                  </span>
                  <p className="text-[var(--muted)]">{activeProject.problem}</p>
                </div>
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--emerald)]">
                    Solución
                  </span>
                  <p className="text-[var(--muted)]">{activeProject.solution}</p>
                </div>
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--emerald)]">
                    Resultado
                  </span>
                  <p className="text-[var(--foreground)] font-medium">
                    {activeProject.result}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {activeProject.tech.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 border border-[var(--border)] bg-[var(--surface-alt)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[var(--border)]">
                <div className="flex flex-wrap items-center gap-2">
                  {activeProject.links.map((link) => (
                    <Link
                      key={link.href}
                      href={resolveLinkHref(link.href)}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noreferrer" : undefined}
                      className="inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--emerald)] text-[var(--emerald)] hover:bg-[var(--emerald-solid)] hover:border-[var(--emerald-solid)] hover:text-white font-mono text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors"
                    >
                      {renderLinkIcon(link.icon)}
                      <span>{link.label}</span>
                    </Link>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={closeDialog}
                  className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
