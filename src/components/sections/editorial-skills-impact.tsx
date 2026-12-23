import {
  Cpu,
  Globe,
  Layers,
  Smartphone,
  Users,
} from "lucide-react";

const SKILLS = [
  {
    icon: Users,
    label: "Liderazgo Técnico & Equipos",
    value: 95,
  },
  {
    icon: Layers,
    label: "Arquitectura de Soluciones",
    value: 95,
  },
  {
    icon: Smartphone,
    label: "Mobile · Flutter & Nativo",
    value: 95,
  },
  {
    icon: Globe,
    label: "Web, Backend & Desktop",
    value: 92,
  },
  {
    icon: Cpu,
    label: "IA Aplicada & QA Automatizado",
    value: 92,
  },
];

const IMPACT_STATS = [
  { value: "7+", label: "Años en producción" },
  { value: "5–12", label: "Devs por equipo liderado" },
  { value: "3", label: "Entornos · Mobile, Web, Desktop" },
];

export function EditorialSkillsImpact() {
  return (
    <section
      id="capacidades"
      className="bg-[var(--background)] border-b border-[var(--border)] py-16 sm:py-20 lg:py-24"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0 items-stretch">
          {/* Izquierda: Capacidades & Stack */}
          <div className="lg:col-span-5 lg:pr-12 space-y-8">
            <div className="space-y-3">
              <h2 className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]">
                Capacidades &amp; Stack
              </h2>
              <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
            </div>

            <div className="space-y-5">
              {SKILLS.map((skill) => {
                const Icon = skill.icon;
                return (
                  <div
                    key={skill.label}
                    className="grid grid-cols-[minmax(0,1fr)_76px_34px] sm:grid-cols-[minmax(0,1fr)_96px_36px] items-center gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className="w-4 h-4 text-[var(--muted)] shrink-0"
                        strokeWidth={1.5}
                      />
                      <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.06em] text-[var(--foreground)] leading-snug break-words">
                        {skill.label}
                      </span>
                    </div>

                    <div
                      className="h-[3px] w-full bg-[var(--border)] overflow-hidden"
                      role="progressbar"
                      aria-label={skill.label}
                      aria-valuenow={skill.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full bg-[var(--emerald)]"
                        style={{ width: `${skill.value}%` }}
                      />
                    </div>

                    <span className="text-[11px] font-mono text-[var(--muted)] text-right">
                      {skill.value}%
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] font-mono text-[var(--muted)] leading-relaxed pt-2 border-t border-[var(--border)]/70">
              Flutter · Dart · Swift 6 · Kotlin · React 19 · Next.js · .NET Core
              · PostgreSQL · Docker · Linux
            </p>
          </div>

          {/* Derecha: Impacto, Liderazgo & Trayectoria */}
          <div className="lg:col-span-7 lg:pl-12 lg:border-l border-[var(--border)] flex flex-col justify-between space-y-8">
            <div className="space-y-3">
              <h2 className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]">
                Impacto &amp; Liderazgo
              </h2>
              <div className="w-8 h-[2px] bg-[var(--emerald)]" aria-hidden="true" />
            </div>

            {/* 3 Métricas Serif Grandes con divisores finos */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0">
              {IMPACT_STATS.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`space-y-1.5 ${
                    idx > 0
                      ? "sm:pl-7 sm:border-l border-[var(--border)]"
                      : ""
                  } ${idx < IMPACT_STATS.length - 1 ? "sm:pr-6" : ""}`}
                >
                  <p className="font-serif-editorial text-4xl sm:text-5xl text-[var(--foreground)] tracking-tight leading-none">
                    {stat.value}
                  </p>
                  <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] leading-snug">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Bloque conciso sobre liderazgo de proyectos y equipos medianos */}
            <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-[1.7] max-w-2xl">
              Experiencia liderando proyectos técnicos y{" "}
              <strong className="text-[var(--foreground)] font-medium">
                equipos medianos de desarrolladores
              </strong>
              : definición de arquitectura, planificación por hitos, code
              reviews exigentes, mentoría técnica directa y coordinación de
              entregas continuas alineadas al negocio.
            </p>

            {/* Bloque de cita editorial enmarcado */}
            <blockquote className="border border-[var(--border)] bg-[var(--surface-alt)]/60 p-5 sm:p-6 flex items-start gap-4">
              <span
                aria-hidden="true"
                className="font-serif-editorial text-5xl leading-[0.8] text-[var(--emerald)] shrink-0 select-none pt-1"
              >
                &ldquo;
              </span>
              <div className="space-y-2.5">
                <p className="text-xs sm:text-[13px] text-[var(--foreground)]/90 leading-[1.7]">
                  Pausar, diagnosticar y resolver: entender la causa raíz antes
                  de escribir la primera línea es lo que convierte el código en
                  una solución que perdura.
                </p>
                <footer className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--muted)]">
                  Enrique Becerra · ModLovelace
                </footer>
              </div>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
