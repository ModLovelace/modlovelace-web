"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Globe,
  Mail,
  MapPin,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  GithubIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "@/components/icons";

const TOPICS = [
  "Primera conversación (20 min, gratis)",
  "Revisión puntual (USD 50–100)",
  "Mini proyecto (USD 200–400)",
  "Acompañamiento mensual (Desde USD 350/mes)",
  "Proyecto a medida (Mobile · Web · Desktop)",
  "Otro tema / Colaboración",
];

export function EditorialConnect() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    whatsapp: "",
    subject: TOPICS[0],
    message: "",
    website: "",
    companyUrl: "",
  });
  const [formToken, setFormToken] = useState<{
    issuedAt: number;
    nonce: string;
    sig: string;
  } | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [errorMessage, setErrorMessage] = useState("");

  const refreshToken = useCallback(async () => {
    try {
      const res = await fetch("/api/contact", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.token) {
        setFormToken(data.token);
      }
    } catch {
      // Silencioso: se reintentará al reabrir o enviar
    }
  }, []);

  const openModal = useCallback(
    (subject?: string, hint?: string) => {
      setStatus("idle");
      setErrorMessage("");
      if (subject) {
        setFormData((prev) => ({
          ...prev,
          subject,
          message: prev.message.trim() ? prev.message : hint || prev.message,
        }));
      }
      void refreshToken();
      dialogRef.current?.showModal();
    },
    [refreshToken]
  );

  useEffect(() => {
    const onOpenContact = (e: Event) => {
      const detail = (e as CustomEvent<{ subject?: string; hint?: string }>)
        .detail;
      openModal(detail?.subject, detail?.hint);
    };

    window.addEventListener("modlovelace:open-contact", onOpenContact);
    return () => {
      window.removeEventListener("modlovelace:open-contact", onOpenContact);
    };
  }, [openModal]);

  // Fallback de clic fuera del backdrop para navegadores sin closedby="any"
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.website || formData.companyUrl) {
      setStatus("success");
      return;
    }

    if (!formData.name.trim()) {
      setStatus("error");
      setErrorMessage("Por favor ingresa tu nombre.");
      return;
    }

    if (!formData.email.trim() && !formData.whatsapp.trim()) {
      setStatus("error");
      setErrorMessage(
        "Por favor ingresa tu correo electrónico o tu WhatsApp para responderte."
      );
      return;
    }

    if (!formData.message.trim()) {
      setStatus("error");
      setErrorMessage("Por favor cuéntame brevemente qué buscas resolver.");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, formToken }),
      });
      let data: Record<string, unknown> = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (
        !res.ok &&
        (data?.code === "TOKEN_EXPIRED" ||
          data?.code === "TOKEN_REPLAY" ||
          data?.code === "TOKEN_MISSING" ||
          data?.code === "TOKEN_INVALID")
      ) {
        void refreshToken();
      }

      if (!res.ok || !data.success) {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Error al enviar el mensaje."
        );
      }

      setStatus("success");
      setFormToken(null);
      setFormData({
        name: "",
        company: "",
        email: "",
        whatsapp: "",
        subject: TOPICS[0],
        message: "",
        website: "",
        companyUrl: "",
      });
    } catch (err: unknown) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo enviar el mensaje. Puedes escribirme directo a mi correo."
      );
    }
  };

  return (
    <section
      id="contacto"
      className="bg-[var(--surface-alt)] border-b border-[var(--border)] py-16 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-center">
          {/* Columna 1: Conversemos */}
          <div className="lg:col-span-4 lg:pr-10 space-y-4">
            <h2 className="text-base sm:text-lg font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]">
              Conversemos
            </h2>
            <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
            <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.7] max-w-xs">
              Disponible para proyectos de ingeniería de soluciones, consultoría
              técnica y posiciones senior remotas.
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-2 max-w-[260px]">
              <Link
                href={siteConfig.links.linkedin}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn de Enrique Becerra"
                className="inline-flex items-center justify-between gap-2 px-3 py-2 border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)] text-[10px] font-mono uppercase tracking-[0.12em] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <LinkedinIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>LinkedIn</span>
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                href={siteConfig.links.github}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub de ModLovelace"
                className="inline-flex items-center justify-between gap-2 px-3 py-2 border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)] text-[10px] font-mono uppercase tracking-[0.12em] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <GithubIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>GitHub</span>
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                href={siteConfig.links.youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube de ModLovelace"
                className="inline-flex items-center justify-between gap-2 px-3 py-2 border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)] text-[10px] font-mono uppercase tracking-[0.12em] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <YoutubeIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>YouTube</span>
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                href={siteConfig.links.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram de Modfin (@modfin_lovelace)"
                className="inline-flex items-center justify-between gap-2 px-3 py-2 border border-[var(--border)] hover:border-[var(--emerald)] text-[var(--foreground)] hover:text-[var(--emerald)] text-[10px] font-mono uppercase tracking-[0.12em] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <InstagramIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Instagram</span>
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>

          {/* Columna 2: Datos de contacto */}
          <div className="lg:col-span-5 lg:px-10 lg:border-l border-[var(--border)] space-y-5">
            <a
              href={`mailto:${siteConfig.email}`}
              className="flex items-center gap-4 group"
            >
              <span className="w-9 h-9 border border-[var(--border)] group-hover:border-[var(--emerald)] flex items-center justify-center text-[var(--emerald)] shrink-0 transition-colors">
                <Mail className="w-4 h-4" strokeWidth={1.6} />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  Email
                </span>
                <span className="block text-xs sm:text-[13px] text-[var(--foreground)] group-hover:text-[var(--emerald)] transition-colors break-all">
                  {siteConfig.email}
                </span>
              </span>
            </a>

            <a
              href={`https://${siteConfig.domain}`}
              className="flex items-center gap-4 group"
            >
              <span className="w-9 h-9 border border-[var(--border)] group-hover:border-[var(--emerald)] flex items-center justify-center text-[var(--emerald)] shrink-0 transition-colors">
                <Globe className="w-4 h-4" strokeWidth={1.6} />
              </span>
              <span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  Website
                </span>
                <span className="block text-xs sm:text-[13px] text-[var(--foreground)] group-hover:text-[var(--emerald)] transition-colors">
                  {siteConfig.domain}
                </span>
              </span>
            </a>

            <div className="flex items-center gap-4">
              <span className="w-9 h-9 border border-[var(--border)] flex items-center justify-center text-[var(--emerald)] shrink-0">
                <MapPin className="w-4 h-4" strokeWidth={1.6} />
              </span>
              <span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  Ubicación
                </span>
                <span className="block text-xs sm:text-[13px] text-[var(--foreground)]">
                  Lima, Perú · Remoto Global
                </span>
              </span>
            </div>
          </div>

          {/* Columna 3: Caja CTA Editorial con borde esmeralda */}
          <div className="lg:col-span-3 lg:pl-10 flex lg:justify-end">
            <button
              type="button"
              onClick={() => openModal()}
              className="w-full max-w-[260px] min-h-[150px] p-6 border border-[var(--emerald)] bg-[var(--background)] hover:bg-[var(--emerald-solid)] hover:border-[var(--emerald-solid)] text-[var(--foreground)] hover:text-white flex flex-col justify-between text-left transition-colors cursor-pointer group"
            >
              <span className="font-mono text-xs uppercase tracking-[0.2em] leading-[1.7] font-medium">
                Construyamos
                <br />
                una solución
                <br />
                juntos
              </span>
              <span className="self-end text-[var(--emerald)] group-hover:text-white transition-all group-hover:translate-x-1">
                <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal nativo <dialog> de contacto conectado a /api/contact */}
      <dialog
        ref={dialogRef}
        aria-labelledby="contact-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[min(92vw,560px)] max-h-[92vh] overflow-y-auto p-0 bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-2xl"
      >
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--emerald)] font-semibold">
                Contacto directo
              </span>
              <h2
                id="contact-dialog-title"
                className="font-serif-editorial text-2xl sm:text-3xl text-[var(--foreground)]"
              >
                Cuéntame tu reto
              </h2>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar formulario de contacto"
              className="w-8 h-8 border border-[var(--border)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {status === "success" ? (
            <div
              role="status"
              aria-live="polite"
              className="py-10 text-center space-y-3 border border-[var(--emerald)]/40 bg-[var(--emerald-soft)] px-6"
            >
              <div className="w-10 h-10 mx-auto rounded-full bg-[var(--emerald-solid)] text-white flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h2 className="font-serif-editorial text-xl text-[var(--foreground)]">
                Mensaje recibido
              </h2>
              <p className="text-xs text-[var(--muted)] leading-relaxed max-w-sm mx-auto">
                Lo revisaré con calma y te responderé con un siguiente paso
                concreto a la brevedad.
              </p>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 border border-[var(--emerald)] text-[var(--emerald)] font-mono text-[11px] uppercase tracking-[0.14em] cursor-pointer hover:bg-[var(--emerald-solid)] hover:border-[var(--emerald-solid)] hover:text-white transition-colors"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={(e) =>
                    setFormData({ ...formData, website: e.target.value })
                  }
                />
                <input
                  type="text"
                  name="companyUrl"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.companyUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, companyUrl: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="ed-name"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                  >
                    Nombre *
                  </label>
                  <input
                    id="ed-name"
                    type="text"
                    required
                    autoFocus
                    placeholder="Tu nombre"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ed-company"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                  >
                    Empresa (opcional)
                  </label>
                  <input
                    id="ed-company"
                    type="text"
                    placeholder="Si aplica"
                    value={formData.company}
                    onChange={(e) =>
                      setFormData({ ...formData, company: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="ed-email"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                  >
                    Email
                  </label>
                  <input
                    id="ed-email"
                    type="email"
                    placeholder="tu@correo.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="ed-whatsapp"
                    className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                  >
                    WhatsApp
                  </label>
                  <input
                    id="ed-whatsapp"
                    type="tel"
                    placeholder="+51 ..."
                    value={formData.whatsapp}
                    onChange={(e) =>
                      setFormData({ ...formData, whatsapp: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ed-subject"
                  className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                >
                  Sobre qué quieres conversar
                </label>
                <select
                  id="ed-subject"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)]"
                >
                  {TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ed-message"
                  className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]"
                >
                  Mensaje *
                </label>
                <textarea
                  id="ed-message"
                  required
                  rows={4}
                  placeholder="Qué intentas resolver, qué han probado y dónde se traba."
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[var(--background)] border border-[var(--border)] focus:border-[var(--emerald)] focus:outline-none text-[var(--foreground)] resize-y"
                />
              </div>

              {status === "error" && (
                <p
                  role="alert"
                  className="text-xs text-rose-600 dark:text-rose-400"
                >
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--emerald-solid)] hover:bg-[var(--emerald-solid-hover)] text-white font-mono text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {status === "loading" ? "Enviando..." : "Enviar mensaje"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] text-[var(--muted)]">
                  Llega directo a mi correo.
                </span>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </section>
  );
}
