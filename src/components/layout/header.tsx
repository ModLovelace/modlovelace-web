"use client";

import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { siteConfig } from "@/config/site";
import { useDomainUrls } from "@/lib/urls";
import {
  GithubIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "@/components/icons";

export function Header() {
  const { portfolioUrl, isLabHost } = useDomainUrls();

  const navItems = isLabHost
    ? [
        { label: "Portafolio", href: portfolioUrl, active: false },
        { label: "Proyectos", href: `${portfolioUrl}/#proyectos`, active: false },
        { label: "Capacidades", href: `${portfolioUrl}/#capacidades`, active: false },
        { label: "Lab", href: "/", active: true },
        { label: "Formatos", href: `${portfolioUrl}/#formatos`, active: false },
        { label: "Contacto", href: `${portfolioUrl}/#contacto`, active: false },
      ]
    : [
        { label: "Proyectos", href: "/#proyectos", active: false },
        { label: "Capacidades", href: "/#capacidades", active: false },
        { label: "Lab", href: "/#lab", active: false },
        { label: "Formatos", href: "/#formatos", active: false },
        { label: "Contacto", href: "/#contacto", active: false },
      ];

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border)] transition-colors">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 h-auto sm:h-[76px] py-3 sm:py-0 grid grid-cols-2 sm:grid-cols-3 items-center gap-3">
        {/* Izquierda: micro-leyenda editorial */}
        <div className="hidden sm:flex flex-col leading-[1.35] text-[10px] font-mono tracking-[0.18em] uppercase text-[var(--muted)]">
          <span>{isLabHost ? "Bitácora de ingeniería" : "Diseñando soluciones"}</span>
          <span>{isLabHost ? "& experimentos reales" : "de ingeniería reales"}</span>
        </div>

        {/* Centro: Monograma editorial E / B */}
        <div className="flex items-center justify-start sm:justify-center">
          <a
            href={isLabHost ? portfolioUrl : "/"}
            className="group relative inline-flex items-center justify-center w-12 h-11 text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-[var(--emerald)] focus-visible:outline-offset-4"
            aria-label="Enrique Becerra — Inicio"
          >
            <span className="font-serif-editorial text-[19px] leading-none -translate-x-2 -translate-y-1.5 group-hover:text-[var(--emerald)] transition-colors">
              E
            </span>
            <span
              aria-hidden="true"
              className="absolute w-9 h-[1.5px] bg-[var(--emerald)] -rotate-45 transition-transform duration-300 group-hover:scale-110"
            />
            <span className="font-serif-editorial text-[19px] leading-none translate-x-2 translate-y-2 group-hover:text-[var(--emerald)] transition-colors">
              B
            </span>
          </a>
        </div>

        {/* Derecha: Redes + PORTFOLIO/LAB 2026 + ThemeToggle */}
        <div className="flex items-center justify-end gap-3 sm:gap-4">
          <div className="hidden lg:flex items-center gap-2.5 text-[var(--muted)] pr-2 border-r border-[var(--border)]">
            <Link
              href={siteConfig.links.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn de Enrique Becerra"
              title="LinkedIn"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              <LinkedinIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={siteConfig.links.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub de ModLovelace"
              title="GitHub"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              <GithubIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={siteConfig.links.youtube}
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube de ModLovelace"
              title="YouTube"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              <YoutubeIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={siteConfig.links.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram de Modfin (@modfin_lovelace)"
              title="Instagram"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              <InstagramIcon className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="text-right leading-[1.35] text-[10px] font-mono tracking-[0.18em] uppercase text-[var(--muted)] hidden md:flex flex-col">
            <span className="text-[var(--foreground)] font-medium">
              {isLabHost ? "Lab Técnico" : "Portfolio"}
            </span>
            <span>2026</span>
          </div>
          <ThemeToggle />
        </div>

        {/* Sub-barra de navegación móvil */}
        <nav
          aria-label="Navegación principal"
          className="col-span-2 sm:col-span-3 flex sm:hidden items-center justify-between gap-3 pt-2 border-t border-[var(--border)]/70 overflow-x-auto text-[10px] font-mono tracking-[0.14em] uppercase text-[var(--muted)]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`whitespace-nowrap transition-colors hover:text-[var(--emerald)] ${
                item.active ? "text-[var(--emerald)] font-semibold" : ""
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Línea secundaria sutil en desktop */}
      <nav
        aria-label="Secciones del portafolio"
        className="hidden sm:block border-t border-[var(--border)]/60 bg-[var(--background)]/75"
      >
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 h-9 flex items-center justify-center gap-8 text-[10px] font-mono tracking-[0.18em] uppercase text-[var(--muted)]">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`whitespace-nowrap transition-colors hover:text-[var(--foreground)] ${
                item.active ? "text-[var(--emerald)] font-semibold" : ""
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
