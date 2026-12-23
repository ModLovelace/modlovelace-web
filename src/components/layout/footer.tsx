"use client";

import Link from "next/link";
import { siteConfig } from "@/config/site";
import { buildLabHref, useDomainUrls } from "@/lib/urls";

export function Footer() {
  const { labUrl } = useDomainUrls();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[var(--background)] transition-colors">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14 py-8 flex flex-col gap-5 text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[var(--foreground)] font-semibold">
              Enrique Becerra
            </span>
            <span aria-hidden="true">·</span>
            <span>ModLovelace</span>
            <span aria-hidden="true">·</span>
            <span>© {currentYear}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="https://www.instagram.com/modfin_lovelace/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              Modfin ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="https://pub.dev/packages/network_json_devtools"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              Network JSON ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="https://catjang.modlovelace.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              Catjang-Sue ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="https://regalaflores.modlovelace.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              Regala Flores ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href={buildLabHref(labUrl, "starforces-game")}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--emerald)] hover:text-[var(--foreground)] transition-colors"
            >
              Lab Técnico ↗
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border)]/70 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href={siteConfig.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              LinkedIn ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href={siteConfig.links.github}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              GitHub ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href={siteConfig.links.youtube}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              YouTube ↗
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href={siteConfig.links.instagram}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--emerald)] transition-colors"
            >
              Instagram ↗
            </Link>
          </div>

          <div>MIT / GPL-3.0 · Cero analíticas invasivas</div>
        </div>
      </div>
    </footer>
  );
}
